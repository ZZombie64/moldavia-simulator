import * as THREE from 'three';
import { CITY_SEED, mulberry32 } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { StaticBatch } from '../batch';
import type { BuildContext } from '../context';
import { Skin, onFloor } from '../grime';
import { wearLane } from '../spiazzo';
import { underGallery } from './ballatoio';
import type { Edges } from './pavement';
import {
  BENCHES,
  CASTLES,
  DOMINOS,
  DUMPSTERS,
  FOOTWAYS,
  KIOSK,
  PARKED,
  SANDBOXES,
  STALLS,
  STOPS,
  SWINGS,
  type Spot,
} from './places';
import {
  ASPHALT,
  BUILDINGS,
  DIRT,
  DITCH,
  HALF,
  PATHS,
  PLACES,
  SIDEWALK,
  buildingLocal,
  buildingWorld,
  entrances,
  faces,
  roadNet,
} from './plan';
import { BARE_EST, KEPT_EST } from './quartiere-est';
import { KEPT_OVEST } from './quartiere-ovest';
import { Line, type P2 } from './roads';

// Il suolo vissuto (Phil, 22 dicembre): i colori del prato di fine estate e dell'asfalto, la terra battuta dove si
// passa, rattoppi, crepe, tombini, pozzanghere, strisce consumate, i vialetti dei portoni; erbacce, fiori, foglie e
// cartacce. Niente qui cambia quote o urti di strade e prato (quelli sono di pavement.ts e terrain.ts), e il caso viene
// da generatori suoi: il resto della città non si sposta.

// ---------------------------------------------------------------- strati piatti
// Tutto quello che è piatto sta nel batch `decal`, dal basso in su. Il materiale tira ogni vertice verso la camera: due
// strati sovrapposti non si incrociano se distano almeno 6 mm e se i pezzi non sono più larghi di un metro.
//   prato 0 · vialetti 0,045 · sterrato 0,03 (pozzanghere 0,045 e 0,052) · asfalto 0,04 · marciapiede 0,12
const TAR = 0.047, // il bordo di catrame dei rattoppi
  PATCH = 0.053,
  CRACK = 0.059,
  LID = 0.052, // i tombini: il modello ha i suoi strati, da +0,01 a +0,027
  /** le strisce dipinte (streets.ts) */
  PAINT = 0.066,
  WET = 0.073, // pozzanghere e buche: l'orlo e, 6 mm più su, l'acqua o il fondo
  SLAB = 0.128, // sul marciapiede: le lastre cambiate
  JOINT = 0.135, // e le fughe
  WALKWAY = 0.045;
const WALK_Y = 0.12;

// ---------------------------------------------------------------- rumore e colori
const hash = (x: number, z: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** macchie morbide larghe un'unità, da 0 a 1: uguali per tutti */
export function noise(x: number, z: number) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [u, v] = [x - i, z - j].map((t) => t * t * (3 - 2 * t)) as [number, number];
  const a = hash(i, j) * (1 - u) + hash(i + 1, j) * u;
  const b = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u;
  return a * (1 - v) + b * v;
}
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

const FRESH: RGB = [0.29, 0.335, 0.165];
const STRAW: RGB = [0.53, 0.465, 0.275];
const WEEDS: RGB = [0.24, 0.31, 0.14];
const DUST: RGB = [0.52, 0.44, 0.32];

/** Il colore del prato: verde dove c'è ombra d'acqua, paglia dove il sole ha picchiato; `bare` = terra nuda. */
export function groundColor(x: number, z: number, bare: number, high: number): RGB {
  const wide = noise(x / 34 + 9, z / 34),
    mid = noise(x / 9, z / 9 + 40),
    fine = noise(x / 2.6 + 70, z / 2.6);
  const dry = clamp(wide * 0.9 + (mid - 0.5) * 0.95 + (fine - 0.5) * 0.5 + high * 0.35);
  let c = shade(mix(FRESH, STRAW, dry * 0.9), 0.86 + fine * 0.26);
  c = mix(c, WEEDS, smooth((noise(x / 6 + 20, z / 6 + 90) - 0.68) / 0.15) * 0.55);
  // dove l'erba non attacca più: chiazze di terra
  const bald = smooth((noise(x / 5.5 + 50, z / 5.5 + 17) - 0.7) / 0.12) * (0.35 + 0.55 * fine);
  return mix(c, mix(shade(DIRT, 0.8), DUST, fine * 0.8), Math.max(bare, bald));
}

/** quanto è vecchio l'asfalto di ogni strada: più chiaro = più vecchio */
const AGE = roadNet.roads.map((r, i) => (r.trolley ? 1.12 : 1.05 + hash(i, 5) * 0.5));
/** Il colore della carreggiata, a `edge` metri dal bordo dell'asfalto (negativo: dentro). */
export function asphaltColor(x: number, z: number, edge: number): RGB {
  const n = roadNet.nearest(x, z);
  const lane = roadNet.roads[n.road]!.lane;
  const m = noise(x / 5, z / 5),
    f = noise(x / 1.7 + 30, z / 1.7);
  let c = shade(ASPHALT, AGE[n.road]! * (0.68 + m * 0.46 + f * 0.26));
  // dove passano le ruote è più liscio e più scuro, ai bordi si ammucchia la polvere
  if (!lane) c = shade(c, 1 - 0.2 * smooth(1 - Math.abs(Math.abs(n.d) - 2) / 0.9));
  const dust = smooth(1 + edge / (lane ? 0.9 : 1.3)) * (0.3 + 0.7 * m);
  return mix(c, DUST, Math.min(0.7, dust * (lane ? 0.85 : 0.62)));
}
/** la terra delle stradine: due solchi chiari, l'erba in mezzo */
export function dirtColor(x: number, z: number): RGB {
  const n = roadNet.nearest(x, z);
  const m = noise(x / 4 + 11, z / 4);
  const rut = smooth(1 - Math.abs(n.d - 0.95) / 0.7);
  const f = noise(x / 1.3, z / 1.3 + 50);
  let c = mix(shade(DIRT, 0.66 + m * 0.34 + f * 0.2), DUST, rut * 0.5);
  c = mix(c, [0.27, 0.22, 0.16], smooth((noise(x / 2.4 + 7, z / 2.4) - 0.66) / 0.18) * 0.6);
  return mix(c, STRAW, smooth(1 - n.d / 0.55) * smooth((m - 0.35) / 0.3) * 0.5);
}
/** il marciapiede: chiazze, e il cordolo bianco e nero vicino agli incroci; `wall` = il fianco */
export function walkColor(x: number, z: number, wall: boolean, e?: Edges): RGB {
  let c = shade(
    SIDEWALK,
    0.64 + noise(x / 3.2, z / 3.2 + 8) * 0.34 + noise(x / 1.3, z / 1.3) * 0.18,
  );
  // la terra che entra dal prato, e il nero lungo il cordolo
  if (e && !wall) {
    c = mix(c, DIRT, smooth(1 + e.walk / 0.8) * (0.3 + 0.6 * noise(x / 2.1, z / 2.1 + 33)));
    c = shade(c, 1 - 0.3 * smooth(1 - e.road / 0.7) * noise(x / 2.6 + 12, z / 2.6));
  }
  if (!wall) return c;
  const near = roadNet.junctions.some((j) => Math.hypot(j.x - x, j.z - z) < 19);
  // la calce è rimasta solo a chiazze
  return near && noise(x / 2, z / 2 + 60) > 0.35 ? mix(c, [0.8, 0.79, 0.74], 0.7) : shade(c, 0.88);
}

