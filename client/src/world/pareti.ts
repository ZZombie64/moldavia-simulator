import type * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import type { RGB } from '../render/clay';
import type { StaticBatch } from './batch';
import {
  Skin,
  WORDS,
  blur,
  cellHash,
  clamp,
  cuts,
  mix,
  onFloor,
  shade,
  smooth,
  type Hole,
} from './grime';

// Una parete di dentro, di quelle pubbliche (scale, uffici, municipio): vernice a olio fino a una riga tirata a mano,
// calce sopra, e quello che ci fa la gente. Sotto la vernice che si scrosta esce la mano di prima.

export const LIME: RGB = [0.72, 0.68, 0.57];
export const PLASTER: RGB = [0.5, 0.47, 0.4];
export const SOOT: RGB = [0.13, 0.115, 0.1];
export const DAMP: RGB = [0.3, 0.27, 0.17];
export const DUST: RGB = [0.36, 0.33, 0.28];
/** l'acqua dei tubi rotti, piena di ruggine */
const LEAK: RGB = [0.4, 0.3, 0.17];
export const INK: readonly RGB[] = [
  [0.09, 0.09, 0.11],
  [0.13, 0.17, 0.4],
  [0.45, 0.11, 0.09],
  [0.8, 0.78, 0.7],
];
/** quanto è distante uno strato dall'altro */
const LAYER = 0.004;

export interface WornWall {
  /** dove va il foglio di fondo e dove le macchie */
  sheet: StaticBatch;
  marks: StaticBatch;
  place: THREE.Matrix4;
  /** da `a` a `b`, alta `top` */
  a: number;
  b: number;
  top: number;
  holes?: Hole[];
  /** quanto il foglio sta davanti allo zero di `place` */
  out?: number;
  /** la vernice in basso, quella di prima, la calce; la riga fra le due */
  oil: RGB;
  old: RGB;
  lime?: RGB;
  line: number;
  seed: number;
  /** quanto umido sale da terra e quanto scende dal soffitto, da 0 a 1 */
  rise?: number;
  fall?: number;
  /** scrostature al metro, e probabilità di una scritta, di una colatura */
  peel?: number;
  words?: number;
  leak?: number;
  /** un tratto dove non si scrive: centro e mezza larghezza */
  keep?: readonly [number, number];
  /** da che altezza comincia (se no da terra): per fare la calce e la vernice in due fogli, a distanze diverse */
  from?: number;
  /** roba appoggiata o appesa: le macchie ci girano attorno, il foglio passa dietro */
  avoid?: Hole[];
  /** il disegno passato a rullo sulla calce, come nelle case di paese: colore, quale, ogni quanto si ripete */
  roller?: { color: RGB; kind: number; step: number };
}

/** i disegni dei rulli: rombi (centro x, y, mezza larghezza, mezza altezza, giro), in frazioni del passo */
const ROLLERS: readonly (readonly [number, number, number, number, number])[][] = [
  // il fiore a quattro petali
  [
    [0, 0.2, 0.07, 0.17, 0],
    [0, -0.2, 0.07, 0.17, 0],
    [0.2, 0, 0.17, 0.07, 0],
    [-0.2, 0, 0.17, 0.07, 0],
  ],
  // la spiga
  [
    [0, 0.02, 0.025, 0.36, 0],
    [0.12, 0.12, 0.045, 0.15, -0.7],
    [-0.12, 0.12, 0.045, 0.15, 0.7],
    [0.12, -0.14, 0.045, 0.15, -0.7],
    [-0.12, -0.14, 0.045, 0.15, 0.7],
  ],
  // rombi e puntini
  [
    [0, 0, 0.13, 0.2, 0],
    [0.3, 0, 0.045, 0.05, 0],
    [-0.3, 0, 0.045, 0.05, 0],
  ],
];

