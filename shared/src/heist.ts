import type { Txt } from './lang';
import { L, T } from './lang';
import type { SetupWay } from './heistJobs';
import { hashSeed, mulberry32 } from './rng';

// Il colpo alla banca di Navi (docs/colpo-banca.md). Qui c'è tutto quello che server e client devono vedere uguale:
// le piante dell'interno (sotto la mappa), le porte, i posti delle cose, la vista attraverso i muri, le strade fra le
// stanze, i ruoli, lo stato e gli obiettivi. Le guardie le muove il server (server/src/heist.ts).
// Coordinate della banca: x e z dal centro, y dal pavimento; la porta di strada è a +z. Yaw dei modelli: davanti +x.

type P3 = [number, number, number];

/** la banca di fuori (world/navi/citta.ts) e il pavimento di quella di dentro */
export const BANK = { x: 428, z: -76.5, w: 20, d: 12 };
export const BANK_Y = -30;
export const BANK_H = 4;
export const BANK_HX = 13;
export const BANK_HZ = 15;
export const inBank = (p: readonly number[]) =>
  p[1]! < BANK_Y + BANK_H + 1 &&
  p[1]! > BANK_Y - 1.5 &&
  Math.abs(p[0]! - BANK.x) < BANK_HX + 0.5 &&
  Math.abs(p[2]! - BANK.z) < BANK_HZ + 0.5;
/** le due porte viste da fuori: dove sta la soglia, e da che parte si esce */
export const BANK_OUT = {
  strada: { x: BANK.x, z: BANK.z + BANK.d / 2, nz: 1 },
  retro: { x: BANK.x + 5, z: BANK.z - BANK.d / 2, nz: -1 },
} as const;
export type BankGate = keyof typeof BANK_OUT;

// ------------------------------------------------------------ ruoli

export const HEIST_ROLES = ['autista', 'hacker', 'scassinatore', 'armato', 'forte'] as const;
export type HeistRole = (typeof HEIST_ROLES)[number];
export const HEIST_ROLE_INFO: Record<HeistRole, { name: Txt; does: Txt }> = {
  autista: {
    name: T(() => L('Autista', 'Driver')),
    does: T(() =>
      L(
        'Entra con gli altri. Se guida lui, l’auto va più forte e tiene meglio.',
        'Goes in with the others. When they drive, the car is faster and holds better.',
      ),
    ),
  },
  hacker: {
    name: T(() => L('Hacker', 'Hacker')),
    does: T(() =>
      L(
        'Spegne telecamere e allarme in un attimo, e ricava il codice del caveau.',
        'Kills cameras and alarm in a moment, and works out the vault code.',
      ),
    ),
  },
  scassinatore: {
    name: T(() => L('Scassinatore', 'Lockpick')),
    does: T(() =>
      L(
        'Apre le serrature in silenzio, e col trapano ci mette la metà.',
        'Opens locks quietly, and drills in half the time.',
      ),
    ),
  },
  armato: {
    name: T(() => L('Armato', 'Gunner')),
    does: T(() =>
      L(
        'La mitraglietta e più vita: serve quando va male.',
        'The submachine gun and more health: for when it goes wrong.',
      ),
    ),
  },
  forte: {
    name: T(() => L('Forte', 'Muscle')),
    does: T(() =>
      L(
        'Sfonda porte e cancelli, porta più oro e il samovar senza rallentare.',
        'Breaks doors and gates, carries more gold and the samovar without slowing down.',
      ),
    ),
  },
};

// ------------------------------------------------------------ i setup

export const HEIST_SETUPS = ['van', 'auto', 'trapano', 'recon', 'silenziatori', 'sacchi'] as const;
export type HeistSetup = (typeof HEIST_SETUPS)[number];
/** senza questi il colpo non parte */
export const HEIST_NEEDS: HeistSetup[] = ['van', 'auto', 'trapano'];

/** quello che la banda ha preparato (GangState.heist) */
export interface HeistPrep {
  /** la banca di adesso: cambia dopo un colpo riuscito */
  seed: number;
  done: HeistSetup[];
  /** cose fotografate di giorno (PHOTOS) */
  photos: HeistPhoto[];
  /** i pezzi dati al tornitore: la notte (GangState.nights) in cui li ha avuti */
  parts?: number;
  /** i setup presi per la strada comoda, che nel colpo si paga (heistJobs.ts) */
  how?: SetupWay[];
  wins: number;
  /** il samovar d'oro è in garage */
  samovar?: boolean;
}
export const freshPrep = (seed: number): HeistPrep => ({ seed, done: [], photos: [], wins: 0 });

export const HEIST_PHOTOS = ['telecamere', 'guardie', 'quadro', 'caveau', 'retro'] as const;
export type HeistPhoto = (typeof HEIST_PHOTOS)[number];
export const PHOTO_NAME: Record<HeistPhoto, Txt> = {
  telecamere: T(() => L('una telecamera', 'a camera')),
  guardie: T(() => L('una guardia', 'a guard')),
  quadro: T(() => L('il quadro dell’allarme', 'the alarm panel')),
  caveau: T(() => L('la porta del caveau', 'the vault door')),
  retro: T(() => L('l’uscita sul retro', 'the back exit')),
};

// ------------------------------------------------------------ le piante

export type RoomId =
  | 'atrio'
  | 'sportelli'
  | 'uffici'
  | 'direzione'
  | 'guardie'
  | 'archivio'
  | 'corridoio'
  | 'cassette'
  | 'anticamera'
  | 'caveau'
  | 'retro';
