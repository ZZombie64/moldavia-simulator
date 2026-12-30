import { PLACES, placeWorld, type PlaceId } from './places';
import type { Vec3 } from './index';

// Il porto di Navi (docs/porto.md): chi fa la guardia sulle navi, da dove si sale e si scende, dove cammina la milizia,
// la barca da rubare. Le coordinate delle navi sono quelle dei modelli (x verso prua, z verso il molo, y sull'acqua).
// Dove sta una guardia lo dicono solo l'orologio della notte e i rumori che ha sentito (WorldState.heard): così tutti la
// vedono nello stesso punto senza mandarsi niente. Regole e numeri: [proposta].

type P2 = [number, number];

/** una tappa del giro: dove, quanto ci resta (0: ci passa e basta), verso dove guarda mentre è fermo */
interface Stop {
  at: P2;
  rest?: number;
  look?: P2;
  /** da qui guarda anche giù, nella stiva */
  down?: boolean;
}
export interface Round {
  /** numero da portinaia (client/src/game/porters.ts; quelli dei vignaioli sono 193 e 194) */
  bi: number;
  place: PlaceId;
  /** il modello */
  who: string;
  speed: number;
  stops: Stop[];
}

export const ROUNDS: Round[] = [
  {
    // fuma fra la casetta e la stiva, poi fa il giro del bordo
    bi: 195,
    place: 'chiatta',
    who: 'vecchio-marinaio',
    speed: 1,
    stops: [
      { at: [-7.75, 0], rest: 14, look: [1, 0], down: true },
      { at: [-7.75, 3.1] },
      { at: [9, 3.1] },
      { at: [11, 0], rest: 8, look: [1, 0] },
      { at: [9, -3.1] },
      { at: [-7.75, -3.1] },
    ],
  },
  {
    bi: 196,
    place: 'crociera',
    who: 'guardia-porto',
    speed: 1.1,
    stops: [
      { at: [-3, 4.5], rest: 12, look: [0, 1] },
      { at: [16.6, 4.5] },
      { at: [19.4, 0], rest: 6, look: [1, 0] },
      // largo attorno alla scala di prua
      { at: [19.1, -2.9] },
      { at: [18.4, -3.75] },
      { at: [16.6, -4.5] },
      { at: [-18.6, -4.4] },
      { at: [-21.4, 0], rest: 8, look: [-1, 0] },
      { at: [-20.9, 3.9] },
      { at: [-17, 4.5] },
    ],
  },
  {
    // il corridoio delle cabine, su e giù
    bi: 197,
    place: 'crociera',
    who: 'guardia-porto',
    speed: 0.9,
    stops: [
      { at: [-16.5, 0], rest: 10, look: [1, 0] },
      { at: [14.5, 0], rest: 10, look: [1, 0] },
    ],
  },
];
export const roundOf = (bi: number) => ROUNDS.find((r) => r.bi === bi);

/** quanto sta fermo a guardare chi ha sentito un rumore, e quanto dopo può risentirne un altro (secondi) */
export const HEARD_REST = 6;
export const HEARD_GAP = 3;
/** da quanto lontano sente, e quanto rumore ci vuole in mezzo secondo */
export const HEARD_REACH = 12;
export const HEARD_LOUD = 0.9;

/** un rumore sentito: a che secondo della notte, e dove */
export type Heard = [at: number, x: number, z: number];

export interface Watch {
  /** nel mondo */
  x: number;
  z: number;
  /** verso dove guarda, nel mondo (non per forza lungo 1) */
  look: P2;
  walking: boolean;
  down: boolean;
}

/** quanto dura un giro intero */
export function roundTime(r: Round) {
  return r.stops.reduce((sum, s, i) => {
    const n = r.stops[(i + 1) % r.stops.length]!;
    return sum + (s.rest ?? 0) + Math.hypot(n.at[0] - s.at[0], n.at[1] - s.at[1]) / r.speed;
  }, 0);
}

