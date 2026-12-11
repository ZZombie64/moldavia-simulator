import * as THREE from 'three';
import {
  CAR_HOME,
  CAR_SEATS,
  type CarState,
  type ClientMessage,
  type PlayerState,
  type Role,
  type Vec3,
} from '@game/shared';
import type RAPIER from '@dimforge/rapier3d-compat';
import { assetMesh } from '../assets';
import { GANG_SEATS, WHEEL_R } from '../assets/catalog/veicoli';
import { createEngine, sfx } from '../audio/sfx';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { makePuppet } from './puppet';

// La macchina della banda: una berlina squadrata di fine anni 70, scassata, col materasso sul tetto.
// Fisica: veicolo a raggi di Rapier (sospensioni, attrito delle gomme, trazione dietro) più quello
// che Rapier non fa: motore con la sua curva di coppia, cambio a 4 marce automatico, barre
// antirollio, resistenza dell'aria e di rotolamento, luci dei freni.
// La simula solo il client di chi guida; per gli altri è un corpo cinematico che segue gli snapshot,
// così ci si sbatte contro lo stesso. Sistema della macchina: x avanti, y su, z a destra.

/** centro del corpo fisico sopra terra: metà della fiancata della berlina */
const BODY_Y = 0.57;
const HALF = { x: 2.03, y: 0.27, z: 0.8 };
const REST = 0.3;
const RADIUS = WHEEL_R;
/** attacco delle sospensioni: a riposo, un po' carica, la ruota tocca terra */
const WHEEL_Y = -BODY_Y + RADIUS + REST + 0.015;
const WHEELS = [
  { x: 1.21, z: -0.68, front: true },
  { x: 1.21, z: 0.68, front: true },
  { x: -1.21, z: -0.68, front: false },
  { x: -1.21, z: 0.68, front: false },
];
/** cuscino di ogni posto (0 = guida, a sinistra) */
const SEATS = GANG_SEATS.map(([x, y, z]) => new THREE.Vector3(x, y - BODY_Y, z));
const EYE = 0.78;
const MASS = 1050;
// motore da 1.2 litri e cambio a 4 marce
const IDLE = 850;
const REDLINE = 5800;
const GEARS = [3.67, 2.1, 1.36, 1.0];
const REVERSE = 3.5;
const FINAL = 4.1;
const EFF = 0.85;
/** coppia (Nm) ai giri: il massimo a metà, poco sotto e in alto */
const torqueAt = (rpm: number) => Math.max(45, 94 * (1 - ((rpm - 3400) / 4300) ** 2));
const BRAKE = 30;
/** resistenza dell'aria (N per (m/s)²) e delle gomme (N) */
const DRAG = 1.05;
const ROLL = 170;
/** barre antirollio (N per metro di differenza fra le sospensioni) */
const ANTIROLL = [16000, 10000];
const SEND_MS = 50;

/** la carrozzeria viene dalla libreria (berlina, variante "banda"), centrata come il corpo fisico */
function buildBody() {
  const m = assetMesh('berlina', { variant: 'banda' });
  m.group.position.y = -BODY_Y;
  const g = new THREE.Group();
  g.add(m.group);
  return { g, lamps: m.tags.fari!, stops: m.tags.stop! };
}

export type GangCar = ReturnType<typeof createGangCar>;

