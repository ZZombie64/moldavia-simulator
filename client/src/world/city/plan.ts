import {
  CLOTHES_ID,
  CLOTHES_SHOP,
  MARKET,
  MARKET_ID,
  OPEN_BLOCKS,
  VILLA_BUILDINGS,
} from '@game/shared';
import type { RGB } from '../../render/clay';
import raw from './pianta.json';
import { Line, RoadNet, type P2, type Road } from './roads';
import type { Bldg } from './stairwell';

// La pianta del quartiere: misure, strade, palazzi, luoghi. Solo numeri, niente geometria. Le posizioni
// stanno in pianta.json: per spostare qualcosa si cambia lì e si lancia `node scripts/pianta-citta.mjs`,
// che controlla la pianta e la ridisegna.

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
  /** nome nei dati, quello di pianta.json: `a<bi>` i palazzi che si aprono, `base` quello della banda */
  id: string;
  /** il numero scritto sui muri e sulla mappa; 0 per chi non ne ha (garage, negozi, casette) */
  num: number;
  /**
   * numero interno, fisso: da qui gli id degli appartamenti (`a0-2-L`), quindi bottino, piante,
   * serrature e sigilli salvati. Non è la posizione nell'elenco: non cambiarlo mai a un palazzo
   */
  bi: number;
  /**
   * di quanto è girato, in gradi come in pianta.json: positivo = orario visto dall'alto.
   * Chi ha un interno (i palazzi che si aprono, la base, i negozi) non si gira mai
   */
  yaw?: number;
  side: Side;
  garage?: boolean;
  /** non è un palazzo: lo costruisce world/city/small.ts */
  small?: 'negozio' | 'speciale' | 'casetta';
  /** la quota di terra della villetta, sulla collina di Navi (nel quartiere zero) */
  y?: number;
  /** quante porte ha un negozio, e come si chiama il posto */
  doors?: number;
  name?: string;
  /** com'è la facciata: vedi world/city/building.ts */
  style?: FacadeStyle;
  /** colore delle fasce, del tetto, dei dettagli */
  accent?: RGB;
  /** indice dell'ingresso con la scala percorribile, nei palazzi che certe notti sono aperti (openTonight) */
  open?: number;
  /** garage della banda (solo nel palazzo di partenza) */
  base?: BaseSpan;
  /** il tipo di scala, dalla pianta (docs/design.md, «Tipi di scala»); solo il 19 non ce l'ha: chiocciola e ascensore */
  stair?: StairKind;
}
/** i tipi di scala [decisi da Phil]: uno per palazzo, fisso nella pianta */
export type StairKind = 'portinaia' | 'crollata' | 'ballatoio' | 'pozzo' | 'passante' | 'portuali';

export const PANEL: RGB[] = [
  [0.74, 0.72, 0.66],
  [0.68, 0.69, 0.7],
  [0.8, 0.76, 0.68],
  [0.62, 0.66, 0.7],
  [0.76, 0.7, 0.62],
];
export const DIRT: RGB = [0.42, 0.34, 0.24];
export const ASPHALT: RGB = [0.2, 0.2, 0.21];
export const SIDEWALK: RGB = [0.48, 0.47, 0.44];

/** come è scritta pianta.json */
interface Pianta {
  half: number;
  strade: { id: string; w: number; marciapiede: number; terra?: boolean; p: P2[] }[];
  stradine: { id: string; w: number; terra?: boolean; p: P2[] }[];
  edifici: {
    id: string;
    num?: number;
    tipo: 'base' | 'apribile' | 'chiuso' | 'torre' | 'negozio' | 'speciale' | 'box' | 'casetta';
    nome?: string;
    x: number;
    z: number;
    w: number;
    d: number;
    piani: number;
    lato: Side;
    yaw?: number;
    /** dove sta il portone lungo la facciata, dal centro */
    porta?: number;
    /** che scala ha (docs/design.md, «Tipi di scala»); solo il 19 non lo dice */
    scala?: StairKind;
    porte?: number;
  }[];
  luoghi: { nome: string; x: number; z: number; w: number; d: number; tipo: PlaceKind }[];
  linee: { nome: string; tipo: 'acqua' | 'tubi' | 'sentiero'; w: number; p: P2[] }[];
}
export type PlaceKind = 'piazza' | 'cortile' | 'alberi' | 'campo' | 'cantiere' | 'spiaggia';
const PIANTA = raw as unknown as Pianta;

