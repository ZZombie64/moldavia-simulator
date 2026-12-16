import { ARMS_DEALER, mulberry32 } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { FLOOR_H, PALETTE, addLight, solid, type BuildContext } from '../context';
import { faces, type Building } from '../city/plan';

// Il garage aperto di un vicino (Davide, 16 dicembre): grande come il covo (9 × 12 m fuori, 8,4 × 11,4 dentro, portone
// largo 3,2 e alto 2,3), al piano terra di un palazzo chiuso sul cortile della banda. Niente saracinesca: è sempre
// aperto. Dentro non è un'officina ma la cantina di chi ci abita sopra: vino, conserve, patate, il tavolo del domino.
//
// Misure in coordinate del garage: u lungo la facciata (verso +t del lato d'ingresso), v dalla facciata verso
// l'interno, y da terra. Il palazzo non deve essere girato (yaw): i palazzi girati si costruiscono dritti a parte.

/** in quale palazzo, e dove lungo la facciata d'ingresso (t, dal centro) */
export const OPEN_GARAGE = { building: 'c7', t: 0 };
/** mezza larghezza fuori, come il covo (base.x0 -30 … base.x1 -21) */
const HALF = 4.5;
/** mezza luce e altezza del portone, soffitto, spessore dei muri: come il covo */
const DOOR = 1.6;
const DOOR_H = 2.3;
const CEIL = 2.6;
const T = 0.3;

/** il punto t della facciata d'ingresso cade nel garage aperto? (per non metterci finestre e portoni) */
export function inOpenGarage(b: Building, t: number, margin = 0) {
  return b.id === OPEN_GARAGE.building && Math.abs(t - OPEN_GARAGE.t) < HALF + margin;
}

type Facing = 'in' | 'out' | '+u' | '-u';

