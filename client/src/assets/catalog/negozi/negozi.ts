import { C, defineAssets } from '../../kit';
import type { RGB } from '../../../render/clay';

// I negozi del quartiere (per ora lo Sputnik, il minimarket sul viale): insegne e quello che hanno
// solo loro. Banconi, scaffali, frighi e cassette si prendono dagli altri cataloghi.

/** lettere a 5 x 7 quadretti, X = acceso; solo quelle che servono */
const GLYPHS: Record<string, string[]> = {
  S: ['.XXXX', 'X....', 'X....', '.XXX.', '....X', '....X', 'XXXX.'],
  P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
  U: ['X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  T: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  N: ['X...X', 'XX..X', 'X.X.X', 'X..XX', 'X...X', 'X...X', 'X...X'],
  I: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', 'XXXXX'],
  K: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
};
const WORD = 'SPUTNIK';
/** lato di un quadretto delle lettere, in metri */
const PX = 0.13;
const SIGN_RED: RGB = [1, 0.24, 0.16];

export const NEGOZI = defineAssets([
  {
    id: 'insegna-sputnik',
    name: 'Insegna dello Sputnik, il minimarket sul viale',
    cat: 'mercato',
    build(k) {
      // origine sul bordo del tetto, al centro; davanti (+x) la strada. Lettere rosse accese su un
      // pannello scuro, e il satellite col suo bulbo e le quattro antenne, a sinistra
      const letters = WORD.length * 6 - 1;
      const w = letters * PX + 2.4;
      const h = 7 * PX + 0.5;
      for (const s of [-1, 1]) k.box(-0.1, 0.35, s * (w / 2 - 0.4), 0.1, 0.7, 0.1, C.metal);
      k.box(0, 0.7 + h / 2, 0, 0.16, h, w, [0.1, 0.11, 0.16]);
      const z0 = w / 2 - 1.9;
      for (const [i, ch] of [...WORD].entries())
        GLYPHS[ch]!.forEach((row, r) =>
          [...row].forEach((on, c) => {
            if (on !== 'X') return;
            k.box(
              0.1,
              0.95 + (6 - r) * PX + PX / 2,
              z0 - (i * 6 + c) * PX - PX / 2,
              0.05,
              PX * 0.9,
              PX * 0.9,
              SIGN_RED,
              {
                layer: 'glow',
              },
            );
          }),
        );
      // il satellite
      const sz = w / 2 - 0.85;
      const sy = 0.7 + h / 2;
      k.blob(0.2, sy, sz, 0.32, 0.32, 0.32, C.chrome);
      // le quattro antenne, tirate indietro (verso +z) e un po' aperte
      for (const [dy, dx] of [
        [0.12, 0.08],
        [-0.12, 0.08],
        [0.12, -0.08],
        [-0.12, -0.08],
      ] as const)
        k.box(0.2 + dx, sy + dy * 3, sz + 0.75, 0.03, 0.03, 1, C.chrome, { rot: [-dy * 2, 0, 0] });
      k.light(0.8, 1.2, 0, SIGN_RED, 0.9, 6);
    },
  },
]);
