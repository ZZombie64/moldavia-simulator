import { OFFICE } from '@game/shared';
import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { lot, round, type Ground } from '../spiazzo';
import { PUBLIC } from './citta';
import {
  BOATYARD,
  LAKE_WATER,
  NAVI_BUILDINGS,
  NAVI_ROADS,
  PIERS,
  QUAY,
  SHORE_E,
  SOUTH_BANK,
  SQUARE,
} from './layout';

// L'arredo di Navi (Phil, 22 dicembre): prima fra un palazzo e l'altro c'era solo prato. Le righe sulle strade e gli
// alberi lungo i marciapiedi; la piazza col monumento (era nella cartina di Davide), la fontana e il chiosco del vino;
// il lungolago con la balaustra; la merce e le gru sulla banchina; i cortili dei blocchi coi giochi; i giardini delle
// case basse. I modelli sono in assets/catalog/navi/arredo.ts. Niente qui si muove, e il caso viene da un generatore
// suo: è uguale per tutti e il resto della città non si sposta.

type Opts = Parameters<typeof stampAsset>[6];
type Put = (id: string, x: number, z: number, yaw?: number, o?: Opts) => void;

const N = Math.PI / 2,
  S = -Math.PI / 2,
  E = 0,
  W = Math.PI;

const CREAM: RGB = [0.75, 0.72, 0.6];
const PATCH: RGB = [0.16, 0.16, 0.17];
const PAVING: RGB = [0.56, 0.54, 0.5];
const SLAB: RGB = [0.63, 0.6, 0.54];
const BRICK: RGB = [0.5, 0.33, 0.27];
const GRAVEL: RGB = [0.44, 0.4, 0.33];
const RAIL: RGB = [0.3, 0.27, 0.25];
const RUBBER: RGB = [0.5, 0.3, 0.2];
const SAND: RGB = [0.5, 0.43, 0.3];

/** la stele all'ingresso, sul prato fra la strada del ponte e la piazza */
const STELE: [number, number] = [331, -46.7];

/** gli strati piatti, dal basso: distanti abbastanza da non sfarfallare fra loro (l'asfalto finisce a 0,04) */
const LOW = 0.03,
  MID = 0.055,
  TOP = 0.07;

/** i vialetti di cemento davanti ai portoni dei blocchi, fino al marciapiede della strada di mezzo (o del molo) */
const DOOR_PATHS: [number, number, number, number][] = [
  [354, 404.2, -92.6, -90.6],
  [354, 404.2, -132.6, -130.6],
  [415.8, 458, -92.6, -90.6],
  [415.8, 458, -132.6, -130.6],
  [415.8, 462, 12.6, 14.6],
  [415.8, 462, 52.6, 54.6],
  [327.3, 404.2, 95, 97],
  [415.8, 466, 95, 97],
  [415.8, 465, -192.6, -190.6],
  [383, 404.2, -162.6, -160.6],
];
/** dove non crescono né alberi né erbacce: cortili, campetto, giardini, stradine */
const KEPT: [number, number, number, number][] = [
  ...DOOR_PATHS,
  [350, 389, -128, -110],
  [421, 460, -128, -110],
  [422, 462, 32, 52],
  [327, 406, 12, 97],
  [350, 384, -166, -155],
  [424, 460, -166, -157],
  [348, 374, -200, -190],
  [423, 466, -222, -210],
  // i posti di prati.ts
  [424, 465, 70, 94],
  [424, 465, -189, -182],
  [420, 463, -17, -8],
  [334, 376, -232, -223],
];

/** di cosa è fatto ogni colore: il resto sono righe dipinte */
const MADE = new Map<RGB, Ground>([
  [PAVING, 'cemento'],
  [SLAB, 'lastre'],
  [BRICK, 'cemento'],
  [GRAVEL, 'terra'],
  [SAND, 'terra'],
  [RUBBER, 'asfalto'],
  [PATCH, 'asfalto'],
]);
const flat = (ctx: BuildContext, x0: number, x1: number, z0: number, z1: number, c: RGB, y = LOW) =>
  lot(ctx.decal, [x0, x1, z0, z1], y + 0.005, c, MADE.get(c) ?? 'riga');

const disc = (ctx: BuildContext, x: number, z: number, r: number, c: RGB, y: number) =>
  round(ctx.decal, x, z, r, y + 0.005, c, MADE.get(c));

