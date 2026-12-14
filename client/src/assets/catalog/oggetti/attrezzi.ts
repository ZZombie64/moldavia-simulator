import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// Gli attrezzi che si comprano all'armadio (shared/src/gear.ts), coricati: si vedono nell'inventario,
// infilati nella cintura. Lunghi una trentina di centimetri lungo z, origine al centro, a terra.

const STEEL: RGB = [0.62, 0.64, 0.66];
const DARK: RGB = [0.2, 0.21, 0.23];
const RED: RGB = [0.72, 0.14, 0.1];
const BLUE: RGB = [0.16, 0.3, 0.58];
const LEATHER: RGB = [0.36, 0.2, 0.1];
const HALF = Math.PI / 2;

export const ATTREZZI = defineAssets([
  {
    id: 'attrezzo',
    name: 'Attrezzi da cintura: pinze, piede di porco, chiave a tubo, salame, scotch, tagliavetro, stetoscopio',
    cat: 'garage',
    variants: ['pinze', 'piede', 'chiave', 'salame', 'scotch', 'tagliavetro', 'stetoscopio'],
    build(k) {
      const y = 0.025;
      switch (k.variant) {
        case 'pinze':
          for (const s of [-1, 1]) {
            k.capsule(s * 0.034, y, 0.075, 0.015, 0.11, RED, { rot: [HALF, 0, -s * 0.2] }); // manici di gomma
            k.box(s * 0.012, y, -0.055, 0.02, 0.022, 0.075, STEEL, { rot: [0, s * 0.12, 0] }); // becchi
          }
          k.cyl(0, y, 0, 0.024, 0.034, DARK);
          break;
        case 'piede':
          k.cyl(0, y, 0.01, 0.013, 0.27, BLUE, { rot: [HALF, 0, 0] });
          k.cyl(0.018, y, -0.137, 0.013, 0.055, BLUE, { rot: [HALF, 0, 0.67] }); // il collo
          for (const s of [-1, 1])
            k.box(0.052 + s * 0.004, y, -0.156 + s * 0.011, 0.042, 0.014, 0.012, STEEL, {
              rot: [0, 0.35 + s * 0.15, 0],
            });
          k.box(0, y, 0.155, 0.032, 0.01, 0.045, STEEL);
          break;
        case 'chiave':
          // giratubi rosso: manico, ganascia fissa, ganascia mobile, ghiera
          k.box(0, y, 0.055, 0.03, 0.026, 0.2, RED);
          k.box(0, y, -0.06, 0.044, 0.03, 0.05, RED);
          k.box(0.006, y, -0.125, 0.075, 0.026, 0.026, STEEL);
          k.box(0.018, y, -0.085, 0.05, 0.024, 0.02, STEEL);
          k.box(-0.022, y, -0.1, 0.016, 0.024, 0.07, STEEL);
          k.cyl(-0.02, y, -0.055, 0.02, 0.022, DARK, { rot: [HALF, 0, 0] });
          break;
        case 'salame':
          k.capsule(0, 0.042, 0, 0.042, 0.16, [0.5, 0.12, 0.1], { rot: [HALF, 0, 0] });
          for (let i = -2; i <= 2; i++) k.torus(0, 0.042, i * 0.04, 0.043, [0.88, 0.82, 0.68]); // lo spago
          for (const s of [-1, 1])
            k.blob(0, 0.042, s * 0.128, 0.016, 0.016, 0.014, [0.88, 0.82, 0.68]);
          for (let i = 0; i < 7; i++)
            k.blob(
              (k.rnd() - 0.5) * 0.05,
              0.08,
              (k.rnd() - 0.5) * 0.17,
              0.007,
              0.004,
              0.009,
              [0.82, 0.6, 0.52],
            );
          break;
        case 'scotch':
          for (const [r, c] of [
            [0.082, [0.74, 0.55, 0.3]],
            [0.062, [0.8, 0.62, 0.36]],
          ] as [number, RGB][])
            k.part('ring', 0, 0.026, 0, r, r, 0.1, c, { rot: [HALF, 0, 0] });
          k.box(0.1, 0.026, -0.05, 0.004, 0.045, 0.09, [0.78, 0.6, 0.34], { rot: [0, 0.25, 0] }); // il pezzo che pende
          break;
        case 'tagliavetro':
          k.capsule(0, y, 0.06, 0.014, 0.12, [0.82, 0.62, 0.16], { rot: [HALF, 0, 0] });
          k.cyl(0, y, -0.045, 0.01, 0.07, STEEL, { rot: [HALF, 0, 0] });
          k.cyl(0, y, -0.088, 0.013, 0.006, DARK, { rot: [0, 0, HALF] }); // la rotella
          // la ventosa per tenere il vetro
          k.cyl(0.07, 0.012, 0.02, 0.046, 0.016, RED);
          k.cyl(0.07, 0.034, 0.02, 0.014, 0.04, DARK);
          break;
        case 'stetoscopio': {
          // tubo ad ansa, archetto con le olive, campana
          const n = 14;
          const at = (t: number): [number, number] => [
            Math.sin(t * Math.PI * 1.5) * 0.085,
            -0.02 + t * 0.15 - Math.cos(t * Math.PI * 1.5) * 0.03,
          ];
          for (let i = 0; i < n; i++) {
            const [x0, z0] = at(i / n),
              [x1, z1] = at((i + 1) / n);
            k.cyl(
              (x0 + x1) / 2,
              0.016,
              (z0 + z1) / 2,
              0.009,
              Math.hypot(x1 - x0, z1 - z0) + 0.006,
              DARK,
              { rot: [HALF, 0, -Math.atan2(x1 - x0, z1 - z0)] },
            );
          }
          const [bx, bz] = at(1);
          k.cyl(bx, 0.018, bz + 0.02, 0.032, 0.02, STEEL);
          k.cyl(bx, 0.03, bz + 0.02, 0.026, 0.004, [0.86, 0.85, 0.8]);
          for (const s of [-1, 1]) {
            k.cyl(s * 0.034, 0.016, -0.1, 0.006, 0.115, STEEL, { rot: [HALF, 0, s * 0.5] });
            k.blob(s * 0.062, 0.016, -0.152, 0.012, 0.012, 0.014, DARK);
          }
          break;
        }
      }
    },
  },
  {
    id: 'cintura-attrezzi',
    name: 'Cintura da idraulico stesa, vista dall’alto (n = quanti posti)',
    cat: 'garage',
    n: 2,
    build(k) {
      const P = 0.4;
      const w = k.n * P;
      k.box(0, 0.012, 0, w + 0.1, 0.024, 0.13, LEATHER);
      for (const s of [-1, 1])
        k.box(0, 0.026, s * 0.054, w + 0.08, 0.004, 0.006, [0.72, 0.58, 0.36]); // cuciture
      for (let i = 0; i < k.n; i++) {
        const x = (i - (k.n - 1) / 2) * P;
        // la tasca: cuoio più chiaro, due borchie
        k.box(x, 0.02, 0.03, 0.27, 0.03, 0.2, [0.46, 0.27, 0.14]);
        for (const s of [-1, 1])
          k.blob(x + s * 0.115, 0.038, 0.11, 0.012, 0.008, 0.012, [0.78, 0.65, 0.3]);
      }
      // la fibbia
      const bx = -w / 2 - 0.07;
      for (const s of [-1, 1]) {
        k.box(bx, 0.024, s * 0.07, 0.1, 0.022, 0.018, [0.78, 0.65, 0.3]);
        k.box(bx + s * 0.045, 0.024, 0, 0.018, 0.022, 0.15, [0.78, 0.65, 0.3]);
      }
    },
  },
]);