// ---------------------------------------------------------------- dove si cammina
export interface Door {
  x: number;
  z: number;
  /** verso fuori */
  nx: number;
  nz: number;
  shop: boolean;
}
/** i portoni dei palazzi e le porte dei negozi: le stesse che tiene libere city.ts */
export const DOORS: Door[] = BUILDINGS.flatMap((b) => {
  if (b.garage || b.small === 'casetta') return [];
  const f = faces(b as (typeof BUILDINGS)[number]).find((q) => q.side === b.side)!;
  return (b.small ? [0] : entrances(f.len)).map((t) => {
    const [x, z] = buildingWorld(b, f.nx ? (f.nx * b.w) / 2 : t, f.nx ? t : (f.nz * b.d) / 2);
    const [ox, oz] = buildingWorld({ x: 0, z: 0, yaw: b.yaw }, f.nx, f.nz);
    return { x, z, nx: ox, nz: oz, shop: !!b.small };
  });
});
const insideAny = (x: number, z: number, pad = 0) =>
  BUILDINGS.some((b) => {
    const [lx, lz] = buildingLocal(b, x, z);
    return Math.abs(lx) < b.w / 2 + pad && Math.abs(lz) < b.d / 2 + pad;
  });

/** dove si sta fermi: centro, raggio della terra nuda */
const WORN: [number, number, number][] = [
  ...BENCHES.map(([x, z, a]): [number, number, number] => [
    x + Math.cos(a) * 0.7,
    z - Math.sin(a) * 0.7,
    1.7,
  ]),
  ...DOMINOS.map(([x, z]): [number, number, number] => [x, z, 2.6]),
  ...SWINGS.map(([x, z]): [number, number, number] => [x, z, 2.7]),
  ...CASTLES.map(([x, z]): [number, number, number] => [x + 0.8, z, 3.4]),
  ...SANDBOXES.map(([x, z]): [number, number, number] => [x, z, 2.7]),
  ...DUMPSTERS.map(([x, z]): [number, number, number] => [x + 1.8, z + 2.2, 3]),
  ...PARKED.map(([x, z]): [number, number, number] => [x, z, 2.6]),
  ...DOORS.map((d): [number, number, number] => [d.x + d.nx * 1.6, d.z + d.nz * 1.6, 2.2]),
];
/** le scorciatoie fra una panchina e l'altra e verso la stradina: le ha fatte chi non aveva voglia di girare attorno */
const TRAMPLED = (() => {
  const out: { l: Line; w: number; x0: number; x1: number; z0: number; z1: number }[] = [];
  const add = (p: P2[], w: number) => {
    const l = new Line(p);
    for (let s = 1; s < l.len - 1; s += 1) {
      const q = l.at(s);
      if (insideAny(q.x, q.z, 0.6)) return;
    }
    const xs = p.map((q) => q[0]),
      zs = p.map((q) => q[1]);
    const r = w + 2;
    const [x0, x1] = [Math.min(...xs) - r, Math.max(...xs) + r];
    out.push({ l, w, x0, x1, z0: Math.min(...zs) - r, z1: Math.max(...zs) + r });
  };
  PATHS.forEach((l) => add(l.p, 1));
  const spots: Spot[] = [...BENCHES, ...DOMINOS, ...SWINGS, ...CASTLES, ...SANDBOXES];
  const bent = (a: P2, b: P2, w: number) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = (hash(Math.round(a[0]), Math.round(b[1])) - 0.5) * 0.3;
    const mid: P2 = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * k, (a[1] + b[1]) / 2 + (b[0] - a[0]) * k];
    if (d > 3) add([a, mid, b], w);
  };
  spots.forEach(([x, z], i) => {
    const next = spots
      .slice(i + 1)
      .map((s): [Spot, number] => [s, Math.hypot(s[0] - x, s[1] - z)])
      .filter(([, d]) => d < 18)
      .sort((a, b) => a[1] - b[1])[0];
    if (next) bent([x, z], [next[0][0], next[0][1]], 0.5);
    const way = FOOTWAYS.map((l) => ({ l, n: l.nearest(x, z) })).sort((a, b) => a.n.d - b.n.d)[0]!;
    if (way.n.d > 24) return;
    const q = way.l.at(way.n.s);
    bent([x, z], [q.x, q.z], 0.55);
  });
  return out;
})();

/** Quanto è consumata l'erba dai piedi, da 0 a 1, col bordo frastagliato. */
export function footwear(x: number, z: number) {
  let rough = NaN;
  /** il bordo storto: si calcola solo vicino a qualcosa */
  const edge = () =>
    Number.isNaN(rough) ? (rough = (noise(x / 1.4, z / 1.4) - 0.5) * 1.1) : rough;
  let k = 0;
  for (const t of TRAMPLED) {
    if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1) continue;
    k = Math.max(k, smooth((t.w + 0.55 + edge() * 0.7 - t.l.nearest(x, z).d) / 0.7));
  }
  for (const [wx, wz, r] of WORN) {
    if (Math.abs(x - wx) > r + 1.5 || Math.abs(z - wz) > r + 1.5) continue;
    k = Math.max(k, smooth((r + edge() - Math.hypot(x - wx, z - wz)) / 0.9));
  }
  return k * 0.92;
}

