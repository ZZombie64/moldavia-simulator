import type { RGB } from '../../render/clay';
import { C, defineAssets } from '../kit';

// Il garage della banda (city.ts lo arreda con questi) e la lampadina nuda di garage e scale.

const BULB_GLASS: RGB = [1, 0.95, 0.75];
const COUNTER: RGB = [0.45, 0.3, 0.2];

export const GARAGE = defineAssets([
  {
    id: 'lampadina',
    name: 'Lampadina nuda',
    cat: 'palazzo',
    // origine al centro della lampadina; n = intensità della luce (0: fa solo da sé)
    n: 1.2,
    build(k) {
      k.box(0, 0, 0, 0.09, 0.12, 0.09, BULB_GLASS, { layer: 'glow' });
      if (k.n > 0) k.light(0, -0.1, 0, C.bulb, k.n, 7);
    },
  },
  {
    id: 'macchie-olio',
    name: "Macchie d'olio",
    cat: 'garage',
    build(k) {
      // sparse su 6 × 8 m di cemento
      for (let i = 0; i < 7; i++)
        k.box(
          -3 + k.rnd() * 6,
          0.035,
          -4 + k.rnd() * 8,
          0.4 + k.rnd() * 0.9,
          0.01,
          0.3 + k.rnd() * 0.7,
          [0.17, 0.16, 0.15],
          { layer: 'decal' },
        );
    },
  },
  {
    id: 'banco-garage',
    name: 'Banco del garage con pannello degli attrezzi',
    cat: 'garage',
    build(k) {
      k.box(0, 0.47, 0, 0.8, 0.94, 2.4, C.darkWood, { solid: true });
      k.box(0, 0.96, 0, 0.86, 0.06, 2.5, [0.38, 0.24, 0.15]);
      k.box(0.2, 1.08, 0.9, 0.2, 0.18, 0.25, C.metal); // morsa
      k.box(-0.1, 1.1, -0.7, 0.35, 0.22, 0.7, [0.6, 0.15, 0.12]); // cassetta degli attrezzi
      k.box(-0.2, 1.12, 0.1, 0.2, 0.26, 0.45, [0.2, 0.25, 0.2]); // radio da campo
      k.box(-0.44, 1.75, 0, 0.04, 0.9, 2.4, [0.5, 0.4, 0.28]); // pannello forato
      for (let i = 0; i < 6; i++) {
        const y = 1.75 + (k.rnd() - 0.5) * 0.4,
          w = 0.06 + k.rnd() * 0.1,
          h = 0.25 + k.rnd() * 0.35;
        k.box(-0.4, y, 1 - i * 0.4, 0.02, h, w, C.metal, { layer: 'decal' });
      }
      k.anchor('piano', 0, 0.99, 0);
    },
  },
  {
    id: 'lavagna',
    name: 'Lavagna grande con la sua lampada',
    cat: 'garage',
    build(k) {
      // la mappa sopra la disegna game/mapModel.ts
      k.box(0, 1.6, 0, 0.06, 1.6, 3.6, C.darkWood);
      k.box(0.04, 1.6, 0, 0.04, 1.42, 3.42, [0.14, 0.2, 0.16]);
      k.box(0.44, 2.52, 0, 0.12, 0.1, 0.3, BULB_GLASS, { layer: 'glow' });
      k.light(0.74, 2.4, 0, C.bulb, 1.1, 5);
    },
  },
  {
    id: 'bancone-negozio',
    name: 'Bancone del ricettatore',
    cat: 'garage',
    build(k) {
      k.box(0, 0.5, 0, 0.8, 1.0, 2.4, COUNTER, { solid: true });
      k.box(0, 1.02, 0, 0.9, 0.05, 2.5, [0.3, 0.2, 0.13]);
      k.box(-0.05, 1.1, 0.7, 0.3, 0.12, 0.4, [0.25, 0.3, 0.25]); // cassa
      k.box(-0.1, 1.09, -0.6, 0.25, 0.08, 0.35, [0.85, 0.82, 0.7]); // pallottoliere
      for (let i = 0; i < 8; i++)
        k.blob(-0.12, 1.17, -(0.45 + i * 0.04), 0.02, 0.02, 0.02, [0.7, 0.2, 0.15]);
      k.box(0.1, 1.12, -0.05, 0.18, 0.15, 0.24, [0.15, 0.15, 0.15]); // telefono
      k.anchor('piano', 0, 1.05, 0);
    },
  },
  {
    id: 'merce',
    name: 'Merce accatastata',
    cat: 'garage',
    build(k) {
      for (let i = 0; i < 9; i++) {
        const c: RGB = [0.35 + k.rnd() * 0.4, 0.3 + k.rnd() * 0.3, 0.2 + k.rnd() * 0.3];
        const h = 0.3 + k.rnd() * 0.4;
        k.box(
          0,
          0.2 + Math.floor(i / 3) * 0.55 + h / 2,
          -1.7 + (i % 3) * 0.5 + (i > 5 ? 2.4 : 0),
          0.4,
          h,
          0.4,
          c,
        );
      }
    },
  },
  {
    id: 'scaffalatura',
    name: 'Scaffalatura con scatole',
    cat: 'garage',
    build(k) {
      for (const z of [-1.28, 1.28])
        for (const x of [-0.2, 0.2]) k.box(x, 1.0, z, 0.04, 2.0, 0.04, C.metal);
      for (let s = 0; s < 4; s++) {
        k.box(0, 0.3 + s * 0.5, 0, 0.45, 0.04, 2.6, C.metal);
        for (let i = 0; i < 4; i++)
          if (k.rnd() < 0.7) {
            const w = 0.3 + k.rnd() * 0.2;
            k.box(0, 0.45 + s * 0.5, 1 - i * 0.65, 0.3, 0.22, w, [
              0.3 + k.rnd() * 0.5,
              0.25 + k.rnd() * 0.4,
              0.2 + k.rnd() * 0.3,
            ]);
          }
      }
      k.collider(0, 1.0, 0, 0.45, 2.0, 2.6);
    },
  },
  {
    id: 'tavolo-carte',
    name: 'Tavolino con le carte',
    cat: 'garage',
    build(k) {
      k.box(0, 0.25, 0, 0.9, 0.5, 0.6, C.darkWood, { solid: true });
      for (let i = 0; i < 5; i++)
        k.box(-0.2 + i * 0.1, 0.505, -0.05 + (k.rnd() - 0.5) * 0.3, 0.09, 0.01, 0.13, C.linen, {
          layer: 'decal',
        });
      k.post(0.3, 0.5, 0.1, 0.04, 0.24, [0.2, 0.4, 0.25]); // bottiglia
    },
  },
  {
    id: 'calendario',
    name: 'Calendario del 1996 e gagliardetto',
    cat: 'garage',
    build(k) {
      k.box(0, 1.7, 0, 0.02, 0.6, 0.45, [0.85, 0.82, 0.75], { layer: 'decal' });
      k.box(0.005, 1.85, 0, 0.02, 0.25, 0.4, [0.7, 0.3, 0.25], { layer: 'decal' });
    },
  },
]);
