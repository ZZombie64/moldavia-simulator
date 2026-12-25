import * as THREE from 'three';
import type { RGB } from '../render/clay';
import type { StaticBatch } from './batch';
import {
  Skin,
  blur,
  cellHash,
  clamp,
  cuts,
  mix,
  onFloor,
  shade,
  smooth,
  type Shade,
} from './grime';

// Terra battuta, asfalto, lastre: tutto quello che per terra era un rettangolo di un colore solo. Fogli a maglie di un
// metro circa coi colori sui vertici (grime.ts), sempre nel batch `decal`. Le maglie piccole servono anche a non
// sfarfallare: lo strato viene avanti verso la camera vertice per vertice, e un pezzo grande in mezzo resta indietro.

const DUST: RGB = [0.55, 0.47, 0.34];
const MUD: RGB = [0.25, 0.2, 0.14];
const SOIL: RGB = [0.33, 0.27, 0.19];
const GRASSY: RGB = [0.35, 0.36, 0.2];
const TARRED: RGB = [0.105, 0.105, 0.11];
const GRIT: RGB = [0.36, 0.335, 0.29];
const STEP = 1.25;

/**
 * di cosa è fatto: `terra` ha il bordo mangiato dall'erba, `lastre` è a pezzi di tono diverso, `riga` è vernice (o
 * gesso) che se ne va
 */
export type Ground = 'terra' | 'asfalto' | 'lastre' | 'cemento' | 'riga';
/** da x0 a x1 e da z0 a z1 */
export type Rect = readonly [x0: number, x1: number, z0: number, z1: number];

/** il colore di un punto, uguale per tutti: solo dalla posizione */
export function groundTone(kind: Ground, c: RGB, x: number, z: number): RGB {
  const wide = blur(x / 5.2, z / 5.2, 11),
    fine = blur(x / 1.5, z / 1.5, 12);
  if (kind === 'terra') {
    const r = mix(
      shade(c, 0.72 + 0.36 * wide + 0.2 * fine),
      DUST,
      smooth((blur(x / 6, z / 6, 13) - 0.45) / 0.35) * 0.5,
    );
    return mix(r, MUD, smooth((blur(x / 2.7, z / 2.7, 14) - 0.68) / 0.16) * 0.55);
  }
  if (kind === 'riga') return shade(c, 0.66 + 0.34 * fine);
  if (kind === 'asfalto') return mix(shade(c, 0.74 + 0.46 * wide + 0.28 * fine), DUST, 0.12 * wide);
  // cemento e lastre: chiazze di unto e di terra
  const r = shade(c, 0.74 + 0.24 * wide + 0.14 * fine);
  return mix(r, SOIL, smooth((blur(x / 3.3, z / 3.3, 15) - 0.6) / 0.25) * 0.42);
}

