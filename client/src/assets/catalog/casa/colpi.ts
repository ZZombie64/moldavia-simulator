import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// I posti chiusi dentro gli appartamenti (cassaforte, baule, vetrina, tubi: items/secrets.ts), le due
// trappole cattive (mina e tagliola: items/traps.ts) e la doppietta a canne mozze.
// Posti chiusi: origine a terra al centro, dietro (-x) c'è il muro.

const IRON: RGB = [0.24, 0.3, 0.28];
const RUST: RGB = [0.42, 0.27, 0.18];
const COPPER: RGB = [0.78, 0.42, 0.22];
const OLIVE: RGB = [0.3, 0.34, 0.18];

/** misure dei collisori dei posti chiusi: profondità (x), altezza, larghezza (z) */
export const SECRET_SIZE = {
  cassaforte: [0.46, 0.62, 0.52],
  baule: [0.46, 0.5, 0.82],
  vetrina: [0.36, 1.5, 0.84],
  tubi: [0.1, 0.9, 0.7],
} as const;

export const COLPI = defineAssets([
  {
    id: 'cassaforte',
    name: 'Cassaforte col quadrante (variante: aperta)',
    cat: 'soggiorno',
    variants: ['chiusa', 'aperta'],
    build(k) {
      const open = k.variant === 'aperta';
      // scocca: fondo, cielo, fianchi, schiena; dentro un ripiano
      k.block(-0.23, 0.2, 0.04, 0.08, -0.26, 0.26, IRON);
      k.block(-0.23, 0.2, 0.58, 0.62, -0.26, 0.26, IRON);
      k.block(-0.23, 0.2, 0.08, 0.58, -0.26, -0.21, IRON);
      k.block(-0.23, 0.2, 0.08, 0.58, 0.21, 0.26, IRON);
      k.block(-0.23, -0.19, 0.08, 0.58, -0.21, 0.21, [0.14, 0.17, 0.16]);
      k.block(-0.19, 0.12, 0.31, 0.33, -0.21, 0.21, [0.4, 0.32, 0.24]);
      for (const x of [-0.18, 0.14])
        for (const z of [-0.2, 0.2]) k.post(x, 0, z, 0.035, 0.05, C.black);
      // sportello: chiuso davanti, aperto di lato sul cardine
      const D = (x: number, y: number, z: number) =>
        open ? ([0.21 + (z + 0.24), y, 0.27 + (x - 0.215)] as const) : ([x, y, z] as const);
      const door = (
        x: number,
        y: number,
        z: number,
        sx: number,
        sy: number,
        sz: number,
        c: RGB,
      ) => {
        const p = D(x, y, z);
        k.box(p[0], p[1], p[2], open ? sz : sx, sy, open ? sx : sz, c);
      };
      door(0.215, 0.33, 0, 0.05, 0.5, 0.46, [0.3, 0.37, 0.34]);
      door(0.245, 0.33, 0, 0.012, 0.4, 0.36, [0.26, 0.32, 0.3]);
      const dial = D(0.265, 0.4, 0);
      const r: [number, number, number] = open ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2];
      k.cyl(dial[0], dial[1], dial[2], 0.062, 0.03, C.chrome, { rot: r });
      k.cyl(
        dial[0] + (open ? 0 : 0.02),
        dial[1],
        dial[2] + (open ? 0.02 : 0),
        0.035,
        0.03,
        C.black,
        { rot: r },
      );
      door(0.272, 0.25, 0, 0.03, 0.03, 0.14, C.chrome);
      door(0.272, 0.25, 0, 0.03, 0.14, 0.03, C.chrome);
    },
  },
  {
    id: 'baule',
    name: 'Baule della nonna col lucchetto (variante: aperto)',
    cat: 'camera',
    variants: ['chiuso', 'aperto'],
    build(k) {
      const open = k.variant === 'aperto';
      const W: RGB = [0.36, 0.2, 0.12];
      k.block(-0.23, 0.23, 0.0, 0.05, -0.41, 0.41, W);
      for (const s of [-1, 1]) {
        k.block(s * 0.2, s * 0.23, 0.05, 0.34, -0.41, 0.41, W);
        k.block(-0.2, 0.2, 0.05, 0.34, s * 0.38, s * 0.41, W);
      }
      k.block(-0.2, 0.2, 0.05, 0.07, -0.38, 0.38, [0.5, 0.18, 0.2]); // fodera
      // fasce di ferro
      for (const z of [-0.3, 0.3]) k.block(-0.236, 0.236, 0, 0.345, z - 0.025, z + 0.025, RUST);
      if (open) {
        // il coperchio sta su contro il muro
        k.box(-0.2, 0.52, 0, 0.07, 0.4, 0.82, W, { rot: [0, 0, 0.12] });
        k.box(-0.155, 0.52, 0, 0.02, 0.34, 0.74, [0.5, 0.18, 0.2], { rot: [0, 0, 0.12] });
        k.box(0.3, 0.02, 0.1, 0.06, 0.04, 0.05, C.chrome, { rot: [0, 0.6, 0] }); // lucchetto per terra
      } else {
        k.cyl(0, 0.35, 0, 0.23, 0.82, W, { rot: [Math.PI / 2, 0, 0] });
        for (const z of [-0.3, 0.3])
          k.cyl(0, 0.35, z, 0.238, 0.05, RUST, { rot: [Math.PI / 2, 0, 0] });
        k.box(0.245, 0.33, 0, 0.03, 0.1, 0.08, RUST);
        k.box(0.268, 0.26, 0, 0.035, 0.07, 0.07, C.chrome);
        k.torus(0.268, 0.3, 0, 0.026, C.chrome, { rot: [0, Math.PI / 2, 0] });
      }
    },
  },
  {
    id: 'vetrina',
    name: 'Vetrina del servizio buono, chiusa a chiave (variante: aperta)',
    cat: 'soggiorno',
    variants: ['chiusa', 'aperta'],
    slots: { legno: [0.34, 0.2, 0.12] },
    build(k) {
      const w = k.c.legno!;
      const open = k.variant === 'aperta';
      k.block(-0.18, 0.18, 0, 0.5, -0.42, 0.42, w); // base cieca
      for (const s of [-1, 1]) {
        k.block(0.18, 0.195, 0.08, 0.44, s * 0.03, s * 0.39, [w[0] * 1.2, w[1] * 1.2, w[2] * 1.2]);
        k.block(-0.18, 0.18, 0.5, 1.46, s * 0.39, s * 0.42, w);
        k.blob(0.21, 0.28, s * 0.07, 0.016, 0.016, 0.016, C.chrome);
      }
      k.block(-0.18, -0.15, 0.5, 1.46, -0.39, 0.39, [w[0] * 0.7, w[1] * 0.7, w[2] * 0.7]);
      k.block(-0.2, 0.2, 1.46, 1.52, -0.45, 0.45, w);
      k.block(-0.15, 0.15, 0.95, 0.97, -0.39, 0.39, w);
      // tazzine che non vale la pena rubare
      for (const z of [-0.32, 0.33]) k.post(-0.08, 0.97, z, 0.035, 0.06, C.white);
      // ante di vetro: chiuse davanti, aperte di lato
      for (const s of [-1, 1]) {
        if (open) {
          k.box(0.36, 0.98, s * 0.43, 0.36, 0.9, 0.02, [0.55, 0.65, 0.68], { layer: 'glass' });
          k.box(0.36, 0.98, s * 0.43, 0.37, 0.03, 0.03, w);
        } else {
          k.block(0.165, 0.18, 0.53, 1.44, s * 0.01, s * 0.385, [0.55, 0.65, 0.68], {
            layer: 'glass',
          });
          for (const y of [0.52, 1.44])
            k.block(0.16, 0.19, y - 0.02, y + 0.02, s * 0.0, s * 0.39, w);
          k.block(0.16, 0.19, 0.5, 1.46, s * 0.0, s * 0.03, w);
        }
      }
      if (!open) k.box(0.2, 0.98, 0.03, 0.02, 0.07, 0.035, [0.85, 0.66, 0.2]); // serratura d'ottone
    },
  },
  {
    id: 'tubi',
    name: 'Tubi di rame a muro (variante: smontati)',
    cat: 'bagno',
    variants: ['interi', 'smontati'],
    build(k) {
      const cut = k.variant === 'smontati';
      const pipe = (y0: number, y1: number, z: number, c: RGB) =>
        k.post(0.0, y0, z, 0.028, y1 - y0, c);
      for (const z of [-0.24, 0.02]) {
        if (cut) {
          pipe(0, 0.1, z, COPPER);
          pipe(0.82, 0.9, z, COPPER);
        } else {
          pipe(0, 0.9, z, COPPER);
          k.cyl(0, 0.45, z, 0.04, 0.05, [0.85, 0.66, 0.3]);
        }
        for (const y of [0.18, 0.74]) k.box(-0.025, y, z, 0.05, 0.03, 0.09, C.metal);
      }
      if (!cut) {
        k.cyl(0, 0.62, 0.16, 0.028, 0.3, COPPER, { rot: [Math.PI / 2, 0, 0] });
        pipe(0.3, 0.62, 0.3, COPPER);
      }
      k.cyl(0.04, 0.12, -0.24, 0.05, 0.02, [0.7, 0.14, 0.12], { rot: [0, 0, Math.PI / 2] }); // rubinetto
      k.box(-0.03, 0.45, 0.03, 0.02, 0.9, 0.7, [0.5, 0.5, 0.46]); // macchia di umido sul muro
    },
  },
  {
    id: 'mina',
    name: 'Mina avanzata dalla guerra, mezza coperta dallo zerbino (varianti: esplosa, disarmata)',
    cat: 'ingresso',
    variants: ['armata', 'esplosa', 'disarmata'],
    build(k) {
      if (k.variant === 'esplosa') {
        // bruciatura, assi saltate e un buco nero
        k.part('cyl', 0, 0.026, 0, 0.75, 0.008, 0.7, [0.1, 0.08, 0.07]);
        k.part('cyl', 0.05, 0.032, 0, 0.38, 0.01, 0.36, [0.03, 0.03, 0.03]);
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          k.box(Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.48, 0.3, 0.025, 0.07, [0.28, 0.17, 0.1], {
            rot: [0.2 * (i % 3), a, 0.35],
          });
        }
        return;
      }
      k.cyl(0, 0.05, 0, 0.19, 0.07, OLIVE);
      k.cyl(0, 0.09, 0, 0.15, 0.03, [0.36, 0.4, 0.22]);
      k.cyl(0, 0.112, 0, 0.055, 0.03, C.black);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        k.box(Math.cos(a) * 0.17, 0.085, Math.sin(a) * 0.17, 0.04, 0.02, 0.03, OLIVE, {
          rot: [0, -a, 0],
        });
      }
      // lo straccio che dovrebbe nasconderla
      k.box(-0.12, 0.04, 0.16, 0.34, 0.03, 0.24, [0.45, 0.3, 0.26], { rot: [0.08, 0.5, 0.12] });
      if (k.variant === 'armata') {
        k.anchor('led', 0.08, 0.125, 0);
        k.blob(0.08, 0.125, 0, 0.026, 0.026, 0.026, [1, 0.12, 0.08], { layer: 'glow', tag: 'led' });
        k.box(0.1, 0.1, 0.05, 0.012, 0.012, 0.16, [0.75, 0.15, 0.12], { rot: [0, 0.5, 0] });
      } else {
        // il cappuccio svitato e il filo tagliato
        k.cyl(0.27, 0.03, 0.06, 0.055, 0.03, C.black);
        k.box(0.14, 0.11, 0.06, 0.012, 0.012, 0.08, [0.75, 0.15, 0.12], { rot: [0.6, 0.5, 0] });
      }
    },
  },
  {
    id: 'tagliola',
    name: 'Tagliola per orsi (variante: scattata)',
    cat: 'ingresso',
    variants: ['aperta', 'scattata'],
    build(k) {
      const S: RGB = [0.38, 0.36, 0.34];
      const shut = k.variant === 'scattata';
      k.box(0, 0.035, 0, 0.62, 0.02, 0.06, RUST);
      for (const s of [-1, 1]) {
        k.box(s * 0.3, 0.05, 0, 0.1, 0.035, 0.09, S); // molle
        k.blob(s * 0.35, 0.06, 0, 0.045, 0.03, 0.045, RUST);
      }
      // due ganasce a mezzaluna coi denti: piatte se è armata, in piedi se è scattata
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const a = ((i + 0.5) / 7) * Math.PI;
          const x = Math.cos(a) * 0.25,
            out = Math.sin(a) * 0.24;
          const tilt = -a * 1 + Math.PI / 2;
          if (shut) {
            k.box(x, 0.06 + out, s * 0.018, 0.13, 0.025, 0.025, S, { rot: [0, 0, -tilt] });
            k.cone(x * 0.86, 0.05 + out * 0.82, s * 0.012, 0.016, 0.05, C.chrome);
          } else {
            k.box(x, 0.05, s * out, 0.13, 0.025, 0.025, S, { rot: [0, s * tilt, 0] });
            k.cone(x * 0.88, 0.06, s * out * 0.88, 0.018, 0.06, C.chrome);
          }
        }
      if (!shut) k.cyl(0, 0.055, 0, 0.085, 0.015, [0.5, 0.36, 0.22]); // piattello
      for (let i = 0; i < 4; i++)
        k.torus(-0.42 - i * 0.055, 0.035, 0.02 * (i % 2), 0.03, RUST, {
          rot: [i % 2 ? 0 : Math.PI / 2, 0, 0],
        });
    },
  },
]);
