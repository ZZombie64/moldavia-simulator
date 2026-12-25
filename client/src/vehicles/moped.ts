import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import {
  MOPED_HOME,
  type ClientMessage,
  type ItemKind,
  type MopedState,
  type PlayerState,
} from '@game/shared';
import { assetMesh } from '../assets';
import { MOPED } from '../assets/catalog/veicoli/veicoli';
import { createEngine, sfx } from '../audio/sfx';
import { makeSeatedPuppet } from '../characters/puppet';
import { heavyMass } from '../items/grab';
import type { Physics } from '../world/physics';
import { pad } from '../ui/gamepad';

// Il motorino di Fred [deciso da Phil]: lo guida solo chi ha il ruolo Fred, un posto solo. La fisica la fa il
// client di chi ci sta sopra (come la macchina), gli altri seguono gli snapshot. Niente veicolo di Rapier: un
// modello a due ruote fatto a mano (bicicletta con le gomme che scivolano), più leggero e più vivo della berlina.
//
// Come va (numeri sotto, in PHYS):
// - scatta più della macchina (0–50 in ~3,3 s) ma in cima fa ~95 km/h: la berlina lo riprende sul dritto;
// - trazione dietro: a gas pieno sotto i 30 km/h la gomma dietro si prende quasi tutta l'aderenza e il
//   posteriore scoda se sterzi; in velocità il motore spinge poco e torna composto;
// - si piega in curva (si vede e si sente: la visuale si inclina), lo sterzo si stringe con la velocità;
// - SPAZIO blocca la ruota dietro: frena poco e la coda parte, per girarsi sul posto;
// - impenna partendo a gas pieno; frenando affonda il davanti;
// - col televisore legato dietro (setLoad) il peso passa sulla ruota dietro: parte più piano, impenna prima e il
//   davanti, scarico, gira più largo;
// - col 70cc di Prigozhin (tuned, BOOSTS.motore70) va un po' più forte (~106 km/h) e impenna davvero: SHIFT tenuto col
//   gas tira su il davanti, si dosa mollando e riprendendo; oltre `WHEELIE.flip` ci si ribalta all'indietro;
// - sempre col 70cc, SHIFT col freno (S) è lo stoppino: il peso va tutto davanti e si alza la coda. Si dosa allo stesso
//   modo; oltre `STOPPIE.flip` Fred vola oltre il manubrio;
// - salta giù dai marciapiedi e dai dossi, li risale se sono bassi; contro un muro a più di ~30 km/h Fred vola.

const PHYS = {
  /** motorino + Fred (kg), momento d'inerzia in pianta, passo e baricentro (a metà, alto) */
  mass: 160,
  inertia: 32,
  wheelbase: MOPED.axle * 2,
  /** quanto peso passa fra le ruote accelerando e frenando (altezza del baricentro «da gioco»: quella vera, 0,62 m,
   * scaricava troppo il davanti e col gas il motorino tirava dritto invece di scodare) */
  cgHeight: 0.22,
  g: 9.81,
  /** potenza alla ruota (W) e spinta massima (m/s²): il variatore tiene il motore sempre su di giri */
  power: 7000,
  maxAccel: 5,
  /** aria (½·ρ·Cd·A / massa) e rotolamento (m/s²) */
  drag: 0.00225,
  roll: 0.15,
  /** freni (m/s²): tutti e due, e solo il dietro bloccato (SPAZIO) */
  brake: 7.5,
  lockBrake: 3.2,
  /** aderenza delle gomme (μ) e rigidezza laterale (N/rad per gomma) */
  grip: 1.05,
  lockGrip: 0.6,
  /** quanto molla la gomma dietro a gas pieno sotto i ~30 km/h (0–1) */
  loose: 0.15,
  stiffness: 9000,
  /** sterzo: angolo massimo da fermo, quanto si stringe con la velocità, quanto in fretta gira (rad/s) */
  steerMax: 0.6,
  steerFade: 0.17,
  steerRate: 3.2,
  /** sotto questa velocità (m/s) niente gomme che scivolano: si gira come una bicicletta spinta */
  slowBlend: 2.5,
  /** all'indietro si spinge coi piedi */
  reverse: 1.4,
  /** contro un muro oltre questa velocità (m/s) Fred cade */
  throwSpeed: 8,
  /** di traverso oltre questo angolo (rad) e questa velocità (m/s): scivolata, si va giù */
  lowsideSlip: 1.0,
  lowsideSpeed: 6,
  /** sdraiato sull'asfalto: quanto frena la lamiera che striscia (m/s²) */
  scrape: 8,
  /** gradino che le ruote salgono da sole (m): sopra è un muro */
  step: 0.3,
};
/** il motore 70cc: potenza e spinta (il resto è uguale) */
const TUNED = { power: 9200, maxAccel: 5.8 };
/**
 * L'impennata col 70cc (rad, rad/s): quanto in fretta sale tirando su, quanto scende da sola, col gas e senza, e col
 * freno dietro; oltre `flip` Fred va giù di schiena. Col carico dietro sale prima.
 */
