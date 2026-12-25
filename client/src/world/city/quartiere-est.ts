import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { flag } from '../spiazzo';
import { buildingWorld, roadNet } from './plan';

// L'arredo del quartiere, metà est (x >= 0): cortili, davanti ai portoni, prati fra i palazzi (Phil, 22 dicembre). Ogni
// posto ha la sua idea: la piazzetta del poeta, il cinema in cortile del 15, i panni del 17, gli orti del 19, il
// guardiano del cantiere che abita in un autobus. I modelli nuovi sono in assets/catalog/citta/quartiereEst.ts.
// Dove si siede la gente lo dice places.ts: qui le panchine restano vuote.

const E = 0,
  N = Math.PI / 2,
  W = Math.PI,
  S = -Math.PI / 2;

const SLABS: RGB = [0.52, 0.5, 0.46];
const BRICKS: RGB = [0.5, 0.35, 0.29];
const CEMENT: RGB = [0.48, 0.47, 0.44];
const GRAVEL: RGB = [0.4, 0.37, 0.32];
const SAND: RGB = [0.62, 0.54, 0.38];
const SOIL: RGB = [0.3, 0.23, 0.16];

/** la casa della cultura, come in pianta.json: è girata, e la sua piazzetta con lei */
const CULTURE = { x: 42, z: -42, yaw: 16 };
const TURN = (-CULTURE.yaw * Math.PI) / 180;

type Rect = [x0: number, x1: number, z0: number, z1: number];
/** fra gli occupati, quelli senza prato: lì non cresce neanche l'erba bassa (prato.ts) */
export const BARE_EST: Rect[] = [
  [24, 56, -36, -21], // la piazzetta del poeta
  [59, 79, -50, -36], // il razzo
  [36, 56, -92, -84], // il parcheggio dietro all'8
  [84, 99, -131, -123], // l'orto del 6
  [128, 168, -117, -84], // il cantiere
  [86, 106, 9, 32], // il cinema del 15
  [18, 46, 107, 130], // gli orti del 19
  [124, 148, 88, 112], // i girasoli
];
/** rettangoli occupati, [x0, x1, z0, z1]: lì non crescono alberi, cespugli ed erbacce a caso (courtyards.ts) */
export const KEPT_EST: Rect[] = [
  ...BARE_EST,
  [36, 56, -73, -61], // davanti all'8
  [76, 96, -71, -60], // davanti al 9
  [2, 20, -77, -58], // il castello del 7
  [0, 58, -147, -130], // davanti al 5
  [76, 124, -152, -140], // davanti al 6
  [120, 147, -81, -64], // l'autobus del guardiano
  [44, 100, 49, 55], // davanti al 16
  [30, 58, 58, 69], // i panni
  [64, 100, 58, 69], // la pergola del 18
  [30, 70, 87, 97], // davanti al 17
  [84, 100, 91, 95], // davanti al 18
  [6, 50, 155, 160], // davanti al 19
  [60, 112, 134, 140], // davanti alla scuola
  [120, 128, 132, 150], // gli attrezzi
  [141, 151, 124, 131], // la tribunetta
  [0, 7, 52, 62], // il tiglio dietro al 13
];

/** cose piccole: da lontano non si disegnano (ctx.detail) */
const SMALL = new Set([
  'girasole',
  'copertone-fiori',
  'fioriera-cemento',
  'tavolino-ombrellone',
  'biciclette',
  'gomme',
  'tanica',
  'tv-rotta',
  'cestino',
  'cassetta-frutta',
  'bidone-pioggia',
]);