export function wornWall(o: WornWall) {
  const { oil, old, lime = LIME, line, top, seed: s, holes = [], out = 0, rise = 0, fall = 0 } = o;
  const { from = 0, avoid = [] } = o;
  const rnd = mulberry32(s ^ 0x2c1f);
  rnd();
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const tone = (t: number, h: number, _: number, ch: number): RGB => {
    const low = ch < line;
    let c = low ? oil : ch < line + 0.05 ? shade(oil, 0.5) : lime;
    c = shade(c, 0.8 + 0.36 * blur(t * 0.9, h * 0.9, s));
    if (!low) c = mix(c, DAMP, 0.42 * smooth((blur(t * 0.6, h * 0.5, s + 1) - 0.45) * 3));
    // gli stivali in basso, le spalle e le mani a mezza altezza
    if (h < 0.7) c = mix(c, DUST, 0.55 * (1 - h / 0.7));
    else if (low) c = mix(c, DUST, 0.3 * smooth(blur(t * 1.3, 5, s + 2) * 2 - 0.8));
    if (rise) c = mix(c, DAMP, 0.6 * rise * clamp(1 - h / (0.4 + 1.2 * blur(t * 0.8, 1, s + 3))));
    if (fall)
      c = mix(c, DAMP, 0.65 * fall * clamp(1 - (top - h) / (0.3 + 1.3 * blur(t * 0.8, 2, s + 4))));
    return c;
  };
  const sheet = new Skin(o.sheet, o.place);
  sheet.sheet(
    cuts(
      o.a,
      o.b,
      0.75,
      holes.flatMap((h) => [h[0], h[1]]),
    ),
    cuts(from, top, 9, [0.1, 0.7, line, line + 0.05, 2.15, ...holes.flatMap((h) => [h[2], h[3]])]),
    out,
    tone,
    holes,
  );
  sheet.done();

  const skin = new Skin(o.marks, o.place);
  const wallAt = (t: number, h: number) => tone(t, h, t, h);
  const busy = [...holes, ...avoid];
  /** un posto largo `half` per parte, lontano dai buchi che toccano le quote da h0 a h1 */
  const spot = (half: number, h0: number, h1: number) => {
    if (h0 < from || h1 > top + 0.01 || o.b - o.a < 2 * half + 0.2) return null;
    for (let i = 0; i < 8; i++) {
      const t = o.a + half + 0.05 + rnd() * (o.b - o.a - 2 * half - 0.1);
      if (t - half < o.a || t + half > o.b) continue;
      if (
        busy.every(
          (h) => t + half < h[0] - 0.12 || t - half > h[1] + 0.12 || h1 < h[2] || h0 > h[3],
        )
      )
        return t;
    }
    return null;
  };
  const len = o.b - o.a;
  const at = (k: number) => out + LAYER * k;
  if (o.roller) {
    const { color, step } = o.roller;
    const marks = ROLLERS[o.roller.kind % ROLLERS.length]!;
    const low = Math.max(from, line + 0.05) + step * 0.5;
    const cols = Math.floor(len / step);
    for (let j = 0; low + j * step * 0.5 < top - step * 0.45; j++)
      for (let i = 0; i < cols; i++) {
        // a file sfalsate; ogni tanto il rullo era asciutto, o la calce è venuta via
        const t = o.a + (len - cols * step) / 2 + (i + (j % 2 ? 0.98 : 0.5)) * step;
        const h = low + j * step * 0.5;
        const wet = cellHash(i, j, s + 7);
        if (wet < 0.1 || t + step * 0.4 > o.b || t - step * 0.4 < o.a) continue;
        if (holes.some((q) => t > q[0] - 0.2 && t < q[1] + 0.2 && h > q[2] - 0.2 && h < q[3] + 0.2))
          continue;
        const ink = 0.3 + 0.4 * wet * (0.4 + 0.9 * blur(t / 1.1, h / 1.1, s + 8));
        for (const [x, y, w, k, turn] of marks) {
          const [co, si] = [Math.cos(turn), Math.sin(turn)];
          const pts = [
            [0, -k],
            [w, 0],
            [0, k],
            [-w, 0],
          ].map(([p, q]): [number, number] => [
            t + (x + p! * co - q! * si) * step,
            h + (y + p! * si + q! * co) * step,
          ]);
          skin.add(
            pts,
            at(0.75),
            pts.map(([p, q]) => mix(wallAt(p, q), color, ink)),
            [0, 1, 2, 0, 2, 3],
          );
        }
      }
  }
  // la vernice a scaglie: attorno il bordo chiaro dell'intonaco, dentro la mano di prima
  const n = Math.round(len * (o.peel ?? 0.8) + rnd() * 0.6);
  for (let i = 0; i < n; i++) {
    const [ru, rv] = [0.14 + rnd() * 0.3, 0.1 + rnd() * 0.24];
    const h = 0.3 + rnd() * Math.max(0.1, line - 0.6);
    const t = spot(ru, h - rv, h + rv);
    const shape = 1 + Math.floor(rnd() * 1e6);
    const under = rnd() < 0.6 ? old : PLASTER;
    if (t === null) continue;
    const rim = shade(PLASTER, 1.02);
    skin.blob(t, h, ru + 0.03, rv + 0.03, at(1), rim, rim, mulberry32(shape), 12, 0.5);
    skin.blob(
      t,
      h,
      ru,
      rv,
      at(2),
      shade(under, 0.95),
      shade(under, 0.72),
      mulberry32(shape),
      12,
      0.5,
    );
  }
  // la calce caduta, e le colature di quando si è rotto un tubo
  for (let i = 0; i < Math.max(1, len / 6); i++)
    if (rnd() < 0.5) {
      const h = line + 0.35 + rnd() * Math.max(0.1, top - line - 0.8);
      const t = spot(0.3, h - 0.3, h + 0.3);
      if (t === null) continue;
      // il bordo della calce che resta fa un'ombra; dentro, l'intonaco grezzo
      const [ru, rv, shape] = [0.16 + rnd() * 0.24, 0.1 + rnd() * 0.16, Math.floor(rnd() * 1e6)];
      const raw = mix(PLASTER, wallAt(t, h), 0.25);
      const round = mulberry32(shape);
      skin.blob(t, h, ru + 0.05, rv + 0.05, at(1), wallAt, wallAt, mulberry32(shape), 17, 0.4);
      skin.blob(t, h, ru, rv, at(2), shade(raw, 1.04), shade(raw, 0.8), round, 17, 0.4);
    }
  for (let i = 0; i < Math.max(1, len / 6); i++)
    if (rnd() < (o.leak ?? 0.35)) {
      const t = spot(0.5, Math.max(from, 1.2), top);
      for (let j = 0; t !== null && j < 4; j++)
        skin.drip(
          t + (rnd() - 0.5) * 0.8,
          top - 0.03,
          0.22 + rnd() * 0.3,
          Math.min(0.6 + rnd() * 1.5, top - from - 0.06),
          at(2 + j * 0.5),
          (u, v) => mix(wallAt(u, v), LEAK, 0.7),
          wallAt,
        );
    }
  for (const h of holes)
    if (h[3] > 1.9 && h[3] < top - 0.4 && rnd() < 0.6)
      skin.crack(h[0] - 0.03, h[3] + 0.03, 1.9, 0.6, 0.02, at(4), SOOT, rnd);
  // le scritte: all'altezza degli occhi, sulla calce o sulla vernice
  if (len > 1.8 && rnd() < (o.words ?? 0)) {
    const word = pick(WORDS);
    const h = 0.16 + rnd() * 0.16;
    const wide = word.length * h * 0.78;
    const y = rnd() < 0.5 ? 1.0 + rnd() * 0.25 : 1.62 + rnd() * 0.2;
    const t = spot(wide / 2, y, y + h);
    const [mid, half] = o.keep ?? [99, 0];
    if (t !== null && Math.abs(t - mid) > wide / 2 + half)
      skin.scrawl(word, t - (skin.way * wide) / 2, y, h, at(5), pick(INK), rnd);
  }
  skin.done();
}

