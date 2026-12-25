import * as THREE from 'three';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import type { StaticBatch } from '../batch';
import type { BuildContext } from '../context';
import { groundTone, type Ground } from '../spiazzo';
import { DITCH, HALF, roadNet } from './plan';
import { asphaltColor, groundColor, walkColor } from './suolo';

// Fuori dal quartiere, a nord, a ovest e a sud (a est c'è il lago): prima oltre il muro invisibile non c'era niente, e
// dalla cima della scarpata si vedeva il vuoto. Qui la terra va avanti fin sotto l'orizzonte dipinto, le tre strade che
// escono salgono dietro la prima gobba, e sul limite c'è un recinto vero: si capisce perché non si passa. Di là non si
// cammina: è solo da vedere. I muri che fermano sono quelli di sempre (terrain.ts).

/** a quanti metri dal limite stanno le file di vertici: fitte vicino, larghe in fondo */
const ROWS = [2, 4, 7, 10, 13, 17, 21, 25, 30, 36, 44, 54, 68, 85, 110];
/** a est la fascia arriva dove comincia il terreno di Navi (GROUND.x0 in navi/layout.ts) */
const EAST = 118;
/** lato dei pezzi (in file di vertici) */
const PIECE = 16;

const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

/** Una striscia che segue il terreno lungo una linea: da `t0` a `t1` metri di traverso, `lift` sopra il prato. */
export function ribbon(
  ctx: BuildContext,
  at: (s: number, t: number) => readonly [number, number],
  len: number,
  [t0, t1]: readonly [number, number],
  lift: number,
  color: (x: number, z: number, t: number) => RGB,
) {
  const across = Math.max(1, Math.round((t1 - t0) / 1.4));
  const LONG = 24;
  for (let from = 0; from < len - 0.1; from += LONG) {
    const n = Math.max(1, Math.ceil(Math.min(LONG, len - from) / 1.5));
    const [ox, oz] = at(from, 0);
    const pos: number[] = [],
      nor: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= across; j++) {
        const t = t0 + ((t1 - t0) * j) / across;
        const [x, z] = at(from + (Math.min(LONG, len - from) * i) / n, t);
        pos.push(x - ox, ctx.heightAt(x, z) + lift, z - oz);
        nor.push(0, 1, 0);
        col.push(...color(x, z, t));
        if (i && j) {
          const q = i * (across + 1) + j;
          const [a, b, c] = [q - across - 2, q - across - 1, q - 1];
          idx.push(a, b, c, b, q, c);
        }
      }
    // il giro dei triangoli deve guardare in su, da qualunque parte vada la linea
    const flat = (k: number, i: number) => pos[idx[k]! * 3 + i]! - pos[idx[0]! * 3 + i]!;
    const up = flat(1, 2) * flat(2, 0) - flat(1, 0) * flat(2, 2) > 0;
    if (!up)
      for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2]!, idx[k + 1]!];
    sheet(ctx.decal, pos, nor, col, idx, ox, oz);
  }
}

function sheet(
  batch: StaticBatch,
  pos: number[],
  nor: number[],
  col: number[],
  idx: number[],
  ox: number,
  oz: number,
) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  batch.add(g, new THREE.Matrix4().makeTranslation(ox, 0, oz), new Float32Array(col));
  g.dispose();
}

/** un sentiero di terra battuta sul pendio, lungo dei punti dati */
export function trail(
  ctx: BuildContext,
  line: { at(s: number, off?: number): { x: number; z: number }; len: number },
  w: number,
  c: RGB,
  kind: Ground = 'terra',
) {
  ribbon(
    ctx,
    (s, t) => {
      const q = line.at(s, t);
      return [q.x, q.z];
    },
    line.len,
    [-w / 2, w / 2],
    0.05,
    (x, z) => groundTone(kind, c, x, z),
  );
}

export function buildOutskirts(ctx: BuildContext, ground: StaticBatch, rnd: () => number) {
  land(ctx, ground);
  seams(ctx, ground);
  const exits = roads(ctx);
  fences(ctx, rnd, exits);
}

