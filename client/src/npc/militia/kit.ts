import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { NAVI_SHORE_X, type NpcState, type PlayerState, type Vec3 } from '@game/shared';
import type { Ragdoll } from '../../characters/ragdoll';
import type { Wobble } from '../../characters/wobble';
import type { ShotTarget } from '../../combat/shooting';
import type { PointLight } from '../../render/lights';
import { roadNet } from '../../world/city/plan';
import type { Nav } from '../../world/nav';
import { naviRoads } from '../../world/navi/layout';
import type { Physics } from '../../world/physics';
import type { Driver, Prey } from '../pursuit';
import type { Skid } from './carBody';
import type { Doubt } from './doubt';

// Quello che tutti i pezzi della milizia hanno in comune: misure, tipi, e da che parte si entra e si esce dal quartiere.

export const SEARCH_TIME = 35;
/** chi è a meno di così sente il fischio e la radio del collega */
export const RADIO = 45;
/** di notte una macchina con i fari si vede da lontano */
export const CAR_SIGHT = 34;
/** quanto resta a terra un agente investito o colpito */
export const DOWN_TIME = 4;
export const BAR_SLOW = 4;
/** con la sirena, ma senza correre come un inseguimento */
export const ARRIVE_SPEED = 13;
export const HUNT_SPEED = 12;
/**
 * La fuga dalla banca con l'allarme (client/src/heist/escape.ts): qui non arrestano, sparano (i colpi li decide il server,
 * server/src/fuga.ts) e speronano (pursuit.ts). Quanto vanno, quanto tardano ad arrivare e quanto cercano chi hanno perso; a
 * piedi si fermano a tiro invece di acchiappare, e attorno a una macchina ferma restano a piedi (`around`).
 */
export const RAID = { max: 24, delay: 1500, hunt: 40, stand: 10, around: 18 };

/** gomme bucate: con una va piano, con due si ferma */
export const FLAT = { slow: 7, stop: 2 };

/** quante botte regge una volante prima di fermarsi: conta quello che passa `soft`, sommato (m/s) */
export const DENTS = { soft: 3, stop: 20 };

/** la gomma di una volante, fra i colpi: l'id dell'equipaggio e questo */
export const TYRE = '#gomma';

export const lengthOf = (path: THREE.Vector3[]) =>
  path.reduce((n, p, i) => (i ? n + p.distanceTo(path[i - 1]!) : 0), 0);

/** per arrivare e per andarsene: quanto ci mette a tirare dritto, con del margine per svolte e retromarce */
export const driveTime = (metres: number, speed: number) => 12 + (metres / speed) * 1.7;

/** quello che la milizia sa di chi scappa: uno solo per tutti, passa per radio. `lost`: da quanto nessuno lo vede */
export interface Quarry extends Prey {
  key: string;
  /** è su un mezzo */
  byCar: boolean;
  /** visto da qualcuno a questo passo */
  seen: boolean;
}

/** al volante: sta arrivando, insegue, cerca chi ha perso, o se ne va */
export interface Drive {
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
export interface Crew {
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
  /** la sbandata di una botta, e quanto è ammaccata (somma delle botte forti, m/s) */
  skid: Skid;
  dents: number;
  /** da quanto sono tutti fuori combattimento */
  deadT: number;
}

export interface Sim {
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
  /** ha intravisto qualcuno (doubt.ts) */
  doubt: Doubt | null;
  /** dove ha perso chi inseguiva */
  lastSeen: THREE.Vector3 | null;
  /** sta scendendo o salendo i pioli della botola: dove arriva */
  climb: THREE.Vector3 | null;
}

export interface Visual {
  obj: THREE.Group;
  body: THREE.Group;
  /** la botta dell'ultimo colpo preso: lo sposta un attimo (m) */
  jolt: THREE.Vector3;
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
  doubt: { id: string; n: number } | null;
  spot: [number, number] | null;
  /** l'ultimo stato per cui ha detto qualcosa, e fra quanto può riparlare */
  said: NpcState['mode'] | null;
  sayT: number;
  /** fra quanto gli gracchia la radio (s) */
  radioIn: number;
}

/** le strade di questa sponda del lago: a Navi la milizia arriva dai suoi posti di blocco, non dal ponte */
export const netAt = (x: number) => (x > NAVI_SHORE_X ? naviRoads : roadNet);

/** quanto resta libero prima e dopo la macchina parcheggiata: mai in mezzo a un incrocio */
export const CLEAR = 5;

/** Dove parcheggia la macchina: sulla strada più vicina al punto della chiamata, lontano dagli incroci. */
export function carSpot(p: Vec3): THREE.Vector3 {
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
export const roadEnds = (p: THREE.Vector3) =>
  netAt(p.x)
    .ways(p.x, p.z)
    .map((q) => ({ at: new THREE.Vector3(q.x, 0, q.z), yaw: Math.atan2(-q.dx, -q.dz) }));

/** L'uscita più vicina per chi è in `p`. */
export const wayOut = (p: THREE.Vector3) =>
  roadEnds(carSpot([p.x, 0, p.z]))
    .map((e) => e.at)
    .reduce((a, b) => (b.distanceTo(p) < a.distanceTo(p) ? b : a));

/** un mezzo della banda con qualcuno sopra: la macchina, o il motorino di Fred */
export interface Ride {
  key: 'auto' | 'motorino' | 'moto' | 'motobanda' | 'furgone';
  pos: THREE.Vector3;
  speed: number;
  body?: number;
  /** quanto è alta la cosa che si vede da lontano: il tetto, la testa di Fred in sella */
  top: number;
  occupants: string[];
  /** a fari spenti */
  dark?: boolean;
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
  /** i lampioni accesi: dov'è la testa, e fin dove arriva la luce */
  lamps?: () => readonly { pos: THREE.Vector3; range: number }[];
  /** la fuga dalla banca con l'allarme: sparano e speronano invece di arrestare */
  raid?: () => boolean;
  /** altri bersagli per strada: i militi in piazza (heist/escape.ts) */
  street?: () => ShotTarget[];
  /** collider che gli agenti attraversano (i cancelli delle villette, che scavalcano) */
  passable?: (handle: number) => boolean;
}

/** il collega: stesso equipaggio, id con il suffisso (scende dall'altra parte) */
export const PARTNER = '~b';

export const UP = new THREE.Vector3(0, 1, 0);
export const crewOf = (id: string) => id.split('~')[0]!;
/** quanti secondi senza che nessuno vi veda prima di ammettere di avervi persi (da lì cercano senza sirena) */
export const LOSE_AFTER = 9;
