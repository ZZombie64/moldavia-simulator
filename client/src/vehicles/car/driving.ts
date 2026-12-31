import * as THREE from 'three';
import { type CarState, GETAWAY_CAR, NAVI_SHORE_X } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { pad } from '../../base/gamepad';
import type { Physics } from '../../world/physics';
import type { Chassis } from './chassis';
import {
  ACE,
  BODY_Y,
  BRAKE,
  BRAKE_FORCE,
  CATCH,
  EFF,
  FRONT,
  IDLE,
  LOOSE,
  MATTRESS_DRAG,
  RIDE,
  ROLL_STOP,
  SEND_MS,
  TOW,
  WHEELS,
} from './data';
import { gearRatio } from './kinds';

/** Al volante: cambio, pedali, sterzo, gomme, e le forze che Rapier non mette. Chi non guida segue gli snapshot. */
export function createDriving(phys: Physics, chassis: Chassis) {
  const {
    st,
    keys,
    pos,
    makeBody,
    lastVel,
    target,
    quat,
    redline,
    yawOf,
    q,
    spec,
    hangWheels,
    mass,
    wheelX,
    wheelY,
    wheelZ,
    rollSoft,
    rearX,
    inertia,
    far,
  } = chassis;
  const { world, RAPIER } = phys;

  let lifted = 0;
  let sendAt = 0;
  let shiftT = 0;
  /** quanto il dietro ha mollato col gas in curva (0–LOOSE.max, vedi LOOSE) */
  let loose = 0;
  let lift = 0;

  addEventListener('keydown', (e) => {
    if (!st.controls) return;
    keys.add(e.code);
    if (e.code === 'KeyH' && !e.repeat) {
      sfx.honk([pos().x, 1, pos().z]);
      st.honks++;
    }
    if (e.code === 'KeyR' && !e.repeat) unflip();
    if (e.code === 'KeyL' && !e.repeat) st.dark = !st.dark;
    if (e.code === 'KeyK' && !e.repeat) setRide(st.ride + 1);
    if (e.code === 'KeyJ' && !e.repeat) setRide(st.ride - 1);
    // cambio: Shift o X su, Z giù (Ctrl no: Ctrl+W chiude la scheda)
    if (!e.repeat && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX'))
      shift(1);
    if (!e.repeat && e.code === 'KeyZ') shift(-1);
  });

  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  function setDriving(on: boolean, state?: CarState) {
    if (on === st.driving) return;
    st.driving = on;
    const p = st.body.translation();
    const r = st.body.rotation();
    if (on) {
      // chi si mette al volante trova la marcia dove l'ha lasciata l'altro
      st.gear = state?.gear ?? 0;
      st.rpm = IDLE;
      makeBody(true, p, r, state?.vel);
      lastVel.set(...(state?.vel ?? [0, 0, 0]));
    } else {
      makeBody(false, p, r);
      target.pos.copy(pos());
      target.rot.copy(quat());
      target.vel.set(0, 0, 0);
      keys.clear();
    }
  }

  /**
   * Una marcia su o giù (R ← N ← 1 … l'ultima). La retro entra solo da fermi; una scalata che manderebbe
   * il motore fuori giri gratta e non entra.
   */
  function shift(dir: 1 | -1) {
    if (!st.driving || st.ace) return;
    const speed = st.wheels.speed;
    const next = st.gear + dir;
    if (next > spec().gears.length || next < -1) return;
    const p: [number, number, number] = [pos().x, pos().y, pos().z];
    if ((next === -1 && speed > 1.2) || (st.gear === -1 && next === 0 && speed < -3)) {
      sfx.gearGrind(p);
      return;
    }
    if (next > 0) {
      const r = (Math.abs(speed) / spec().hub) * (60 / (2 * Math.PI)) * gearRatio(spec(), next);
      if (r > redline() + 500) {
        sfx.gearGrind(p);
        return;
      }
    }
    st.gear = next;
    shiftT = 0.3;
    sfx.gearShift(p);
  }

  /**
   * Il cambio dell'Autista: sale e scende di marcia da solo, e coi pedali si decide anche il verso (S da
   * fermi mette la retro, W rimette la prima). Col controller i pedali decidono il verso per tutti (`full` falso): le
   * altre marce restano da cambiare a mano, e da fermi si torna in prima.
   */
  function shiftAuto(up: boolean, down: boolean, speed: number, full: boolean) {
    if (shiftT > 0) return;
    let next = st.gear;
    if (up && st.gear <= 0) next = speed > -1 ? 1 : st.gear;
    else if (down && !up && st.gear >= 0) next = speed < 1 ? -1 : st.gear;
    if (!full && st.gear > 1 && Math.abs(speed) < 1.5) next = 1;
    if (full && next === st.gear && st.gear > 0) {
      const { hub, ace } = spec();
      const r = (Math.abs(speed) / hub) * (60 / (2 * Math.PI)) * gearRatio(spec(), st.gear);
      const hard = st.gas > 0.6 ? 1 : 0;
      if (st.gear < spec().gears.length && r > ace.up[hard]) next = st.gear + 1;
      else if (st.gear > 1 && r < ace.down[hard]) next = st.gear - 1;
    }
    if (next === st.gear) return;
    st.gear = next;
    shiftT = 0.16;
    sfx.gearShift([pos().x, pos().y, pos().z]);
  }

  /**
   * Rimette la macchina sulle ruote: solo se è ribaltata o ferma (incastrata), una volta ogni tanto, e
   * sempre appoggiata a quello che ha sotto: a ripeterlo non si sale in cielo.
   */
  let unflipAt = -Infinity;

  function unflip() {
    const now = performance.now();
    if (!st.driving || now - unflipAt < 2500) return;
    const tipped = new THREE.Vector3(0, 1, 0).applyQuaternion(quat()).y < 0.6;
    if (!tipped && st.body.linvel().y ** 2 + st.wheels.speed ** 2 > 1) return;
    unflipAt = now;
    const yaw = yawOf(quat());
    const p = pos();
    const below = world.castRay(
      new RAPIER.Ray({ x: p.x, y: p.y + 1, z: p.z }, { x: 0, y: -1, z: 0 }),
      60,
      true,
      undefined,
      undefined,
      undefined,
      st.body,
    );
    const floor = below ? p.y + 1 - below.timeOfImpact : 0;
    st.body.setTranslation({ x: p.x, y: floor + BODY_Y + 0.28, z: p.z }, true);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    st.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    st.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    st.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  /** sospensioni idrauliche (l'auto della fuga): un gradino più su o più giù */
  function setRide(next: number) {
    next = Math.max(-1, Math.min(1, next));
    if (!spec().hydraulic || !st.driving || next === st.ride) return;
    // in corsa non si alza: andrebbe in giro sui trampoli
    if (next > 0 && Math.abs(st.wheels.speed) > GETAWAY_CAR.rideMax) return;
    st.ride = next;
    const p = pos();
    sfx.hiss([p.x, p.y, p.z], 1);
  }

  function sendState(force = false) {
    const now = performance.now();
    if (!force && now - sendAt < SEND_MS) return;
    sendAt = now;
    const p = st.body.translation();
    const r = st.body.rotation();
    const v = st.body.linvel();
    st.send({
      t: 'car',
      pos: [p.x, p.y, p.z],
      rot: [r.x, r.y, r.z, r.w],
      // da ferma e addormentata le resta una spinta delle molle che non la muove: gli altri la vedrebbero sospesa
      vel: st.body.isSleeping() ? [0, 0, 0] : [v.x, v.y, v.z],
      throttle: st.throttle,
      steer: st.steer,
      horn: keys.has('KeyH'),
      hand: st.handPulled,
      dark: st.dark || undefined,
      susp: st.wheels.list.map((w) => w.len),
      gear: st.gear,
      rpm: Math.round(st.rpm),
      ride: st.ride || undefined,
    });
  }

  /** le sospensioni idrauliche vanno piano verso l'altezza scelta */
  function moveRide(dt: number) {
    // sospensioni idrauliche: la scocca sale e scende piano, le ruote restano a terra
    const wantRide = GETAWAY_CAR.ride[st.ride + 1]!;
    if (st.rideNow !== wantRide) {
      const step = RIDE.speed * dt;
      const d = wantRide - st.rideNow;
      st.rideNow = Math.abs(d) <= step ? wantRide : st.rideNow + Math.sign(d) * step;
      if (st.driving) {
        hangWheels();
        // da ferma Rapier la addormenta, e non salirebbe
        st.body.wakeUp();
      }
    }
  }

  /** un passo di guida: pedali, motore e cambio, sterzo, gomme; poi quello che Rapier non fa */
  function drive(dt: number) {
    const speed = st.wheels.speed;
    const { hub, slack, grip, steer } = spec();
    if (st.ride > 0 && Math.abs(speed) > GETAWAY_CAR.rideMax) setRide(0);
    // col controller: grilletto destro gas, sinistro freno, levetta sinistra sterzo (tutti a metà se piegati a metà)
    const padUp = pad.gas;
    const padDown = pad.brake;
    const fwdKey = keys.has('KeyW') || keys.has('ArrowUp') || padUp > 0;
    const backKey = keys.has('KeyS') || keys.has('ArrowDown') || padDown > 0;
    // col controller RT va sempre avanti e LT frena, e da fermi va indietro: anche per chi cambia a mano
    const easy = st.ace || pad.active;
    // un filo di freno da fermi non basta a mettere la retro
    const back = backKey && (padDown === 0 || padDown > 0.25);
    if (easy) shiftAuto(fwdKey, back, speed, st.ace);
    // così, in retromarcia i due pedali si scambiano
    const swap = easy && st.gear < 0;
    const up = swap ? backKey : fwdKey;
    const down = swap ? fwdKey : backKey;
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    const hand = keys.has('Space');
    st.handPulled = hand;
    const keyUp = swap
      ? keys.has('KeyS') || keys.has('ArrowDown')
      : keys.has('KeyW') || keys.has('ArrowUp');
    const padPedal = swap ? padDown : padUp;
    // pedale del gas: scende e sale in un attimo, non a scatti
    st.gas += ((keyUp ? 1 : up ? padPedal : 0) - st.gas) * Math.min(1, dt * 7);
    shiftT = Math.max(0, shiftT - dt);
    const ratio = gearRatio(spec(), st.gear);
    const wheelRpm = (Math.abs(speed) / hub) * (60 / (2 * Math.PI));
    // frizione: giù in folle e durante la cambiata (il motore gira a vuoto); sotto il minimo
    // slitta da sola, così si parte anche senza saperla usare (in terza si parte, ma piano)
    const clutchIn = st.gear === 0 || shiftT > 0;
    let want: number;
    let slipping = false;
    if (clutchIn) want = IDLE + st.gas * (redline() - IDLE) * 0.95;
    else {
      // sotto il minimo la frizione slitta (non si spegne mai); sopra, motore e ruote insieme
      const engaged = wheelRpm * ratio;
      slipping = engaged < IDLE + 250;
      want = slipping ? Math.max(engaged, IDLE + st.gas * 1500) : engaged;
    }
    st.rpm += (want - st.rpm) * Math.min(1, dt * (clutchIn ? 5 : 14));
    // limitatore: sopra la zona rossa il motore taglia
    let torque =
      !clutchIn && st.rpm < redline()
        ? spec().torque(st.rpm) *
          st.gas *
          (st.ace ? ACE.torque : 1) *
          st.stats.torque *
          st.pull *
          (st.towing ? TOW.torque : 1) *
          (st.flat ? 0.75 : 1)
        : 0;
    // S frena e basta (la retro è una marcia); senza gas, in marcia, il motore trattiene
    const BRAKES = BRAKE * st.stats.brake * spec().brake;
    const keyDown = swap
      ? keys.has('KeyW') || keys.has('ArrowUp')
      : keys.has('KeyS') || keys.has('ArrowDown');
    let brake = keyDown ? BRAKES : down ? BRAKES * (swap ? padUp : padDown) : 0;
    if (st.gas < 0.05 && !clutchIn && Math.abs(speed) > 1)
      brake = Math.max(brake, 0.5 + st.rpm / 3200);
    // nel lago il motore si allaga: col ponte su la macchina non torna sul fondo
    const at = st.body.translation();
    if (at.x > NAVI_SHORE_X && at.y < -1) torque = 0;
    // è andata: non tira più, e rotola fino a fermarsi
    if (st.pull <= 0) {
      torque = 0;
      brake = Math.max(brake, BRAKES * 0.35);
    }
    // un filo di spinta basta perché Rapier ignori i freni: a pedale lasciato dev'essere zero, se no a marcia
    // inserita non tengono né il freno a mano né il motore
    if (brake >= BRAKES || st.gas < 0.05) torque = 0;
    const force = ((torque * ratio * EFF) / hub / 2) * (st.gear < 0 ? -1 : 1);
    st.braking = down || hand;
    st.throttle = down ? -1 : st.gas;
    st.clutch += ((clutchIn || slipping ? 1 : 0) - st.clutch) * Math.min(1, dt * 12);
    // sterzo lento e pesante, che si stringe con la velocità e torna dritto da solo
    const maxSteer = steer.max / (1 + Math.abs(speed) * 0.06);
    const want2 = (left || right ? (left ? 1 : 0) - (right ? 1 : 0) : -pad.steer) * maxSteer;
    st.steer += (want2 - st.steer) * Math.min(1, dt * (want2 ? steer.turn : steer.back));
    // sovrasterzo di potenza (LOOSE): il dietro si allarga col gas giù in curva, piano; torna su in fretta
    // quando si molla
    // tenuta di una ruota dietro a riposo (force è per ruota)
    const rearGrip = ((mass() * 9.81) / 4) * grip.rear * st.stats.grip;
    const use = st.gear > 0 && !hand ? Math.abs(force) / rearGrip : 0;
    const front = spec().pulls === 'davanti';
    const fade = Math.min(
      1,
      Math.max(0, (slack.fast - Math.abs(speed)) / (slack.fast - slack.slow)),
    );
    const wantLoose =
      Math.min(slack.max, Math.max(0, (use - slack.from) * slack.gain)) *
      Math.min(1, Math.abs(st.steer) / LOOSE.steer) *
      fade;
    loose += (wantLoose - loose) * Math.min(1, dt * (wantLoose > loose ? 4 : 2.5));
    // tira davanti: mollando il gas in curva il dietro si alleggerisce
    const wantLift =
      front && st.gas < 0.05 && !hand && st.gear > 0 && Math.abs(speed) > FRONT.liftFrom
        ? FRONT.lift * Math.min(1, Math.abs(st.steer) / 0.25)
        : 0;
    lift += (wantLift - lift) * Math.min(1, dt * (wantLift > lift ? 6 : 3));
    const looseF = front ? loose : 0;
    const looseR = front ? lift : loose;
    for (const w of st.wheels.list) {
      w.steer = w.front ? st.steer : 0;
      w.drive = w.front === front ? force : 0;
      w.locked = hand && !w.front;
      w.brake = (w.locked ? BRAKES * 1.5 : brake * (w.front ? 1.15 : 0.85)) * BRAKE_FORCE;
      // freno a mano: il dietro scivola, si fa la derapata
      w.grip =
        (w.front
          ? grip.front * (1 - FRONT.slipLoss * looseF)
          : hand
            ? grip.hand
            : grip.rear * (1 - LOOSE.slipLoss * looseR)) *
        (st.ace && !hand ? ACE.grip : 1) *
        (st.flat ? 0.72 : 1) *
        st.stats.grip;
      w.bite = 1 - LOOSE.soft * (w.front ? looseF : looseR);
    }
    st.wheels.step(dt);
    antiroll(dt);
    rollStop(dt);
    if (!hand) catchSlide(dt);
    drag(dt);
  }

  /** barre antirollio: la sospensione più schiacciata spinge su, l'altra giù */
  function antiroll(dt: number) {
    const up3 = new THREE.Vector3(0, 1, 0).applyQuaternion(quat());
    const bp = st.body.translation();
    const bars = spec().antiroll;
    for (const [a, b, k] of [
      [0, 1, bars[0] * st.stats.antiroll],
      [2, 3, bars[1] * st.stats.antiroll],
    ] as const) {
      const [wa, wb] = [st.wheels.list[a]!, st.wheels.list[b]!];
      if (!wa.touching || !wb.touching) continue;
      const f = (wb.len - wa.len) * k * dt;
      for (const [i, sign] of [
        [a, 1],
        [b, -1],
      ] as const) {
        const w = WHEELS[i]!;
        const at = new THREE.Vector3(wheelX(w), wheelY(), wheelZ(w))
          .applyQuaternion(quat())
          .add(bp as THREE.Vector3);
        st.body.applyImpulseAtPoint(
          { x: up3.x * f * sign, y: up3.y * f * sign, z: up3.z * f * sign },
          { x: at.x, y: at.y, z: at.z },
          true,
        );
      }
    }
  }

  /** fine corsa del rollio: una coppia attorno all'asse lungo della macchina */
  function rollStop(dt: number) {
    const side3 = new THREE.Vector3(0, 0, 1).applyQuaternion(quat());
    const rollAng = Math.asin(Math.max(-1, Math.min(1, side3.y)));
    const touching = st.wheels.list.filter((w) => w.touching).length;
    const over = Math.abs(rollAng) - rollSoft();
    if (over > 0 && touching >= 2 && Math.abs(rollAng) < 0.6) {
      const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(quat());
      const av = st.body.angvel();
      const rate = av.x * ax.x + av.y * ax.y + av.z * ax.z;
      // side3.y > 0: il fianco destro (+z) è salito, cioè la macchina ha girato attorno a +x: si
      // spinge indietro, e si frena la velocità con cui ci va
      const hard = spec().rollStop.k;
      const tq = (Math.sign(rollAng) * ROLL_STOP.k * over - ROLL_STOP.damp * rate) * hard * dt;
      st.body.applyTorqueImpulse({ x: ax.x * tq, y: ax.y * tq, z: ax.z * tq }, true);
    }
  }

  /** di traverso senza averlo voluto: il muso torna verso dove si va, piano (CATCH) */
  function catchSlide(dt: number) {
    if (!st.wheels.list.some((w) => w.touching)) return;
    const v = st.body.linvel();
    const f = new THREE.Vector3(1, 0, 0).applyQuaternion(quat());
    const along = f.x * v.x + f.z * v.z;
    if (along < CATCH.minSpeed) return;
    // + a destra del muso
    const beta = Math.atan2(f.x * v.z - f.z * v.x, along);
    const over = Math.abs(beta) - CATCH.from;
    if (over <= 0) return;
    const w = st.body.angvel().y;
    const turn = -Math.sign(beta) * CATCH.k * over - CATCH.damp * w;
    st.body.applyTorqueImpulse({ x: 0, y: turn * inertia().y * dt, z: 0 }, true);
  }

  /** aria e gomme che frenano, e lo spoiler che schiaccia */
  function drag(dt: number) {
    const bp = st.body.translation();
    const lv = st.body.linvel();
    const v = Math.hypot(lv.x, lv.y, lv.z);
    if (v > 0.3) {
      // il materasso sul tetto prende aria: un filo più lenta
      const res =
        (spec().drag *
          st.stats.drag *
          (st.mattress && spec().mattress ? MATTRESS_DRAG : 1) *
          v *
          v +
          spec().rolling +
          (st.towing ? TOW.drag * Math.min(1, v / 2) : 0)) *
        dt;
      st.body.applyImpulse({ x: (-lv.x / v) * res, y: 0, z: (-lv.z / v) * res }, true);
    }
    // lo spoiler tiene giù il dietro: una spinta verso il basso sull'asse posteriore, col quadrato della velocità.
    // Sempre di traverso alla corsa (tolta la parte lungo la velocità): schiaccia, non frena mai, anche in
    // salita o col muso su
    if (st.stats.downforce > 0 && v > 5) {
      const dir = new THREE.Vector3(lv.x, lv.y, lv.z).divideScalar(v);
      const down3 = new THREE.Vector3(0, -1, 0).addScaledVector(dir, dir.y).normalize();
      const f = st.stats.downforce * v * v * dt;
      const at = new THREE.Vector3(rearX(), 0, 0).applyQuaternion(quat()).add(bp as THREE.Vector3);
      st.body.applyImpulseAtPoint(
        { x: down3.x * f, y: down3.y * f, z: down3.z * f },
        { x: at.x, y: at.y, z: at.z },
        true,
      );
    }
  }

  /** chi non guida segue lo snapshot, un po' avanti con la velocità (gli snapshot arrivano 20 volte al secondo) */
  function followSnapshot(dt: number) {
    const age = Math.min(0.15, (performance.now() - target.t) / 1000);
    const p = pos();
    p.y -= lifted;
    const goal = target.pos.clone().addScaledVector(target.vel, age);
    // riportata a casa all'alba: ci compare, non attraversa il quartiere travolgendo tutti
    if (p.distanceTo(goal) > 10) {
      p.copy(goal);
      st.body.setTranslation(goal, true);
      st.body.setRotation(target.rot, true);
    }
    p.lerp(goal, Math.min(1, dt * 12));
    lifted = st.raised;
    p.y += lifted;
    const r = quat().slerp(target.rot, Math.min(1, dt * 12));
    st.body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
    st.body.setNextKinematicRotation({ x: r.x, y: r.y, z: r.z, w: r.w });
    st.steer += (far.steer - st.steer) * Math.min(1, dt * 8);
  }

  return { setDriving, moveRide, drive, followSnapshot, sendState };
}

export type Driving = ReturnType<typeof createDriving>;
