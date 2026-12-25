import { CITY_SEED, hashSeed, mulberry32, type VillaCellar } from '@game/shared';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { Skin, blur, cellHash, cuts, mix, onWall, shade, type Hole } from '../grime';
import { DUST, LIME, SOOT, wornCeiling, wornFloor, wornWall } from '../pareti';
import type { Taken } from './furnish';

// Le villette dentro, vissute: i muri dei modelli (blender/villette/case.py, cantine.py) sono lisci e uguali in tutte.
// Qui sopra ci va un foglio sottile: la calce col disegno passato a rullo, la fascia a olio che si scrosta, l'acqua del
// tetto, la fuliggine sopra le stufe; in cantina le pietre, i mattoni o il cemento. Misure come nei due script; niente
// urti e niente numeri del generatore dell'arredo.

/** il centro della casa in zero; il pavimento, quant'è alta la stanza, dentro i muri di fuori */
const F = 0.6;
const TALL = 2.55;
const [X, Z] = [3.7, 4.7];
/** la fascia dipinta del modello arriva qui, col listello sopra */
const DADO = 1;
const RAIL = 1.027;

/** un muro: corre lungo x o z alla coordinata `at`, guarda verso `n`; `lip`: l'intonaco del modello sporge di tanto */
type Run = readonly [axis: 'x' | 'z', at: number, n: 1 | -1, a: number, b: number, holes?: Hole[]];
/** cosa ci si fa: dove c'è il disegno a rullo, dove si cucina */
type Use = 'bella' | 'cucina' | 'andito';
interface VillaRoom {
  use: Use;
  walls: Run[];
  /** i soffitti: x0, x1, z0, z1 */
  roof: readonly (readonly [number, number, number, number])[];
}

const door = (a: number, b: number): Hole => [a - 0.07, b + 0.07, 0, 2.1];
const pane = (a: number, b: number, y0 = 0.9, y1 = 2.1): Hole => [
  a - 0.09,
  b + 0.09,
  y0 - 0.12,
  y1 + 0.1,
];
const FRONT = [pane(-3.3, -2.1), door(-0.45, 0.45), pane(2.1, 3.3)];
const REAR = [pane(-3.3, -2.3, 1, 2), pane(2.1, 3.3)];
const SIDE = pane(1.4, 2.6);
const [ANTE, POST] = [door(1.4, 2.3), door(-1, -0.1)];
/** le due facce di un tramezzo a 0,7 e a 0,5 */
const [IN, OUT, MID0, MID1] = [0.64, 0.76, 0.44, 0.56];

function plan(shape: 'casetta' | 'soffitta' | 'portico'): VillaRoom[] {
  const front = (s: 1 | -1): VillaRoom => ({
    use: 'bella',
    walls: [
      ['x', X, -1, ...(s > 0 ? ([OUT, Z] as const) : ([-Z, -OUT] as const)), FRONT],
      ['z', s * Z, s > 0 ? -1 : 1, MID1, X, [SIDE]],
      ['x', MID1, 1, ...(s > 0 ? ([OUT, Z] as const) : ([-Z, -OUT] as const))],
      ['z', s * OUT, s, MID1, X, [ANTE]],
    ],
    roof: [[MID1, X, s > 0 ? OUT : -Z, s > 0 ? Z : -OUT]],
  });
  if (shape === 'portico')
    return [
      front(-1),
      front(1),
      {
        use: 'cucina',
        walls: [
          ['x', -X, 1, -Z, 0.9, REAR],
          ['z', -Z, 1, -X, MID0],
          ['x', MID0, -1, -Z, 0.9, [door(-0.45, 0.45)]],
          ['z', 0.9, -1, -X, MID0, [POST]],
        ],
        roof: [[-X, MID0, -Z, 0.9]],
      },
      {
        use: 'bella',
        walls: [
          ['x', -X, 1, 1.02, Z, REAR],
          ['z', Z, -1, -X, MID0, [pane(-2.6, -1.4)]],
          ['x', MID0, -1, 1.02, Z],
          ['z', 1.02, 1, -X, MID0, [POST]],
        ],
        roof: [[-X, MID0, 1.02, Z]],
      },
      {
        use: 'andito',
        walls: [
          ['z', -IN, 1, MID1, X, [ANTE]],
          ['z', IN, -1, MID1, X, [ANTE]],
          ['x', MID1, 1, -IN, IN, [door(-0.45, 0.45)]],
        ],
        roof: [[MID1, X, -IN, IN]],
      },
    ];
  const small = shape === 'casetta';
  return [
    front(-1),
    front(1),
    {
      use: 'cucina',
      walls: [
        ['x', -X, 1, -Z, -OUT, REAR],
        ['z', -Z, 1, -X, MID0],
        ['x', MID0, -1, -Z, -OUT],
        ['z', -OUT, -1, -X, MID0, [POST]],
      ],
      roof: [[-X, MID0, -Z, -OUT]],
    },
    {
      use: 'bella',
      walls: [
        // nella casetta il vano della scala mangia un angolo della stanza
        ['x', -X, 1, small ? 1.72 : OUT, Z, REAR],
        ['z', Z, -1, -X, MID0, small ? [pane(-2.6, -1.4)] : []],
        ['x', MID0, -1, OUT, Z],
        ['z', OUT, 1, small ? -1.09 : -X, MID0, [POST]],
        ...(small ? ([['z', 1.72, 1, -X, -1.09]] as const) : []),
      ],
      roof: small ? [[-X, MID0, 1.72, Z]] : [[-X, MID0, OUT, 3.6]],
    },
    {
      use: 'andito',
      walls: [
        ['z', -IN, 1, -X, X, [POST, ANTE]],
        ['z', IN, -1, small ? -1.15 : -X, X, [POST, ANTE]],
      ],
      roof: [[small ? -1.2 : -X, X, -IN, IN]],
    },
  ];
}