/** la terra oltre il limite, dagli stessi vertici del prato del quartiere (uno ogni due metri sul bordo) */
function land(ctx: BuildContext, ground: StaticBatch) {
  const h = ctx.heightAt;
  const inner = Array.from({ length: HALF + 1 }, (_, i) => -HALF + i * 2);
  const before = [...ROWS].reverse().map((d) => -HALF - d);
  const after = ROWS.map((d) => HALF + d);
  const xs = [...before, ...inner.filter((x) => x <= EAST)];
  const zs = [...before, ...inner, ...after];
  const inside = (i: number, j: number) => xs[i]! >= -HALF && zs[j]! >= -HALF && zs[j]! < HALF;
  const n = new THREE.Vector3();
  for (let tj = 0; tj < zs.length - 1; tj += PIECE)
    for (let ti = 0; ti < xs.length - 1; ti += PIECE) {
      const [ox, oz] = [xs[ti]!, zs[tj]!];
      const pos: number[] = [],
        nor: number[] = [],
        col: number[] = [],
        idx: number[] = [];
      const seen = new Map<number, number>();
      const vertex = (i: number, j: number) => {
        const key = j * xs.length + i;
        let v = seen.get(key);
        if (v === undefined) {
          seen.set(key, (v = pos.length / 3));
          const [x, z] = [xs[i]!, zs[j]!];
          const y = h(x, z);
          pos.push(x - ox, y, z - oz);
          n.set(h(x - 1, z) - h(x + 1, z), 2, h(x, z - 1) - h(x, z + 1)).normalize();
          nor.push(n.x, n.y, n.z);
          col.push(
            ...groundColor(
              x,
              z,
              smooth((1 - n.y - 0.012) / 0.05) * 0.55,
              Math.max(0, Math.min(1, y / 2.5)),
            ),
          );
        }
        return v;
      };
      for (let j = tj; j < Math.min(tj + PIECE, zs.length - 1); j++)
        for (let i = ti; i < Math.min(ti + PIECE, xs.length - 1); i++) {
          if (inside(i, j)) continue;
          const [a, b, c, d] = [
            vertex(i, j),
            vertex(i + 1, j),
            vertex(i, j + 1),
            vertex(i + 1, j + 1),
          ];
          idx.push(a, c, b, b, c, d);
        }
      if (idx.length) sheet(ground, pos, nor, col, idx, ox, oz);
    }
}

/**
 * Dove due terreni si toccano con maglie diverse (2 m di qua, 4 a Navi) i bordi non combaciano e si vede il vuoto,
 * soprattutto alla foce del fosso. Una striscia in piedi, da un bordo all'altro, chiude la fessura.
 */
function seams(ctx: BuildContext, ground: StaticBatch) {
  const h = ctx.heightAt;
  /** la quota sul bordo di una maglia: dritta fra un vertice e l'altro */
  const edge = (knots: number[], at: (t: number) => number) => (t: number) => {
    const i = Math.max(
      1,
      knots.findIndex((k) => k >= t),
    );
    const [a, b] = [knots[i - 1]!, knots[i]!];
    return at(a) + ((at(b) - at(a)) * (t - a)) / (b - a);
  };
  const every = (from: number, to: number, step: number) =>
    Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
  const sew = (p: (t: number) => [number, number], fine: number[], wide: number[]) => {
    const at = (t: number) => h(...p(t));
    const [f, w] = [edge(fine, at), edge(wide, at)];
    const [from, to] = [Math.max(fine[0]!, wide[0]!), Math.min(fine.at(-1)!, wide.at(-1)!)];
    const [ox, oz] = p(from);
    const pos: number[] = [],
      nor: number[] = [],
      col: number[] = [],
      idx: number[] = [];
    every(from, to, 1).forEach((t, i) => {
      const [x, z] = p(t);
      for (const y of [Math.min(f(t), w(t)) - 0.02, Math.max(f(t), w(t))]) {
        pos.push(x - ox, y, z - oz);
        nor.push(0, 1, 0);
        col.push(...groundColor(x, z, 0.5, 0));
      }
      // da tutte e due le parti
      const q = i * 2;
      if (i) idx.push(q - 2, q - 1, q, q - 1, q + 1, q, q, q - 1, q - 2, q, q + 1, q - 1);
    });
    sheet(ground, pos, nor, col, idx, ox, oz);
  };
  const city = every(-HALF, HALF, 2);
  /** i vertici di Navi: ogni 4 m da GROUND.x0 e GROUND.z0 (navi/layout.ts) */
  const navi = every(-330, 330, 4);
  sew((t) => [HALF, t], city, navi);
  for (const z of [-HALF, HALF]) sew((t) => [t, z], every(EAST, HALF, 2), every(EAST, HALF, 4));
  const rows = [0, ...ROWS].map((d) => HALF + d);
  sew((t) => [EAST, t], rows, navi);
  sew((t) => [EAST, t], rows.map((r) => -r).reverse(), navi);
}

/** dove una strada esce dal quartiere (a est no: c'è il ponte) */
interface Exit {
  x: number;
  z: number;
  /** verso fuori */
  dx: number;
  dz: number;
  /** mezza strada, marciapiede compreso */
  half: number;
}

