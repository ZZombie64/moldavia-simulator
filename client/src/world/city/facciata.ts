import { mulberry32 } from '@game/shared';
import type { RGB } from '../../render/clay';
import { FLOOR_H, type BuildContext } from '../context';
import {
  Skin,
  WORDS,
  blur,
  cellHash,
  cuts,
  mix,
  onFloor,
  onWall,
  shade,
  smooth,
  type Hole,
} from '../grime';
import type { FacadeStyle } from './plan';

// Le facciate vissute (Phil, 24 dicembre: «il gioco ha uno stile gritty»): trent'anni di pioggia, umido e toppe. Ogni
// facciata ha una crosta di colore (BuildContext.skin): pannelli di toni diversi, nero di pioggia sotto il tetto, umido
// che sale da terra. Sopra (decal): colature sotto i davanzali, intonaco caduto, catrame sui giunti, rettangoli
// ridipinti e scritte a mano. Niente urti, niente numeri presi al generatore della città.

const SOOT: RGB = [0.24, 0.225, 0.2];
const DAMP: RGB = [0.25, 0.255, 0.205];
const RUST: RGB = [0.4, 0.25, 0.15];
const TAR: RGB = [0.17, 0.165, 0.16];
const MORTAR: RGB = [0.5, 0.48, 0.44];
const BRICK: RGB = [0.5, 0.29, 0.21];
const BARE: RGB = [0.44, 0.425, 0.39];
const SALT: RGB = [0.78, 0.76, 0.72];
const FELT: RGB = [0.27, 0.26, 0.25];
const DUSTY: RGB = [0.45, 0.42, 0.36];
const PUDDLE: RGB = [0.2, 0.215, 0.23];
const COVER: RGB[] = [
  [0.62, 0.6, 0.53],
  [0.43, 0.47, 0.41],
  [0.46, 0.48, 0.5],
  [0.55, 0.48, 0.38],
];
const INK: RGB[] = [
  [0.1, 0.1, 0.12],
  [0.14, 0.2, 0.42],
  [0.5, 0.12, 0.1],
  [0.84, 0.82, 0.76],
];
/** quanto stanno davanti al muro: la crosta, le macchie, le toppe, il catrame (sopra ai giunti di building.ts) */
const CRUST = 0.012,
  STAIN = 0.017,
  PATCH = 0.021,
  SEAL = 0.036,
  WRITTEN = 0.04;

export interface Front {
  /** lunghezza e altezza della facciata */
  len: number;
  top: number;
  /** il punto t della facciata (dal centro) nel mondo, a terra */
  at(t: number): [number, number];
  nx: number;
  nz: number;
}
export interface FrontWear {
  color: RGB;
  seed: number;
  style?: FacadeStyle;
  /** dove non c'è muro o c'è già altro: portoni, portefinestre, nicchie, serrande */
  holes?: Hole[];
  /** da dove scende l'acqua: centro, quota, mezza larghezza; `rust` per i balconi */
  sills?: { t: number; y: number; half: number; rust?: boolean }[];
  /** dove passa la gente: lì vicino si scrive e si ridipinge */
  doors?: number[];
  /** le colonne dei pannelli (posti dei giunti) */
  joints?: number[];
  /** quanto è messa male, da 0 a 1 */
  wear?: number;
  /** niente toppe né scritte: solo toni, pioggia e umido */
  plain?: boolean;
}

