// La collina delle vigne e il dosso della torre dell'acqua (docs/mappa/navi/README.md, la cartina di Davide): quanto
// salgono, le terrazze in piano (villette, chiesa, torre) e le strade scavate nel pendio. Solo numeri: li usa il
// terreno di Navi (layout.ts); quello che ci sta sopra lo mette citta.ts.

const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

interface Mound {
  x: number;
  z: number;
  /** i semiassi dell'ellisse di riferimento (e = 1) */
  rx: number;
  rz: number;
  /** le curve di livello della cartina: [quanto si è lontani dal centro, quota], dal centro in fuori */
  rings: [number, number][];
}
/** la collina delle vigne, a sud: curve a +18, +14, +10, +6, +3 */
export const HILL: Mound = {
  x: 425,
  z: 250,
  rx: 150,
  rz: 118,
  rings: [
    [0.225, 18],
    [0.41, 14],
    [0.595, 10],
    [0.785, 6],
    [1, 3],
    [1.17, 0],
  ],
};
/**
 * il dosso della torre dell'acqua, a nord: +12, +8, +4. Otto metri più a nord che nella cartina, se no saliva sulla
 * strada di mezzo e sull'ultimo blocco
 */
export const KNOLL: Mound = {
  x: 400,
  z: -262,
  rx: 72,
  rz: 34,
  rings: [
    [0.3, 12],
    [0.63, 8],
    [1, 4],
    [1.35, 0],
  ],
};

function rise(m: Mound, x: number, z: number) {
  const e = Math.hypot((x - m.x) / m.rx, (z - m.z) / m.rz);
  let [e0, y0] = [0, m.rings[0]![1]];
  for (const [e1, y1] of m.rings) {
    if (e <= e1) return y0 + ((y1 - y0) * (e - e0)) / (e1 - e0);
    [e0, y0] = [e1, y1];
  }
  return 0;
}
/** il pendio com'è, senza terrazze né strade; verso il lago scende alla riva */
const slope = (x: number, z: number) =>
  (rise(HILL, x, z) + rise(KNOLL, x, z)) * smooth((x - 304) / 30);

/** le terrazze in piano: centro e mezze misure; la quota è quella del pendio al centro */
export const PADS = {
  // i lotti delle cinque villette (V1–V5 nella cartina; V4 e V5 spostati di 4–6 metri, se no le terrazze si toccano)
  v1: { x: 356, z: 160, hx: 14, hz: 11 },
  v2: { x: 440, z: 162, hx: 14, hz: 11 },
  v3: { x: 356, z: 212, hx: 14, hz: 11 },
  v4: { x: 455, z: 206, hx: 13, hz: 11 },
  v5: { x: 392, z: 244, hx: 14, hz: 11 },
  chiesa: { x: 455, z: 241, hx: 13, hz: 8 },
  torre: { x: 400, z: -262, hx: 9, hz: 6 },
};
const pads = Object.values(PADS).map((p) => ({ ...p, y: slope(p.x, p.z) }));
/** quanto resta in piano oltre la terrazza (una cella del terreno), e il raccordo */
const PAD_EDGE = 4;
const PAD_BLEND = 6;

/** una strada di collina: i punti già addolciti, uno ogni metro e mezzo circa */
export interface HillRoad {
  w: number;
  /** da qui in poi (m) è sterrata */
  dirtFrom: number;
  /** un vialetto: parte in piano dalla terrazza di una villetta e scende dritto fino alla strada */
  pad?: keyof typeof PADS;
  pts: { x: number; z: number; s: number }[];
}
/** curva dolce per i punti dati (Catmull-Rom) */
function soften(p: [number, number][]) {
  const out: HillRoad['pts'] = [];
  let s = 0;
  const add = (x: number, z: number) => {
    const l = out[out.length - 1];
    if (l) s += Math.hypot(x - l.x, z - l.z);
    out.push({ x, z, s });
  };
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [p[i - 1] ?? p[i]!, p[i]!, p[i + 1]!, p[i + 2] ?? p[i + 1]!];
    const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5));
    const f = (k: 0 | 1, t: number) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * t +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    for (let j = i ? 1 : 0; j <= n; j++) add(f(0, j / n), f(1, j / n));
  }
  return out;
}
/** la salita delle vigne: dalla strada di mezzo, fra i due blocchi lunghi, a tornanti fino alla chiesa */
export const SALITA: HillRoad = {
  w: 6,
  dirtFrom: 95,
  pts: soften([
    [410, 109],
    [410, 126],
    [408, 141],
    [398, 155],
    [400, 172],
    [412, 185],
    [426, 196],
    [430, 212],
    [425, 227],
    [431, 239],
    [441, 241],
  ]),
};
/** la strada di mezza costa: dalla strada del molo alla salita, davanti ai lotti V1 e V3 */
export const MEZZACOSTA: HillRoad = {
  w: 5,
  dirtFrom: 60,
  pts: soften([
    [322, 109],
    [322, 126],
    [325, 150],
    [331, 172],
    [345, 185],
    [362, 187],
    [386, 186],
    [412, 185],
  ]),
};
/**
 * i vialetti di terra, dal cancello di ogni villetta (layout.ts, NAVI_VILLA_LOTS) alla strada: dove passa alla stessa
 * quota della terrazza, non nel punto più vicino, se no la macchina non sale (sopra il 30%)
 */
