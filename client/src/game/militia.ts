import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { NpcState, PlayerState, Vec3 } from '@game/shared';
import { MILITIA_DELAY } from '@game/shared';
import { sfx } from '../audio/sfx';
import { clayMaterial } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { Nav } from '../world/nav';
import type { Physics } from '../world/physics';
import { SKIN } from './puppet';

// La milizia. Il client del capo la simula con la fisica vera della città (muri, scale,
// linea di vista) e manda lo stato al server; gli altri la vedono dagli snapshot.
// Arriva in macchina dove qualcuno ha fatto rumore, perlustra, insegue chi vede, arresta.

const SPEED = { arrive: 3.0, search: 2.0, chase: 4.4, leave: 3.0 };
const SIGHT = 14;
const FOV_COS = Math.cos((65 * Math.PI) / 180);
const HEAR = 3.5;
const CATCH = 0.95;
const SEARCH_TIME = 35;
const ROADS = [-100, 0, 100];
const UNIFORM: [number, number, number] = [0.3, 0.34, 0.42];

interface Sim {
  id: string;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  cc: RAPIER.KinematicCharacterController;
  pos: THREE.Vector3;
  yaw: number;
  mode: NpcState['mode'];
  path: THREE.Vector3[];
  goal: THREE.Vector3;
  repath: number;
  car: THREE.Vector3;
  callPos: THREE.Vector3;
  searchLeft: number;
  chasing: string | null;
  lostFor: number;
  vy: number;
  stuckT: number;
  stuckAt: THREE.Vector3;
}

interface Visual {
  obj: THREE.Group;
  body: THREE.Group;
  light: PointLight;
  target: THREE.Vector3;
  yaw: number;
  phase: number;
}

/** Dove parcheggia la macchina: sulla strada più vicina al punto della chiamata. */
export function carSpot(p: Vec3): THREE.Vector3 {
  const nx = ROADS.reduce((a, b) => (Math.abs(b - p[0]) < Math.abs(a - p[0]) ? b : a));
  const nz = ROADS.reduce((a, b) => (Math.abs(b - p[2]) < Math.abs(a - p[2]) ? b : a));
  return Math.abs(nx - p[0]) < Math.abs(nz - p[2])
    ? new THREE.Vector3(nx + Math.sign(p[0] - nx || 1) * 2.5, 0, p[2])
    : new THREE.Vector3(p[0], 0, nz + Math.sign(p[2] - nz || 1) * 2.5);
}

function makeOfficer() {
  const g = new THREE.Group();
  const suit = clayMaterial({ color: UNIFORM, amp: 0.02, freq: 9 });
  const skin = clayMaterial({ color: SKIN, amp: 0.015, freq: 9 });
  const dark = clayMaterial({ color: [0.1, 0.12, 0.2], amp: 0.006, freq: 10 });
  const red = clayMaterial({ color: [0.65, 0.12, 0.1], amp: 0.004, freq: 10 });
  const black = clayMaterial({ color: [0.05, 0.05, 0.05], amp: 0.004, freq: 12 });
  const white = clayMaterial({ color: [0.95, 0.95, 0.92], amp: 0.004, freq: 12 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.8, 6, 16), suit);
  body.position.y = 0.78;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), suit);
  belly.position.set(0, 0.7, -0.12);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), skin);
  head.position.y = 1.55;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), skin);
  nose.position.set(0, 1.52, -0.25);
  // berretto a visiera, enorme, con la fascia rossa
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.14, 18), dark);
  cap.position.set(0, 1.78, -0.03);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.06, 18), red);
  band.position.set(0, 1.71, 0);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.16), black);
  visor.position.set(0, 1.69, -0.26);
  visor.rotation.x = 0.25;
  // baffi
  const moustache = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), black);
  moustache.position.set(0, 1.44, -0.24);
  g.add(body, belly, head, nose, cap, band, visor, moustache);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), white);
    eye.position.set(s * 0.09, 1.6, -0.2);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), black);
    pupil.position.set(s * 0.09, 1.6, -0.255);
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 9), black);
    shoe.scale.set(1, 0.6, 1.6);
    shoe.position.set(s * 0.16, 0.06, -0.08);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 9), skin);
    hand.position.set(s * 0.45, 0.9, -0.12);
    g.add(eye, pupil, shoe, hand);
  }
  // torcia nella destra
  const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25, 10), black);
  torch.rotation.x = Math.PI / 2;
  torch.position.set(0.45, 0.95, -0.3);
  g.add(torch);
  return g;
}

