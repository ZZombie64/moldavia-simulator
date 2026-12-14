import { mulberry32 } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { FLOOR_H, PALETTE, addLight, solid, type BuildContext } from '../context';
import type { Building } from './plan';
import { car } from './streets';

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
  box(x0, x1, CEIL, H, -fz, fz, b.color); // palazzo sopra la base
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
  box(ix0, ix1, 0, 0.03, iz0, iz1, [0.42, 0.4, 0.37], false);
  for (const [a, c] of [
    [ix0, ix0 + 0.03],
    [ix1 - 0.03, ix1],
  ] as const) {
    box(a, c, 0, 1.2, iz0, iz1, [0.36, 0.33, 0.3], false);
    box(a, c, 1.2, CEIL, iz0, iz1, [0.62, 0.6, 0.55], false);
  }
  box(ix0, ix1, 0, 1.2, iz0, iz0 + 0.03, [0.36, 0.33, 0.3], false);
  box(ix0, ix1, 1.2, CEIL, iz0, iz0 + 0.03, [0.62, 0.6, 0.55], false);
  for (const pz of [-3.5, -3.1]) box(ix0, ix1, 2.35, 2.5, pz, pz + 0.15, [0.45, 0.3, 0.2], false);
  stampAsset(ctx, 'lampadina', X((ix0 + ix1) / 2), 2.45, Z(0.5), 0, { n: 0 });
  addLight(ctx, X((ix0 + ix1) / 2), 2.35, Z(0.5), PALETTE.bulb, 1.8, 9);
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

/**
 * Il garage della banda, al piano terra del palazzo di partenza: carcassa d'auto, banco da lavoro
 * (si deposita lì), lavagna con la mappa, bancone del ricettatore con lo Zio Tolea, divano, gomme.
 * Coordinate locali rispetto al centro del palazzo; l'interno va da x -29.7 a -21.3, z -5.7 a 5.7.
 */
export function buildGarage(ctx: BuildContext, b: Building, rnd: () => number) {
  // coordinate locali del palazzo; yaw: davanti dell'asset (+x) verso est 0, nord (+z) -π/2, ovest π
  const put = (id: string, lx: number, lz: number, yaw = 0, o: AssetOpts = {}, y = 0) =>
    stampAsset(ctx, id, b.x + lx, y, b.z + lz, yaw, { rnd, ...o });
  const N = -Math.PI / 2;
  put('macchie-olio', -25, 0);
  put('banco-garage', -28.3, -5.2, N); // si deposita lì
  put('lavagna', -29.64, 0); // la mappa la disegna game/mapModel.ts
  put('bancone-negozio', -22.6, 0, Math.PI);
  put('zio-tolea', -21.8, 0, Math.PI / 2); // guarda verso il bancone
  put('merce', -21.55, 0);
  put('scaffalatura', -22.8, -5.25, N);
  // la carcassa della macchina che un giorno ripareremo
  car(ctx, b.x - 25.9, b.z - 3.3, Math.PI / 2, rnd);
  put('divano-sfondato', -28.7, 3.95, Math.PI / 2, { colors: { stoffa: [0.45, 0.28, 0.22] } });
  put('tavolo-carte', -28.5, 2.8);
  put('frigo', -29.3, 5.2);
  put('materasso', -22.5, 4.0);
  put('gomme', -21.75, 2.2, 0, { rnd: mulberry32(11) });
  for (let k = 0; k < 2; k++)
    put('tanica', -24.2 + k * 0.4, -4.8, Math.PI / 2, { colors: { colore: [0.25, 0.4, 0.2] } });
  put('calendario', -21.31, 2.4, Math.PI);
  put('armadio-garage', -29.38, -3.3); // parete ovest, fra banco e lavagna: items/wardrobe.ts
  put('lampadina', -23, -2.5, 0, {}, 2.45);
}
