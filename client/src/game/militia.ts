import * as THREE from 'three';
import { assetMesh } from '../assets';
import { createWobble, type Wobble } from './wobble';
import { createRagdoll, type Ragdoll } from './ragdoll';
import RAPIER from '@dimforge/rapier3d-compat';
import type { NpcState, PlayerState, Vec3 } from '@game/shared';
import { MILITIA_DELAY } from '@game/shared';
import { sfx } from '../audio/sfx';
import type { PointLight } from '../render/lights';
import type { Nav } from '../world/nav';
import type { Physics } from '../world/physics';

// La milizia. Il client del capo la simula con la fisica vera della città (muri, scale,
// linea di vista) e manda lo stato al server; gli altri la vedono dagli snapshot.
// Arriva in macchina dove qualcuno ha fatto rumore, perlustra, insegue chi vede, arresta.

const SPEED = { arrive: 3.0, search: 2.0, chase: 4.4, leave: 3.0, down: 0 };
/** quanto resta a terra un agente investito o colpito */
const DOWN_TIME = 4;
const UNIFORM: [number, number, number] = [0.3, 0.34, 0.42];
/** chi è a meno di così sente il fischio e la radio del collega */
const RADIO = 45;
/** di notte una macchina con i fari si vede da lontano */
const CAR_SIGHT = 30;
const DRIVE_MAX = 15;

/** al volante: insegue la macchina della banda per le strade */
interface Drive {
  pos: THREE.Vector3;
  yaw: number;
  speed: number;
  path: THREE.Vector3[];
  repath: number;
  /** da quanto la macchina della banda è ferma lì davanti */
  stopT: number;
  reverseT: number;
  sirenIn: number;
}
/** come si parcheggia: lungo la strada (davanti = -z), un po' storta */
const CAR_YAW = 0.15;
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SIGHT = 14;
const FOV_COS = Math.cos((65 * Math.PI) / 180);
const HEAR = 3.5;
const CATCH = 0.95;
const SEARCH_TIME = 35;
const ROADS = [-140, 0, 140];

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
  downT: number;
  drive: Drive | null;
  carYaw: number;
  /** fra quanto può sentire di nuovo qualcuno che corre */
  earT: number;
}

interface Visual {
  obj: THREE.Group;
  body: THREE.Group;
  light: PointLight;
  target: THREE.Vector3;
  yaw: number;
  wobble: Wobble;
  mode: NpcState['mode'];
  rag: Ragdoll | null;
  /** la spinta del colpo, se l'ha visto questo client */
  push: THREE.Vector3 | null;
  /** al volante: dove sta la sua macchina */
  drive: { pos: THREE.Vector3; yaw: number } | null;
}

/** Dove parcheggia la macchina: sulla strada più vicina al punto della chiamata. */
export function carSpot(p: Vec3): THREE.Vector3 {
  const nx = ROADS.reduce((a, b) => (Math.abs(b - p[0]) < Math.abs(a - p[0]) ? b : a));
  const nz = ROADS.reduce((a, b) => (Math.abs(b - p[2]) < Math.abs(a - p[2]) ? b : a));
  return Math.abs(nx - p[0]) < Math.abs(nz - p[2])
    ? new THREE.Vector3(nx + Math.sign(p[0] - nx || 1) * 2.5, 0, p[2])
    : new THREE.Vector3(p[0], 0, nz + Math.sign(p[2] - nz || 1) * 2.5);
}

/** Il milite della libreria: guarda verso -z come i pupazzi. */
const makeOfficer = () => assetMesh('milite');

function makeCar() {
  // l'asset ha il muso su +x; qui la macchina era lunga lungo z: lo giro dentro un gruppo
  const m = assetMesh('fuoristrada-milizia');
  m.group.rotation.y = Math.PI / 2;
  const g = new THREE.Group();
  g.add(m.group);
  return { g, lampA: m.tags.lampA!, lampB: m.tags.lampB! };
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
  /** la macchina della banda e chi c'è dentro */
  gangCar: () => { pos: THREE.Vector3; speed: number; occupants: string[] } | null;
  /** collider che non fanno da riparo (la roba trascinata davanti alla faccia) */
  seeThrough: () => number | null;
}