/** dov'è la guardia al secondo t della notte, coi rumori che ha sentito fin lì (in ordine) */
export function watchAt(r: Round, t: number, heard: readonly Heard[] = []): Watch {
  let u = t;
  let noise: Heard | null = null;
  for (const h of heard) {
    if (h[0] > t) break;
    u -= Math.min(HEARD_REST, t - h[0]);
    noise = t - h[0] < HEARD_REST ? h : null;
  }
  u += r.bi * 7;
  const all = roundTime(r);
  u = ((u % all) + all) % all;
  let at = r.stops[0]!.at;
  let look: P2 = [1, 0];
  let walking = false;
  let down = false;
  for (let i = 0; i < r.stops.length; i++) {
    const s = r.stops[i]!;
    const n = r.stops[(i + 1) % r.stops.length]!;
    const rest = s.rest ?? 0;
    if (u < rest) {
      at = s.at;
      look = s.look ?? [1, 0];
      down = !!s.down;
      break;
    }
    u -= rest;
    const d: P2 = [n.at[0] - s.at[0], n.at[1] - s.at[1]];
    const secs = Math.hypot(...d) / r.speed;
    if (u < secs) {
      at = [s.at[0] + (d[0] * u) / secs, s.at[1] + (d[1] * u) / secs];
      look = d;
      walking = true;
      break;
    }
    u -= secs;
  }
  const [x, z] = placeWorld(r.place, ...at);
  if (noise) return { x, z, look: [noise[1] - x, noise[2] - z], walking: false, down: true };
  const [lx, lz] = placeWorld(r.place, at[0] + look[0], at[1] + look[1]);
  return { x, z, look: [lx - x, lz - z], walking, down };
}
/** la quota dei piedi di chi fa la guardia su quella nave */
export const deckY = (id: PlaceId) => (PLACES[id].y ?? 0) + PLACES[id].floor;

const on = (id: PlaceId, lx: number, y: number, lz: number): Vec3 => {
  const [x, z] = placeWorld(id, lx, lz);
  return [x, (PLACES[id].y ?? 0) + y, z];
};

/** una scaletta o una rete: i piedi sotto e sopra. Ci si sale e ci si scende con E, anche portando una cassa */
export interface Ladder {
  low: Vec3;
  top: Vec3;
  kind: 'scaletta' | 'rete';
}
const QUAY_X = 300;
const quay = (z: number, kind: Ladder['kind']): Ladder => ({
  // sotto il muro c'è un gradino: chi ci arriva nuotando ci sta in piedi, e da lì si sale
  low: [QUAY_X - 0.55, -1.7, z],
  top: [QUAY_X + 0.9, 0, z],
  kind,
});
/** la rete che pende dalla crociera verso il lago (lungo la nave, e il bordo) */
export const SHIP_NET = { place: 'crociera' as PlaceId, x: 8, z: -4.98, y: 2 };
export const LADDERS: Ladder[] = [
  ...[-107.5, -126.5, -214].map((z) => quay(z, 'scaletta')),
  ...[-104, -159.4].map((z) => quay(z, 'rete')),
  // in stiva da prua (a poppa c'è la scala), e dalla plancia della crociera giù sulla terrazza
  { low: on('chiatta', 8.05, 0.06, 0), top: on('chiatta', 9.3, 1.4, 0), kind: 'scaletta' },
  {
    low: on('crociera', 12.75, 4.42, 3.05),
    top: on('crociera', 11.6, 6.82, 3.05),
    kind: 'scaletta',
  },
  { low: on('crociera', 8, -1.4, -5.7), top: on('crociera', 8, 2, -4.5), kind: 'rete' },
];
export const LADDER_REACH = 1.3;

