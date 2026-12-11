import type { RGB } from '../render/clay';
import { apartmentId } from '@game/shared';
import { FLOOR_H, PALETTE, addLight, solid, type BuildContext } from './context';
import { APT_W, DOOR_H, DOOR_V0, DOOR_V1, buildApartment, type ApartmentInfo } from './apartment';

// Scala ("podezd") percorribile dentro un blocco a pannelli.
// Coordinate locali del palazzo: x lungo il lato lungo, z verso il cortile (+z = facciata con l'ingresso).
// Il vano scala occupa x ∈ [ex-1.4, ex+1.4], z ∈ [0, d/2]: due rampe affiancate per piano,
// pianerottolo con le porte verso il fronte, pianerottolo intermedio verso il fondo.

const HALF_W = 1.4;
const STEPS = 8;
const RISE = FLOOR_H / 2 / STEPS; // 0.175
const RUN = 3.0 / STEPS; // 0.375
const LANDING_Z = 4.2;
const WALL = 0.25;
const RAMP_ANGLE = Math.atan2(FLOOR_H / 2, 3.0);
const RAMP_LEN = Math.hypot(FLOOR_H / 2, 3.0);

export const DOOR_COLORS: RGB[] = [
  [0.38, 0.19, 0.12], // finta pelle imbottita
  [0.42, 0.12, 0.1],
  [0.25, 0.35, 0.28],
  [0.45, 0.45, 0.42], // lamiera
];

export interface Bldg {
  x: number;
  z: number;
  w: number;
  d: number;
  floors: number;
  color: RGB;
}

/** Scantinato della banda al piano terra, fra x0 e x1 (locali), con la porta sul cortile in `door`. */
export interface BaseSpan {
  x0: number;
  x1: number;
  door: number;
}