export function buildFurniture(ctx: BuildContext, rnd: () => number, trees: [number, number][]) {
  const put: Put = (id, x, z, yaw = 0, o = {}) =>
    stampAsset(ctx, id, x, ctx.heightAt(x, z), z, yaw, { rnd, ...o });
  roadMarks(ctx, rnd);
  square(ctx, put);
  lakeside(ctx, put, rnd);
  harbour(ctx, put, rnd);
  blockYards(ctx, put);
  gardens(ctx, put, rnd, trees);
  trees.push(STELE);
  streetTrees(put, rnd, trees);
  meadows(put, rnd, trees);
}

/** la mezzeria, le strisce agli incroci e i rattoppi dell'asfalto */
function roadMarks(ctx: BuildContext, rnd: () => number) {
  for (const r of NAVI_ROADS) {
    const cross = NAVI_ROADS.filter(
      (o) =>
        o.axis !== r.axis &&
        r.at >= o.from - 1 &&
        r.at <= o.to + 1 &&
        o.at >= r.from &&
        o.at <= r.to,
    );
    const clear = (s: number, m: number) => cross.every((o) => Math.abs(s - o.at) > o.w / 2 + m);
    /** un rettangolo lungo la strada: da s0 a s1, da t0 a t1 di traverso */
    const mark = (s0: number, s1: number, t0: number, t1: number, c: RGB, y: number) =>
      r.axis === 'x'
        ? flat(ctx, s0, s1, r.at + t0, r.at + t1, c, y)
        : flat(ctx, r.at + t0, r.at + t1, s0, s1, c, y);
    // in fondo ci sono i posti di blocco: la riga si ferma prima
    for (let s = r.from + 3; s < r.to - 16; s += 6) {
      if (clear(s, 6)) mark(s - 1.25, s + 1.25, -0.08, 0.08, CREAM, MID);
      if (rnd() < 0.22 && clear(s + 3, 4)) {
        const t = (rnd() - 0.5) * (r.w - 3);
        const [l, w] = [0.6 + rnd(), 0.4 + rnd() * 0.5];
        mark(s + 3 - l, s + 3 + l, t - w, t + w, PATCH, MID);
      }
    }
    for (const o of cross)
      for (const side of [-1, 1]) {
        const s = o.at + side * (o.w / 2 + (o.walk ?? 1.8) + 1.6);
        if (s < r.from + 3 || s > r.to - 3) continue;
        for (let t = -r.w / 2 + 0.7; t < r.w / 2 - 0.4; t += 1.15)
          mark(s - 1.4, s + 1.4, t - 0.28, t + 0.28, CREAM, TOP);
      }
  }
}