export function createGangCar(scene: THREE.Scene, phys: Physics) {
  const { RAPIER, world } = phys;
  const root = new THREE.Group();
  const { g: bodyObj, lamps, stops } = buildBody();
  root.add(bodyObj);
  const wheelObjs = WHEELS.map((w) => {
    const holder = new THREE.Group();
    const spin = assetMesh('ruota').group;
    holder.add(spin);
    holder.position.set(w.x, WHEEL_Y - REST, w.z);
    root.add(holder);
    return { holder, spin };
  });
  // volante: gira con lo sterzo
  const wheelRing = assetMesh('volante').group;
  const steerHolder = new THREE.Group();
  steerHolder.position.set(0.5, 0.42, SEATS[0]!.z);
  steerHolder.rotation.z = 0.5;
  steerHolder.add(wheelRing);
  root.add(steerHolder);
  scene.add(root);

  // ---- fisica
  // il corpo si ricrea quando cambia chi guida (dinamico per chi guida, cinematico per gli altri):
  // cambiare il tipo a un corpo già nel mondo lo lasciava fermo
  let body!: RAPIER.RigidBody;
  let collider!: RAPIER.Collider;
  let vc!: RAPIER.DynamicRayCastVehicleController;
  function makeBody(
    dynamic: boolean,
    p: { x: number; y: number; z: number },
    r: { x: number; y: number; z: number; w: number },
    vel?: Vec3,
  ) {
    if (body) {
      world.removeVehicleController(vc);
      world.removeRigidBody(body);
    }
    const desc = (
      dynamic ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.kinematicPositionBased()
    )
      .setTranslation(p.x, p.y, p.z)
      .setRotation(r)
      .setCcdEnabled(dynamic)
      .setLinearDamping(0.05)
      .setAngularDamping(0.6);
    if (vel) desc.setLinvel(vel[0], vel[1], vel[2]);
    body = world.createRigidBody(desc);
    collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(HALF.x, HALF.y, HALF.z)
        // baricentro basso, inerzia di una scatola lunga 4 m e larga 1.6
        .setMassProperties(
          MASS,
          { x: 0, y: -0.22, z: 0 },
          { x: 260, y: 1680, z: 1480 },
          { x: 0, y: 0, z: 0, w: 1 },
        )
        .setFriction(0.5),
      body,
    );
    // il tetto col materasso: ci si può salire sopra
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.75, 0.09, 0.7).setTranslation(-0.3, 0.92, 0).setMass(0),
      body,
    );
    vc = world.createVehicleController(body);
    vc.indexUpAxis = 1;
    vc.setIndexForwardAxis = 0;
    WHEELS.forEach((w, i) => {
      vc.addWheel(
        { x: w.x, y: WHEEL_Y, z: w.z },
        { x: 0, y: -1, z: 0 },
        { x: 0, y: 0, z: 1 },
        REST,
        RADIUS,
      );
      // morbida, da berlina sovietica: si siede in frenata e si piega in curva
      vc.setWheelSuspensionStiffness(i, 24);
      vc.setWheelSuspensionCompression(i, 2.4);
      vc.setWheelSuspensionRelaxation(i, 3.0);
      vc.setWheelMaxSuspensionTravel(i, 0.26);
      vc.setWheelMaxSuspensionForce(i, 1e5);
      vc.setWheelFrictionSlip(i, w.front ? 2.5 : 2.2);
      vc.setWheelSideFrictionStiffness(i, 0.95);
    });
  }
  const [hx, hy, hz] = CAR_HOME.pos;
  makeBody(false, { x: hx, y: hy, z: hz }, { x: 0, y: 0, z: 0, w: 1 });

  // ---- stato
  let selfId = '';
  let send: (m: ClientMessage) => void = () => {};
  let seats: (string | null)[] = Array<string | null>(CAR_SEATS).fill(null);
  let driving = false;
  const target = {
    pos: new THREE.Vector3(hx, hy, hz),
    rot: new THREE.Quaternion(),
    vel: new THREE.Vector3(),
    t: 0,
  };
  let remoteThrottle = 0;
  let remoteSteer = 0;
  let lastHorn = false;
  const keys = new Set<string>();
  let controls = false;
  let steer = 0;
  let throttle = 0;
  let horn = false;
  let sendAt = 0;
  let honks = 0;
  // cambio: 1–4 avanti, -1 retromarcia; durante la cambiata il motore non tira
  let gear = 1;
  let shiftT = 0;
  let rpm = IDLE;
  let braking = false;
  let crashes = 0;
  let lastCrash = 0;
  const lastVel = new THREE.Vector3();
  const engine = createEngine();
  const light: PointLight = { pos: new THREE.Vector3(), col: new THREE.Vector3(), range: 16 };
  const seatPuppets: (THREE.Object3D | null)[] = Array(CAR_SEATS).fill(null);
  const seatRoles: (Role | null | undefined)[] = Array(CAR_SEATS).fill(undefined);

  addEventListener('keydown', (e) => {
    if (!controls) return;
    keys.add(e.code);
    if (e.code === 'KeyH' && !e.repeat) {
      sfx.honk([pos().x, 1, pos().z]);
      honks++;
    }
    if (e.code === 'KeyR' && !e.repeat) unflip();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const v3 = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const pos = () => v3.copy(body.translation() as THREE.Vector3Like);
  const quat = () => q.copy(body.rotation() as THREE.QuaternionLike);
  const fwd = new THREE.Vector3();
  const yawOf = (rot: THREE.Quaternion) => {
    fwd.set(1, 0, 0).applyQuaternion(rot);
    return Math.atan2(-fwd.z, fwd.x);
  };

  function setDriving(on: boolean, state?: CarState) {
    if (on === driving) return;
    driving = on;
    const p = body.translation();
    const r = body.rotation();
    if (on) {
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

  /** rimette la macchina sulle ruote (se si è ribaltata) */
  function unflip() {
    if (!driving) return;
    const yaw = yawOf(quat());
    const p = pos();
    body.setTranslation({ x: p.x, y: p.y + 1.2, z: p.z }, true);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  function sendState(force = false) {
    const now = performance.now();
    if (!force && now - sendAt < SEND_MS) return;
    sendAt = now;
    const p = body.translation();
    const r = body.rotation();
    const v = body.linvel();
    send({
      t: 'car',
      pos: [p.x, p.y, p.z],
      rot: [r.x, r.y, r.z, r.w],
      vel: [v.x, v.y, v.z],
      throttle,
      steer,
      horn: keys.has('KeyH'),
    });
  }

  const seatPos = new THREE.Vector3();
  const eyePos = new THREE.Vector3();

  return {
    get collider() {
      return collider;
    },
    light,
    get seats() {
      return seats;
    },
    get driving() {
      return driving;
    },
    get position() {
      return pos();
    },
    get quaternion() {
      return quat();
    },
    get yaw() {
      return yawOf(quat());
    },
    /** velocità in avanti (m/s, negativa in retromarcia) */
    get speed() {
      return driving ? vc.currentVehicleSpeed() : target.vel.length();
    },
    /** quante volte si è suonato il clacson / sbattuto (per il rumore della notte) */
    get honks() {
      return honks;
    },
    get crashes() {
      return crashes;
    },
    attach(id: string, sender: (m: ClientMessage) => void) {
      selfId = id;
      send = sender;
    },
    /** i comandi (WASD, spazio, H, R) arrivano alla macchina solo se guido io e il gioco è attivo */
    set controls(on: boolean) {
      controls = on && driving;
      if (!controls) keys.clear();
    },
    seatOf(id: string) {
      return seats.indexOf(id);
    },
    /** primo posto libero (prima la guida) */
    freeSeat() {
      return seats.findIndex((s) => !s);
    },
    /** dove sta il cuscino del posto i e dove gli occhi, nel mondo */
    seatWorld(i: number) {
      const rot = quat();
      const p = pos();
      seatPos.copy(SEATS[i]!).applyQuaternion(rot).add(p);
      eyePos
        .copy(SEATS[i]!)
        .setY(SEATS[i]!.y + EYE)
        .applyQuaternion(rot)
        .add(p);
      return { seat: seatPos, eye: eyePos };
    },
    /** punto dove scendere dal posto i: dalla sua parte, o dall'altra, o dietro, o sul tetto */
    exitSpot(i: number, blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean) {
      const rot = quat();
      const p = pos();
      const s = SEATS[i]!;
      const side = Math.sign(s.z) || -1;
      const tries = [
        new THREE.Vector3(s.x, 0, side * 1.7),
        new THREE.Vector3(s.x, 0, -side * 1.7),
        new THREE.Vector3(-3.0, 0, 0),
        new THREE.Vector3(3.0, 0, 0),
      ];
      const from = new THREE.Vector3(s.x, 0.4, s.z).applyQuaternion(rot).add(p);
      for (const t of tries) {
        const to = t.clone().setY(0.4).applyQuaternion(rot).add(p);
        if (!blocked(from, to)) return to.setY(Math.max(0, to.y - 0.9));
      }
      return new THREE.Vector3(0, 1.4, 0).applyQuaternion(rot).add(p);
    },
    /** lo snapshot del server: posti e, se non guido io, dove sta */
    apply(state: CarState, players: PlayerState[]) {
      seats = state.seats;
      const meDriving = seats[0] === selfId && !!selfId;
      setDriving(meDriving, state);
      if (!meDriving) {
        target.pos.set(...state.pos);
        target.rot.set(...state.rot);
        target.vel.set(...state.vel);
        target.t = performance.now();
        remoteThrottle = state.throttle;
        remoteSteer = state.steer;
        if (state.horn && !lastHorn) sfx.honk(state.pos);
        lastHorn = state.horn;
      }
      // i pupazzi dei compagni seduti (io no: sono la videocamera)
      for (let i = 0; i < CAR_SEATS; i++) {
        const id = seats[i];
        const p = id && id !== selfId ? players.find((x) => x.id === id) : undefined;
        const role = p ? p.role : undefined;
        if (seatRoles[i] === role) continue;
        if (seatPuppets[i]) root.remove(seatPuppets[i]!);
        seatPuppets[i] = null;
        seatRoles[i] = role;
        if (!p) continue;
        const pup = makePuppet(role ?? null);
        pup.scale.setScalar(0.62);
        pup.position.set(SEATS[i]!.x, SEATS[i]!.y - 0.42, SEATS[i]!.z);
        pup.rotation.y = -Math.PI / 2;
        root.add(pup);
        seatPuppets[i] = pup;
      }
    },
    /** prima del passo di fisica: guida (se tocca a me) o segui gli snapshot */
    preStep(dt: number) {
      if (driving) {
        const speed = vc.currentVehicleSpeed();
        const up = keys.has('KeyW') || keys.has('ArrowUp');
        const down = keys.has('KeyS') || keys.has('ArrowDown');
        const left = keys.has('KeyA') || keys.has('ArrowLeft');
        const right = keys.has('KeyD') || keys.has('ArrowRight');
        const hand = keys.has('Space');
        // marcia: da fermi, S mette la retromarcia e W la prima
        if (down && speed < 0.8 && gear > 0) gear = -1;
        if (up && speed > -0.8 && gear < 0) gear = 1;
        const pedal = gear > 0 ? (up ? 1 : 0) : down ? 1 : 0;
        let brake = 0;
        if (up && speed < -0.6) brake = BRAKE;
        if (down && speed > 0.6) brake = BRAKE;
        braking = brake > 0 || hand;
        // giri del motore dalle ruote; in partenza la frizione slitta e il motore sale da solo
        const ratio = (gear > 0 ? GEARS[gear - 1]! : REVERSE) * FINAL;
        const fromWheels = (Math.abs(speed) / RADIUS) * (60 / (2 * Math.PI)) * ratio;
        const slip = Math.abs(gear) === 1 ? IDLE + pedal * 1900 : IDLE;
        const wantRpm = Math.max(fromWheels, slip);
        rpm += (wantRpm - rpm) * Math.min(1, dt * 10);
        // cambio automatico
        shiftT -= dt;
        if (gear > 0 && shiftT <= 0) {
          if (rpm > 5300 && gear < GEARS.length) {
            gear++;
            shiftT = 0.3;
          } else if (rpm < 1900 && gear > 1) {
            gear--;
            shiftT = 0.2;
          }
        }
        let torque = rpm < REDLINE && shiftT <= 0 ? torqueAt(rpm) * pedal : 0;
        // senza gas il motore frena un po'
        if (!pedal && Math.abs(speed) > 1) brake = Math.max(brake, 1.2 + rpm / 4000);
        if (brake >= BRAKE) torque = 0;
        const force = ((torque * ratio * EFF) / RADIUS / 2) * (gear < 0 ? -1 : 1);
        throttle = pedal * (gear < 0 ? -0.6 : 1);
        // sterzo: meno angolo quando si va forte, torna dritto da solo
        const maxSteer = 0.55 / (1 + Math.abs(speed) * 0.07);
        const want = ((left ? 1 : 0) - (right ? 1 : 0)) * maxSteer;
        steer += (want - steer) * Math.min(1, dt * 8);
        WHEELS.forEach((w, i) => {
          vc.setWheelSteering(i, w.front ? steer : 0);
          vc.setWheelEngineForce(i, w.front ? 0 : force);
          vc.setWheelBrake(i, hand && !w.front ? BRAKE * 1.5 : brake);
          // freno a mano: il dietro scivola, si fa la derapata
          vc.setWheelFrictionSlip(i, w.front ? 2.5 : hand ? 0.85 : 2.2);
        });
        vc.updateVehicle(dt);
        // barre antirollio: la sospensione più schiacciata spinge su, l'altra giù
        const up3 = new THREE.Vector3(0, 1, 0).applyQuaternion(quat());
        const bp = body.translation();
        for (const [a, b, k] of [
          [0, 1, ANTIROLL[0]!],
          [2, 3, ANTIROLL[1]!],
        ] as const) {
          if (!vc.wheelIsInContact(a) || !vc.wheelIsInContact(b)) continue;
          const f = ((vc.wheelSuspensionLength(b) ?? REST) - (vc.wheelSuspensionLength(a) ?? REST)) * k * dt;
          for (const [i, sign] of [
            [a, 1],
            [b, -1],
          ] as const) {
            const w = WHEELS[i]!;
            const at = new THREE.Vector3(w.x, WHEEL_Y, w.z).applyQuaternion(quat()).add(bp as THREE.Vector3);
            body.applyImpulseAtPoint(
              { x: up3.x * f * sign, y: up3.y * f * sign, z: up3.z * f * sign },
              { x: at.x, y: at.y, z: at.z },
              true,
            );
          }
        }
        // aria e gomme
        const lv = body.linvel();
        const v = Math.hypot(lv.x, lv.y, lv.z);
        if (v > 0.3) {
          const res = (DRAG * v * v + ROLL) * dt;
          body.applyImpulse({ x: (-lv.x / v) * res, y: 0, z: (-lv.z / v) * res }, true);
        }
      } else {
        // segue lo snapshot, un po' avanti con la velocità (gli snapshot arrivano 20 volte al secondo)
        const age = Math.min(0.15, (performance.now() - target.t) / 1000);
        const p = pos();
        const goal = target.pos.clone().addScaledVector(target.vel, age);
        p.lerp(goal, Math.min(1, dt * 12));
        const r = quat().slerp(target.rot, Math.min(1, dt * 12));
        body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z });
        body.setNextKinematicRotation({ x: r.x, y: r.y, z: r.z, w: r.w });
        steer += (remoteSteer - steer) * Math.min(1, dt * 8);
      }
    },
    /** dopo il passo di fisica: ruote, luci, suono, invio dello stato */
    update(dt: number, daylight: number) {
      const p = pos();
      const r = quat();
      root.position.copy(p);
      root.quaternion.copy(r);
      const speed = this.speed;
      WHEELS.forEach((w, i) => {
        const o = wheelObjs[i]!;
        const len = driving ? (vc.wheelSuspensionLength(i) ?? REST) : REST - 0.08;
        o.holder.position.set(w.x, WHEEL_Y - len, w.z);
        o.holder.rotation.y = w.front ? steer : 0;
        if (driving) o.spin.rotation.z = -(vc.wheelRotation(i) ?? 0);
        else o.spin.rotation.z -= (speed / RADIUS) * dt;
      });
      wheelRing.rotation.x = steer * 2.5;
      const night = daylight < 0.55;
      lamps.visible = night && !!seats[0];
      stops.visible = !!seats[0] && (driving ? braking : remoteThrottle < 0 && speed > 0.5);
      if (lamps.visible) {
        light.pos.set(3.5, 0.3, 0).applyQuaternion(r).add(p);
        light.col.set(1.4, 1.25, 0.9);
      } else light.col.set(0, 0, 0);
      // motore acceso se c'è qualcuno al volante
      const inside = seats.includes(selfId);
      const thr = driving ? throttle : remoteThrottle;
      // per chi guida i giri veri; per gli altri una stima da velocità e gas
      const load = driving
        ? (rpm - IDLE) / (REDLINE - IDLE)
        : Math.min(1, ((Math.abs(speed) % 8) / 8) * 0.6 + Math.abs(thr) * 0.3);
      engine.set(!!seats[0], Math.max(0, load), inside ? null : [p.x, p.y, p.z]);
      if (driving) {
        // botte: un salto di velocità improvviso
        const v = body.linvel();
        const now = performance.now();
        const dv = Math.hypot(v.x - lastVel.x, v.y - lastVel.y, v.z - lastVel.z);
        if (dv > 3.2 && now - lastCrash > 400) {
          lastCrash = now;
          crashes++;
          sfx.crash([p.x, p.y, p.z], dv / 8);
        }
        lastVel.set(v.x, v.y, v.z);
        sendState();
      }
    },
    /** prima di scendere: l'ultima posizione a tutti */
    flush() {
      if (driving) {
        throttle = 0;
        sendState(true);
      }
    },
    /** marcia e giri (per il cruscotto e i test) */
    get gear() {
      return gear;
    },
    get rpm() {
      return rpm;
    },
    /** debug e test */
    debug: {
      get vc() {
        return vc;
      },
      get body() {
        return body;
      },
      keys,
    },
  };
}
