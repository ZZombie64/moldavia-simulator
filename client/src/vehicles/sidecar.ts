import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { ClientMessage, PlayerState, SidecarState } from '@game/shared';
import { assetMesh } from '../assets';
import {
  AXLE,
  DIAL,
  GETAWAY_REAR,
  GETAWAY_SKY,
  SEDAN_PARTS,
  STEERING,
} from '../assets/catalog/veicoli/veicoli';
import { createEngine, sfx } from '../audio/sfx';
import { fitSeated, makeSeatedPuppet } from '../characters/puppet';
import type { Physics } from '../world/physics';
import { pad } from '../ui/gamepad';

// La moto col sidecar delle villette (docs/design.md, «Le villette», colpo 3): certe notti sta nel cortile di una
// villetta (sidecarVilla in shared/items.ts), troppo grossa per il baule. La guida chiunque; la muove il client di
// chi ci sta sopra (come il motorino), gli altri seguono gli snapshot; il server tiene chi la guida e dov'è e, se
// all'alba è alla base, la vende. Tre ruote: non si piega in curva, e accelerando tira dalla parte della moto
// (il sidecar sta a destra, +z, e frena da quella parte). Il motore è vecchio e fa un gran baccano.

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
const SEND_MS = 60;
type RideKind = 'sidecar' | 'van' | 'auto';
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
  /** quant'è alto il cielo dentro (all'aperto non c'è) */
  sky?: number;
  /** la visuale da fuori: quanto indietro, a che altezza guarda, di quanto sta più su, dove punta */
  view: { dist: number; look: number; up: number; aim: number };
  model(): ReturnType<typeof assetMesh>;
}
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
    phys: PHYS,
    seat: new THREE.Vector3(-0.15, 0.78, 0),
    eye: 0.75,
    half: [1.05, 0.45, 0.8],
    at: [0, 0.5, 0.45],
    reach: 1.1,
    sides: [0, 0.85],
    axle: 0.75,
    out: 1,
    view: { dist: 3.7, look: 1.1, up: 1, aim: 0.8 },
    model: () => assetMesh('moto-sidecar'),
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
    sky: 1.92,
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
    sky: GETAWAY_SKY,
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
  scene.add(root);
  const seatAt = m.anchors.sella ? m.anchors.sella.clone() : spec.seat.clone();

  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  // la moto e il sidecar accanto (a +z): una scatola sola che li copre tutti e due
  const collider = world.createCollider(
    R.ColliderDesc.cuboid(...spec.half).setTranslation(...spec.at),
    body,
  );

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
    const { group } = makeSeatedPuppet(p.role ?? null, p.outfit);
    fitSeated(group, seatAt, (spec.sky ?? 9) - seatAt.y, 0.9);
    pitchG.add(group);
    riderPuppet = group;
  };

  const place = () => {
    root.position.copy(pos);
    // le lancette dell'auto della fuga (gli altri mezzi non ne hanno)
    const needle = (tag: string, part: number) =>
      m.tags[tag]?.rotation.set(DIAL.from + Math.min(1, part) * DIAL.span, 0, 0);
    needle(SEDAN_PARTS.speedo, (Math.abs(speed) * 3.6) / DIAL.kmh);
    needle(SEDAN_PARTS.tach, rider ? 0.13 + (Math.abs(speed) / spec.phys.top) * 0.6 : 0);
    if (m.tags.sterzo) m.tags.sterzo.rotation.x = -steer * 2.5;
    root.rotation.y = yaw;
    pitchG.rotation.z = pitch;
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
    board(o: THREE.Object3D) {
      fitSeated(o, seatAt, (spec.sky ?? 9) - seatAt.y, 0.9);
      pitchG.add(o);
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
            kind === 'van' && !s.rider ? heightAt(s.pos[0], s.pos[2]) : s.pos[1],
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
            kind === 'sidecar' ? s.pos[1] : groundAt(s.pos[0], s.pos[2], pos.y + 1),
            s.pos[2],
          );
        if (s.yaw !== undefined) yaw = s.yaw;
        speed = steerAngle = 0;
      }
      lastPlayers = players;
      dressRider();
    },
    preStep(dt: number) {
      if (rider && rider === selfId) {
        drive(Math.min(dt, 1 / 20));
        const t = performance.now();
        if (t - lastSend > SEND_MS) {
          lastSend = t;
          send({ t: 'sidecar', pos: [pos.x, pos.y, pos.z], yaw, speed, throttle, steer });
        }
      } else if (rider || kind === 'van') {
        const ahead = Math.min(0.25, (Date.now() - targetAt) / 1000);
        tmp.copy(target).addScaledVector(fwd(), speed * Math.max(0, ahead));
        pos.lerp(tmp, Math.min(1, dt * 12));
        yaw = wrap(yaw + wrap(targetYaw - yaw) * Math.min(1, dt * 12));
      } else {
        pos.lerp(target, Math.min(1, dt * 6));
        yaw = wrap(yaw + wrap(targetYaw - yaw) * Math.min(1, dt * 6));
        pitch += (0 - pitch) * Math.min(1, dt * 4);
        speed = throttle = steer = 0;
      }
      place();
    },
    update() {
      const on = !!rider || (kind === 'van' && Math.abs(speed) > 0.2);
      const rpm = Math.min(
        1,
        0.15 + throttle * 0.4 + Math.min(1, Math.abs(speed) / spec.phys.top) * 0.45,
      );
      engine.set(
        on,
        rpm,
        rider === selfId && selfId ? null : [pos.x, pos.y + 0.4, pos.z],
        throttle,
      );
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
      speed = steerAngle = 0;
      place();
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
      riderPuppet?.removeFromParent();
      scene.remove(root);
      world.removeRigidBody(body);
    },
  };
}
