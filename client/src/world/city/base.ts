import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { FLOOR_H, PALETTE, addLight, type BuildContext } from '../context';
import { entrances, type Building } from './plan';
import { LIFT_WELL } from '../garage/layout';

// Il palazzo 11, la base della banda. Quello che si vede da fuori è in Blender (blender/palazzo-11/palazzo_11.py): muri
// con la bandiera, stemma, tetto, balconi, portoni. Qui ci sono il garage, gli urti e dove va messo ogni pezzo.

/** quanto il corpo del palazzo sta più in dentro dei muri di Blender: lo spazio per i vetri incassati */
const RECESS = 0.13;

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
    const put = (a: number, c: number, d: number, e: number, f: number, g: number) =>
      [X((a + c) / 2), (d + e) / 2, Z((f + g) / 2), c - a, e - d, g - f] as const;
    if (!isSolid) return ctx.clay.box(...put(lx0, lx1, y0, y1, lz0, lz1), color);
    // l'urto resta sul filo dei muri; quello che si vede sta un po' più in dentro, dietro il guscio di Blender
    const [x, y, z, sx, sy, sz] = put(lx0, lx1, y0, y1, lz0, lz1);
    ctx.phys.still(x, y, z, sx / 2, sy / 2, sz / 2);
    const w = b.w / 2 - RECESS;
    const d = fz - RECESS;
    const roof = H - 0.3;
    ctx.clay.box(
      ...put(
        Math.max(lx0, -w),
        Math.min(lx1, w),
        y0,
        Math.min(y1, roof),
        Math.max(lz0, -d),
        Math.min(lz1, d),
      ),
      color,
    );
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
  // la lampadina fuori (la cassa della saracinesca arrotolata è nel modello del palazzo)
  stampAsset(ctx, 'lampadina', X(door + 1.9), 2.3, Z(fz + 0.12), 0, { n: 0 });
  addLight(ctx, X(door + 1.9), 2.25, Z(fz + 0.4), PALETTE.bulb, 1.4, 7);
}

/** fino a dove arriva lo stemma, dal centro della facciata: lì niente finestre */
export const EMBLEM_HALF = 5.9;

const SOUTH = -Math.PI / 2;
const NORTH = Math.PI / 2;

/** Il guscio: i quattro pezzi del palazzo, lo stemma, le targhe e le due insegne sul tetto. */
export function dressBase(ctx: BuildContext, inner: BuildContext, b: Building) {
  const front = b.z + b.d / 2;
  const back = b.z - b.d / 2;
  for (const variant of ['cortile', 'viale', 'fianchi', 'tetto'])
    stampAsset(inner, 'palazzo-11', b.x, 0, b.z, SOUTH, { variant });
  stampAsset(ctx, 'stemma-moldavo', b.x, 8.6, front + 0.045, SOUTH);
  // il numero: una targa di lamiera accanto alla saracinesca e a ogni portone, una per fianco e ai due capi del retro
  const plate = (x: number, y: number, z: number, yaw: number) =>
    stampAsset(inner, 'palazzo-11-targa', x, y, z, yaw);
  plate(b.x + b.base!.door + 2.75, 1.95, front, SOUTH);
  for (const t of entrances(b.w)) if (t > b.base!.x1) plate(b.x + t + 1.45, 2.05, front, SOUTH);
  for (const t of [-b.w / 2 + 1.67, b.w / 2 - 1.67]) plate(b.x + t, 2.72, back, NORTH);
  plate(b.x + b.w / 2, 2.72, b.z, 0);
  plate(b.x - b.w / 2, 2.72, b.z, Math.PI);
  // sul tetto, acceso: si vede da tutto il quartiere, dal cortile e dal viale
  const roof = b.floors * FLOOR_H + 0.43;
  stampAsset(inner, 'palazzo-11-insegna', b.x, roof, front - 0.55, SOUTH);
  stampAsset(inner, 'palazzo-11-insegna', b.x, roof, back + 0.55, NORTH);
}

/** che telaio ha una finestra: grate al pianterreno, sopra ognuno la sua */
function frame(h: number, fl: number) {
  if (fl === 0) return h < 0.45 ? 'grata' : h < 0.8 ? 'raggi' : 'cartone';
  if (h < 0.3) return 'tende';
  if (h < 0.38) return 'cartone';
  if (h < 0.46) return 'plastica';
  if (h < 0.51) return 'cassetta';
  return h < 0.57 ? 'barattoli' : 'legno';
}
const CURTAINS: RGB[] = [
  [0.72, 0.68, 0.56],
  [0.62, 0.42, 0.34],
  [0.5, 0.56, 0.45],
  [0.7, 0.62, 0.42],
];
/** dove sta un pezzo di facciata: punto sul filo del muro, normale, angolo del modello */
interface Spot {
  x: number;
  z: number;
  nx: number;
  nz: number;
  yaw: number;
}