export function createMilitia(d: MilitiaDeps) {
  const { scene, phys, nav } = d;
  const sims = new Map<string, Sim>();
  const visuals = new Map<string, Visual>();
  const cars = new Map<
    string,
    {
      obj: THREE.Group;
      lampA: THREE.Object3D;
      lampB: THREE.Object3D;
      light: PointLight;
      /** corpo cinematico: la macchina della banda ci sbatte contro */
      body: RAPIER.RigidBody;
      yaw: number;
    }
  >();
  /** posizione e velocità dei giocatori, per anticipare dove vanno */
  const tracks = new Map<string, { pos: THREE.Vector3; vel: THREE.Vector3 }>();
  const gangVel = new THREE.Vector3();
  const gangLast = new THREE.Vector3();
  let gangSeen = false;
  const pendingCars = new Map<string, THREE.Vector3>();
  const lights: PointLight[] = [];
  let sendIn = 0;
  let clock = 0;
  const timers: number[] = [];

  function spawnCar(id: string, at: THREE.Vector3) {
    if (cars.has(id)) return;
    const c = makeCar();
    c.g.position.copy(at);
    const yaw = CAR_YAW;
    c.g.rotation.y = yaw;
    scene.add(c.g);
    const body = phys.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(at.x, at.y + 0.8, at.z)
        .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }),
    );
    phys.world.createCollider(RAPIER.ColliderDesc.cuboid(1.0, 0.75, 2.2), body);
    const light: PointLight = {
      pos: at.clone().setY(2.3),
      col: new THREE.Vector3(0.3, 0.5, 1.6),
      range: 14,
    };
    lights.push(light);
    cars.set(id, { obj: c.g, lampA: c.lampA, lampB: c.lampB, light, body, yaw });
    sfx.siren([at.x, 1, at.z]);
  }

  function removeCar(id: string) {
    const c = cars.get(id);
    if (!c) return;
    scene.remove(c.obj);
    phys.world.removeRigidBody(c.body);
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
      downT: 0,
      drive: null,
      carYaw: 0,
      earT: 0,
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
      const rig = makeOfficer();
      const body = rig.group;
      obj.add(body);
      scene.add(obj);
      const light: PointLight = {
        pos: new THREE.Vector3(),
        col: new THREE.Vector3(1.4, 1.35, 1.2),
        range: 9,
      };
      lights.push(light);
      v = { obj, body, light, target: new THREE.Vector3(), yaw: 0, wobble: createWobble(rig.tags),
        mode: 'arrive',
        rag: null,
        push: null,
        drive: null,
      };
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
    v.rag?.dispose();
    lights.splice(lights.indexOf(v.light), 1);
    visuals.delete(id);
    removeCar(id);
  }

  /** Il capo: vede qualcuno? (Fred passa per un passante, se non porta niente di grosso) */
  function lookFor(s: Sim): (PlayerState & { self?: boolean }) | null {
    const eye = s.pos.clone().setY(s.pos.y + (s.drive ? 1.4 : 1.6));
    const fwd = new THREE.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
    let best: (PlayerState & { self?: boolean }) | null = null;
    let bd = Infinity;
    const gc = d.gangCar();
    const own = cars.get(s.id)?.body.handle;
    const shield = d.seeThrough();
    // né la propria macchina né la roba che uno si trascina davanti fanno da riparo
    const skip = (c: RAPIER.Collider) => c.handle === shield || (own !== undefined && c.parent()?.handle === own);
    for (const p of d.players()) {
      if (p.arrested || p.pos[1] < -50) continue;
      const inCar = !!gc && gc.occupants.includes(p.id);
      if (p.role === 'fred' && !p.carry && !inCar && s.chasing !== p.id) continue;
      // in macchina si guarda il tetto (la macchina stessa non nasconde chi c'è dentro)
      const head = inCar
        ? gc.pos.clone().setY(gc.pos.y + 2.2)
        : new THREE.Vector3(p.pos[0], p.pos[1] + 1.5, p.pos[2]);
      const to = head.clone().sub(eye);
      const dist = to.length();
      if (dist > (inCar ? CAR_SIGHT : SIGHT) || Math.abs(head.y - eye.y) > 4) continue;
      const facing = to.clone().setY(0).normalize().dot(fwd);
      const chasingThis = s.chasing === p.id;
      if (dist > HEAR && facing < FOV_COS && !chasingThis && !inCar) continue;
      if (phys.blocked(eye, head, 0.5, s.collider, skip)) continue;
      if (dist < bd) {
        bd = dist;
        best = p;
      }
    }
    return best;
  }

  /** a terra come un sacco, poi si rialza dov'è finito il busto e riprende a cercare */
  function stepDown(s: Sim, dt: number) {
    s.downT -= dt;
    if (s.downT > 0) return;
    const t = visuals.get(s.id)?.rag?.torso;
    if (t) {
      s.pos.set(t.x, s.pos.y, t.z);
      s.body.setTranslation({ x: t.x, y: s.pos.y + 0.9, z: t.z }, true);
      s.body.setNextKinematicTranslation({ x: t.x, y: s.pos.y + 0.9, z: t.z });
    }
    s.collider.setEnabled(true);
    s.mode = 'search';
    s.searchLeft = SEARCH_TIME * 0.6;
    s.callPos.copy(s.pos);
    s.path = [];
    s.repath = 0;
  }

  /** il pupazzo dell'agente lascia il posto al ragdoll finché è a terra (tutti i client) */
  function syncDown(v: Visual) {
    if (v.mode === 'down' && !v.rag) {
      const back = new THREE.Vector3(Math.sin(v.yaw), 0, Math.cos(v.yaw)).multiplyScalar(4).setY(3);
      v.rag = createRagdoll(phys, scene, v.obj.position.clone(), v.yaw, UNIFORM, v.push ?? back);
      v.push = null;
      v.obj.visible = false;
      sfx.drop([v.obj.position.x, v.obj.position.y + 1, v.obj.position.z]);
    } else if (v.mode !== 'down' && v.rag) {
      v.rag.dispose();
      v.rag = null;
      v.obj.visible = true;
    }
    v.rag?.update();
  }

  /** dove sarà fra poco: posizione più velocità (per tagliare la strada, non correre dietro) */
  function lead(id: string, from: THREE.Vector3, out: THREE.Vector3) {
    const t = tracks.get(id);
    if (!t) return out;
    const dist = from.distanceTo(t.pos);
    if (dist < 3) return out.copy(t.pos);
    const ahead = out.copy(t.pos).addScaledVector(t.vel, Math.min(1.2, dist / 6));
    // solo se il punto anticipato è raggiungibile in linea retta
    return nav.outdoor(ahead) && nav.walkClear(t.pos, ahead) ? ahead : out.copy(t.pos);
  }

  /** sale in macchina: d'ora in poi insegue per le strade */
  function startDrive(s: Sim) {
    s.drive = {
      pos: s.car.clone(),
      yaw: s.carYaw,
      speed: 0,
      path: [],
      repath: 0,
      stopT: 0,
      reverseT: 0,
      sirenIn: 0,
    };
    s.collider.setEnabled(false);
    s.pos.copy(s.car);
  }

  /** scende: la macchina resta parcheggiata lì, lui riprende a piedi */
  function getOut(s: Sim) {
    const dv = s.drive;
    if (!dv) return;
    s.drive = null;
    s.car.copy(dv.pos);
    s.carYaw = dv.yaw;
    const side = new THREE.Vector3(Math.cos(dv.yaw), 0, -Math.sin(dv.yaw)).multiplyScalar(2.2);
    let at = dv.pos.clone().add(side);
    if (!nav.outdoor(at) || !nav.walkClear(dv.pos, at)) at = dv.pos.clone().sub(side);
    at.y = 0;
    s.pos.copy(at);
    s.body.setTranslation({ x: at.x, y: at.y + 0.9, z: at.z }, true);
    s.body.setNextKinematicTranslation({ x: at.x, y: at.y + 0.9, z: at.z });
    s.collider.setEnabled(true);
    s.path = [];
    s.repath = 0;
    s.vy = 0;
  }

  function stepDrive(s: Sim, dt: number) {
    const dv = s.drive!;
    const gc = d.gangCar();
    const p = s.chasing ? d.players().find((q) => q.id === s.chasing) : undefined;
    const inCar = !!(p && gc && gc.occupants.includes(p.id));
    const giveUp = () => {
      getOut(s);
      s.mode = 'search';
      s.searchLeft = SEARCH_TIME * 0.6;
      s.callPos.copy(s.pos);
      s.chasing = null;
    };
    if (!p || p.arrested || s.lostFor > 12) return giveUp();
    const tPos = inCar ? gc!.pos.clone().addScaledVector(gangVel, 0.6) : new THREE.Vector3(...p.pos);
    tPos.y = 0;
    const dist = dv.pos.distanceTo(tPos);
    // sono scesi a piedi: si ferma e li prende a piedi
    if (!inCar && dist < 14 && Math.abs(dv.speed) < 7) return getOut(s);
    // la macchina della banda è ferma qui davanti: tutti fuori, siete in arresto
    if (inCar && gc && Math.abs(gc.speed) < 2.5 && dv.pos.distanceTo(gc.pos) < 8) {
      dv.stopT += dt;
      if (dv.stopT > 2) {
        for (const id of gc.occupants) d.arrest(id, s.id);
        return giveUp();
      }
    } else dv.stopT = Math.max(0, dv.stopT - dt * 0.5); // un sobbalzo non basta a scappare

    dv.repath -= dt;
    if (dv.repath <= 0) {
      dv.path = nav.driveClear(dv.pos, tPos) ? [tPos] : nav.drivePath(dv.pos, tPos);
      dv.repath = 0.7;
    }
    let next = dv.path[0];
    while (next && dv.path.length > 1 && Math.hypot(next.x - dv.pos.x, next.z - dv.pos.z) < 4) {
      dv.path.shift();
      next = dv.path[0];
    }
    const aim = next ?? tPos;
    const want = Math.atan2(-(aim.x - dv.pos.x), -(aim.z - dv.pos.z));
    const dy = wrapAngle(want - dv.yaw);
    // sterza come una macchina: più va piano, meno gira
    const turn = 1.9 * Math.min(1, Math.abs(dv.speed) / 4 + 0.1);
    dv.yaw += THREE.MathUtils.clamp(dy, -turn * dt, turn * dt) * (dv.speed < 0 ? -1 : 1);
    let want_sp = Math.abs(dy) > 0.9 ? 5 : DRIVE_MAX;
    // vicino: tiene il passo e la tampona, ma non la spinge come una ruspa
    const gap = inCar && gc ? dv.pos.distanceTo(gc.pos) : dist;
    if (gap < 14) want_sp = Math.min(want_sp, (inCar && gc ? Math.abs(gc.speed) * 0.95 : 0) + 3);
    if (gap < 6.5) want_sp = Math.min(want_sp, gap < 5 ? -1 : 0);
    if (dv.reverseT > 0) {
      dv.reverseT -= dt;
      want_sp = -4;
    }
    dv.speed += THREE.MathUtils.clamp(want_sp - dv.speed, -12 * dt, 7 * dt);
    const fwd = new THREE.Vector3(-Math.sin(dv.yaw), 0, -Math.cos(dv.yaw));
    const step = dv.pos.clone().addScaledVector(fwd, dv.speed * dt);
    // davanti c'è un muro o un albero: retromarcia e si riprova
    const nose = step.clone().addScaledVector(fwd, dv.speed >= 0 ? 2.4 : -2.4);
    if (!nav.walkClear(dv.pos, nose) && dv.reverseT <= 0 && Math.abs(dv.speed) > 0.5) {
      dv.speed = 0;
      dv.reverseT = 1.1;
      dv.repath = 0;
    } else dv.pos.copy(step);
    dv.sirenIn -= dt;
    if (dv.sirenIn <= 0) {
      dv.sirenIn = 5;
      sfx.siren([dv.pos.x, 1, dv.pos.z]);
    }
    s.pos.copy(dv.pos);
    s.yaw = dv.yaw;
  }

  function stepSim(s: Sim, dt: number) {
    if (s.mode === 'down') return stepDown(s, dt);
    const players = d.players();
    // chi vede?
    const seen = lookFor(s);
    if (seen) {
      if (s.mode !== 'chase') sfx.whistle([s.pos.x, s.pos.y + 1.6, s.pos.z]);
      s.mode = 'chase';
      s.chasing = seen.id;
      s.lostFor = 0;
      lead(seen.id, s.pos, s.goal.set(...seen.pos));
      // fischio e radio: i colleghi vicini arrivano di corsa
      for (const o of sims.values()) {
        if (o === s || o.mode === 'down' || o.chasing === seen.id) continue;
        if (o.pos.distanceTo(s.pos) > RADIO) continue;
        o.mode = 'chase';
        o.chasing = seen.id;
        o.lostFor = 0.5;
        o.goal.set(...seen.pos);
        o.repath = 0;
      }
    } else if (s.mode === 'chase') {
      s.lostFor += dt;
      const p = players.find((q) => q.id === s.chasing);
      if (p && s.lostFor < 2) lead(p.id, s.pos, s.goal.set(...p.pos)); // per un attimo indovina dove va
      if (s.lostFor > 6 && !s.drive) {
        s.mode = 'search';
        s.searchLeft = SEARCH_TIME * 0.6;
        // cerca più avanti, dove stava andando
        const t = p && tracks.get(p.id);
        s.callPos.copy(s.goal);
        if (t) {
          const ahead = s.goal.clone().addScaledVector(t.vel, 3);
          if (nav.outdoor(ahead)) s.callPos.copy(ahead);
        }
        s.chasing = null;
      }
    } else {
      // l'orecchio: chi corre o trascina roba lì vicino si fa sentire anche alle spalle
      s.earT -= dt;
      if (s.earT <= 0)
        for (const p of players) {
          const t = tracks.get(p.id);
          if (!t || p.arrested || Math.abs(t.pos.y - s.pos.y) > 2.5) continue;
          const loud = t.vel.length() > 3.4 || (!!p.carry && t.vel.length() > 0.5);
          if (!loud || t.pos.distanceTo(s.pos) > 12) continue;
          s.earT = 2;
          s.mode = 'search';
          s.searchLeft = Math.max(s.searchLeft, SEARCH_TIME * 0.6);
          s.callPos.copy(t.pos);
          s.goal.copy(t.pos);
          s.repath = 0;
          s.yaw = Math.atan2(-(t.pos.x - s.pos.x), -(t.pos.z - s.pos.z));
          break;
        }
    }
    if (s.drive) return stepDrive(s, dt);
    // scappano in macchina: corre alla sua e li insegue
    const gc = d.gangCar();
    if (s.mode === 'chase' && s.chasing && gc?.occupants.includes(s.chasing) && cars.has(s.id)) {
      const toCar = Math.hypot(s.car.x - s.pos.x, s.car.z - s.pos.z);
      if (toCar < 40) {
        s.goal.copy(s.car);
        if (toCar < 3.4) return startDrive(s);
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
        // il giro si allarga col passare del tempo
        s.goal.copy(nav.wander(s.callPos, 8 + (SEARCH_TIME - s.searchLeft) * 0.5));
        s.repath = 0;
      }
    }
    if (s.mode === 'leave' && Math.hypot(s.car.x - s.pos.x, s.car.z - s.pos.z) < 3.4) {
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
            // scende accanto alla macchina, dal lato della chiamata
            const call = new THREE.Vector3(...pos);
            const side = new THREE.Vector3(call.x - car.x, 0, call.z - car.z);
            if (side.lengthSq() < 0.01) side.set(1, 0, 0);
            const s = spawnSim(id, car.clone().add(side.normalize().multiplyScalar(2.4)), call);
            s.car.copy(car);
            s.carYaw = CAR_YAW;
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
        v.mode = n.mode;
        v.drive = n.car ? { pos: new THREE.Vector3(...n.car.pos), yaw: n.car.yaw } : null;
      }
      for (const id of [...visuals.keys()]) if (!seen.has(id)) dropVisual(id);
    },
    update(dt: number) {
      clock += dt;
      if (d.isHost()) {
        // velocità di tutti (dagli spostamenti), per anticipare dove vanno
        for (const p of d.players()) {
          const at = new THREE.Vector3(...p.pos);
          const t = tracks.get(p.id);
          if (!t) {
            tracks.set(p.id, { pos: at, vel: new THREE.Vector3() });
            continue;
          }
          const v = at.clone().sub(t.pos).divideScalar(Math.max(dt, 1e-3));
          if (v.length() < 25) t.vel.lerp(v.setY(0), Math.min(1, dt * 4));
          t.pos.copy(at);
        }
        const gc = d.gangCar();
        if (gc) {
          if (gangSeen) {
            const v = gc.pos.clone().sub(gangLast).divideScalar(Math.max(dt, 1e-3));
            if (v.length() < 60) gangVel.lerp(v.setY(0), Math.min(1, dt * 6));
          }
          gangLast.copy(gc.pos);
          gangSeen = true;
        }
        for (const s of [...sims.values()]) stepSim(s, dt);
        for (const s of sims.values()) {
          const v = visual(s.id);
          v.target.copy(s.pos);
          v.yaw = s.yaw;
          v.mode = s.mode;
          v.drive = s.drive ? { pos: s.drive.pos, yaw: s.drive.yaw } : null;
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
              car: s.drive
                ? { pos: [s.drive.pos.x, s.drive.pos.y, s.drive.pos.z] as Vec3, yaw: s.drive.yaw }
                : undefined,
            })),
          );
        }
      }
      // pupazzi: passo uno a 12 fps come tutti, torcia davanti
      const stepNow = Math.floor(clock * 12) !== Math.floor((clock - dt) * 12);
      for (const [id, v] of visuals) {
        const c = cars.get(id);
        if (v.drive && c) {
          // al volante: il pupazzo non si vede, la macchina segue l'inseguimento
          v.obj.visible = false;
          v.obj.position.copy(v.drive.pos);
          const k = d.isHost() ? 1 : Math.min(1, dt * 8);
          c.obj.position.lerp(v.drive.pos, k);
          c.yaw += wrapAngle(v.drive.yaw - c.yaw) * k;
          c.obj.rotation.y = c.yaw;
          // i fari al posto della torcia
          v.light.pos.set(
            c.obj.position.x - Math.sin(c.yaw) * 4,
            1,
            c.obj.position.z - Math.cos(c.yaw) * 4,
          );
          continue;
        }
        syncDown(v);
        if (!v.rag) v.obj.visible = true;
        if (v.rag) {
          // la torcia è finita per terra
          v.light.pos.copy(v.rag.head.position).y += 0.3;
          continue;
        }
        if (stepNow) {
          v.obj.position.lerp(v.target, d.isHost() ? 1 : 0.6);
          v.obj.rotation.y = v.yaw;
          v.wobble.update(1 / 12, v.obj.position, v.yaw);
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
        // il corpo che ferma la macchina della banda segue quello che si vede
        c.body.setNextKinematicTranslation({
          x: c.obj.position.x,
          y: c.obj.position.y + 0.8,
          z: c.obj.position.z,
        });
        c.body.setNextKinematicRotation({ x: 0, y: Math.sin(c.yaw / 2), z: 0, w: Math.cos(c.yaw / 2) });
        c.light.pos.set(c.obj.position.x, 2.3, c.obj.position.z);
        c.lampA.visible = on;
        c.lampB.visible = !on;
        c.light.col.set(on ? 0.3 : 0.1, on ? 0.5 : 0.2, on ? 1.8 : 0.6);
      }
    },
    /** solo il capo: l'agente va a terra (investito, colpito) */
    knock(id: string, push: THREE.Vector3) {
      const s = sims.get(id);
      if (!d.isHost() || !s || s.mode === 'down' || s.drive) return false;
      s.mode = 'down';
      s.downT = DOWN_TIME;
      s.chasing = null;
      s.collider.setEnabled(false);
      visual(id).push = push.clone();
      return true;
    },
    /** gli agenti in piedi, per vedere chi viene colpito */
    targets() {
      return [...visuals.entries()]
        .filter(([, v]) => !v.rag)
        .map(([id, v]) => ({ id, pos: v.obj.position }));
    },
    /** per i test da console: cosa si vede di ogni agente */
    visuals: () =>
      [...visuals.entries()].map(([id, v]) => ({
        id,
        visible: v.obj.visible,
        mode: v.mode,
        rag: !!v.rag,
        drive: v.drive?.pos.toArray(),
        car: cars.get(id)?.obj.position.toArray(),
      })),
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
        drive: s.drive && { speed: s.drive.speed, stopT: s.drive.stopT, rev: s.drive.reverseT },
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