/** colori del rullo: ocra, ruggine, verde, blu */
const INKS: readonly RGB[] = [
  [0.6, 0.45, 0.22],
  [0.55, 0.28, 0.2],
  [0.33, 0.45, 0.32],
  [0.32, 0.42, 0.56],
];
/** la calce di ogni stanza: una punta di colore nel secchio */
const WASHES: readonly RGB[] = [LIME, [0.72, 0.66, 0.48], [0.62, 0.68, 0.6], [0.6, 0.66, 0.7]];

export interface VillaWear {
  id: string;
  shape: 'casetta' | 'soffitta' | 'portico';
  cellar: VillaCellar;
  /** la fascia dipinta */
  dado: RGB;
  /** −1 povera, 1 benestante */
  wealth: number;
  furniture: readonly Taken[];
}

/** quello che sta contro un muro, come buchi (lungo il muro, altezza dal pavimento `floor`) */
function against(taken: readonly Taken[], [axis, at, , a, b]: Run, floor: number): Hole[] {
  const out: Hole[] = [];
  for (const t of taken) {
    const [d0, d1, e0, e1] = axis === 'x' ? [t.u0, t.u1, t.v0, t.v1] : [t.v0, t.v1, t.u0, t.u1];
    if (at < d0 - 0.2 || at > d1 + 0.2 || e1 < a || e0 > b) continue;
    if (t.y1 < floor || t.y0 > floor + TALL) continue;
    out.push([e0, e1, t.y0 - floor, t.y1 - floor]);
  }
  return out;
}

const facing = ([axis, at, n]: Run, floor: number) =>
  axis === 'x' ? onWall([at, floor, 0], [0, 1], [n, 0]) : onWall([0, floor, at], [1, 0], [0, n]);

/** Le stanze di sotto e la cantina, con quello che gli anni ci hanno fatto. */
export function wearVilla(ctx: BuildContext, v: VillaWear) {
  const rnd = mulberry32(hashSeed(CITY_SEED, `${v.id}/usura`));
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const poor = v.wealth < 0 ? 1.5 : v.wealth > 0 ? 0.55 : 1;
  const old = mix(pick(INKS), LIME, 0.35);
  for (const room of plan(v.shape)) {
    const lime = shade(
      room.use === 'bella' ? pick(WASHES) : LIME,
      room.use === 'cucina' ? 1 : 1.13,
    );
    const roller =
      room.use === 'bella'
        ? { color: pick(INKS), kind: Math.floor(rnd() * 3), step: 0.36 + rnd() * 0.08 }
        : undefined;
    for (const run of room.walls) {
      const [axis, at, , a, b, holes = []] = run;
      // i muri di fuori hanno un centimetro d'intonaco in più
      const lip = Math.abs(at) === (axis === 'x' ? X : Z) ? 0.01 : 0;
      const seed = Math.floor(rnd() * 1e9);
      const wall = {
        sheet: ctx.decal,
        marks: ctx.decal,
        place: facing(run, F),
        a,
        b,
        holes,
        avoid: against(v.furniture, run, F),
        oil: shade(v.dado, 0.95),
        old,
        lime,
        seed,
      };
      // la calce sopra il listello, e la fascia sotto, che nel modello sporge un po' di più
      wornWall({
        ...wall,
        out: lip + 0.003,
        from: RAIL,
        line: RAIL - 0.05,
        top: TALL,
        peel: 0,
        fall: lip ? 0.75 * poor : 0.35,
        leak: 0.3 * poor,
        roller,
      });
      wornWall({
        ...wall,
        out: lip + 0.015,
        from: 0.1,
        line: 9,
        top: DADO - 0.002,
        rise: lip ? 0.8 : 0.4,
        peel: 0.55 * poor,
        leak: 0,
      });
    }
    for (const [x0, x1, z0, z1] of room.roof)
      wornCeiling(
        {
          batch: ctx.decal,
          x: 0,
          y: F + TALL - 0.011,
          z: 0,
          x0,
          x1,
          z0,
          z1,
          seed: Math.floor(rnd() * 1e9),
        },
        shade(LIME, room.use === 'cucina' ? 0.86 : 1.02),
      );
  }
  soot(ctx, v, rnd);
  wearCellar(ctx, v, rnd);
}

