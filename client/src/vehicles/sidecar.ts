import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import {
  NAVI_SHORE_X,
  type ClientMessage,
  type PlayerState,
  type SidecarState,
} from '@game/shared';
import { assetMesh } from '../assets';
import { AXLE, DIAL, GETAWAY_REAR, SEDAN_PARTS, STEERING } from '../assets/catalog/veicoli/veicoli';
import { createEngine, createTyres, sfx } from '../audio/sfx';
import { makePuppetRig } from '../characters/puppet';
import { sitOn, type SeatKind } from '../characters/sit';
import type { Physics } from '../world/physics';
import { pad } from '../ui/gamepad';

// La moto col sidecar delle villette (docs/design.md, «Le villette», colpo 3): certe notti sta nel cortile di una
// villetta (sidecarVilla in shared/items.ts), troppo grossa per il baule. La guida chiunque; la muove il client di
// chi ci sta sopra (come il motorino), gli altri seguono gli snapshot; il server tiene chi la guida e dov'è e, se
// all'alba è alla base, la vende. Il motore è vecchio e fa un gran baccano. È anche la moto del quinto nel colpo in
// banca, e lì ci si deve scappare (Phil, 24 dicembre: «rendi la fisica di guida decente»): vedi MOTO e driveMoto.

// Lo stesso codice muove i due mezzi da rubare per il colpo in banca (docs/colpo-banca.md): il furgone delle armi, che
// finché non lo si ferma gira da solo (lo muove il server), e l'auto della fuga.

const PHYS = {
  /** spinta (m/s²), velocità massima e in retro (m/s), freno, aria */
  accel: 3.4,
  top: 17,
  reverse: 2.5,
  brake: 7,
  drag: 0.6,
  /** sterzo massimo da fermo e quanto si stringe con la velocità; passo (m) */
  steerMax: 0.8,
  steerFade: 0.16,
  steerRate: 2.4,
  wheelbase: 1.5,
  /** quanto tira verso la moto accelerando (rad/s a gas pieno) */
  pull: 0.12,
  /** gradino che sale da sola (m) */
  step: 0.28,
};
/**
 * La guida della moto [proposta]. La velocità è un vettore: il muso gira con lo sterzo e le gomme lo inseguono finché
 * tengono, poi si va di traverso. Col freno a mano (SPAZIO) il dietro scivola; col gas a fondo nelle curve strette si
 * allarga un po'. Tre ruote: non si piega, si corica in fuori, e curvando a destra la ruota del sidecar si alza.
 */
