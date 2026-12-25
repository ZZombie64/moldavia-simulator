import { TROPHIES, TROPHY_IDS, type Medal } from '@game/shared';
import { C, defineAssets } from '../../kit';

// La bacheca dei trofei della banda (lavoro 9 di docs/mappa/davide.md): un pannello di sughero nella cornice, appeso
// nel garage (client/src/garage/trophyBoard.ts). Per ogni achievement preso una medaglia col nastrino; per quelli
// da prendere solo la puntina. k.n: i presi, un bit per achievement nell'ordine di TROPHY_IDS. Schiena a x = 0,
// davanti +x, origine a terra.

const CORK = [0.62, 0.45, 0.28] as const;
const GOLD = [0.86, 0.68, 0.22] as const;
/** la medaglia, e il suo lustro */
const MEDALS: Record<Medal, [[number, number, number], [number, number, number]]> = {
  bronzo: [
    [0.62, 0.36, 0.17],
    [0.8, 0.52, 0.28],
  ],
  argento: [
    [0.66, 0.67, 0.7],
    [0.88, 0.89, 0.92],
  ],
  oro: [
    [0.86, 0.68, 0.22],
    [0.98, 0.85, 0.4],
  ],
};
const RIBBONS = [
  [0.75, 0.15, 0.15],
  [0.2, 0.35, 0.7],
  [0.2, 0.55, 0.3],
] as const;
const COLS = 8;
const W = 0.9;
const H = 0.72;
const Y0 = 1.2;

export const TROFEI = defineAssets([
  {
    id: 'bacheca-trofei',
    name: 'Bacheca dei trofei della banda: sughero con le medaglie (n: quelle prese, un bit ciascuna)',
    cat: 'garage',
    build(k) {
      // cornice e sughero
      k.box(0.02, Y0 + H / 2, 0, 0.04, H + 0.08, W + 0.08, C.darkWood);
      k.box(0.045, Y0 + H / 2, 0, 0.012, H, W, [...CORK]);
      // la targhetta in alto
      k.box(0.055, Y0 + H - 0.05, 0, 0.008, 0.06, 0.34, [...GOLD]);
      k.box(0.06, Y0 + H - 0.05, 0, 0.004, 0.02, 0.26, C.black, { layer: 'decal' });
      const rows = Math.ceil(TROPHY_IDS.length / COLS);
      TROPHY_IDS.forEach((id, i) => {
        const z = -W / 2 + ((i % COLS) + 0.5) * (W / COLS);
        const y = Y0 + H - 0.16 - Math.floor(i / COLS) * ((H - 0.2) / rows);
        // più di 31: non basta un «&»
        if (Math.floor(k.n / 2 ** i) % 2) {
          const [face, shine] = MEDALS[TROPHIES[id].medal];
          // nastrino e medaglia
          k.box(0.058, y + 0.03, z, 0.006, 0.05, 0.04, [...RIBBONS[i % RIBBONS.length]!]);
          k.blob(0.064, y - 0.02, z, 0.012, 0.028, 0.028, face);
          k.blob(0.074, y - 0.02, z, 0.004, 0.014, 0.014, shine);
        } else {
          // solo la puntina, dove andrà
          k.blob(0.056, y, z, 0.008, 0.008, 0.008, [0.55, 0.55, 0.52]);
        }
      });
    },
  },
]);