export function buildEst(ctx: BuildContext, rnd: () => number) {
  const near: BuildContext = ctx.detail ? { ...ctx, clay: ctx.detail } : ctx;
  const put = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(SMALL.has(id) ? near : ctx, id, x, ctx.heightAt(x, z), z, yaw, { rnd, ...o });
  /** lastre a terra: una per volta, ognuna alla quota e con la pendenza del prato lì sotto */
  const pave = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    c: RGB,
    o: {
      step?: number;
      at?: (x: number, z: number) => readonly [number, number];
      yaw?: number;
    } = {},
  ) => {
    const nx = Math.max(1, Math.round((x1 - x0) / (o.step ?? 2))),
      nz = Math.max(1, Math.round((z1 - z0) / (o.step ?? 2)));
    const [w, d] = [(x1 - x0) / nx, (z1 - z0) / nz];
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) {
        const [lx, lz] = [x0 + (i + 0.5) * w, z0 + (k + 0.5) * d];
        const [x, z] = o.at?.(lx, lz) ?? [lx, lz];
        if (roadNet.fromEdge(x, z) < 0.7) continue;
        const slope = (dx: number, dz: number) =>
          (ctx.heightAt(x + dx, z + dz) - ctx.heightAt(x - dx, z - dz)) / 2;
        const g = 0.94 + rnd() * 0.12;
        flag(
          ctx.decal,
          x,
          ctx.heightAt(x, z) + 0.04,
          z,
          w - 0.03,
          d - 0.03,
          [c[0] * g, c[1] * g, c[2] * g],
          [-Math.atan(slope(0, 1)), o.yaw ?? 0, Math.atan(slope(1, 0))],
        );
      }
  };
  /** girasoli in fila da (x0, z0) a (x1, z1), un po' storti; guardano a sud */
  const sunflowers = (x0: number, z0: number, x1: number, z1: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0;
      put(
        'girasole',
        x0 + (x1 - x0) * t + (rnd() - 0.5) * 0.3,
        z0 + (z1 - z0) * t,
        S + rnd() - 0.5,
        {
          n: 1.5 + rnd() * 0.8,
        },
      );
    }
  };
  const PAINT: RGB[] = [
    [0.88, 0.88, 0.82],
    [0.3, 0.46, 0.72],
    [0.82, 0.32, 0.26],
    [0.86, 0.74, 0.28],
  ];
  const tyres = (x0: number, z: number, n: number, step = 1.1) => {
    for (let i = 0; i < n; i++)
      put('copertone-fiori', x0 + i * step, z, 0, { colors: { vernice: PAINT[i % 4]! } });
  };

  // --- la casa della cultura: la piazzetta del poeta, nel sistema del palazzo (lz 9 è la facciata)
  const at = (lx: number, lz: number) => buildingWorld(CULTURE, lx, lz);
  const putAt = (id: string, lx: number, lz: number, yaw: number, o?: AssetOpts) =>
    put(id, ...at(lx, lz), yaw + TURN, o);
  // a ovest della scalinata il prato è una gobba: la piazzetta sta a est, dove è in piano
  pave(-2, 2, 11.8, 20, SLABS, { at, yaw: TURN });
  pave(2.4, 11.6, 11.8, 17, SLABS, { at, yaw: TURN });
  pave(2.4, 11.6, 17, 17.3, BRICKS, { at, yaw: TURN });
  putAt('busto-poeta', 7, 15, S);
  putAt('aiuola-rose', 3.7, 14.8, E);
  putAt('panchina', 9.6, 14.2, W);
  putAt('fioriera-cemento', 9.6, 12.8, 0);
  putAt('lampione-piazza', 2.5, 17.2, 0);
  putAt('lampione-piazza', 11.2, 13.4, 0);
  putAt('pennoni', -5.2, 12.9, S);
  putAt('bacheca-manifesti', -10.3, 13.2, S);
  putAt('panchina', -6.2, 16.4, S);
  putAt('cestino', -4.8, 16.4, 0);

  // --- piazza del mercato: i tavolini vicino al kvas, le fioriere verso il viale, chi vende senza banco
  put('tavolino-ombrellone', 30.6, 2.2, 0.3);
  put('tavolino-ombrellone', 34, 1.4, 1.4);
  for (const x of [40, 45, 50]) put('fioriera-cemento', x, 0);
  put('bacheca-manifesti', 28.4, 16.6, N);
  put('cassette-vuote', 43.4, 2.3, S);
  put('vestiti-terra', 33.4, 17, N);
  put('bilancia-colonna', 36.4, 14.4, E);
  put('carretto-mano', 53.4, 16.6, 0.3);

  // --- piazzale delle torri: davanti all'8 il bar delle scale, davanti al 9 il domino; di là il razzo
  pave(45, 47, -71.9, -63, CEMENT);
  put('tavolino-ombrellone', 50.5, -66.5, 0.8);
  put('materiali-cantiere', 53.6, -69, 0.5, { variant: 'bobina' });
  sunflowers(38.2, -71, 43.4, -71, 6);
  put('panchina', 41, -69.4, S);
  pave(85, 87, -69.9, -61.2, CEMENT);
  put('tavolo-domino', 80.5, -66.6, 0.2);
  put('panchina', 91, -68.4, S);
  tyres(89, -64.5, 4);
  pave(61, 76, -47.5, -38.5, SAND, { step: 1.5 });
  put('razzo-giochi', 65.5, -43, E);
  put('giostra-girevole', 71.5, -42);
  put('panchina', 71.5, -38.2, N);
  put('lampione-cortile', 60.2, -39, E, { variant: 'cappello' });

  // --- il 7: il castello, la sabbiera e l'altalena, sotto le finestre delle nonne
  put('castello-scivolo', 8, -72, E);
  put('sabbiera', 15.5, -72.5);
  put('altalena', 14, -65, N);
  put('panchina', 7, -66.5, N);
  tyres(4.2, -76.2, 4, 3.4);

  // --- dietro all'8: due box di lamiera e la macchina che il signor Vasile ripara dal 1987
  pave(38, 54, -89, -84.6, GRAVEL, { step: 1.6 });
  put('box-lamiera', 39.5, -85.6, W, { colors: { lamiera: [0.42, 0.34, 0.26] } });
  put('box-lamiera', 51.2, -85.6, E, { colors: { lamiera: [0.3, 0.42, 0.36] } });
  put('macchina-mattoni', 45.3, -86, 0.08);
  put('gomme', 43.3, -88.2);
  put('tanica', 47.6, -87.8, 0.6);
  put('divano-sfondato', 45.6, -88.2, N, { colors: { stoffa: [0.42, 0.3, 0.42] } });

  // --- il 5: panchine e girasoli sotto le finestre, di là dalla stradina i tappeti e i panni
  for (const x of [13, 28, 43]) put('panchina', x, -144.9, S);
  sunflowers(15, -145.2, 18.6, -145.2, 4);
  sunflowers(30, -145.2, 32.8, -145.2, 3);
  put('battitappeti', 14.5, -134.5, N);
  put('stendipanni', 22, -134.5, N);
  put('materiali-cantiere', 50, -134, 1.2, { variant: 'bobina' });

  // --- il 6: la pergola sul davanti, un orto col cesso di là dalla stradina
  put('pergola', 91.5, -145.6, E);
  put('panchina', 108.5, -149.6, S);
  tyres(103.8, -149.4, 2);
  put('orto', 90, -127);
  put('latrina', 96.5, -126.5, S);

  // --- il cantiere fermo dall'89: la gru sopra lo scheletro, la baracca, i tubi con chi ci dorme
  put('gru-cantiere', 164, -98.5, W);
  put('baracca-cantiere', 132.5, -101, E);
  put('materiali-cantiere', 150, -112.4, 0.12, { variant: 'tubi' });
  put('materiali-cantiere', 141.5, -112.6, -0.2, { variant: 'tubi' });
  put('materiali-cantiere', 136.2, -96.6, 0.7, { variant: 'bobina' });

  // --- il guardiano abita nell'autobus, di qua dal cancello
  put('autobus-baracca', 133.4, -73.6, N);
  put('orto', 124.8, -74.6);
  sunflowers(130.4, -77, 130.4, -70.6, 5);
  put('bidone-pioggia', 135.6, -69, 0);

  // --- il 15: il cinema in cortile, un divano e un televisore che non va
  pave(86.2, 97, 10.6, 12.4, CEMENT);
  put('cassetta-frutta', 103, 21.7, 0);
  stampAsset(near, 'tv-rotta', 103, ctx.heightAt(103, 21.7) + 0.28, 21.7, W, { rnd });
  put('divano-sfondato', 98.2, 21.7, E, { colors: { stoffa: [0.5, 0.24, 0.22] } });
  put('panchina', 95.8, 19.2, E);
  put('panchina', 95.8, 24.2, E);
  put('panchina', 93.6, 21.7, E);
  put('lampione-cortile', 103.5, 27, W, { variant: 'spento' });

  // --- il 16: una fila di copertoni dipinti, le panchine fra un portone e l'altro
  for (const x of [63, 81]) put('panchina', x, 51.3, S);
  for (const x of [58.6, 65.6, 76.6, 83.6]) tyres(x, 51.2, 2, 1.6);

  // --- i prati fra il 16, il 17 e il 18: di qua i panni di tutti, di là la pergola con l'orto e i piccioni
  for (const x of [37, 41, 45]) put('stendipanni', x, 63.4, E);
  put('battitappeti', 52, 64, 0);
  put('panchina', 48.6, 66.6, S);
  put('pergola', 71, 64.6, E);
  put('forno-cortile', 77.5, 64, W);
  put('orto', 85, 65.6);
  put('piccionaia', 95, 64.5);

  // --- il 17: le rose della capoclasse, guai a chi le tocca; il 18: due copertoni ai lati del portone
  put('aiuola-rose', 50, 90.6, N);
  for (const x of [46.4, 53.6]) put('panchina', x, 90.4, S);
  put('cestino', 44.9, 90.4);
  for (const x of [86.5, 97.5]) tyres(x, 93, 1);

  // --- il 19: le panchine davanti, dietro gli orti abusivi col cesso
  put('panchina', 28, 157.2, S);
  tyres(24.4, 157.2, 2);
  tyres(30.4, 157.2, 2);
  put('orto', 24, 113);
  put('orto', 34, 120.5);
  pave(28.2, 29.8, 108.6, 124, GRAVEL, { step: 1.6 });
  put('latrina', 40.6, 120.5, W);
  put('bidone-pioggia', 31, 116.8);
  sunflowers(21, 125.4, 37, 125.4, 9);

  // --- la scuola: le biciclette al cancello, la tribunetta sul campo, gli attrezzi fra il sentiero e la porta
  put('biciclette', 77, 137.2, N);
  put('panchina', 95, 137.8, N);
  put('fioriera-cemento', 90.5, 137.6);
  put('fioriera-cemento', 81.5, 137.6);
  put('tribunetta', 146, 127.4, S);
  put('attrezzi-ginnici', 124.4, 140.5, E);

  // --- dietro al 13: il tiglio con le panchine attorno
  put('albero', 2.4, 57, 1, { variant: 'tiglio' });
  for (const [dx, dz, yaw] of [
    [1.9, 0, E],
    [0, 1.9, S],
    [0, -1.9, N],
  ] as const)
    put('panchina', 2.4 + dx, 57 + dz, yaw);

  // --- il campo di girasoli oltre la via della scuola: nessuno sa chi li semina
  for (let i = 0; i < 5; i++) {
    const z = 92 + i * 3.6;
    pave(127, 145, z - 0.5, z + 0.5, SOIL, { step: 2 });
    sunflowers(127.6, z, 144.4, z, 8);
  }
}