/** la piazza: il disegno delle lastre, il monumento, la fontana a est, il chiosco coi tavolini a ovest */
function square(ctx: BuildContext, put: Put) {
  const { x0, x1, z0, z1 } = SQUARE;
  const mx = (x0 + x1) / 2,
    mz = (z0 + z1) / 2;
  const fx = mx + 18,
    kx = mx - 20;
  // la fascia di mattoni attorno e i due viali in croce
  for (const [a, b, c, d] of [
    [x0 + 1, x1 - 1, z0 + 1, z0 + 1.6],
    [x0 + 1, x1 - 1, z1 - 1.6, z1 - 1],
    [x0 + 1, x0 + 1.6, z0 + 1.6, z1 - 1.6],
    [x1 - 1.6, x1 - 1, z0 + 1.6, z1 - 1.6],
  ] as const)
    flat(ctx, a, b, c, d, BRICK, MID);
  flat(ctx, x0 + 1.6, x1 - 1.6, mz - 1.8, mz + 1.8, SLAB, MID);
  flat(ctx, mx - 2, mx + 2, z0 + 1.6, mz - 1.8, SLAB, MID);
  flat(ctx, mx - 2, mx + 2, mz + 1.8, z1 - 1.6, SLAB, MID);
  disc(ctx, mx, mz, 8, BRICK, TOP);
  disc(ctx, mx, mz, 7.2, SLAB, TOP + 0.015);
  disc(ctx, fx, mz, 5.6, BRICK, TOP);
  disc(ctx, fx, mz, 5, SLAB, TOP + 0.015);

  // l'operaio guarda la strada del ponte e il municipio
  put('monumento-operaio', mx, mz, N);
  for (const s of [-1, 1]) put('aiuola-rose', mx + s * 5, mz, 0);
  put('aiuola-rose', mx, mz + 5, N);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) put('lampione-piazza', mx + sx * 6.6, mz + sz * 6.6, N);
  put('fontana-navi', fx, mz);
  for (const [dx, dz, yaw] of [
    [0, -7.2, S],
    [0, 7.2, N],
    [7.6, 0, W],
  ] as const)
    put('panchina', fx + dx, mz + dz, yaw);
  for (const s of [-1, 1]) put('lampione-piazza', fx + 7.2, mz + s * 6, 0);

  // il chiosco del vino, i tavolini davanti
  put('chiosco-botte', kx - 5, mz, E);
  for (const [dx, dz] of [
    [0.6, -3.4],
    [0.6, 3.4],
    [4.4, -4.6],
    [4.4, 4.6],
  ] as const)
    put('tavolino-ombrellone', kx + dx, mz + dz, dx + dz);
  put('lampione-piazza', kx - 3, mz - 7.5, 0);
  put('lampione-piazza', kx - 3, mz + 7.5, 0);
  put('bacheca-manifesti', x0 + 3, mz + 9, E);
  put('colonna-manifesti', x1 - 4, mz + 9);

  // i tigli a nord e a sud, le siepi e le fioriere sul bordo, coi passaggi liberi
  for (const dx of [-16, -8, 8, 16]) put('albero', mx + dx, z1 - 3.4, dx, { variant: 'tiglio' });
  for (let x = x0 + 3; x < x1 - 2; x += 2)
    if (Math.abs(x - mx) > 4.5) put('siepe', x, z1 - 1.3, 0, { variant: 'potata' });
  for (let z = z0 + 10; z < z1 - 2; z += 2)
    for (const x of [x0 + 1.3, x1 - 1.3])
      if (Math.abs(z - mz) > 4) put('siepe', x, z, N, { variant: 'potata' });
  for (const dx of [-24, -11.5, -5, 5, 11.5]) put('fioriera-cemento', mx + dx, z0 + 1.3);
  for (const s of [-1, 1]) put('cestino', mx + s * 11, mz + 12);

  // davanti agli edifici sulla strada del ponte
  for (const x of [358, 364, 380, 386]) put('fioriera-cemento', x, -68.6);
  for (const x of [361, 383]) put('lampione-piazza', x, -68.6, N);
  for (const x of [421, 435]) put('fioriera-cemento', x, -68.2);
  put('bacheca-manifesti', 404, 14, E);
  put('fioriera-cemento', 403.6, -113.2);
}

/** la riva a sud del ponte: la stele per chi arriva, la balaustra, i lampioni a globi, le panchine, le canne */
function lakeside(ctx: BuildContext, put: Put, rnd: () => number) {
  // oltre la strada del molo: più vicino al ponte la copriva il pilone del levatoio
  put('stele-navi', STELE[0], STELE[1], W);
  put('fioriera-cemento', STELE[0], STELE[1] + 4.2);
  const from = SOUTH_BANK + 9.5,
    to = BOATYARD.z - BOATYARD.hz - 3;
  const X = 311.4;
  // il lungolago fra la balaustra e il marciapiede, e i passi verso i pontili
  flat(ctx, X, 316.8, from, to, SLAB);
  for (let z = from + 1.5; z + 1.5 <= to; z += 3) {
    if (PIERS.some((p) => Math.abs(z - p) < 2.9)) continue;
    put('balaustra', X, z, 0);
  }
  for (let z = from + 5, i = 0; z < to - 2; z += 7.5, i++) {
    if (PIERS.some((p) => Math.abs(z - p) < 3)) continue;
    if (i % 2) put('panchina', X + 0.9, z, W);
    else put('lampione-piazza', X + 1, z, 0);
    if (i % 4 === 1) put('fioriera-cemento', X + 0.9, z + 2.6);
  }
  // le canne a ciuffi sul pelo dell'acqua, non davanti ai pontili
  for (let z = SOUTH_BANK + 3; z < 112; z += 1.1) {
    const boat = Math.abs(z - BOATYARD.z) < BOATYARD.hz + 1;
    if (boat || PIERS.some((p) => Math.abs(z - p) < 4.5) || Math.sin(z * 0.23) < -0.1) continue;
    const x = 301.6 + rnd() * 2.2;
    stampAsset(ctx, 'canne', x, Math.max(ctx.heightAt(x, z), LAKE_WATER - 0.7), z, rnd() * 6, {
      variant: rnd() < 0.5 ? 'ciuffo-1' : 'ciuffo-2',
    });
  }
}