const MOTO = {
  accel: 7.2,
  top: 28,
  reverse: 4.5,
  brake: 11,
  roll: 0.7,
  /** freno motore a gas chiuso, a tutta velocità (m/s²) */
  engine: 1.6,
  /** sterzo da fermi (rad), quanto si stringe con la velocità, quanto è svelto (rad/s) */
  steerMax: 0.62,
  steerFade: 0.055,
  steerRate: 3.2,
  wheelbase: 1.5,
  /** quanta curva regge (m/s²), quanto in fretta le gomme fermano lo scivolare di lato, col freno a mano, a gas pieno */
  corner: 11,
  grip: 15,
  handGrip: 3.4,
  powerLoss: 0.4,
  /** quanto è pronta a girare (1/s) */
  turn: 9,
  /** quanto tira verso la moto partendo a gas aperto (rad/s): in velocità va dritta */
  pull: 0.03,
  step: 0.3,
  gravity: 13,
  /** ogni carico d'oro toglie un po' di spinta; una gomma a terra toglie punta e tenuta */
  load: 0.025,
  flat: 0.72,
};
/** l'asse della forcella, nel sistema della moto (blender/moto-sidecar/moto.py) */
const FORK = new THREE.Vector3(-0.31, 0.65, 0).normalize();
/** a che velocità si cambia (m/s): il motore sale e ricade a ogni marcia */
const GEARS = [0, 7, 13, 20, 30];
const SEND_MS = 60;
type RideKind = 'sidecar' | 'van' | 'auto';
/** come ci si siede (characters/sit.ts) */
const POSE: Record<RideKind, SeatKind> = { sidecar: 'moto', van: 'van', auto: 'fuga' };
interface Spec {
  phys: typeof PHYS;
  /** dove si siede e quanto stanno sopra gli occhi, nel sistema del mezzo (davanti +x) */
  seat: THREE.Vector3;
  eye: number;
  /** la scatola solida: mezze misure e centro */
  half: [number, number, number];
  at: [number, number, number];
  /** da dove guarda se c'è un muro: quanto davanti al centro, e a che lati (z) */
  reach: number;
  sides: number[];
  /** mezzo passo, per la pendenza; quanto di lato si scende */
  axle: number;
  out: number;
  /** la guida della moto (driveMoto) invece di quella semplice dei mezzi da rubare */
  moto?: boolean;
  /** la visuale da fuori: quanto indietro, a che altezza guarda, di quanto sta più su, dove punta */
  view: { dist: number; look: number; up: number; aim: number };
  model(): ReturnType<typeof assetMesh>;
}
/** i raggi delle ruote della moto */
const WHEEL_R: [string, number][] = [
  ['ruota-ant', 0.33],
  ['ruota-post', 0.33],
  ['ruota-sc', 0.3],
];
/** monta un volante sul piantone; gira col pezzo «sterzo» */
function mountWheel(
  m: ReturnType<typeof assetMesh>,
  id: string,
  at: [number, number, number],
  tilt: number,
) {
  const holder = new THREE.Group();
  holder.position.set(...at);
  holder.rotation.z = tilt;
  const ring = assetMesh(id).group;
  holder.add(ring);
  m.group.add(holder);
  m.tags.sterzo = ring;
}
const SPEC: Record<RideKind, Spec> = {
  sidecar: {
    phys: { ...PHYS, top: MOTO.top },
    moto: true,
    seat: new THREE.Vector3(-0.15, 0.78, 0),
    eye: 0.75,
    half: [1.05, 0.45, 0.8],
    at: [0, 0.5, 0.45],
    reach: 1.1,
    sides: [0, 0.85],
    axle: 0.75,
    out: 1,
    view: { dist: 4.4, look: 1.15, up: 1.1, aim: 0.8 },
    model() {
      const m = assetMesh('moto-sidecar');
      // la ruota davanti gira anche con la forcella
      m.group.updateMatrixWorld(true);
      if (m.tags.sterzo && m.tags['ruota-ant']) m.tags.sterzo.attach(m.tags['ruota-ant']);
      return m;
    },
  },
  van: {
    phys: { ...PHYS, accel: 4, top: 21, reverse: 4, wheelbase: 2.9, steerMax: 0.62, pull: 0 },
    seat: new THREE.Vector3(0.72, 0.95, -0.47),
    eye: 0.78,
    half: [2.45, 0.8, 0.95],
    at: [0, 1.25, 0],
    reach: 2.5,
    sides: [-0.8, 0, 0.8],
    axle: 1.45,
    out: 1.7,
    view: { dist: 6.6, look: 1.9, up: 1.5, aim: 1.35 },
    model() {
      const m = assetMesh('van-armi');
      m.group.add(assetMesh('van-armi-interni').group);
      const dash = assetMesh('van-armi-quadro');
      dash.group.position.set(1.36, 1.2, -0.47);
      dash.group.rotation.z = -0.55;
      m.group.add(dash.group);
      Object.assign(m.tags, dash.tags);
      mountWheel(m, 'van-armi-volante', [1.12, 1.2, -0.47], -0.9);
      return m;
    },
  },
  auto: {
    phys: {
      ...PHYS,
      accel: 6.5,
      top: 30,
      reverse: 5,
      brake: 10,
      wheelbase: AXLE.front - GETAWAY_REAR,
      steerMax: 0.62,
      pull: 0,
    },
    seat: new THREE.Vector3(-0.15, 0.47, -0.37),
    eye: 0.72,
    half: [2.03, 0.45, 0.8],
    at: [0, 0.75, 0],
    reach: 2.1,
    sides: [-0.7, 0, 0.7],
    axle: 1.2,
    out: 1.5,
    view: { dist: 5.2, look: 1.55, up: 1.35, aim: 1.25 },
    model() {
      const m = assetMesh('auto-fuga');
      if (m.tags.fari) m.tags.fari.visible = false;
      if (m.tags.stop) m.tags.stop.visible = false;
      // quadro e radio spenti: sul cruscotto resta solo la N
      for (const [name, o] of Object.entries(m.tags))
        if (
          name === 'radio-luce' ||
          (name.startsWith('marcia-') && name !== 'marcia-N') ||
          name.startsWith('assetto-')
        )
          o.visible = false;
      for (const x of [AXLE.front, GETAWAY_REAR])
        for (const z of [-0.715, 0.715]) {
          const w = assetMesh('auto-fuga-ruota').group;
          w.position.set(x, 0.3, z);
          if (z < 0) w.rotation.y = Math.PI;
          m.group.add(w);
        }
      mountWheel(m, 'auto-fuga-volante', [STEERING.x, STEERING.y, -0.37], STEERING.tilt);
      return m;
    },
  },
};

export type Sidecar = ReturnType<typeof createSidecar>;