/** un pezzo di pavimento o di soffitto: da x0 a x1 e da z0 a z1 a partire da (x, z), alla quota y */
export interface WornSlab {
  batch: StaticBatch;
  x: number;
  z: number;
  y: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  seed: number;
}

/** per terra: cemento, o due colori a scacchi (piastrelle, linoleum) con qualche pezzo che manca; sporco verso i muri */
export function wornFloor(o: WornSlab, pair: readonly [RGB, RGB] | null, bare: RGB, step = 0.28) {
  const { x0, x1, z0, z1, seed: s } = o;
  const rnd = mulberry32(s ^ 0x3b1d);
  rnd();
  const skin = new Skin(o.batch, onFloor(o.x, o.y, o.z));
  const cell = pair ? step : 0.6;
  skin.sheet(cuts(x0, x1, cell), cuts(z0, z1, cell), 0.002, (u, v, cu, cv) => {
    const [i, j] = [Math.round((cu - x0) / cell), Math.round((cv - z0) / cell)];
    const q = cellHash(i, j, s);
    const c = shade(pair && q > 0.06 ? pair[(i + j) & 1]! : bare, 0.86 + 0.24 * q);
    const edge = Math.min(u - x0, x1 - u, v - z0, z1 - v);
    return shade(
      mix(c, DUST, 0.35 + 0.3 * smooth(blur(u * 1.2, v * 1.2, s) * 2 - 0.7)),
      0.7 + 0.38 * clamp(edge / 0.5),
    );
  });
  // macchie scure: olio, caffè, o peggio
  const n = Math.floor(((x1 - x0) * (z1 - z0)) / 14 + rnd());
  for (let i = 0; i < n && x1 - x0 > 1 && z1 - z0 > 0.8; i++) {
    const [u, v] = [x0 + 0.45 + rnd() * (x1 - x0 - 0.9), z0 + 0.4 + rnd() * (z1 - z0 - 0.8)];
    const [ru, rv] = [0.2 + rnd() * 0.22, 0.16 + rnd() * 0.16];
    skin.blob(u, v, ru, rv, 0.005, shade(DUST, 0.55), shade(DUST, 0.8), rnd, 10, 0.5);
  }
  skin.done();
}