/** la banchina: due gru sui binari, la merce lungo la strada, le reti dei pescatori */
function harbour(ctx: BuildContext, put: Put, rnd: () => number) {
  const X = SHORE_E + 7.5;
  for (const [z, a, b] of [
    [-95, -112, -76],
    [-204, -222, -180],
  ] as const) {
    for (const s of [-1, 1]) flat(ctx, X + s * 2.6 - 0.07, X + s * 2.6 + 0.07, a, b, RAIL, MID);
    put('gru-porto', X, z, W);
  }
  const KINDS = ['casse', 'botti', 'sacchi', 'bancali'];
  let k = 0;
  for (let z = QUAY.z1 - 12; z > QUAY.z0 + 18; z -= 6.5) {
    // ogni tanto un buco: si passa dalla strada alla banchina
    if (++k % 4 === 0) continue;
    put('merce-porto', SHORE_E + 15.4 + rnd() * 0.6, z, (rnd() - 0.5) * 0.3, {
      variant: KINDS[Math.floor(rnd() * KINDS.length)]!,
    });
  }
  put('merce-porto', X - 0.2, -84.5, 0.2, { variant: 'botti' });
  put('merce-porto', X + 0.4, -193, -0.2, { variant: 'casse' });
  put('telone-contrabbando', X, -126, 0.3);
  put('telone-contrabbando', X + 1, -171, 1.2, { variant: 'scoperto' });
  for (const z of [-153.5, -158.5]) put('reti-stese', SHORE_E + 5.5, z, 0);
  put('rete-pesca', SHORE_E + 2.6, -147.6, 0.6);
  put('ancora', SHORE_E + 5, -134, 0.7);
  put('ancora', SHORE_E + 6, -218, 2.2);
  put('cassetta-frutta', SHORE_E + 2.4, -151.6, 0.4);
  // sotto il muro dei magazzini, sul lato della città
  for (const z of [-152.5, -177.5]) put('merce-porto', 338, z, 0.1, { variant: 'bancali' });
}

/** i cortili dei blocchi: un prato coi giochi, il campetto, i panni; le biciclette davanti a dove si lavora */
function blockYards(ctx: BuildContext, put: Put) {
  /** la coppia di panchine col lampione da cortile, lungo un lato */
  const rest = (x: number, z: number, yaw: number) => {
    put('panchina', x, z, yaw);
    put('cestino', x + Math.sin(yaw) * 1.7, z + Math.cos(yaw) * 1.7);
  };
  for (const [x0, x1, z0, z1] of DOOR_PATHS) flat(ctx, x0, x1, z0, z1, PAVING);
  // fra i blocchi 1 e 2: il razzo e la giostra
  flat(ctx, 357, 387, -126.5, -112, SAND);
  put('razzo-giochi', 366, -119, E);
  put('giostra-girevole', 374, -119.5);
  put('sabbiera', 382, -116.5);
  put('altalena', 382, -123, N);
  rest(371, -112.8, S);
  rest(361, -125.8, N);
  put('lampione-cortile', 377.5, -126, N, { variant: 'palla' });
  put('stendipanni', 353.5, -119, 0);
  // fra i blocchi 3 e 4: il castello, il domino, i tappeti
  flat(ctx, 426, 446, -126, -112.5, SAND);
  put('castello-scivolo', 432, -119, E);
  put('tavolo-domino', 442, -118);
  put('altalena', 429, -124.5, N);
  rest(438, -113.3, S);
  put('lampione-cortile', 446, -125.5, N, { variant: 'cappello' });
  put('battitappeti', 451, -121, 0);
  put('stendipanni', 456, -119, 0);
  // non davanti alla serranda della banca
  put('box-lamiera', 419.5, -88.5, 0);
  // fra i blocchi 5 e 6: il campetto della fabbrica
  flat(ctx, 430, 458, 35, 49, RUBBER);
  for (const [a, b, c, d] of [
    [430.4, 457.6, 35.4, 35.52],
    [430.4, 457.6, 48.48, 48.6],
    [430.4, 430.52, 35.4, 48.6],
    [457.48, 457.6, 35.4, 48.6],
    [443.94, 444.06, 35.52, 48.48],
  ] as const)
    flat(ctx, a, b, c, d, CREAM, MID);
  disc(ctx, 444, 42, 2.4, CREAM, MID);
  disc(ctx, 444, 42, 2.25, RUBBER, TOP);
  put('porta-calcio', 430.6, 42, E);
  put('porta-calcio', 457.4, 42, W);
  for (const x of [437, 451]) put('panchina', x, 33.8, S);
  put('canestro', 444, 50.4, N);
  put('stendipanni', 424.5, 42, 0);
  put('lampione-cortile', 428.5, 34, S, { variant: 'cappello' });
  // dove si lavora e si mangia: le biciclette, il pullmino del combinat, i tavolini del circolo
  put('biciclette', 353, -161.5, N);
  put('biciclette', 357.5, -161.5, N);
  put('pullmino-fabbrica', 373, -158, E);
  put('bacheca-manifesti', 379.5, -162.8, S);
  for (const x of [352, 360, 370]) put('tavolino-ombrellone', x, -194.5, x);
  put('biciclette', 428, -161.5, N);
  for (const x of [436, 452]) put('aiuola-rose', x, -160, N);
  for (const x of [432, 456]) put('lampione-piazza', x, -159, N);
  put('biciclette', 404.4, 27, W + 0.02);
}

