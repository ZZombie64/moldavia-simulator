import { GARAGE_DOOR, LIFT } from '@game/shared';
import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// Il garage della banda (world/garage/interior.ts lo arreda con questi, garage/ muove quelli mobili) e la lampadina nuda di garage e scale.

const YELLOW: RGB = [0.82, 0.62, 0.12];
const BULB_GLASS: RGB = [1, 0.95, 0.75];
/** lunghezza dei bracci del ponte: a tutta altezza stanno a circa 27 gradi */
export const LIFT_BAR = 2.4;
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
  // ---- officina: il ponte e i suoi attorno ----
  {
    id: 'ponte-auto',
    name: 'Ponte sollevatore a forbice (lungo x, la rampa davanti)',
    cat: 'garage',
    // lo muove garage/carLift.ts: 'piano' sale, le due 'forbice' si aprono girando attorno al loro perno
    build(k) {
      const RED: RGB = [0.6, 0.13, 0.1];
      const { hx: HW, hz: HL, deck } = LIFT;
      const o = { tag: 'piano' };
      k.block(-HL, HL, 0.005, deck - 0.015, -HW, HW, RED, o);
      // due corsie di lamiera mandorlata, in mezzo la vernice rossa consumata
      for (const s of [-1, 1]) {
        k.block(-HL, HL, deck - 0.015, deck, s * 0.46, s * 0.96, C.metal, o);
        for (let i = 0; i < 14; i++)
          k.box(-HL + 0.2 + i * 0.305, deck + 0.002, s * 0.71, 0.03, 0.006, 0.4, C.chrome, {
            tag: 'piano',
            layer: 'decal',
            rot: [0, i % 2 ? 0.5 : -0.5, 0],
          });
        // ferma ruote in fondo, rampa davanti
        k.block(-HL, -HL + 0.1, deck, deck + 0.1, s * 0.46, s * 0.96, YELLOW, o);
        k.box(HL + 0.24, deck / 2 - 0.006, s * 0.71, 0.5, 0.02, 0.5, C.metal, {
          tag: 'piano',
          rot: [0, 0, -0.19],
        });
      }
      for (const [tag, z] of [
        ['forbice-a', 0.78],
        ['forbice-b', 0.7],
      ] as const) {
        for (const s of [-1, 1]) k.box(0, 0.045, s * z, LIFT_BAR, 0.06, 0.05, YELLOW, { tag });
        k.cyl(0, 0.045, 0, 0.025, z * 2, C.metal, { tag, rot: [Math.PI / 2, 0, 0] });
        k.anchor(tag, 0, 0.045, 0);
      }
    },
  },
  {
    id: 'comando-ponte',
    name: 'Colonnina coi comandi del ponte',
    cat: 'garage',
    build(k) {
      k.block(-0.12, 0.12, 0, 0.04, -0.12, 0.12, C.metal);
      k.block(-0.05, 0.05, 0.04, 0.9, -0.06, 0.06, YELLOW);
      k.block(-0.08, 0.08, 0.9, 1.2, -0.12, 0.12, [0.3, 0.32, 0.34]);
      k.blob(0.09, 1.12, 0, 0.02, 0.035, 0.035, [0.2, 0.6, 0.25]);
      k.blob(0.09, 1.02, 0, 0.02, 0.035, 0.035, [0.75, 0.12, 0.1]);
      k.box(0.082, 0.95, 0, 0.004, 0.03, 0.14, C.linen, { layer: 'decal' });
      k.collider(0, 0.6, 0, 0.16, 1.2, 0.24);
    },
  },
  {
    id: 'strisce-officina',
    name: 'Strisce gialle e nere per terra attorno al ponte',
    cat: 'garage',
    build(k) {
      const X = LIFT.hz + 0.16,
        Z = LIFT.hx + 0.16;
      const dash = (x: number, z: number, i: number, sx: number, sz: number) =>
        k.box(x, 0.034, z, sx, 0.006, sz, i % 2 ? [0.12, 0.12, 0.12] : YELLOW, {
          layer: 'decal',
        });
      for (const s of [-1, 1])
        for (let i = 0; i < 16; i++)
          dash(-X + ((i + 0.5) * 2 * X) / 16, s * Z, i, (2 * X) / 16, 0.1);
      for (let i = 0; i < 8; i++) dash(-X, -Z + ((i + 0.5) * 2 * Z) / 8, i, 0.1, (2 * Z) / 8);
      // olio colato dove si parcheggia da anni
      for (let i = 0; i < 4; i++)
        k.blob(
          X + 0.5 + k.rnd() * 2.6,
          0.034,
          (k.rnd() - 0.5) * 1.6,
          0.16 + k.rnd() * 0.2,
          0.004,
          0.14,
          [0.2, 0.19, 0.18],
          { layer: 'decal' },
        );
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
]);