// ---------------------------------------------------------------- fogli piatti
type Height = number | ((x: number, z: number) => number);
/** un foglio piatto fatto di triangoli, con un colore per vertice o uno solo; il verso lo sistema da sé */
function sheet(b: StaticBatch, p: P2[], tris: number[], y: Height, color: RGB | RGB[]) {
  const [ox, oz] = p[0]!;
  const pos = p.flatMap(([x, z]) => [x - ox, typeof y === 'number' ? y : y(x, z), z - oz]);
  const idx: number[] = [];
  for (let i = 0; i < tris.length; i += 3) {
    const [a, c, d] = [tris[i]!, tris[i + 1]!, tris[i + 2]!];
    const up =
      (p[c]![1] - p[a]![1]) * (p[d]![0] - p[a]![0]) - (p[c]![0] - p[a]![0]) * (p[d]![1] - p[a]![1]);
    if (up > 0) idx.push(a, c, d);
    else idx.push(a, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      p.flatMap(() => [0, 1, 0]),
      3,
    ),
  );
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length * 2), 2));
  g.setIndex(idx);
  const many = Array.isArray(color[0]);
  const m = new THREE.Matrix4().makeTranslation(ox, 0, oz);
  b.add(g, m, many ? new Float32Array((color as RGB[]).flat()) : (color as RGB));
  g.dispose();
}
/** una macchia storta: raggi `rx` e `rz`, girata di `yaw` */
function blotch(
  b: StaticBatch,
  x: number,
  z: number,
  rx: number,
  rz: number,
  yaw: number,
  y: Height,
  c: RGB,
  rnd: () => number,
  n = 9,
) {
  const p: P2[] = [[x, z]];
  const tris: number[] = [];
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  // le grandi hanno un anello in mezzo, per restare sopra l'asfalto anche viste da vicino
  const rings = Math.max(rx, rz) > 0.8 ? [0.5, 1] : [1];
  const r = Array.from({ length: n }, () => 0.72 + rnd() * 0.4);
  rings.forEach((k, j) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const [u, v] = [Math.cos(a) * rx * r[i]! * k, Math.sin(a) * rz * r[i]! * k];
      p.push([x + u * cos + v * sin, z - u * sin + v * cos]);
      const [q, w] = [1 + j * n + i, 1 + j * n + ((i + 1) % n)];
      if (j) tris.push(q - n, q, w, q - n, w, w - n);
      else tris.push(0, q, w);
    }
  });
  sheet(b, p, tris, y, c);
}
/** un nastro largo `w` da a a b, diviso in pezzi di un metro al massimo */
export function band(b: StaticBatch, a: P2, z: P2, w: number, y: Height, c: RGB) {
  const [dx, dz] = [z[0] - a[0], z[1] - a[1]];
  const l = Math.hypot(dx, dz);
  if (l < 0.01) return;
  const n = Math.max(1, Math.ceil(l));
  const m = Math.max(1, Math.ceil(w));
  const [sx, sz] = [(-dz / l) * w, (dx / l) * w];
  const p: P2[] = [];
  const tris: number[] = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      const [t, u] = [i / n, j / m - 0.5];
      p.push([a[0] + dx * t + sx * u, a[1] + dz * t + sz * u]);
      if (i && j) {
        const q = p.length - 1;
        tris.push(q, q - 1, q - m - 1, q - 1, q - m - 2, q - m - 1);
      }
    }
  sheet(b, p, tris, y, c);
}
/** una striscia dipinta e consumata, da a a b: a pezzi, ognuno sbiadito a modo suo, qualcuno sparito */
export function wornBand(b: StaticBatch, a: P2, z: P2, w: number, c: RGB, rnd: () => number) {
  const l = Math.hypot(z[0] - a[0], z[1] - a[1]);
  const at = (t: number): P2 => [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t];
  for (let s = 0; s < l - 0.05;) {
    const e = Math.min(l, s + 0.35 + rnd() * 0.75);
    if (rnd() > 0.14)
      band(
        b,
        at(s / l),
        at(e / l),
        w * (0.78 + rnd() * 0.22),
        PAINT,
        mix(c, ASPHALT, 0.12 + rnd() * 0.5),
      );
    s = e + (rnd() < 0.3 ? 0.06 + rnd() * 0.12 : 0);
  }
}

// ---------------------------------------------------------------- le strade
const TARRED: RGB = [0.12, 0.12, 0.125];
const GRAVEL: RGB = [0.29, 0.27, 0.24];
const HOLE: RGB = [0.13, 0.125, 0.12];
const DAMP: RGB = [0.15, 0.145, 0.14];
const WATER: RGB = [0.215, 0.225, 0.23];
const MUD: RGB = [0.29, 0.23, 0.165];
const MUDDY: RGB = [0.42, 0.4, 0.36];
const FADED: RGB = [0.8, 0.78, 0.7];

/** una buca: l'orlo sbriciolato di ghiaia e il fondo scuro */
export function pothole(
  ctx: BuildContext,
  x: number,
  z: number,
  a: number,
  b: number,
  rnd: () => number,
) {
  const yaw = rnd() * 3;
  blotch(ctx.decal, x, z, a * 1.25, b * 1.3, yaw, WET, GRAVEL, rnd, 10);
  blotch(ctx.decal, x, z, a * 0.95, b * 0.95, yaw, WET + 0.006, HOLE, rnd, 10);
}