/** Un rettangolo di suolo, col piano a quota `y`. */
export function lot(b: StaticBatch, [x0, x1, z0, z1]: Rect, y: number, c: RGB, kind: Ground) {
  const s = new Skin(b, onFloor(0, y, 0), 16);
  const seed = Math.round((x0 * 31 + z0 * 17 + x1) * 10);
  if (kind === 'riga') {
    // una riga stretta, a pezzi: qualcuno è sparito
    const long = x1 - x0 > z1 - z0;
    const ps = cuts(long ? x0 : z0, long ? x1 : z1, 0.8);
    for (let i = 1; i < ps.length; i++) {
      if (cellHash(i, 1, seed) < 0.16) continue;
      const [p, q] = [ps[i - 1]!, ps[i]!];
      const cc: Shade = (x, z) => groundTone('riga', c, x, z);
      if (long) s.rect(p, q, z0, z1, 0, cc);
      else s.rect(x0, x1, p, q, 0, cc);
    }
    return s.done();
  }
  const slab = kind === 'lastre' ? 1.9 : STEP;
  const [us, vs] = [cuts(x0, x1, slab), cuts(z0, z1, slab)];
  if (kind === 'terra') {
    // il bordo storto: gli stessi punti per tutte le maglie che si toccano
    const [n, m] = [us.length - 1, vs.length - 1];
    const eat = Math.min(0.35, (x1 - x0) / 8, (z1 - z0) / 8);
    const at = (i: number, j: number): [number, number] => [
      us[i]! + (i === 0 ? 1 : i === n ? -1 : 0) * eat * (cellHash(i, j, seed) * 1.6 - 0.6),
      vs[j]! + (j === 0 ? 1 : j === m ? -1 : 0) * eat * (cellHash(i, j, seed + 1) * 1.6 - 0.6),
    ];
    const tone = (i: number, j: number) => {
      const [x, z] = at(i, j);
      const rim = i === 0 || j === 0 || i === n || j === m;
      return mix(groundTone(kind, c, x, z), GRASSY, rim ? 0.45 : 0);
    };
    for (let j = 1; j <= m; j++)
      for (let i = 1; i <= n; i++) {
        const q = [
          [i - 1, j - 1],
          [i, j - 1],
          [i, j],
          [i - 1, j],
        ] as const;
        s.add(
          q.map((k) => at(...k)),
          0,
          q.map((k) => tone(...k)),
          (i + j) % 2 ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3],
        );
      }
    return s.done();
  }
  s.sheet(us, vs, 0, (x, z, cx, cz) => {
    const r = groundTone(kind, c, x, z);
    if (kind !== 'lastre') return r;
    const h = cellHash(Math.floor(cx * 4), Math.floor(cz * 4), 21);
    // qualche lastra manca, e ci è rimasta la terra
    return h < 0.03 ? mix(r, SOIL, 0.85) : shade(r, 0.86 + h * 0.24);
  });
  // le fughe, dove non sono piene di terra
  if (kind === 'lastre')
    for (const [ps, qs, along] of [
      [us, vs, false],
      [vs, us, true],
    ] as const)
      for (const p of ps.slice(1, -1))
        for (let i = 1; i < qs.length; i++) {
          if (cellHash(Math.round(p * 8), i, seed + (along ? 5 : 6)) < 0.3) continue;
          const [q, r] = [qs[i - 1]!, qs[i]!];
          const mid = (q + r) / 2;
          const dark: Shade = (x, z) => shade(groundTone(kind, c, x, z), 0.56);
          s.ribbon(
            along
              ? [
                  [q, p],
                  [mid, p],
                  [r, p],
                ]
              : [
                  [p, q],
                  [p, mid],
                  [p, r],
                ],
            0.045,
            0.007,
            dark,
          );
        }
  s.done();
}

const TILT = new THREE.Euler();
/**
 * Una lastra sola, posata con altre: storta, scheggiata su uno spigolo, qualcuna spaccata in due. `rot` la inclina
 * come il prato sotto. Il caso viene dal posto: non consuma numeri a nessuno.
 */
export function flag(
  b: StaticBatch,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  c: RGB,
  rot: [number, number, number] = [0, 0, 0],
) {
  const seed = Math.round(x * 13 + z * 57);
  const h = (k: number) => cellHash(seed, k, 31);
  const place = new THREE.Matrix4()
    .makeRotationFromEuler(TILT.set(rot[0], rot[1] + (h(0) - 0.5) * 0.05, rot[2]))
    .setPosition(x, y, z)
    .multiply(onFloor(0, 0, 0));
  const s = new Skin(b, place, 16);
  const tone = (u: number, v: number) => {
    const edge = clamp(Math.min(w / 2 - Math.abs(u), d / 2 - Math.abs(v)) / 0.3);
    return shade(groundTone('lastre', c, x + u, z + v), (0.8 + 0.32 * h(1)) * (0.82 + 0.18 * edge));
  };
  // gli spigoli: uno su cinque è saltato
  const [a, e] = [w / 2, d / 2];
  const pts: [number, number][] = [];
  for (const [i, [su, sv]] of (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).entries()) {
    const chip = h(2 + i) < 0.2 ? Math.min(w, d) * (0.14 + 0.2 * h(6 + i)) : 0.03;
    const [p, q]: [number, number][] = [
      [su * (a - chip), sv * e],
      [su * a, sv * (e - chip)],
    ];
    pts.push(...(su * sv > 0 ? [p!, q!] : [q!, p!]));
  }
  const ring = pts.map((_, i): number[] => [0, 1 + i, 1 + ((i + 1) % pts.length)]).flat();
  const all: [number, number][] = [[(h(10) - 0.5) * w * 0.4, (h(11) - 0.5) * d * 0.4], ...pts];
  s.add(
    all,
    0,
    all.map(([u, v]) => tone(u, v)),
    ring,
  );
  if (h(12) < 0.4) {
    // la spaccatura va da un lato a quello di fronte
    const [p, q] = [(h(13) - 0.5) * w * 0.7, (h(14) - 0.5) * w * 0.7];
    const line = [-1, -0.4, 0.2, 1].map((k, i): [number, number] => [
      p + ((q - p) * (k + 1)) / 2 + (h(15 + i) - 0.5) * 0.25,
      k * (e - 0.03),
    ]);
    s.ribbon(line, 0.045, 0.007, (u, v) => shade(tone(u, v), 0.42));
  }
  s.done();
}