/** Una finestra: il vetro incassato (acceso o spento, col televisore) e il suo telaio. `h`: 0–1, fisso per posto. */
export function baseWindow(
  ctx: BuildContext,
  inner: BuildContext,
  b: Building,
  s: Spot,
  fl: number,
  h: number,
  lit: boolean,
) {
  const y = fl * FLOOR_H + 1.5;
  inner.glow.box(
    s.x - s.nx * 0.1,
    y,
    s.z - s.nz * 0.1,
    s.nx ? 0.04 : 1.32,
    1.42,
    s.nx ? 1.32 : 0.04,
    lit ? PALETTE.litWindow : PALETTE.darkWindow,
  );
  // l'unico condizionatore del palazzo: accanto al garage, al primo piano
  const cold = s.nz > 0 && fl === 1 && Math.abs(s.x - b.x + 21.67) < 0.1;
  // da lontano il telaio non si vede: va fra i dettagli
  stampAsset(
    ctx.detail ? { ...ctx, clay: ctx.detail } : ctx,
    'palazzo-11-finestra',
    s.x,
    fl * FLOOR_H,
    s.z,
    s.yaw,
    {
      variant: cold ? 'condizionatore' : frame(h, fl),
      colors: { tenda: CURTAINS[Math.floor(h * 97) % CURTAINS.length]! },
    },
  );
}

/** la luce blu del televisore, dietro il vetro di una finestra accesa */
export function baseTv(inner: BuildContext, s: Spot, fl: number) {
  inner.glow.box(
    s.x - s.nx * 0.075,
    fl * FLOOR_H + 1.5,
    s.z - s.nz * 0.075,
    s.nx ? 0.02 : 0.65,
    0.6,
    s.nx ? 0.65 : 0.02,
    [0.45, 0.6, 1],
  );
}

/** i balconi sul viale, ognuno chiuso a modo suo: dal primo piano in su, da ovest a est */
const BALCONIES = [
  ['assi', 'panni', 'lamiera', 'vetri', 'sfondato', 'roba'],
  ['vetri', 'roba', 'mezzo', 'panni', 'lamiera', 'parabola'],
  ['panni', 'lamiera', 'vetri', 'assi', 'roba', 'mezzo'],
  ['parabola', 'mezzo', 'assi', 'panni', 'vetri', 'lamiera'],
];
/**
 * i balconi sul cortile: una colonna nella fascia blu, accanto al garage, e una in quella rossa, col parapetto preso
 * dentro la mano di vernice. Di più no: la bandiera si deve leggere
 */
const FRONT: Record<number, string[]> = {
  2: ['roba', 'vetri', 'panni', 'mezzo'],
  14: ['panni', 'parabola', 'mezzo', 'assi'],
};
const ROLLED: RGB[] = [
  [0.2, 0.28, 0.44],
  [0.55, 0.2, 0.17],
];
const PANELS: RGB[] = [
  [0.72, 0.67, 0.55],
  [0.45, 0.58, 0.58],
  [0.66, 0.45, 0.32],
  [0.55, 0.6, 0.42],
  [0.74, 0.62, 0.38],
];
const LAUNDRY: RGB[] = [
  [0.78, 0.75, 0.66],
  [0.45, 0.22, 0.2],
  [0.34, 0.42, 0.54],
  [0.62, 0.56, 0.3],
  [0.55, 0.5, 0.47],
];

/**
 * Un balcone, se lì c'è: `col` la colonna di finestre, da ovest. I vetri delle verande si accendono con la stanza
 * dietro.
 */
export function baseBalcony(
  inner: BuildContext,
  s: Spot,
  fl: number,
  col: number,
  h: number,
  lit: boolean,
) {
  const court = s.nz > 0;
  const variant = court ? FRONT[col]?.[fl - 1] : BALCONIES[fl - 1]?.[Math.floor(col / 3)];
  if (!variant) return;
  const pick = (list: RGB[], k: number) => list[Math.floor(h * 1000 + k * 7) % list.length]!;
  const o: AssetOpts = {
    variant,
    colors: {
      pannello: court ? ROLLED[col < 9 ? 0 : 1]! : pick(PANELS, 0),
      vetri: lit ? PALETTE.litWindow : PALETTE.darkWindow,
      panno1: pick(LAUNDRY, 1),
      panno2: pick(LAUNDRY, 2),
      panno3: pick(LAUNDRY, 3),
    },
  };
  stampAsset(inner, 'palazzo-11-balcone', s.x, fl * FLOOR_H, s.z, s.yaw, o);
}