/** la fuliggine: un'ombra di fumo sul muro sopra ogni stufa */
function soot(ctx: BuildContext, v: VillaWear, rnd: () => number) {
  for (const t of v.furniture) {
    if (t.id !== 'stufa-mattoni' && t.id !== 'cucina-economica') continue;
    // contro quale dei muri di fianco sta
    const left = (t.u0 + t.u1) / 2 < 0;
    const run: Run = ['x', left ? -X : MID1, 1, t.v0, t.v1];
    const s = new Skin(ctx.decal, facing(run, F));
    const c = (t.v0 + t.v1) / 2;
    const out = left ? 0.026 : 0.016;
    for (const [dy, r, k] of [
      [1.95, 0.42, 0.3],
      [2.2, 0.55, 0.42],
    ] as const) {
      const dark = (p: number, q: number) => mix(LIME, SOOT, k * (0.8 + 0.4 * blur(p, q, 71)));
      s.blob(c, Math.min(dy, TALL - r * 0.5), r, r * 0.45, out + k / 100, dark, LIME, rnd, 12, 0.4);
    }
    s.done();
  }
}

// ---------------------------------------------------------------- le cantine
const [DOWN, DEEP] = [-2, 2.42];
/** come RECT in cantine.py */
const RECT: Record<VillaCellar, readonly [number, number, number, number]> = {
  terra: [-3.7, -0.3, -4.7, -0.8],
  volta: [-3.7, -0.3, -4.7, 3.6],
  distilleria: [-3.7, 3.7, -4.7, -0.8],
};
/** la finestrella, dal pavimento della cantina */
const VENT: Hole = [-2.72, -1.83, 1.93, 2.6];

interface Masonry {
  /** quanto è alto un corso e quanto è lunga una pietra */
  row: number;
  long: number;
  /** quanto sono storte */
  rough: number;
  stone(k: number): RGB;
  mortar: RGB;
}
const RUBBLE: Masonry = {
  row: 0.24,
  long: 0.44,
  rough: 0.055,
  stone: (k) => mix([0.36, 0.34, 0.3], [0.5, 0.46, 0.38], k),
  mortar: [0.24, 0.215, 0.18],
};
const BRICK: Masonry = {
  row: 0.125,
  long: 0.32,
  rough: 0.012,
  stone: (k) => mix([0.38, 0.19, 0.13], [0.54, 0.31, 0.2], k),
  mortar: [0.36, 0.31, 0.26],
};

/** un muro di pietre (o mattoni) a corsi: la malta dietro, i pezzi davanti; in basso l'umido, in alto il fumo */
function masonry(ctx: BuildContext, run: Run, top: number, out: number, m: Masonry, seed: number) {
  const [, , , a, b, holes = []] = run;
  const s = new Skin(ctx.decal, facing(run, DOWN));
  const wet = (c: RGB, t: number, h: number) => {
    const damp = Math.max(0, 1 - h / (0.4 + 0.9 * blur(t, 3, seed)));
    const salt = Math.max(0, blur(t * 0.8, h * 1.1, seed + 1) - 0.62) * 1.6;
    return shade(mix(mix(c, [0.17, 0.2, 0.13], damp * 0.6), LIME, salt), 1 - 0.25 * (h / DEEP));
  };
  s.sheet(
    cuts(
      a,
      b,
      0.8,
      holes.flatMap((q) => [q[0], q[1]]),
    ),
    cuts(
      0,
      top,
      0.8,
      holes.flatMap((q) => [q[2], q[3]]),
    ),
    out,
    (t, h) => wet(m.mortar, t, h),
    holes,
  );
  const rows = Math.max(1, Math.round(top / m.row));
  for (let j = 0; j < rows; j++) {
    const [h0, h1] = [(j * top) / rows, ((j + 1) * top) / rows];
    for (let t = a - m.long * cellHash(j, 0, seed), i = 1; t < b; i++) {
      const l = m.long * (0.65 + 0.7 * cellHash(j, i, seed));
      const [t0, t1] = [Math.max(a, t) + 0.014, Math.min(b, t + l) - 0.014];
      t += l;
      const k = cellHash(i, j, seed + 2);
      // qualcuna manca
      if (t1 - t0 < 0.07 || k < 0.04) continue;
      if (holes.some((q) => t1 > q[0] && t0 < q[1] && h1 > q[2] && h0 < q[3])) continue;
      const off = (n: number) => (cellHash(i * 4 + n, j, seed + 3) - 0.5) * m.rough;
      const g = 0.012;
      const pts: [number, number][] = [
        [t0 + Math.abs(off(0)), h0 + g + Math.abs(off(1))],
        [t1 - Math.abs(off(2)), h0 + g + Math.abs(off(3))],
        [t1 - Math.abs(off(1)), h1 - g - Math.abs(off(0))],
        [t0 + Math.abs(off(3)), h1 - g - Math.abs(off(2))],
      ];
      const c = m.stone(k);
      s.add(
        pts,
        out + 0.005,
        // la luce viene dall'alto: il bordo di sotto è in ombra
        pts.map(([p, q], n) => shade(wet(c, p, q), n < 2 ? 0.78 : 1.1)),
        [0, 1, 2, 0, 2, 3],
      );
    }
  }
  s.done();
}