/** Un disco di lastre: anelli larghi un metro o poco più. */
export function round(
  b: StaticBatch,
  x: number,
  z: number,
  r: number,
  y: number,
  c: RGB,
  kind: Ground = 'lastre',
) {
  const s = new Skin(b, onFloor(0, y, 0), 16);
  const n = 28;
  const rings = Math.max(1, Math.round(r / 1.3));
  for (let k = 0; k < rings; k++)
    for (let i = 0; i < n; i++) {
      const p = (a: number, q: number): [number, number] => [
        x + Math.cos((a / n) * Math.PI * 2) * ((r * q) / rings),
        z + Math.sin((a / n) * Math.PI * 2) * ((r * q) / rings),
      ];
      const pts = k
        ? [p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)]
        : [p(0, 0), p(i + 1, 1), p(i, 1)];
      const t = 0.88 + 0.2 * cellHash(Math.floor(i / 2), k, 31);
      s.add(
        pts,
        0,
        pts.map(([a, q]) => shade(groundTone(kind, c, a, q), t)),
        k ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      );
    }
  s.done();
}

export interface Lane {
  len: number;
  half: number;
  /** il punto a `s` metri dall'inizio e `t` di traverso */
  at(s: number, t: number): readonly [number, number];
  /** qui (± m) la strada è libera: niente incroci né ponti */
  clear(s: number, m: number): boolean;
  /** c'è posto per una toppa di raggio r? (e se c'è, è presa) */
  room(x: number, z: number, r: number): boolean;
  /** il colore dell'asfalto in un punto, per far sfumare le macchie */
  tone(x: number, z: number): RGB;
  /** senza cordolo: il bordo si sbriciola nell'erba */
  open: boolean;
  /** la quota del fondo, se la strada sale */
  ground?(x: number, z: number): number;
}
/** gli strati, dal basso: catrame, toppa, macchie, crepe */
export interface LaneLayers {
  tar: number;
  patch: number;
  stain: number;
  crack: number;
}

/**
 * Trent'anni di toppe su una strada d'asfalto: rifacimenti larghi mezza corsia, ragnatele di crepe, crepe lunghe
 * ripassate col catrame, unto in mezzo alla corsia, bordi sbriciolati e polvere contro il cordolo.
 */
