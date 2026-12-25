import * as THREE from 'three';
import { assetMesh } from '../assets';
import { createWobble, type Wobble } from '../characters/wobble';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import RAPIER from '@dimforge/rapier3d-compat';
import type { NpcState, PlayerState, Vec3, Weapon } from '@game/shared';
import { tl, MILITIA_DELAY, NAVI_SHORE_X } from '@game/shared';
import { sfx } from '../audio/sfx';
import type { PointLight } from '../render/lights';
import { roadNet } from '../world/city/plan';
import { naviRoads } from '../world/navi/layout';
import { RIDES } from './traffic';
import type { Nav } from '../world/nav';
import {
  chase,
  createDriver,
  drive as steerTo,
  plan,
  spread,
  track,
  type Bulk,
  type Driver,
  type Ground,
  type Prey,
} from './pursuit';
import type { Physics } from '../world/physics';
import { placed, STANDING, type ShotTarget } from '../combat/shooting';

// La milizia. Il client del capo la simula con la fisica vera della città (muri, scale,
// linea di vista) e manda lo stato al server; gli altri la vedono dagli snapshot.
// Arriva guidando dal bordo del quartiere dove qualcuno ha fatto rumore, perlustra a piedi, insegue
// chi vede (in macchina, se la banda scappa in macchina), arresta. Insegue l'ultimo punto in cui ha
// visto qualcuno, non dove sta davvero: chi gira l'angolo e sparisce la semina.

const SPEED = { arrive: 3.0, search: 2.0, chase: 4.9, leave: 3.0, down: 0 };
/** quanto resta a terra un agente investito o colpito */
const DOWN_TIME = 4;
/** colpito dalla pistola resta giù di più; al secondo colpo, o con la doppietta, non si rialza fino all'alba */
const SHOT_TIME = 9;
const SHOT_HURT: Record<Weapon, number> = {
  pistola: 1,
  fucile: 2,
  piombini: 0,
  pistola9: 1,
  mitra9: 1,
};
/** a terra cade come le persone, con la sua divisa (persona «milite», blender/persona/milite.py) */
const UNIFORM = { person: 'milite' };
/** chi è a meno di così sente il fischio e la radio del collega */
const RADIO = 45;
/** di notte una macchina con i fari si vede da lontano */
const CAR_SIGHT = 34;
/** chi insegue in macchina tiene d'occhio la preda da più lontano */
const CHASE_SIGHT = 65;
/** una macchina ferma e nascosta si nota la metà */
const STILL_SIGHT = 0.5;
/**
 * La barra dell'arresto in macchina e sul motorino, una per mezzo: si riempie se una volante che vi insegue vi sta addosso (entro
 * BAR_NEAR m) e voi andate sotto BAR_SLOW m/s; piena, arrestano tutti quelli a bordo. Una volante la riempie
 * in BAR_TIME secondi, ognuna in più aggiunge BAR_EXTRA. Ripartendo si svuota in BAR_DRAIN secondi.
 */
const BAR_NEAR = 7;
const BAR_SLOW = 4;
const BAR_TIME = 3;
const BAR_EXTRA = 0.6;
const BAR_DRAIN = 1.5;
/** fermi, ma senza volanti addosso: scende piano */
const BAR_IDLE = 4;
/** la macchina della banda tirata fa 20-25 m/s sui rettilinei: stanno al passo, e chi è rimasto indietro rimonta un po' */
const DRIVE_MAX = 22;
/** con la sirena, ma senza correre come un inseguimento */
const ARRIVE_SPEED = 13;
const HUNT_SPEED = 12;
/** quanti secondi senza che nessuno vi veda prima di ammettere di avervi persi (da lì cercano senza sirena) */
const LOSE_AFTER = 9;
/** quanto girano per le strade a cercare la macchina, prima di andarsene */
const HUNT_TIME = 38;
/** per arrivare e per andarsene: quanto ci mette a tirare dritto, con del margine per svolte e retromarce */
const driveTime = (metres: number, speed: number) => 12 + (metres / speed) * 1.7;
const lengthOf = (path: THREE.Vector3[]) =>
  path.reduce((n, p, i) => (i ? n + p.distanceTo(path[i - 1]!) : 0), 0);
/** quanto prima della scadenza spunta al bordo del quartiere: dipende dalla strada che deve fare */
const DRIVE_IN = { min: 9, max: 16 };

/** quello che la milizia sa di chi scappa: uno solo per tutti, passa per radio. `lost`: da quanto nessuno lo vede */
interface Quarry extends Prey {
  key: string;
  /** è su un mezzo */
  byCar: boolean;
  /** visto da qualcuno a questo passo */
  seen: boolean;
}
/** al volante: sta arrivando, insegue, cerca chi ha perso, o se ne va */
interface Drive {
  why: 'arrive' | 'chase' | 'hunt' | 'leave';
  goal: THREE.Vector3;
  /** chi inseguono: quello che ne sanno è di tutti (vedi Quarry) */
  quarry: Quarry | null;
  /** chi guida: sterzo, compito, percorso (pursuit.ts) */
  wheel: Driver;
  /** da quanto dura questa fase, e quanto può durare se sta andando da qualche parte */
  t: number;
  limit: number;
  /** aspetta il collega che sta salendo */
  hold: number;
  /** da quanto sono fermi accanto alla preda ferma */
  still: number;
  stillT: number;
  stillAt: THREE.Vector3;
}
/** un equipaggio: due agenti e la loro macchina */
interface Crew {
  id: string;
  pos: THREE.Vector3;
  yaw: number;
  /** dove parcheggia, dove qualcuno ha chiamato */
  spot: THREE.Vector3;
  call: THREE.Vector3;
  drive: Drive | null;
  /** la macchina se n'è andata dal quartiere */
  gone: boolean;
  /** gomme bucate */
  flats: number;
  /** da quanto sono tutti fuori combattimento */
  deadT: number;
}
/** come si parcheggia: lungo la strada (davanti = -z), un po' storta */
const CAR_YAW = 0.15;
/**
 * La fuga dalla banca con l'allarme (client/src/heist/escape.ts): qui non arrestano, sparano (i colpi li decide il server,
 * server/src/fuga.ts) e speronano (pursuit.ts). Quanto vanno, quanto tardano ad arrivare e quanto cercano chi hanno perso; a
 * piedi si fermano a tiro invece di acchiappare, e attorno a una macchina ferma restano a piedi (`around`).
 */
const RAID = { max: 24, delay: 1500, hunt: 40, stand: 10, around: 18 };
/** un rinforzo chiesto per radio a inseguimento cominciato: quanto ci mette a spuntare (ms) */
const BACKUP_DELAY = 2500;
/** fermi accanto alla macchina ferma: dopo quanto scendono (s) */
const DISMOUNT = 2.5;
/** ogni quanto la squadra si ridivide i compiti (s) */
const PLAN_EVERY = 0.35;
/** gomme bucate: con una va piano, con due si ferma */
const FLAT = { slow: 7, stop: 2 };
/** la gomma di una volante, fra i colpi: l'id dell'equipaggio e questo */
export const TYRE = '#gomma';
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SIGHT = 14;
/** il fascio della torcia degli agenti (mezzo angolo) */
const BEAM_COS = Math.cos((18 * Math.PI) / 180);
const FOV_COS = Math.cos((65 * Math.PI) / 180);
const HEAR = 3.5;
const CATCH = 0.95;
/** Fred in sella e quasi fermo: lo tirano giù da qui (il motorino davanti li tiene a più di un metro) */
const CATCH_RIDER = 1.6;
/** Fred in sella e lento, a meno di così: a piedi gli corrono addosso invece di tornare alla macchina */
const RUN_AT_RIDER = 9;
/**
 * Per le scale: chi scappa su o giù dentro un palazzo si sente dai passi. Finché è entro STAIR_EAR piani e non va piano
 * o accovacciato, gli stanno dietro anche senza vederlo, per STAIR_CHASE secondi al massimo dall'ultima volta.
 */
const STAIR_EAR = 2.3 * 2.8;
const STAIR_CHASE = 14;
/** sui pioli della botola (m/s) */
const CLIMB_SPEED = 1.6;
/** chi è visto entrare nell'armadio: per quanto se lo ricordano (s) */
const HIDE_MEMORY = 45;
/** da quanto vicino aprono l'armadio (dentro non ci si arriva: c'è l'anta) */
const CATCH_HIDDEN = 1.7;
/** a piedi verso la chiamata: oltre, da lì non si passa e si mettono a cercare (il nono piano sono 45 s) */
const ARRIVE_TIME = 60;
const SEARCH_TIME = 35;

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
  crew: Crew;
  /** in macchina: 0 al volante, 1 di fianco */
  seat: 0 | 1 | null;
  /** rimasto a piedi senza macchina */
  strandT: number;
  /** da quanto va a piedi verso la chiamata */
  arriveT: number;
  callPos: THREE.Vector3;
  searchLeft: number;
  chasing: string | null;
  lostFor: number;
  vy: number;
  stuckT: number;
  stuckAt: THREE.Vector3;
  downT: number;
  /** colpi che regge ancora; out = fuori per stanotte */
  hp: number;
  out: boolean;
  /** la spinta dell'ultima caduta (la ricevono tutti) */
  push?: THREE.Vector3;
  /** fra quanto può sentire di nuovo qualcuno che corre */
  earT: number;
  /** sta scendendo o salendo i pioli della botola: dove arriva */
  climb: THREE.Vector3 | null;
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
  out: boolean;
  /** la spinta del colpo, se l'ha visto questo client */
  push: THREE.Vector3 | null;
  /** in macchina: il pupazzo non si vede, si vede la macchina */
  seat: 0 | 1 | null;
  lost: boolean;
  /** la barra dell'arresto, dallo snapshot (solo chi guida la volante) */
  bar: number;
  /** chi insegue */
  prey: string | null;
  /** l'ultimo stato per cui ha detto qualcosa, e fra quanto può riparlare */
  said: NpcState['mode'] | null;
  sayT: number;
  /** fra quanto gli gracchia la radio (s) */
  radioIn: number;
}