/** Quello che gli anni hanno lasciato sulle strade. `holes`: dove streets.ts ha già messo buche e zebre [x, z, r]. */
export function wearRoads(
  ctx: BuildContext,
  edges: (x: number, z: number) => Edges,
  holes: [number, number, number][],
) {
  const rnd = mulberry32(CITY_SEED ^ 0x5a01);
  const d = ctx.decal;
  const put = (id: string, x: number, y: number, z: number, yaw: number, variant: string) =>
    stampAsset(ctx, id, x, y, z, yaw, { variant });
  const taken = [...holes];
  /** c'è posto per una macchia di raggio r che non si accavalli con le altre? */
  const room = (x: number, z: number, r: number) => {
    if (taken.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r)) return false;
    taken.push([x, z, r]);
    return true;
  };
  const shops = DOORS.filter((q) => q.shop);
  roadNet.roads.forEach((road, i) => {
    const line = roadNet.lines[i]!;
    const parts = roadNet.stretches(i);
    const clear = (s: number, m: number) => parts.some(([a, b]) => s - m >= a && s + m <= b);
    const half = road.w / 2;
    const yawAt = (q: { dx: number; dz: number }) => Math.atan2(-q.dz, q.dx);
    if (road.dirt) {
      // sullo sterrato le pozzanghere stanno nei solchi
      for (let s = 6 + rnd() * 8; s < line.len - 3; s += 11 + rnd() * 16) {
        if (!clear(s, 2)) continue;
        const q = line.at(s, (rnd() < 0.5 ? -1 : 1) * 0.9);
        const [a, b] = [0.6 + rnd() * 0.9, 0.3 + rnd() * 0.25];
        if (!room(q.x, q.z, a)) continue;
        blotch(d, q.x, q.z, a * 1.25, b * 1.4, yawAt(q), 0.045, MUD, rnd);
        if (rnd() < 0.7) blotch(d, q.x, q.z, a, b, yawAt(q), 0.052, MUDDY, rnd);
      }
      return;
    }
    // rattoppi: un rettangolo più scuro (o più vecchio) col catrame attorno
    for (let s = 3 + rnd() * 6; s < line.len - 2; s += 6 + rnd() * 13) {
      const l = 0.5 + rnd() * 1.5,
        w = Math.min(half * 0.55, 0.4 + rnd() * 1.0);
      if (!clear(s, l + 0.3)) continue;
      const q = line.at(s, (rnd() - 0.5) * 2 * (half - w - 0.3));
      if (!room(q.x, q.z, Math.max(l, w) + 0.1)) continue;
      const t = (rnd() - 0.5) * 0.12;
      const [ux, uz] = [
        q.dx * Math.cos(t) - q.dz * Math.sin(t),
        q.dz * Math.cos(t) + q.dx * Math.sin(t),
      ];
      const end = (m: number): [P2, P2] => [
        [q.x - ux * m, q.z - uz * m],
        [q.x + ux * m, q.z + uz * m],
      ];
      band(d, ...end(l + 0.07), w * 2 + 0.14, TAR, TARRED);
      const c = shade(ASPHALT, rnd() < 0.6 ? 0.78 + rnd() * 0.1 : 1.35 + rnd() * 0.2);
      band(d, ...end(l), w * 2, PATCH, c);
    }
    // crepe: di traverso o per il lungo, con un ramo
    for (let s = 2 + rnd() * 4; s < line.len - 2; s += 5 + rnd() * 8) {
      if (!clear(s, 2)) continue;
      const q = line.at(s, (rnd() - 0.5) * (road.w - 1));
      let a = yawAt(q) + (rnd() < 0.55 ? Math.PI / 2 : 0) + (rnd() - 0.5) * 0.9;
      let p: P2 = [q.x, q.z];
      const turn = () => {
        a += (rnd() - 0.5) * 1.3;
        const step = 0.3 + rnd() * 0.5;
        return [p[0] + Math.cos(a) * step, p[1] - Math.sin(a) * step] as P2;
      };
      const n = 3 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) {
        const z = turn();
        // la crepa resta sull'asfalto
        if (line.nearest(...z).d > half - 0.15) break;
        band(d, p, z, 0.085 - (0.04 * k) / n, CRACK, TARRED);
        p = z;
      }
    }
    // tombini in mezzo alla corsia, grate di scolo lungo il cordolo
    for (let s = 14 + rnd() * 14; s < line.len - 4; s += 34 + rnd() * 22) {
      if (!clear(s, 1)) continue;
      const q = line.at(s, (rnd() < 0.5 ? -1 : 1) * half * (road.lane ? 0.2 : 0.45));
      if (room(q.x, q.z, 0.55)) put('tombino', q.x, LID, q.z, rnd() * 6, 'chiuso');
      if (!road.walk || !clear(s + 9, 1)) continue;
      const g = line.at(s + 9, (rnd() < 0.5 ? -1 : 1) * (half - 0.42));
      // il lato lungo della grata è lungo z
      if (room(g.x, g.z, 0.5)) put('tombino', g.x, LID, g.z, yawAt(g) + Math.PI / 2, 'grata');
    }
    // pozzanghere: vicino al cordolo, dove lo scolo è tappato
    for (let s = 8 + rnd() * 12; s < line.len - 3; s += 20 + rnd() * 26) {
      if (!clear(s, 2)) continue;
      const [a, b] = [0.7 + rnd() * 0.9, road.lane ? 0.35 : 0.4 + rnd() * 0.3];
      const q = line.at(s, (rnd() < 0.5 ? -1 : 1) * (half - b * 1.3 - 0.15));
      if (!room(q.x, q.z, a * 1.2)) continue;
      const seed = Math.floor(rnd() * 1e6);
      blotch(d, q.x, q.z, a * 1.18, b * 1.25, yawAt(q), WET, DAMP, mulberry32(seed), 11);
      blotch(d, q.x, q.z, a, b, yawAt(q), WET + 0.006, WATER, mulberry32(seed), 11);
    }
    if (!road.walk) return;
    // frenate prima degli incroci
    for (const [, b] of parts) {
      if (b >= line.len - 1 || rnd() < 0.5) continue;
      const from = 5 + rnd() * 3;
      for (const o of [-0.7, 0.7]) {
        const off = half * 0.5 + o;
        const [p, q] = [line.at(b - from, off), line.at(b - from + 3.2, off)];
        band(d, [p.x, p.z], [q.x, q.z], 0.17, CRACK, shade(TARRED, 1.1));
      }
    }
    // i posti lungo il cordolo davanti ai negozi: una riga e i trattini di traverso
    if (road.w >= 8)
      for (const side of [-1, 1])
        for (let s = 6; s < line.len - 6; s += 5.6) {
          const q = line.at(s, side * (half - 2.2));
          if (!clear(s, 4.5) || !shops.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 26)) continue;
          if (STOPS.some((f) => Math.hypot(f.x - q.x, f.z - q.z) < 13)) continue;
          const out = line.at(s, side * (half - 0.2));
          wornBand(d, [q.x, q.z], [out.x, out.z], 0.1, FADED, rnd);
          const [e, g] = [
            line.at(s - 0.6, side * (half - 2.2)),
            line.at(s + 0.6, side * (half - 2.2)),
          ];
          wornBand(d, [e.x, e.z], [g.x, g.z], 0.1, FADED, rnd);
        }
    // il marciapiede: le fughe, e qualche lastra cambiata
    for (const [a, b] of parts) {
      const [s0, s1] = [a > 0 ? a + 2.6 : a, b < line.len ? b - 2.6 : b];
      for (const side of [-1, 1])
        for (let s = s0 + 0.8; s < s1 - 0.2; s += 1.7) {
          const at = (t: number, k: number): P2 => {
            const q = line.at(t, side * (half + k));
            return [q.x, q.z];
          };
          const k = rnd();
          // agli angoli il marciapiede curva: la fuga non deve uscirne
          const [kerb, lawn] = [edges(...at(s, 0.04)), edges(...at(s, road.walk * 0.99))];
          if (kerb.road < -0.02 || lawn.walk > 0.02 || lawn.road < 0) continue;
          if (k > 0.12)
            band(
              d,
              at(s, 0.04),
              at(s, road.walk * (k < 0.3 ? 0.6 : 0.99)),
              0.035,
              JOINT,
              shade(SIDEWALK, 0.62),
            );
          if (k > 0.9 && s + 1.7 < s1) {
            const mid = road.walk / 2;
            const c = shade(SIDEWALK, k > 0.95 ? 1.16 : 0.76);
            band(d, at(s + 0.03, mid), at(s + 1.67, mid), road.walk - 0.1, SLAB, c);
          }
        }
    }
  });
  oldRepairs(ctx, edges, room);
  // il tombino che si sono venduti: chi l'ha trovato ci ha messo un ramo con lo straccio
  const hole = roadNet.lines[roadNet.roads.findIndex((r) => r.id === 'garage')]!;
  const q = hole.at(46, 3);
  if (room(q.x, q.z, 0.5)) put('tombino', q.x, LID, q.z, 1, 'aperto');
}