function makeCar() {
  const g = new THREE.Group();
  const paint = clayMaterial({ color: [0.85, 0.82, 0.55], amp: 0.01, freq: 4 });
  const blue = clayMaterial({ color: [0.15, 0.25, 0.6], amp: 0.01, freq: 4 });
  const glass = clayMaterial({ color: [0.05, 0.06, 0.08], unlit: true, amp: 0, freq: 1 });
  const tyre = clayMaterial({ color: [0.07, 0.07, 0.07], amp: 0.01, freq: 6 });
  const box = (
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  // fuoristrada squadrato, giallo con la fascia blu
  box(paint, 0, 0.85, 0, 1.75, 0.9, 3.9);
  box(paint, 0, 1.6, 0.3, 1.7, 0.7, 2.5);
  box(blue, 0, 0.9, 0, 1.77, 0.18, 3.92);
  box(glass, 0, 1.62, 0.3, 1.72, 0.5, 2.3);
  for (const sx of [-0.85, 0.85])
    for (const sz of [-1.25, 1.25]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 14), tyre);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, 0.38, sz);
      g.add(w);
    }
  const lampA = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.15, 0.2),
    clayMaterial({ color: [0.3, 0.5, 1], unlit: true, amp: 0, freq: 1 }),
  );
  lampA.position.set(-0.25, 2.03, 0.3);
  const lampB = lampA.clone();
  lampB.position.x = 0.25;
  g.add(lampA, lampB);
  return { g, lampA, lampB };
}

export interface MilitiaDeps {
  scene: THREE.Scene;
  phys: Physics;
  nav: Nav;
  selfId: string;
  isHost: () => boolean;
  send: (npcs: NpcState[]) => void;
  arrest: (id: string, by: string) => void;
  /** posizione e stato di tutti i giocatori (gli altri dallo snapshot, io dal mio corpo) */
  players: () => (PlayerState & { self?: boolean })[];
  exclude: () => RAPIER.Collider | undefined;
  /** secondi in più prima che arrivi (radio sulla frequenza della milizia) */
  extraDelay: number;
}

