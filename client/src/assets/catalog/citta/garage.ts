import { GARAGE_DOOR, LIFT } from '@game/shared';
import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit } from '../../kit';

// Il garage della banda (world/garage/interior.ts lo arreda con questi, garage/ muove quelli mobili) e la lampadina nuda di garage e scale.

const YELLOW: RGB = [0.82, 0.62, 0.12];
const BULB_GLASS: RGB = [1, 0.95, 0.75];
/** lunghezza dei bracci del ponte: a tutta altezza stanno a circa 27 gradi */
export const LIFT_BAR = 2.4;

/** chiazza per terra coi bordi frastagliati: tante gocce ammucchiate, più fitte in mezzo (r = raggio) */
function splat(k: Kit, x: number, z: number, r: number, c: RGB, y: number) {
  for (let i = 0; i < 14; i++) {
    const a = k.rnd() * Math.PI * 2,
      d = r * k.rnd();
    const s = r * (0.12 + 0.34 * (1 - d / r) + k.rnd() * 0.14);
    k.blob(x + Math.cos(a) * d, y + i * 0.0002, z + Math.sin(a) * d * 0.8, s, 0.004, s * 0.8, c, {
      layer: 'decal',
    });
  }
}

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
    name: 'Bancone del ricettatore: una vecchia porta su assi e lamiere, coi ripiani della merce',
    cat: 'garage',
    build(k) {
      // davanti (+x) il cliente; a -z i ripiani aperti, a +z il fronte di assi inchiodate
      const brick: RGB = [0.45, 0.24, 0.18];
      for (const z of [-1.05, 0, 1.05])
        for (const x of [-0.28, 0.26]) k.block(x - 0.1, x + 0.1, 0, 0.1, z - 0.06, z + 0.06, brick);
      k.block(-0.36, 0.0, 0.1, 1.0, -1.16, 1.16, [0.27, 0.18, 0.12]);
      k.block(0.0, 0.3, 0.1, 1.0, 0.02, 1.16, [0.27, 0.18, 0.12]);
      // ripiani
      for (const y of [0.1, 0.52]) k.block(0, 0.33, y, y + 0.035, -1.16, 0.02, C.wood);
      k.block(0, 0.34, 0.1, 1.0, -1.18, -1.13, C.darkWood);
      // sotto: autoradio strappate coi fili e una batteria; sopra: orologi, un binocolo, musicassette
      for (let i = 0; i < 3; i++) {
        const z = -0.98 + i * 0.28;
        k.block(0.06, 0.27, 0.135, 0.215, z - 0.11, z + 0.11, i === 1 ? C.metal : C.black);
        k.box(0.272, 0.18, z, 0.006, 0.03, 0.1, [0.5, 0.62, 0.4], { layer: 'decal' });
        for (const d of [-0.085, 0.085]) k.blob(0.275, 0.175, z + d, 0.014, 0.016, 0.016, C.chrome);
      }
      k.block(0.06, 0.27, 0.215, 0.29, -0.82, -0.6, [0.2, 0.16, 0.13]);
      k.block(0.08, 0.26, 0.135, 0.32, -0.2, -0.04, [0.14, 0.2, 0.34]);
      k.block(0.05, 0.28, 0.555, 0.575, -1.08, -0.62, [0.4, 0.1, 0.14]);
      for (let i = 0; i < 4; i++) {
        const z = -1.02 + i * 0.12;
        k.box(0.17, 0.58, z, 0.19, 0.008, 0.022, i % 2 ? C.wood : C.black);
        k.cyl(0.17, 0.588, z, 0.026, 0.014, i % 2 ? [0.78, 0.6, 0.22] : C.chrome);
      }
      for (let i = 0; i < 6; i++)
        k.block(0.1, 0.21, 0.555 + i * 0.02, 0.573 + i * 0.02, -0.5, -0.33, [
          0.25 + k.rnd() * 0.5,
          0.2 + k.rnd() * 0.4,
          0.2 + k.rnd() * 0.3,
        ]);
      for (const d of [-0.04, 0.04]) k.cyl(0.18, 0.63, -0.13 + d, 0.034, 0.15, C.black);
      // fronte di assi una diversa dall'altra, rappezzato con un pezzo di lamiera
      const planks: RGB[] = [C.wood, [0.5, 0.36, 0.23], C.darkWood, [0.36, 0.42, 0.38], C.wood];
      planks.forEach((c, i) => {
        const z = 0.03 + i * 0.23;
        k.block(0.3, 0.335, 0.1 + k.rnd() * 0.05, 0.98, z, z + 0.215, c);
        for (const y of [0.2, 0.88]) k.blob(0.337, y, z + 0.11, 0.005, 0.01, 0.01, C.black);
      });
      for (let i = 0; i < 9; i++)
        k.block(0.335, i % 2 ? 0.35 : 0.36, 0.2, 0.66, 0.34 + i * 0.055, 0.395 + i * 0.055, [
          0.42 + k.rnd() * 0.1,
          0.25 + k.rnd() * 0.05,
          0.15,
        ]);
      // il piano: una porta di casa coricata, con la vernice che se ne va, la serratura e i cardini
      const door: RGB = [0.37, 0.4, 0.34];
      k.block(-0.43, 0.45, 1.0, 1.045, -1.25, 1.25, door);
      const top = (x: number, z: number, sx: number, sz: number, c: RGB, n = 0) =>
        k.box(x, 1.046 + n * 0.002, z, sx, 0.004, sz, c, { layer: 'decal' });
      for (const [z, sz] of [
        [-0.62, 0.9],
        [0.6, 0.94],
      ] as const) {
        top(0.01, z, 0.6, sz, [0.27, 0.29, 0.25]);
        top(0.01, z, 0.55, sz - 0.05, door, 1);
      }
      for (let i = 0; i < 13; i++)
        top(
          k.rnd() < 0.5 ? 0.38 - k.rnd() * 0.1 : -0.3 + k.rnd() * 0.6,
          -1.15 + k.rnd() * 2.3,
          0.05 + k.rnd() * 0.12,
          0.06 + k.rnd() * 0.2,
          [0.4, 0.28, 0.18],
          2,
        );
      for (const z of [-0.9, 0.9]) k.block(-0.45, -0.42, 1.0, 1.05, z - 0.06, z + 0.06, C.rust);
      k.block(0.28, 0.36, 1.045, 1.052, 1.0, 1.2, C.rust);
      k.blob(0.32, 1.075, 1.1, 0.035, 0.03, 0.035, [0.6, 0.48, 0.22]);
      // cassetta dei soldi, pallottoliere, telefono, bilancia, quaderno dei debiti, posacenere, vino
      k.block(-0.22, 0.06, 1.045, 1.15, 0.5, 0.86, [0.24, 0.3, 0.24]);
      k.block(-0.23, 0.07, 1.15, 1.175, 0.49, 0.87, [0.2, 0.25, 0.2]);
      k.box(0.066, 1.11, 0.68, 0.008, 0.04, 0.03, [0.65, 0.52, 0.24]);
      for (const z of [-0.78, -0.42])
        k.block(-0.2, 0.0, 1.045, 1.075, z - 0.012, z + 0.012, C.wood);
      for (let r = 0; r < 3; r++) {
        const x = -0.18 + r * 0.08;
        k.cyl(x, 1.075, -0.6, 0.004, 0.36, C.metal, { rot: [Math.PI / 2, 0, 0] });
        for (let i = 0; i < 7; i++)
          k.blob(
            x,
            1.075,
            -0.75 + i * 0.033 + (i > 3 ? 0.08 : 0),
            0.018,
            0.018,
            0.014,
            [0.6, 0.22, 0.14],
          );
      }
      k.block(0.0, 0.2, 1.045, 1.1, -0.16, 0.06, C.black);
      k.cyl(0.11, 1.108, -0.05, 0.07, 0.015, [0.75, 0.72, 0.62]);
      k.cyl(0.11, 1.114, -0.05, 0.03, 0.015, C.black);
      k.box(0.0, 1.135, -0.05, 0.05, 0.035, 0.26, C.black);
      for (const z of [-0.15, 0.05]) k.box(0.0, 1.115, z, 0.06, 0.05, 0.05, C.black);
      k.block(-0.1, 0.12, 1.045, 1.15, -1.14, -0.92, [0.72, 0.68, 0.55]);
      k.cyl(0.122, 1.105, -1.03, 0.04, 0.008, C.white, { rot: [0, 0, Math.PI / 2] });
      k.cyl(0.01, 1.175, -1.03, 0.13, 0.015, C.metal);
      k.box(-0.14, 1.053, 0.22, 0.2, 0.014, 0.28, [0.84, 0.8, 0.66], { rot: [0, 0.25, 0] });
      k.box(-0.14, 1.064, 0.2, 0.01, 0.01, 0.14, [0.15, 0.25, 0.5], { rot: [0, 0.8, 0] });
      k.cyl(0.3, 1.055, 0.3, 0.06, 0.02, [0.5, 0.42, 0.28]);
      for (let i = 0; i < 3; i++)
        k.box(0.3 + (i - 1) * 0.02, 1.072, 0.3, 0.012, 0.012, 0.045, C.linen, {
          rot: [0, i * 1.1, 0],
        });
      k.post(-0.3, 1.045, 1.04, 0.042, 0.19, [0.16, 0.26, 0.14]);
      k.post(-0.3, 1.235, 1.04, 0.016, 0.08, [0.16, 0.26, 0.14]);
      k.post(-0.15, 1.045, 1.06, 0.028, 0.07, [0.4, 0.08, 0.12]);
      k.collider(0, 0.52, 0, 0.86, 1.04, 2.45);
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
  // ---- officina: il ponte e i suoi attorno ----
  {
    id: 'ponte-auto',
    name: 'Ponte sollevatore fatto in casa, arrugginito (lungo x, la rampa davanti)',
    cat: 'garage',
    // lo muove garage/carLift.ts: 'piano' sale, le due 'forbice' si aprono girando attorno al loro perno
    build(k) {
      const { hx: HW, hz: HL, deck } = LIFT;
      const o = { tag: 'piano' };
      // ogni pezzo di ferro ha la sua ruggine
      const rust = (): RGB => {
        const t = 0.8 + k.rnd() * 0.35;
        return [0.29 * t, 0.185 * t, 0.13 * t];
      };
      const flake = (x: number, y: number, z: number, sx: number, sz: number, c: RGB) =>
        k.box(x, y, z, sx, 0.004, sz, c, { tag: 'piano', layer: 'decal' });
      for (const s of [-1, 1]) {
        // la corsia: spezzoni di lamiera saldati, coi bordi di ferro a L
        for (let i = 0; i < 4; i++) {
          const a = -HL + (i * HL) / 2;
          k.block(a, a + HL / 2, deck - 0.03, deck, s * 0.46, s * 0.96, rust(), o);
          k.box(a, deck + 0.004, s * 0.71, 0.03, 0.01, 0.5, [0.2, 0.13, 0.1], o);
        }
        for (const z of [0.46, 0.96])
          k.block(-HL, HL, 0.01, deck + 0.025, s * z - 0.018, s * z + 0.018, rust(), o);
        // due strisce lucide dove passano le ruote, il resto a chiazze
        for (let i = 0; i < 5; i++)
          flake(
            -HL + 0.5 + i * 0.8,
            deck + 0.003,
            s * (0.68 + k.rnd() * 0.06),
            0.35 + k.rnd() * 0.3,
            0.16,
            [0.33, 0.3, 0.27],
          );
        for (let i = 0; i < 12; i++)
          flake(
            -HL + 0.1 + k.rnd() * (2 * HL - 0.2),
            deck + 0.006,
            s * (0.52 + k.rnd() * 0.38),
            0.06 + k.rnd() * 0.2,
            0.04 + k.rnd() * 0.1,
            k.pick<RGB>([
              [0.4, 0.23, 0.13],
              [0.24, 0.15, 0.11],
              [0.44, 0.27, 0.15],
            ]),
          );
        // resti della vernice di una volta, sul fianco che si vede
        for (let i = 0; i < 4; i++)
          k.box(
            -1.7 + i * 1.05 + k.rnd() * 0.3,
            0.07,
            s * 0.98,
            0.16 + k.rnd() * 0.22,
            0.05,
            0.004,
            [0.45, 0.17, 0.13],
            { tag: 'piano', layer: 'decal' },
          );
        // ferma ruote: un pezzo di trave; davanti due assi per salire
        k.block(-HL, -HL + 0.12, deck, deck + 0.1, s * 0.48, s * 0.94, C.wood, o);
        for (const z of [0.59, 0.83])
          k.box(
            HL + 0.24,
            deck / 2 - 0.006,
            s * z,
            0.52,
            0.03,
            0.22,
            z < 0.7 ? C.wood : C.darkWood,
            {
              tag: 'piano',
              rot: [0, 0, -0.19],
            },
          );
      }
      // in mezzo è vuoto: solo quattro traverse
      for (const x of [-HL + 0.06, -0.75, 0.75, HL - 0.06])
        k.block(x - 0.05, x + 0.05, 0.015, 0.07, -0.46, 0.46, rust(), o);
      k.block(-HW * 0.1, HW * 0.1, 0.005, 0.02, -0.4, 0.4, rust(), o);
      for (const [tag, z] of [
        ['forbice-a', 0.78],
        ['forbice-b', 0.7],
      ] as const) {
        for (const s of [-1, 1]) {
          k.box(0, 0.045, s * z, LIFT_BAR, 0.065, 0.05, rust(), { tag });
          for (const x of [-0.9, 0.9]) k.box(x, 0.045, s * z, 0.2, 0.07, 0.056, rust(), { tag });
        }
        k.cyl(0, 0.045, 0, 0.028, z * 2, rust(), { tag, rot: [Math.PI / 2, 0, 0] });
        k.anchor(tag, 0, 0.045, 0);
      }
    },
  },
  {
    id: 'comando-ponte',
    name: 'Comandi del ponte: una scatola su un tubo arrugginito',
    cat: 'garage',
    build(k) {
      k.block(-0.13, 0.13, 0, 0.05, -0.13, 0.13, C.concrete);
      k.post(0, 0.05, 0, 0.035, 0.9, [0.38, 0.23, 0.15]);
      k.post(0.005, 0.4, 0, 0.038, 0.1, [0.5, 0.28, 0.14]);
      k.block(-0.06, 0.07, 0.94, 1.18, -0.09, 0.09, [0.36, 0.35, 0.3]);
      k.box(0.074, 0.97, 0.03, 0.004, 0.06, 0.1, C.rust, { layer: 'decal' });
      k.blob(0.08, 1.12, 0, 0.02, 0.03, 0.03, [0.2, 0.45, 0.22]);
      k.blob(0.08, 1.04, 0, 0.02, 0.03, 0.03, [0.6, 0.12, 0.1]);
      // il nastro che tiene la scatola e il cavo che va per terra
      k.block(-0.065, 0.074, 0.985, 1.005, -0.095, 0.095, [0.14, 0.14, 0.15]);
      k.box(-0.05, 0.5, 0.05, 0.016, 0.95, 0.016, C.black, { rot: [0.05, 0, 0] });
      k.collider(0, 0.6, 0, 0.16, 1.2, 0.24);
    },
  },
  {
    id: 'strisce-officina',
    name: 'Quel che resta delle strisce per terra attorno al ponte, e l’olio',
    cat: 'garage',
    build(k) {
      const X = LIFT.hz + 0.16,
        Z = LIFT.hx + 0.16;
      // metà delle strisce non c'è più
      const dash = (x: number, z: number, sx: number, sz: number) => {
        if (k.rnd() < 0.5) return;
        const t = 0.75 + k.rnd() * 0.25;
        k.box(x, 0.034, z, sx * (0.5 + k.rnd() * 0.5), 0.006, sz, [0.56 * t, 0.46 * t, 0.2 * t], {
          layer: 'decal',
        });
      };
      for (const s of [-1, 1])
        for (let i = 0; i < 8; i++) dash(-X + ((i + 0.5) * X) / 4, s * Z, X / 8, 0.09);
      for (let i = 0; i < 4; i++) dash(-X, -Z + ((i + 0.5) * Z) / 2, 0.09, Z / 4);
      // olio: sotto il ponte e dove si parcheggia da anni, più scuro in mezzo
      for (let i = 0; i < 9; i++) {
        const x = i < 4 ? -1.4 + i * 0.9 : X + 0.6 + k.rnd() * 3;
        const z = (k.rnd() - 0.5) * 1.5;
        const r = 0.2 + k.rnd() * 0.25;
        splat(k, x, z, r, [0.2, 0.18, 0.155], 0.034 + i * 0.0005);
        splat(k, x, z, r * 0.5, [0.12, 0.11, 0.1], 0.038 + i * 0.0005);
      }
    },
  },
  {
    id: 'carrello-attrezzi',
    name: 'Carrello degli attrezzi coi cassetti',
    cat: 'garage',
    build(k) {
      const RED: RGB = [0.62, 0.14, 0.12];
      k.block(-0.22, 0.22, 0.12, 0.82, -0.34, 0.34, RED, { solid: true });
      for (const x of [-0.16, 0.16])
        for (const z of [-0.28, 0.28])
          k.cyl(x, 0.06, z, 0.06, 0.04, C.black, { rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) {
        k.block(0.22, 0.232, 0.17 + i * 0.16, 0.31 + i * 0.16, -0.31, 0.31, [0.5, 0.1, 0.09]);
        k.box(0.242, 0.27 + i * 0.16, 0, 0.02, 0.018, 0.4, C.chrome);
      }
      k.block(-0.22, 0.22, 0.82, 0.84, -0.34, 0.34, C.black);
      k.box(0.02, 0.855, -0.12, 0.05, 0.025, 0.3, C.chrome, { rot: [0, 0.5, 0] });
      k.box(-0.06, 0.855, 0.12, 0.035, 0.025, 0.24, C.metal, { rot: [0, -0.8, 0] });
      k.post(-0.1, 0.84, 0.26, 0.045, 0.13, [0.2, 0.4, 0.6]); // bomboletta
    },
  },
  {
    id: 'compressore',
    name: 'Compressore con la pistola da verniciare',
    cat: 'garage',
    build(k) {
      const B: RGB = [0.16, 0.3, 0.42];
      k.cyl(0, 0.36, 0, 0.2, 0.74, B, { rot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.37, 0.37]) k.blob(0, 0.36, z, 0.2, 0.2, 0.07, B);
      for (const z of [-0.28, 0.28]) k.block(-0.17, 0.17, 0, 0.2, z - 0.03, z + 0.03, C.metal);
      k.block(-0.12, 0.12, 0.54, 0.78, -0.26, 0.0, [0.28, 0.28, 0.28]);
      k.cyl(0, 0.68, 0.14, 0.12, 0.05, C.metal, { rot: [Math.PI / 2, 0, 0] });
      k.blob(0.13, 0.72, -0.13, 0.02, 0.05, 0.05, C.white);
      // il tubo arrotolato e la pistola appoggiata sopra
      for (const y of [0.1, 0.14])
        k.torus(0.3, y, 0.1, 0.13, [0.75, 0.2, 0.12], { rot: [Math.PI / 2, 0, 0] });
      k.box(0.0, 0.8, -0.14, 0.16, 0.035, 0.04, C.chrome);
      k.box(0.05, 0.84, -0.14, 0.05, 0.07, 0.05, [0.7, 0.14, 0.12]);
      k.collider(0, 0.4, 0, 0.42, 0.8, 0.9);
    },
  },
  {
    id: 'serranda-garage',
    name: 'Saracinesca del garage (scorre in su nel muro)',
    cat: 'garage',
    build(k) {
      const H = GARAGE_DOOR.height,
        W = GARAGE_DOOR.half * 2;
      const n = 14;
      for (let i = 0; i < n; i++) {
        const y = ((i + 0.5) * H) / n;
        const c: RGB = i % 2 ? [0.43, 0.44, 0.42] : [0.38, 0.39, 0.38];
        k.box(0, y, 0, i % 2 ? 0.06 : 0.045, H / n + 0.004, W, c);
      }
      k.block(-0.045, 0.045, 0, 0.07, -W / 2, W / 2, [0.2, 0.2, 0.2]);
      k.box(0.05, 0.75, 0.3, 0.02, 0.2, 0.5, C.rust, { layer: 'decal' });
      k.box(0.05, 1.5, -0.8, 0.02, 0.3, 0.16, C.rust, { layer: 'decal' });
      k.box(-0.05, 0.16, 0, 0.04, 0.04, 0.3, C.chrome);
    },
  },
  {
    id: 'pulsantiera',
    name: 'Pulsantiera della saracinesca',
    cat: 'garage',
    build(k) {
      // origine sul muro, al centro
      k.block(0, 0.05, -0.1, 0.1, -0.07, 0.07, YELLOW);
      k.blob(0.055, 0.045, 0, 0.018, 0.03, 0.03, [0.15, 0.5, 0.2]);
      k.blob(0.055, -0.04, 0, 0.018, 0.03, 0.03, [0.7, 0.12, 0.1]);
      k.block(0, 0.02, 0.1, 0.5, -0.012, 0.012, C.black);
    },
  },
  {
    id: 'interruttore',
    name: 'Interruttore a levetta',
    cat: 'garage',
    build(k) {
      k.block(0, 0.03, -0.06, 0.06, -0.05, 0.05, [0.2, 0.17, 0.15]);
      k.box(0.045, 0.015, 0, 0.04, 0.02, 0.018, C.linen, { rot: [0, 0, 0.5] });
      k.block(0, 0.015, 0.06, 1.1, -0.01, 0.01, C.black);
    },
  },
  {
    id: 'neon',
    name: 'Plafoniera col neon (acceso e spento)',
    cat: 'garage',
    build(k) {
      // origine al soffitto, lunga z; garage/ceilingLights.ts accende 'acceso' o 'spento'
      k.block(-0.09, 0.09, -0.06, 0, -0.75, 0.75, C.white);
      for (const z of [-0.7, 0.7]) k.box(0, -0.09, z, 0.06, 0.07, 0.03, C.metal);
      const rot: [number, number, number] = [Math.PI / 2, 0, 0];
      k.cyl(0, -0.1, 0, 0.022, 1.36, [0.95, 1, 0.94], { rot, layer: 'glow', tag: 'acceso' });
      k.cyl(0, -0.1, 0, 0.022, 1.36, [0.55, 0.57, 0.55], { rot, tag: 'spento' });
    },
  },
  {
    id: 'lampadina-filo',
    name: 'Lampadina appesa al filo (accesa e spenta)',
    cat: 'garage',
    build(k) {
      k.post(0, 0.05, 0, 0.008, 0.12, C.black);
      k.post(0, 0.03, 0, 0.03, 0.05, C.black);
      k.blob(0, -0.02, 0, 0.05, 0.065, 0.05, BULB_GLASS, { layer: 'glow', tag: 'acceso' });
      k.blob(0, -0.02, 0, 0.05, 0.065, 0.05, [0.5, 0.48, 0.42], { tag: 'spento' });
    },
  },
  // ---- appesi alle pareti ----
  {
    id: 'cavi-parete',
    name: 'Cavi e scatole elettriche alla parete',
    cat: 'garage',
    build(k) {
      for (const [z, y] of [
        [-0.7, 1.75],
        [0.5, 1.9],
      ] as const) {
        k.block(0, 0.08, y - 0.14, y + 0.14, z - 0.11, z + 0.11, [0.5, 0.51, 0.48]);
        k.box(0.084, y + 0.05, z, 0.006, 0.05, 0.12, [0.85, 0.7, 0.2], { layer: 'decal' });
        k.block(0, 0.02, y + 0.14, 2.56, z - 0.012, z + 0.012, C.black);
      }
      k.block(0, 0.02, 2.3, 2.33, -0.9, 0.9, C.black);
      k.block(0, 0.02, 1.8, 1.82, -0.6, 0.4, C.black);
    },
  },
  {
    id: 'intonaco-scrostato',
    name: 'Intonaco caduto, sotto i mattoni',
    cat: 'garage',
    build(k) {
      const y0 = 1.35 + k.rnd() * 0.15;
      for (let r = 0; r < 6; r++) {
        // ogni fila un po' più corta o più lunga: il bordo non è dritto
        const w = 0.55 - Math.abs(r - 2.5) * 0.14 + k.rnd() * 0.14;
        for (let z = -w; z < w; z += 0.23) {
          const t = 0.85 + k.rnd() * 0.3;
          k.box(
            0.006,
            y0 + r * 0.085,
            z + (r % 2) * 0.1,
            0.012,
            0.072,
            0.21,
            [0.5 * t, 0.24 * t, 0.17 * t],
            {
              layer: 'decal',
            },
          );
        }
      }
    },
  },
  {
    id: 'manifesto-garage',
    name: 'Manifesto attaccato col nastro',
    cat: 'garage',
    variants: ['macchina', 'sole', 'mare', 'lotta'],
    build(k) {
      // davanti = +x, centro a 1,65 m; disegni nostri a campiture, niente scritte
      const Y = 1.65;
      const at = (y: number, z: number, h: number, w: number, c: RGB, n: number, rot = 0) =>
        k.box(0.004 + n * 0.004, Y + y, z, 0.004, h, w, c, { layer: 'decal', rot: [rot, 0, 0] });
      const disc = (y: number, z: number, r: number, c: RGB, n: number) =>
        k.cyl(0.004 + n * 0.004, Y + y, z, r, 0.004, c, {
          layer: 'decal',
          rot: [0, 0, Math.PI / 2],
        });
      const PAPER: RGB = [0.86, 0.81, 0.66];
      const RED: RGB = [0.7, 0.16, 0.12];
      const DARK: RGB = [0.14, 0.13, 0.16];
      at(0, 0, 0.8, 0.58, PAPER, 0);
      if (k.variant === 'macchina') {
        at(0.06, 0, 0.6, 0.5, [0.9, 0.6, 0.2], 1);
        disc(0.16, 0.06, 0.15, [0.96, 0.85, 0.5], 2);
        at(-0.07, 0, 0.09, 0.42, RED, 3);
        at(0.01, 0.01, 0.09, 0.22, RED, 3);
        at(0.01, 0.01, 0.06, 0.17, [0.7, 0.8, 0.82], 4);
        for (const z of [-0.13, 0.13]) disc(-0.12, z, 0.045, DARK, 4);
        at(-0.31, 0, 0.05, 0.4, RED, 1);
      } else if (k.variant === 'sole') {
        at(0.04, 0, 0.66, 0.5, RED, 1);
        for (let i = 0; i < 8; i++)
          at(0.06, 0, 0.46, 0.035, [0.92, 0.72, 0.2], 2, (i * Math.PI) / 8);
        disc(0.06, 0, 0.12, [0.95, 0.82, 0.35], 3);
      } else if (k.variant === 'mare') {
        at(0.14, 0, 0.44, 0.5, [0.55, 0.75, 0.82], 1);
        at(-0.2, 0, 0.26, 0.5, [0.14, 0.34, 0.5], 1);
        disc(0.2, -0.12, 0.07, [0.96, 0.88, 0.6], 2);
        at(0.04, 0.06, 0.22, 0.02, DARK, 3);
        at(0.06, 0.0, 0.16, 0.1, C.white, 2);
        at(-0.08, 0.05, 0.05, 0.22, RED, 3);
      } else {
        // due lottatori di trânta presi per la cintura
        at(0.04, 0, 0.66, 0.5, [0.3, 0.42, 0.3], 1);
        for (const s of [-1, 1]) {
          disc(0.2, s * 0.1, 0.05, [0.85, 0.62, 0.46], 3);
          at(0.05, s * 0.1, 0.22, 0.11, s < 0 ? RED : C.white, 2, s * 0.35);
          at(-0.15, s * 0.14, 0.2, 0.06, DARK, 2, -s * 0.15);
          at(0.08, 0, 0.04, 0.2, [0.85, 0.62, 0.46], 3, s * 0.3);
        }
      }
      for (const y of [-0.38, 0.38])
        for (const z of [-0.27, 0.27])
          at(y, z, 0.05, 0.09, [0.78, 0.72, 0.5], 5, 0.7 * Math.sign(y * z));
    },
  },
  // ---- lo sporco ----
  {
    id: 'sporco-pavimento',
    name: 'Sporco per terra (chiazze, strisciate di gomme, cartacce)',
    cat: 'garage',
    variants: ['chiazze', 'strisciate', 'cartacce'],
    // appoggiato sul cemento del garage (3 cm); n = lunghezza o raggio in metri
    n: 1.5,
    build(k) {
      if (k.variant === 'strisciate') {
        // due strisce di gomme lungo x, interrotte e un po' storte
        for (const s of [-1, 1])
          for (let x = -k.n / 2; x < k.n / 2; x += 0.42) {
            if (k.rnd() < 0.22) continue;
            const t = 0.8 + k.rnd() * 0.35;
            k.box(
              x + 0.2,
              0.033,
              s * 0.71 + Math.sin(x * 0.9) * 0.05,
              0.4,
              0.005,
              0.13 + k.rnd() * 0.05,
              [0.27 * t, 0.245 * t, 0.215 * t],
              { layer: 'decal', rot: [0, (k.rnd() - 0.5) * 0.06, 0] },
            );
          }
      } else if (k.variant === 'cartacce') {
        const at = () => [(k.rnd() - 0.5) * 2 * k.n, (k.rnd() - 0.5) * 2 * k.n] as const;
        for (let i = 0; i < 9; i++) {
          const [x, z] = at(); // mozziconi
          k.box(x, 0.04, z, 0.045, 0.012, 0.012, i % 3 ? C.linen : [0.7, 0.45, 0.25], {
            rot: [0, k.rnd() * 3, 0],
          });
        }
        for (let i = 0; i < 2; i++) {
          const [x, z] = at(); // fogli di giornale
          const yaw = k.rnd() * 3;
          k.box(x, 0.036 + i * 0.002, z, 0.3, 0.005, 0.42, [0.58, 0.55, 0.46], {
            layer: 'decal',
            rot: [0, yaw, 0],
          });
          k.box(x, 0.04 + i * 0.002, z, 0.2, 0.004, 0.14, [0.34, 0.33, 0.3], {
            layer: 'decal',
            rot: [0, yaw, 0],
          });
        }
        for (let i = 0; i < 3; i++) {
          const [x, z] = at(); // carta appallottolata
          k.blob(x, 0.06, z, 0.04, 0.032, 0.036, [0.7, 0.66, 0.55]);
        }
        const [bx, bz] = at(); // una bottiglia rotolata lì
        const rot: [number, number, number] = [Math.PI / 2, 0, 0.7];
        k.cyl(bx, 0.07, bz, 0.036, 0.2, [0.16, 0.26, 0.14], { rot });
      } else {
        // terra e unto, poco più scuri del cemento
        for (let i = 0; i < 7; i++) {
          const a = k.rnd() * Math.PI * 2,
            d = k.n * Math.sqrt(k.rnd()) * 0.8;
          const t = 1.02 - i * 0.03;
          const c: RGB = [0.305 * t, 0.275 * t, 0.235 * t];
          splat(k, Math.cos(a) * d, Math.sin(a) * d, 0.25 + k.rnd() * 0.35, c, 0.0325 + i * 0.0006);
        }
      }
    },
  },
  {
    id: 'sporco-muro',
    name: 'Sporco sul muro (colature dall’alto, muffa e terra in basso)',
    cat: 'garage',
    variants: ['colature', 'muffa'],
    // davanti = +x, origine a terra sul muro; n = larghezza in metri
    n: 1.6,
    build(k) {
      const spot = (y: number, z: number, h: number, w: number, c: RGB, i: number) =>
        k.blob(0.004 + i * 0.0006, y, z, 0.004, h, w, c, { layer: 'decal' });
      if (k.variant === 'muffa') {
        for (let i = 0; i < 16; i++) {
          const t = 0.75 + k.rnd() * 0.35;
          spot(
            0.06 + k.rnd() * k.rnd() * 0.75,
            (k.rnd() - 0.5) * k.n,
            0.06 + k.rnd() * 0.14,
            0.1 + k.rnd() * 0.22,
            i % 3 ? [0.24 * t, 0.22 * t, 0.18 * t] : [0.2 * t, 0.24 * t, 0.17 * t],
            i,
          );
        }
        return;
      }
      // un alone di umido sotto il soffitto, da cui cola ruggine
      for (let i = 0; i < 7; i++)
        spot(2.4 - k.rnd() * 0.2, (k.rnd() - 0.5) * k.n * 0.8, 0.14, 0.26, [0.49, 0.445, 0.36], i);
      for (let i = 0; i < 9; i++) {
        const z = (k.rnd() - 0.5) * k.n;
        const h = 0.3 + k.rnd() * 0.9;
        const t = 0.8 + k.rnd() * 0.3;
        k.box(
          0.01,
          2.5 - h / 2,
          z,
          0.005,
          h,
          0.025 + k.rnd() * 0.05,
          [0.38 * t, 0.3 * t, 0.2 * t],
          {
            layer: 'decal',
          },
        );
      }
    },
  },
  {
    id: 'ragnatela',
    name: 'Ragnatela nell’angolo del soffitto',
    cat: 'garage',
    build(k) {
      // origine nell'angolo in alto; si allarga verso +x e +z, e scende
      const c: RGB = [0.6, 0.59, 0.54];
      const R = 0.42;
      for (let i = 0; i < 5; i++) {
        const a = (i / 4) * (Math.PI / 2);
        k.box((Math.cos(a) * R) / 2, -0.12, (Math.sin(a) * R) / 2, R, 0.004, 0.004, c, {
          rot: [0, -a, -0.5],
        });
      }
      for (const r of [0.16, 0.27, 0.38])
        for (let i = 0; i < 4; i++) {
          const a = ((i + 0.5) / 4) * (Math.PI / 2);
          k.box(Math.cos(a) * r, -0.02 - r * 0.5, Math.sin(a) * r, 0.004, 0.004, r * 0.39, c, {
            rot: [0, -a, 0],
          });
        }
    },
  },
  {
    id: 'mucchio-rottami',
    name: 'Mucchio di rottami: cerchione, marmitta, latte d’olio, cartone',
    cat: 'garage',
    build(k) {
      // contro il muro, che sta a -x; un metro di larghezza
      const R: RGB = [0.4, 0.24, 0.15];
      k.box(-0.14, 0.02, 0, 0.5, 0.02, 0.95, [0.45, 0.34, 0.22], { rot: [0, 0.08, 0] });
      k.cyl(-0.16, 0.24, -0.26, 0.2, 0.12, R, { rot: [0, 0, 1.25] });
      k.cyl(-0.1, 0.26, -0.26, 0.12, 0.07, [0.22, 0.15, 0.12], { rot: [0, 0, 1.25] });
      k.cyl(-0.02, 0.1, 0.12, 0.07, 0.5, [0.35, 0.27, 0.22], { rot: [Math.PI / 2, 0, 0.25] });
      k.cyl(0.0, 0.09, 0.5, 0.022, 0.4, R, { rot: [Math.PI / 2, 0, -0.2] });
      const cans: RGB[] = [
        [0.5, 0.36, 0.12],
        [0.2, 0.3, 0.36],
        [0.42, 0.16, 0.12],
      ];
      cans.forEach((c, i) => {
        const x = -0.24 + (i % 2) * 0.05,
          z = 0.12 + i * 0.15;
        k.post(x, 0.03, z, 0.062, 0.19, c);
        k.post(x, 0.22, z, 0.055, 0.008, [0.14, 0.12, 0.11]);
        k.box(x + 0.062, 0.15, z, 0.006, 0.12, 0.02, [0.12, 0.1, 0.09], { layer: 'decal' });
      });
      k.blob(0.1, 0.05, -0.1, 0.12, 0.035, 0.1, [0.34, 0.36, 0.4]); // straccio unto
      k.collider(-0.12, 0.22, 0, 0.4, 0.44, 0.95);
    },
  },
]);