/** Toppe grandi, ragnatele di crepe, bordi rotti, lastre che mancano: col loro generatore, dopo tutto il resto. */
function oldRepairs(
  ctx: BuildContext,
  edges: (x: number, z: number) => Edges,
  room: (x: number, z: number, r: number) => boolean,
) {
  const rnd = mulberry32(CITY_SEED ^ 0x5a03);
  const d = ctx.decal;
  const tone = (x: number, z: number) => asphaltColor(x, z, edges(x, z).asphalt);
  roadNet.roads.forEach((road, i) => {
    if (road.dirt) return;
    const line = roadNet.lines[i]!;
    const parts = roadNet.stretches(i);
    wearLane(
      d,
      {
        len: line.len,
        half: road.w / 2,
        at: (s, t) => {
          const q = line.at(s, t);
          return [q.x, q.z];
        },
        clear: (s, m) => parts.some(([a, b]) => s - m >= a && s + m <= b),
        room,
        tone,
        open: !road.walk,
      },
      { tar: TAR, patch: PATCH, stain: CRACK - 0.001, crack: CRACK + 0.005 },
      rnd,
    );
    if (!road.walk) return;
    // sul marciapiede: buchi di terra dove mancano le lastre, spigoli del cordolo mangiati
    const floor = new Skin(d, onFloor(0, 0, 0), 16);
    const slab = (x: number, z: number) => walkColor(x, z, false, edges(x, z));
    for (const [a, b] of parts)
      for (const side of [-1, 1])
        for (let s = a + 3 + rnd() * 5; s < b - 3; s += 3.4 + rnd() * 7) {
          const hole = rnd() < 0.45;
          const r = 0.25 + rnd() * 0.5;
          const k = hole ? road.walk * (0.25 + rnd() * 0.6) : 0.06;
          const q = line.at(s, side * (road.w / 2 + k));
          const e = edges(q.x, q.z);
          if (e.road < 0 || e.walk > -0.1) continue;
          const c = shade(DIRT, 0.55 + rnd() * 0.3);
          if (hole) floor.blob(q.x, q.z, r, r * 0.8, JOINT + 0.007, c, shade(c, 1.2), rnd, 8);
          else floor.blob(q.x, q.z, r * 0.8, r * 0.8, JOINT + 0.007, shade(c, 0.9), slab, rnd, 8);
        }
    floor.done();
  });
}

// ---------------------------------------------------------------- il fosso
const MURK: RGB = [0.155, 0.185, 0.15];
const ALGAE: RGB = [0.27, 0.315, 0.12];
const SILT: RGB = [0.25, 0.21, 0.145];
/** L'acqua ferma del fosso: torbida in mezzo, fango sulle rive, tappeti d'alghe a chiazze. */
export function ditchWater(b: StaticBatch, y: number, heightAt: (x: number, z: number) => number) {
  const s = new Skin(b, onFloor(0, y, 0), 16);
  const across = [-2.35, -1.7, -0.85, 0, 0.85, 1.7, 2.35];
  const tone = (x: number, z: number, t: number): RGB => {
    const still = noise(x / 5 + 31, z / 5) * 0.6 + noise(x / 1.6, z / 1.6 + 60) * 0.5;
    const rim = smooth((Math.abs(t) - 1) / 1.3);
    let c = shade(MURK, 0.72 + 0.5 * noise(x / 2.8 + 12, z / 2.8 + 5));
    c = mix(c, ALGAE, smooth((still + rim * 0.18 - 0.6) / 0.14) * 0.85);
    return mix(c, SILT, rim * 0.6 * (0.5 + noise(x / 1.2, z / 1.2)));
  };
  const step = 0.9;
  for (let d = 0; d + step < DITCH.len; d += step) {
    // sotto le strade passa in un tubo
    const m = DITCH.at(d + step / 2);
    if (heightAt(m.x, m.z) > y) continue;
    const rows = [d - 0.02, d + step].map((u) =>
      across.map((t) => {
        const q = DITCH.at(Math.max(0, u), t);
        return { at: [q.x, q.z] as P2, c: tone(q.x, q.z, t) };
      }),
    );
    const pts = rows.flat();
    const n = across.length;
    s.add(
      pts.map((q) => q.at),
      0,
      pts.map((q) => q.c),
      across.slice(1).flatMap((_, k) => [k, k + 1, k + n + 1, k, k + n + 1, k + n]),
    );
  }
  s.done();
}

// ---------------------------------------------------------------- il cantiere fermo
/** da dove passavano i camion: dal cancello alla betoniera, sotto la gru, e il giro per uscire */
const HAULS: P2[][] = [
  [
    [142.6, -79.5],
    [142.8, -85],
    [144.4, -90],
    [149.5, -92.6],
    [156, -93.2],
    [160.6, -96],
    [161.4, -102],
    [159.5, -108.6],
    [152, -110.3],
  ],
  [
    [142.2, -84],
    [141.2, -89.5],
    [138, -94.4],
    [136.8, -100.5],
    [138.6, -107],
    [144, -110],
    [152, -110.6],
  ],
];
const CEMENT: RGB = [0.5, 0.49, 0.455];
/** la quota di mezzo degli strati, sopra la terra */
const SITE = 0.04;