/** le passerelle dal molo: nave, variante del modello, a che punto della nave, il bordo della coperta */
export const GANGWAYS: { place: PlaceId; variant: string; x: number; edge: number; len: number }[] =
  [
    { place: 'chiatta', variant: 'chiatta', x: 0, edge: 3.5, len: 2.4 },
    { place: 'rimorchiatore', variant: 'rimorchiatore', x: -3.9, edge: 2.5, len: 2.6 },
    { place: 'crociera', variant: 'nave', x: -3, edge: 5, len: 4.4 },
    { place: 'battello', variant: 'battello', x: -11.2, edge: 3.25, len: 1.8 },
    { place: 'pontone', variant: 'pontone', x: -0.6, edge: 4, len: 1.8 },
  ];

/**
 * Dove cammina la milizia a bordo (client/src/world/nav.ts): file di punti; quelli uguali sono lo stesso posto. Il primo
 * punto della passerella sta sul molo
 */
export const DECKS: Vec3[][] = [
  ...GANGWAYS.map((g): Vec3[] => {
    const [x, y, z] = on(g.place, g.x, PLACES[g.place].floor, g.edge);
    return [
      [x + g.len + 0.8, 0, z],
      [x + g.len, 0, z],
      [x, y, z],
      on(g.place, g.x, PLACES[g.place].floor, g.edge - 0.45),
    ];
  }),
  // la chiatta: il giro della stiva, e la casetta
  (
    [
      [0, 3.05],
      [9, 3.05],
      [9, 0],
      [9, -3.05],
      [-7.75, -3.05],
      [-7.75, 0],
      [-7.75, 3.05],
      [0, 3.05],
    ] as P2[]
  ).map(([x, z]) => on('chiatta', x, 1.4, z)),
  [on('chiatta', -7.75, 1.4, 0), on('chiatta', -9.6, 1.4, 0)],
  // giù in stiva dalla scala, e sotto il telone dal varco della paratia
  [
    on('chiatta', -7.75, 1.4, 0),
    on('chiatta', -7.3, 1.4, 1.65),
    on('chiatta', -6.6, 1.4, 1.65),
    on('chiatta', -4.6, 0.06, 1.65),
    on('chiatta', -3.4, 0.06, 0),
    on('chiatta', 0.4, 0.06, -0.6),
    on('chiatta', 0.7, 0.06, -1.25),
    on('chiatta', 1.9, 0.06, -1.25),
    on('chiatta', 3.4, 0.06, 0.1),
    on('chiatta', 7.4, 0.06, 0),
  ],
  // il rimorchiatore: la poppa e la cabina
  [
    on('rimorchiatore', -3.9, 1.6, 2.05),
    on('rimorchiatore', -3.9, 1.6, 0),
    on('rimorchiatore', 0, 1.6, 0),
  ],
  // e su in timoneria, dalla scala verso il lago
  [
    on('rimorchiatore', -3.9, 1.6, 2.05),
    on('rimorchiatore', -4.4, 1.6, 1.05),
    on('rimorchiatore', -5.2, 1.6, 0.75),
    on('rimorchiatore', -5.95, 1.6, 0),
    on('rimorchiatore', -5.95, 1.6, -1.2),
    on('rimorchiatore', -5.55, 1.6, -1.2),
    on('rimorchiatore', -3, 3.7, -1.2),
    on('rimorchiatore', -2.5, 3.7, -1.2),
    on('rimorchiatore', -1.2, 3.7, -0.4),
    on('rimorchiatore', -0.9, 3.7, 0),
    on('rimorchiatore', 0.4, 3.7, 0),
  ],
  // la crociera: attorno alla coperta, il corridoio, le cabine, la scala del ponte di sopra
  (
    [
      [-3, 4.55],
      [16.6, 4.55],
      [19.4, 0],
      [19.1, -2.65],
      [18.4, -3.75],
      [16.6, -4.55],
      [-18.6, -4.4],
      [-21, 0],
      [-20.9, 3.9],
      [-17, 4.55],
      [-3, 4.55],
    ] as P2[]
  ).map(([x, z]) => on('crociera', x, 2, z)),
  [
    on('crociera', -21, 2, 0),
    ...[-17, -15, -11, -7, -3, 1, 5, 9, 13].map((x) => on('crociera', x, 2, 0)),
    on('crociera', 19.4, 2, 0),
  ],
  ...[-15, -11, -7, -3, 1, 5, 9, 13].map((x) => [-2.2, 0, 2.2].map((z) => on('crociera', x, 2, z))),
  [
    on('crociera', -21, 2, 0),
    on('crociera', -21, 2, 3.05),
    on('crociera', -18.1, 4.42, 3.05),
    on('crociera', -17, 4.42, 3.05),
    on('crociera', -17, 4.42, 0),
    ...[-12, -5, 2, 9, 14].map((x) => on('crociera', x, 4.42, 0)),
    on('crociera', 14, 4.42, -2.65),
    on('crociera', 16.1, 4.42, -2.65),
    on('crociera', 18.8, 2, -2.65),
    on('crociera', 19.1, 2, -2.65),
  ],
  // dal salone alla plancia
  [
    on('crociera', -5, 4.42, 0),
    on('crociera', -8.6, 4.42, -2.8),
    on('crociera', -9.1, 4.42, -2.8),
    on('crociera', -12.8, 6.82, -2.8),
    on('crociera', -13.6, 6.82, -2.8),
    on('crociera', -13.6, 6.82, 0),
    on('crociera', -6, 6.82, 0),
    on('crociera', -6, 6.82, 1.3),
    on('crociera', 4.6, 6.82, 1),
    on('crociera', 4.6, 6.82, 0),
    on('crociera', 9, 6.82, 0),
  ],
  // la porta della cambusa, sul lago
  [on('crociera', -3, 2, -2.2), on('crociera', -3, 2, -4.5), on('crociera', -18.6, 2, -4.4)],
  // il battello: la poppa, il salone, la prua per il fianco del lago; la scala e il ponte di sopra
  [
    on('battello', -11.2, 1.2, 2.8),
    on('battello', -11.2, 1.2, 0),
    ...[-8.4, -4, 0, 3.6].map((x) => on('battello', x, 1.2, 0)),
    on('battello', 4.2, 1.2, 1.5),
    on('battello', 5.8, 1.2, 1.3),
    on('battello', 6.8, 1.2, 0),
    on('battello', 9.4, 1.2, 0),
    on('battello', 8.7, 1.2, 2.72),
    on('battello', -9.9, 1.2, 2.72),
    on('battello', -11.2, 1.2, 0),
  ],
  [
    on('battello', -11.2, 1.2, 0),
    on('battello', -12.6, 1.2, -1.2),
    on('battello', -12.4, 1.2, -1.9),
    on('battello', -9.5, 3.6, -1.9),
    on('battello', -8.8, 3.6, -1.9),
    on('battello', -8.8, 3.6, 0),
    on('battello', 0.2, 3.6, 0),
    on('battello', 0.6, 3.6, 1.2),
    on('battello', 2.6, 3.6, 0.6),
    on('battello', 3, 3.6, 0),
    on('battello', 5.6, 3.6, 0),
  ],
  // il pontone e la baracca
  [
    on('pontone', -0.6, 1.25, 3.55),
    on('pontone', -0.6, 1.25, 0.4),
    on('pontone', -0.3, 1.25, -1.8),
    on('pontone', -2.4, 1.25, -1.8),
  ],
];

/** la barca col fuoribordo al pontile a sud del ponte: come si chiama nei messaggi, dov'è ormeggiata */
export const BOAT_ID = 'barca';
export const BOAT_HOME: { pos: Vec3; yaw: number } = { pos: [298, -1.2, -30.2], yaw: Math.PI };
/** in quanti ci si sta (chi guida compreso), quante cose pesanti, da quanto vicino */
export const BOAT_SEATS = 4;
export const BOAT_LOAD = 4;
export const BOAT_REACH = 4.5;
/** il pontile della spiaggetta, dalla parte del quartiere: lì si sbarca */
export const BOAT_LANDING = { x: 202, z: 100 };