export const ROOM_NAME: Record<RoomId, Txt> = {
  atrio: T(() => L('atrio', 'lobby')),
  sportelli: T(() => L('sportelli', 'teller desks')),
  uffici: T(() => L('uffici', 'offices')),
  direzione: T(() => L('direzione', 'manager’s office')),
  guardie: T(() => L('stanza delle guardie', 'guard room')),
  archivio: T(() => L('archivio', 'archive')),
  corridoio: T(() => L('corridoio di servizio', 'service corridor')),
  cassette: T(() => L('cassette di sicurezza', 'safe deposit room')),
  anticamera: T(() => L('anticamera del caveau', 'vault antechamber')),
  caveau: T(() => L('caveau', 'vault')),
  retro: T(() => L('retro', 'back room')),
};
export interface BankRoom {
  id: RoomId;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
/**
 * passaggio: aperto; banco: la porta di servizio accanto agli sportelli; bancone: gli sportelli, ci si vede e basta;
 * blindata: la porta corazzata del corridoio, da trapanare come quella del caveau; strada e retro: si esce fuori
 */
/** le due porte che apre solo il trapano, nell'ordine */
export const DRILL_DOORS = ['blindata', 'caveau'] as const;
export type DrillDoor = (typeof DRILL_DOORS)[number];
export type DoorId = 'banco' | DrillDoor | BankGate;
export interface BankDoorway {
  id: DoorId | 'passaggio' | 'bancone';
  /** le stanze che unisce (null: fuori) */
  a: RoomId;
  b: RoomId | null;
  x: number;
  z: number;
  /** lungo quale asse corre il muro */
  axis: 'x' | 'z';
  /** larghezza e altezza del buco nel muro */
  w: number;
  h: number;
  /** yaw del modello della porta: il davanti */
  yaw: number;
}
export interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export type CoverKind =
  | 'scrivania'
  | 'schedario'
  | 'monitor'
  | 'colonna'
  | 'moduli'
  | 'cassette'
  /** in mezzo alle stanze: due panche schiena a schiena, due scaffali, due banchi, il tavolo delle guardie, il tavolino */
  | 'panche'
  | 'scaffali'
  | 'banchi'
  | 'tavolo'
  | 'tavolino';
export interface Cover extends Spot {
  kind: CoverKind;
  /** mezze misure in pianta (già girate) e altezza: chi sta dietro accovacciato non si vede */
  hx: number;
  hz: number;
  h: number;
}
export interface BankPlan {
  /** quale delle piante */
  n: number;
  rooms: BankRoom[];
  doors: BankDoorway[];
  covers: Cover[];
  quadro: Spot;
  nota: Spot;
  chiavi: Spot;
  monitor: Spot;
  tastierino: Spot;
  /** dove si monta il trapano, porta per porta */
  trapani: Record<DrillDoor, Spot>;
  telecamere: Spot[];
  piles: Spot[];
  teca: Spot;
  medicazioni: Spot[];
  munizioni: Spot;
  sirene: Spot[];
  /** il giro di ogni guardia, stanza per stanza */
  guards: { kind: GuardKind; loop: RoomId[] }[];
  /** i muri, già bucati dalle porte: rettangoli in pianta */
  walls: { x0: number; x1: number; z0: number; z1: number }[];
  /** gli architravi sopra le porte */
  lintels: { x0: number; x1: number; z0: number; z1: number; y: number }[];
}
/** milite: la milizia che arriva; assalto: quelli col giubbotto pesante e l'elmetto */
export type GuardKind = 'vecchio' | 'giovane' | 'capo' | 'milite' | 'assalto';

const WALL = 0.3;
const PI = Math.PI;
const N = PI / 2,
  S = -PI / 2,
  E = 0,
  W = PI;

interface RawPlan {
  rooms: [RoomId, number, number, number, number][];
  doors: [BankDoorway['id'], RoomId, RoomId | null, number, number, 'x' | 'z', number][];
  covers: [CoverKind, number, number, number][];
  quadro: [number, number, number][];
  nota: P4[];
  chiavi: P4;
  monitor: [number, number, number];
  tastierino: [number, number, number];
  trapano: [number, number, number];
  telecamere: [number, number, number][];
  piles: [number, number][];
  teca: [number, number, number];
  medicazioni: P4[];
  munizioni: P4;
  sirene: [number, number, number][];
  loops: RoomId[][];
}
/** x, y, z, yaw */
type P4 = [number, number, number, number];

const DOOR_SIZE: Record<BankDoorway['id'], [number, number]> = {
  passaggio: [1.3, 2.25],
  bancone: [14, 4],
  banco: [1.32, 2.32],
  blindata: [1.82, 2.52],
  caveau: [3, 3],
  strada: [1.32, 2.32],
  retro: [1.32, 2.32],
};
const COVER_SIZE: Record<CoverKind, [number, number, number]> = {
  scrivania: [0.4, 0.75, 0.8],
  schedario: [0.3, 0.25, 1.35],
  monitor: [0.45, 1.3, 2.1],
  colonna: [0.32, 0.32, 4],
  moduli: [0.36, 0.75, 1.1],
  cassette: [0.26, 1, 2.4],
  panche: [0.68, 0.96, 0.9],
  scaffali: [0.46, 1, 2.45],
  banchi: [0.68, 0.82, 1.1],
  tavolo: [0.75, 0.65, 0.78],
  tavolino: [0.35, 0.65, 0.47],
};

/** il caveau in fondo a destra, l'anticamera in mezzo */
const FONDO: RawPlan = {
  rooms: [
    ['atrio', -8, 8, 6.5, 15],
    ['sportelli', -8, 8, 4, 6.5],
    ['uffici', -8, 8, -3, 4],
    ['direzione', -13, -8, -3, 4],
    ['archivio', -13, -8, 4, 15],
    ['guardie', 8, 13, 4, 15],
    ['retro', 8, 13, -3, 4],
    ['corridoio', -13, 13, -6, -3],
    ['cassette', -13, -4, -15, -6],
    ['anticamera', -4, 3, -15, -6],
    ['caveau', 3, 13, -15, -6],
  ],
  doors: [
    ['strada', 'atrio', null, 0, 15, 'x', S],
    ['bancone', 'atrio', 'sportelli', -1, 6.5, 'x', S],
    ['banco', 'atrio', 'sportelli', 7.1, 6.5, 'x', S],
    ['passaggio', 'atrio', 'archivio', -8, 11, 'z', E],
    ['passaggio', 'sportelli', 'uffici', -4, 4, 'x', S],
    ['passaggio', 'sportelli', 'guardie', 8, 5.25, 'z', W],
    ['passaggio', 'uffici', 'direzione', -8, 0.5, 'z', E],
    ['passaggio', 'uffici', 'corridoio', 2.5, -3, 'x', S],
    ['passaggio', 'retro', 'corridoio', 10.5, -3, 'x', S],
    ['retro', 'retro', null, 13, 0.5, 'z', W],
    ['passaggio', 'corridoio', 'cassette', -9, -6, 'x', S],
    ['blindata', 'corridoio', 'anticamera', -0.5, -6, 'x', S],
    ['caveau', 'anticamera', 'caveau', 3, -10.5, 'z', W],
  ],
  covers: [
    ['colonna', -4.5, 10.5, E],
    ['colonna', 4.5, 10.5, E],
    ['moduli', -4.5, 13, N],
    ['scrivania', -5.6, -1.4, E],
    ['scrivania', -1, -1.4, E],
    ['scrivania', 5.6, -1.2, W],
    ['scrivania', 5.6, 2.4, W],
    ['schedario', 0.4, 3.6, N],
    ['schedario', 1.1, 3.6, N],
    ['scrivania', -11.3, -1.2, E],
    ['schedario', -12.6, 3.4, E],
    ['schedario', -12.6, 13.5, E],
    ['schedario', -12.6, 12.8, E],
    ['schedario', -12.6, 9.4, E],
    ['schedario', -8.45, 7, W],
    ['schedario', -8.45, 6.3, W],
    ['scrivania', 11.9, 13.4, W],
    ['monitor', 8.66, 11.5, E],
    ['cassette', -12.6, -9, E],
    ['cassette', -12.6, -12, E],
    ['cassette', -8, -14.6, S],
    ['cassette', -4.4, -11, W],
    ['panche', 2.5, 11.3, E],
    ['scaffali', -10.5, 7.6, E],
    ['scaffali', -10.5, 13, E],
    ['scrivania', -1, 1.5, E],
    ['scrivania', 2.4, 1.2, W],
    ['tavolino', -10.4, 2.2, N],
    ['tavolo', 10.5, 7.4, E],
    ['banchi', -8.6, -10.6, E],
    ['banchi', 7.6, -10.5, E],
  ],
  quadro: [
    [12.84, 7.6, W],
    [-12.84, 6.8, E],
    [-12.84, -4.5, E],
  ],
  nota: [
    [-11.3, 0.77, -1.6, E],
    [5.6, 0.77, 2.9, W],
    [-5.6, 0.77, -1.8, E],
  ],
  chiavi: [11.9, 0.77, 13.8, W],
  monitor: [9.3, 11.5, W],
  tastierino: [2.84, -8.6, W],
  trapano: [1.9, -10.5, W],
  telecamere: [
    [12.84, -4.5, W],
    [-7.84, 14.3, 0.45],
    [7.84, 3.5, 2.6],
    [-3.84, -14.4, -0.55],
    [-12.84, -14.4, -0.6],
  ],
  piles: [
    [6.5, -13.6],
    [9, -13.6],
    [6.5, -7.4],
    [9, -7.4],
  ],
  teca: [10.4, -10.5, W],
  medicazioni: [
    [-12.6, 1.35, 12.8, E],
    [5.7, 0.77, -1.6, W],
  ],
  munizioni: [11.9, 0.77, 12.9, W],
  sirene: [
    [0, 14.84, N],
    [-7.84, 0, E],
    [2.5, -5.84, S],
  ],
  loops: [
    ['atrio', 'archivio'],
    ['sportelli', 'uffici', 'corridoio', 'retro'],
    ['corridoio', 'cassette'],
    ['guardie', 'sportelli', 'uffici', 'direzione'],
    ['retro', 'corridoio', 'uffici'],
  ],
};

/** un corridoio lungo che arriva in fondo: il caveau a destra, dietro la direzione */
const LUNGO: RawPlan = {
  rooms: [
    ['atrio', -8, 8, 6.5, 15],
    ['sportelli', -8, 8, 4, 6.5],
    ['guardie', -13, -8, 4, 15],
    ['archivio', 8, 13, 4, 15],
    ['uffici', -13, -2, -4, 4],
    ['corridoio', -2, 2, -11, 4],
    ['direzione', 2, 13, -3, 4],
    ['cassette', -13, -2, -15, -4],
    ['anticamera', 2, 7, -11, -3],
    ['retro', -2, 7, -15, -11],
    ['caveau', 7, 13, -15, -3],
  ],
  doors: [
    ['strada', 'atrio', null, 0, 15, 'x', S],
    ['bancone', 'atrio', 'sportelli', -1, 6.5, 'x', S],
    ['banco', 'atrio', 'sportelli', 7.1, 6.5, 'x', S],
    ['passaggio', 'atrio', 'archivio', 8, 11, 'z', E],
    ['passaggio', 'sportelli', 'guardie', -8, 5.25, 'z', E],
    ['passaggio', 'sportelli', 'corridoio', 0, 4, 'x', S],
    ['passaggio', 'corridoio', 'uffici', -2, 1, 'z', E],
    ['passaggio', 'corridoio', 'direzione', 2, 1.5, 'z', W],
    ['passaggio', 'corridoio', 'cassette', -2, -8, 'z', E],
    ['blindata', 'corridoio', 'anticamera', 2, -6, 'z', W],
    ['passaggio', 'corridoio', 'retro', 0, -11, 'x', S],
    ['retro', 'retro', null, 3, -15, 'x', N],
    ['caveau', 'anticamera', 'caveau', 7, -7, 'z', W],
  ],
  covers: [
    ['colonna', -4.5, 10.5, E],
    ['colonna', 4.5, 10.5, E],
    ['moduli', -4.5, 13, N],
    ['scrivania', -5, -2.4, E],
    ['scrivania', -8, -2.4, E],
    ['scrivania', -11, -2.4, E],
    ['scrivania', -11, 2.2, E],
    ['schedario', -6, 3.6, N],
    ['schedario', -6.7, 3.6, N],
    ['scrivania', 10.8, 0.5, W],
    ['schedario', 12.6, 3.4, W],
    ['schedario', 6, -2.6, S],
    ['schedario', 12.6, 13.5, W],
    ['schedario', 12.6, 12.8, W],
    ['schedario', 12.6, 8, W],
    ['monitor', -8.66, 11.5, W],
    ['scrivania', -11.9, 13.4, E],
    ['cassette', -12.6, -7, E],
    ['cassette', -12.6, -10, E],
    ['cassette', -9, -14.6, S],
    ['cassette', -6, -14.6, S],
    ['schedario', 6.6, -12, W],
    ['panche', 2.5, 11.3, E],
    ['scaffali', 10.5, 7.6, E],
    ['scaffali', 10.5, 13, E],
    ['scrivania', -8, 1.8, E],
    ['scrivania', -5, 1.8, E],
    ['tavolino', 5.4, 2.2, N],
    ['tavolo', -10.5, 7.4, E],
    ['banchi', -7.6, -9.3, E],
    ['banchi', 10, -11.2, E],
  ],
  quadro: [
    [-12.84, 8, E],
    [12.84, 6.4, W],
    [-1.84, -13, E],
  ],
  nota: [
    [10.8, 0.77, 0.1, W],
    [-11, 0.77, 1.8, E],
    [-8, 0.77, -2.8, E],
  ],
  chiavi: [-11.9, 0.77, 13.8, E],
  monitor: [-9.3, 11.5, E],
  tastierino: [6.84, -5.1, W],
  trapano: [5.9, -7, W],
  telecamere: [
    [-1.84, 3.6, -5.2],
    [-7.84, 14.3, 0.45],
    [-12.84, 3.5, 0.5],
    [2.16, -10.6, -0.7],
    [6.84, -14.6, -3.6],
  ],
  piles: [
    [9, -13.8],
    [11.6, -13.8],
    [9, -4.2],
    [11.6, -4.2],
  ],
  teca: [11.4, -9, W],
  medicazioni: [
    [12.6, 1.35, 12.8, W],
    [-5, 0.77, -2.8, E],
  ],
  munizioni: [-11.9, 0.77, 12.9, E],
  sirene: [
    [0, 14.84, N],
    [-1.84, -4, E],
    [6.84, -14, W],
  ],
  loops: [
    ['atrio', 'archivio'],
    ['corridoio', 'uffici', 'corridoio', 'direzione'],
    ['retro', 'corridoio', 'cassette'],
    ['guardie', 'sportelli', 'corridoio', 'uffici'],
    ['direzione', 'corridoio', 'retro'],
  ],
};

/** la stessa pianta allo specchio: destra e sinistra scambiate */
function mirror(p: RawPlan): RawPlan {
  const yaw = (a: number) => PI - a;
  const p3 = ([x, z, a]: [number, number, number]): [number, number, number] => [-x, z, yaw(a)];
  const p4 = ([x, y, z, a]: P4): P4 => [-x, y, z, yaw(a)];
  return {
    ...p,
    rooms: p.rooms.map(([id, x0, x1, z0, z1]) => [id, -x1, -x0, z0, z1]),
    doors: p.doors.map(([id, a, b, x, z, axis, y]) => [id, a, b, -x, z, axis, yaw(y)]),
    covers: p.covers.map(([k, x, z, y]) => [k, -x, z, yaw(y)]),
    quadro: p.quadro.map(p3),
    nota: p.nota.map(p4),
    chiavi: p4(p.chiavi),
    monitor: p3(p.monitor),
    tastierino: p3(p.tastierino),
    trapano: p3(p.trapano),
    telecamere: p.telecamere.map(p3),
    piles: p.piles.map(([x, z]) => [-x, z]),
    teca: p3(p.teca),
    medicazioni: p.medicazioni.map(p4),
    munizioni: p4(p.munizioni),
    sirene: p.sirene.map(p3),
  };
}
const PLANS: (() => RawPlan)[] = [() => FONDO, () => LUNGO, () => mirror(FONDO)];

/** i muri dai bordi delle stanze: ogni linea una volta sola, coi buchi delle porte */
function buildWalls(rooms: BankRoom[], doors: BankDoorway[]) {
  const walls: BankPlan['walls'] = [];
  const lintels: BankPlan['lintels'] = [];
  const lines = new Map<string, [number, number][]>();
  const edge = (axis: 'x' | 'z', at: number, a: number, b: number) => {
    const k = `${axis}:${at}`;
    lines.set(k, [...(lines.get(k) ?? []), [a, b]]);
  };
  for (const r of rooms) {
    edge('x', r.z0, r.x0, r.x1);
    edge('x', r.z1, r.x0, r.x1);
    edge('z', r.x0, r.z0, r.z1);
    edge('z', r.x1, r.z0, r.z1);
  }
  const rect = (axis: 'x' | 'z', at: number, a: number, b: number) =>
    axis === 'x'
      ? { x0: a, x1: b, z0: at - WALL / 2, z1: at + WALL / 2 }
      : { x0: at - WALL / 2, x1: at + WALL / 2, z0: a, z1: b };
  for (const [k, list] of lines) {
    const axis = k[0] as 'x' | 'z';
    const at = Number(k.slice(2));
    const merged: [number, number][] = [];
    for (const [a, b] of [...list].sort((p, q) => p[0] - q[0])) {
      const last = merged[merged.length - 1];
      if (last && a <= last[1] + 1e-6) last[1] = Math.max(last[1], b);
      else merged.push([a, b]);
    }
    const holes = doors
      .filter((d) => d.axis === axis && Math.abs((axis === 'x' ? d.z : d.x) - at) < 1e-6)
      .map((d) => ({ c: axis === 'x' ? d.x : d.z, d }))
      .sort((p, q) => p.c - q.c);
    for (const [a, b] of merged) {
      let from = a - WALL / 2;
      for (const { c, d } of holes) {
        if (c < a || c > b) continue;
        if (c - d.w / 2 > from + 0.01) walls.push(rect(axis, at, from, c - d.w / 2));
        if (d.h < BANK_H) lintels.push({ ...rect(axis, at, c - d.w / 2, c + d.w / 2), y: d.h });
        from = c + d.w / 2;
      }
      if (b + WALL / 2 > from + 0.01) walls.push(rect(axis, at, from, b + WALL / 2));
    }
  }
  return { walls, lintels };
}

const cache = new Map<number, BankPlan>();
/** la banca di questo seme: quale pianta, quante guardie, dove stanno quadro, biglietto e telecamere */
export function bankPlan(seed: number): BankPlan {
  const had = cache.get(seed);
  if (had) return had;
  const rnd = mulberry32(hashSeed(seed, 'banca'));
  const n = Math.floor(rnd() * PLANS.length);
  const raw = PLANS[n]!();
  const pick = <V>(a: V[]) => a[Math.floor(rnd() * a.length)]!;
  const wall = (y: number, [x, z, yaw]: [number, number, number]): Spot => ({ x, y, z, yaw });
  const spot = ([x, y, z, yaw]: P4): Spot => ({ x, y, z, yaw });
  const rooms = raw.rooms.map(([id, x0, x1, z0, z1]) => ({ id, x0, x1, z0, z1 }));
  const doors = raw.doors.map(([id, a, b, x, z, axis, yaw]): BankDoorway => {
    const [w, h] = DOOR_SIZE[id];
    return { id, a, b, x, z, axis, w, h, yaw };
  });
  const armored = doors.find((d) => d.id === 'blindata')!;
  const covers = raw.covers.map(([kind, x, z, yaw]): Cover => {
    const [a, b, h] = COVER_SIZE[kind];
    const turned = Math.abs(Math.sin(yaw)) > 0.5;
    return { kind, x, y: 0, z, yaw, hx: turned ? b : a, hz: turned ? a : b, h };
  });
  // la prima telecamera (il corridoio) c'è sempre; delle altre, due o tre
  const cams = [...raw.telecamere.slice(1)];
  while (cams.length > 2 + Math.floor(rnd() * 2)) cams.splice(Math.floor(rnd() * cams.length), 1);
  const count = 3 + Math.floor(rnd() * 3);
  const kinds: GuardKind[] = ['giovane', 'vecchio', 'giovane', 'capo', 'vecchio'];
  const plan: BankPlan = {
    n,
    rooms,
    doors,
    covers,
    quadro: wall(1.45, pick(raw.quadro)),
    nota: spot(pick(raw.nota)),
    chiavi: spot(raw.chiavi),
    monitor: wall(0.9, raw.monitor),
    tastierino: wall(1.35, raw.tastierino),
    trapani: {
      // davanti alla porta corazzata, dalla parte del corridoio
      blindata: wall(0, [
        armored.x + Math.cos(armored.yaw) * 1.1,
        armored.z - Math.sin(armored.yaw) * 1.1,
        armored.yaw,
      ]),
      caveau: wall(0, raw.trapano),
    },
    telecamere: [raw.telecamere[0]!, ...cams].map((c) => wall(3.3, c)),
    piles: raw.piles.map(([x, z]) => ({ x, y: 0, z, yaw: 0 })),
    teca: wall(0, raw.teca),
    medicazioni: raw.medicazioni.map(spot),
    munizioni: spot(raw.munizioni),
    sirene: raw.sirene.map((s) => wall(3, s)),
    guards: raw.loops.slice(0, count).map((loop, i) => ({ kind: kinds[i]!, loop })),
    ...buildWalls(rooms, doors),
  };
  cache.set(seed, plan);
  return plan;
}

export const bankWorld = (s: { x: number; y?: number; z: number }): P3 => [
  BANK.x + s.x,
  BANK_Y + (s.y ?? 0),
  BANK.z + s.z,
];
export const bankLocal = (p: readonly number[]): P3 => [
  p[0]! - BANK.x,
  p[1]! - BANK_Y,
  p[2]! - BANK.z,
];
export const roomAt = (plan: BankPlan, x: number, z: number) =>
  plan.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ?? null;
export const roomOf = (plan: BankPlan, id: RoomId) => plan.rooms.find((r) => r.id === id)!;
export const doorOf = (plan: BankPlan, id: DoorId) => plan.doors.find((d) => d.id === id)!;
/** le stanze dove i clienti possono stare, di giorno */
export const PUBLIC_ROOMS: RoomId[] = ['atrio'];

/** il segmento (in pianta) tocca il rettangolo */
function crosses(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r: { x0: number; x1: number; z0: number; z1: number },
) {
  let t0 = 0,
    t1 = 1;
  for (const [o, d, lo, hi] of [
    [ax, bx - ax, r.x0, r.x1],
    [az, bz - az, r.z0, r.z1],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return false;
      continue;
    }
    const a = (lo - o) / d,
      b = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return false;
  }
  return true;
}
/**
 * si vede da un punto all'altro: muri, porte chiuse (il vetro degli sportelli no) e, se chi è
 * guardato sta più basso, i mobili
 */
export function bankSees(
  plan: BankPlan,
  open: readonly string[],
  a: { x: number; z: number },
  b: { x: number; z: number },
  headY: number,
) {
  for (const w of plan.walls) if (crosses(a.x, a.z, b.x, b.z, w)) return false;
  for (const d of plan.doors) {
    if (d.id === 'passaggio' || open.includes(d.id)) continue;
    if (d.id === 'bancone' && headY > 1.1) continue;
    const half = d.w / 2;
    const r =
      d.axis === 'x'
        ? { x0: d.x - half, x1: d.x + half, z0: d.z - 0.1, z1: d.z + 0.1 }
        : { x0: d.x - 0.1, x1: d.x + 0.1, z0: d.z - half, z1: d.z + half };
    if (crosses(a.x, a.z, b.x, b.z, r)) return false;
  }
  for (const c of plan.covers) {
    if (c.h < headY) continue;
    if (Math.abs(a.x - c.x) < c.hx + 0.1 && Math.abs(a.z - c.z) < c.hz + 0.1) continue;
    const r = { x0: c.x - c.hx, x1: c.x + c.hx, z0: c.z - c.hz, z1: c.z + c.hz };
    if (crosses(a.x, a.z, b.x, b.z, r)) return false;
  }
  return true;
}
type XZ = { x: number; z: number };
/** la fila davanti agli sportelli sta in mezzo al bancone */
const queueX = (plan: BankPlan) => plan.doors.find((d) => d.id === 'bancone')!.x;
/** quanto stanno larghe le guardie dai mobili (m) */
const BERTH = 0.38;
/** quello che si aggira camminando: mobili, pile d'oro, teca e i cordoni della fila, allargati di quanto è larga una guardia */
const solids = (plan: BankPlan) =>
  [
    ...plan.covers,
    ...[...plan.piles, plan.teca].map((p) => ({ x: p.x, z: p.z, hx: 0.5, hz: 0.5 })),
    ...[-1.2, 1.2].map((x) => ({ x: queueX(plan) + x, z: 10.5, hx: 0.1, hz: 1 })),
  ].map((c) => ({
    x0: c.x - c.hx - BERTH,
    x1: c.x + c.hx + BERTH,
    z0: c.z - c.hz - BERTH,
    z1: c.z + c.hz + BERTH,
  }));
const within = (p: XZ, r: { x0: number; x1: number; z0: number; z1: number }) =>
  p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

/** il punto libero più vicino a uno qualsiasi: dentro la stanza, lontano dai muri e fuori dai mobili */
export function bankClear(plan: BankPlan, p: XZ): XZ {
  const r = roomAt(plan, p.x, p.z);
  if (!r) return p;
  const wall = 0.55;
  const fit = (q: XZ) => ({
    x: Math.max(r.x0 + wall, Math.min(r.x1 - wall, q.x)),
    z: Math.max(r.z0 + wall, Math.min(r.z1 - wall, q.z)),
  });
  const all = solidsOf(plan);
  const free = (q: XZ) => !all.some((s) => within(q, s));
  const at = fit(p);
  if (free(at)) return at;
  for (let d = 0.25; d < 5; d += 0.25)
    for (let k = 0; k < 16; k++) {
      const q = {
        x: at.x + Math.cos((k * Math.PI) / 8) * d,
        z: at.z + Math.sin((k * Math.PI) / 8) * d,
      };
      const f = fit(q);
      if (f.x === q.x && f.z === q.z && free(q)) return q;
    }
  return at;
}

/** ci si può stare in piedi: né nei muri, né nelle porte chiuse, né nei mobili */
export function bankFree(plan: BankPlan, open: readonly string[], p: XZ, r = 0.3) {
  if (Math.abs(p.x) > BANK_HX || Math.abs(p.z) > BANK_HZ) return false;
  for (const w of plan.walls)
    if (p.x > w.x0 - r && p.x < w.x1 + r && p.z > w.z0 - r && p.z < w.z1 + r) return false;
  for (const d of plan.doors) {
    if (d.id === 'passaggio' || (d.id !== 'bancone' && open.includes(d.id))) continue;
    const [hx, hz] = d.axis === 'x' ? [d.w / 2, 0.15] : [0.15, d.w / 2];
    if (Math.abs(p.x - d.x) < hx + r && Math.abs(p.z - d.z) < hz + r) return false;
  }
  return !solidsOf(plan).some((s) => within(p, s));
}
const solidCache = new Map<BankPlan, ReturnType<typeof solids>>();
const solidsOf = (plan: BankPlan) => {
  let s = solidCache.get(plan);
  if (!s) solidCache.set(plan, (s = solids(plan)));
  return s;
};

/** da un punto a un altro della stessa stanza girando attorno ai mobili: la strada più corta fra i loro spigoli */
function around(plan: BankPlan, a: XZ, b: XZ): XZ[] {
  const room = roomAt(plan, a.x, a.z);
  if (!room || roomAt(plan, b.x, b.z) !== room) return [b];
  // un mobile che contiene già la partenza o l'arrivo non conta: se no non se ne esce
  const all = solidsOf(plan).filter((s) => !within(a, s) && !within(b, s));
  const open = (p: XZ, q: XZ) => !all.some((s) => crosses(p.x, p.z, q.x, q.z, s));
  if (open(a, b)) return [b];
  const e = 0.03;
  const nodes: XZ[] = [a, b];
  for (const s of all)
    for (const x of [s.x0 - e, s.x1 + e])
      for (const z of [s.z0 - e, s.z1 + e]) {
        const inside =
          x > room.x0 + 0.4 && x < room.x1 - 0.4 && z > room.z0 + 0.4 && z < room.z1 - 0.4;
        if (inside && !all.some((q) => within({ x, z }, q))) nodes.push({ x, z });
      }
  const best = nodes.map((_, i) => (i ? Infinity : 0));
  const from = nodes.map(() => -1);
  const done = new Set<number>();
  for (;;) {
    let i = -1;
    best.forEach((v, k) => {
      if (!done.has(k) && v < (i < 0 ? Infinity : best[i]!)) i = k;
    });
    if (i < 0) return [b];
    if (i === 1) break;
    done.add(i);
    nodes.forEach((q, k) => {
      const p = nodes[i]!;
      const v = best[i]! + Math.hypot(q.x - p.x, q.z - p.z);
      if (done.has(k) || v >= best[k]! || !open(p, q)) return;
      best[k] = v;
      from[k] = i;
    });
  }
  const way: XZ[] = [];
  for (let i = 1; i > 0; i = from[i]!) way.unshift(nodes[i]!);
  return way;
}

/** la strada a piedi da un punto a un altro, di porta in porta e attorno ai mobili; null se non ci si arriva */
export function bankRoute(
  plan: BankPlan,
  open: readonly string[],
  from: { x: number; z: number },
  to: { x: number; z: number },
  /** la porta da cui non passare: chi aggira cerca un'altra strada */
  avoid?: BankDoorway,
): { x: number; z: number }[] | null {
  const a = roomAt(plan, from.x, from.z)?.id,
    b = roomAt(plan, to.x, to.z)?.id;
  if (!a || !b) return null;
  const came = new Map<RoomId, { room: RoomId; door: BankDoorway } | null>([[a, null]]);
  const queue: RoomId[] = [a];
  while (queue.length && !came.has(b)) {
    const r = queue.shift()!;
    for (const d of plan.doors) {
      if (
        !d.b ||
        d === avoid ||
        d.id === 'bancone' ||
        (d.id !== 'passaggio' && !open.includes(d.id))
      )
        continue;
      const next = d.a === r ? d.b : d.b === r ? d.a : null;
      if (!next || came.has(next)) continue;
      came.set(next, { room: r, door: d });
      queue.push(next);
    }
  }
  if (!came.has(b)) return null;
  const pts: { x: number; z: number }[] = [{ x: to.x, z: to.z }];
  for (let at = came.get(b); at; at = came.get(at.room)) {
    const { door: d, room } = at;
    // un passo prima e uno dopo la soglia, dalla parte giusta
    const r = roomOf(plan, room);
    const side =
      d.axis === 'x' ? Math.sign((r.z0 + r.z1) / 2 - d.z) : Math.sign((r.x0 + r.x1) / 2 - d.x);
    const step = (s: number) =>
      d.axis === 'x' ? { x: d.x, z: d.z + s * 0.8 } : { x: d.x + s * 0.8, z: d.z };
    pts.unshift(step(side), step(-side));
  }
  let at: XZ = from;
  return pts.flatMap((p) => {
    const leg = around(plan, at, p);
    at = p;
    return leg;
  });
}

// ------------------------------------------------------------ lo stato

export const HEIST_HP = 100;
export const HEIST_HP_ARMATO = 150;
/** al riparo la vita risale fin qui */
export const HEIST_REGEN_TO = 50;
/** quanto si resta a terra prima di essere fuori, e quanto ci mette un compagno a rialzarti */
export const HEIST_DOWN_MS = 30000;
/** colpi silenziati a testa */
export const SILENT_SHOTS = 8;
/** quante manciate di lingotti ci sono in ogni pila, quante se ne portano, quanto valgono */
/** due carichi per pila a testa: da soli si porta via poco, in tanti c'è più oro (deciso da Phil il 24/12/2026) */
export const pileLoads = (crew: number) => 2 * Math.max(1, crew);
export const loadsOf = (role: HeistRole | undefined) => (role === 'forte' ? 5 : 3);
export const LOAD_VALUE = 300;
/** quanti che siate */
export const SAMOVAR_VALUE = 2000;
/** da quando scatta l'allarme a quando arriva la prima squadra; senza la sirena, più tardi */
export const WAVE_FIRST_MS = 25000;
export const WAVE_FIRST_QUIET_MS = 75000;
/** la squadra dopo arriva al più tardi dopo tanto; se quella di prima è finita, dopo un respiro */
export const WAVE_MAX_MS = 60000;
export const WAVE_REST_MS = 13000;
/** quanti ne arrivano con l'ondata n (da 0), e quanti possono stare dentro insieme: conta quanti siete */
export const waveSize = (n: number, crew: number) =>
  Math.min(1 + 2 * crew + Math.floor(n * (0.5 + 0.3 * crew)), 5 + 3 * crew);
/** più si è, più reggono e più fanno male: ogni persona oltre la prima aggiunge tanto (chiesto da Phil il 24/12/2026) */
export const foeHp = (crew: number) => 1 + 0.25 * (crew - 1);
export const foeDmg = (crew: number) => 1 + 0.08 * (crew - 1);
/** ogni quanto entra il gruppo dopo della stessa squadra */
export const squadMs = (crew: number) => Math.max(2500, 5000 - 500 * crew);
export const foesMax = (crew: number) => 4 + 2 * crew;
/** il lacrimogeno: quanto è largo (m), quanto dura, quanto fa male al secondo */
export const GAS = { r: 2.4, ms: 8000, dmg: 6 };
/** il guardiano alza il ponte: quanto ci mette ad arrivare in cima */
export const BRIDGE_RISE_MS = 26000;

export interface HeistMan {
  role: HeistRole;
  hp: number;
  /** a terra: fino a quando può essere rialzato (ora del server) */
  down?: number;
  /** si è già rialzato da solo una volta */
  self?: boolean;
  /** manciate di lingotti nel borsone */
  bag: number;
  /** ha il trapano in spalla */
  tool?: boolean;
  /** colpi silenziati che restano */
  quiet: number;
  /** sacchi per cadaveri che restano */
  sacks: number;
}
export interface HeistState {
  seed: number;
  men: Record<string, HeistMan>;
  /** porte aperte (DoorId) */
  open: string[];
  /** 0: silenzioso; se no quando è scattato l'allarme (ora del server) */
  loud: number;
  why?: HeistWhy;
  /** qualcuno è entrato almeno una volta */
  inside: boolean;
  /** telecamere spente tutte (dalla stanza delle guardie) o rotte, per numero */
  camsOff: boolean;
  camsBroken: number[];
  /** il quadro dell'allarme è staccato */
  alarmOff: boolean;
  keys: boolean;
  code: boolean;
  /** battuto il codice: metà dei perni del caveau è rientrata, e il trapano ci mette molto meno */
  bolts: boolean;
  /** quanti eravate alla partenza: quanto oro c'è, quanto vale il samovar, quanti ne arrivano */
  crew: number;
  /** il trapano: nel baule all'inizio, poi in spalla a qualcuno, a terra, o montato davanti a una porta */
  tool: 'auto' | 'preso' | 'terra' | DrillDoor;
  /** il trapano al lavoro: su quale porta, secondi che mancano, inceppato */
  drill?: { door: DrillDoor; left: number; total: number; jam: boolean };
  /** l'assalto: che ondata è, quanti ne restano da stendere, quando arriva la prossima (ora del server) */
  wave: { n: number; left: number; next: number };
  /** manciate rimaste in ogni pila */
  piles: number[];
  glass: boolean;
  /** è roba pesante come le altre (SAMOVAR_ITEM): qui solo dove sta */
  samovar: 'teca' | 'preso' | 'auto' | 'terra' | 'casa';
  /** oro già nell'auto */
  car: number;
  /** oro lasciato a terra da chi è caduto */
  drops: { pos: P3; n: number; tool?: boolean }[];
  /** scatole di munizioni e medicazioni che restano nel baule dell'auto */
  stock: { ammo: number; medkits: number };
  medkits: number[];
  /** guardie stese (o morte), dove sono finite */
  fallen: Record<string, { at: P3; yaw: number; sack?: boolean }>;
  /** il ponte: da quando sale (0 = giù) */
  bridge: number;
  silencers: boolean;
  photos: HeistPhoto[];
}
export type HeistWhy = 'guardia' | 'telecamera' | 'sparo' | 'corpo' | 'fili' | 'teca';
export const WHY_LINE: Record<HeistWhy, Txt> = {
  guardia: T(() => L('Una guardia ha dato l’allarme', 'A guard raised the alarm')),
  telecamera: T(() => L('Vi ha visti una telecamera', 'A camera saw you')),
  sparo: T(() => L('Hanno sentito lo sparo', 'They heard the shot')),
  corpo: T(() => L('Hanno trovato una guardia a terra', 'They found a guard on the floor')),
  fili: T(() => L('Filo sbagliato', 'Wrong wire')),
  teca: T(() =>
    L('La teca del samovar aveva il suo allarme', 'The samovar case had its own alarm'),
  ),
};

/** fin dove si sentono i passi nella banca (m), da accovacciati niente; attraverso un muro molto meno */
export const STEP_RUN = 9;
export const STEP_WALK = 2.6;
export const WHISTLE = { reach: 11, ms: 5000 };

/** una guardia nello snapshot: nome, che tipo è, dove sta (coordinate della banca), cosa fa */
export type GuardMode =
  | 'giro'
  | 'controlla'
  | 'sospetta'
  | 'chiama'
  | 'mani'
  | 'spara'
  | 'corre'
  | 'fermo'
  /** giù dietro un riparo, fra una raffica e l'altra */
  | 'coperto'
  /** mette le mani sul trapano */
  | 'sabota'
  /** qualcuno la tiene ferma da dietro */
  | 'preso';
export interface GuardNet {
  k: string;
  kind: GuardKind;
  x: number;
  z: number;
  yaw: number;
  mode: GuardMode;
  /** 0–1: quanto ha capito di chi vede; se chiama, a che punto è la chiamata */
  n?: number;
}

/** quello che un giocatore chiede; il server controlla che sia lì e che si possa */
export type HeistAct =
  | { a: 'role'; role: HeistRole | null }
  | { a: 'start' }
  | { a: 'open'; d: DoorId; how: 'chiave' | 'scasso' | 'forza' | 'codice' }
  | { a: 'cams' }
  | { a: 'alarm' }
  | { a: 'keys' }
  | { a: 'code' }
  | { a: 'drill' }
  | { a: 'gold'; i: number }
  | { a: 'glass' }
  /** il trapano: preso dal baule, o smontato dalla porta già aperta */
  | { a: 'tool' }
  | { a: 'load' }
  /** dal baule aperto: munizioni o una medicazione */
  | { a: 'stock'; what: 'ammo' | 'medkits' }
  | { a: 'drop'; i: number }
  | { a: 'medkit'; i: number }
  | { a: 'revive'; id: string }
  | { a: 'self' }
  | { a: 'ko'; k: string }
  /** la sto tenendo ferma da dietro (si ripete finché si tiene premuto) */
  | { a: 'hold'; k: string }
  /** un fischio piano: la guardia più vicina viene a vedere */
  | { a: 'whistle' }
  /** una guardia stesa finisce in un sacco: le altre non la notano più */
  | { a: 'sack'; k: string }
  | { a: 'aim'; k: string }
  | { a: 'cam'; i: number }
  | { a: 'break'; i: number }
  | { a: 'bridge' }
  | { a: 'photo'; what: HeistPhoto }
  /** nelle notti normali, al tornitore: gli do il termosifone, ritiro i silenziatori */
  | { a: 'parts'; item: string }
  | { a: 'pickup' }
  /** o i silenziatori già pronti, pagandoli */
  | { a: 'pay' };

/** quanto ci vuole (s) a fare una cosa tenendo premuto, col ruolo o senza */
export function heistTime(
  what:
    | 'scasso'
    | 'forza'
    | 'chiave'
    | 'codice'
    | 'cams'
    | 'alarm'
    | 'hack'
    | 'drill'
    | 'gold'
    | 'glass'
    | 'revive'
    | 'ko'
    | 'sack'
    | 'medkit'
    | 'bridge',
  role: HeistRole | undefined,
) {
  const mine = (r: HeistRole, a: number, b: number) => (role === r ? a : b);
  switch (what) {
    case 'scasso':
      return mine('scassinatore', 4, 14);
    case 'forza':
      return mine('forte', 1.8, 9);
    case 'chiave':
      return 1;
    case 'codice':
      return 4;
    case 'cams':
      return mine('hacker', 2.5, 8);
    case 'alarm':
      return mine('hacker', 4, 13);
    case 'hack':
      return mine('hacker', 22, 60);
    case 'drill':
      return mine('scassinatore', 3, 5);
    case 'gold':
      return mine('forte', 1.6, 2.4);
    case 'glass':
      return 1.2;
    case 'revive':
      return 4;
    case 'sack':
      return mine('forte', 1.8, 3.2);
    case 'ko':
      return mine('forte', 0.4, 0.8);
    case 'medkit':
      return 2;
    case 'bridge':
      return 6;
  }
}
/** secondi di trapano, e quanti pezzi di lavoro fra un inceppamento e l'altro */
export const drillSeconds = (role: HeistRole | undefined, door: DrillDoor, bolts = false) =>
  (role === 'scassinatore' ? 45 : 85) *
  (door === 'blindata' ? 0.8 : 1) *
  (door === 'caveau' && bolts ? 0.4 : 1);
export const drillJamEvery = (role: HeistRole | undefined) => (role === 'scassinatore' ? 30 : 18);

/** quanto si cammina piano con quello che si ha addosso */
export function heistPace(m: HeistMan | undefined) {
  if (!m) return 1;
  const strong = m.role === 'forte';
  return Math.max(0.5, 1 - m.bag * (strong ? 0.03 : 0.07) - (m.tool ? (strong ? 0.08 : 0.2) : 0));
}

// ------------------------------------------------------------ gli obiettivi a schermo

export interface HeistGoal {
  id: string;
  text: Txt;
  done: boolean;
  optional?: boolean;
  /** chi lo fa meglio */
  best?: HeistRole;
  /** dove andare, nel mondo */
  at?: P3[];
}
export interface HeistMission {
  title: Txt;
  goals: HeistGoal[];
}
/** il garage: dove si torna (BASE_ZONE sta in index.ts, qui serve solo il segnale) */
export function heistMission(
  h: HeistState,
  me: {
    inside: boolean;
    base: P3;
    /** già di qua dal lago, dalla parte del quartiere */
    across: boolean;
    /** l'auto: dov'è, e se è davanti al garage o dentro */
    car: P3;
    carHome: boolean;
  },
): HeistMission {
  const plan = bankPlan(h.seed);
  const up = (p: { x: number; y?: number; z: number }, dy = 0): P3 => {
    const w = bankWorld(p);
    return [w[0], w[1] + dy, w[2]];
  };
  const doorAt = (id: DoorId) => up({ ...doorOf(plan, id), y: 1.3 });
  const out = (g: BankGate): P3 => [BANK_OUT[g].x, Number.NaN, BANK_OUT[g].z];
  const men = Object.values(h.men);
  const alive = men.filter((m) => m.hp > 0 || m.down);
  const has = (r: HeistRole) => alive.some((m) => m.role === r);
  const vault = h.open.includes('caveau');
  const armored = h.open.includes('blindata');
  const taken = h.car + men.reduce((s, m) => s + m.bag, 0);
  const left = h.piles.reduce((s, n) => s + n, 0) + h.drops.reduce((s, d) => s + d.n, 0);
  if (!h.inside)
    return {
      title: T(() => L('ANDATE ALLA BANCA DI NAVI', 'GO TO THE NAVI BANK')),
      goals: [
        {
          id: 'viaggio',
          text: T(() =>
            L(
              'Tutti in auto: oltre il ponte, stanotte è giù',
              'Everyone in the car: across the bridge, it’s down tonight',
            ),
          ),
          done: false,
          best: 'autista',
          at: [out('strada')],
        },
        {
          id: 'entra',
          text: T(() =>
            L(
              'Entrate dalla porta davanti, oppure da quella sul retro',
              'Go in through the front door, or through the back one',
            ),
          ),
          done: false,
          best: 'scassinatore',
          at: [out('retro')],
        },
      ],
    };
  const goals: HeistGoal[] = [];
  if (!vault) {
    if (!h.loud) {
      goals.push({
        id: 'telecamere',
        text: T(() =>
          L(
            'Spegnete le telecamere dai monitor, nella stanza delle guardie',
            'Switch off the cameras from the monitors, in the guard room',
          ),
        ),
        done: h.camsOff,
        optional: true,
        best: 'hacker',
        at: [up(plan.monitor, 0.6)],
      });
      goals.push({
        id: 'allarme',
        text: T(() =>
          h.photos.includes('quadro')
            ? L('Staccate il quadro dell’allarme', 'Disconnect the alarm panel')
            : L(
                `Trovate e staccate il quadro dell’allarme: ${ROOM_NAME[roomAt(plan, plan.quadro.x, plan.quadro.z)!.id].it}`,
                `Find and disconnect the alarm panel: ${ROOM_NAME[roomAt(plan, plan.quadro.x, plan.quadro.z)!.id].en}`,
              ),
        ),
        done: h.alarmOff,
        optional: true,
        best: 'hacker',
        at: h.photos.includes('quadro') ? [up(plan.quadro)] : undefined,
      });
    }
    const door: DrillDoor = armored ? 'caveau' : 'blindata';
    const name = () =>
      door === 'caveau'
        ? L('sul caveau', 'on the vault')
        : L('sulla porta corazzata', 'on the armoured door');
    // il trapano: prima bisogna averlo
    if (!h.drill && h.tool !== 'preso')
      goals.push({
        id: 'attrezzo',
        text: T(() =>
          h.tool === 'auto'
            ? L('Prendete il trapano dal baule dell’auto', 'Take the drill out of the car’s boot')
            : h.tool === 'terra'
              ? L('Raccogliete il trapano da terra', 'Pick the drill up off the floor')
              : L(
                  'Smontate il trapano: serve per il caveau',
                  'Take the drill down: you need it for the vault',
                ),
        ),
        done: false,
        best: 'forte',
        at:
          h.tool === 'auto'
            ? [me.inside ? doorAt('strada') : me.car]
            : h.tool === 'terra'
              ? h.drops.filter((d) => d.tool).map((d) => d.pos)
              : [up(plan.trapani[h.tool as DrillDoor], 1.1)],
      });
    goals.push({
      id: 'blindata',
      text: T(() =>
        h.drill
          ? h.drill.jam
            ? L(
                'Il trapano si è fermato: fatelo ripartire',
                'The drill has stopped: get it going again',
              )
            : L(
                `Difendete il trapano ${name()}: ${Math.ceil(h.drill.left)} s`,
                `Protect the drill ${name()}: ${Math.ceil(h.drill.left)} s`,
              )
          : L(
              `Montate il trapano ${name()} (${armored ? 2 : 1} di 2)`,
              `Set up the drill ${name()} (${armored ? 2 : 1} of 2)`,
            ),
      ),
      done: false,
      best: 'scassinatore',
      at: [up(plan.trapani[door], 1.1)],
    });
    // il codice accorcia il secondo giro di trapano, finché nessuno ha dato l'allarme
    if (!h.loud && !h.bolts)
      goals.push({
        id: 'codice',
        text: T(() =>
          h.code
            ? L(
                'Battete il codice al caveau: il trapano ci mette meno di metà',
                'Type the code at the vault: the drill takes less than half the time',
              )
            : has('hacker')
              ? L(
                  'Il codice del caveau: il biglietto, oppure l’Hacker dal tastierino',
                  'The vault code: the note, or the Hacker at the keypad',
                )
              : L(
                  'Trovate il biglietto col codice del caveau',
                  'Find the note with the vault code',
                ),
        ),
        done: false,
        optional: true,
        best: 'hacker',
        at: [h.code ? up(plan.tastierino) : up(plan.nota)],
      });
    return {
      title: h.loud
        ? T(() => L('VI HANNO SCOPERTI: ARRIVATE AL CAVEAU', 'THEY FOUND YOU: REACH THE VAULT'))
        : T(() => L('ARRIVATE AL CAVEAU', 'REACH THE VAULT')),
      goals,
    };
  }
  // caduto fuori dalla banca (o ripescato dal lago)
  const shore = h.drops.filter((d) => d.n && d.pos[1] > BANK_Y + 10);
  if (shore.length && !me.inside)
    goals.push({
      id: 'riva',
      text: T(() => L('Raccogliete il bottino rimasto a terra', 'Pick up the loot on the ground')),
      done: false,
      best: 'forte',
      at: shore.map((d) => d.pos),
    });
  // di qua dal ponte resta solo da portare tutto a casa
  if (
    me.across &&
    !me.inside &&
    (taken > 0 || h.samovar === 'auto' || h.samovar === 'preso' || h.drops.some((d) => d.n))
  ) {
    const full = h.car > 0 || h.samovar === 'auto';
    goals.push({
      id: 'garage',
      text: T(() =>
        full && !me.carHome
          ? L(
              'L’oro è nell’auto: portatela davanti al garage',
              'The gold is in the car: bring it to the front of the garage',
            )
          : L('Tutti dentro il garage', 'Everyone inside the garage'),
      ),
      done: false,
      best: full && !me.carHome ? 'autista' : undefined,
      at: [me.base, ...(full && !me.carHome ? [me.car] : [])],
    });
    return { title: T(() => L('PORTATE L’ORO A CASA', 'BRING THE GOLD HOME')), goals };
  }
  goals.push({
    id: 'oro',
    text: T(() =>
      left
        ? L(
            `Riempite i borsoni d’oro (${taken} presi, ne restano ${left})`,
            `Fill your bags with gold (${taken} taken, ${left} left)`,
          )
        : L('L’oro è tutto vostro', 'All the gold is yours'),
    ),
    done: left === 0,
    best: 'forte',
    at: h.piles.flatMap((n, i) => (n ? [up(plan.piles[i]!, 0.6)] : [])),
  });
  goals.push({
    id: 'samovar',
    text: T(() =>
      h.samovar === 'teca'
        ? h.alarmOff || h.loud
          ? L('Il samovar d’oro', 'The golden samovar')
          : L(
              'Il samovar d’oro (la teca ha l’allarme: prima staccate il quadro)',
              'The golden samovar (the case is alarmed: disconnect the panel first)',
            )
        : h.samovar === 'auto' || h.samovar === 'casa'
          ? L('Il samovar d’oro è al sicuro', 'The golden samovar is safe')
          : L(
              'Trascinate il samovar fino al baule dell’auto',
              'Drag the samovar to the boot of the car',
            ),
    ),
    done: h.samovar === 'auto' || h.samovar === 'casa',
    optional: true,
    best: 'forte',
    at:
      h.samovar === 'teca'
        ? [up(plan.teca, 1.3)]
        : h.samovar === 'preso' && !me.inside
          ? [me.car]
          : undefined,
  });
  if (taken > 0 || h.samovar === 'preso' || h.samovar === 'auto') {
    goals.push({
      id: 'fuga',
      text: T(() =>
        h.loud
          ? h.bridge
            ? L(
                'Il ponte si alza: saltatelo con l’auto, oppure riabbassatelo dalla garitta',
                'The bridge is rising: jump it with the car, or lower it from the guard hut',
              )
            : L(
                'Fuori, in auto, e via da Navi: la milizia vi sta dietro',
                'Out, into the car, away from Navi: the police are after you',
              )
          : L(
              'Uscite e tornate al garage con calma: nessuno sa niente',
              'Leave and drive back to the garage calmly: nobody knows a thing',
            ),
      ),
      done: false,
      best: 'autista',
      at: me.inside ? [doorAt('strada'), doorAt('retro')] : [me.base],
    });
  }
  return {
    title: h.loud
      ? T(() => L('PRENDETE L’ORO E SCAPPATE', 'GRAB THE GOLD AND RUN'))
      : T(() => L('PRENDETE L’ORO E USCITE', 'TAKE THE GOLD AND LEAVE')),
    goals,
  };
}

/** la banca all'inizio: del colpo, o di un giorno qualsiasi coi clienti */
export function freshHeist(prep: HeistPrep, day: boolean, crew = 1): HeistState {
  const plan = bankPlan(prep.seed);
  return {
    seed: prep.seed,
    men: {},
    open: day ? ['strada', 'banco'] : [],
    loud: 0,
    inside: false,
    camsOff: false,
    camsBroken: [],
    alarmOff: false,
    keys: false,
    code: false,
    bolts: false,
    crew,
    tool: 'auto',
    wave: { n: 0, left: 0, next: 0 },
    piles: plan.piles.map(() => pileLoads(crew)),
    glass: false,
    samovar: 'teca',
    car: 0,
    drops: [],
    // dalla cassa dei contrabbandieri escono metà delle munizioni di scorta
    stock: {
      ammo: (2 + 2 * crew) / (prep.how?.includes('cassa') ? 2 : 1),
      medkits: 1 + Math.ceil(crew / 2),
    },
    medkits: plan.medicazioni.map((_, i) => i),
    fallen: {},
    bridge: 0,
    silencers: prep.done.includes('silenziatori'),
    photos: [...prep.photos],
  };
}

/** com'è andata: sul foglio dell'alba (NightSummary.heist) */
export interface HeistResult {
  won: boolean;
  loads: number;
  samovar: boolean;
  loud: boolean;
  /** quanti erano: da qui quanto valeva il samovar */
  crew: number;
}
