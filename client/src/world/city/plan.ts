import { hashSeed, mulberry32 } from '@game/shared';
import type { RGB } from '../../render/clay';
import { RoadNet, type P2, type Road } from './roads';
import type { Bldg } from './stairwell';

// La pianta del quartiere: misure, viali, isolati, palazzi. Solo numeri, niente geometria.

export type Side = 'n' | 's' | 'e' | 'w';

/**
 * pannelli: giunti scuri a vista fra i pannelli · fasce: strisce di colore sotto le finestre ·
 * mattoni: mattoni coi marcapiani chiari e il tetto a padiglione · mosaico: fianchi ciechi col mosaico
 */
export type FacadeStyle = 'pannelli' | 'fasce' | 'mattoni' | 'mosaico';

/** Garage della banda al piano terra, fra x0 e x1 (locali), con la porta sul cortile in `door`. */
export interface BaseSpan {
  x0: number;
  x1: number;
  door: number;
}

export interface Building extends Bldg {
  /** nome nei dati: `a<bi>` i palazzi, `base` quello della banda, `g<bi>` i garage in fila */
  id: string;
  /** il numero scritto sui muri e sulla mappa, da 1 a 12; 0 per i garage, che non ne hanno */
  num: number;
  /**
   * numero interno, fisso: da qui gli id degli appartamenti (`a0-2-L`), quindi bottino, piante,
   * serrature e sigilli salvati. Non è la posizione nell'elenco: non cambiarlo mai a un palazzo
   */
  bi: number;
  /**
   * di quanto è girato, in gradi come in docs/mappa/pianta.json: positivo = orario visto dall'alto.
   * Solo i palazzi chiusi e i garage: quelli che si aprono e la base non si girano mai
   */
  yaw?: number;
  side: Side;
  garage?: boolean;
  /** com'è la facciata: vedi world/city/building.ts */
  style?: FacadeStyle;
  /** colore delle fasce, del tetto, dei dettagli */
  accent?: RGB;
  /** indice dell'ingresso con la scala percorribile, nei palazzi che certe notti sono aperti (openTonight) */
  open?: number;
  /** garage della banda (solo nel palazzo di partenza) */
  base?: BaseSpan;
}

export const PANEL: RGB[] = [
  [0.74, 0.72, 0.66],
  [0.68, 0.69, 0.7],
  [0.8, 0.76, 0.68],
  [0.62, 0.66, 0.7],
  [0.76, 0.7, 0.62],
];
export const GRASS: RGB = [0.36, 0.42, 0.2];
export const DIRT: RGB = [0.42, 0.34, 0.24];
export const ASPHALT: RGB = [0.2, 0.2, 0.21];
export const SIDEWALK: RGB = [0.48, 0.47, 0.44];
// isolati larghi 140 m: palazzi più sparsi, cortili più grandi, più strada da fare a piedi
/** i viali di adesso sono tutti dritti, tre per verso: lo sa solo chi li disegna (streets.ts) */
export const AXES = [-140, 0, 140];
export const HALF = 160;
export const BLOCKS = [-70, 70];
/** Le strade: chi ci guida, ci cammina o le segna sulla mappa le chiede a `roadNet`, mai ad AXES. */
const ROADS: Road[] = AXES.flatMap((r, i) => [
  {
    id: `est-ovest-${i}`,
    p: [
      [-HALF, r],
      [HALF, r],
    ],
    w: 10,
    walk: 2.5,
    trolley: r === 0,
  },
  {
    id: `nord-sud-${i}`,
    p: [
      [r, -HALF],
      [r, HALF],
    ],
    w: 10,
    walk: 2.5,
  },
]);
export const roadNet = new RoadNet(ROADS, HALF);
/** I giri delle macchine di passaggio: da un'uscita a un'altra. Il viale del filobus è dei filobus. */
export const TRAFFIC: [P2, P2][] = ROADS.filter((r) => !r.trolley).map((r) => [
  r.p[0]!,
  r.p[r.p.length - 1]!,
]);

/**
 * I palazzi del quartiere, quattro per isolato: due lunghi a nord e a sud del cortile, una torre su un
 * fianco e i garage in fila sull'altro. Erano tirati a caso dal seme della città: questi sono gli
 * stessi, scritti con tutte le cifre (già un millimetro cambia la città).
 * `open`: indice dell'ingresso con la scala vera, nei palazzi che certe notti si aprono (openTonight).
 * Nell'isolato della banda nessuno si apre: non si ruba ai vicini di casa, si attraversa la strada.
 * Le piante delle case (apartmentPlans.ts) sono disegnate per palazzi profondi 12 m.
 */