/** le tre strade che escono: vanno avanti dritte fin dietro la gobba */
function roads(ctx: BuildContext): Exit[] {
  const out: Exit[] = [];
  roadNet.roads.forEach((r, i) => {
    const line = roadNet.lines[i]!;
    for (const end of [0, line.len]) {
      const q = line.at(end);
      if (Math.max(-q.x, Math.abs(q.z)) < HALF - 1) continue;
      const s = end ? 1 : -1;
      const [dx, dz] = [q.dx * s, q.dz * s];
      const at = (d: number, t: number) => [q.x + dx * d - dz * t, q.z + dz * d + dx * t] as const;
      const w = r.w / 2;
      // di traverso l'asfalto del quartiere finisce sul limite: si comincia un po' prima
      const [from, len] = [-1, 72];
      const go = (d: number, t: number) => at(d + from, t);
      ribbon(ctx, go, len, [-w, w], 0.055, (x, z, t) => asphaltColor(x, z, Math.abs(t) - w));
      for (const side of [-1, 1] as const) {
        const [a, b] = [side * w, side * (w + r.walk)];
        ribbon(ctx, go, len, [Math.min(a, b), Math.max(a, b)], 0.1, (x, z) =>
          walkColor(x, z, false),
        );
      }
      out.push({ x: q.x, z: q.z, dx, dz, half: w + r.walk });
    }
  });
  return out;
}

/** il recinto sul limite, i posti di blocco alle uscite, qualche albero di là */
function fences(ctx: BuildContext, rnd: () => number, exits: Exit[]) {
  const h = ctx.heightAt;
  const put = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, x, h(x, z), z, yaw, { rnd, ...o });
  const E = HALF - 0.45;
  /** il fosso passa sotto al recinto: lì ci sono le canne */
  const wet = (x: number, z: number) => DITCH.nearest(x, z).d < 6;
  const road = (x: number, z: number, m: number) =>
    exits.some((e) => {
      const [ax, az] = [x - e.x, z - e.z];
      return Math.abs(ax * e.dz - az * e.dx) < e.half + m && Math.abs(ax * e.dx + az * e.dz) < 90;
    });
  // un lato per volta: il muro a nord, muro e rete a ovest, la rete a sud
  const sides: [P: (t: number) => [number, number], yaw: number, net: (i: number) => boolean][] = [
    [(t) => [t, -E], Math.PI / 2, () => false],
    [(t) => [-E, t], 0, (i) => Math.floor(i / 6) % 2 === 1],
    [(t) => [t, E], Math.PI / 2, () => true],
  ];
  const STEP = 5;
  for (const [at, yaw, net] of sides) {
    const n = Math.round((2 * E) / STEP);
    for (let i = 0; i < n; i++) {
      const t = -E + ((i + 0.5) * 2 * E) / n;
      const [x, z] = at(t);
      if (wet(x, z)) {
        for (const k of [-1.6, 0, 1.6]) {
          const [cx, cz] = at(t + k);
          put('canne', cx, cz, rnd() * 6, { variant: rnd() < 0.5 ? 'ciuffo-1' : 'ciuffo-2' });
        }
        continue;
      }
      if (road(x, z, STEP / 2)) continue;
      // il pezzo sta in piedi sul capo più basso, così sotto non resta aria
      const y = Math.min(h(...at(t - STEP / 2)), h(x, z), h(...at(t + STEP / 2)));
      const rusty = net(i);
      const v = rnd();
      stampAsset(ctx, rusty ? 'recinzione-rete' : 'muro-cemento', x, y, z, yaw, {
        rnd,
        variant: rusty ? (v < 0.15 ? 'bucata' : 'intera') : v < 0.72 ? 'intero' : 'scritto',
        stretch: [1, 1, STEP / (rusty ? 4 : 3) + 0.02],
      });
    }
  }
  // le uscite: le sbarre della milizia appena fuori, dove il muro invisibile già ferma
  for (const e of exits) {
    const p = (out: number, side: number) =>
      [e.x + e.dx * out - e.dz * side, e.z + e.dz * out + e.dx * side] as const;
    const along = Math.atan2(-e.dz, e.dx);
    const lane = e.half - 2;
    // la sbarra è lunga 6,5 da un lato (+z del modello): una per parte, s'incontrano in mezzo
    put('sbarra-blocco', ...p(3, -lane), along);
    put('sbarra-blocco', ...p(3.8, lane), along + Math.PI);
    put('garitta-milizia', ...p(4.5, e.half + 1.6), along + Math.PI);
    for (const s of [-1, 1]) put('new-jersey', ...p(2.2, s * (e.half + 1.8)), along);
    put('cartello-alt', ...p(-5, e.half + 0.4), along + Math.PI);
  }
  // di là il paese va avanti: filari di pioppi e alberi sparsi
  for (let i = 0, n = 0; i < 400 && n < 46; i++) {
    const side = i % 3;
    const t = (rnd() - 0.5) * 2 * (HALF + 30),
      out = HALF + 5 + rnd() * rnd() * 60;
    const [x, z] = side === 0 ? [t, -out] : side === 1 ? [-out, t] : [t, out];
    if (x > EAST - 4 || road(x, z, 4) || DITCH.nearest(x, z).d < 7) continue;
    put('albero', x, z, rnd() * 6, {
      variant: ['pioppo', 'pioppo', 'tiglio', 'betulla', 'spoglio'][Math.floor(rnd() * 5)]!,
    });
    n++;
  }
}