export function wearLane(b: StaticBatch, l: Lane, y: LaneLayers, rnd: () => number) {
  const s = new Skin(b, onFloor(0, 0, 0), 16, l.ground);
  const { len, half } = l;
  const seedOf = () => Math.floor(rnd() * 1e9);
  // rifacimenti
  for (let a = 9 + rnd() * 14; a < len - 5; a += 17 + rnd() * 24) {
    const [hl, hw] = [1.3 + rnd() * 2.6, half * (0.3 + rnd() * 0.17)];
    const t = (rnd() < 0.5 ? -1 : 1) * (half - hw - 0.12 - rnd() * 0.3);
    const [x, z] = l.at(a, t);
    if (!l.clear(a, hl + 0.4) || !l.room(x, z, Math.max(hl, hw))) continue;
    const k = rnd() < 0.62 ? 0.5 + rnd() * 0.2 : 1.16 + rnd() * 0.2;
    const seed = seedOf();
    const grid = (el: number, ew: number, out: number, c: (x: number, z: number) => RGB) => {
      const [us, vs] = [cuts(a - el, a + el, 1), cuts(t - ew, t + ew, 1)];
      for (let j = 1; j < vs.length; j++)
        for (let i = 1; i < us.length; i++) {
          const p = [
            l.at(us[i - 1]!, vs[j - 1]!),
            l.at(us[i]!, vs[j - 1]!),
            l.at(us[i]!, vs[j]!),
            l.at(us[i - 1]!, vs[j]!),
          ];
          s.add(
            p,
            out,
            p.map(([q, r]) => c(q, r)),
            [0, 1, 2, 0, 2, 3],
          );
        }
    };
    grid(hl + 0.1, hw + 0.1, y.tar, () => TARRED);
    grid(hl, hw, y.patch, (q, r) =>
      shade(l.tone(q, r), k * (0.88 + 0.24 * blur(q / 1.6, r / 1.6, seed))),
    );
  }
  // ragnatele di crepe: raggi storti e pezzi di anello
  for (let a = 5 + rnd() * 10; a < len - 4; a += 12 + rnd() * 17) {
    const r = 0.7 + rnd() * 1.1;
    const t = (rnd() - 0.5) * 2 * Math.max(0.2, half - r);
    const [x, z] = l.at(a, t);
    if (!l.clear(a, r + 0.3) || !l.room(x, z, r * 0.8)) continue;
    s.blob(x, z, r * 1.25, r * 1.1, y.stain, (p, q) => shade(l.tone(p, q), 0.62), l.tone, rnd, 10);
    const n = 6 + Math.floor(rnd() * 3);
    const spoke = Array.from({ length: n }, (_, i) => {
      const d = (i / n) * Math.PI * 2 + rnd() * 0.5;
      return [0.12, 0.5, 1].map((q): [number, number] => {
        const rr = r * q * (0.8 + rnd() * 0.35);
        const dd = d + (rnd() - 0.5) * 0.4;
        return [x + Math.cos(dd) * rr, z + Math.sin(dd) * rr];
      });
    });
    spoke.forEach((p, i) => {
      s.ribbon(p, (k) => 0.075 - 0.04 * k, y.crack, TARRED);
      const next = spoke[(i + 1) % n]!;
      if (rnd() < 0.85) s.ribbon([p[1]!, next[1]!], 0.055, y.crack, TARRED);
      if (rnd() < 0.4) s.ribbon([p[2]!, next[2]!], 0.045, y.crack, TARRED);
    });
  }
  // crepe lunghe, ripassate col catrame
  for (let a = 6 + rnd() * 20; a < len - 8; a += 24 + rnd() * 30) {
    const n = 6 + Math.floor(rnd() * 9);
    const t0 = (rnd() - 0.5) * half * 1.2;
    if (!l.clear(a, 1) || !l.clear(a + n, 1)) continue;
    let t = t0;
    const line = Array.from({ length: n }, (_, i) => {
      t = clamp((t + (rnd() - 0.5) * 0.5 + half) / (2 * half)) * 2 * half - half;
      return l.at(a + i, t * 0.92);
    });
    const w = rnd() < 0.5 ? 0.15 : 0.07;
    s.ribbon(line, () => w * (0.7 + rnd() * 0.6), y.crack, TARRED);
  }
  // unto in mezzo alla corsia
  for (let a = 3 + rnd() * 8; a < len - 2; a += 7 + rnd() * 11) {
    const [x, z] = l.at(a, (rnd() < 0.5 ? -1 : 1) * half * (0.42 + rnd() * 0.2));
    const r = 0.25 + rnd() * rnd() * 0.75;
    if (l.clear(a, r) && l.room(x, z, r * 0.7))
      s.blob(x, z, r * 1.3, r, y.stain, (p, q) => shade(l.tone(p, q), 0.5), l.tone, rnd, 8);
  }
  // i bordi
  for (const side of [-1, 1])
    for (let a = 2 + rnd() * 4; a < len - 1; a += 3.2 + rnd() * 6) {
      if (!l.clear(a, 1)) continue;
      const [ru, rv] = [0.5 + rnd() * 1, 0.22 + rnd() * (l.open ? 0.45 : 0.3)];
      const [p, q] = [l.at(a - 0.5, side * half), l.at(a + 0.5, side * half)];
      const [cx, cz] = l.at(a, side * (half - (l.open ? 0.02 : rv * 0.75)));
      const turn = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const [co, si] = [Math.cos(turn), Math.sin(turn)];
      const pts: [number, number][] = [[cx, cz]];
      const n = 9;
      for (let i = 0; i < n; i++) {
        const w = (i / n) * Math.PI * 2;
        const k = 0.7 + rnd() * 0.45;
        const [u, v] = [Math.cos(w) * ru * k, Math.sin(w) * rv * k];
        pts.push([cx + u * co - v * si, cz + u * si + v * co]);
      }
      const core = l.open ? SOIL : mix(GRIT, SOIL, rnd());
      s.add(
        pts,
        y.stain,
        // dove c'è il cordolo la polvere sfuma, dove c'è l'erba l'asfalto è proprio rotto
        pts.map(([u, v], i) =>
          l.open ? shade(core, 0.85 + 0.3 * blur(u, v, 9)) : i ? l.tone(u, v) : core,
        ),
        Array.from({ length: n }, (_, i) => [0, 1 + i, 1 + ((i + 1) % n)]).flat(),
      );
    }
  s.done();
}
