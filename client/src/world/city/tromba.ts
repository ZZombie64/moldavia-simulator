import { mulberry32 } from '@game/shared';
import type { RGB } from '../../render/clay';
import { FLOOR_H, type BuildContext } from '../context';
import { Skin, onWall, type Hole } from '../grime';
import { INK, LIME, wornCeiling, wornFloor, wornWall } from '../pareti';

// I muri della tromba delle scale: vernice a olio fino a una riga tirata a mano, calce sopra, e trent'anni di gente.
// Sotto la vernice che si scrosta esce la mano di prima; sul soffitto dei pianerottoli le bruciature dei fiammiferi.
// Ogni palazzo ha il suo colore. Solo colore: muri e pavimenti restano dove li mette stairwell.ts.

/** la vernice di sopra e quella di prima */
const COATS: readonly (readonly [now: RGB, before: RGB])[] = [
  [
    [0.29, 0.44, 0.35],
    [0.4, 0.5, 0.58],
  ],
  [
    [0.32, 0.41, 0.5],
    [0.52, 0.55, 0.42],
  ],
  [
    [0.47, 0.35, 0.22],
    [0.38, 0.5, 0.42],
  ],
  [
    [0.36, 0.45, 0.43],
    [0.55, 0.42, 0.32],
  ],
];
const CONCRETE: RGB = [0.5, 0.48, 0.44];
/** le piastrelline degli ingressi */
const TILES: readonly (readonly [RGB, RGB])[] = [
  [
    [0.5, 0.42, 0.32],
    [0.37, 0.2, 0.15],
  ],
  [
    [0.48, 0.46, 0.4],
    [0.31, 0.32, 0.31],
  ],
];

/** un muro della tromba, in coordinate del palazzo: corre lungo `axis` alla coordinata `at` e guarda verso `n` */
export interface Run {
  axis: 'x' | 'z';
  at: number;
  n: 1 | -1;
  a: number;
  b: number;
  holes?: Hole[];
  /** il posto del numero del piano (mark): lì niente scritte */
  number?: number;
}

export function stairPaint(ctx: BuildContext, seed: number, x: number, z: number, floors: number) {
  const rnd = mulberry32(seed ^ 0x51a7);
  rnd();
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const [oil, old] = pick(COATS);
  const tiles = rnd() < 0.6 ? pick(TILES) : null;
  const numbers = pick(INK.slice(0, 3));
  let n = 0;

  /** i muri di un piano */
  const walls = (k: number, runs: Run[]) => {
    const y = k * FLOOR_H;
    for (const r of runs)
      wornWall({
        sheet: ctx.clay,
        marks: ctx.decal,
        place:
          r.axis === 'x'
            ? onWall([x, y, z + r.at], [1, 0], [0, r.n])
            : onWall([x + r.at, y, z], [0, 1], [r.n, 0]),
        a: r.a,
        b: r.b,
        top: FLOOR_H,
        holes: r.holes,
        oil,
        old,
        line: 1.5,
        seed: seed + 31 * ++n,
        // l'umido risale al piano terra e scende dal tetto all'ultimo
        rise: k === 0 ? 1 : 0,
        fall: k === floors - 1 ? 1 : 0,
        words: 0.75,
        leak: k === floors - 1 ? 0.9 : 0.35,
        keep: r.number === undefined ? undefined : [r.number, 0.3],
      });
  };

  /** il numero del piano, a pennello, dove si vede salendo */
  const mark = (k: number, r: Run) => {
    if (r.number === undefined) return;
    const skin = new Skin(ctx.decal, onWall([x + r.at, k * FLOOR_H, z], [0, 1], [r.n, 0]));
    skin.scrawl(String(k + 1), r.number - skin.way * 0.13, 1.72, 0.46, 0.016, numbers, rnd, 0.075);
    skin.done();
  };

  /** il pavimento di un pianerottolo (e il suo sotto, se `thick`): piastrelle o cemento, sporco verso i muri */
  const slab = (x0: number, x1: number, z0: number, z1: number, y: number, thick: number) => {
    const at = { batch: ctx.decal, x, z, x0, x1, z0, z1, seed: seed + 77 * ++n };
    wornFloor({ ...at, y }, tiles, CONCRETE);
    if (thick) wornCeiling({ ...at, y: y - thick }, LIME, 1);
  };
  return { walls, mark, slab };
}
