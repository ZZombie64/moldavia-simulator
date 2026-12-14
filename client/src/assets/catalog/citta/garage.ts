import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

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
  {
    id: 'armadio-garage',
    name: 'Armadio dei vestiti della banda (anta destra aperta, specchio su quella chiusa)',
    cat: 'garage',
    build(k) {
      const W: RGB = [0.5, 0.34, 0.2];
      const D: RGB = [0.3, 0.2, 0.12];
      // cassa: fianchi, fondo, cielo, schiena (davanti = +x aperto)
      k.block(-0.3, 0.3, 0, 0.08, -0.75, 0.75, D, { solid: true });
      k.block(-0.3, 0.3, 2.0, 2.08, -0.77, 0.77, W);
      k.block(-0.3, -0.27, 0.08, 2.0, -0.75, 0.75, D);
      for (const z of [-0.75, 0.75]) k.block(-0.3, 0.3, 0.08, 2.0, z - 0.03 * Math.sign(z), z, W);
      k.block(-0.3, 0.28, 0.08, 2.0, -0.02, 0.02, W); // divisorio
      k.collider(0, 1.04, 0, 0.6, 2.08, 1.54);
      // anta sinistra chiusa, con lo specchio un po' ossidato e un adesivo
      k.block(0.28, 0.31, 0.1, 1.98, -0.73, -0.02, W);
      k.box(0.315, 1.25, -0.38, 0.01, 1.2, 0.5, [0.55, 0.62, 0.66], { layer: 'glow' });
      k.box(0.32, 1.72, -0.2, 0.01, 0.12, 0.12, [0.85, 0.2, 0.15], { layer: 'decal' });
      k.blob(0.33, 1.05, -0.06, 0.02, 0.05, 0.02, C.chrome);
      // anta destra aperta di 100°, cardine sul lato esterno
      k.block(0.3, 1.0, 0.1, 1.98, 0.73, 0.76, W, { rot: [0, 0, 0] });
      // dentro: bastone, le giacche della tuta appese, cappelli sul ripiano, scarpe sotto
      k.cyl(0, 1.8, 0.37, 0.015, 0.68, C.chrome, { rot: [Math.PI / 2, 0, 0] });
      const coats: RGB[] = [
        [0.85, 0.85, 0.82],
        [0.1, 0.1, 0.12],
        [0.35, 0.15, 0.45],
        [0.3, 0.55, 0.75],
        [0.45, 0.65, 0.15],
      ];
      coats.forEach((c, i) => {
        const z = 0.1 + i * 0.12;
        k.box(0, 1.78, z, 0.04, 0.05, 0.03, C.chrome);
        k.blob(0, 1.45, z, 0.2, 0.32, 0.05, c);
        k.box(0.17, 1.4, z, 0.012, 0.4, 0.012, [0.92, 0.92, 0.88]);
      });
      k.block(-0.27, 0.28, 1.88, 1.9, 0.02, 0.73, D); // ripiano
      k.blob(0, 1.96, 0.2, 0.13, 0.07, 0.13, [0.35, 0.25, 0.17]); // colbacco
      k.blob(0.02, 1.93, 0.5, 0.12, 0.04, 0.12, [0.42, 0.36, 0.28]); // coppola
      for (let i = 0; i < 3; i++) {
        const c: RGB = (
          [
            [0.86, 0.84, 0.78],
            [0.12, 0.11, 0.1],
            [0.7, 0.15, 0.12],
          ] as RGB[]
        )[i]!;
        k.blob(0.05, 0.14, 0.15 + i * 0.2, 0.12, 0.06, 0.06, c);
      }
      // dall'altra parte: ripiani con le maglie piegate
      for (const y of [0.5, 1.0, 1.5]) {
        k.block(-0.27, 0.28, y, y + 0.02, -0.73, -0.02, D);
        k.box(0, y + 0.08, -0.38, 0.4, 0.12, 0.5, [0.6, 0.55, 0.45]);
      }
      // sopra: la valigia di cartone
      k.box(-0.02, 2.2, 0.1, 0.45, 0.22, 0.75, [0.5, 0.38, 0.22]);
    },
  },
]);