export const BUILDINGS: readonly Building[] = [
  // isolato di nord-ovest
  {
    id: 'a0',
    num: 1,
    bi: 0,
    x: -74.40908629633486,
    z: -116,
    w: 54,
    d: 12,
    floors: 5,
    side: 's',
    color: [0.76, 0.7, 0.62],
    open: 1,
    accent: [0.34, 0.5, 0.6],
    style: 'mosaico',
  },
  {
    id: 'a1',
    num: 2,
    bi: 1,
    x: -68.73633079975843,
    z: -21,
    w: 42,
    d: 12,
    floors: 9,
    side: 's',
    color: [0.68, 0.69, 0.7],
    open: 1,
    accent: [0.66, 0.42, 0.28],
    style: 'fasce',
  },
  {
    id: 'a2',
    num: 3,
    bi: 2,
    x: -24,
    z: -67.426440495532,
    w: 14,
    d: 30,
    floors: 9,
    side: 'w',
    color: [0.76, 0.7, 0.62],
    accent: [0.42, 0.54, 0.4],
    style: 'pannelli',
  },
  {
    id: 'g3',
    num: 0,
    bi: 3,
    x: -122,
    z: -70,
    w: 4,
    d: 36,
    floors: 0,
    side: 'e',
    color: [0.45, 0.42, 0.38],
    garage: true,
    accent: [0.72, 0.58, 0.3],
  },
  // isolato di sud-ovest, quello della banda
  {
    id: 'base',
    num: 7,
    bi: 4,
    x: -70,
    z: 24,
    w: 60,
    d: 12,
    floors: 5,
    side: 's',
    color: [0.74, 0.72, 0.66],
    base: { x0: -30, x1: -21, door: -25.5 },
    accent: [0.66, 0.42, 0.28],
    style: 'fasce',
  },
  {
    id: 'a5',
    num: 8,
    bi: 5,
    x: -69.44074363447726,
    z: 119,
    w: 60,
    d: 12,
    floors: 5,
    side: 'n',
    color: [0.68, 0.69, 0.7],
    accent: [0.42, 0.54, 0.4],
    style: 'pannelli',
  },
  {
    id: 'a6',
    num: 9,
    bi: 6,
    x: -116,
    z: 64.296551104635,
    w: 14,
    d: 30,
    floors: 9,
    side: 'e',
    color: [0.66, 0.5, 0.38],
    accent: [0.72, 0.58, 0.3],
    style: 'mattoni',
  },
  {
    id: 'g7',
    num: 0,
    bi: 7,
    x: -18,
    z: 70,
    w: 4,
    d: 36,
    floors: 0,
    side: 'w',
    color: [0.45, 0.42, 0.38],
    garage: true,
    accent: [0.34, 0.5, 0.6],
  },
  // isolato di nord-est
  {
    id: 'a8',
    num: 4,
    bi: 8,
    x: 65.14032849762589,
    z: -116,
    w: 66,
    d: 12,
    floors: 5,
    side: 's',
    color: [0.76, 0.7, 0.62],
    open: 1,
    accent: [0.42, 0.54, 0.4],
    style: 'pannelli',
  },
  {
    id: 'a9',
    num: 5,
    bi: 9,
    x: 68.99640824925154,
    z: -21,
    w: 60,
    d: 12,
    floors: 5,
    side: 's',
    color: [0.6, 0.38, 0.29],
    open: 1,
    accent: [0.72, 0.58, 0.3],
    style: 'mattoni',
  },
  {
    id: 'a10',
    num: 6,
    bi: 10,
    x: 24,
    z: -74.7775164260529,
    w: 14,
    d: 30,
    floors: 9,
    side: 'e',
    color: [0.68, 0.69, 0.7],
    accent: [0.34, 0.5, 0.6],
    style: 'mosaico',
  },
  {
    id: 'g11',
    num: 0,
    bi: 11,
    x: 122,
    z: -70,
    w: 4,
    d: 36,
    floors: 0,
    side: 'w',
    color: [0.45, 0.42, 0.38],
    garage: true,
    accent: [0.66, 0.42, 0.28],
  },
  // isolato di sud-est
  {
    id: 'a12',
    num: 10,
    bi: 12,
    x: 65.60200642049313,
    z: 24,
    w: 54,
    d: 12,
    floors: 5,
    side: 's',
    color: [0.66, 0.5, 0.38],
    open: 1,
    accent: [0.72, 0.58, 0.3],
    style: 'mattoni',
  },
  {
    id: 'a13',
    num: 11,
    bi: 13,
    x: 70.14528513140976,
    z: 119,
    w: 60,
    d: 12,
    floors: 5,
    side: 's',
    color: [0.62, 0.66, 0.7],
    open: 1,
    accent: [0.34, 0.5, 0.6],
    style: 'mosaico',
  },
  {
    id: 'a14',
    num: 12,
    bi: 14,
    x: 24,
    z: 66.08149886503816,
    w: 14,
    d: 30,
    floors: 9,
    side: 'e',
    color: [0.76, 0.7, 0.62],
    accent: [0.66, 0.42, 0.28],
    style: 'fasce',
  },
  {
    id: 'g15',
    num: 0,
    bi: 15,
    x: 122,
    z: 70,
    w: 4,
    d: 36,
    floors: 0,
    side: 'w',
    color: [0.45, 0.42, 0.38],
    garage: true,
    accent: [0.42, 0.54, 0.4],
  },
];

