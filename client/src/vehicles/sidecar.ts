import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { ClientMessage, PlayerState, SidecarState } from '@game/shared';
import { assetMesh } from '../assets';
import { createEngine, sfx } from '../audio/sfx';
import { makeSeatedPuppet } from '../characters/puppet';
import type { Physics } from '../world/physics';
import { pad } from '../ui/gamepad';

// La moto col sidecar delle villette (docs/design.md, «Le villette», colpo 3): certe notti sta nel cortile di una
// villetta (sidecarVilla in shared/items.ts), troppo grossa per il baule. La guida chiunque; la muove il client di
// chi ci sta sopra (come il motorino), gli altri seguono gli snapshot; il server tiene chi la guida e dov'è e, se
// all'alba è alla base, la vende. Tre ruote: non si piega in curva, e accelerando tira dalla parte della moto
// (il sidecar sta a destra, +z, e frena da quella parte). Il motore è vecchio e fa un gran baccano.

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
/** dove si siede e dove stanno gli occhi, nel sistema della moto (davanti +x) */
const SEAT = new THREE.Vector3(-0.15, 0.78, 0);
const EYE = 0.75;

export type Sidecar = ReturnType<typeof createSidecar>;

export function createSidecar(
  scene: THREE.Scene,
  phys: Physics,
  heightAt: (x: number, z: number) => number,
  /** dove sta nel cortile prima che qualcuno la prenda */
  home: { pos: THREE.Vector3; yaw: number },
  apt: string,
) {
  const { RAPIER: R, world } = phys;
  const root = new THREE.Group();
  const pitchG = new THREE.Group();
  root.add(pitchG);
  const m = assetMesh('moto-sidecar');
  pitchG.add(m.group);
  scene.add(root);
  const seatAt = m.anchors.sella ? m.anchors.sella.clone() : SEAT.clone();

  const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  // la moto e il sidecar accanto (a +z): una scatola sola che li copre tutti e due
  const collider = world.createCollider(
    R.ColliderDesc.cuboid(1.05, 0.45, 0.8).setTranslation(0, 0.5, 0.45),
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
  engine.voice('bucata', 'grosso');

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
    const reach = len + (speed >= 0 ? 1.1 : 1.1);
    for (const off of [0, 0.85])
      for (const h of [0.35, 0.8]) {
        tmp.set(pos.x, pos.y + h, pos.z).addScaledVector(side, off);
        if (phys.ray(tmp, dir, reach, collider) < reach) return true;
      }
    return false;
  };

  const drive = (dt: number) => {
    const P = PHYS;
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
    const gf = groundAt(nx + f.x * 0.75, nz + f.z * 0.75, pos.y + P.step + 0.05);
    const gr = groundAt(nx - f.x * 0.75, nz - f.z * 0.75, pos.y + P.step + 0.05);
    const g = Math.max(gf, gr);
    if (g > pos.y + P.step) {
      speed *= -0.1;
      return;
    }
    pos.x = nx;
    pos.z = nz;
    // giù dai gradini cade con un po' di gravità, su li sale
    pos.y = g >= pos.y - 0.05 ? g : Math.max(g, pos.y - 6 * dt);
    pitch += (Math.atan2(gf - gr, 1.5) - pitch) * Math.min(1, dt * 8);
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
    group.scale.setScalar(0.9);
    group.position.set(seatAt.x, seatAt.y - 0.5 * 0.9, seatAt.z);
    group.rotation.y = -Math.PI / 2;
    pitchG.add(group);
    riderPuppet = group;
  };

  const place = () => {
    root.position.copy(pos);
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
    attach(id: string, s: (msg: ClientMessage) => void) {
      selfId = id;
      send = s;
    },
    /** stato dal server: chi è sopra e, se non sono io, dove sta */
    apply(s: SidecarState, players: PlayerState[], now: number) {
      const wasMine = rider === selfId && !!selfId;
      rider = s.rider;
      if (rider !== selfId || !selfId) {
        if (s.pos) target.set(...s.pos);
        if (s.yaw !== undefined) targetYaw = s.yaw;
        targetAt = now;
        speed = s.speed;
        throttle = s.throttle;
        steer = s.steer;
        if (wasMine) steerAngle = 0;
      } else if (!wasMine) {
        // appena salito: parte da fermo da dove l'ha lasciata il server
        if (s.pos) pos.set(...s.pos);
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
      } else if (rider) {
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
      const on = !!rider;
      const rpm = Math.min(1, 0.15 + throttle * 0.4 + Math.min(1, Math.abs(speed) / 17) * 0.45);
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
        .add(new THREE.Vector3(0.1, EYE, 0))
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
      for (const d of [left, fwd().negate()]) {
        const to = from.clone().addScaledVector(d, 1.0);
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