/** Per terra al cantiere: i solchi dei camion, le pozze secche, il cemento versato, la ghiaia, l'erba che si riprende. */
export function wearSite(ctx: BuildContext, wear: (x: number, z: number) => number) {
  const rnd = mulberry32(CITY_SEED ^ 0x5a04);
  const s = new Skin(ctx.decal, onFloor(0, 0, 0), 16);
  const soil = (x: number, z: number) => groundColor(x, z, wear(x, z), 0);
  const toward = (c: RGB, k: number) => (x: number, z: number) => mix(soil(x, z), c, k);
  const spill = (x: number, z: number, r: number, y: number, c: RGB, k: number, rim = 0) =>
    s.blob(x, z, r, r * (0.6 + rnd() * 0.4), y, toward(c, k), toward(c, rim), rnd, 13);
  for (const way of HAULS) {
    const line = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const n = Math.round(line.getLength() / 0.9);
    const pts = line.getSpacedPoints(n);
    for (const side of [-0.95, 0.95]) {
      // di traverso: terra, l'orlo di fango alzato, il fondo del solco, l'altro orlo, terra
      const rows = pts.map((p, i) => {
        const t = line.getTangentAt(i / n);
        const off = side + (noise(p.x / 1.7, p.z / 1.7 + side * 9) - 0.5) * 0.35;
        const deep = Math.min(1, (8 * i) / n, 8 * (1 - i / n)) * (0.55 + 0.45 * hash(i, side));
        return [-0.48, -0.24, 0, 0.24, 0.48].map((w, k) => {
          const o = off + w * (0.85 + 0.3 * hash(i * 5 + k, side));
          const [x, z] = [p.x - t.z * o, p.z + t.x * o];
          const c =
            k === 2 ? toward(MUD, 0.85 * deep) : toward(k % 2 ? DUST : MUD, k % 2 ? 0.5 * deep : 0);
          return { at: [x, z] as P2, c: shade(c(x, z), k % 2 ? 1.06 : 1) };
        });
      });
      for (let i = 1; i < rows.length; i++) {
        const strip = [...rows[i - 1]!, ...rows[i]!];
        const tris = [0, 1, 2, 3].flatMap((k) => [k, k + 1, k + 6, k, k + 6, k + 5]);
        s.add(
          strip.map((q) => q.at),
          SITE,
          strip.map((q) => q.c),
          tris,
        );
      }
    }
    // dove l'acqua si fermava, nei solchi
    for (let i = 4; i < n - 3; i += 6 + Math.floor(rnd() * 7)) {
      const p = pts[i]!;
      const [x, z] = [p.x + (rnd() - 0.5) * 1.6, p.z + (rnd() - 0.5) * 1.6];
      const r = 0.8 + rnd() * 0.6;
      spill(x, z, r, SITE + 0.014, MUD, 0.85);
      s.blob(x, z, r * 0.7, r * 0.5, SITE + 0.021, () => MUDDY, toward(MUD, 0.8), rnd, 11);
      for (let k = 0; k < 3; k++)
        s.crack(x, z, rnd() * 6, r * 0.5, 0.05, SITE + 0.028, () => MUD, rnd);
    }
  }
  // il cemento lavato via dalla betoniera, e le secchiate buttate dove capitava
  for (const [x, z, r] of [
    [145.2, -93.4, 1.4],
    [146.6, -92.6, 0.9],
    [144.4, -92.2, 0.6],
    [155.4, -97, 0.8],
    [140, -104.4, 1],
    [157.8, -105.6, 0.7],
  ] as const) {
    spill(x, z, r, SITE + 0.035, CEMENT, 0.95, 0.55);
    s.crack(x - r * 0.6, z, 0.4, r, 0.05, SITE + 0.042, () => shade(CEMENT, 0.5), rnd);
  }
  // ghiaia sparsa, e l'erba che in trent'anni si è ripresa gli angoli
  for (let i = 0; i < 46; i++) {
    const [x, z] = [130 + rnd() * 36, -115.5 + rnd() * 30];
    if (i % 2) spill(x, z, 0.5 + rnd() * 0.9, SITE - 0.007, GRAVEL, 0.45 + rnd() * 0.3);
    else spill(x, z, 0.7 + rnd() * 0.8, SITE - 0.014, WEEDS, 0.35 + rnd() * 0.35);
  }
  s.done();
}

// ---------------------------------------------------------------- il verde
/** passa la geometria a un altro batch con le normali tutte in su: i fili d'erba prendono la luce del prato, e la
 * plastilina li alza e li abbassa interi invece di gonfiarli (sono più sottili di quanto si muove) */
class Upright extends StaticBatch {
  constructor(private readonly target: StaticBatch) {
    super();
  }
  override add(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: RGB | Float32Array) {
    const g = geo.clone();
    const n = g.attributes.normal!;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    this.target.add(g, matrix, color);
    g.dispose();
  }
}

/** Foglie cadute sotto un albero, dove il prato è in piano. */
export function fallenLeaves(ctx: BuildContext, x: number, z: number, kind: 'pioppo' | 'noce') {
  const walk = roadNet.surface(x, z) === 'walk';
  const flat = [-1, 1].every((s) => Math.abs(ctx.heightAt(x + s, z + s)) < 0.03);
  if (!flat || roadNet.surface(x + 0.5, z + 0.5) === 'road') return;
  const yaw = hash(Math.round(x * 10), Math.round(z * 10)) * 6;
  // il bordo del marciapiede taglierebbe il mucchio a metà: lì sta tutto un po' più su
  const y = (walk ? WALK_Y : 0) + 0.02;
  stampAsset(ctx, 'foglie-secche', x + 0.3, y, z, yaw, { variant: kind });
}

/** scatole d'urto già messe, viste dall'alto: per non piantare alberi dentro le cose degli altri */
function obstacles(ctx: BuildContext) {
  const boxes: { x: number; z: number; c: number; s: number; hx: number; hz: number }[] = [];
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  ctx.phys.world.forEachCollider((k) => {
    const h = (k.shape as { halfExtents?: { x: number; y: number; z: number } }).halfExtents;
    if (!h) return;
    const t = k.translation();
    if (t.x > HALF || t.y + h.y < 0.25 || t.y - h.y > 3 || Math.max(h.x, h.z) > 60) return;
    const r = k.rotation();
    v.set(1, 0, 0).applyQuaternion(q.set(r.x, r.y, r.z, r.w));
    const l = Math.hypot(v.x, v.z);
    boxes.push(
      l < 0.7
        ? { x: t.x, z: t.z, c: 1, s: 0, hx: Math.max(h.x, h.y, h.z), hz: Math.max(h.x, h.y, h.z) }
        : { x: t.x, z: t.z, c: v.x / l, s: v.z / l, hx: h.x, hz: h.z },
    );
  });
  /** nessuna scatola entro r metri? */
  return (x: number, z: number, r: number) =>
    boxes.every((b) => {
      const [dx, dz] = [x - b.x, z - b.z];
      const a = Math.max(0, Math.abs(dx * b.c + dz * b.s) - b.hx);
      const e = Math.max(0, Math.abs(-dx * b.s + dz * b.c) - b.hz);
      return a * a + e * e > r * r;
    });
}