/** Il catrame di un tetto piatto: teli scuri, toppe nere, ghiaia, l'acqua che ristagna. `top` è la quota della lastra. */
export function wearRoof(
  ctx: BuildContext,
  x: number,
  z: number,
  w: number,
  d: number,
  top: number,
  seed: number,
) {
  const rnd = mulberry32(seed ^ 0x700f);
  const roof = new Skin(ctx.decal, onFloor(x, top, z), 16);
  const [hw, hd] = [w / 2, d / 2];
  const strip = 1.9;
  const felt = (u: number, v: number, cu: number): RGB => {
    const c = shade(FELT, 0.82 + 0.3 * cellHash(Math.floor((cu + hw) / strip), 3, seed));
    const r = shade(c, 0.8 + 0.4 * blur(u / 3.1, v / 3.1, seed));
    return mix(r, DUSTY, smooth((blur(u / 5 + 7, v / 5, seed + 1) - 0.5) / 0.35) * 0.7);
  };
  roof.sheet(cuts(-hw, hw, strip), cuts(-hd, hd, 1.7), 0.02, felt);
  for (let i = 0; i < (w * d) / 70; i++) {
    const [u, v] = [(rnd() - 0.5) * (w - 3), (rnd() - 0.5) * (d - 3)];
    const [a, b] = [0.5 + rnd() * 1.1, 0.4 + rnd() * 0.8];
    if (rnd() < 0.55)
      roof.rect(u - a, u + a, v - b, v + b, 0.028, shade(TAR, 0.8 + rnd() * 0.5), 0.1, rnd);
    else roof.blob(u, v, a * 1.3, b * 1.3, 0.028, PUDDLE, (p, q) => shade(felt(p, q, p), 0.7), rnd);
  }
  for (let u = -hw + strip; u < hw - 0.4; u += strip)
    if (rnd() < 0.7)
      roof.ribbon(
        Array.from({ length: 7 }, (_, i): [number, number] => [
          u + (rnd() - 0.5) * 0.08,
          -hd + 0.1 + ((d - 0.2) * i) / 6,
        ]),
        0.13,
        0.034,
        TAR,
      );
  roof.done();
}