/** mezzo lato del quartiere */
export const HALF = PIANTA.half;
/** Le strade e le stradine: chi ci guida, ci cammina o le segna sulla mappa le chiede a `roadNet`. */
const ROADS: Road[] = [
  ...PIANTA.strade.map((r) => ({
    id: r.id,
    p: r.p,
    w: r.w,
    walk: r.marciapiede,
    dirt: r.terra,
    trolley: r.id === 'viale',
  })),
  ...PIANTA.stradine.map((r) => ({ id: r.id, p: r.p, w: r.w, walk: 0, dirt: r.terra, lane: true })),
];
export const roadNet = new RoadNet(ROADS, HALF);
/**
 * I giri del traffico di passaggio: da un'uscita a un'altra, toccando questi punti della rete. Così
 * ogni strada grande ha qualcuno che ci passa; le stradine no.
 */
const [WEST, EAST, NORTH, SOUTH]: P2[] = [
  [-190, -26],
  [190, -58],
  [-40, -190],
  [-14, 190],
];
export const TRAFFIC: P2[][] = [
  [NORTH!, SOUTH!],
  [WEST!, [-120, 108], SOUTH!],
  [NORTH!, [30, -128], EAST!],
  [EAST!, [112, 10], SOUTH!],
];

/** Piazze, cortili, campi: rettangoli piani e senza alberi a caso. */
export const PLACES = PIANTA.luoghi.map((l) => ({ ...l, name: l.nome, kind: l.tipo }));
const line = (kind: string) =>
  PIANTA.linee.filter((l) => l.tipo === kind).map((l) => new Line(l.p));
/** il fosso a sud, le scorciatoie consumate da chi passa a piedi, i tubi del riscaldamento */
export const DITCH = line('acqua')[0]!;
export const PATHS = line('sentiero');
export const PIPES = line('tubi')[0]!;

/** Come sono fatti i palazzi: il resto (dove, quanto grandi) è in pianta.json. */
type Look = Pick<Building, 'bi' | 'color' | 'accent' | 'style'>;
const BLUE: RGB = [0.34, 0.5, 0.6],
  RUST: RGB = [0.66, 0.42, 0.28],
  GREEN: RGB = [0.42, 0.54, 0.4],
  OCHRE: RGB = [0.72, 0.58, 0.3];
const BRICK: RGB = [0.6, 0.38, 0.29],
  CLAY: RGB = [0.66, 0.5, 0.38];
// a12, c8 e c11 sono quelli col ballatoio: intonaco ocra, rosa vecchio e verdino [proposta]
const LOOKS: Record<string, Look> = {
  base: { bi: 4, color: PANEL[0]!, accent: RUST, style: 'fasce' },
  // tutti si aprono certe notti, tranne la base, il 12 (c7, col garage del vicino) e il 13 (c9, la torre): `bi`
  // non cambia mai, da lì escono gli id degli appartamenti
  a0: { bi: 0, color: PANEL[4]!, accent: BLUE, style: 'mosaico' },
  a1: { bi: 1, color: PANEL[1]!, accent: RUST, style: 'fasce' },
  a8: { bi: 8, color: PANEL[4]!, accent: GREEN, style: 'pannelli' },
  a9: { bi: 9, color: BRICK, accent: OCHRE, style: 'mattoni' },
  a12: { bi: 12, color: [0.72, 0.58, 0.34], accent: OCHRE, style: 'mattoni' },
  a13: { bi: 13, color: PANEL[3]!, accent: BLUE, style: 'mosaico' },
  c1: { bi: 20, color: CLAY, accent: OCHRE, style: 'mattoni' },
  c2: { bi: 21, color: PANEL[2]!, accent: GREEN, style: 'fasce' },
  c3: { bi: 22, color: PANEL[3]!, accent: BLUE, style: 'pannelli' },
  c4: { bi: 23, color: PANEL[0]!, accent: RUST, style: 'fasce' },
  c5: { bi: 24, color: PANEL[1]!, accent: OCHRE, style: 'pannelli' },
  c6: { bi: 25, color: PANEL[2]!, accent: RUST, style: 'mosaico' },
  c7: { bi: 26, color: PANEL[4]!, accent: GREEN, style: 'pannelli' },
  c8: { bi: 27, color: [0.63, 0.5, 0.43], accent: OCHRE, style: 'mattoni' },
  c9: { bi: 28, color: PANEL[1]!, accent: BLUE, style: 'mosaico' },
  c10: { bi: 29, color: PANEL[2]!, accent: GREEN, style: 'pannelli' },
  c11: { bi: 30, color: [0.5, 0.6, 0.52], accent: OCHRE, style: 'mattoni' },
  c12: { bi: 31, color: PANEL[3]!, accent: RUST, style: 'fasce' },
};
/** da qui in su i numeri interni di chi non ha appartamenti: box, negozi, casette */
const OTHER_BI = 100;
const SHED: RGB = [0.45, 0.42, 0.38];

/**
 * Gli edifici del quartiere. Quelli `apribile` in pianta.json (tutti i palazzi tranne la base, il 12 e il 13)
 * hanno la scala vera e certe notti si aprono (openTonight): le piante delle case (apartmentPlans.ts) sono
 * disegnate per palazzi profondi 12 m, con le scale a sud.
 * Nel palazzo della banda nessuno si apre: non si ruba ai vicini di casa, si attraversa la strada.
 */