/** un soffitto di calce ingiallita visto da sotto: aloni d'acqua, una crepa, i fiammiferi accesi e tirati in su */
export function wornCeiling(o: WornSlab, lime = LIME, burns = 0) {
  const { x0, x1, z0, z1, seed: s } = o;
  const rnd = mulberry32(s ^ 0x44c7);
  rnd();
  const skin = new Skin(o.batch, onFloor(o.x, o.y, o.z, -1));
  const tone = (u: number, v: number) =>
    mix(shade(lime, 0.72 + 0.4 * blur(u * 0.9, v * 0.9, s + 5)), DAMP, 0.25);
  const step = (x1 - x0) * (z1 - z0) > 30 ? 1.5 : 0.8;
  skin.sheet(cuts(x0, x1, step), cuts(z0, z1, step), 0.002, tone);
  for (let i = 0; i < burns * (1 + Math.floor(rnd() * 4)); i++) {
    const r = 0.09 + rnd() * 0.13;
    const [u, v] = [x0 + 0.3 + rnd() * (x1 - x0 - 0.6), z0 + 0.3 + rnd() * (z1 - z0 - 0.6)];
    skin.blob(u, v, r, r, 0.004 + i * 0.002, SOOT, tone, rnd, 8);
  }
  // l'acqua asciugandosi lascia l'anello
  for (let i = 0; i < Math.floor(((x1 - x0) * (z1 - z0)) / 30 + rnd() * 0.8); i++) {
    const r = 0.4 + rnd() * 0.5;
    const [u, v] = [x0 + 0.6 + rnd() * (x1 - x0 - 1.2), z0 + 0.5 + rnd() * (z1 - z0 - 1)];
    const ring = (p: number, q: number) => mix(tone(p, q), LEAK, 0.75);
    skin.blob(u, v, r, r * 0.8, 0.005, (p, q) => mix(tone(p, q), LEAK, 0.2), ring, rnd, 11);
  }
  if (rnd() < 0.4)
    skin.crack(
      x0 + 0.2,
      z0 + rnd() * (z1 - z0),
      (rnd() - 0.5) * 0.6,
      Math.min(4, x1 - x0 - 0.5),
      0.025,
      0.014,
      SOOT,
      rnd,
    );
  skin.done();
}