/** le macchine della milizia in giro, come si vedono qui: il traffico (npc/life.ts) le fa passare */
export const PATROLS = new Set<{ pos: THREE.Vector3; yaw: number; speed: number }>();

/** quanto resta libero prima e dopo la macchina parcheggiata: mai in mezzo a un incrocio */
const CLEAR = 5;
/** le strade di questa sponda del lago: a Navi la milizia arriva dai suoi posti di blocco, non dal ponte */
const netAt = (x: number) => (x > NAVI_SHORE_X ? naviRoads : roadNet);
/** Dove parcheggia la macchina: sulla strada più vicina al punto della chiamata, lontano dagli incroci. */
function carSpot(p: Vec3): THREE.Vector3 {
  const net = netAt(p[0]);
  const n = net.nearest(p[0], p[2]);
  let best = n.s;
  let far = Infinity;
  for (const [a, b] of net.stretches(n.road)) {
    if (b - a < CLEAR * 2) continue;
    const s = THREE.MathUtils.clamp(n.s, a + CLEAR, b - CLEAR);
    if (Math.abs(s - n.s) < far) ((far = Math.abs(s - n.s)), (best = s));
  }
  // accostata, anche con due ruote sul marciapiede: il traffico ci deve passare
  const { w, lane } = net.roads[n.road]!;
  const q = net.lines[n.road]!.at(best, n.side * (lane ? w / 4 : Math.min(3.3, w / 2 - 0.4)));
  return new THREE.Vector3(q.x, 0, q.z);
}

/** Da che parte arriva (e da dove se ne va) la macchina ferma in `p`, e che verso ha chi entra da lì. */
const roadEnds = (p: THREE.Vector3) =>
  netAt(p.x)
    .ways(p.x, p.z)
    .map((q) => ({ at: new THREE.Vector3(q.x, 0, q.z), yaw: Math.atan2(-q.dx, -q.dz) }));

/** L'uscita più vicina per chi è in `p`. */
const wayOut = (p: THREE.Vector3) =>
  roadEnds(carSpot([p.x, 0, p.z]))
    .map((e) => e.at)
    .reduce((a, b) => (b.distanceTo(p) < a.distanceTo(p) ? b : a));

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

/** un mezzo della banda con qualcuno sopra: la macchina, o il motorino di Fred */
export interface Ride {
  key: 'auto' | 'motorino' | 'moto';
  pos: THREE.Vector3;
  speed: number;
  body?: number;
  /** quanto è alta la cosa che si vede da lontano: il tetto, la testa di Fred in sella */
  top: number;
  occupants: string[];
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
  /** i mezzi della banda e chi c'è sopra */
  rides: () => Ride[];
  /** collider che non fanno da riparo (la roba trascinata davanti alla faccia) */
  seeThrough: () => number | null;
  /** il Forte lo tiene sollevato: intanto il tempo a terra si ferma */
  lifted: (id: string) => boolean;
  /** un agente dice qualcosa ad alta voce (chi è vicino lo sente) */
  say: (text: string, at: THREE.Vector3) => void;
  /** la fuga dalla banca con l'allarme: sparano e speronano invece di arrestare */
  raid?: () => boolean;
  /** altri bersagli per strada: i militi in piazza (heist/escape.ts) */
  street?: () => ShotTarget[];
  /** collider che gli agenti attraversano (i cancelli delle villette, che scavalcano) */
  passable?: (handle: number) => boolean;
}

/** cosa gridano: quando vedono qualcuno, quando lo perdono, appena arrivati, a terra, al collega */
const LINES: Partial<Record<NpcState['mode'] | 'lost' | 'partner', string[]>> = tl(
  {
    chase: [
      'Stoj! Milizia!',
      'Fermo! Mani in alto!',
      'Eccolo! Prendetelo!',
      'Fermati o è peggio per te!',
    ],
    lost: ['Dov’è finito?', 'Era qui un attimo fa…', 'Sarà salito per le scale. Controlla.'],
    arrive: [
      'Chi ha chiamato? Milizia!',
      'Allora, chi fa casino a quest’ora?',
      'Tu di là, io di qua.',
    ],
    down: ['Ahi! La mia schiena…', 'Maledetti!'],
    leave: ['Niente. Torniamo in macchina.', 'Qui non c’è nessuno. Andiamo.'],
  },
  {
    chase: [
      'Stoj! Police!',
      'Freeze! Hands up!',
      'There he is! Get him!',
      'Stop or it’ll be worse for you!',
    ],
    lost: ['Where did he go?', 'He was here a second ago…', 'Must have gone up the stairs. Check.'],
    arrive: [
      'Who called? Police!',
      'So, who’s making a racket at this hour?',
      'You go that way, I’ll go this way.',
    ],
    down: ['Ow! My back…', 'Damn them!'],
    leave: ['Nothing. Back to the car.', 'Nobody here. Let’s go.'],
  },
  {
    chase: [
      '¡Stoj! ¡Milicia!',
      '¡Quieto! ¡Manos arriba!',
      '¡Ahí está! ¡Cogedlo!',
      '¡Párate o será peor para ti!',
    ],
    lost: [
      '¿Dónde se ha metido?',
      'Estaba aquí hace un momento…',
      'Habrá subido por la escalera. Mira a ver.',
    ],
    arrive: [
      '¿Quién ha llamado? ¡Milicia!',
      'A ver, ¿quién arma jaleo a estas horas?',
      'Tú por allí, yo por aquí.',
    ],
    down: ['¡Ay! Mi espalda…', '¡Malditos!'],
    leave: ['Nada. Volvamos al coche.', 'Aquí no hay nadie. Vámonos.'],
  },
);
const pickLine = (k: keyof typeof LINES) => {
  const l = LINES[k]!;
  return l[Math.floor(Math.random() * l.length)]!;
};
/** il collega: stesso equipaggio, id con il suffisso (scende dall'altra parte) */
const PARTNER = '~b';
const UP = new THREE.Vector3(0, 1, 0);
const crewOf = (id: string) => id.split('~')[0]!;