const WHEELIE = {
  up: 0.8,
  sag: 0.45,
  drop: 1.5,
  brake: 3.2,
  /** da qui in su, vicino all'equilibrio, sale più piano: c'è il tempo di mollare */
  sweet: 0.72,
  sweetUp: 0.36,
  flip: 1.18,
  minSpeed: 1.5,
};
/**
 * Lo stoppino (rad, rad/s): quanto in fretta sale la coda frenando con SHIFT, quanto scende col solo freno e mollando
 * tutto. Sulla sola ruota davanti si frena meno (`grip`), così lo si porta avanti per un po'. Col carico dietro sale piano.
 */
const STOPPIE = {
  up: 1.0,
  sag: 0.6,
  drop: 1.9,
  /** da qui in su, vicino all'equilibrio, sale più piano */
  sweet: 0.55,
  sweetUp: 0.32,
  flip: 0.98,
  /** per cominciarlo bisogna andare almeno così (m/s); sotto `end` la coda torna giù da sola */
  minSpeed: 5,
  end: 1.2,
  grip: 0.55,
};
const SEND_MS = 50;
const EYE = 0.78;

export type Moped = ReturnType<typeof createMoped>;

/**
 * Un giro di elastico attorno alla roba e sotto l'asse, dal lato s: il contorno teso (l'involucro convesso) della fetta
 * dell'oggetto a quella distanza dal mezzo. Fra qualche fetta si prende la più bassa: così scansa le antenne.
 */
function strap(space: THREE.Object3D, item: THREE.Object3D, s: number, wide: number) {
  space.updateMatrixWorld(true);
  const slice = (z: number) => {
    // l'asse c'è sempre
    const pts: [number, number][] = [
      [0.01, -0.03],
      [-MOPED.rackDeep - 0.01, -0.03],
      [0.01, 0],
      [-MOPED.rackDeep - 0.01, 0],
    ];
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    item.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const p = g.attributes.position!;
      const n = g.index?.count ?? p.count;
      for (let i = 0; i + 2 < n; i += 3) {
        v.forEach((q, k) =>
          q
            .fromBufferAttribute(p, g.index ? g.index.getX(i + k) : i + k)
            .applyMatrix4(o.matrixWorld),
        );
        for (let k = 0; k < 3; k++) {
          const [a, b] = [v[k]!, v[(k + 1) % 3]!];
          if (a.z < z === b.z < z) continue;
          const t = (z - a.z) / (b.z - a.z);
          pts.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]);
        }
      }
    });
    return { z, pts, top: Math.max(...pts.map((q) => q[1])) };
  };
  const reach = Math.min(0.2, wide * 0.36);
  const best = [1, 0.8, 0.6, 0.4]
    .map((k) => slice(s * reach * k))
    .reduce((a, b) => (b.top < a.top - 0.02 ? b : a));
  // l'involucro convesso (catena monotona)
  const pts = best.pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of list) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2]!, h[h.length - 1]!];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(q);
    }
    return h.slice(0, -1);
  };
  const ring = [...half(pts), ...half([...pts].reverse())];
  // i tratti cortissimi si saltano
  const knots = ring.filter((q, i) => {
    const p = ring[(i || ring.length) - 1]!;
    return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.015;
  });
  const out = new THREE.Group();
  knots.forEach((a, i) => {
    const b = knots[(i + 1) % knots.length]!;
    const o = assetMesh('cinghia-motorino').group;
    o.position.set(a[0], a[1], best.z);
    o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
    o.scale.x = Math.hypot(b[0] - a[0], b[1] - a[1]);
    out.add(o);
  });
  return out;
}

