import type { RGB } from '../../../render/clay';
import { defineAssets, type Kit } from '../../kit';

// I profumini dello specchietto (shared/src/fresheners.ts), uno per variante: sagome cicciotte, uguali davanti e dietro, col
// laccetto. Origine dove il laccetto si lega: il resto pende sotto, fino a -TALL. Davanti +x. Come si muovono:
// vehicles/car/freshener.ts

/** dal nodo al fondo (m) */
export const TALL = 0.165;
/** il centro della sagoma */
const Y = -0.115;
const INK: RGB = [0.1, 0.08, 0.08];
const WHITE: RGB = [0.95, 0.92, 0.84];
const BLUSH: RGB = [0.88, 0.42, 0.4];

/** `soft`: bombato come un pupazzetto, se no piatto come un cartoncino. Misure in millimetri: z a destra, y in su dal centro della sagoma; `up`: quanto sporge da tutte e due le facce */
const card = (k: Kit, soft = false) => {
  const disc = (z: number, y: number, rz: number, ry: number, c: RGB, up = 5, turn = 0) =>
    soft
      ? k.blob(0, Y + y / 1000, z / 1000, up / 1000, ry / 1000, rz / 1000, c, {
          rot: turn ? [turn, 0, 0] : undefined,
        })
      : k.part('cyl', 0, Y + y / 1000, z / 1000, ry / 1000, (up * 2) / 1000, rz / 1000, c, {
          rot: [turn, 0, Math.PI / 2],
        });
  const slab = (z: number, y: number, wz: number, wy: number, c: RGB, up = 5, turn = 0) =>
    k.box(0, Y + y / 1000, z / 1000, (up * 2) / 1000, wy / 1000, wz / 1000, c, {
      rot: turn ? [turn, 0, 0] : undefined,
    });
  /** occhi, guance e bocca: `shut` dorme */
  const face = (y: number, wide = 11, shut = false, up = 8, z = 0) => {
    for (const s of [-1, 1]) {
      if (shut) slab(z + s * wide, y, 8, 2.2, INK, up, s * 0.25);
      else {
        disc(z + s * wide, y, 3.4, 4.4, INK, up);
        disc(z + s * wide - 1, y + 1.6, 1.3, 1.3, WHITE, up + 1);
      }
      disc(z + s * (wide + 7), y - 6, 4, 2.6, BLUSH, up - 0.6);
    }
    for (const s of [-1, 1]) slab(z + s * 2, y - 6.5, 5, 1.9, INK, up, s * -0.5);
  };
  return { disc, slab, face };
};

