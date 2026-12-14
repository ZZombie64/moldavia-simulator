import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { ASPHALT, DIRT } from './plan';
import { car, tree } from './streets';

// I cortili: giostre, panchine e domino stanno in tutti allo stesso posto (la gente di npc/life.ts
// ci conta), poi ognuno ha due angoli suoi.

type Corner = 'pergola' | 'cabina' | 'piccionaia' | 'calcio' | 'pozzo' | 'box' | 'basket';
/** [angolo a nord-ovest, angolo a sud-est] di ogni isolato, nell'ordine in cui la città li costruisce */
const THEMES: [Corner, Corner][] = [
  ['piccionaia', 'calcio'],
  ['pergola', 'cabina'],
  ['pozzo', 'box'],
  ['cabina', 'basket'],
];
const NW = [-24, -25] as const;
const SE = [24, 25] as const;
const CORNER_R = 11;
const LINE: RGB = [0.78, 0.76, 0.68];

type Put = (id: string, x: number, z: number, yaw?: number, o?: AssetOpts) => void;

function buildCorner(
  ctx: BuildContext,
  kind: Corner,
  x: number,
  z: number,
  put: Put,
  cx: number,
  cz: number,
  rnd: () => number,
) {
  const flat = (dx: number, y: number, dz: number, w: number, d: number, c: RGB) =>
    ctx.decal.box(cx + x + dx, y + ctx.heightAt(cx + x, cz + z), cz + z + dz, w, 0.01, d, c);
  switch (kind) {
    case 'calcio':
      // campetto di terra con due porte, righe di gesso e una panchina a bordo campo
      flat(0, 0.02, 0, 17, 11, DIRT);
      for (const s of [-1, 1]) {
        put('porta-calcio', x + s * 7.8, z, s < 0 ? 0 : Math.PI);
        flat(0, 0.035, s * 5.2, 16, 0.1, LINE);
        flat(s * 8, 0.035, 0, 0.1, 10.4, LINE);
      }
      flat(0, 0.035, 0, 0.1, 10.4, LINE);
      put('panchina', x, z + 6.6, Math.PI / 2);
      break;
    case 'basket':
      // piastra d'asfalto con due canestri e le gomme a fare da bordo
      flat(0, 0.02, 0, 15, 9, ASPHALT);
      for (const s of [-1, 1]) {
        put('canestro', x + s * 6.6, z, s < 0 ? 0 : Math.PI);
        flat(s * 4.9, 0.035, 0, 0.1, 3.4, LINE);
      }
      flat(0, 0.035, 0, 0.1, 9, LINE);
      for (let i = 0; i < 6; i++) put('copertone-fiori', x - 5 + i * 2, z + 5.4);
      break;
    case 'box': {
      // quattro box di lamiera uno diverso dall'altro, la terra battuta davanti
      const COLORS: RGB[] = [
        [0.34, 0.42, 0.4],
        [0.5, 0.3, 0.22],
        [0.3, 0.38, 0.5],
        [0.5, 0.48, 0.4],
      ];
      flat(0, 0.02, -5, 14, 5, DIRT);
      COLORS.forEach((c, i) => {
        // davanti (+x dell'asset) verso il centro del cortile
        put('box-lamiera', x - 4.8 + i * 3.2, z + (rnd() - 0.5) * 0.5, Math.PI / 2, {
          colors: { lamiera: c },
          rnd,
        });
      });
      put('gomme', x + 7.4, z - 1, 0, { rnd });
      put('tanica', x - 6.9, z - 2.4);
      break;
    }
    case 'cabina':
      put('cabina-elettrica', x, z, z < 0 ? -Math.PI / 2 : Math.PI / 2);
      put('sacco-spazzatura', x + 2.6, z + 0.6, 0, { rnd });
      break;
    case 'pergola':
      put('pergola', x, z, 0, { rnd });
      put('orto', x - 6.5, z + 1, 0, { rnd });
      break;
    case 'piccionaia':
      put('piccionaia', x, z, 0, { rnd });
      put('panchina', x + 4, z + 1.5, Math.PI);
      break;
    case 'pozzo':
      flat(0, 0.02, 0, 4, 4, DIRT);
      put('pozzo', x, z);
      put('panchina', x - 3, z, 0);
      break;
  }
}

export function buildCourtyard(
  ctx: BuildContext,
  cx: number,
  cz: number,
  bi: number,
  rnd: () => number,
) {
  // vialetti di terra battuta
  ctx.decal.box(cx, 0.015, cz, 3, 0.03, 84, DIRT);
  ctx.decal.box(cx, 0.025, cz, 88, 0.03, 3, DIRT);
  const put: Put = (id, x, z, yaw = 0, o = {}) =>
    stampAsset(ctx, id, cx + x, ctx.heightAt(cx + x, cz + z), cz + z, yaw, o);
  // giostre, panchine, domino dei pensionati, tappeti e panni
  put('altalena', 0, -6, Math.PI / 2);
  put('castello-scivolo', 6, 2);
  put('sabbiera', -6, 3);
  for (const dz of [-3, 3]) put('panchina', 11, dz, dz < 0 ? -Math.PI / 2 : Math.PI / 2);
  put('tavolo-domino', -12, -8);
  put('battitappeti', 16, 10, Math.PI / 2);
  put('stendipanni', -16, 12, Math.PI / 2, { rnd });
  for (let i = 0; i < 3; i++)
    put('cassonetto', -18 + i * 1.8, 22, Math.PI / 2, { colors: { colore: [0.25, 0.35, 0.25] } });
  const [a, b] = THEMES[bi % THEMES.length]!;
  buildCorner(ctx, a, NW[0], NW[1], put, cx, cz, rnd);
  buildCorner(ctx, b, SE[0], SE[1], put, cx, cz, rnd);
  // macchine nel cortile
  for (let i = 0; i < 3; i++)
    if (rnd() < 0.7) car(ctx, cx - 24 + i * 6, cz + 18, Math.PI / 2 + (rnd() - 0.5) * 0.2, rnd);
  // alberi e cespugli, non sulle giostre, sui vialetti o negli angoli arredati
  const taken = (x: number, z: number, r: number) =>
    Math.hypot(x, z) < r || [NW, SE].some(([qx, qz]) => Math.hypot(x - qx, z - qz) < CORNER_R);
  for (let i = 0; i < 18; i++) {
    const x = (rnd() - 0.5) * 76,
      z = (rnd() - 0.5) * 70;
    if (taken(x, z, 13) || Math.abs(x) < 2.5 || Math.abs(z) < 2.5) continue;
    tree(ctx, cx + x, cz + z, rnd);
  }
  for (let i = 0; i < 20; i++) {
    const x = (rnd() - 0.5) * 80,
      z = (rnd() - 0.5) * 72;
    if (taken(x, z, 12)) continue;
    put('cespuglio', x, z, 0, { rnd });
  }
}