export function createMilitia(d: MilitiaDeps) {
  const raid = () => !!d.raid?.();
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
      /** dove deve stare (dalla simulazione o dagli snapshot) */
      to: THREE.Vector3;
      toYaw: number;
      sirenIn: number;
      patrol: { pos: THREE.Vector3; yaw: number; speed: number };
    }
  >();
  const crews = new Map<string, Crew>();
  /** agenti già andati via: un vecchio snapshot non li fa tornare */
  const done = new Set<string>();
  /** già arrestati da qui: il server lo conferma un attimo dopo, intanto non li si insegue più */
  const caught = new Set<string>();
  /** chi è stato visto entrare nell'armadio, fino a quando se lo ricordano */
  const sawHide = new Map<string, number>();
  /** chi era già nascosto al passo prima (per sapere chi ci è appena entrato) */
  const wasHidden = new Set<string>();
  /** posizione e velocità dei giocatori, per anticipare dove vanno */
  const tracks = new Map<string, { pos: THREE.Vector3; vel: THREE.Vector3 }>();
  /**
   * I mezzi della banda, riletti a ogni passo; e per ognuno velocità, ultimo posto e barra dell'arresto (0..1): la
   * barra la tiene il capo, gli altri la leggono dagli snapshot. `pressing`: le volanti che a questo passo gli stanno
   * addosso, e chi c'è al volante.
   */
  let rides: Ride[] = [];
  const trails = new Map<
    Ride['key'],
    {
      vel: THREE.Vector3;
      last: THREE.Vector3 | null;
      bar: number;
      pressing: { c: Crew; by: string }[];
    }
  >();
  const trail = (key: Ride['key']) => {
    let t = trails.get(key);
    if (!t) trails.set(key, (t = { vel: new THREE.Vector3(), last: null, bar: 0, pressing: [] }));
    return t;
  };
  /** il mezzo su cui sta questo giocatore */
  const rideOf = (id: string | null | undefined) =>
    id ? rides.find((r) => r.occupants.includes(id)) : undefined;
  /** come si muove chi scappa: il suo mezzo, o le sue gambe */
  const velOf = (id: string) => {
    const r = rideOf(id);
    return r ? trail(r.key).vel : (tracks.get(id)?.vel ?? new THREE.Vector3());
  };
  /** dove parcheggerà chi è stato chiamato (serve al capo nuovo, se il vecchio cade a metà strada) */
  const spots = new Map<string, { spot: THREE.Vector3; call: THREE.Vector3 }>();
  const lights: PointLight[] = [];
  let sendIn = 0;
  let clock = 0;
  const timers: number[] = [];

  /** la macchina di un equipaggio sta qui: la crea se non c'è */
  function placeCar(id: string, at: THREE.Vector3, yaw: number) {
    const old = cars.get(id);
    if (old) {
      old.to.copy(at);
      old.toYaw = yaw;
      return;
    }
    const c = makeCar();
    c.g.position.copy(at);
    c.g.rotation.y = yaw;
    c.g.userData.vehicle = true;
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
    const patrol = { pos: c.g.position, yaw, speed: 0 };
    cars.set(id, {
      obj: c.g,
      lampA: c.lampA,
      lampB: c.lampB,
      light,
      body,
      yaw,
      to: at.clone(),
      toYaw: yaw,
      sirenIn: 0,
      patrol,
    });
    PATROLS.add(patrol);
  }

  function removeCar(id: string) {
    const c = cars.get(id);
    if (!c) return;
    scene.remove(c.obj);
    PATROLS.delete(c.patrol);
    phys.world.removeRigidBody(c.body);
    lights.splice(lights.indexOf(c.light), 1);
    cars.delete(id);
  }

  function spawnSim(
    id: string,
    at: THREE.Vector3,
    callPos: THREE.Vector3,
    crew: Crew,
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
      crew,
      seat: null,
      strandT: 0,
      arriveT: 0,
      callPos: callPos.clone(),
      searchLeft: SEARCH_TIME,
      chasing: null,
      lostFor: 0,
      vy: 0,
      stuckT: 0,
      stuckAt: at.clone(),
      downT: mode === 'down' ? DOWN_TIME : 0,
      hp: 2,
      out: false,
      earT: 0,
      climb: null,
    };
    if (mode === 'down') collider.setEnabled(false);
    sims.set(id, s);
    return s;
  }

  function removeSim(s: Sim) {
    phys.world.removeCharacterController(s.cc);
    phys.world.removeRigidBody(s.body);
    sims.delete(s.id);
    done.add(s.id);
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
        col: new THREE.Vector3(1.9, 1.8, 1.55),
        range: 17,
        dir: new THREE.Vector3(0, -0.1, -1),
        cone: 0.8,
      };
      lights.push(light);
      v = {
        obj,
        body,
        light,
        target: new THREE.Vector3(),
        yaw: 0,
        wobble: createWobble(rig.tags),
        mode: 'arrive',
        said: null,
        sayT: 0,
        radioIn: 2 + Math.random() * 8,
        rag: null,
        out: false,
        push: null,
        seat: null,
        lost: false,
        bar: 0,
        prey: null,
      };
      visuals.set(id, v);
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
  }

  /**
   * Il capo: vede qualcuno? (Fred a piedi passa per un passante, se non porta niente di grosso; sul motorino no)
   * Di notte si vede poco: chi tiene la torcia accesa si fa vedere da più lontano, chi va
   * accovacciato da meno; dentro il fascio della torcia dell'agente si vede meglio.
   */
  function lookFor(s: Sim): (PlayerState & { self?: boolean }) | null {
    const eye = s.pos.clone().setY(s.pos.y + (s.seat !== null ? 1.4 : 1.6));
    const fwd = new THREE.Vector3(-Math.sin(s.yaw), 0, -Math.cos(s.yaw));
    let best: (PlayerState & { self?: boolean }) | null = null;
    let bd = Infinity;
    const own = cars.get(crewOf(s.id))?.body.handle;
    const shield = d.seeThrough();
    // né la propria macchina né la roba che uno si trascina davanti fanno da riparo
    const skip = (c: RAPIER.Collider) =>
      c.handle === shield || (own !== undefined && c.parent()?.handle === own);
    for (const p of d.players()) {
      if (p.arrested || caught.has(p.id) || p.hidden || p.pos[1] < -50) continue;
      const gc = rideOf(p.id);
      const inCar = !!gc;
      if (p.role === 'fred' && !p.carry && !inCar && s.chasing !== p.id) continue;
      // e il mezzo della banda non nasconde chi ci sta sopra
      const skipBoth = (c: RAPIER.Collider) =>
        skip(c) || (gc?.body !== undefined && c.parent()?.handle === gc.body);
      // in macchina si guarda il tetto (la macchina stessa non nasconde chi c'è dentro)
      const head = gc
        ? gc.pos.clone().setY(gc.pos.y + gc.top)
        : new THREE.Vector3(p.pos[0], p.pos[1] + 1.5, p.pos[2]);
      const to = head.clone().sub(eye);
      const dist = to.length();
      const facing = to.clone().setY(0).normalize().dot(fwd);
      let sight = inCar ? CAR_SIGHT : SIGHT;
      if (inCar && s.seat !== null && s.crew.drive?.why === 'chase') sight = CHASE_SIGHT;
      // fermi in un angolo, dopo averli persi: passano vicino e non vi notano
      if (gc && Math.abs(gc.speed) < 1 && (s.crew.drive?.quarry?.lost ?? 9) > 1.5)
        sight *= STILL_SIGHT;
      if (!inCar) {
        if (p.torch) sight *= 1.4;
        if (p.crouch) sight *= 0.6;
        if (facing > BEAM_COS) sight *= 1.25;
      }
      if (dist > sight || Math.abs(head.y - eye.y) > 4) continue;
      const chasingThis = s.chasing === p.id;
      if (dist > HEAR && facing < FOV_COS && !chasingThis && !inCar) continue;
      if (phys.blocked(eye, head, 0.5, s.collider, inCar ? skipBoth : skip)) continue;
      if (dist < bd) {
        bd = dist;
        best = p;
      }
    }
    return best;
  }

  /** a terra come un sacco, poi si rialza dov'è finito il busto e riprende a cercare */
  function stepDown(s: Sim, dt: number) {
    if (s.out || d.lifted(s.id)) return;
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

  /**
   * A piedi in più d'uno: il più vicino gli corre dietro, gli altri gli vanno davanti, uno per parte, per chiuderlo.
   * `lost`: non lo vedono più, e si dividono le strade.
   */
  function surround(s: Sim, id: string, out: THREE.Vector3) {
    const t = tracks.get(id);
    if (!t || !nav.outdoor(t.pos)) return out;
    const pack = [...sims.values()].filter(
      (o) => o.seat === null && o.mode === 'chase' && o.chasing === id,
    );
    const gap = s.pos.distanceTo(t.pos);
    const rank = pack.filter((o) => o !== s && o.pos.distanceTo(t.pos) < gap).length;
    const v = t.vel.length();
    if (!rank || gap < 3.5 || v < 1) return out;
    const side = rank % 2 ? 1 : -1;
    const run = Math.min(12, 3 + gap * 0.6);
    const to = t.pos
      .clone()
      .addScaledVector(t.vel, run / v)
      .add(new THREE.Vector3((-t.vel.z / v) * side * 3.5, 0, (t.vel.x / v) * side * 3.5));
    return nav.outdoor(to) && nav.walkClear(t.pos, to) ? out.copy(to) : out;
  }

  const crewSims = (c: Crew) => [...sims.values()].filter((s) => s.crew === c);

  /** quanto può metterci ad arrivare in `goal` */
  const timeTo = (from: THREE.Vector3, goal: THREE.Vector3, why: Drive['why']) =>
    why === 'arrive' || why === 'leave'
      ? driveTime(roadLength(from, goal), why === 'arrive' ? ARRIVE_SPEED : HUNT_SPEED)
      : Infinity;
  const roadLength = (from: THREE.Vector3, goal: THREE.Vector3) =>
    lengthOf([from, ...nav.drivePath(from, goal)]);

  function newDrive(c: Crew, why: Drive['why'], goal: THREE.Vector3): Drive {
    c.drive = {
      why,
      goal: goal.clone(),
      quarry: null,
      wheel: createDriver(c.id, c.pos, c.yaw),
      t: 0,
      limit: timeTo(c.pos, goal, why),
      hold: 0,
      still: 0,
      stillT: 0,
      stillAt: c.pos.clone(),
    };
    return c.drive;
  }

  function setDrive(dv: Drive, why: Drive['why'], goal: THREE.Vector3) {
    dv.why = why;
    dv.goal.copy(goal);
    dv.t = 0;
    dv.wheel.repath = 0;
    dv.wheel.waiting = false;
  }

  /** sale: al volante se il posto è libero, sennò di fianco */
  function board(s: Sim) {
    s.seat = crewSims(s.crew).some((o) => o.seat === 0) ? 1 : 0;
    s.collider.setEnabled(false);
    s.pos.copy(s.crew.pos);
    s.path = [];
    s.strandT = 0;
  }

  /** scende dal suo lato e riprende a piedi */
  function alight(s: Sim) {
    if (s.seat === null) return;
    const c = s.crew;
    const side = new THREE.Vector3(Math.cos(c.yaw), 0, -Math.sin(c.yaw)).multiplyScalar(
      s.seat ? 2.2 : -2.2,
    );
    s.seat = null;
    let at = c.pos.clone().add(side);
    if (!nav.outdoor(at) || !nav.walkClear(c.pos, at)) at = c.pos.clone().sub(side);
    // da quella parte è già sceso il collega: uno dentro l'altro non si muoverebbero più
    for (const o of crewSims(c))
      if (o !== s && o.seat === null && Math.hypot(o.pos.x - at.x, o.pos.z - at.z) < 0.9)
        at.add(new THREE.Vector3(-Math.sin(c.yaw), 0, -Math.cos(c.yaw)).multiplyScalar(1.4));
    at.y = nav.heightAt(at.x, at.z);
    s.pos.copy(at);
    s.yaw = c.yaw;
    s.body.setTranslation({ x: at.x, y: at.y + 0.9, z: at.z }, true);
    s.body.setNextKinematicTranslation({ x: at.x, y: at.y + 0.9, z: at.z });
    s.collider.setEnabled(true);
    s.path = [];
    s.repath = 0;
    s.vy = 0;
  }

  /** tutti giù, la macchina resta lì: ognuno va verso il suo punto */
  function unload(
    c: Crew,
    mode: 'arrive' | 'search' | 'chase',
    goal: THREE.Vector3,
    search = SEARCH_TIME * 0.6,
  ) {
    const dir = new THREE.Vector3(goal.x - c.pos.x, 0, goal.z - c.pos.z).normalize();
    for (const s of crewSims(c)) {
      if (s.seat === null) continue;
      const wide = s.seat === 1 && mode !== 'chase' ? 6 : 0; // il collega gira largo
      alight(s);
      s.mode = mode;
      s.searchLeft = search;
      s.lostFor = 0;
      s.goal.copy(goal).addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x), wide);
      s.callPos.copy(goal);
      if (mode !== 'chase') s.chasing = null;
    }
    c.drive = null;
  }

  // ---- quello che si sa di chi scappa ----

  const quarries = new Map<string, Quarry>();
  /** qualcuno lo vede adesso (o l'ha visto `lost` secondi fa): da qui lo sanno tutti */
  function spot(id: string, at: THREE.Vector3, lost = 0): Quarry {
    const ride = rideOf(id);
    const key = ride?.key ?? id;
    let q = quarries.get(key);
    if (!q) {
      q = { key, x: at.x, z: at.z, vx: 0, vz: 0, lost, trail: [], byCar: !!ride, seen: false };
      quarries.set(key, q);
    } else if (lost > q.lost) return q;
    const v = velOf(id);
    Object.assign(q, { x: at.x, z: at.z, vx: v.x, vz: v.z, lost, seen: q.seen || !lost });
    if (!lost) track(q);
    return q;
  }
  /** un passo per tutto quello che si sa: chi nessuno vede più si immagina ancora un po' dove andava */
  function stepQuarries(dt: number) {
    for (const q of quarries.values()) {
      if (q.seen) {
        q.seen = false;
        continue;
      }
      q.lost += dt;
      const r = q.byCar ? rides.find((o) => o.key === q.key) : undefined;
      // per un attimo si intuisce dov'è, poi si tira dritto verso dove andava
      if (q.lost < 1 && r) [q.x, q.z] = [r.pos.x, r.pos.z];
      else if (q.lost < 3.5) {
        const [x, z] = [q.x + q.vx * dt, q.z + q.vz * dt];
        if (nav.outdoor(new THREE.Vector3(x, nav.heightAt(x, z), z))) [q.x, q.z] = [x, z];
      } else if (q.lost > HUNT_TIME * 2) quarries.delete(q.key);
    }
  }

  /** la città per chi guida (pursuit.ts) */
  const [ga, gb] = [new THREE.Vector3(), new THREE.Vector3()];
  const ground: Ground = {
    clear: (a, b) => nav.walkClear(ga.set(a.x, 0, a.z), gb.set(b.x, 0, b.z)),
    path: (a, b) =>
      nav
        .drivePath(new THREE.Vector3(a.x, 0, a.z), new THREE.Vector3(b.x, 0, b.z))
        .map((p) => ({ x: p.x, z: p.z })),
  };
  /** quello che chi guida deve scansare: traffico e volanti */
  function bulksFor(c: Crew): Bulk[] {
    const out: Bulk[] = [];
    for (const v of RIDES)
      if (v.shown && Math.hypot(v.pose.x - c.pos.x, v.pose.z - c.pos.z) < 40)
        out.push({ x: v.pose.x, z: v.pose.z, vx: 0, vz: 0, r: v.bus ? 3 : 1.6 });
    for (const o of crews.values())
      if (o !== c && !o.gone && o.pos.distanceTo(c.pos) < 30)
        out.push({ x: o.pos.x, z: o.pos.z, vx: 0, vz: 0, r: 1.2 });
    return out;
  }
  /** la squadra di ogni preda si ridivide i compiti: chi è sull'altra sponda del lago fa squadra a sé */
  let planIn = 0;
  function stepPlans(dt: number) {
    planIn -= dt;
    if (planIn > 0) return;
    planIn = PLAN_EVERY;
    for (const q of quarries.values())
      for (const navi of [true, false]) {
        const team = [...crews.values()]
          .map((c) => c.drive)
          .filter((v) => v?.quarry === q && (v.why === 'chase' || v.why === 'hunt') && v.hold <= 0)
          .map((v) => v!.wheel)
          .filter((w) => w.x > NAVI_SHORE_X === navi);
        if (team.length && q.x > NAVI_SHORE_X === navi) plan(team, q, netAt(q.x), rules());
        // la preda è di là dal lago: la si aspetta alla riva
        else for (const w of team) Object.assign(w, { role: 'cerca', goal: { x: q.x, z: q.z } });
      }
  }
  /** due volanti in corsa una dentro l'altra si scostano */
  function spreadCars() {
    const on = [...crews.values()].filter((c) => c.drive && !c.gone);
    spread(
      on.map((c) => c.drive!.wheel),
      ground,
    );
    for (const c of on) [c.pos.x, c.pos.z] = [c.drive!.wheel.x, c.drive!.wheel.z];
  }
  const rules = () => ({ top: raid() ? RAID.max : DRIVE_MAX, raid: raid() });

  /** Un passo di guida: `move` muove il volante, qui la macchina gli va dietro. */
  function roll(c: Crew, move: (w: Driver, bulks: Bulk[]) => void) {
    const w = c.drive!.wheel;
    move(w, bulksFor(c));
    if (c.flats) w.speed = Math.min(w.speed, FLAT.slow);
    c.pos.set(w.x, nav.heightAt(w.x, w.z), w.z);
    c.yaw = w.yaw;
  }
  /** verso un punto qualsiasi, per strada */
  const goTo = (c: Crew, dt: number, top: number) =>
    roll(c, (w, bulks) => {
      w.goal = { x: c.drive!.goal.x, z: c.drive!.goal.z };
      steerTo(w, dt, ground, { top, stop: true, bulks });
    });

  /** la radio: un equipaggio in macchina si mette a inseguire */
  function tipOff(dv: Drive, q: Quarry) {
    if (dv.why !== 'chase') setDrive(dv, 'chase', new THREE.Vector3(q.x, 0, q.z));
    dv.quarry = q;
  }

  /** la barra dell'arresto, una per mezzo: piena, tutti giù e in arresto */
  function stepBar(dt: number) {
    if (raid()) return;
    for (const key of ['auto', 'motorino', 'moto'] as const) {
      const t = trail(key);
      const r = rides.find((q) => q.key === key);
      if (!r?.occupants.length) {
        t.bar = 0;
        continue;
      }
      if (!t.pressing.length) {
        const drain = Math.abs(r.speed) >= BAR_SLOW ? BAR_DRAIN : BAR_IDLE;
        t.bar = Math.max(0, t.bar - dt / drain);
        continue;
      }
      t.bar += (dt / BAR_TIME) * (1 + BAR_EXTRA * (t.pressing.length - 1));
      if (t.bar < 1) continue;
      t.bar = 0;
      for (const id of r.occupants) {
        d.arrest(id, t.pressing[0]!.by);
        caught.add(id);
      }
      for (const p of t.pressing) unload(p.c, 'search', p.c.pos, SEARCH_TIME * 0.5);
    }
  }

  /** la macchina in strada: chi è a bordo guarda, il volante segue quello che sanno */
  function stepCrew(c: Crew, dt: number) {
    const dv = c.drive;
    if (!dv) return;
    const aboard = crewSims(c).filter((s) => s.seat !== null);
    if (!aboard.some((s) => s.seat === 0)) {
      // al volante non c'è più nessuno (l'hanno colpito): il collega scende e cerca
      if (aboard.length) unload(c, 'search', c.pos);
      c.drive = null;
      return;
    }
    // tutte e due le gomme a terra: si scende
    if (c.flats >= FLAT.stop) return unload(c, 'chase', dv.goal);
    dv.t += dt;
    let seen: ReturnType<typeof lookFor> = null;
    for (const s of aboard) {
      s.pos.copy(c.pos);
      s.yaw = c.yaw;
      seen ??= lookFor(s);
    }
    if (seen) {
      const r = rideOf(seen.id);
      if (dv.why !== 'chase') sfx.whistle([c.pos.x, c.pos.y + 1.6, c.pos.z]);
      const at = r ? r.pos : new THREE.Vector3(...seen.pos);
      tipOff(dv, spot(seen.id, at));
      for (const s of aboard) s.chasing = seen.id;
      radio(seen.id, at, c);
    }
    /** il mezzo di chi stanno inseguendo */
    const gc = rideOf(aboard[0]!.chasing);
    const q = dv.quarry;
    if (q && dv.why === 'chase') dv.goal.set(q.x, c.pos.y, q.z);
    const lost = q?.lost ?? 0;
    for (const s of aboard) s.mode = dv.why === 'hunt' ? 'search' : dv.why;
    if (dv.hold > 0) {
      dv.hold -= dt;
      const mate = crewSims(c).find((s) => s.seat === null && s.mode !== 'down' && !s.out);
      if (mate && mate.pos.distanceTo(c.pos) < 25) return;
      dv.hold = 0;
    }
    const dist = Math.hypot(dv.goal.x - c.pos.x, dv.goal.z - c.pos.z);
    // fermo da troppo: incastrato
    dv.stillT += dt;
    let stuck = false;
    if (dv.stillT > 5) {
      stuck = c.pos.distanceTo(dv.stillAt) < 1.5;
      dv.stillT = 0;
      dv.stillAt.copy(c.pos);
    }

    if (dv.why === 'arrive') {
      if (dist < 4 || stuck || dv.t > dv.limit) return unload(c, 'arrive', c.call, SEARCH_TIME);
      return goTo(c, dt, ARRIVE_SPEED);
    }
    if (dv.why === 'chase' && q) {
      // l'ha già preso un collega
      const prey = d.players().find((p) => p.id === aboard[0]!.chasing);
      if (!seen && (!prey || prey.arrested || caught.has(prey.id)))
        return unload(c, 'search', c.pos, SEARCH_TIME * 0.5);
      // scappa a piedi: si scende e si corre
      if (!q.byCar && dist < 14 && Math.abs(dv.wheel.speed) < 7)
        return unload(c, lost < 2 ? 'chase' : 'search', dv.goal);
      // vi sta addosso e andate piano: la barra dell'arresto sale (vedi stepBar)
      if (
        seen &&
        q.byCar &&
        gc &&
        Math.abs(gc.speed) < BAR_SLOW &&
        c.pos.distanceTo(gc.pos) < BAR_NEAR
      )
        trail(gc.key).pressing.push({ c, by: aboard[0]!.id });
      // fermo dove la volante non arriva (un cortile, dietro i garage): lo si va a prendere a piedi
      if (
        stuck &&
        seen &&
        gc &&
        Math.abs(gc.speed) < BAR_SLOW &&
        c.pos.distanceTo(gc.pos) >= BAR_NEAR
      )
        return unload(c, 'chase', gc.pos);
      // seminati
      if (lost > LOSE_AFTER) {
        if (!q.byCar) return unload(c, 'search', dv.goal);
        for (const s of aboard) s.chasing = null;
        setDrive(dv, 'hunt', dv.goal);
        return;
      }
      // nella fuga: la macchina è ferma e chiusa, giù tutti a sparare (se riparte risalgono, vedi stepSim)
      if (raid() && seen && dv.wheel.settled && gc && Math.abs(gc.speed) < 2) {
        dv.still += dt;
        if (dv.still > DISMOUNT) return unload(c, 'chase', dv.goal);
      } else dv.still = 0;
      // a piedi non lo si investe: ci si accosta
      if (!q.byCar) return goTo(c, dt, dist < 30 ? 9 : DRIVE_MAX);
      return roll(c, (w, bulks) => chase(w, dt, q, ground, rules(), bulks));
    }
    if (dv.why === 'hunt') {
      if (dv.t > (raid() ? RAID.hunt : HUNT_TIME)) {
        setDrive(dv, 'leave', wayOut(c.pos));
        dv.limit = timeTo(c.pos, dv.goal, 'leave');
        return;
      }
      // ognuno la sua strada (plan): a passo di chi guarda bene in giro
      return roll(c, (w, bulks) => steerTo(w, dt, ground, { top: HUNT_SPEED, bulks }));
    }
    // se ne va: arrivato al bordo del quartiere sparisce
    if (dist < 6 || dv.t > dv.limit) {
      c.gone = true;
      c.drive = null;
      for (const s of aboard) removeSim(s);
      return;
    }
    goTo(c, dt, HUNT_SPEED);
  }

  /** fischio e radio: i colleghi vicini arrivano di corsa; se scappano su un mezzo, le altre volanti da dovunque siano */
  function radio(id: string, at: THREE.Vector3, from: Crew) {
    const q = spot(id, at);
    for (const c of crews.values()) {
      const dv = c.drive;
      if (c === from || !dv || c.pos.x > NAVI_SHORE_X !== from.pos.x > NAVI_SHORE_X) continue;
      if (!q.byCar && (dv.why === 'leave' || c.pos.distanceTo(from.pos) > RADIO * 3)) continue;
      // sta già dietro a un altro
      if (dv.why === 'chase' && dv.quarry && dv.quarry !== q && dv.quarry.lost < 2) continue;
      tipOff(dv, q);
      for (const s of crewSims(c)) if (s.seat !== null) s.chasing = id;
    }
    for (const o of sims.values()) {
      if (o.seat !== null || o.mode === 'down' || o.chasing === id) continue;
      if (o.pos.distanceTo(from.pos) > RADIO && o.pos.distanceTo(at) > RADIO) continue;
      o.mode = 'chase';
      o.chasing = id;
      o.lostFor = 0.5;
      o.goal.copy(at);
      o.repath = 0;
    }
  }

  /**
   * L'armadio: dentro non ti vede nessuno (`lookFor` salta chi è nascosto), a meno che un agente
   * non ti stesse guardando proprio mentre ci entravi. Allora se lo ricorda per un po', viene ad aprirlo
   * e ti arresta.
   */
  function noteHiding() {
    for (const p of d.players()) {
      if (!p.hidden) {
        wasHidden.delete(p.id);
        sawHide.delete(p.id);
        continue;
      }
      if (wasHidden.has(p.id)) continue;
      wasHidden.add(p.id);
      const seenBy = [...sims.values()].some(
        (s) => s.seat === null && s.mode === 'chase' && s.chasing === p.id && s.lostFor < 0.6,
      );
      if (seenBy) sawHide.set(p.id, clock + HIDE_MEMORY);
    }
    for (const [id, until] of sawHide) if (clock > until) sawHide.delete(id);
  }

  /**
   * Gli agenti a piedi passano attraverso gli altri agenti e le macchine della milizia: prima si
   * bloccavano uno contro l'altro nei corridoi e sulle scale, e chi scendeva vicino a un'altra volante
   * restava chiuso dentro la sua scatola senza più potersi muovere.
   */
  const passThrough = (c: RAPIER.Collider) => {
    if (d.passable?.(c.handle)) return false;
    for (const o of sims.values()) if (o.collider.handle === c.handle) return false;
    const parent = c.parent()?.handle;
    if (parent !== undefined)
      for (const car of cars.values()) if (car.body.handle === parent) return false;
    return true;
  };

  /** dentro un palazzo, su o giù per le scale: lo sente correre? (piano o accovacciati no) */
  function hearsSteps(s: Sim, p: PlayerState) {
    const t = tracks.get(p.id);
    if (!t || p.crouch || p.hidden || nav.outdoor(t.pos) || t.vel.length() < 1.6) return false;
    return (
      Math.abs(t.pos.y - s.pos.y) < STAIR_EAR &&
      Math.hypot(t.pos.x - s.pos.x, t.pos.z - s.pos.z) < 12
    );
  }

  /** i pioli della botola: dritto da sopra a sotto, attraverso il pavimento */
  function stepClimb(s: Sim, dt: number) {
    const to = s.climb!;
    const v = to.clone().sub(s.pos);
    const len = v.length();
    if (len <= CLIMB_SPEED * dt) {
      s.pos.copy(to);
      s.climb = null;
      s.repath = 0;
      s.vy = 0;
    } else s.pos.addScaledVector(v, (CLIMB_SPEED * dt) / len);
    s.body.setNextKinematicTranslation({ x: s.pos.x, y: s.pos.y + 0.9, z: s.pos.z });
    s.stuckT = 0;
  }

  function stepSim(s: Sim, dt: number) {
    if (s.seat !== null) return; // ci pensa stepCrew
    if (s.mode === 'down') return stepDown(s, dt);
    if (s.climb) return stepClimb(s, dt);
    const players = d.players();
    // chi vede?
    const seen = lookFor(s);
    if (seen) {
      if (s.mode !== 'chase') sfx.whistle([s.pos.x, s.pos.y + 1.6, s.pos.z]);
      s.mode = 'chase';
      s.chasing = seen.id;
      s.lostFor = 0;
      surround(s, seen.id, lead(seen.id, s.pos, s.goal.set(...seen.pos)));
      for (const o of sims.values()) {
        if (o === s || o.seat !== null || o.mode === 'down' || o.chasing === seen.id) continue;
        if (o.pos.distanceTo(s.pos) > RADIO) continue;
        o.mode = 'chase';
        o.chasing = seen.id;
        o.lostFor = 0.5;
        o.goal.set(...seen.pos);
        o.repath = 0;
      }
    } else if (s.mode === 'chase' && s.chasing && sawHide.has(s.chasing)) {
      // l'ha visto entrare nell'armadio: va dritto lì, non lo perde
      const p = players.find((q) => q.id === s.chasing);
      if (p) s.goal.set(...p.pos);
      s.lostFor = 0;
    } else if (s.mode === 'chase') {
      s.lostFor += dt;
      const p = players.find((q) => q.id === s.chasing);
      const heard = !!p && hearsSteps(s, p);
      if (p && (s.lostFor < 2 || heard)) surround(s, p.id, lead(p.id, s.pos, s.goal.set(...p.pos))); // per un attimo indovina dove va
      if (s.lostFor > (heard ? STAIR_CHASE : 6)) {
        s.mode = 'search';
        s.searchLeft = SEARCH_TIME * 0.6;
        // cerca più avanti, dove stava andando
        const t = p && tracks.get(p.id);
        s.callPos.copy(s.goal);
        if (t) {
          // ognuno da una parte: davanti, a destra, a sinistra
          const n = [...sims.values()].filter((o) => o !== s && o.mode === 'search').length % 3;
          const ahead = s.goal
            .clone()
            .addScaledVector(t.vel.clone().applyAxisAngle(UP, [0, 0.9, -0.9][n]!), 3);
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
    // scappano in macchina: corrono tutti e due alla loro e li inseguono
    const gc = rideOf(s.chasing);
    const c = s.crew;
    const toCar = Math.hypot(c.pos.x - s.pos.x, c.pos.z - s.pos.z);
    const waiting = !c.gone && c.flats < FLAT.stop && (!c.drive || c.drive.hold > 0);
    if (
      s.mode === 'chase' &&
      s.chasing &&
      gc &&
      !(
        (gc.key === 'motorino' || raid()) &&
        Math.abs(gc.speed) < BAR_SLOW &&
        gc.pos.distanceTo(s.pos) < (raid() ? RAID.around : RUN_AT_RIDER)
      ) &&
      waiting &&
      toCar < 60
    ) {
      // la preda la perde di vista correndo: quello che sa è dove l'ha vista l'ultima volta
      const last = s.lostFor < 0.1 ? gc.pos.clone() : s.goal.clone();
      if (toCar < 3.4) {
        board(s);
        if (!c.drive) {
          const dv = newDrive(c, 'chase', last);
          dv.quarry = spot(s.chasing, last, Math.min(s.lostFor, 3));
          dv.hold = 2.5;
        }
        return;
      }
      s.goal.copy(c.pos);
      s.lostFor = Math.min(s.lostFor, 4); // finché non è in macchina non molla
    }
    // arresto (nella fuga dalla banca no: si fermano a tiro e sparano)
    const shooting = raid() && !!seen && s.pos.distanceTo(s.goal) < RAID.stand;
    if (s.mode === 'chase' && s.chasing && !raid()) {
      const p = players.find((q) => q.id === s.chasing);
      if (p && !p.arrested) {
        const dx = p.pos[0] - s.pos.x,
          dz = p.pos[2] - s.pos.z;
        const rider = gc?.key === 'motorino';
        const reach = p.hidden ? CATCH_HIDDEN : rider ? CATCH_RIDER : CATCH;
        // in corsa sul motorino non lo si acchiappa: passa
        const quick = rider && Math.abs(gc.speed) >= BAR_SLOW;
        if (!quick && Math.hypot(dx, dz) < reach && Math.abs(p.pos[1] - s.pos.y) < 1.3) {
          d.arrest(p.id, s.id);
          caught.add(p.id);
          p.arrested = true;
          // aperto l'armadio, prende anche chi ci stava dentro con lui
          if (p.hidden) {
            for (const o of players)
              if (
                o !== p &&
                o.hidden &&
                !o.arrested &&
                Math.hypot(o.pos[0] - p.pos[0], o.pos[2] - p.pos[2]) < 1.2
              ) {
                d.arrest(o.id, s.id);
                caught.add(o.id);
                o.arrested = true;
              }
          }
          s.mode = 'search';
          s.chasing = null;
          s.searchLeft = SEARCH_TIME * 0.5;
          s.callPos.copy(s.pos);
        }
      }
    }

    // obiettivo secondo lo stato
    if (s.mode === 'arrive') {
      s.arriveT += dt;
      const late = s.arriveT > (s.path.length ? ARRIVE_TIME : 3);
      if (late || s.pos.distanceTo(s.goal) < 2) {
        // dal punto della chiamata non si passa (portone chiuso, cortile murato): cerca da dov'è arrivato
        if (late) s.callPos.copy(s.pos);
        s.mode = 'search';
        s.searchLeft = SEARCH_TIME;
        s.path = [];
      }
    } else s.arriveT = 0;
    if (s.mode === 'search') {
      s.searchLeft -= dt;
      if (s.searchLeft <= 0) {
        s.mode = 'leave';
        s.goal.copy(c.pos);
        s.repath = 0;
      } else if (s.pos.distanceTo(s.goal) < 1.2 || s.path.length === 0) {
        // il giro si allarga col passare del tempo
        s.goal.copy(nav.wander(s.callPos, 8 + (SEARCH_TIME - s.searchLeft) * 0.5));
        s.repath = 0;
      }
    }
    if (s.mode === 'leave') {
      s.strandT += dt;
      if (waiting) s.goal.copy(c.pos);
      if (waiting && (toCar < 3.4 || s.strandT > 60)) {
        board(s);
        if (!c.drive) {
          newDrive(c, 'leave', wayOut(c.pos)).hold = 14;
        }
        return;
      }
      // la macchina è partita senza di lui: se ne va a piedi, e sparisce quando non lo guarda nessuno
      if (
        !waiting &&
        s.strandT > 20 &&
        players.every((p) => Math.hypot(p.pos[0] - s.pos.x, p.pos[2] - s.pos.z) > 35)
      )
        return removeSim(s);
    } else s.strandT = 0;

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
    // la botola: il punto dopo sta quasi a piombo, sotto o sopra
    if (
      next &&
      Math.abs(next.y - s.pos.y) > 1.5 &&
      Math.hypot(next.x - s.pos.x, next.z - s.pos.z) < 1.3
    ) {
      s.climb = next.clone();
      return;
    }
    const move = new THREE.Vector3();
    if (shooting) {
      const want = Math.atan2(-(s.goal.x - s.pos.x), -(s.goal.z - s.pos.z));
      s.yaw += wrapAngle(want - s.yaw) * Math.min(1, dt * 8);
    } else if (next) {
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
    s.cc.computeColliderMovement(s.collider, move, undefined, undefined, passThrough);
    const mv = s.cc.computedMovement();
    const t = s.body.translation();
    s.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    s.pos.set(t.x + mv.x, t.y + mv.y - 0.85, t.z + mv.z);
    // incastrato? ricalcola e fai un passo di lato
    s.stuckT += dt;
    if (s.stuckT > 1.2) {
      if (next && !shooting && s.pos.distanceTo(s.stuckAt) < 0.3) {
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

  /** nella fuga dalla banca ne arrivano tante: chi è fuori combattimento, lontano dagli occhi, si porta via (e la strada si libera) */
  function sweep(dt: number) {
    for (const c of [...crews.values()]) {
      const men = crewSims(c);
      if (c.gone || men.some((s) => !s.out)) continue;
      c.deadT += dt;
      const near = d.players().some((p) => Math.hypot(p.pos[0] - c.pos.x, p.pos[2] - c.pos.z) < 30);
      if (c.deadT < 10 || (near && c.deadT < 45)) continue;
      c.gone = true;
      for (const s of men) removeSim(s);
    }
  }

  /** la barra del mezzo che questo agente sta inseguendo, se è al volante */
  const barOf = (s: Sim) => {
    const r = s.seat === 0 ? rideOf(s.chasing) : undefined;
    return r ? Math.round(trail(r.key).bar * 100) / 100 : 0;
  };

  /** gli agenti visti dagli altri finché non ero il capo: se il capo cade, riparto da qui */
  let inherited: NpcState[] = [];
  function adopt(npcs: NpcState[]) {
    for (const n of npcs) {
      if (sims.has(n.id) || done.has(n.id)) continue;
      const at = new THREE.Vector3(...n.pos);
      const cid = crewOf(n.id);
      let c = crews.get(cid);
      if (!c) {
        const pos = n.car ? new THREE.Vector3(...n.car.pos) : at.clone();
        const s = spots.get(cid) ?? { spot: pos.clone(), call: pos.clone() };
        c = {
          id: cid,
          pos,
          yaw: n.car?.yaw ?? CAR_YAW,
          spot: s.spot,
          call: s.call,
          drive: null,
          gone: !n.car,
          flats: 0,
          deadT: 0,
        };
        crews.set(cid, c);
      }
      const s = spawnSim(
        n.id,
        at,
        at,
        c,
        n.mode === 'chase' && n.seat === undefined ? 'search' : n.mode,
        n.yaw,
      );
      s.out = !!n.out;
      if (n.seat === undefined) continue;
      board(s);
      if (c.drive) continue;
      if (n.mode === 'arrive') newDrive(c, 'arrive', c.spot);
      else if (n.mode === 'leave') newDrive(c, 'leave', wayOut(c.pos));
      else {
        const dv = newDrive(c, 'hunt', c.pos);
        const prey = n.prey ? d.players().find((p) => p.id === n.prey) : undefined;
        if (prey) tipOff(dv, spot(prey.id, new THREE.Vector3(...prey.pos), 1.5));
      }
    }
  }

  /** gli agenti: in piedi, al volante, o a terra */
  const officers = (): ShotTarget[] =>
    [...visuals.entries()]
      .filter(([, v]) => !v.out)
      .map(([id, v]) => {
        const hit = { who: 'cop' as const, id };
        const c = cars.get(crewOf(id));
        if (v.seat !== null && c) {
          const side = v.seat ? 0.5 : -0.5;
          const at = c.obj.position;
          // in macchina: busto e testa dietro al vetro (la carrozzeria ferma il raggio, non la pallottola)
          const x = at.x + Math.cos(c.yaw) * side,
            z = at.z - Math.sin(c.yaw) * side;
          return {
            hit,
            parts: [
              {
                a: new THREE.Vector3(x, at.y + 0.8, z),
                b: new THREE.Vector3(x, at.y + 1.35, z),
                r: 0.42,
              },
            ],
            slack: 2.4,
          };
        }
        if (v.rag) return { hit, parts: v.rag.capsules(), slack: 0.25 };
        return { hit, parts: placed(STANDING, v.obj.position, v.obj.rotation.y), slack: 0.25 };
      });

  return {
    lights,
    /** qualcuno ha chiamato: la macchina arriva dopo MILITIA_DELAY secondi */
    onCall(id: string, pos: Vec3, backup = false) {
      const spot = carSpot(pos);
      spot.y = d.nav.heightAt(spot.x, spot.z);
      const call = new THREE.Vector3(...pos);
      spots.set(id, { spot, call });
      const road = Math.min(...roadEnds(spot).map((e) => roadLength(e.at, spot)));
      const lead = THREE.MathUtils.clamp(road / ARRIVE_SPEED + 3, DRIVE_IN.min, DRIVE_IN.max);
      timers.push(
        window.setTimeout(
          () => {
            if (!d.isHost() || sims.has(id) || done.has(id)) return;
            // spunta in fondo alla strada, dal capo più comodo dove non c'è nessuno a guardare
            const { at, yaw } = roadEnds(spot)
              .map((end) => {
                const watched = d
                  .players()
                  .some((q) => Math.hypot(q.pos[0] - end.at.x, q.pos[2] - end.at.z) < 50);
                const len = roadLength(end.at, spot);
                // ne è appena entrata un'altra da lì: meglio dall'altra parte
                const busy = [...crews.values()].some(
                  (o) => !o.gone && o.pos.distanceTo(end.at) < 25,
                );
                return {
                  ...end,
                  k: len + (watched ? 500 : 0) + (len < 70 ? 250 : 0) + (busy ? 200 : 0),
                };
              })
              .sort((a, b) => a.k - b.k)[0]!;
            const c: Crew = {
              id,
              pos: at,
              yaw,
              spot,
              call,
              drive: null,
              gone: false,
              flats: 0,
              deadT: 0,
            };
            crews.set(id, c);
            newDrive(c, 'arrive', spot).wheel.speed = ARRIVE_SPEED;
            board(spawnSim(id, at, call, c, 'arrive', yaw));
            board(spawnSim(id + PARTNER, at, call, c, 'arrive', yaw));
            // un inseguimento già in corso: sanno dalla radio chi e dove
            const q = [...quarries.values()]
              .filter((o) => o.byCar && o.lost < LOSE_AFTER)
              .filter((o) => o.x > NAVI_SHORE_X === at.x > NAVI_SHORE_X)
              .sort(
                (a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z),
              )[0];
            const who = q && rides.find((o) => o.key === q.key)?.occupants[0];
            if (q && who && (backup || raid())) {
              tipOff(c.drive!, q);
              for (const s of crewSims(c)) s.chasing = who;
            }
          },
          raid()
            ? RAID.delay
            : backup
              ? BACKUP_DELAY
              : (MILITIA_DELAY + d.extraDelay - lead) * 1000,
        ),
      );
    },
    /** dallo snapshot: per chi non è il capo, e per il capo nuovo che eredita gli agenti */
    applySnapshot(npcs: NpcState[]) {
      if (d.isHost()) {
        adopt(npcs);
        return;
      }
      inherited = npcs;
      const seen = new Set<string>();
      const parked = new Set<string>();
      for (const n of npcs) {
        seen.add(n.id);
        const v = visual(n.id);
        if (v.obj.position.lengthSq() === 0) v.obj.position.set(...n.pos);
        v.target.set(...n.pos);
        v.yaw = n.yaw;
        if (n.push && v.mode !== 'down') v.push = new THREE.Vector3(...n.push);
        v.mode = n.mode;
        v.out = !!n.out;
        // sceso (o tirato giù) dalla macchina: si vede subito accanto, non dentro
        if (v.seat !== null && n.seat === undefined) v.obj.position.copy(v.target);
        v.seat = n.seat ?? null;
        v.lost = !!n.lost;
        v.bar = n.bar ?? 0;
        v.prey = n.prey ?? null;
        if (n.car) {
          placeCar(crewOf(n.id), new THREE.Vector3(...n.car.pos), n.car.yaw);
          parked.add(crewOf(n.id));
        }
      }
      for (const id of [...visuals.keys()]) if (!seen.has(id)) dropVisual(id);
      for (const id of [...cars.keys()]) if (!parked.has(id)) removeCar(id);
    },
    update(dt: number) {
      clock += dt;
      if (d.isHost()) {
        if (inherited.length) {
          adopt(inherited);
          inherited = [];
        }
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
        rides = d.rides().filter((r) => r.occupants.length);
        for (const r of rides) {
          const t = trail(r.key);
          if (t.last) {
            const v = r.pos.clone().sub(t.last).divideScalar(Math.max(dt, 1e-3));
            if (v.length() < 60) t.vel.lerp(v.setY(0), Math.min(1, dt * 6));
            t.last.copy(r.pos);
          } else t.last = r.pos.clone();
        }
        for (const t of trails.values()) t.pressing = [];
        stepPlans(dt);
        for (const c of [...crews.values()]) stepCrew(c, dt);
        stepQuarries(dt);
        spreadCars();
        stepBar(dt);
        noteHiding();
        for (const s of [...sims.values()]) stepSim(s, dt);
        if (raid()) sweep(dt);
        for (const c of crews.values())
          if (c.gone) removeCar(c.id);
          else placeCar(c.id, c.pos, c.yaw);
        for (const s of sims.values()) {
          const v = visual(s.id);
          v.target.copy(s.pos);
          v.yaw = s.yaw;
          v.mode = s.mode;
          v.out = s.out;
          if (v.seat !== null && s.seat === null) v.obj.position.copy(s.pos);
          v.seat = s.seat;
          v.lost = s.seat === 0 && (s.crew.drive?.quarry?.lost ?? 0) > 1.5;
          v.prey = s.mode === 'chase' ? s.chasing : null;
          v.bar = barOf(s);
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
              push: s.mode === 'down' && s.push ? (s.push.toArray() as Vec3) : undefined,
              out: s.out || undefined,
              car: s.crew.gone ? undefined : { pos: s.crew.pos.toArray() as Vec3, yaw: s.crew.yaw },
              seat: s.seat ?? undefined,
              lost: (s.seat === 0 && (s.crew.drive?.quarry?.lost ?? 0) > 1.5) || undefined,
              bar: barOf(s) || undefined,
              prey: (s.mode === 'chase' && s.chasing) || undefined,
            })),
          );
        }
      }
      // pupazzi: passo uno a 12 fps come tutti, torcia davanti
      const stepNow = Math.floor(clock * 12) !== Math.floor((clock - dt) * 12);
      for (const c of cars.values()) {
        const k = d.isHost() ? 1 : Math.min(1, dt * 8);
        const [x, z] = [c.obj.position.x, c.obj.position.z];
        c.obj.position.lerp(c.to, k);
        c.yaw += wrapAngle(c.toYaw - c.yaw) * k;
        // quanto va, smussato: gli spostamenti arrivano a scatti dalla rete
        const v = Math.hypot(c.obj.position.x - x, c.obj.position.z - z) / Math.max(dt, 1e-3);
        c.patrol.speed += (Math.min(v, 25) - c.patrol.speed) * Math.min(1, dt * 6);
        c.patrol.yaw = c.yaw;
        // il muso segue la pendenza (la macchina guarda verso -z)
        const hAt = (f: number) =>
          nav.heightAt(
            c.obj.position.x - Math.sin(c.yaw) * f,
            c.obj.position.z - Math.cos(c.yaw) * f,
          );
        c.obj.rotation.set(Math.atan2(hAt(1.4) - hAt(-1.4), 2.8), c.yaw, 0, 'YXZ');
      }
      for (const [id, v] of visuals) {
        // le battute: a ogni cambio di stato (su tutti i client, dallo stato che vedono)
        v.sayT -= dt;
        if (v.mode !== v.said && !(v.seat !== null && v.mode !== 'chase')) {
          const key = v.mode === 'search' && v.said === 'chase' ? 'lost' : v.mode;
          const crew = id.endsWith(PARTNER) ? 'partner' : 'lead';
          if (LINES[key] && v.sayT <= 0 && !(key === 'arrive' && crew === 'partner')) {
            d.say(pickLine(key), v.obj.position);
            v.sayT = 4;
          }
          v.said = v.mode;
        }
        const c = cars.get(crewOf(id));
        if (v.seat !== null && c) {
          // in macchina: il pupazzo non si vede
          v.obj.visible = false;
          v.obj.position.copy(c.obj.position);
          // i fari al posto della torcia di chi guida
          v.light.pos.set(
            c.obj.position.x - Math.sin(c.yaw) * 2.2,
            v.seat === 0 ? c.obj.position.y + 0.8 : -50,
            c.obj.position.z - Math.cos(c.yaw) * 2.2,
          );
          v.light.dir!.set(-Math.sin(c.yaw), -0.06, -Math.cos(c.yaw)).normalize();
          v.light.range = 30;
          // la sirena suona mentre arrivano e mentre vi stanno dietro
          if (v.seat === 0 && (v.mode === 'arrive' || (v.mode === 'chase' && !v.lost))) {
            c.sirenIn -= dt;
            if (c.sirenIn <= 0) {
              c.sirenIn = 3;
              sfx.siren([c.obj.position.x, 1, c.obj.position.z]);
            }
          }
          continue;
        }
        syncDown(v);
        if (!v.rag) v.obj.visible = true;
        // la radio addosso gracchia ogni tanto: si sente dov'è prima di vederlo
        v.radioIn -= dt;
        if (v.radioIn <= 0) {
          v.radioIn = 10 + Math.random() * 14;
          if (!v.rag && !v.out)
            sfx.chatter([v.obj.position.x, v.obj.position.y + 1.3, v.obj.position.z]);
        }
        if (v.rag) {
          // la torcia è finita per terra
          v.light.pos.copy(v.rag.head.position).y += 0.3;
          v.light.range = 9;
          continue;
        }
        if (stepNow) {
          v.obj.position.lerp(v.target, d.isHost() ? 1 : 0.6);
          v.obj.rotation.y = v.yaw;
          v.wobble.update(1 / 12, v.obj.position, v.yaw);
        }
        v.light.pos.set(
          v.obj.position.x - Math.sin(v.yaw) * 0.45,
          v.obj.position.y + 1.15,
          v.obj.position.z - Math.cos(v.yaw) * 0.45,
        );
        v.light.dir!.set(-Math.sin(v.yaw), -0.16, -Math.cos(v.yaw)).normalize();
        v.light.range = 17;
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
        c.body.setNextKinematicRotation({
          x: 0,
          y: Math.sin(c.yaw / 2),
          z: 0,
          w: Math.cos(c.yaw / 2),
        });
        c.light.pos.set(c.obj.position.x, 2.3, c.obj.position.z);
        c.lampA.visible = on;
        c.lampB.visible = !on;
        c.light.col.set(on ? 0.3 : 0.1, on ? 0.5 : 0.2, on ? 1.8 : 0.6);
      }
    },
    /** solo il capo: l'agente va a terra (investito, colpito) */
    knock(id: string, push: THREE.Vector3) {
      const s = sims.get(id);
      if (!d.isHost() || !s || s.mode === 'down' || s.seat !== null) return false;
      s.mode = 'down';
      s.climb = null;
      s.downT = DOWN_TIME;
      s.chasing = null;
      s.collider.setEnabled(false);
      s.push = push.clone();
      visual(id).push = push.clone();
      return true;
    },
    /**
     * Solo il capo: un colpo d'arma. Vale anche per chi è al volante (cade fuori dalla macchina) e per
     * chi è già a terra. Due di pistola o uno di doppietta e per stanotte è fuori.
     */
    shoot(id: string, weapon: Weapon, push: (at: THREE.Vector3) => THREE.Vector3) {
      if (id.includes(TYRE)) {
        const c = crews.get(id.split(TYRE)[0]!);
        if (d.isHost() && c && !c.gone) c.flats++;
        return;
      }
      const s = sims.get(id);
      if (!d.isHost() || !s || s.out) return;
      s.hp -= SHOT_HURT[weapon];
      s.out = s.hp <= 0;
      if (s.seat !== null) {
        alight(s);
        const v = visual(id);
        v.seat = null;
        v.obj.position.copy(s.pos);
      }
      this.knock(id, push(s.pos));
      s.downT = SHOT_TIME;
    },
    /** chi è a terra: il suo ragdoll (il Forte può tirarlo su) */
    rag: (id: string) => visuals.get(id)?.rag ?? null,
    downed: () =>
      [...visuals.entries()].filter(([, v]) => v.rag).map(([id, v]) => ({ id, pos: v.rag!.torso })),
    /** il capo: lanciato dal Forte, resta steso per tanto; dead: da troppo in alto, per stanotte è fuori */
    stun(id: string, seconds: number, dead = false) {
      const s = sims.get(id);
      if (!d.isHost() || !s || s.mode !== 'down') return;
      s.downT = Math.max(s.downT, seconds);
      if (dead) s.out = true;
    },
    /** dove mirare agli agenti: in piedi, al volante, o a terra se possono ancora rialzarsi */
    shotTargets(): ShotTarget[] {
      const tyres = raid()
        ? [...cars.entries()].map(([id, c]): ShotTarget => {
            const at = (side: number, along: number) =>
              new THREE.Vector3(side, 0.38, along).applyAxisAngle(UP, c.yaw).add(c.obj.position);
            return {
              hit: { who: 'cop', id: id + TYRE },
              parts: [-1.35, 1.35].flatMap((z) =>
                [-0.95, 0.95].map((x) => ({ a: at(x, z), b: at(x * 0.85, z), r: 0.4 })),
              ),
              // la carrozzeria ferma il raggio appena prima della ruota
              slack: 0.6,
            };
          })
        : [];
      return [...tyres, ...(d.street?.() ?? []), ...officers()];
    },
    /** dov'è (occhi) l'agente con questo id: da lì partono i suoi colpi */
    gunOf(id: string) {
      const v = visuals.get(id);
      // seduto spara sopra il tetto: dentro, il colpo si fermerebbe sulla sua lamiera
      return v && !v.rag
        ? v.obj.position.clone().setY(v.obj.position.y + (v.seat === null ? 1.45 : 1.8))
        : null;
    },
    /** un agente o una volante: chi è accerchiato in macchina non ci si ripara dietro */
    isTheirs: (c: RAPIER.Collider) => {
      const h = c.parent()?.handle;
      return (
        [...sims.values()].some((o) => o.collider.handle === c.handle) ||
        [...cars.values()].some((o) => o.body.handle === h)
      );
    },
    /** il corpo della sua volante: non lo ripara dai propri colpi */
    bodyOf: (id: string) => cars.get(crewOf(id))?.body.handle,
    /** per i test da console */
    crews: () => [...crews.values()].map((c) => ({ id: c.id, flats: c.flats, gone: c.gone })),
    /** gli agenti in piedi, per vedere chi viene investito o centrato dalla roba */
    targets() {
      return [...visuals.entries()]
        .filter(([, v]) => !v.rag && v.seat === null)
        .map(([id, v]) => ({ id, pos: v.obj.position }));
    },
    /** per i test da console: cosa si vede di ogni agente */
    visuals: () =>
      [...visuals.entries()].map(([id, v]) => ({
        id,
        visible: v.obj.visible,
        mode: v.mode,
        rag: !!v.rag,
        seat: v.seat,
        lost: v.lost,
        car: cars.get(crewOf(id))?.obj.position.toArray(),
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
        seat: s.seat,
        car: s.crew.pos.toArray(),
        drive: s.crew.drive && {
          why: s.crew.drive.why,
          t: s.crew.drive.t,
          lost: s.crew.drive.quarry?.lost ?? 0,
          speed: s.crew.drive.wheel.speed,
          role: s.crew.drive.wheel.role,
          goal: s.crew.drive.wheel.goal,
          hold: s.crew.drive.hold,
        },
      })),
    /** la barra dell'arresto (0..1) del mezzo su cui sono questi giocatori */
    arrestBar(on: string[]): number {
      let m = 0;
      for (const v of visuals.values()) if (v.prey && on.includes(v.prey)) m = Math.max(m, v.bar);
      return m;
    },
    /** quanto è vicino il più vicino degli agenti a piedi che inseguono qualcuno (m; Infinity se nessuno) */
    closest(p: THREE.Vector3) {
      let d = Infinity;
      for (const v of visuals.values())
        if (v.mode === 'chase' && v.seat === null && !v.rag)
          d = Math.min(d, v.obj.position.distanceTo(p));
      return d;
    },
    /** una macchina della milizia insegue uno di questi (chi è sul mio mezzo)? «lost»: l'ha perso di vista, per ora */
    pursuit(on: string[]): 'chase' | 'lost' | null {
      const at = [...visuals.values()].filter(
        (v) => v.seat === 0 && v.mode === 'chase' && !!v.prey && on.includes(v.prey),
      );
      return at.length ? (at.every((v) => v.lost) ? 'lost' : 'chase') : null;
    },
    /** posizioni degli agenti (per la vicinanza sul HUD) */
    positions(): THREE.Vector3[] {
      return [...visuals.values()].filter((v) => !v.out).map((v) => v.obj.position);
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