/** Il palazzo col garage aperto: pieno sopra e ai lati, vuoto al piano terra dentro il garage. */
export function buildOpenGarage(ctx: BuildContext, b: Building) {
  const f = faces(b).find((q) => q.side === b.side)!;
  const t0 = OPEN_GARAGE.t;
  const D = f.nx ? b.w : b.d;
  const H = b.floors * FLOOR_H + 0.4;
  // la facciata d'ingresso, e i due versi: dentro (-normale) e lungo la facciata
  const fx = b.x + (f.nx * b.w) / 2;
  const fz = b.z + (f.nz * b.d) / 2;
  const at = (u: number, v: number): [number, number] =>
    f.nx ? [fx - f.nx * v, b.z + t0 + u] : [b.x + t0 + u, fz - f.nz * v];
  const dir = (s: Facing): [number, number] => {
    const along: [number, number] = f.nx ? [0, 1] : [1, 0];
    if (s === 'in') return [-f.nx, -f.nz];
    if (s === 'out') return [f.nx, f.nz];
    return s === '+u' ? along : [-along[0], -along[1]];
  };
  const yawOf = (s: Facing) => {
    const [dx, dz] = dir(s);
    return Math.atan2(-dz, dx);
  };
  const box = (
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    v0: number,
    v1: number,
    color: RGB,
    isSolid = true,
  ) => {
    const [ax, az] = at(u0, v0);
    const [bx, bz] = at(u1, v1);
    const args = [
      (ax + bx) / 2,
      (y0 + y1) / 2,
      (az + bz) / 2,
      Math.abs(bx - ax),
      y1 - y0,
      Math.abs(bz - az),
      color,
    ] as const;
    if (isSolid) solid(ctx, ...args);
    else ctx.clay.box(...args);
  };

  // il palazzo: pieno ai due lati del garage e sopra il suo soffitto
  const L = f.len;
  box(-L / 2 - t0, -HALF, 0, H, 0, D, b.color);
  box(HALF, L / 2 - t0, 0, H, 0, D, b.color);
  box(-HALF, HALF, CEIL, H, 0, D, b.color);
  // muri del garage: fianchi, fondo, facciata ai lati del portone e sopra
  box(-HALF, -HALF + T, 0, CEIL, 0, D, b.color);
  box(HALF - T, HALF, 0, CEIL, 0, D, b.color);
  box(-HALF, HALF, 0, CEIL, D - T, D, b.color);
  box(-HALF, -DOOR, 0, CEIL, 0, T, b.color);
  box(DOOR, HALF, 0, CEIL, 0, T, b.color);
  box(-DOOR, DOOR, DOOR_H, CEIL, 0, T, b.color);
  // dentro: pavimento di cemento, pareti a calce con lo zoccolo verde scuro (non come il covo)
  const iu0 = -HALF + T,
    iu1 = HALF - T,
    iv0 = T,
    iv1 = D - T;
  const SOCLE: RGB = [0.24, 0.32, 0.26];
  const LIME: RGB = [0.66, 0.64, 0.56];
  box(iu0, iu1, 0, 0.03, iv0, iv1, [0.4, 0.38, 0.34], false);
  for (const [a, c] of [
    [iu0, iu0 + 0.03],
    [iu1 - 0.03, iu1],
  ] as const) {
    box(a, c, 0, 1.0, iv0, iv1, SOCLE, false);
    box(a, c, 1.0, CEIL, iv0, iv1, LIME, false);
  }
  box(iu0, iu1, 0, 1.0, iv1 - 0.03, iv1, SOCLE, false);
  box(iu0, iu1, 1.0, CEIL, iv1 - 0.03, iv1, LIME, false);
  for (const [a, c] of [
    [iu0, -DOOR],
    [DOOR, iu1],
  ] as const) {
    box(a, c, 0, 1.0, iv0, iv0 + 0.03, SOCLE, false);
    box(a, c, 1.0, CEIL, iv0, iv0 + 0.03, LIME, false);
  }
  // una trave di legno sul soffitto, lungo il garage
  box(-0.12, 0.12, CEIL - 0.18, CEIL, iv0, iv1, [0.4, 0.28, 0.18], false);

  const rnd = mulberry32(1606);
  const put = (id: string, u: number, v: number, s: Facing = 'in', o: AssetOpts = {}, y = 0) => {
    const [x, z] = at(u, v);
    stampAsset(ctx, id, x, y, z, yawOf(s), { rnd, ...o });
  };
  // in fondo: la cantina. Scaffale delle conserve, damigiane, patate e cipolle, la cassapanca
  put('scaffale-conserve', -2.6, D - 0.55, 'out');
  put('scaffale-conserve', -1.2, D - 0.55, 'out');
  put('damigiane', 1.2, D - 0.7, 'out');
  put('damigiane', 2.6, D - 0.7, 'out', { rnd: mulberry32(7) });
  put('cassetta-patate', 3.6, D - 1.8, '-u');
  put('cassapanca', iu1 - 0.35, D - 3.8, '-u');
  // a sinistra: il banco da lavoro, la bici appesa, le bombole e gli scatoloni
  put('banco-lavoro', iu0 + 0.4, D - 2.6, '+u');
  put('bici-appesa', iu0 + 0.02, D - 4.8, '+u');
  put('bombola', iu0 + 0.35, D - 6.0, '+u');
  put('bombola', iu0 + 0.35, D - 6.45, '+u');
  put('scatoloni', iu0 + 0.5, 2.0, '+u');
  // vicino al portone, a destra: il tavolo del domino coi suoi sgabelli
  put('tavolo-domino', 2.2, 3.2, '+u');
  for (const [du, dv, s] of [
    [0, -0.95, 'in'],
    [0, 0.95, 'out'],
    [-1.25, 0, '-u'],
  ] as const)
    put('sgabello', 2.2 + du, 3.2 + dv, s);
  put('tanica', iu1 - 0.3, 1.0, '-u');
  // l'arsenale: roba dell'esercito sparita dai magazzini (catalog/oggetti/arsenale.ts)
  put('scaffale-armi', iu1 - 0.03, 6.0, '-u');
  put('rastrelliera-fucili', iu0 + 0.03, 4.0, '+u');
  put('cassa-munizioni', 0, 9.6, 'out', { variant: 'chiusa' });
  put('cassa-munizioni', 0.05, 9.62, 'out', { variant: 'chiusa' }, 0.35);
  put('cassa-munizioni', -1.05, 9.3, 'out', { variant: 'aperta' });
  put('cassa-munizioni', 1.0, 9.4, 'out', { variant: 'chiusa' });
  // davanti alle casse, guarda verso il portone: il venditore d'armi (il suo davanti è -z, non +x)
  const [vx, vz] = at(0, 8.7);
  // il server sa dov'è solo da shared (ARMS_DEALER): se il garage si sposta, va aggiornato anche lì
  if (Math.hypot(vx - ARMS_DEALER[0], vz - ARMS_DEALER[2]) > 0.05)
    throw new Error(
      `il venditore d'armi è a ${vx}, ${vz}: aggiorna ARMS_DEALER in shared/src/armsDealer.ts`,
    );
  stampAsset(ctx, 'venditore-armi', vx, 0, vz, yawOf('out') - Math.PI / 2);
  // la bandiera russa sul muro di fondo, alla sua destra (lui guarda il portone: la sua destra è +u)
  put('bandiera-russa', 1.9, iv1 - 0.03, 'out', {}, 1.45);
  // sporco: macchie e cartacce dove si cammina
  let seed = 1700;
  const o = (variant: string, n: number): AssetOpts => ({ variant, n, rnd: mulberry32(seed++) });
  put('sporco-pavimento', 0, 2.2, 'in', o('chiazze', 1.5));
  put('sporco-pavimento', -1.6, D - 3.5, 'in', o('chiazze', 1.2));
  put('sporco-pavimento', 1.0, 4.4, 'in', o('cartacce', 0.8));
  put('sporco-muro', iu0 + 0.03, D - 4, '+u', o('muffa', 2));
  put('sporco-muro', iu1 - 0.03, D - 6, '-u', o('colature', 1.6));
  put('ragnatela', iu0, D - T, '+u', {}, CEIL - 0.02);
  // la lampadina in mezzo, e quella fuori sopra il portone
  put('lampadina', 0, D / 2, 'in', { n: 1.1 }, CEIL - 0.35);
  const [lx, lz] = at(DOOR + 0.4, -0.12);
  stampAsset(ctx, 'lampadina', lx, 2.3, lz, 0, { n: 0 });
  const [gx, gz] = at(DOOR + 0.4, -0.4);
  addLight(ctx, gx, 2.25, gz, PALETTE.bulb, 1.2, 7);
}