/** i giardini delle case basse: la staccionata del colore di casa, il vialetto, e dietro la roba di chi ci abita */
function gardens(ctx: BuildContext, put: Put, rnd: () => number, trees: [number, number][]) {
  const PAINT: RGB[] = [
    [0.92, 0.9, 0.82],
    [0.4, 0.62, 0.74],
    [0.5, 0.68, 0.46],
    [0.86, 0.7, 0.34],
  ];
  // due stradine di ghiaia fra le file, dalla strada del molo a quella di mezzo
  flat(ctx, 327.3, 404.2, 39.8, 42.8, GRAVEL);
  flat(ctx, 327.3, 404.2, 70.6, 73.2, GRAVEL);
  const treeless = (x: number, z: number, m: number) =>
    trees.every(([a, b]) => Math.hypot(a - x, b - z) > m);
  NAVI_BUILDINGS.filter((b) => b.floors === 2).forEach((b, i) => {
    const colors = { vernice: PAINT[(i * 3 + 1) % PAINT.length]! };
    const front = b.z - b.d / 2 - 4,
      lane = b.z < 40 ? 3.3 : b.z < 70 ? 42.8 : 73.2;
    const HX = 9;
    // quattordici metri lungo la strada di più sul dietro: i pezzi sono da due
    const depth = b.z > 80 ? 14 : 16;
    const back = front + depth;
    const fence = (x: number, z: number, yaw: number, variant = 'dritta') => {
      if (variant !== 'dritta' || treeless(x, z, 1.2))
        put('staccionata-bassa', x, z, yaw, { variant, colors });
    };
    for (let x = -HX + 1; x < HX; x += 2) {
      // il cancelletto davanti alla porta
      fence(b.x + x, front, N, Math.abs(x) < 0.5 ? 'cancelletto' : 'dritta');
      fence(b.x + x, back, S);
    }
    for (let z = front + 1; z < back; z += 2)
      for (const s of [-1, 1]) fence(b.x + s * HX, z, s > 0 ? E : W);
    flat(ctx, b.x - 0.8, b.x + 0.8, lane, b.z - b.d / 2, GRAVEL);
    // davanti: i fiori sotto le finestre
    for (const s of [-1, 1]) {
      put('aiuola-fiori', b.x + s * 3, front + 3.1, N);
      if (rnd() < 0.7) put('copertone-fiori', b.x + s * 1.7, front + 1);
      put('cespuglio', b.x + s * 7.4, front + 1.6, rnd() * 6, {
        variant: ['lilla', 'rosa-canina', 'tondo'][Math.floor(rnd() * 3)]!,
      });
    }
    // sui fianchi: il bidone, la legna; di là la panchina
    const side = i % 2 ? 1 : -1;
    put('bidone-pioggia', b.x + side * 7.1, b.z - 2.6, side > 0 ? E : W);
    put('catasta-legna', b.x + side * 6.9, b.z + 1.2, side > 0 ? E : W);
    put('panchina', b.x - side * 7, b.z - 1, side > 0 ? W : E);
    // dietro: chi l'orto, chi i panni, chi la pergola o le galline
    const zb = (b.z + b.d / 2 + back) / 2;
    if (depth < 16) put('stendipanni', b.x, zb, N);
    else if (i % 3 === 0)
      (put('pollaio', b.x + 5, zb, S), put('stendipanni', b.x - 4, zb + 1.2, N));
    else if (i % 3 === 1) (put('orto', b.x - 3, zb + 0.6, S), put('forno-cortile', b.x + 6, zb, W));
    else (put('pergola', b.x + 4, zb, N), put('latrina', b.x - 7.4, zb + 0.6, E));
  });
}