export function createSidecar(
  scene: THREE.Scene,
  phys: Physics,
  heightAt: (x: number, z: number) => number,
  /** dove sta nel cortile prima che qualcuno la prenda */
  home: { pos: THREE.Vector3; yaw: number },
  apt: string,
  kind: RideKind = 'sidecar',
) {
  const spec = SPEC[kind];
  const { RAPIER: R, world } = phys;
  const root = new THREE.Group();
  const pitchG = new THREE.Group();
  root.add(pitchG);
  const m = spec.model();
  pitchG.add(m.group);
  // l'ombra segue il mezzo a ogni fotogramma (render/shadows.ts)
  root.userData.vehicle = true;
  scene.add(root);
  const seatAt = m.anchors.sella ? m.anchors.sella.clone() : spec.seat.clone();

  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  // la moto e il sidecar accanto (a +z): una scatola sola che li copre tutti e due
  const collider = world.createCollider(
    R.ColliderDesc.cuboid(...spec.half).setTranslation(...spec.at),
    body,
  );

  const tyres = spec.moto ? createTyres() : null;
  /** la moto: velocità sul piano (m/s), quanto gira (rad/s), quanto sale o cade, se è per aria */
  const vel = new THREE.Vector3();
  let spin = 0;
  let vy = 0;
  let air = false;
  let slip = 0;
  let hand = false;
  /** il corpo che si corica e molleggia: rollio e beccheggio con la loro velocità */
  const sway = { roll: 0, rollV: 0, dive: 0, diveV: 0, bump: 0, bumpV: 0, side: 0, push: 0 };
  let rolled = 0;
  /** i borsoni nella barchetta, e la gomma a terra */
  let loads = 0;
  let flat = false;
  const bags: THREE.Object3D[] = [];
  /** l'ultimo punto all'asciutto: chi finisce nel lago si ritrova lì, dalla parte da cui veniva */
  const dry = {
    pos: home.pos.clone(),
    yaw: home.yaw,
    t: 0,
    next: home.pos.clone(),
    nextYaw: home.yaw,
  };
  let wet = 0;
  let onRescue: (() => void) | null = null;

  const pos = home.pos.clone();
  let yaw = home.yaw;
  let pitch = 0;
  let speed = 0;
  let throttle = 0;
  let steer = 0;
  let steerAngle = 0;
  let rider: string | null = null;
  const target = pos.clone();
  let targetYaw = yaw;
  let targetAt = 0;
  let selfId = '';
  let send: (msg: ClientMessage) => void = () => {};
  let lastSend = 0;
  let controls = false;
  let crashes = 0;
  const keys = new Set<string>();
  const onKey = (e: KeyboardEvent) => {
    if (controls) keys.add(e.code);
  };
  const offKey = (e: KeyboardEvent) => keys.delete(e.code);
  const clear = () => keys.clear();
  addEventListener('keydown', onKey);
  addEventListener('keyup', offKey);
  addEventListener('blur', clear);

  const engine = createEngine();
  engine.voice(kind === 'auto' ? 'serie' : 'bucata', kind === 'auto' ? 'serie' : 'grosso');

  const fwd = () => new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const tmp = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  const groundAt = (x: number, z: number, from: number) => {
    tmp.set(x, from, z);
    const max = 3;
    const toi = phys.ray(tmp, down, max, collider);
    return toi < max ? from - toi : heightAt(x, z);
  };
  /** davanti c'è un muro lungo lo spostamento d (dal muso, e dal muso del sidecar) */
  const hitAhead = (d: THREE.Vector3) => {
    const len = d.length();
    if (len < 1e-4) return false;
    const dir = d.clone().divideScalar(len);
    const side = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)); // +z della moto: il sidecar
    const reach = len + spec.reach;
    for (const off of spec.sides)
      for (const h of [0.35, 0.8]) {
        tmp.set(pos.x, pos.y + h, pos.z).addScaledVector(side, off);
        if (phys.ray(tmp, dir, reach, collider) < reach) return true;
      }
    return false;
  };

  const drive = (dt: number) => {
    const P = spec.phys;
    const gas = controls ? Math.max(keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0, pad.gas) : 0;
    const brk = controls
      ? Math.max(keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0, pad.brake)
      : 0;
    const l = controls && (keys.has('KeyA') || keys.has('ArrowLeft'));
    const r = controls && (keys.has('KeyD') || keys.has('ArrowRight'));
    const steerIn = l || r ? (l ? 1 : 0) - (r ? 1 : 0) : controls ? -pad.move.x : 0;
    const max = P.steerMax / (1 + Math.abs(speed) * P.steerFade);
    steerAngle += Math.max(
      -P.steerRate * dt,
      Math.min(P.steerRate * dt, steerIn * max - steerAngle),
    );
    steer = steerAngle / P.steerMax;
    throttle = gas;
    // gas, freno, retro da fermi
    if (gas > 0) speed += P.accel * gas * (1 - Math.max(0, speed) / P.top) * dt;
    if (brk > 0) {
      if (speed > 0.3) speed = Math.max(0, speed - P.brake * brk * dt);
      else speed = Math.max(-P.reverse, speed - P.accel * 0.6 * brk * dt);
    }
    speed -= Math.sign(speed) * Math.min(Math.abs(speed), P.drag * dt + speed * speed * 0.002 * dt);
    // gira come una macchina; accelerando tira verso la moto (a sinistra), frenando verso il sidecar
    yaw = wrap(
      yaw +
        ((speed * Math.tan(steerAngle)) / P.wheelbase) * dt +
        (gas - brk * 0.6) * P.pull * Math.min(1, Math.abs(speed) / 4) * dt,
    );
    const move = fwd().multiplyScalar(speed * dt);
    if (hitAhead(move)) {
      if (Math.abs(speed) > 2) {
        sfx.carCrash([pos.x, pos.y + 0.5, pos.z], Math.min(1, Math.abs(speed) / 15) * 0.6);
        crashes++;
      }
      speed *= -0.2;
      return;
    }
    const nx = pos.x + move.x;
    const nz = pos.z + move.z;
    const f = fwd();
    const gf = groundAt(nx + f.x * spec.axle, nz + f.z * spec.axle, pos.y + P.step + 0.05);
    const gr = groundAt(nx - f.x * spec.axle, nz - f.z * spec.axle, pos.y + P.step + 0.05);
    const g = Math.max(gf, gr);
    if (g > pos.y + P.step) {
      speed *= -0.1;
      return;
    }
    pos.x = nx;
    pos.z = nz;
    // giù dai gradini cade con un po' di gravità, su li sale
    pos.y = g >= pos.y - 0.05 ? g : Math.max(g, pos.y - 6 * dt);
    pitch += (Math.atan2(gf - gr, spec.axle * 2) - pitch) * Math.min(1, dt * 8);
  };

  /** cosa c'è davanti andando verso dir: quanto è lontano e da che parte guarda (le rampe non contano) */
  const wallAhead = (dir: THREE.Vector3, len: number) => {
    const f = fwd();
    const side = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const [a, b] = [Math.abs(dir.dot(f)), Math.abs(dir.dot(side))];
    const [hx, , hz] = spec.half;
    // dal centro della scatola, su tutta la larghezza che si sposta
    const c = pos.clone().addScaledVector(side, spec.at[2]);
    const across = new THREE.Vector3(-dir.z, 0, dir.x);
    const wide = (a * hz + b * hx) * 0.92;
    const reach = a * hx + b * hz + len;
    let best: { d: number; n: THREE.Vector3 } | null = null;
    for (const w of [-1, -0.5, 0, 0.5, 1])
      for (const h of [0.38, 0.85]) {
        tmp.set(c.x, pos.y + h, c.z).addScaledVector(across, w * wide);
        const hit = phys.rayHit(tmp, dir, reach, collider);
        if (!hit || Math.abs(hit.normal.y) > 0.6) continue;
        const n = hit.normal.clone().setY(0);
        // già dentro a qualcosa: da lì si deve poter uscire
        if (n.lengthSq() < 0.1) continue;
        const d = hit.point.distanceTo(tmp) - (reach - len);
        if (!best || d < best.d) best = { d, n: n.normalize() };
      }
    return best;
  };

  const driveMoto = (dt: number) => {
    const M = MOTO;
    const on = (...k: string[]) => controls && k.some((x) => keys.has(x));
    const gas = controls ? Math.max(on('KeyW', 'ArrowUp') ? 1 : 0, pad.gas) : 0;
    const brk = controls ? Math.max(on('KeyS', 'ArrowDown') ? 1 : 0, pad.brake) : 0;
    hand = on('Space');
    const [l, r] = [on('KeyA', 'ArrowLeft'), on('KeyD', 'ArrowRight')];
    const steerIn = l || r ? (l ? 1 : 0) - (r ? 1 : 0) : controls ? -pad.move.x : 0;
    const f = fwd();
    const side = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    let vf = vel.dot(f);
    let vs = vel.dot(side);
    const v = Math.abs(vf);
    const hold = flat ? M.flat : 1;
    const top = M.top * (flat ? 0.8 : 1);
    const max = M.steerMax / (1 + v * M.steerFade);
    // torna dritto un po' più in fretta di quanto gira
    const rate = M.steerRate * (steerIn ? 1 : 1.5) * dt;
    steerAngle += Math.max(-rate, Math.min(rate, steerIn * max - steerAngle));
    steer = steerAngle / M.steerMax;
    throttle = gas;
    const was = vf;
    if (!air) {
      const heavy = 1 - loads * M.load;
      const drowned = pos.x > NAVI_SHORE_X && pos.y < -1;
      if (gas > 0 && !hand && !drowned)
        vf += M.accel * heavy * gas * (vf < 0 ? 1.6 : 1 - Math.pow(Math.max(0, vf) / top, 2)) * dt;
      if (brk > 0) {
        if (vf > 0.4) vf = Math.max(0, vf - M.brake * hold * brk * dt);
        else if (!drowned) vf = Math.max(-M.reverse, vf - M.accel * 0.6 * brk * dt);
      }
      const drag = M.roll + (gas > 0 ? 0 : M.engine * Math.min(1, v / 12)) + (hand ? 2.6 : 0);
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), drag * dt);
      if (drowned) vf *= Math.exp(-3 * dt);
      // in salita si fatica, in discesa si prende velocità (da ferma sta: è in marcia)
      if (v > 0.5 || gas > 0) vf -= 8.5 * Math.sin(pitch) * dt;
      // il muso gira come vuole lo sterzo, finché le gomme tengono; di traverso col freno a mano gira di più
      const most = (M.corner * hold * (hand ? 1.7 : 1)) / Math.max(3, v);
      const want =
        Math.max(-most, Math.min(most, (vf * Math.tan(steerAngle)) / M.wheelbase)) +
        (gas - brk) * M.pull * Math.min(1, v / 3) * Math.max(0, 1 - v / 9);
      spin += (want - spin) * Math.min(1, dt * M.turn);
      // le gomme fermano lo scivolare di lato, fino a quanto tengono
      const power = 1 - M.powerLoss * gas * Math.min(1, Math.abs(steer) * 1.6) * (v < 16 ? 1 : 0.4);
      const grip = (hand ? M.handGrip : M.grip * power) * hold;
      const bite = Math.min(Math.abs(vs), grip * dt);
      vs -= Math.sign(vs) * bite;
      // uscendo dalla scivolata col gas, un po' di quella velocità torna in avanti
      if (!hand && gas > 0 && vf > 1) vf += bite * 0.45 * gas;
      slip = Math.min(1, Math.max(0, (Math.abs(vs) - 0.7) / 4) + (hand && v > 3 ? 0.35 : 0));
    } else {
      slip = 0;
      spin *= Math.exp(-0.6 * dt);
    }
    const lat = spin * vf;
    vel.copy(f).multiplyScalar(vf).addScaledVector(side, vs);
    yaw = wrap(yaw + spin * dt);

    // i muri: ci si striscia lungo, e si perde solo quello che ci andava contro
    for (let k = 0; k < 2; k++) {
      const len = vel.length() * dt;
      if (len < 1e-4) break;
      const dir = vel.clone().normalize();
      const w = wallAhead(dir, len);
      if (!w) break;
      const into = -vel.dot(w.n);
      if (into <= 0) break;
      if (into > 2.5) {
        sfx.carCrash([pos.x, pos.y + 0.5, pos.z], Math.min(1, into / 15) * 0.7);
        crashes++;
        sway.diveV -= Math.min(2.2, into * 0.16);
      }
      vel.addScaledVector(w.n, into * 1.18);
      vel.multiplyScalar(1 - Math.min(0.35, into * 0.02));
      // il muso si raddrizza lungo il muro
      const along = wrap(Math.atan2(-vel.z, vel.x) - yaw);
      if (Math.abs(along) < 1.2 && vel.length() > 1.5)
        yaw = wrap(yaw + along * Math.min(1, dt * 6));
      spin *= 0.6;
      if (k) vel.set(0, 0, 0);
    }
    speed = vel.dot(fwd());

    const flatten = air ? 1 : Math.cos(pitch);
    const nx = pos.x + vel.x * flatten * dt;
    const nz = pos.z + vel.z * flatten * dt;
    const g2 = fwd();
    const gf = groundAt(nx + g2.x * spec.axle, nz + g2.z * spec.axle, pos.y + M.step + 0.05);
    const gr = groundAt(nx - g2.x * spec.axle, nz - g2.z * spec.axle, pos.y + M.step + 0.05);
    const g = Math.max(gf, gr);
    if (g > pos.y + M.step + 0.04) {
      // un gradino troppo alto è un muro
      vel.multiplyScalar(-0.15);
      speed = vel.dot(fwd());
      return;
    }
    pos.x = nx;
    pos.z = nz;
    const fall = vy - M.gravity * dt;
    if (pos.y + fall * dt > g + 0.03) {
      // il terreno se ne va da sotto: si vola
      air = pos.y - g > 0.12 || air;
      vy = fall;
      pos.y += vy * dt;
    } else {
      if (air && vy < -2.5) {
        sfx.carCrash([pos.x, pos.y, pos.z], Math.min(1, -vy / 14) * 0.5);
        sway.bumpV += Math.max(-3, vy * 0.35);
      }
      air = false;
      // la spinta in su di una rampa resta addosso quando finisce
      const up = (g - pos.y) / Math.max(dt, 1e-3);
      vy = Math.max(-4, Math.min(9, vy + (up - vy) * Math.min(1, dt * 14)));
      if (Math.abs(vy) < 0.05) vy = 0;
      pos.y = g;
    }
    const slope = air ? pitch * (1 - dt * 0.5) : Math.atan2(gf - gr, spec.axle * 2);
    pitch += (slope - pitch) * Math.min(1, dt * 9);
    sway.side = air ? 0 : lat;
    sway.push = air ? 0 : (vf - was) / Math.max(dt, 1e-3);

    // nel lago il motore si spegne: dopo un attimo ci si ritrova dove si era ancora all'asciutto
    if (pos.y < -0.5 && pos.x > NAVI_SHORE_X - 6) {
      wet += dt;
      if (wet > 2.2) {
        pos.copy(dry.pos);
        yaw = dry.yaw;
        vel.set(0, 0, 0);
        speed = spin = steerAngle = vy = wet = 0;
        air = false;
        onRescue?.();
      }
    } else {
      wet = 0;
      dry.t += dt;
      if (!air && dry.t > 1.5) {
        // si tiene quello di prima: l'ultimo può essere già sull'orlo
        dry.t = 0;
        dry.pos.copy(dry.next);
        dry.yaw = dry.nextYaw;
        dry.next.copy(pos);
        dry.nextYaw = yaw;
      }
    }
  };

  /** il corpo della moto si corica in fuori, affonda in frenata, saltella; le ruote girano */
  const settle = (dt: number) => {
    const spring = (x: number, xv: number, to: number, k: number, c: number): [number, number] => {
      const nv = xv + ((to - x) * k - xv * c) * dt;
      return [x + nv * dt, nv];
    };
    // girando a sinistra la spinta va a destra, sul sidecar: poco; a destra la sua ruota si alza
    const lean = sway.side > 0 ? sway.side * 0.0045 : sway.side * 0.0125;
    [sway.roll, sway.rollV] = spring(
      sway.roll,
      sway.rollV,
      Math.max(-0.16, Math.min(0.06, lean)),
      90,
      11,
    );
    const nod = Math.max(-0.055, Math.min(0.04, sway.push * 0.0055));
    [sway.dive, sway.diveV] = spring(sway.dive, sway.diveV, nod, 120, 12);
    const rough = Math.min(1, Math.abs(speed) / 20) * (air ? 0 : 0.35);
    sway.bumpV += (Math.random() - 0.5) * rough * Math.sqrt(dt * 60);
    [sway.bump, sway.bumpV] = spring(sway.bump, sway.bumpV, 0, 260, 16);
    sway.bump = Math.max(-0.07, Math.min(0.04, sway.bump));
    rolled += speed * dt;
    const lock = hand && rider === selfId;
    for (const [tag, r] of WHEEL_R) {
      const w = m.tags[tag];
      if (w && !(lock && tag === 'ruota-post')) w.rotation.z = -(rolled / r) % (Math.PI * 2);
    }
    m.tags.sterzo?.quaternion.setFromAxisAngle(FORK, steer * MOTO.steerMax);
  };

  // il pupazzo di chi guida, per gli altri (io sono la videocamera)
  let riderPuppet: THREE.Object3D | null = null;
  let riderLook: string | undefined;
  let showSelf = false;
  let lastPlayers: PlayerState[] = [];
  const dressRider = () => {
    const p =
      rider && (rider !== selfId || showSelf) ? lastPlayers.find((x) => x.id === rider) : undefined;
    const look = p ? `${p.role}:${JSON.stringify(p.outfit ?? null)}` : undefined;
    if (look === riderLook) return;
    riderLook = look;
    riderPuppet?.removeFromParent();
    riderPuppet = null;
    if (!p) return;
    const rig = makePuppetRig(p.role ?? null, true, p.outfit);
    sitOn(rig, POSE[kind]);
    pitchG.add(rig.group);
    riderPuppet = rig.group;
  };

  const place = () => {
    root.position.copy(pos);
    // le lancette dell'auto della fuga (gli altri mezzi non ne hanno)
    const needle = (tag: string, part: number) =>
      m.tags[tag]?.rotation.set(DIAL.from + Math.min(1, part) * DIAL.span, 0, 0);
    needle(SEDAN_PARTS.speedo, (Math.abs(speed) * 3.6) / DIAL.kmh);
    needle(SEDAN_PARTS.tach, rider ? 0.13 + (Math.abs(speed) / spec.phys.top) * 0.6 : 0);
    if (m.tags.sterzo && !spec.moto) m.tags.sterzo.rotation.x = -steer * 2.5;
    root.rotation.y = yaw;
    pitchG.rotation.z = pitch + sway.dive;
    if (spec.moto) {
      // ci si corica attorno alla linea fra le ruote della moto: è la ruota del sidecar che sale
      pitchG.rotation.x = sway.roll;
      pitchG.position.y = Math.max(0, sway.bump * 0.6) + Math.min(0, sway.bump) * 0.3;
    }
    body.setNextKinematicTranslation({ x: pos.x, y: pos.y, z: pos.z });
    body.setNextKinematicRotation(
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    );
  };
  pos.y = groundAt(pos.x, pos.z, heightAt(pos.x, pos.z) + 1.5);
  target.copy(pos);
  body.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true);
  place();

  return {
    apt,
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
    /** com'è la visuale da fuori di questo mezzo */
    view: spec.view,
    get speed() {
      return speed;
    },
    get crashes() {
      return crashes;
    },
    set showSelf(on: boolean) {
      showSelf = on;
      dressRider();
    },
    set controls(on: boolean) {
      controls = on;
      if (!on) keys.clear();
    },
    /** qualcuno seduto al posto di guida che non è un giocatore: l'autista del furgone */
    board(rig: ReturnType<typeof makePuppetRig>) {
      sitOn(rig, POSE[kind]);
      pitchG.add(rig.group);
    },
    attach(id: string, s: (msg: ClientMessage) => void) {
      selfId = id;
      send = s;
    },
    /** stato dal server: chi è sopra e, se non sono io, dove sta */
    apply(s: SidecarState, players: PlayerState[], now: number) {
      const wasMine = rider === selfId && !!selfId;
      rider = s.rider;
      if (rider !== selfId || !selfId) {
        // il server non sa quanto è alto il terreno: il furgone che gira da solo ha y = 0
        if (s.pos)
          target.set(
            s.pos[0],
            !s.rider && (kind === 'van' || !s.pos[1]) ? heightAt(s.pos[0], s.pos[2]) : s.pos[1],
            s.pos[2],
          );
        if (s.yaw !== undefined) targetYaw = s.yaw;
        targetAt = now;
        speed = s.speed;
        throttle = s.throttle;
        steer = s.steer;
        if (wasMine) steerAngle = 0;
      } else if (!wasMine) {
        // appena salito: parte da fermo da dove l'ha lasciata il server
        if (s.pos)
          pos.set(
            s.pos[0],
            kind === 'sidecar' && s.pos[1] ? s.pos[1] : groundAt(s.pos[0], s.pos[2], pos.y + 1),
            s.pos[2],
          );
        if (s.yaw !== undefined) yaw = s.yaw;
        speed = steerAngle = 0;
        vel.set(0, 0, 0);
        spin = vy = wet = 0;
        air = false;
        for (const p of [dry.pos, dry.next]) p.copy(pos);
        dry.yaw = dry.nextYaw = yaw;
      }
      lastPlayers = players;
      dressRider();
    },
    preStep(dt: number) {
      if (rider && rider === selfId) {
        if (spec.moto) driveMoto(Math.min(dt, 1 / 20));
        else drive(Math.min(dt, 1 / 20));
        const t = performance.now();
        if (t - lastSend > SEND_MS) {
          lastSend = t;
          send({ t: 'sidecar', pos: [pos.x, pos.y, pos.z], yaw, speed, throttle, steer });
        }
      } else if (rider || kind === 'van') {
        const ahead = Math.min(0.25, (Date.now() - targetAt) / 1000);
        tmp.copy(target).addScaledVector(fwd(), speed * Math.max(0, ahead));
        pos.lerp(tmp, Math.min(1, dt * 12));
        const turned = wrap(targetYaw - yaw) * Math.min(1, dt * 12);
        yaw = wrap(yaw + turned);
        // a guardarla da fuori si corica come per chi la guida
        sway.side += ((turned / Math.max(dt, 1e-3)) * speed - sway.side) * Math.min(1, dt * 6);
        sway.push = 0;
      } else {
        pos.lerp(target, Math.min(1, dt * 6));
        yaw = wrap(yaw + wrap(targetYaw - yaw) * Math.min(1, dt * 6));
        pitch += (0 - pitch) * Math.min(1, dt * 4);
        speed = throttle = steer = slip = sway.side = sway.push = 0;
        hand = false;
      }
      if (spec.moto) settle(Math.min(dt, 1 / 20));
      place();
    },
    update() {
      const on = !!rider || (kind === 'van' && Math.abs(speed) > 0.2);
      const v = Math.abs(speed);
      let rpm = Math.min(1, 0.15 + throttle * 0.4 + Math.min(1, v / spec.phys.top) * 0.45);
      if (spec.moto) {
        const i = Math.max(
          1,
          GEARS.findIndex((x) => v < x),
        );
        const [a, b] = [GEARS[i - 1]!, GEARS[i]!];
        const part = (v - a) / (b - a);
        // in prima parte dal minimo, nelle altre ricade a metà
        rpm = Math.min(1, (i === 1 ? 0.15 + part * 0.7 : 0.45 + part * 0.45) + throttle * 0.12);
      }
      const from: [number, number, number] | null =
        rider === selfId && selfId ? null : [pos.x, pos.y + 0.4, pos.z];
      tyres?.set(on ? slip : 0, on ? speed : 0, from);
      engine.set(on, rpm, from, throttle);
    },
    seatWorld() {
      root.updateMatrixWorld();
      const seat = seatAt.clone().applyMatrix4(m.group.matrixWorld);
      const eye = seatAt
        .clone()
        .add(new THREE.Vector3(0.1, spec.eye, 0))
        .applyMatrix4(m.group.matrixWorld);
      return { seat, eye };
    },
    /** per le prove: ferma in un punto, col muso verso y (vale per chi la guida) */
    teleport(x: number, z: number, y: number) {
      pos.set(x, groundAt(x, z, heightAt(x, z) + 2), z);
      yaw = y;
      speed = steerAngle = spin = vy = 0;
      vel.set(0, 0, 0);
      air = false;
      place();
    },
    /** l'oro nella barchetta (borsoni che si vedono) e la gomma bucata */
    setLoad(n: number, tyre: boolean) {
      flat = tyre;
      if (n === loads) return;
      loads = n;
      const base = m.anchors.carico ?? new THREE.Vector3(-0.12, 0.36, 0.75);
      while (bags.length < n) {
        const i = bags.length;
        const b = assetMesh('borsone', { variant: 'pieno' }).group;
        b.scale.setScalar(0.62);
        b.position
          .copy(base)
          .add(new THREE.Vector3(((i % 2) - 0.5) * 0.36, Math.floor(i / 2) * 0.17, 0));
        b.rotation.y = Math.PI / 2 + ((i * 37) % 7) * 0.05 - 0.15;
        pitchG.add(b);
        bags.push(b);
      }
      while (bags.length > n) bags.pop()!.removeFromParent();
    },
    get loads() {
      return loads;
    },
    /** dove si carica: la barchetta */
    loadPoint() {
      root.updateMatrixWorld();
      return (m.anchors.carico ?? new THREE.Vector3(-0.12, 0.36, 0.75))
        .clone()
        .setY(0.7)
        .applyMatrix4(m.group.matrixWorld);
    },
    /** quando il lago la ributta a riva */
    set rescued(f: () => void) {
      onRescue = f;
    },
    get slip() {
      return slip;
    },
    get flying() {
      return air;
    },
    point() {
      return pos.clone().setY(pos.y + 0.6);
    },
    /** dove scendere: a sinistra (il sidecar è a destra), o dietro */
    exitSpot(blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean) {
      const from = pos.clone().setY(pos.y + 0.9);
      const left = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const sides: [THREE.Vector3, number][] = [
        [left, spec.out],
        [left.clone().negate(), spec.out],
        [fwd().negate(), spec.reach + 0.6],
      ];
      for (const [d, k] of sides) {
        const to = from.clone().addScaledVector(d, k);
        if (!blocked(from, to)) return to.setY(groundAt(to.x, to.z, pos.y + 1.2));
      }
      return pos.clone().setY(pos.y + 1);
    },
    dispose() {
      removeEventListener('keydown', onKey);
      removeEventListener('keyup', offKey);
      removeEventListener('blur', clear);
      engine.set(false, 0, null, 0);
      tyres?.dispose();
      riderPuppet?.removeFromParent();
      scene.remove(root);
      world.removeRigidBody(body);
    },
  };
}
