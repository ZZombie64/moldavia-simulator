import { mulberry32 } from '@game/shared';
import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import { FLOOR_H, PALETTE, addLight, solid, type BuildContext } from '../context';
import type { Building } from './plan';
import { LIFT_WELL } from '../garage/layout';

/**
 * Il palazzo del garage: pieno (niente scala né appartamenti: le case da svaligiare stanno negli
 * altri cortili), tranne il garage al piano terra fra base.x0 e base.x1 con la saracinesca alzata.
 */
export function buildBaseBuilding(ctx: BuildContext, b: Building) {
  const base = b.base!;
  const H = b.floors * FLOOR_H + 0.4;
  const fz = b.d / 2;
  const X = (lx: number) => b.x + lx;
  const Z = (lz: number) => b.z + lz;
  const box = (
    lx0: number,
    lx1: number,
    y0: number,
    y1: number,
    lz0: number,
    lz1: number,
    color: RGB,
    isSolid = true,
  ) => {
    const args = [
      X((lx0 + lx1) / 2),
      (y0 + y1) / 2,
      Z((lz0 + lz1) / 2),
      lx1 - lx0,
      y1 - y0,
      lz1 - lz0,
      color,
    ] as const;
    if (isSolid) solid(ctx, ...args);
    else ctx.clay.box(...args);
  };
  if (base.x0 > -b.w / 2) box(-b.w / 2, base.x0, 0, H, -fz, fz, b.color);
  box(base.x1, b.w / 2, 0, H, -fz, fz, b.color);
  const { x0, x1, door } = base;
  const CEIL = 2.6;
  const T = 0.3;
  // palazzo sopra la base; sopra il ponte il solaio è sfondato, se no la macchina sollevata ci sbatte
  const { x0: sx0, x1: sx1, z0: sz0, z1: sz1, top } = LIFT_WELL;
  box(x0, x1, top, H, -fz, fz, b.color);
  box(x0, sx0, CEIL, top, -fz, fz, b.color);
  box(sx1, x1, CEIL, top, -fz, fz, b.color);
  box(sx0, sx1, CEIL, top, -fz, sz0, b.color);
  box(sx0, sx1, CEIL, top, sz1, fz, b.color);
  box(x0, x0 + T, 0, CEIL, -fz, fz, b.color);
  box(x1 - T, x1, 0, CEIL, -fz, fz, b.color);
  box(x0, x1, 0, CEIL, -fz, -fz + T, b.color);
  // garage: saracinesca larga, alzata
  box(x0, door - 1.6, 0, CEIL, fz - T, fz, b.color);
  box(door + 1.6, x1, 0, CEIL, fz - T, fz, b.color);
  box(door - 1.6, door + 1.6, 2.3, CEIL, fz - T, fz, b.color);
  const ix0 = x0 + T,
    ix1 = x1 - T,
    iz0 = -fz + T,
    iz1 = fz - T;
  // pavimento, pareti scrostate, tubi del riscaldamento sul soffitto
  box(ix0, ix1, 0, 0.03, iz0, iz1, [0.36, 0.33, 0.29], false);
  for (const [a, c] of [
    [ix0, ix0 + 0.03],
    [ix1 - 0.03, ix1],
  ] as const) {
    box(a, c, 0, 1.2, iz0, iz1, [0.3, 0.27, 0.23], false);
    box(a, c, 1.2, CEIL, iz0, iz1, [0.54, 0.5, 0.42], false);
  }
  box(ix0, ix1, 0, 1.2, iz0, iz0 + 0.03, [0.3, 0.27, 0.23], false);
  box(ix0, ix1, 1.2, CEIL, iz0, iz0 + 0.03, [0.54, 0.5, 0.42], false);
  // la parete del portone, ai due lati dell'apertura
  for (const [a, c] of [
    [ix0, door - 1.6],
    [door + 1.6, ix1],
  ] as const) {
    box(a, c, 0, 1.2, iz1 - 0.03, iz1, [0.3, 0.27, 0.23], false);
    box(a, c, 1.2, CEIL, iz1 - 0.03, iz1, [0.54, 0.5, 0.42], false);
  }
  for (const pz of [-5.0, -4.65]) box(ix0, ix1, 2.35, 2.5, pz, pz + 0.15, [0.45, 0.3, 0.2], false);
  // saracinesca arrotolata sopra l'apertura, lampadina fuori
  ctx.clay.box(X(door), 2.42, Z(fz + 0.2), 3.4, 0.28, 0.32, PALETTE.metal);
  stampAsset(ctx, 'lampadina', X(door + 1.9), 2.3, Z(fz + 0.12), 0, { n: 0 });
  addLight(ctx, X(door + 1.9), 2.25, Z(fz + 0.4), PALETTE.bulb, 1.4, 7);
}

/** fino a dove arriva lo stemma, dal centro della facciata: lì niente finestre */
export const EMBLEM_HALF = 5.9;
/** blu, giallo, rosso: da sinistra a destra per chi guarda il palazzo dal cortile */
const FLAG: RGB[] = [
  [0.05, 0.16, 0.55],
  [0.96, 0.78, 0.08],
  [0.74, 0.07, 0.11],
];

/**
 * La facciata sul cortile (lato sud) è una bandiera moldava dipinta dalla banda: tre fasce larghe quanto
 * un terzo del palazzo, da terra al tetto, con lo stemma in mezzo. A pannelli, ognuno con la sua mano di
 * vernice; si ferma attorno alla saracinesca.
 */
export function paintFlag(ctx: BuildContext, b: Building) {
  const base = b.base!;
  const rnd = mulberry32(2708);
  const H = b.floors * FLOOR_H + 0.4;
  const z = b.z + b.d / 2 + 0.02;
  const third = b.w / 3;
  const gap = [base.door - 1.6, base.door + 1.6] as const;
  const paint = (x0: number, x1: number, y0: number, y1: number, c: RGB) => {
    const k = 0.93 + rnd() * 0.12;
    ctx.decal.box(b.x + (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, 0.02, [
      c[0] * k,
      c[1] * k,
      c[2] * k,
    ]);
  };
  FLAG.forEach((c, i) => {
    const a = -b.w / 2 + i * third;
    for (let p = 0; p < 6; p++)
      for (let fl = 0; fl < b.floors; fl++) {
        const x0 = a + (p * third) / 6,
          x1 = a + ((p + 1) * third) / 6;
        const y0 = fl * FLOOR_H,
          y1 = fl === b.floors - 1 ? H : y0 + FLOOR_H;
        if (fl || x1 <= gap[0] || x0 >= gap[1]) {
          paint(x0, x1, y0, y1, c);
          continue;
        }
        // attorno all'apertura del garage
        paint(x0, x1, 2.3, y1, c);
        if (x0 < gap[0]) paint(x0, gap[0], y0, 2.3, c);
        if (x1 > gap[1]) paint(gap[1], x1, y0, 2.3, c);
      }
  });
  stampAsset(ctx, 'stemma-moldavo', b.x, 8.6, z + 0.01, -Math.PI / 2, { scale: 1.18 });
}