/** gli ingombri degli edifici (centro e mezze misure), col posto davanti alle porte */
const built = () =>
  [
    ...NAVI_BUILDINGS.map((b) => {
      // le case basse col giardino, i blocchi con le porte davanti
      const m = b.floors === 2 ? [3.5, 5.5] : [3, 5.5];
      return [b.x, b.z, b.w / 2 + m[0]!, b.d / 2 + m[1]!];
    }),
    ...PUBLIC.map((b) => [b.x, b.z, b.w / 2 + 3, b.d / 2 + 5.5]),
    [OFFICE.x, OFFICE.z, OFFICE.hx + 2.5, OFFICE.hz + 5],
    [(SQUARE.x0 + SQUARE.x1) / 2, (SQUARE.z0 + SQUARE.z1) / 2, 31.5, 20.5],
  ] as [number, number, number, number][];

/** i prati che restano: qualche albero, cespugli ed erba alta, a caso dove non c'è altro */
function meadows(put: Put, rnd: () => number, trees: [number, number][]) {
  const boxes = built();
  const free = (x: number, z: number, m: number) =>
    boxes.every(([bx, bz, hx, hz]) => Math.abs(x - bx) > hx + m || Math.abs(z - bz) > hz + m) &&
    KEPT.every(([a, b, c, d]) => x < a - m || x > b + m || z < c - m || z > d + m) &&
    NAVI_ROADS.every(
      (r) => Math.abs((r.axis === 'x' ? z : x) - r.at) > r.w / 2 + (r.walk ?? 1.8) + m,
    ) &&
    trees.every(([a, b]) => Math.hypot(a - x, b - z) > m + 1);
  for (let i = 0; i < 700; i++) {
    const x = 330 + rnd() * 134,
      z = -228 + rnd() * 338,
      what = rnd(),
      yaw = rnd() * 6;
    if (what < 0.12) {
      if (!free(x, z, 3)) continue;
      put('albero', x, z, yaw, { variant: ['tiglio', 'pioppo', 'betulla', 'tondo'][i % 4]! });
      trees.push([x, z]);
    } else if (what < 0.38) {
      if (!free(x, z, 1.4)) continue;
      put('cespuglio', x, z, yaw, {
        variant: ['tondo', 'spelacchiato', 'lilla', 'rosa-canina'][i % 4]!,
      });
      trees.push([x, z]);
    } else if (free(x, z, 0.4)) put('erba-alta', x, z, yaw, { variant: `ciuffo-${1 + (i % 3)}` });
  }
}

/** gli alberi lungo i marciapiedi, sul prato appena oltre, dove non c'è altro */
function streetTrees(put: Put, rnd: () => number, trees: [number, number][]) {
  const boxes = built();
  for (const r of NAVI_ROADS) {
    const d = r.w / 2 + (r.walk ?? 1.8) + 1.5;
    for (let s = r.from + 20; s < r.to - 20; s += 12)
      for (const side of [-1, 1]) {
        // verso l'acqua ci sono la banchina e il lungolago
        if (r.at === 322 && side < 0) continue;
        const [x, z] = r.axis === 'x' ? [s, r.at + side * d] : [r.at + side * d, s];
        const busy =
          rnd() < 0.2 ||
          boxes.some(([bx, bz, hx, hz]) => Math.abs(x - bx) < hx && Math.abs(z - bz) < hz) ||
          NAVI_ROADS.some(
            (o) => o !== r && Math.abs((o.axis === 'x' ? z : x) - o.at) < o.w / 2 + 6,
          ) ||
          // le stradine di ghiaia e i vialetti delle case basse
          (x < 406 && [41.3, 71.9].some((q) => Math.abs(z - q) < 3)) ||
          (r.axis === 'x' && [340, 360, 380].some((q) => Math.abs(x - q) < 2)) ||
          trees.some(([a, b]) => Math.hypot(a - x, b - z) < 5) ||
          DOOR_PATHS.some(([a, b, c, d]) => x > a - 1 && x < b + 6 && z > c - 1.5 && z < d + 1.5);
        if (!busy) {
          put('albero', x, z, rnd() * 6, {
            variant: ['tiglio', 'pioppo', 'tondo'][Math.floor(rnd() * 3)]!,
          });
          trees.push([x, z]);
        }
      }
  }
}