function wearCellar(ctx: BuildContext, v: VillaWear, rnd: () => number) {
  const [x0, x1, z0, z1] = RECT[v.cellar];
  const seed = () => Math.floor(rnd() * 1e9);
  const sides: Run[] = [
    ['x', x0, 1, z0, z1, [VENT]],
    ['x', x1, -1, z0, z1],
    ['z', z0, 1, x0, x1],
    ['z', z1, -1, x0, x1],
  ];
  const floor = { batch: ctx.decal, x: 0, y: DOWN + 0.004, z: 0, x0, x1, z0, z1, seed: seed() };
  if (v.cellar === 'terra') {
    // le pietre del modello, piatte e sparse, sporgono tre centimetri: questo muro ci passa davanti
    for (const w of sides) masonry(ctx, w, DEEP, 0.034, RUBBLE, seed());
    return wornFloor(floor, null, [0.36, 0.28, 0.2]);
  }
  if (v.cellar === 'volta') {
    sides.forEach((w, i) => {
      // in fondo ci sono le nicchie delle bottiglie
      const niches: Hole[] = [[-3.12, -0.88, 0.48, 1.4]];
      masonry(
        ctx,
        i === 3 ? [w[0], w[1], w[2], w[3], w[4], niches] : w,
        DEEP,
        0.016,
        BRICK,
        seed(),
      );
    });
    return;
  }
  // la distilleria: cemento, la calce verde fino a mezza altezza, il muro in mezzo col passaggio
  const gap: Hole = [-3.17, -1.83, 0, 2.12];
  const [m0, m1] = [-0.1, 0.1];
  for (const [i, w] of (
    [
      ['x', x0, 1, z0, z1, [VENT]],
      ['x', m0, -1, z0, z1, [gap]],
      ['x', m1, 1, z0, z1, [gap]],
      ['x', x1, -1, z0, z1],
      ['z', z0, 1, x0, m0],
      ['z', z0, 1, m1, x1],
      ['z', z1, -1, x0, m0],
      ['z', z1, -1, m1, x1],
    ] as Run[]
  ).entries())
    wornWall({
      sheet: ctx.decal,
      marks: ctx.decal,
      place: facing(w, DOWN),
      a: w[3],
      b: w[4],
      holes: w[5] ?? [],
      avoid: against(v.furniture, w, DOWN),
      top: DEEP,
      out: i === 1 || i === 2 ? 0.004 : 0.026,
      oil: [0.33, 0.42, 0.34],
      old: [0.5, 0.49, 0.44],
      lime: [0.47, 0.46, 0.42],
      line: 1.1,
      seed: seed(),
      rise: 1,
      fall: 0.5,
      peel: 1,
      leak: 0.7,
    });
  for (const [a, b] of [
    [x0, m0],
    [m1, x1],
  ] as const)
    wornFloor({ ...floor, x0: a, x1: b, seed: seed() }, null, mix([0.46, 0.45, 0.42], DUST, 0.2));
}

/** dove pendono le lampadine del modello (`luce_cantina`): la luce sta un palmo sotto, se no la fa sparire il filo */
export const CELLAR_BULBS: Record<VillaCellar, readonly (readonly [number, number, number])[]> = {
  terra: [[-2, -0.3, -3.5]],
  volta: [
    [-2, -0.5, -3.6],
    [-2, -0.5, 1.4],
  ],
  distilleria: [
    [-2, -0.3, -3.5],
    [1.9, -0.3, -2.7],
  ],
};