/** I vialetti dei portoni, gli alberi dei viali, le siepi, le erbacce, i fiori, le cartacce. Dice dove cresce l'erba. */
export function buildGreen(
  ctx: BuildContext,
  edges: (x: number, z: number) => Edges,
  inBuilding: (x: number, z: number) => boolean,
  /** davanti a un portone */
  keepClear: (x: number, z: number) => boolean,
  /** piazza, sentieri, tubi, fosso: niente siepi e niente alberi */
  open: (x: number, z: number) => boolean,
) {
  const rnd = mulberry32(CITY_SEED ^ 0x5a02);
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const facing = (dx: number, dz: number) => Math.atan2(-dz, dx);
  doorPaths(ctx, edges, rnd);

  // --- alberi lungo i marciapiedi, appena fuori: i pioppi sul viale e verso la scuola, i noci nelle altre vie
  const lone = obstacles(ctx);
  const planted: P2[] = [];
  const kept = [...KEPT_OVEST, ...KEPT_EST];
  const inYard = (x: number, z: number, r: number) =>
    kept.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
  roadNet.roads.forEach((road, i) => {
    if (!road.walk) return;
    const line = roadNet.lines[i]!;
    const poplar = road.trolley || road.id === 'est';
    const parts = roadNet.stretches(i);
    // a metà fra un lampione e l'altro (streets.ts: ogni 24 m, a lati alterni)
    for (let s = 10 + (i % 2) * 12 + 6; s < line.len - 4; s += poplar ? 12 : 24)
      for (const side of [-1, 1]) {
        if (rnd() < (poplar ? 0.25 : 0.45)) continue;
        const q = line.at(s + (rnd() - 0.5) * 2, side * (road.w / 2 + road.walk + 1.5));
        const r = poplar ? 1.7 : 2.9;
        if (Math.abs(q.x) > HALF - 5 || Math.abs(q.z) > HALF - 5) continue;
        // agli incroci si deve vedere chi arriva
        if (!parts.some(([a, b]) => s > a + 5 && s < b - 5)) continue;
        if (roadNet.fromEdge(q.x, q.z) < 1 || open(q.x, q.z) || inYard(q.x, q.z, 1)) continue;
        if (STOPS.some((f) => Math.hypot(f.x - q.x, f.z - q.z) < 12)) continue;
        const around = [-r, 0, r].flatMap((a) => [-r, 0, r].map((b): P2 => [q.x + a, q.z + b]));
        if (around.some(([x, z]) => keepClear(x, z) || inBuilding(x, z))) continue;
        if (!lone(q.x, q.z, r)) continue;
        const id = poplar ? 'pioppo-viale' : 'noce';
        const size = 0.85 + rnd() * 0.3;
        stampAsset(ctx, id, q.x, ctx.heightAt(q.x, q.z), q.z, rnd() * 6, { scale: size });
        fallenLeaves(ctx, q.x, q.z, poplar ? 'pioppo' : 'noce');
        planted.push([q.x, q.z]);
      }
  });

  // --- siepi lungo i marciapiedi, dove non c'è un palazzo: a tratti, girate come la strada, coi varchi di chi taglia
  roadNet.roads.forEach((road, i) => {
    if (!road.walk) return;
    const line = roadNet.lines[i]!;
    for (const [a, b] of roadNet.stretches(i))
      for (const side of [-1, 1]) {
        let leaf = pick(LEAF);
        for (let s = a > 0 ? a + 4.5 : 3; s < (b < line.len ? b - 4.5 : b - 3); s += 2) {
          if (noise(s / 11 + i * 17, side * 5.5) < 0.36) {
            leaf = pick(LEAF);
            continue;
          }
          const q = line.at(s, side * (road.w / 2 + road.walk + 1.1));
          const ends = [-0.9, 0, 0.9].map((t): P2 => [q.x + q.dx * t, q.z + q.dz * t]);
          if (
            ends.some(
              ([x, z]) =>
                open(x, z) ||
                keepClear(x, z) ||
                inBuilding(x, z) ||
                roadNet.fromEdge(x, z) < 0.6 ||
                inYard(x, z, 0.2) ||
                !lone(x, z, 0.75) ||
                planted.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.6),
            )
          )
            continue;
          const y = ctx.heightAt(q.x, q.z);
          const yaw = facing(q.dx, q.dz) + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.08;
          stampAsset(ctx, 'siepe', q.x, y, q.z, yaw, {
            variant: rnd() < 0.2 ? 'coi-buchi' : 'potata',
            colors: { foglie: leaf },
          });
        }
      }
  });

  // --- erbacce e fiori: nel batch dei dettagli, che da lontano non si disegna
  const low: BuildContext = { ...ctx, clay: new Upright(ctx.detail ?? ctx.clay) };
  const weed = (id: string, x: number, y: number, z: number, variant: string, size = 1) =>
    stampAsset(low, id, x, y, z, rnd() * 6, { variant, scale: size * (0.8 + rnd() * 0.5) });
  /** un posto sul prato dove l'erba cresce, cose posate a parte */
  const grows = (x: number, z: number) =>
    Math.max(Math.abs(x), Math.abs(z)) < HALF - 2 &&
    roadNet.fromEdge(x, z) > 0.3 &&
    !inBuilding(x, z) &&
    !underGallery(x, z) &&
    footwear(x, z) < 0.3 &&
    DITCH.nearest(x, z).d > 3 &&
    // sui campetti e sulla piastra del basket (courtyards.ts) non cresce niente
    !(Math.abs(x + 70) < 9.5 && Math.abs(z - 82) < 6.5) &&
    !(Math.abs(x - 66) < 8.5 && Math.abs(z + 70) < 5.5) &&
    !PLACES.some(
      (p) =>
        (p.kind === 'piazza' || p.kind === 'campo') &&
        Math.abs(x - p.x) < p.w / 2 &&
        Math.abs(z - p.z) < p.d / 2,
    );
  const meadow = (x: number, z: number) => grows(x, z) && !inYard(x, z, 0) && lone(x, z, 0.25);
  const anywhere = () => (rnd() - 0.5) * 2 * (HALF - 3);
  // a macchie: un centro e quello che gli cresce attorno
  for (let i = 0, n = 0; i < 3000 && n < 620; i++) {
    const [x, z] = [anywhere(), anywhere()];
    if (!meadow(x, z)) continue;
    n++;
    const dry = noise(x / 34 + 9, z / 34) > 0.45;
    const flower =
      rnd() < 0.42 ? pick(['cicoria', 'cicoria', 'achillea', 'achillea', 'verbasco']) : '';
    for (let k = 0; k < 4; k++) {
      const [px, pz] = [x + (rnd() - 0.5) * 3.4, z + (rnd() - 0.5) * 3.4];
      if (!meadow(px, pz)) continue;
      const y = ctx.heightAt(px, pz);
      if (flower && k % 2) weed('fiori-campo', px, y, pz, flower);
      else weed('ciuffo-erba', px, y, pz, dry === rnd() < 0.8 ? 'secca' : 'verde');
    }
  }
  // al piede dei muri, dove non arriva la falce
  for (const b of BUILDINGS) {
    if (b.small === 'casetta') continue;
    for (let k = 0; k < (b.w + b.d) / 7; k++) {
      const along = rnd() - 0.5;
      const [lx, lz] =
        rnd() < b.w / (b.w + b.d)
          ? [along * b.w, (rnd() < 0.5 ? -1 : 1) * (b.d / 2 + 0.22)]
          : [(rnd() < 0.5 ? -1 : 1) * (b.w / 2 + 0.22), along * b.d];
      const [x, z] = buildingWorld(b, lx, lz);
      if (roadNet.fromEdge(x, z) < 0.2 || keepClear(x, z) || underGallery(x, z)) continue;
      weed('ciuffo-erba', x, ctx.heightAt(x, z), z, pick(['verde', 'secca', 'bassa']));
    }
  }
  // nelle crepe del marciapiede: contro il cordolo e lungo il bordo del prato
  roadNet.roads.forEach((road, i) => {
    if (!road.walk) return;
    const line = roadNet.lines[i]!;
    for (const [a, b] of roadNet.stretches(i))
      for (let s = a + 3 + rnd() * 5; s < b - 3; s += 4 + rnd() * 9) {
        const q = line.at(s, (rnd() < 0.5 ? -1 : 1) * (road.w / 2 + pick([0.12, road.walk - 0.1])));
        weed('ciuffo-erba', q.x, WALK_Y, q.z, 'bassa');
      }
  });
  litter(ctx, edges, inBuilding, rnd);
  const bare = [...KEPT_OVEST, ...BARE_EST];
  return (x: number, z: number) =>
    !bare.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1) && grows(x, z);
}

