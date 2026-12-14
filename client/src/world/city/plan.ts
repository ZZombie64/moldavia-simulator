import { CITY_SEED, hashSeed, mulberry32 } from '@game/shared';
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
const STYLES: FacadeStyle[] = ['mosaico', 'fasce', 'pannelli', 'mattoni'];
const ACCENTS: RGB[] = [
  [0.34, 0.5, 0.6],
  [0.66, 0.42, 0.28],
  [0.42, 0.54, 0.4],
  [0.72, 0.58, 0.3],
];
const BRICK: RGB[] = [
  [0.6, 0.38, 0.29],
  [0.66, 0.5, 0.38],
];

/** Garage della banda al piano terra, fra x0 e x1 (locali), con la porta sul cortile in `door`. */
export interface BaseSpan {
  x0: number;
  x1: number;
  door: number;
}

export interface Building extends Bldg {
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

export function layout(rnd: () => number): Building[] {
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const out: Building[] = [];
  for (const cx of BLOCKS)
    for (const cz of BLOCKS) {
      const start = cx < 0 && cz > 0; // isolato di partenza
      out.push({
        x: cx + (start ? 0 : (rnd() - 0.5) * 12),
        z: cz - 46,
        w: start ? 60 : pick([54, 60, 66]),
        d: 12,
        floors: 5,
        side: 's',
        color: pick(PANEL),
        // i palazzi che possono aprirsi hanno la scala sul secondo ingresso; nell'isolato della banda
        // nessuno: non si ruba ai vicini di casa, si attraversa la strada
        open: start ? undefined : 1,
        base: start ? { x0: -30, x1: -21, door: -25.5 } : undefined,
      });
      const tall = rnd() < 0.5;
      out.push({
        x: cx + (rnd() - 0.5) * 12,
        z: cz + 55 - 6,
        w: tall ? 42 : 60,
        d: 12, // le piante delle case (apartmentPlans.ts) sono disegnate per questa profondità
        floors: tall ? 9 : 5,
        // questi danno sul viale: la scala vera sta sempre sul lato sud
        side: start ? 'n' : 's',
        color: pick(PANEL),
        open: start ? undefined : 1,
      });
      const east = rnd() < 0.5;
      out.push({
        x: cx + (east ? 46 : -46),
        z: cz,
        w: 14,
        d: 30,
        floors: 9,
        side: east ? 'w' : 'e',
        color: pick(PANEL),
      });
      out.push({
        x: cx + (east ? -52 : 52),
        z: cz,
        w: 4,
        d: 36,
        floors: 0,
        side: east ? 'e' : 'w',
        color: [0.45, 0.42, 0.38],
        garage: true,
      });
    }
  // stile e colori: un flusso a parte, e a rotazione, così due palazzi vicini non sono mai uguali
  const rs = mulberry32(hashSeed(CITY_SEED, 'facciate'));
  out.forEach((b, i) => {
    const block = Math.floor(i / 4);
    b.accent = ACCENTS[(i + block) % ACCENTS.length]!;
    if (b.garage) return;
    b.style = STYLES[((i % 4) + block) % STYLES.length]!;
    if (b.style === 'mattoni') b.color = BRICK[Math.floor(rs() * BRICK.length)]!;
    // i palazzi sui fianchi del cortile non stanno tutti allineati al centro
    if (b.side === 'e' || b.side === 'w') b.z += (rs() - 0.5) * 14;
  });
  return out;
}

/** quanti palazzi sono aperti ogni notte */
const OPEN_COUNT = 3;
/**
 * In quali palazzi si entra stanotte (indici di layout()): a caso dal seme della notte, uguali per
 * tutti. Gli altri hanno il portone chiuso.
 */
export function openTonight(buildings: { canOpen: boolean }[], seed: number): number[] {
  const rnd = mulberry32(hashSeed(seed, 'portoni'));
  const pool = buildings.flatMap((b, i) => (b.canOpen ? [i] : []));
  const out: number[] = [];
  while (out.length < OPEN_COUNT && pool.length)
    out.push(...pool.splice(Math.floor(rnd() * pool.length), 1));
  return out.sort((a, b) => a - b);
}

/** gli isolati nell'ordine di layout(), messi nell'ordine in cui si legge la mappa (da nord-ovest) */
const READING = [0, 2, 1, 3];
/**
 * Il numero scritto sul palazzo e sulla mappa, da 1 a 12 (i garage in fila non ne hanno): di isolato in
 * isolato come si legge una pagina, e nell'isolato prima quello a nord. `bi` è l'indice in layout(), lo
 * stesso degli id degli appartamenti.
 */
export const buildingNumber = (bi: number) => READING[Math.floor(bi / 4)]! * 3 + (bi % 4) + 1;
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