for (const b of BUILDINGS)
  if (b.yaw && (b.open !== undefined || b.base))
    throw new Error(`il palazzo ${b.id} si apre o è la base: non si può girare`);

/** il verso del palazzo, in radianti e col segno della pianta (orario visto dall'alto) */
const yawRad = (b: { yaw?: number }) => ((b.yaw ?? 0) * Math.PI) / 180;
/**
 * Porta il punto (x, z) del mondo nel sistema del palazzo: centro in zero, lati lungo gli assi
 * (`w` lungo x, `d` lungo z). L'unica: chi deve sapere se un punto è dentro o vicino a un palazzo
 * passa da qui. In Three.js il palazzo ha `rotation.y = -yaw`.
 */
export function buildingLocal(b: { x: number; z: number; yaw?: number }, x: number, z: number) {
  const dx = x - b.x;
  const dz = z - b.z;
  if (!b.yaw) return [dx, dz] as const;
  const a = yawRad(b);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [dx * c + dz * s, -dx * s + dz * c] as const;
}
/** il contrario di buildingLocal: dal sistema del palazzo al mondo */
export function buildingWorld(b: { x: number; z: number; yaw?: number }, lx: number, lz: number) {
  if (!b.yaw) return [b.x + lx, b.z + lz] as const;
  const a = yawRad(b);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [b.x + lx * c - lz * s, b.z + lx * s + lz * c] as const;
}

/**
 * quanti numeri del seme della città tirava la vecchia pianta a caso: vanno buttati lo stesso, perché
 * buildCity usa lo stesso flusso dopo, per strade, palazzi e cortili
 */
const LAYOUT_DRAWS = 30;

/** I palazzi, copie da usare per costruire: chi le cambia non tocca i dati. */
export function layout(rnd: () => number): Building[] {
  for (let i = 0; i < LAYOUT_DRAWS; i++) rnd();
  return BUILDINGS.map((b) => structuredClone(b) as Building);
}

/** quanti palazzi sono aperti ogni notte */
const OPEN_COUNT = 3;
/**
 * In quali palazzi si entra stanotte (numeri interni `bi`): a caso dal seme della notte, uguali per
 * tutti. Gli altri hanno il portone chiuso.
 */
export function openTonight(buildings: { bi: number; canOpen: boolean }[], seed: number): number[] {
  const rnd = mulberry32(hashSeed(seed, 'portoni'));
  const pool = buildings.flatMap((b) => (b.canOpen ? [b.bi] : []));
  const out: number[] = [];
  while (out.length < OPEN_COUNT && pool.length)
    out.push(...pool.splice(Math.floor(rnd() * pool.length), 1));
  return out.sort((a, b) => a - b);
}

const NUMBERS = new Map(BUILDINGS.map((b) => [b.bi, b.num]));
/**
 * Il numero scritto sul palazzo col numero interno `bi` (lo stesso degli id degli appartamenti), dai
 * dati in BUILDINGS: lo usano anche cartelli, mappa e soffiate. 0 per i garage e per chi non c'è.
 */
export const buildingNumber = (bi: number) => NUMBERS.get(bi) ?? 0;
/** il numero dipinto sulla porta: due per piano, a partire dal piano terra */
export const doorNumber = (floor: number, side: number) => floor * 2 + (side < 0 ? 1 : 2);

/** Facce del palazzo: normale e lunghezza del lato. */
export function faces(b: Building) {
  return [
    { side: 's' as Side, nx: 0, nz: 1, len: b.w },
    { side: 'n' as Side, nx: 0, nz: -1, len: b.w },
    { side: 'e' as Side, nx: 1, nz: 0, len: b.d },
    { side: 'w' as Side, nx: -1, nz: 0, len: b.d },
  ];
}

export function entrances(len: number) {
  const n = Math.max(1, Math.floor(len / 15));
  return Array.from({ length: n }, (_, i) => -len / 2 + len / n / 2 + (i * len) / n);
}