const LEAF: RGB[] = [
  [0.23, 0.32, 0.14],
  [0.27, 0.35, 0.16],
  [0.33, 0.36, 0.16],
];

/** dal portone alla prima strada: lastre di cemento, una diversa dall'altra, qualcuna rotta */
function doorPaths(ctx: BuildContext, edges: (x: number, z: number) => Edges, rnd: () => number) {
  for (const door of DOORS) {
    const from = door.shop ? 2.4 : 0.1;
    const at = (t: number): P2 => [door.x + door.nx * t, door.z + door.nz * t];
    let to = from;
    while (to < 20 && edges(...at(to)).walk > 0.02) {
      to += 0.1;
      if (insideAny(...at(to + 0.2))) to = 99;
    }
    if (to >= 20 || to - from < 0.5) continue;
    const wide = door.shop ? 2.4 : 1.7;
    const n = Math.max(1, Math.round((to - from) / 1.25));
    const step = (to - from) / n;
    for (let k = 0; k < n; k++) {
      const [a, b] = [from + k * step + 0.02, from + (k + 1) * step - 0.02];
      const v = rnd();
      // una lastra ogni tanto manca, e una è spaccata in due
      if (v < 0.05 && k && k < n - 1) continue;
      const slip = (rnd() - 0.5) * 0.1;
      const g = 0.45 + rnd() * 0.1;
      const c: RGB = [g, g * 0.98, g * 0.91];
      const p = (t: number): P2 => [at(t)[0] - door.nz * slip, at(t)[1] + door.nx * slip];
      const y = (x: number, z: number) => ctx.heightAt(x, z) + WALKWAY;
      if (v < 0.2) {
        const m = a + (b - a) * (0.35 + rnd() * 0.3);
        band(ctx.decal, p(a), p(m - 0.03), wide, y, c);
        band(ctx.decal, p(m + 0.03), p(b), wide * 0.96, y, shade(c, 0.93));
      } else band(ctx.decal, p(a), p(b), wide, y, c);
    }
  }
}

/** quel che la gente butta: bucce di semi sotto le panchine, pacchetti alle fermate, giornali dove tira vento */
function litter(
  ctx: BuildContext,
  edges: (x: number, z: number) => Edges,
  inBuilding: (x: number, z: number) => boolean,
  rnd: () => number,
) {
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const drop = (x: number, z: number, variant: string, o: AssetOpts = {}) => {
    if (inBuilding(x, z)) return;
    const e = edges(x, z);
    // non a cavallo del cordolo
    if (Math.abs(e.road) < 0.35 || (e.road > 0 && Math.abs(e.walk) < 0.35)) return;
    const y = e.road < 0 ? 0.072 : e.walk < 0 ? WALK_Y + 0.018 : ctx.heightAt(x, z) + 0.02;
    stampAsset(ctx, 'cartacce', x, y, z, rnd() * 6, { variant, ...o });
  };
  for (const [x, z, a] of BENCHES) {
    const [fx, fz] = [Math.cos(a), -Math.sin(a)];
    drop(x + fx * 0.75, z + fz * 0.75, 'semi');
    if (rnd() < 0.7) drop(x + fx * 1.3 + rnd() - 0.5, z + fz * 1.3 + rnd() - 0.5, 'pacchetto');
  }
  for (const [x, z] of DOMINOS) drop(x + 1.5, z + 0.8, 'pacchetto');
  for (const [x, z] of DUMPSTERS)
    for (let k = 0; k < 5; k++)
      drop(x + rnd() * 5 - 1, z + 1.6 + rnd() * 2.4, pick(['fogli', 'fogli', 'pacchetto']));
  for (const f of STOPS)
    for (let k = 0; k < 3; k++) {
      const l = roadNet.lines[0]!;
      const q = l.at(
        l.nearest(f.x, f.z).s + (rnd() - 0.5) * 7,
        f.side * (roadNet.roads[0]!.w / 2 + 1.3),
      );
      drop(q.x, q.z, pick(['semi', 'pacchetto', 'fogli']));
    }
  for (let k = 0; k < 14; k++)
    drop(
      KIOSK[0] - 26 + rnd() * 24,
      KIOSK[1] - 3 + rnd() * 6,
      pick(['fogli', 'semi', 'pacchetto']),
    );
  for (const [x, z] of STALLS)
    if (rnd() < 0.4) drop(x + rnd() - 0.5, z + (z > 9 ? 1.6 : -1.6), 'fogli');
  for (const d of DOORS)
    if (rnd() < 0.5)
      drop(d.x + d.nx * 2 - d.nz * 1.5, d.z + d.nz * 2 + d.nx * 1.5, pick(['semi', 'pacchetto']));
  // lungo i cordoli, dove le porta il vento
  roadNet.roads.forEach((road, i) => {
    if (!road.walk) return;
    const line = roadNet.lines[i]!;
    for (let s = 10 + rnd() * 20; s < line.len - 4; s += 18 + rnd() * 34) {
      const q = line.at(s, (rnd() < 0.5 ? -1 : 1) * (road.w / 2 + pick([-0.6, 0.7, 1.2])));
      drop(q.x, q.z, pick(['fogli', 'pacchetto']));
    }
  });
}