export function createMoped(
  scene: THREE.Scene,
  phys: Physics,
  heightAt: (x: number, z: number) => number,
) {
  const { RAPIER: R, world } = phys;
  // root: posizione e verso · lean: piega · pitchG: beccheggio attorno alla ruota dietro · model
  const root = new THREE.Group();
  const leanG = new THREE.Group();
  const pitchG = new THREE.Group();
  pitchG.position.x = -MOPED.axle;
  root.add(leanG);
  leanG.add(pitchG);
  const { group: model, tags } = assetMesh('motorino');
  model.position.x = MOPED.axle;
  pitchG.add(model);
  // l'ombra segue il mezzo a ogni fotogramma (render/shadows.ts)
  root.userData.vehicle = true;
  scene.add(root);
  // il motore da corsa sta al posto di quello di serie (stesso zero, MOPED.engine), e si vede solo se comprato
  const stock = tags['motore'];
  const race = assetMesh('motore-70').group;
  race.position.set(MOPED.engine[0], MOPED.engine[1], 0);
  race.visible = false;
  model.add(race);
  let tuned = false;
  const steerG = tags['sterzo'];
  const rearWheel = tags['ruota-post'];

  // un corpo cinematico: la macchina e la gente ci sbattono contro, lui si muove da solo
  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  const collider = world.createCollider(
    R.ColliderDesc.cuboid(0.85, 0.45, 0.22).setTranslation(0, 0.5, 0),
    body,
  );

  // ---- stato (uguale per chi guida e per chi guarda) ----
  const pos = new THREE.Vector3(...MOPED_HOME.pos);
  pos.y = heightAt(pos.x, pos.z);
  let yaw = MOPED_HOME.yaw;
  let lean = 0;
  let pitch = 0;
  let speed = 0;
  let throttle = 0;
  let steer = 0;
  let horn = false;
  let rider: string | null = null;
  // solo per chi guida: velocità nel sistema del motorino (vx avanti, vy a sinistra), giri in pianta (+ a sinistra)
  let vx = 0;
  let vy = 0;
  let yawRate = 0;
  let vyAir = 0;
  let airborne = false;
  let wheelie = 0;
  /** quanto in fretta si alza o si abbassa il davanti (solo col 70cc) */
  let wheelieV = 0;
  /** lo stoppino: quanto è alta la coda (rad) e quanto in fretta si muove */
  let stoppie = 0;
  let stoppieV = 0;
  let steerAngle = 0;
  // per terra: caduto (si vede di lato finché Fred non lo rialza) e, per chi guidava, ancora in scivolata
  let fallen = false;
  let sliding = false;
  let fallSide = 1;
  let restLean = 0;
  const slideVel = new THREE.Vector3();
  let slideSpin = 0;
  // chi guarda: dove dice l'ultimo snapshot
  const target = new THREE.Vector3().copy(pos);
  let targetYaw = yaw;
  let targetAt = 0;

  let selfId = '';
  let send: (m: ClientMessage) => void = () => {};
  let lastSend = 0;
  let controls = false;
  const keys = new Set<string>();
  let honks = 0;
  addEventListener('keydown', (e) => {
    if (!controls) return;
    keys.add(e.code);
    if (e.code === 'KeyH' && !e.repeat) {
      sfx.honk([pos.x, pos.y + 1, pos.z]);
      honks++;
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const engine = createEngine();
  engine.voice('motorino', '');
  let lastHorn = false;
  let wheelSpin = 0;
  let revs = 0.1;

  // il pupazzo di Fred seduto, per gli altri (io sono la videocamera)
  let riderPuppet: THREE.Object3D | null = null;
  let riderLook: string | undefined;
  /** con la visuale da fuori mi vedo seduto anche io */
  let showSelf = false;
  let lastPlayers: PlayerState[] = [];
  /** il pupazzo seduto di chi guida (io solo con la visuale da fuori) */
  const dressRider = () => {
    const p =
      rider && (rider !== selfId || showSelf) ? lastPlayers.find((x) => x.id === rider) : undefined;
    const look = p ? `${p.role}:${JSON.stringify(p.outfit ?? null)}` : undefined;
    if (look === riderLook) return;
    riderLook = look;
    riderPuppet?.removeFromParent();
    riderPuppet = null;
    if (!p) return;
    const { group } = makeSeatedPuppet(p.role ?? null, p.outfit);
    group.scale.setScalar(0.8);
    // sedere del pupazzo a mezzo metro: sulla sella, le mani verso il manubrio
    group.position.set(MOPED.seat[0] + MOPED.axle, MOPED.seat[1] - 0.5 * 0.8, 0);
    group.rotation.y = -Math.PI / 2;
    pitchG.add(group);
    riderPuppet = group;
  };

  /** la roba legata dietro: l'oggetto con gli elastici, e quanto pesa (kg) */
  let cargo: THREE.Group | null = null;
  let load = 0;

  const fwd = () => new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const left = () => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const tmp = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);

  /** quota del terreno sotto un punto (marciapiedi e scale compresi), dall'alto di `above` */
  const groundAt = (x: number, z: number, from: number) => {
    tmp.set(x, from, z);
    const max = 3;
    const toi = phys.ray(tmp, down, max, collider);
    return toi < max ? from - toi : heightAt(x, z);
  };

  /** true (e quanto veloce) se davanti c'è un muro lungo lo spostamento d */
  const hitAhead = (d: THREE.Vector3) => {
    const len = d.length();
    if (len < 1e-4) return false;
    const dir = d.clone().divideScalar(len);
    const nose = 0.95;
    for (const h of [0.45, 0.95]) {
      tmp.set(pos.x, pos.y + h, pos.z);
      if (phys.ray(tmp, dir, len + nose, collider) < len + nose) return true;
    }
    return false;
  };

  /** il passo di fisica di chi guida */
  const drive = (dt: number, onThrow?: (push: THREE.Vector3) => void) => {
    // col carico: più massa, più in alto e tutta dietro
    const P = {
      ...PHYS,
      mass: PHYS.mass + load,
      maxAccel: (tuned ? TUNED : PHYS).maxAccel * (PHYS.mass / (PHYS.mass + load)) ** 1.5,
      power: (tuned ? TUNED : PHYS).power * (1 - load * 0.004),
      inertia: PHYS.inertia + load * 0.4,
      cgHeight: PHYS.cgHeight + load * 0.002,
    };
    const padGas = pad.gas > 0.05 ? pad.gas : 0;
    const padBrake = pad.brake > 0.05 ? pad.brake : 0;
    const gas = controls ? Math.max(keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0, padGas) : 0;
    const brk = controls
      ? Math.max(keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0, padBrake)
      : 0;
    const lock = controls && keys.has('Space');
    const l = controls && (keys.has('KeyA') || keys.has('ArrowLeft'));
    const r = controls && (keys.has('KeyD') || keys.has('ArrowRight'));
    const steerIn = l || r ? (l ? 1 : 0) - (r ? 1 : 0) : controls ? -pad.move.x : 0;
    horn = controls && keys.has('KeyH');

    // sterzo: più si va forte, meno gira; impennato il davanti non tocca e non sterza
    const max = P.steerMax / (1 + Math.abs(vx) * P.steerFade);
    // (col 70cc in impennata si sterza col corpo: un po' si gira)
    const want = steerIn * max * (wheelie > 0.15 ? (tuned ? 0.4 : 0.2) : 1);
    steerAngle += Math.max(-P.steerRate * dt, Math.min(P.steerRate * dt, want - steerAngle));
    steer = steerAngle / P.steerMax;

    // spinta: potenza costante col variatore, limitata da quanto la gomma dietro tiene
    const L = P.wheelbase;
    // il baricentro arretra: a = distanza dalla ruota davanti, b = da quella dietro
    const back = (load * (L / 2 + 0.15)) / P.mass;
    const a = L / 2 + back;
    const b = L / 2 - back;
    const reversing = brk > 0 && vx < 0.6 && !gas && stoppie < 0.02;
    // il tasto dei numeri (KeyX è RB sul controller): col gas impenna, col freno fa lo stoppino
    const pull = tuned && controls && ['ShiftLeft', 'ShiftRight', 'KeyX'].some((k) => keys.has(k));
    /** quanto frena: con la coda per aria c'è solo la ruota davanti */
    const braking = P.brake * brk * (stoppie > 0.08 ? STOPPIE.grip : 1);
    let fx = 0; // forza lungo il motorino sulla ruota dietro (N)
    const nRear = (P.mass * P.g * a) / L;
    const nFront = (P.mass * P.g * b) / L;
    // la gomma più carica è anche più rigida di lato: se no col carico la coda scapperebbe da sola
    const stiffF = (P.stiffness * 2 * b) / L;
    const stiffR = (P.stiffness * 2 * a) / L;
    if (gas > 0 && !airborne) {
      const acc = Math.min(P.maxAccel, P.power / (P.mass * Math.max(Math.abs(vx), 1.4)));
      fx = Math.min(acc * P.mass * gas, 0.8 * P.grip * nRear * 1.2);
    }
    throttle = gas;
    // trasferimento di carico: accelerando pesa il dietro, frenando il davanti
    const ax = fx / P.mass - (vx > 0 ? braking : 0);
    const shift = (P.mass * ax * P.cgHeight) / L;
    const nf = Math.max(80, nFront - shift);
    const nr = Math.max(80, nRear + shift);

    // longitudinale
    let dv =
      fx / P.mass - P.drag * vx * Math.abs(vx) - Math.sign(vx) * P.roll * Math.min(1, Math.abs(vx));
    if (brk > 0 && vx > 0.6) dv -= braking;
    if (lock && Math.abs(vx) > 0.1) dv -= Math.sign(vx) * P.lockBrake;
    vx += dv * dt;
    if (!gas && brk > 0 && vx > 0 && vx < 0.6) vx = Math.max(0, vx - 3 * dt);
    if (reversing) vx += (-P.reverse - vx) * Math.min(1, dt * 3);
    if (!gas && !brk && Math.abs(vx) < 0.15) vx = 0;

    // in pianta: sotto pochi m/s si gira come una bicicletta spinta, sopra le gomme possono scivolare
    if (airborne) {
      // in aria non si sterza: gira com'era
    } else if (Math.abs(vx) < P.slowBlend) {
      yawRate = (vx * Math.tan(steerAngle)) / L;
      vy *= Math.max(0, 1 - dt * 8);
    } else {
      const sub = 4;
      const h = dt / sub;
      for (let i = 0; i < sub; i++) {
        // angoli di deriva (+ a sinistra) e forze laterali, tagliate da quanto tiene ogni gomma
        const af = steerAngle - Math.atan2(vy + a * yawRate, Math.abs(vx));
        const ar = -Math.atan2(vy - b * yawRate, Math.abs(vx));
        const capF = P.grip * nf;
        // la gomma dietro divide l'aderenza fra spinta (o freno bloccato) e curva: è la trazione posteriore
        // e col gas giù in basso la gomma dietro (piccola e liscia) molla: il posteriore scoda; sopra i ~55 km/h no
        const low = Math.max(0, Math.min(1, (15 - Math.abs(vx)) / 7));
        const rearMu = lock ? P.lockGrip : P.grip * (1 - P.loose * gas * low);
        const used = lock ? P.lockBrake * P.mass * 0.5 : fx;
        const capR = Math.sqrt(Math.max(0, (rearMu * nr) ** 2 - used ** 2)) + 40;
        const fyf = Math.max(-capF, Math.min(capF, stiffF * af));
        const fyr = Math.max(-capR, Math.min(capR, stiffR * ar));
        // (vx e vy sono nel sistema del motorino, che gira: il termine con yawRate tiene ferma la velocità nel
        // mondo; senza quello su vx, girando di traverso il motorino guadagnava velocità dal nulla)
        const vy0 = vy;
        vy += ((fyf * Math.cos(steerAngle) + fyr) / P.mass - vx * yawRate) * h;
        vx += (vy0 * yawRate - (fyf * Math.sin(steerAngle)) / P.mass) * h;
        yawRate += ((a * fyf * Math.cos(steerAngle) - b * fyr) / P.inertia) * h;
        yawRate *= 1 - h * 0.6;
      }
    }

    // impennata: partendo a gas pieno, finché la spinta supera ~3,5 m/s²
    const lift =
      gas > 0.9 && !airborne && vx < 9 ? Math.max(0, (fx / P.mass - 3.6 + load * 0.035) * 0.2) : 0;
    if (tuned && !airborne && (pull || wheelie > 0.45 || (wheelieV !== 0 && wheelie > 0.02))) {
      // sale finché si tira col gas aperto; mollando ricade
      const W = WHEELIE;
      const rising = pull && gas > 0.4 && (vx > W.minSpeed || wheelie > 0.1);
      const goal = rising
        ? (wheelie > W.sweet ? W.sweetUp : W.up) * (1 + load * 0.006)
        : brk > 0
          ? -W.brake
          : gas > 0.4
            ? -W.sag
            : -W.drop;
      wheelieV += (goal - wheelieV) * Math.min(1, dt * 7);
      wheelie += wheelieV * dt;
      if (wheelie <= 0) {
        // la ruota torna a terra: una botta, più forte da più in alto
        if (wheelieV < -0.9) sfx.crash([pos.x, pos.y, pos.z], Math.min(0.4, -wheelieV / 6));
        wheelie = wheelieV = 0;
      } else if (wheelie > W.flip && onThrow) {
        // troppo: si ribalta, e Fred va giù di schiena
        const back = fwd()
          .multiplyScalar(vx * 0.6 - 1.5)
          .setY(1.6);
        sfx.carCrash([pos.x, pos.y + 0.3, pos.z], 0.5);
        crashes++;
        crashOut(onThrow, back);
        return;
      }
    } else {
      wheelieV = 0;
      wheelie +=
        ((lift > 0 ? Math.min(0.42, lift) : 0) - wheelie) * Math.min(1, dt * (lift > 0 ? 2.2 : 4));
    }

    // stoppino: frenando col tasto dei numeri si alza la coda (se era impennato, prima torna giù il davanti)
    const nose =
      pull &&
      brk > 0.3 &&
      !gas &&
      !airborne &&
      wheelie < 0.03 &&
      vx > STOPPIE.end &&
      (stoppie > 0.02 || vx > STOPPIE.minSpeed);
    if (nose || stoppie > 0) {
      const T = STOPPIE;
      const goal = nose
        ? (stoppie > T.sweet ? T.sweetUp : T.up) / (1 + load * 0.02)
        : brk > 0.3 && vx > T.end
          ? -T.sag
          : -T.drop;
      stoppieV += (goal - stoppieV) * Math.min(1, dt * 7);
      stoppie += stoppieV * dt;
      if (stoppie <= 0) {
        if (stoppieV < -0.9) sfx.crash([pos.x, pos.y, pos.z], Math.min(0.4, -stoppieV / 6));
        stoppie = stoppieV = 0;
      } else if (stoppie > T.flip && onThrow) {
        // troppo: Fred passa sopra il manubrio
        const over = fwd()
          .multiplyScalar(vx * 0.8 + 2.5)
          .setY(2.2);
        sfx.carCrash([pos.x, pos.y + 0.3, pos.z], 0.5);
        crashes++;
        crashOut(onThrow, over);
        return;
      }
    }

    // spostamento
    yaw = wrap(yaw + yawRate * dt);
    const f = fwd();
    const lf = left();
    const move = f
      .clone()
      .multiplyScalar(vx * dt)
      .addScaledVector(lf, vy * dt);
    // di traverso troppo (la coda è partita e non l'hai ripresa): si scivola giù, Fred e motorino per terra
    const slip = Math.atan2(Math.abs(vy), Math.abs(vx));
    if (onThrow && !airborne && Math.hypot(vx, vy) > P.lowsideSpeed && slip > P.lowsideSlip) {
      const wv = f.clone().multiplyScalar(vx).addScaledVector(lf, vy);
      sfx.carCrash([pos.x, pos.y + 0.3, pos.z], Math.min(1, wv.length() / 15) * 0.7);
      crashes++;
      crashOut(onThrow, wv.multiplyScalar(0.9).setY(1.2));
      return;
    }
    if (hitAhead(move)) {
      // contro un muro: piano rimbalza, forte Fred va giù
      const v = Math.hypot(vx, vy);
      sfx.carCrash([pos.x, pos.y + 0.5, pos.z], Math.min(1, v / 15) * 0.7);
      crashes++;
      if (v > P.throwSpeed && onThrow) {
        // forte: Fred va giù e rotola, il motorino rimbalza indietro e cade di lato strisciando
        vx *= -0.25;
        vy *= 0.3;
        yawRate = (vy >= 0 ? 1 : -1) * 2.5;
        crashOut(
          onThrow,
          f
            .clone()
            .multiplyScalar(v * 0.35)
            .setY(1.5 + v * 0.08),
        );
        return;
      }
      vx *= -0.2;
      vy *= 0.2;
      yawRate *= 0.3;
      move.set(0, 0, 0);
    }
    const nx = pos.x + move.x;
    const nz = pos.z + move.z;
    // terreno sotto le due ruote
    const gf = groundAt(nx + f.x * MOPED.axle, nz + f.z * MOPED.axle, pos.y + P.step + 0.05);
    const gr = groundAt(nx - f.x * MOPED.axle, nz - f.z * MOPED.axle, pos.y + P.step + 0.05);
    const g = Math.max(gf, gr);
    if (g > pos.y + P.step) {
      // gradino troppo alto: fermo lì
      vx *= -0.1;
      vy = 0;
    } else {
      pos.x = nx;
      pos.z = nz;
      if (g >= pos.y - 0.04) {
        // a terra (anche salendo un marciapiede, che costa un po' di velocità)
        if (g > pos.y + 0.06) vx *= 0.9;
        if (airborne && vyAir < -5) sfx.crash([pos.x, pos.y, pos.z], Math.min(0.6, -vyAir / 20));
        pos.y = g;
        vyAir = 0;
        airborne = false;
      } else {
        // giù da un gradino o da un dosso: si vola un attimo
        if (!airborne) vyAir = Math.min(0, vyAir);
        airborne = true;
        vyAir -= P.g * dt;
        pos.y = Math.max(g, pos.y + vyAir * dt);
        if (pos.y <= g + 1e-3) airborne = false;
      }
    }
    speed = vx;
    // piega: quanto serve a reggere la curva (+ a destra), più un po' quando la coda scappa
    const latAcc = vx * yawRate;
    const wantLean = airborne ? lean : -Math.atan(latAcc / P.g) * 0.95;
    lean += (Math.max(-0.85, Math.min(0.85, wantLean)) - lean) * Math.min(1, dt * 8);
    // beccheggio: pendenza fra le ruote, impennata, affonda frenando
    const slope = Math.atan2(gf - gr, L);
    const dive = brk > 0 && vx > 1 && !stoppie ? -0.05 * brk : 0;
    pitch += (slope + wheelie - stoppie + dive - pitch) * Math.min(1, dt * 10);
  };

  let crashes = 0;

  /** caduta: Fred va giù (onThrow lo fa diventare un pupazzo di pezza), il motorino si sdraia e striscia */
  function crashOut(onThrow: (push: THREE.Vector3) => void, push: THREE.Vector3) {
    fallen = true;
    sliding = true;
    fallSide = lean !== 0 ? Math.sign(lean) : vy > 0 ? 1 : -1;
    slideVel.copy(fwd()).multiplyScalar(vx).addScaledVector(left(), vy);
    slideSpin = yawRate;
    throttle = steer = 0;
    horn = false;
    onThrow(push);
  }

  /** il motorino sdraiato che striscia sull'asfalto finché si ferma (lo calcola chi guidava) */
  const slide = (dt: number) => {
    const sp = slideVel.length();
    const dec = PHYS.scrape * dt;
    if (sp <= dec) {
      slideVel.set(0, 0, 0);
      sliding = false;
    } else slideVel.multiplyScalar((sp - dec) / sp);
    yaw = wrap(yaw + slideSpin * dt);
    slideSpin *= Math.max(0, 1 - dt * 1.5);
    const move = slideVel.clone().multiplyScalar(dt);
    if (hitAhead(move)) {
      sfx.crash([pos.x, pos.y + 0.3, pos.z], Math.min(0.5, sp / 20));
      slideVel.multiplyScalar(-0.2);
      slideSpin *= 0.5;
    } else {
      pos.x += move.x;
      pos.z += move.z;
    }
    pos.y = groundAt(pos.x, pos.z, pos.y + PHYS.step);
    lean += (fallSide * 1.42 - lean) * Math.min(1, dt * 10);
    pitch += (0 - pitch) * Math.min(1, dt * 6);
    speed = sp;
    vx = vy = yawRate = wheelie = wheelieV = stoppie = stoppieV = steerAngle = 0;
  };
  const sendState = () =>
    send({
      t: 'moped',
      pos: [pos.x, pos.y, pos.z],
      yaw,
      lean,
      pitch,
      speed,
      throttle,
      steer,
      horn,
      fallen,
    });

  const place = () => {
    root.position.copy(pos);
    root.rotation.y = yaw;
    leanG.rotation.x = lean;
    pitchG.rotation.z = pitch;
    // impennato gira attorno alla gomma, che resta appoggiata: il perno (a terra) si alza e va avanti di quel che serve
    const [sin, cos] = [Math.sin(pitch), Math.cos(pitch)];
    // e nello stoppino attorno a quella davanti (dal beccheggio solo, così lo vede giusto anche chi guarda; le discese
    // sono meno ripide di così e restano come prima)
    const nose = THREE.MathUtils.smoothstep(-pitch, 0.12, 0.32) * 2 * MOPED.axle;
    pitchG.position.x = -MOPED.axle + MOPED.wheelR * sin + nose * (1 - cos);
    pitchG.position.y = MOPED.wheelR * (1 - cos) - nose * sin;
    if (steerG) steerG.rotation.y = steer * 0.5;
    body.setNextKinematicTranslation({ x: pos.x, y: pos.y, z: pos.z });
    body.setNextKinematicRotation(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    );
  };
  body.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true);
  place();

  const self = {
    /** il 70cc e la sua marmitta sono montati (li compra Fred da Prigozhin) */
    get tuned() {
      return tuned;
    },
    set tuned(on: boolean) {
      if (on === tuned) return;
      tuned = on;
      race.visible = on;
      if (stock) stock.visible = !on;
      engine.voice(on ? 'motorino70' : 'motorino', on ? 'corsa' : '');
    },
    /** quanto è impennato (rad) */
    get wheelie() {
      return wheelie;
    },
    /** quanto è alta la coda nello stoppino (rad) */
    get stoppie() {
      return stoppie;
    },
    collider: collider as RAPIER.Collider,
    get rider() {
      return rider;
    },
    get mine() {
      return !!selfId && rider === selfId;
    },
    get position() {
      return pos;
    },
    get yaw() {
      return yaw;
    },
    get speed() {
      return speed;
    },
    get honks() {
      return honks;
    },
    get crashes() {
      return crashes;
    },
    /** c'è già qualcosa legato dietro */
    get loaded() {
      return !!cargo;
    },
    get fallen() {
      return fallen;
    },
    /** la roba legata sul portapacchi: di traverso, appoggiata all'asse, con due elastici attorno (null: niente) */
    setLoad(o: { kind: ItemKind; obj: THREE.Object3D } | null) {
      cargo?.removeFromParent();
      cargo = null;
      load = o ? heavyMass(o.kind) : 0;
      if (!o) return;
      cargo = new THREE.Group();
      const turn = new THREE.Group();
      turn.add(o.obj);
      cargo.add(turn);
      const box = new THREE.Box3().setFromObject(turn);
      // il lato lungo di traverso: sporge ai fianchi, non nella schiena di Fred
      if (box.max.x - box.min.x > box.max.z - box.min.z) {
        turn.rotation.y = Math.PI / 2;
        box.setFromObject(turn);
      }
      const size = box.getSize(new THREE.Vector3());
      const mid = box.getCenter(new THREE.Vector3());
      // lo zero è il bordo davanti dell'asse: la roba più stretta dell'asse ci sta in mezzo, l'altra sporge dietro
      const deep = Math.max(size.x, MOPED.rackDeep);
      turn.position.set(-deep / 2 - mid.x, -box.min.y, -mid.z);
      for (const s of [-1, 1]) cargo.add(strap(cargo, turn, s, size.z));
      cargo.position.set(MOPED.rack[0] + MOPED.axle, MOPED.rack[1], 0);
      pitchG.add(cargo);
    },
    /** visuale da fuori (V): il mio pupazzo seduto si vede */
    set showSelf(on: boolean) {
      showSelf = on;
      dressRider();
    },
    /** i tasti arrivano al motorino solo quando ci sei sopra e non hai menu aperti */
    set controls(on: boolean) {
      controls = on;
      if (!on) keys.clear();
    },
    attach(id: string, s: (m: ClientMessage) => void) {
      selfId = id;
      send = s;
    },
    /** stato dal server: chi è sopra e, se non sono io, dove sta */
    apply(m: MopedState, players: PlayerState[], now: number) {
      const wasMine = rider === selfId && !!selfId;
      rider = m.rider;
      if (sliding) {
        // sto ancora strisciando io: la posizione la decido io finché si ferma
      } else if (rider !== selfId || !selfId) {
        fallen = !!m.fallen;
        restLean = fallen ? m.lean : 0;
        target.set(...m.pos);
        targetYaw = m.yaw;
        targetAt = now;
        speed = m.speed;
        throttle = m.throttle;
        steer = m.steer;
        if (m.horn && !lastHorn) sfx.honk(m.pos);
        lastHorn = m.horn;
        horn = m.horn;
        lean += (m.lean - lean) * 0.5;
        pitch += (m.pitch - pitch) * 0.5;
        if (wasMine || !rider) {
          // appena sceso (o di nessuno): fermo dove sta
          vx = vy = yawRate = 0;
        }
      } else if (!wasMine) {
        // appena salito: parte da fermo dove l'ha lasciato il server
        pos.set(...m.pos);
        yaw = m.yaw;
        vx = vy = yawRate = wheelie = wheelieV = stoppie = stoppieV = 0;
        steerAngle = 0;
        // se era per terra Fred lo tira su
        fallen = false;
        lean = pitch = 0;
      }
      lastPlayers = players;
      dressRider();
    },
    /** prima del passo di fisica: guida (se tocca a me) o segui gli snapshot */
    preStep(dt: number, onThrow?: (push: THREE.Vector3) => void) {
      if (sliding) {
        slide(Math.min(dt, 1 / 20));
        const t = performance.now();
        if (!sliding || t - lastSend > SEND_MS) {
          lastSend = t;
          sendState();
        }
        if (!sliding) {
          target.copy(pos);
          targetYaw = yaw;
          restLean = lean;
        }
      } else if (rider && rider === selfId && !fallen) {
        drive(Math.min(dt, 1 / 20), onThrow);
        const t = performance.now();
        if (!sliding && t - lastSend > SEND_MS) {
          lastSend = t;
          sendState();
        }
      } else if (rider && rider !== selfId) {
        // chi guarda: verso l'ultimo snapshot, un passo avanti per la velocità
        const ahead = Math.min(0.25, (Date.now() - targetAt) / 1000);
        tmp.copy(target).addScaledVector(fwd(), speed * Math.max(0, ahead));
        pos.lerp(tmp, Math.min(1, dt * 12));
        yaw = wrap(yaw + wrap(targetYaw - yaw) * Math.min(1, dt * 12));
      } else {
        // parcheggiato: dov'è, dritto e fermo (all'alba il server lo riporta al garage)
        pos.lerp(target, Math.min(1, dt * 6));
        // (da poco sopra: da più in alto saliva sulla roba che qualcuno gli porta vicino)
        pos.y = groundAt(pos.x, pos.z, Math.max(pos.y, heightAt(pos.x, pos.z)) + PHYS.step);
        yaw = wrap(yaw + wrap(targetYaw - yaw) * Math.min(1, dt * 6));
        // (per terra resta sdraiato com'è caduto)
        lean += (restLean - lean) * Math.min(1, dt * 6);
        pitch += (0 - pitch) * Math.min(1, dt * 4);
        speed = throttle = steer = 0;
      }
      place();
    },
    /** cosa si vede e si sente (dopo il passo) */
    update(dt: number) {
      wheelSpin -= (speed / MOPED.wheelR) * dt;
      if (rearWheel) rearWheel.rotation.z = wheelSpin;
      // il due tempi: sempre su di giri quando si dà gas, il minimo che borbotta quando c'è qualcuno sopra
      const on = !!rider;
      // i giri salgono di colpo quando si apre e cadono più piano: è lì che un due tempi suona cattivo
      const want = Math.min(
        1,
        0.1 +
          throttle * 0.42 +
          Math.min(1, Math.abs(speed) / 26) * 0.42 +
          Math.max(0, pitch) * 0.12,
      );
      revs += (want - revs) * Math.min(1, dt * (want > revs ? 6.5 : 3));
      engine.set(
        on,
        revs,
        rider === selfId && selfId ? null : [pos.x, pos.y + 0.4, pos.z],
        throttle,
      );
    },
    /** dove mettere gli occhi e il corpo di chi guida (per player.setRide) */
    seatWorld() {
      root.updateMatrixWorld();
      const seat = new THREE.Vector3(MOPED.seat[0] + MOPED.axle, MOPED.seat[1], 0).applyMatrix4(
        model.matrixWorld,
      );
      const eye = new THREE.Vector3(
        MOPED.seat[0] + MOPED.axle + 0.08,
        MOPED.seat[1] + EYE,
        0,
      ).applyMatrix4(model.matrixWorld);
      return { seat, eye, lean };
    },
    /** per le prove dalla console: fermo in un punto, col muso verso yaw (vale per chi lo guida) */
    teleport(x: number, z: number, y: number) {
      pos.set(x, groundAt(x, z, heightAt(x, z) + 2), z);
      yaw = y;
      vx = vy = yawRate = wheelie = wheelieV = stoppie = stoppieV = steerAngle = 0;
      place();
    },
    /** punto da guardare per salirci */
    point() {
      return pos.clone().setY(pos.y + 0.6);
    },
    /** dove scendere: a sinistra, o a destra, o dietro */
    exitSpot(blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean) {
      const from = pos.clone().setY(pos.y + 0.9);
      const lf = left();
      const f = fwd();
      for (const d of [lf, lf.clone().negate(), f.clone().negate()]) {
        const to = from.clone().addScaledVector(d, 0.9);
        if (!blocked(from, to)) return to.setY(groundAt(to.x, to.z, pos.y + 1.2));
      }
      return pos.clone().setY(pos.y + 1);
    },
  };
  return self;
}