export function buildStairwellBuilding(
  ctx: BuildContext,
  b: Bldg,
  bi: number,
  ex: number,
  base?: BaseSpan,
): ApartmentInfo[] {
  const apartments: ApartmentInfo[] = [];
  const H = b.floors * FLOOR_H + 0.4;
  const fz = b.d / 2; // facciata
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
  const L = ex - HALF_W;
  const R = ex + HALF_W;

  // corpo pieno attorno al vano scala (e alla base, se c'è)
  box(base ? base.x1 : -b.w / 2, L - APT_W, 0, H, -fz, fz, b.color);
  if (base) {
    const { x0, x1, door } = base;
    const CEIL = 2.6;
    const T = 0.3;
    box(x0, x1, CEIL, H, -fz, fz, b.color); // palazzo sopra la base
    box(x0, x0 + T, 0, CEIL, -fz, fz, b.color);
    box(x1 - T, x1, 0, CEIL, -fz, fz, b.color);
    box(x0, x1, 0, CEIL, -fz, -fz + T, b.color);
    box(x0, door - 0.6, 0, CEIL, fz - T, fz, b.color);
    box(door + 0.6, x1, 0, CEIL, fz - T, fz, b.color);
    box(door - 0.6, door + 0.6, 2.1, CEIL, fz - T, fz, b.color);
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
    // arredamento della banda: banco da lavoro, scaffali, divano sfondato, materasso, lavagna delle soffiate
    const fx = (t: number) => ix0 + t;
    box(fx(0.2), fx(2.6), 0.85, 0.95, iz0 + 0.1, iz0 + 0.9, PALETTE.darkWood);
    box(fx(0.3), fx(0.4), 0, 0.85, iz0 + 0.2, iz0 + 0.8, PALETTE.darkWood);
    box(fx(2.4), fx(2.5), 0, 0.85, iz0 + 0.2, iz0 + 0.8, PALETTE.darkWood);
    box(fx(1.0), fx(1.5), 0.95, 1.25, iz0 + 0.3, iz0 + 0.6, [0.2, 0.25, 0.2], false); // radio
    for (let s = 0; s < 4; s++)
      box(
        ix1 - 0.5,
        ix1 - 0.05,
        0.3 + s * 0.5,
        0.34 + s * 0.5,
        iz0 + 0.5,
        iz0 + 2.5,
        PALETTE.metal,
      );
    box(ix1 - 0.5, ix1 - 0.05, 0, 2.0, iz0 + 0.45, iz0 + 0.5, PALETTE.metal);
    box(ix1 - 0.5, ix1 - 0.05, 0, 2.0, iz0 + 2.5, iz0 + 2.55, PALETTE.metal);
    box(fx(0.1), fx(2.0), 0, 0.45, iz1 - 2.2, iz1 - 1.3, [0.45, 0.28, 0.22]);
    box(fx(0.1), fx(0.4), 0.45, 0.9, iz1 - 2.2, iz1 - 1.3, [0.45, 0.28, 0.22], false);
    box(ix1 - 2.2, ix1 - 0.2, 0, 0.2, 0.0, 1.0, [0.6, 0.55, 0.4], false); // materasso
    box(ix0 + 0.03, ix0 + 0.06, 1.1, 2.0, -0.8, 0.8, [0.15, 0.2, 0.15], false); // lavagna
    ctx.glow.box(X((ix0 + ix1) / 2), 2.45, Z(0.5), 0.09, 0.12, 0.09, [1, 0.95, 0.75]);
    addLight(ctx, X((ix0 + ix1) / 2), 2.35, Z(0.5), PALETTE.bulb, 1.8, 9);
    // porta di lamiera aperta e lampadina fuori
    ctx.clay.box(X(door + 0.62), 1.05, Z(fz + 0.45), 0.06, 2.1, 0.9, PALETTE.metal);
    ctx.glow.box(X(door), 2.3, Z(fz + 0.12), 0.09, 0.12, 0.09, [1, 0.95, 0.75]);
    addLight(ctx, X(door), 2.25, Z(fz + 0.4), PALETTE.bulb, 1.4, 7);
  }
  box(R + APT_W, b.w / 2, 0, H, -fz, fz, b.color);
  box(L, R, 0, H, -fz, 0, b.color);
  // facciata del vano con il portone aperto
  box(L, R, 2.3, H, fz - WALL, fz, b.color);
  box(L, ex - 0.6, 0, 2.3, fz - WALL, fz, b.color);
  box(ex + 0.6, R, 0, 2.3, fz - WALL, fz, b.color);
  // tetto del vano
  box(L, R, b.floors * FLOOR_H, H, 0, fz - WALL, b.color);
  // pavimento d'ingresso
  box(L, R, 0, 0.03, 0, fz - WALL, PALETTE.concrete, false);
  // pensilina sopra il portone
  box(ex - 1.2, ex + 1.2, 2.45, 2.6, fz, fz + 1.3, PALETTE.concrete);

  for (let k = 0; k < b.floors; k++) {
    const y = k * FLOOR_H;
    // pareti interne: verde sotto, calce sopra (tipico delle scale)
    for (const [x0, x1] of [
      [L, L + 0.03],
      [R - 0.03, R],
    ] as const) {
      // intorno alla porta dell'appartamento
      for (const [z0, z1] of [
        [0, DOOR_V0],
        [DOOR_V1, fz - WALL],
      ] as const) {
        box(x0, x1, y, y + 1.5, z0, z1, PALETTE.wallGreen, false);
        box(x0, x1, y + 1.5, y + FLOOR_H, z0, z1, PALETTE.whitewash, false);
      }
      box(x0, x1, y + DOOR_H, y + FLOOR_H, DOOR_V0, DOOR_V1, PALETTE.whitewash, false);
    }
    box(L, R, y, y + 1.5, 0, 0.03, PALETTE.wallGreen, false);
    box(L, R, y + 1.5, y + FLOOR_H, 0, 0.03, PALETTE.whitewash, false);

    // pianerottolo del piano (il piano terra è il pavimento)
    if (k > 0) box(L, R, y - 0.2, y, LANDING_Z, fz - WALL, PALETTE.concrete);

    // due appartamenti per pianerottolo
    for (const side of [-1, 1] as const) {
      const apt = buildApartment(ctx, {
        id: apartmentId(bi, k, side),
        side,
        wallX: b.x + (side < 0 ? L : R),
        bz: b.z,
        y,
        fz,
        top: H,
        outer: b.color,
      });
      apartments.push(apt);
      // targhetta col numero sopra la porta
      ctx.clay.box(
        X(side < 0 ? L + 0.04 : R - 0.04),
        y + 2.25,
        Z(5.0),
        0.02,
        0.1,
        0.16,
        PALETTE.metal,
      );
    }

    // lampadina nuda sul pianerottolo
    ctx.glow.box(X(ex), y + 2.55, Z(5.0), 0.09, 0.12, 0.09, [1, 0.95, 0.75]);
    addLight(ctx, X(ex), y + 2.5, Z(5.0), PALETTE.bulb, 1.8, 7);

    if (k === b.floors - 1) continue;

    // pianerottolo intermedio verso il fondo
    box(L, R, y + FLOOR_H / 2 - 0.2, y + FLOOR_H / 2, 0, 1.2, PALETTE.concrete);

    // rampa A: sale verso il fondo (lato sinistro); rampa B: torna verso il fronte (lato destro)
    for (let j = 0; j < STEPS; j++) {
      const top = y + RISE * (j + 1);
      const zA = LANDING_Z - RUN * (j + 0.5);
      box(L, ex, top - 0.3, top, zA - RUN / 2, zA + RUN / 2, PALETTE.concrete, false);
      const topB = y + FLOOR_H / 2 + RISE * (j + 1);
      const zB = 1.2 + RUN * (j + 0.5);
      box(ex, R, topB - 0.3, topB, zB - RUN / 2, zB + RUN / 2, PALETTE.concrete, false);
    }
    // collisioni: rampe lisce sotto i gradini (i gradini da 17 cm farebbero inciampare il controller)
    const cy = Math.cos(RAMP_ANGLE) * 0.05;
    const cz = Math.sin(RAMP_ANGLE) * 0.05;
    ctx.phys.box(
      X(ex - HALF_W / 2),
      y + FLOOR_H / 4 - cy,
      Z(2.7 - cz),
      HALF_W / 2,
      0.05,
      RAMP_LEN / 2,
      [RAMP_ANGLE, 0, 0],
    );
    ctx.phys.box(
      X(ex + HALF_W / 2),
      y + (3 * FLOOR_H) / 4 - cy,
      Z(2.7 + cz),
      HALF_W / 2,
      0.05,
      RAMP_LEN / 2,
      [-RAMP_ANGLE, 0, 0],
    );
    // corrimano fra le due rampe
    ctx.clay.box(
      X(ex),
      y + FLOOR_H / 4 + 0.95,
      Z(2.7),
      0.06,
      0.06,
      RAMP_LEN,
      [0.42, 0.13, 0.1],
      [RAMP_ANGLE, 0, 0],
    );
    ctx.clay.box(
      X(ex),
      y + (3 * FLOOR_H) / 4 + 0.95,
      Z(2.7),
      0.06,
      0.06,
      RAMP_LEN,
      [0.42, 0.13, 0.1],
      [-RAMP_ANGLE, 0, 0],
    );
    ctx.phys.box(X(ex), y + FLOOR_H / 2, Z(2.7), 0.03, FLOOR_H / 2, 1.5);
  }
  return apartments;
}