const drive = (pad: keyof typeof PADS, from: [number, number], to: [number, number]): HillRoad => ({
  w: 3.4,
  dirtFrom: -10,
  pad,
  pts: soften([from, to]),
});
export const DRIVES = [
  drive('v1', [354, 165], [335, 177.5]),
  drive('v2', [431, 162], [397.8, 164.5]),
  drive('v3', [354, 207], [390, 186]),
  drive('v4', [447, 206], [428.5, 206]),
  drive('v5', [397, 242], [425.5, 226]),
];
export const HILL_ROADS = [SALITA, MEZZACOSTA, ...DRIVES];

/** il punto più vicino di una strada di collina: distanza dall'asse e il punto */
export function nearestOn(r: HillRoad, x: number, z: number) {
  const best = { d: Infinity, x: 0, z: 0, s: 0 };
  let d2 = Infinity;
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1]!,
      b = r.pts[i]!;
    const ux = b.x - a.x,
      uz = b.z - a.z;
    const t = Math.max(
      0,
      Math.min(1, ((x - a.x) * ux + (z - a.z) * uz) / (ux * ux + uz * uz || 1)),
    );
    const qx = a.x + ux * t,
      qz = a.z + uz * t;
    const q2 = (x - qx) ** 2 + (z - qz) ** 2;
    if (q2 >= d2) continue;
    d2 = q2;
    best.x = qx;
    best.z = qz;
    best.s = a.s + (b.s - a.s) * t;
  }
  best.d = Math.sqrt(d2);
  return best;
}

const boxes = new Map(
  HILL_ROADS.map((r) => {
    const [xs, zs] = [r.pts.map((p) => p.x), r.pts.map((p) => p.z)];
    return [
      r,
      { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) },
    ];
  }),
);
/**
 * più lontano di `reach` metri dalla strada, senza guardarne ogni pezzo: il terreno si chiede centinaia di migliaia di
 * volte all'avvio, e quasi sempre lontano da qui
 */
const farFrom = (r: HillRoad, x: number, z: number, reach: number) => {
  const b = boxes.get(r)!;
  return x < b.x0 - reach || x > b.x1 + reach || z < b.z0 - reach || z > b.z1 + reach;
};

/** la rampa di ogni vialetto: da che metro a che metro, e da che quota a che quota */
const ramps = DRIVES.map((r) => {
  const p = PADS[r.pad!];
  const end = r.pts[r.pts.length - 1]!;
  const from = r.pts.find((q) => Math.abs(q.x - p.x) > p.hx || Math.abs(q.z - p.z) > p.hz)!.s;
  return { from, to: end.s - 4, y0: slope(p.x, p.z), y1: slope(end.x, end.z) };
});

/** quanto si alza il terreno di Navi in (x, z): pendio, terrazze e strade. Zero in città */
export function hillAt(x: number, z: number) {
  if (z > -214 && z < 108) return 0;
  let h = slope(x, z);
  for (const p of pads) {
    const out = Math.hypot(
      Math.max(0, Math.abs(x - p.x) - p.hx),
      Math.max(0, Math.abs(z - p.z) - p.hz),
    );
    if (out < PAD_EDGE + PAD_BLEND) h += (p.y - h) * (1 - smooth((out - PAD_EDGE) / PAD_BLEND));
  }
  if (z < 0) return h;
  // i vialetti: in piano sulla terrazza, poi una rampa sola fino al bordo della strada
  DRIVES.forEach((r, i) => {
    if (farFrom(r, x, z, r.w / 2 + 5)) return;
    const n = nearestOn(r, x, z);
    if (n.d >= r.w / 2 + 5) return;
    const { from, to, y0, y1 } = ramps[i]!;
    const y = y0 + (y1 - y0) * Math.max(0, Math.min(1, (n.s - from) / (to - from)));
    h += (y - h) * (1 - smooth((n.d - r.w / 2 - 1) / 4));
  });
  // le strade: in piano di traverso, alla quota del pendio sull'asse
  for (const r of [SALITA, MEZZACOSTA]) {
    const flat = r.w / 2 + 1.5;
    if (farFrom(r, x, z, flat + 5)) continue;
    const n = nearestOn(r, x, z);
    if (n.d < flat + 5) h += (slope(n.x, n.z) - h) * (1 - smooth((n.d - flat) / 5));
  }
  return h;
}