export function createMilitia(d: MilitiaDeps) {
  const { scene, phys, nav } = d;
  const sims = new Map<string, Sim>();
  const visuals = new Map<string, Visual>();
  const cars = new Map<
    string,
    { obj: THREE.Group; lampA: THREE.Object3D; lampB: THREE.Object3D; light: PointLight }
  >();
  const pendingCars = new Map<string, THREE.Vector3>();
  const lights: PointLight[] = [];
  let sendIn = 0;
  let clock = 0;
  const timers: number[] = [];

  function spawnCar(id: string, at: THREE.Vector3) {
    if (cars.has(id)) return;
    const c = makeCar();
    c.g.position.copy(at);
    c.g.rotation.y = Math.random() * 0.3;
    scene.add(c.g);
    const light: PointLight = {
      pos: at.clone().setY(2.3),
      col: new THREE.Vector3(0.3, 0.5, 1.6),
      range: 14,
    };
    lights.push(light);
    cars.set(id, { obj: c.g, lampA: c.lampA, lampB: c.lampB, light });
    sfx.siren([at.x, 1, at.z]);
  }

  function removeCar(id: string) {
    const c = cars.get(id);
    if (!c) return;
    scene.remove(c.obj);
    lights.splice(lights.indexOf(c.light), 1);
    cars.delete(id);
  }

  function spawnSim(
    id: string,
    at: THREE.Vector3,
    callPos: THREE.Vector3,
    mode: NpcState['mode'] = 'arrive',
    yaw = 0,
  ) {
    const { RAPIER: R, world } = phys;
    const body = world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(at.x, at.y + 0.9, at.z),
    );
    const collider = world.createCollider(R.ColliderDesc.capsule(0.55, 0.3), body);
    const cc = world.createCharacterController(0.02);
    cc.enableAutostep(0.25, 0.2, true);
    cc.enableSnapToGround(0.3);
    cc.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    const s: Sim = {
      id,
      body,
      collider,
      cc,
      pos: at.clone(),
      yaw,
      mode,
      path: [],
      goal: callPos.clone(),
      repath: 0,
      car: at.clone(),
      callPos: callPos.clone(),
      searchLeft: SEARCH_TIME,
      chasing: null,
      lostFor: 0,
      vy: 0,
      stuckT: 0,
      stuckAt: at.clone(),
    };
    sims.set(id, s);
    return s;
  }

  function removeSim(s: Sim) {
    phys.world.removeCharacterController(s.cc);
    phys.world.removeRigidBody(s.body);
    sims.delete(s.id);
  }

  function visual(id: string): Visual {
    let v = visuals.get(id);
    if (!v) {
      const obj = new THREE.Group();
      const body = makeOfficer();
      obj.add(body);
      scene.add(obj);
      const light: PointLight = {
        pos: new THREE.Vector3(),
        col: new THREE.Vector3(1.4, 1.35, 1.2),
        range: 9,
      };
      lights.push(light);
      v = { obj, body, light, target: new THREE.Vector3(), yaw: 0, phase: 0 };
      visuals.set(id, v);
      const car = pendingCars.get(id);
      if (car) spawnCar(id, car);
    }
    return v;
  }

  function dropVisual(id: string) {
    const v = visuals.get(id);
    if (!v) return;
    scene.remove(v.obj);
    lights.splice(lights.indexOf(v.light), 1);
    visuals.delete(id);
    removeCar(id);
  }

  /** Il capo: vede qualcuno? (Fred passa per un passante, se non porta niente di grosso) */
  function lookFor(s: Sim): (PlayerState & { self?: boolean }) | null {
    const eye = s.pos.clone().setY(s.pos.y + 1.6);
    const fwd = new THREE.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
    let best: (PlayerState & { self?: boolean }) | null = null;
    let bd = Infinity;
    for (const p of d.players()) {
      if (p.arrested || p.pos[1] < -50) continue;
      if (p.role === 'fred' && !p.carry && s.chasing !== p.id) continue;
      const head = new THREE.Vector3(p.pos[0], p.pos[1] + 1.5, p.pos[2]);
      const to = head.clone().sub(eye);
      const dist = to.length();
      if (dist > SIGHT || Math.abs(head.y - eye.y) > 4) continue;
      const facing = to.clone().setY(0).normalize().dot(fwd);
      const chasingThis = s.chasing === p.id;
      if (dist > HEAR && facing < FOV_COS && !chasingThis) continue;
      if (phys.blocked(eye, head, 0.5, s.collider)) continue;
      if (dist < bd) {
        bd = dist;
        best = p;
      }
    }
    return best;
  }

  function stepSim(s: Sim, dt: number) {
    const players = d.players();
    // chi vede?
    const seen = lookFor(s);
    if (seen) {
      if (s.mode !== 'chase') sfx.whistle([s.pos.x, s.pos.y + 1.6, s.pos.z]);
      s.mode = 'chase';
      s.chasing = seen.id;
      s.lostFor = 0;
      s.goal.set(...seen.pos);
    } else if (s.mode === 'chase') {
      s.lostFor += dt;
      const p = players.find((q) => q.id === s.chasing);
      if (p && s.lostFor < 2) s.goal.set(...p.pos); // per un attimo indovina dove va
      if (s.lostFor > 6) {
        s.mode = 'search';
        s.searchLeft = SEARCH_TIME * 0.6;
        s.callPos.copy(s.goal);
        s.chasing = null;
      }
    }
    // arresto
    if (s.mode === 'chase' && s.chasing) {
      const p = players.find((q) => q.id === s.chasing);
      if (p && !p.arrested) {
        const dx = p.pos[0] - s.pos.x,
          dz = p.pos[2] - s.pos.z;
        if (Math.hypot(dx, dz) < CATCH && Math.abs(p.pos[1] - s.pos.y) < 1.3) {
          d.arrest(p.id, s.id);
          p.arrested = true;
          s.mode = 'search';
          s.chasing = null;
          s.searchLeft = SEARCH_TIME * 0.5;
          s.callPos.copy(s.pos);
        }
      }
    }

    // obiettivo secondo lo stato
    if (s.mode === 'arrive' && s.pos.distanceTo(s.goal) < 2) {
      s.mode = 'search';
      s.searchLeft = SEARCH_TIME;
    }
    if (s.mode === 'search') {
      s.searchLeft -= dt;
      if (s.searchLeft <= 0) {
        s.mode = 'leave';
        s.goal.copy(s.car);
        s.repath = 0;
      } else if (s.pos.distanceTo(s.goal) < 1.2 || s.path.length === 0) {
        s.goal.copy(nav.wander(s.callPos, 10));
        s.repath = 0;
      }
    }
    if (s.mode === 'leave' && s.pos.distanceTo(s.car) < 2.5) {
      removeSim(s);
      return;
    }

    // percorso
    s.repath -= dt;
    if (s.repath <= 0) {
      s.path = nav.path(s.pos, s.goal);
      s.repath = s.mode === 'chase' ? 0.4 : 2;
    }
    let next = s.path[0];
    while (
      next &&
      Math.hypot(next.x - s.pos.x, next.z - s.pos.z) < 0.35 &&
      Math.abs(next.y - s.pos.y) < 1.2
    ) {
      s.path.shift();
      next = s.path[0];
    }
    const move = new THREE.Vector3();
    if (next) {
      move.set(next.x - s.pos.x, 0, next.z - s.pos.z);
      const len = move.length();
      if (len > 0.01) {
        move.multiplyScalar(Math.min(len, SPEED[s.mode] * dt) / len);
        const want = Math.atan2(-move.x, -move.z);
        let dy = want - s.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        s.yaw += dy * Math.min(1, dt * 8);
      }
    } else if (s.mode === 'search') {
      s.yaw += dt * 0.8; // si guarda attorno
    }
    s.vy = s.cc.computedGrounded() && s.vy <= 0 ? -1 : s.vy - 18 * dt;
    move.y = s.vy * dt;
    s.cc.computeColliderMovement(s.collider, move);
    const mv = s.cc.computedMovement();
    const t = s.body.translation();
    s.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    s.pos.set(t.x + mv.x, t.y + mv.y - 0.85, t.z + mv.z);
    // incastrato? ricalcola e fai un passo di lato
    s.stuckT += dt;
    if (s.stuckT > 1.2) {
      if (next && s.pos.distanceTo(s.stuckAt) < 0.3) {
        s.repath = 0;
        const side = new THREE.Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw)).multiplyScalar(
          Math.random() < 0.5 ? -1.2 : 1.2,
        );
        s.path.unshift(s.pos.clone().add(side));
        if (s.mode === 'search') s.goal.copy(nav.wander(s.callPos, 10));
      }
      s.stuckT = 0;
      s.stuckAt.copy(s.pos);
    }
  }

  return {
    lights,
    /** qualcuno ha chiamato: la macchina arriva dopo MILITIA_DELAY secondi */
    onCall(id: string, pos: Vec3) {
      const car = carSpot(pos);
      pendingCars.set(id, car);
      timers.push(
        window.setTimeout(
          () => {
            if (!d.isHost() || sims.has(id)) return;
            spawnSim(id, car.clone().add(new THREE.Vector3(0, 0, 0)), new THREE.Vector3(...pos));
          },
          (MILITIA_DELAY + d.extraDelay) * 1000,
        ),
      );
    },
    /** dallo snapshot: per chi non è il capo, e per il capo nuovo che eredita gli agenti */
    applySnapshot(npcs: NpcState[]) {
      if (d.isHost()) {
        for (const n of npcs) {
          if (sims.has(n.id)) continue;
          const at = new THREE.Vector3(...n.pos);
          const s = spawnSim(n.id, at, at, n.mode === 'chase' ? 'search' : n.mode, n.yaw);
          s.car.copy(pendingCars.get(n.id) ?? at);
        }
        return;
      }
      const seen = new Set<string>();
      for (const n of npcs) {
        seen.add(n.id);
        const v = visual(n.id);
        if (v.obj.position.lengthSq() === 0) v.obj.position.set(...n.pos);
        v.target.set(...n.pos);
        v.yaw = n.yaw;
      }
      for (const id of [...visuals.keys()]) if (!seen.has(id)) dropVisual(id);
    },
    update(dt: number) {
      clock += dt;
      if (d.isHost()) {
        for (const s of [...sims.values()]) stepSim(s, dt);
        for (const s of sims.values()) {
          const v = visual(s.id);
          v.target.copy(s.pos);
          v.yaw = s.yaw;
        }
        for (const id of [...visuals.keys()]) if (!sims.has(id)) dropVisual(id);
        sendIn -= dt;
        if (sendIn <= 0) {
          sendIn = 0.1;
          d.send(
            [...sims.values()].map((s) => ({
              id: s.id,
              pos: [s.pos.x, s.pos.y, s.pos.z],
              yaw: s.yaw,
              mode: s.mode,
            })),
          );
        }
      }
      // pupazzi: passo uno a 12 fps come tutti, torcia davanti
      const stepNow = Math.floor(clock * 12) !== Math.floor((clock - dt) * 12);
      for (const v of visuals.values()) {
        if (stepNow) {
          const moving = v.obj.position.distanceToSquared(v.target) > 0.0004;
          v.obj.position.lerp(v.target, d.isHost() ? 1 : 0.6);
          v.obj.rotation.y = v.yaw;
          v.phase += moving ? 1 : 0;
          v.body.rotation.z = moving ? Math.sin(v.phase * 1.6) * 0.08 : 0;
          v.body.position.y = moving ? Math.abs(Math.sin(v.phase * 1.6)) * 0.05 : 0;
        }
        v.light.pos.set(
          v.obj.position.x - Math.sin(v.yaw) * 2.5,
          v.obj.position.y + 1.2,
          v.obj.position.z - Math.cos(v.yaw) * 2.5,
        );
      }
      // lampeggianti
      const on = Math.floor(clock * 3) % 2 === 0;
      for (const c of cars.values()) {
        c.lampA.visible = on;
        c.lampB.visible = !on;
        c.light.col.set(on ? 0.3 : 0.1, on ? 0.5 : 0.2, on ? 1.8 : 0.6);
      }
    },
    /** per i test da console */
    sims: () =>
      [...sims.values()].map((s) => ({
        id: s.id,
        mode: s.mode,
        chasing: s.chasing,
        pos: s.pos.toArray(),
        yaw: s.yaw,
        path: s.path.length,
        seen: lookFor(s)?.id ?? null,
      })),
    /** posizioni degli agenti (per la vicinanza sul HUD) */
    positions(): THREE.Vector3[] {
      return [...visuals.values()].map((v) => v.obj.position);
    },
    dispose() {
      timers.forEach((t) => clearTimeout(t));
      for (const s of [...sims.values()]) removeSim(s);
      for (const id of [...visuals.keys()]) dropVisual(id);
      for (const id of [...cars.keys()]) removeCar(id);
    },
  };
}

export type Militia = ReturnType<typeof createMilitia>;
