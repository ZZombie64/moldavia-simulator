import { GARAGE_DOOR, type GarageLevel } from '@game/shared';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { GARAGES, HOLLOW, LIFT_WELL, toWorld } from './layout';

// I muri dentro il garage, uno per livello: riempiono il vuoto del palazzo (HOLLOW) attorno alla stanza. Il muro del
// portone è di tutti e lo fa city/base.ts.

/** i colori: zoccolo, muro, soffitto e pavimento */
const LOOK: Record<GarageLevel, { low: RGB; high: RGB; ceil: RGB; floor: RGB; dado: number }> = {
  // mattoni e umido
  1: {
    low: [0.27, 0.22, 0.18],
    high: [0.4, 0.33, 0.26],
    ceil: [0.33, 0.3, 0.26],
    floor: [0.29, 0.26, 0.22],
    dado: 0.7,
  },
  // la vernice verde delle officine, e sopra la calce ingiallita
  2: {
    low: [0.2, 0.31, 0.26],
    high: [0.6, 0.56, 0.46],
    ceil: [0.52, 0.49, 0.42],
    floor: [0.36, 0.34, 0.3],
    dado: 1.3,
  },
  // il capannone: azzurro da fabbrica
  3: {
    low: [0.19, 0.28, 0.36],
    high: [0.64, 0.61, 0.53],
    ceil: [0.45, 0.44, 0.41],
    floor: [0.4, 0.39, 0.36],
    dado: 1.5,
  },
};

export function buildShell(ctx: BuildContext, level: GarageLevel) {
  const { x0, x1, z0, ceil } = GARAGES[level].room;
  const { x0: hx0, x1: hx1, z0: hz0, z1: hz1, top } = HOLLOW;
  const { low, high, ceil: over, floor, dado } = LOOK[level];
  const box = (
    a: number,
    b: number,
    y0: number,
    y1: number,
    c: number,
    d: number,
    color: RGB,
    solid = true,
  ) => {
    if (b - a < 0.001 || y1 - y0 < 0.001 || d - c < 0.001) return;
    const p = toWorld((a + b) / 2, (y0 + y1) / 2, (c + d) / 2);
    ctx.clay.box(p.x, p.y, p.z, b - a, y1 - y0, d - c, color);
    if (solid) ctx.phys.still(p.x, p.y, p.z, (b - a) / 2, (y1 - y0) / 2, (d - c) / 2);
  };
  // pieno attorno: ovest, est, fondo; per i lati a filo del vuoto c'è già il muro del palazzo
  box(hx0, x0, 0, top, hz0, hz1, high);
  box(x1, hx1, 0, top, hz0, hz1, high);
  box(x0, x1, 0, top, hz0, z0, high);
  // il soffitto; sopra il ponte è sfondato, se no la macchina sollevata ci sbatte
  const w = LIFT_WELL;
  box(x0, w.x0, ceil, top, z0, hz1, over);
  box(w.x1, x1, ceil, top, z0, hz1, over);
  box(w.x0, w.x1, ceil, top, z0, w.z0, over);
  box(w.x0, w.x1, ceil, top, w.z1, hz1, over);
  // per terra
  box(x0, x1, 0, 0.03, z0, hz1, floor, false);
  // la vernice: sotto e sopra, su tutte e quattro le pareti
  const { door, half } = { door: -25.5, half: GARAGE_DOOR.half };
  const T = 0.03;
  for (const [y0, y1, c] of [
    [0, dado, low],
    [dado, ceil, high],
  ] as const) {
    box(x0, x0 + T, y0, y1, z0, hz1, c, false);
    box(x1 - T, x1, y0, y1, z0, hz1, c, false);
    box(x0, x1, y0, y1, z0, z0 + T, c, false);
    box(x0, door - half, y0, y1, hz1 - T, hz1, c, false);
    box(door + half, x1, y0, y1, hz1 - T, hz1, c, false);
  }
  // sopra il portone, dove il soffitto è più alto
  box(door - half, door + half, 2.3, ceil, hz1 - T, hz1, high, false);
  // i tubi del riscaldamento, in fondo
  for (const z of [0.7, 1.05])
    box(x0, x1, ceil - 0.25, ceil - 0.1, z0 + z, z0 + z + 0.15, [0.45, 0.3, 0.2], false);
  if (level === 3) {
    // il muro buttato giù: un moncone in fondo, la trave e il pilastro che la regge
    box(-21.35, -21.05, 0, top, z0, -4.75, high);
    box(-21.4, -21.0, 3.02, top, -4.75, hz1, over);
    box(-21.42, -20.98, 0, 3.02, 1.35, 1.79, high);
    box(-21.45, -20.95, 0, 0.9, 1.32, 1.82, [0.62, 0.5, 0.14], false);
  }
}