export function wearFront(ctx: BuildContext, f: Front, o: FrontWear) {
  const { color, seed, holes = [], sills = [], doors = [], wear = 0.6 } = o;
  const { len, top } = f;
  const half = len / 2;
  const rnd = mulberry32(seed ^ 0x6d0f);
  const k = (n: number) => seed + n * 7919;
  const [ox, oz] = f.at(0);
  const along: [number, number] = f.nx === 0 ? [1, 0] : [0, 1];
  const place = onWall([ox, 0, oz], along, [f.nx, f.nz]);
  const crust = new Skin(ctx.skin ?? ctx.decal, place, 12);
  const dirt = new Skin(ctx.decal, place, 12);
  const brick = o.style === 'mattoni';
  const joints = brick ? [] : (o.joints ?? []);

  /** il pannello di un punto: ognuno è di una colata diversa, qualcuno è stato cambiato o ridipinto */
  const panel = (t: number, y: number): RGB => {
    if (!joints.length) return color;
    let c = 0;
    while (c < joints.length && joints[c]! < t) c++;
    const h = cellHash(c, Math.floor(y / FLOOR_H), k(1));
    const base = shade(color, 0.82 + 0.26 * cellHash(c, Math.floor(y / FLOOR_H), k(2)));
    return h < 0.07 * wear * 1.6
      ? mix(base, COVER[Math.floor(h * 991) % COVER.length]!, 0.45)
      : base;
  };
  /** quello che ci ha fatto il tempo */
  const aged = (c: RGB, t: number, y: number): RGB => {
    const large = blur(t / 7 + 3, y / 5, k(3)),
      col = blur(t / 0.9, y / 9, k(4)),
      fine = blur(t / 2.1, y / 1.7, k(5));
    let r = shade(c, 0.74 + 0.32 * large + 0.13 * fine);
    // l'acqua scende dal tetto a strisce, più lunghe dove la grondaia perde
    const run = 0.9 + 5.5 * col * col;
    r = mix(r, SOOT, smooth(1 - (top - y) / run) * (0.42 + 0.36 * wear));
    r = mix(r, SOOT, smooth((col - 0.55) / 0.3) * 0.5 * wear * (0.4 + 0.6 * fine));
    // l'umido che sale
    const rise = 0.5 + 2.6 * blur(t / 2.6, 0, k(6)) * (0.4 + wear * 0.7);
    return mix(r, DAMP, smooth(1 - y / rise) * (0.55 + 0.35 * wear));
  };
  const tone = (t: number, y: number, ct: number, cy: number) => aged(panel(ct, cy), t, y);
  /** il colore del muro in un punto qualsiasi, per far sfumare le macchie */
  const wall = (t: number, y: number) => aged(panel(t, y), t, y);

  const floors = Math.max(1, Math.floor((top + 0.01) / FLOOR_H));
  const ys = [0, 0.3, 0.75, 1.35];
  for (let fl = 0; fl < floors; fl++) {
    if (fl) ys.push(fl * FLOOR_H);
    ys.push(fl * FLOOR_H + FLOOR_H / 2 + (fl ? 0 : 0.65));
  }
  ys.push(top - 0.9, top);
  const rows = [...new Set([...ys, ...holes.flatMap((h) => [h[2], h[3]])])]
    .filter((y) => y >= 0 && y <= top)
    .sort((a, b) => a - b)
    .filter((y, i, a) => !i || y - a[i - 1]! > 0.01);
  const us = cuts(-half, half, 0.95, [...joints, ...holes.flatMap((h) => [h[0], h[1]])]);
  crust.sheet(us, rows, CRUST, tone, holes);
  crust.done();

  const clearAt = (t: number, y: number, r: number) =>
    Math.abs(t) + r * 0.4 < half &&
    holes.every((h) => t + r < h[0] || t - r > h[1] || y + r < h[2] || y - r > h[3]);

  // colature: due per davanzale quasi sempre, lunghe quanto capita; dai balconi scende la ruggine dei ferri
  for (const s of sills) {
    const n = rnd() < 0.2 ? 0 : rnd() < 0.55 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const t =
        s.t + (i === 0 ? -1 : i === 1 ? 1 : rnd() * 1.4 - 0.7) * s.half * (0.75 + rnd() * 0.22);
      const l = (0.6 + rnd() * rnd() * 3) * (0.7 + wear * 0.5);
      const w = 0.24 + rnd() * 0.34;
      if (!clearAt(t, s.y - l / 2, l / 2)) continue;
      const dark = mix(wall(t, s.y), s.rust && rnd() < 0.6 ? RUST : SOOT, 0.62 + rnd() * 0.3);
      dirt.drip(t, s.y, w, Math.min(l, s.y - 0.05), STAIN, dark, wall, (rnd() - 0.5) * 0.08);
    }
  }
  if (o.plain) return dirt.done();

  // l'intonaco caduto: in basso e negli angoli, dove batte l'acqua. Il bordo chiaro, sotto il cemento o i mattoni
  const area = len * Math.min(top, 14);
  const under = brick ? null : cellHash(1, 1, seed) < 0.45 ? BRICK : BARE;
  for (let i = 0; i < Math.round((area / 34) * wear); i++) {
    const low = rnd() < 0.62;
    const r = 0.3 + rnd() * rnd() * (low ? 1.9 : 1.3);
    const t = rnd() < 0.3 ? (rnd() < 0.5 ? -1 : 1) * (half - 0.2 - rnd()) : (rnd() * 2 - 1) * half;
    const y = low ? 0.1 + rnd() * 1.1 : 1 + rnd() * (top - 1.5);
    const ry = r * (0.5 + rnd() * 0.5);
    if (!clearAt(t, y, Math.max(r, ry) * 1.15)) continue;
    if (!under) {
      // il mattone a vista non perde intonaco: fiorisce il salnitro, o ci hanno passato il cemento
      if (rnd() < 0.6)
        dirt.blob(t, y, r * 1.6, ry * 1.3, STAIN, mix(wall(t, y), SALT, 0.5), wall, rnd);
      else
        dirt.rect(
          t - r,
          t + r,
          y - ry,
          y + ry,
          PATCH,
          shade(MORTAR, 0.8 + rnd() * 0.25),
          0.09,
          rnd,
        );
      continue;
    }
    // il bordo e il fondo hanno la stessa sagoma
    const shape = Math.floor(rnd() * 1e9);
    const same = () => mulberry32(shape);
    dirt.blob(
      t,
      y,
      r * 1.12,
      ry * 1.14,
      STAIN,
      mix(color, SALT, 0.45),
      mix(color, SALT, 0.35),
      same(),
      10,
    );
    const c = shade(under, 0.86 + rnd() * 0.2);
    dirt.blob(t - 0.02, y + 0.03, r, ry, PATCH, c, shade(c, 0.78), same(), 10);
    // i corsi dei mattoni che si vedono sotto
    if (under === BRICK)
      for (let q = -1; q <= 1; q++) {
        const w = r * 0.62 * Math.sqrt(1 - (q * 0.5) ** 2);
        const yy = y + q * ry * 0.4;
        dirt.ribbon(
          [
            [t - w, yy],
            [t + w, yy + (rnd() - 0.5) * 0.02],
          ],
          0.035,
          PATCH + 0.005,
          mix(under, MORTAR, 0.7),
        );
      }
  }

  // il catrame (o la malta) passato a mano sui giunti che perdono
  const seal = cellHash(2, 3, seed) < 0.6 ? TAR : MORTAR;
  const line = (a: [number, number], b: [number, number]) => {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7));
    const pts = Array.from({ length: n + 1 }, (_, i): [number, number] => [
      a[0] + ((b[0] - a[0]) * i) / n + (rnd() - 0.5) * 0.05,
      a[1] + ((b[1] - a[1]) * i) / n + (rnd() - 0.5) * 0.05,
    ]);
    const w = 0.11 + rnd() * 0.09;
    dirt.ribbon(pts, () => w * (0.75 + rnd() * 0.5), SEAL, shade(seal, 0.9 + rnd() * 0.25));
  };
  for (const [i, t] of joints.entries())
    for (let fl = 1; fl < floors; fl++) {
      if (cellHash(i, fl, k(8)) > 0.34 * wear + 0.08) continue;
      const y = fl * FLOOR_H;
      if (clearAt(t, y + 1.4, 0.8)) line([t, y + 0.05], [t, y + FLOOR_H - 0.05]);
      const next = joints[i + 1];
      if (next && rnd() < 0.5 && o.style !== 'fasce' && clearAt((t + next) / 2, y, 0.3))
        line([t, y], [next, y]);
    }

  // vicino ai portoni il comune ha ridipinto le scritte col primo colore che aveva, e la gente ha ricominciato
  const spots = [...doors.flatMap((d) => [d - 2.6, d + 2.6]), -half + 1.8, half - 1.8];
  for (const s of spots) {
    if (rnd() > 0.34 + 0.4 * wear) continue;
    const t = s + (rnd() - 0.5) * 1.4;
    const [w, h] = [0.55 + rnd() * 0.9, 0.35 + rnd() * 0.45];
    const y = 0.75 + rnd() * 0.75;
    if (!clearAt(t, y, w * 0.8)) continue;
    const covered = rnd() < 0.55;
    if (covered)
      dirt.rect(
        t - w,
        t + w,
        y - h,
        y + h,
        PATCH + 0.002,
        COVER[Math.floor(rnd() * COVER.length)]!,
        0.06,
        rnd,
      );
    if (covered && rnd() < 0.4) continue;
    const word = WORDS[Math.floor(rnd() * WORDS.length)]!;
    const size = 0.26 + rnd() * 0.2;
    const ink = INK[Math.floor(rnd() * INK.length)]!;
    dirt.scrawl(
      word,
      t - dirt.way * word.length * size * 0.36,
      y - size / 2,
      size,
      WRITTEN,
      ink,
      rnd,
    );
  }
  // le crepe dagli spigoli
  for (let i = 0; i < Math.round((len / 14) * wear); i++) {
    const t = (rnd() * 2 - 1) * (half - 1),
      y = rnd() * top * 0.8;
    if (clearAt(t, y, 0.9))
      dirt.crack(t, y, rnd() * 6.3, 1.2 + rnd() * 2.4, 0.07, PATCH, shade(color, 0.42), rnd);
  }
  dirt.done();
}