export const BUILDINGS: readonly Building[] = PIANTA.edifici.map((e, i) => {
  const look = LOOKS[e.id] ?? { bi: OTHER_BI + i, color: SHED };
  const b: Building = {
    id: e.id,
    num: e.num ?? 0,
    x: e.x,
    z: e.z,
    w: e.w,
    d: e.d,
    floors: e.piani,
    side: e.lato,
    ...look,
  };
  if (e.yaw) b.yaw = e.yaw;
  if (e.nome) b.name = e.nome;
  if (e.porte) b.doors = e.porte;
  if (e.scala) b.stair = e.scala;
  if (e.tipo === 'box') b.garage = true;
  else if (e.tipo === 'negozio' || e.tipo === 'speciale' || e.tipo === 'casetta') b.small = e.tipo;
  else if (!LOOKS[e.id]) throw new Error(`manca l'aspetto del palazzo ${e.id} (LOOKS)`);
  if (e.tipo === 'base') b.base = { x0: -30, x1: -21, door: e.porta! };
  if (e.tipo === 'apribile') {
    const doors = entrances(e.w);
    // senza `porta` la scala vera è quella di mezzo
    b.open = doors.findIndex((d) => Math.abs(d - (e.porta ?? 0)) < 0.1);
    if (b.open < 0) throw new Error(`il palazzo ${e.id} non ha un portone a ${e.porta}`);
  }
  return b;
});

for (const b of BUILDINGS)
  if (b.yaw && (b.open !== undefined || b.base || b.small === 'negozio'))
    throw new Error(`${b.id} ha un interno: non si può girare`);
// lo Sputnik ha il bancone, e il server sa dov'è solo da shared/src/market.ts
const sputnik = BUILDINGS.find((b) => b.id === MARKET_ID);
if (!sputnik || (['x', 'z', 'w', 'd'] as const).some((k) => sputnik[k] !== MARKET[k]))
  throw new Error(`lo Sputnik in pianta.json non è dove dice MARKET (shared/src/market.ts)`);
// anche il negozio di vestiti: il server sa dov'è solo da shared/src/clothesShop.ts
const clothes = BUILDINGS.find((b) => b.id === CLOTHES_ID);
if (!clothes || (['x', 'z', 'w', 'd'] as const).some((k) => clothes[k] !== CLOTHES_SHOP[k]))
  throw new Error(
    `il negozio di vestiti in pianta.json non è dove dice CLOTHES_SHOP (shared/src/clothesShop.ts)`,
  );

// i palazzi con la scala vera: il server (le richieste di Filipp, wish.ts) li conosce solo da OPEN_BLOCKS
const blocks = BUILDINGS.filter((b) => b.open !== undefined).map((b) => [b.bi, b.floors]);
if (blocks.join() !== OPEN_BLOCKS.join())
  throw new Error(
    `i palazzi che si aprono in pianta.json (${JSON.stringify(blocks)}) non sono quelli di OPEN_BLOCKS (shared/src/items.ts)`,
  );
// le casette: il server (la festa di nozze, partyVilla) le conosce solo da VILLA_BUILDINGS in shared/src/items.ts
const casette = BUILDINGS.filter((b) => b.small === 'casetta').map((b) => b.bi);
if (casette.join() !== VILLA_BUILDINGS.join())
  throw new Error(
    `le casette in pianta.json (${casette.join()}) non sono quelle di VILLA_BUILDINGS (shared/src/items.ts)`,
  );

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

/** Gli edifici, copie da usare per costruire: chi le cambia non tocca i dati. */
export const layout = (): Building[] => BUILDINGS.map((b) => structuredClone(b) as Building);

const NUMBERS = new Map(BUILDINGS.map((b) => [b.bi, b.num]));
/**
 * Il numero scritto sul palazzo col numero interno `bi` (lo stesso degli id degli appartamenti), dai
 * dati in BUILDINGS: lo usano anche cartelli, mappa e soffiate. 0 per i garage e per chi non c'è.
 */
/** i numeri dei palazzi fuori dalla pianta (Navi, world/navi/layout.ts): li segna chi li costruisce */
export const EXTRA_NUMBERS = new Map<number, number>();
export const buildingNumber = (bi: number) => NUMBERS.get(bi) ?? EXTRA_NUMBERS.get(bi) ?? 0;
/** il numero dipinto sulla porta: due per piano, a partire dal piano terra */
export const doorNumber = (floor: number, side: number) => floor * 2 + (side < 0 ? 1 : 2);

/** i vetri dipinti sulle facciate, per palazzo: li segna chi li costruisce (building.ts), ci si affaccia npc/wakers.ts */
export interface Pane {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  floor: number;
}
export const PANES = new Map<number, Pane[]>();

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