const LOOKS: Record<string, (k: Kit) => void> = {
  // un abete tondo, col vasetto
  alberello(k) {
    const { disc, slab, face } = card(k);
    const dark: RGB = [0.12, 0.36, 0.2];
    const green: RGB = [0.18, 0.5, 0.26];
    const light: RGB = [0.36, 0.68, 0.36];
    slab(0, -42, 26, 14, [0.72, 0.36, 0.2]);
    slab(0, -36, 31, 5, [0.84, 0.46, 0.26], 6);
    disc(0, -17, 40, 20, dark);
    disc(0, 7, 31, 19, green, 5.5);
    disc(0, 28, 20, 17, light, 6);
    face(4, 10, false, 8);
    disc(0, 46, 6, 6, [0.95, 0.78, 0.22], 7);
  },
  gatto(k) {
    const { disc, slab, face } = card(k, true);
    const fur: RGB = [0.88, 0.52, 0.22];
    const dark: RGB = [0.68, 0.34, 0.12];
    disc(0, -14, 42, 27, fur);
    disc(24, -30, 25, 8, dark, 6.5, 0.15);
    for (const s of [-1, 1]) disc(-6 + s * 17, 31, 8, 13, dark, 5, s * -0.35);
    disc(-6, 13, 27, 22, fur, 7);
    for (const z of [-14, -6, 2]) slab(z, 31, 3.4, 9, dark, 7.6);
    disc(-6, 4, 11, 7, WHITE, 8);
    disc(-6, 7, 3, 2.2, BLUSH, 10);
    face(13, 11, true, 9, -6);
  },
  biscotto(k) {
    const { disc, face } = card(k);
    disc(0, 0, 40, 40, [0.7, 0.46, 0.22]);
    disc(-1, 0, 36, 36, [0.84, 0.6, 0.32], 6);
    for (const [z, y] of [
      [-22, 22],
      [-28, -9],
      [-8, 29],
      [24, -20],
      [2, -28],
      [-14, -26],
    ] as const)
      disc(z, y, 4.5, 4, [0.28, 0.15, 0.08], 7.4);
    face(4);
  },
  pesce(k) {
    const { disc, slab } = card(k);
    slab(0, 34, 16, 14, [0.72, 0.86, 0.92]);
    slab(0, 32, 21, 4, [0.8, 0.2, 0.18], 7);
    disc(0, -8, 38, 37, [0.72, 0.86, 0.92], 4);
    disc(0, -14, 35, 29, [0.36, 0.66, 0.82], 5);
    const gold: RGB = [0.94, 0.5, 0.14];
    for (const s of [-1, 1]) disc(19, -12 + s * 7, 10, 6, [0.98, 0.68, 0.28], 7, s * 0.6);
    disc(-5, -12, 19, 13, gold, 8);
    disc(-14, -8, 4.6, 5.2, WHITE, 9);
    disc(-15, -8, 2.6, 3.4, INK, 10);
    disc(-21, -16, 2, 1.6, INK, 7.5);
    disc(-3, -14, 6, 3.4, [0.98, 0.68, 0.28], 9);
    for (const [z, y, r] of [
      [-24, 4, 3],
      [-19, 12, 2.2],
      [22, 6, 2.4],
    ] as const)
      disc(z, y, r, r, WHITE, 6);
  },
  cassetta(k) {
    const { disc, slab } = card(k);
    slab(0, 0, 84, 56, [0.24, 0.2, 0.32]);
    slab(0, 5, 74, 38, [0.96, 0.66, 0.24], 5.8);
    slab(0, 20, 74, 7, [0.86, 0.3, 0.36], 6.3);
    slab(0, -23, 48, 9, [0.38, 0.33, 0.48], 6);
    for (const s of [-1, 1]) {
      disc(s * 18, 6, 11, 11, WHITE, 6.4);
      disc(s * 18, 5, 5, 6, INK, 7.4);
      disc(s * 18 - 2, 7.5, 1.8, 1.8, WHITE, 8.4);
      disc(s * 31, -5, 4, 2.6, BLUSH, 6.8);
    }
    for (const s of [-1, 1]) slab(s * 2.6, -5, 6.4, 2.4, INK, 7, s * -0.5);
  },
  sardine(k) {
    const { disc, slab } = card(k);
    const tin: RGB = [0.62, 0.66, 0.7];
    disc(0, -4, 45, 33, [0.78, 0.24, 0.2]);
    disc(0, -4, 41, 29, tin, 5.8);
    // il coperchio arrotolato
    slab(0, 30, 58, 10, [0.8, 0.83, 0.86], 8);
    disc(-29, 30, 5, 5, tin, 9);
    disc(29, 30, 5, 5, tin, 9);
    for (const [i, z] of [-22, 0, 22].entries()) {
      const c: RGB = [
        [0.42, 0.58, 0.72],
        [0.5, 0.68, 0.78],
        [0.38, 0.52, 0.68],
      ][i] as RGB;
      disc(z, -4, 10.4, 23, c, 8);
      disc(z, -14, 7, 11, [0.86, 0.9, 0.9], 8.6);
      for (const s of [-1, 1]) disc(z + s * 4, 8, 1.9, 2.5, INK, 9);
      slab(z, 2, 4.4, 1.5, INK, 9.2);
    }
  },
  papera(k) {
    const { disc } = card(k, true);
    const yellow: RGB = [0.97, 0.8, 0.2];
    disc(6, -18, 38, 23, yellow);
    disc(37, -3, 10, 9, yellow, 4.6, 0.6);
    disc(13, -16, 18, 11, [0.9, 0.66, 0.12], 7.4, -0.15);
    disc(-14, 17, 23, 22, yellow, 7);
    disc(-37, 11, 12, 5.4, [0.93, 0.45, 0.14], 6.4);
    disc(-20, 21, 3.6, 4.8, INK, 8);
    disc(-21.4, 23, 1.4, 1.4, WHITE, 9);
    disc(-11, 11, 5, 3, BLUSH, 7.6);
    for (const z of [-4, 1]) disc(-10 + z, 39, 3, 6, [0.9, 0.66, 0.12], 5, z * 0.1);
  },
  luna(k) {
    const { disc, slab, face } = card(k);
    disc(0, -6, 38, 38, [0.95, 0.86, 0.56]);
    for (const [z, y, r] of [
      [-22, -22, 6],
      [21, -24, 5],
      [27, -6, 3.6],
    ] as const)
      disc(z, y, r, r, [0.84, 0.72, 0.42], 6);
    face(-6, 12, true);
    // il berretto da notte, che ricade di lato
    const cap: RGB = [0.26, 0.34, 0.66];
    disc(2, 24, 30, 15, cap, 7);
    disc(24, 25, 17, 9, cap, 7, -0.9);
    slab(0, 16, 58, 8, WHITE, 8);
    disc(35, 7, 7, 7, WHITE, 8.4);
    for (const z of [-12, 4]) disc(z, 29, 2.6, 2.6, [0.96, 0.84, 0.4], 8);
  },
  samovar(k) {
    const { disc, slab, face } = card(k);
    const gold: RGB = [0.9, 0.68, 0.18];
    const deep: RGB = [0.7, 0.46, 0.1];
    for (const s of [-1, 1]) {
      disc(s * 33, 4, 9, 11, deep, 4);
      disc(s * 18, -43, 6, 5, deep);
    }
    slab(0, -38, 42, 8, deep);
    disc(0, -4, 32, 32, gold, 6);
    disc(0, 23, 22, 7, deep, 6.6);
    slab(0, 32, 18, 12, gold);
    // la teierina in cima
    disc(0, 43, 13, 9, [0.92, 0.9, 0.84], 6);
    disc(0, 44, 5, 4, [0.78, 0.22, 0.2], 7);
    disc(-13, 14, 5, 8, [0.99, 0.9, 0.56], 7, 0.5);
    face(2);
    slab(0, -21, 7, 9, deep, 9);
    slab(0, -17, 15, 3.4, [0.78, 0.22, 0.2], 10);
  },
  // Căpitana Zamă, quella del cartone (garage/decor/tvShows/tankGirls.ts): testona, ciuffo legato, giacca di lana, mestolo
  capitana(k) {
    const { disc, slab } = card(k, true);
    const hair: RGB = [0.36, 0.17, 0.3];
    const skin: RGB = [0.95, 0.77, 0.65];
    const coat: RGB = [0.16, 0.48, 0.5];
    for (const s of [-1, 1]) {
      disc(s * 7, -47, 6, 4, [0.4, 0.24, 0.14], 7);
      slab(s * 7, -40, 7, 10, [0.32, 0.26, 0.3], 5);
    }
    disc(0, -29, 19, 14, coat, 6.5);
    slab(0, -24, 24, 5, [0.93, 0.55, 0.18], 8);
    slab(0, -34, 3, 8, [0.93, 0.8, 0.4], 8);
    // il ciuffo in alto, col cucchiaio di legno infilato
    disc(3, 43, 10, 11, hair, 6, -0.3);
    slab(2, 35, 13, 5, [0.93, 0.55, 0.18], 7.4);
    slab(4, 37, 42, 3, [0.72, 0.5, 0.28], 5, 0.35);
    disc(-17, 29, 6, 4.4, [0.72, 0.5, 0.28], 6, 0.35);
    disc(0, 8, 32, 28, hair, 6);
    disc(0, 3, 26, 22, skin, 8);
    for (const [z, y, w, h, a] of [
      [-16, 19, 13, 8, 0.5],
      [2, 22, 13, 7, -0.1],
      [18, 17, 10, 9, -0.6],
    ] as const)
      disc(z, y, w, h, hair, 9.4, a);
    for (const s of [-1, 1]) {
      disc(s * 11, 3, 5, 6.6, INK, 9);
      disc(s * 11, 1, 3.4, 3.8, [0.86, 0.56, 0.16], 9.8);
      disc(s * 11 - 1.6, 5.6, 1.8, 2, WHITE, 10.6);
      disc(s * 18, -6, 4, 2.4, BLUSH, 8.6);
      for (const d of [0, 4]) disc(s * (15 + d), -3, 0.9, 0.9, [0.66, 0.38, 0.26], 9);
    }
    disc(0, -10, 5.4, 4.2, [0.55, 0.16, 0.18], 9);
    disc(0, -8, 4, 1.4, WHITE, 9.6);
    // il mestolo alzato
    slab(29, -13, 3, 34, [0.72, 0.74, 0.78], 5, -0.12);
    disc(27, -27, 5, 5, skin, 8);
    disc(32, 8, 9, 7, [0.72, 0.74, 0.78], 7);
    disc(32, 11, 7, 3, [0.95, 0.7, 0.24], 8);
    disc(-19, -28, 6, 10, coat, 6, -0.5);
    disc(-23, -36, 4.6, 4.6, skin, 7);
  },
};

export const PROFUMINI = defineAssets([
  {
    id: 'profumino',
    name: 'Profumino dello specchietto: alberello, o uno di quelli degli achievement (variante)',
    cat: 'garage',
    variants: Object.keys(LOOKS),
    build(k) {
      // il laccetto, fin dentro la sagoma
      const lace: RGB = [0.86, 0.82, 0.72];
      k.box(0, -0.045, 0, 0.0022, 0.09, 0.0022, lace);
      k.blob(0, -0.002, 0, 0.004, 0.004, 0.004, lace);
      (LOOKS[k.variant] ?? LOOKS.alberello!)(k);
    },
  },
]);
