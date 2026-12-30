import { FIGURES } from '../../npc/acting';
import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import { trail } from '../city/fuori';
import { Line } from '../city/roads';
import type { BuildContext } from '../context';
import { lot } from '../spiazzo';
import { PADS } from './collina';
import { BOATYARD, LAKE_WATER, QUAY, SHORE_E } from './layout';

// I posti di Navi che erano rimasti prato nudo (Phil, 25 dicembre: «guarda se ci sono parti vuote o asset non usati»):
// il dosso della torre dell'acqua, il cortile dietro al 6, l'orto della scuola, l'aiuola dell'ufficio, i pendii della
// collina. E sul molo la roba di bordo di fred che non era mai stata messa: scalette, reti, salvagenti, la merce di
// contrabbando, il capitano e il vecchio marinaio. È arredo: quando si faranno i colpi sulle navi (docs/design.md, «Il
// porto e le navi») si potrà rubare.

type Opts = Parameters<typeof stampAsset>[6];
type Put = (id: string, x: number, z: number, yaw?: number, o?: Opts) => void;

const E = 0,
  N = Math.PI / 2,
  W = Math.PI,
  S = -Math.PI / 2;
const DIRT: RGB = [0.44, 0.38, 0.29];
const SAND: RGB = [0.5, 0.43, 0.3];

/** il sentiero che sale alla torre, dal fondo della strada di mezzo: sulla cartina è tratteggiato */
export const TOWER_PATH = new Line([
  [413, -214],
  [415, -226],
  [407, -238],
  [411, -249],
  [404, -255],
]);
/** il campo di girasoli in cima alla collina e il noceto sulla riva: li disegna anche la cartina */
export const SUNFLOWERS = { x0: 409, x1: 424, z0: 248, z1: 262 };
export const WALNUTS = { x0: 315, x1: 329, z0: 200, z1: 258 };
/** gli orti dei ferrovieri, ai piedi del dosso */
export const ALLOTMENTS = { x0: 338, x1: 374, z0: -232, z1: -224 };
/** i filari sotto la V4 */
export const VINES_V4 = { x0: 439, x1: 465, z0: 221, z1: 227.4 };
/** il cortile dietro al 6 */
export const YARD_6 = { x0: 426, x1: 464, z0: 71, z1: 93 };

export function buildPrati(ctx: BuildContext, rnd: () => number) {
  const h = ctx.heightAt;
  const put: Put = (id, x, z, yaw = 0, o = {}) =>
    stampAsset(ctx, id, x, h(x, z), z, yaw, { rnd, ...o });
  knoll(ctx, put, rnd);
  yard(ctx, put);
  slopes(ctx, put, rnd);
  quay(ctx, put);

  // --- dietro la scuola: l'orto delle classi
  for (const x of [432, 441, 450]) put('orto', x, -185.6);
  put('serra', 458, -185.6, N);
  put('bidone-pioggia', 427, -184.6);
  // --- davanti all'ufficio, verso la strada delle case: l'aiuola dei dirigenti, le bandiere
  put('pennoni', 441, -14.6, S);
  for (const x of [433, 449]) put('aiuola-rose', x, -13, N);
  for (const x of [428, 454]) put('panchina', x, -12.6, S);
  put('biciclette', 459, -13, N);
}

/** il dosso: si sale alla torre a piedi, in cima c'è da sedersi e si vede tutta la città */
function knoll(ctx: BuildContext, put: Put, rnd: () => number) {
  trail(ctx, TOWER_PATH, 2.4, DIRT);
  const t = PADS.torre;
  const [gx, gz] = [t.x - 9.6, t.z + 3.4];
  put('gazebo', gx, gz, 0);
  // la domenica ci suona la banda: gli strumenti restano lì, chi li ruberebbe
  for (const [variant, dx, dz, up] of [
    ['tamburo', -0.5, 0.2, 0.33],
    ['fisarmonica', 0.45, 0.5, 0.22],
    ['tromba', 0.4, -0.4, 0.09],
  ] as const)
    stampAsset(ctx, 'strumenti-banda', gx + dx, ctx.heightAt(gx, gz) + up, gz + dz, dx * 2, {
      variant,
    });
  for (const x of [t.x - 2, t.x + 9]) put('panchina', x, t.z + 7.4, S);
  put('cestino', t.x + 0.2, t.z + 7.5, 0, { variant: 'traboccante' });
  put('lampione-campagna', 417.4, -222, W);
  put('lampione-campagna', 413, -246, W);
  for (const [s, side] of [
    [9, 1],
    [23, -1],
    [35, 1],
  ] as const) {
    const q = TOWER_PATH.at(s, side * 2);
    put('muretto-secco', q.x, q.z, Math.atan2(q.dx, q.dz));
  }
  // gli orti dei ferrovieri
  const { x0, x1, z0, z1 } = ALLOTMENTS;
  for (const x of [343, 351.4, 361]) put('orto', x, (z0 + z1) / 2 - 0.6);
  put('capanno', 370, z0 + 3, S, { variant: 'aperto' });
  put('latrina', x0 - 1.4, z0 + 3, E);
  put('bidone-pioggia', 367, z0 + 2);
  put('panchina', 366.4, z1 - 1.6, N, { variant: 'cemento' });
  for (let x = x0 + 1; x < x1; x += 2)
    if (Math.abs(x - 357) > 1.2)
      put('steccato-villetta', x, z1, N, { variant: rnd() < 0.2 ? 'rotto' : 'dritto' });
  put('cancello', 357, z1, N, { variant: 'pedonale' });
  // betulle a est, noci a ovest: in mezzo no, la torre si deve vedere
  for (let i = 0; i < 90; i++) {
    const east = i % 2;
    const x = east ? 428 + rnd() * 34 : 318 + rnd() * 44,
      z = -290 + rnd() * 54;
    if (z > -236 || Math.min(...grown.map(([a, b]) => Math.hypot(a - x, b - z))) < 5.5) continue;
    grown.push([x, z]);
    if (grown.length > 34) break;
    if (!east) put('noce', x, z, rnd() * 6);
    else put('albero', x, z, rnd() * 6, { variant: rnd() < 0.2 ? 'spoglio' : 'betulla' });
  }
  grown.length = 1;
}
/** gli alberi già messi sul dosso (il primo è solo per avere sempre una distanza) */
const grown: [number, number][] = [[0, 0]];

/** dietro al 6: i box, il ping-pong, la ginnastica */
function yard(ctx: BuildContext, put: Put) {
  lot(ctx.decal, [430, 447, 76, 89], 0.035, SAND, 'terra');
  put('tavolo-pingpong', 435, 80, 0.1);
  put('sbarre-ginnastica', 443, 80.6, E);
  put('sabbiera', 434, 86.4);
  put('altalena', 441.6, 86.6, N);
  put('panchina', 438.4, 90, N);
  put('panchina', 429, 81, E);
  put('cestino', 440.4, 90.2);
  put('lampione-cortile', 448.4, 83, W, { variant: 'palla' });
  put('stendipanni', 452.4, 76.4, E);
  put('battitappeti', 453, 86, 0);
  const TIN: RGB[] = [
    [0.5, 0.3, 0.22],
    [0.34, 0.42, 0.4],
    [0.5, 0.48, 0.4],
    [0.3, 0.38, 0.5],
  ];
  TIN.forEach((lamiera, i) => put('box-lamiera', 463, 73 + i * 3.4, W, { colors: { lamiera } }));
  stampAsset(ctx, 'macchie-olio', 457.4, 0.05, 79, 0.4);
  put('auto-telo', 460, 89.4, N);
}

/** la collina: i girasoli accanto alla chiesa, il noceto verso il lago, altri filari sotto la V4 */
function slopes(ctx: BuildContext, put: Put, rnd: () => number) {
  const h = ctx.heightAt;
  const f = SUNFLOWERS;
  for (let z = f.z0; z <= f.z1; z += 2.8)
    for (let x = f.x0; x <= f.x1; x += 1.9)
      put('girasole', x + rnd() * 0.5, z + rnd() * 0.4, S + rnd() - 0.5, { n: 1.5 + rnd() * 0.8 });
  const w = WALNUTS;
  for (let z = w.z0 + 3; z < w.z1; z += 7.5)
    for (const x of [w.x0 + 3.4, w.x0 + 10.4])
      if (rnd() < 0.85) put('noce', x + rnd(), z + rnd(), rnd() * 6);
  put('carretto-mano', 322, 219.6, 0.6);
  const v = VINES_V4;
  for (let z = v.z0; z <= v.z1; z += 3.2)
    for (let x = v.x0 + 2; x < v.x1; x += 4) {
      const tilt = Math.atan2(h(x + 2, z) - h(x - 2, z), 4);
      put('filare-vite', x, z, N, { stretch: [1, 1, 1 / Math.cos(tilt)] });
    }
}

/** il molo: quello che pende dal muro, quello che si vende sottobanco, chi ci sta tutto il giorno */
function quay(ctx: BuildContext, put: Put) {
  const { x: bx, z: bz } = BOATYARD;
  // fra una nave e l'altra si risale: le scalette e le reti sul muro della banchina
  for (const z of [-107.5, -126.5, -214]) stampAsset(ctx, 'scaletta-bordo', SHORE_E, 0, z, W);
  for (const z of [-104, -159.4]) stampAsset(ctx, 'rete-bordo', SHORE_E, 0.02, z, W);
  // sotto il telone aperto: vodka e sigarette, si contano prima che faccia giorno
  put('cassa-vodka', SHORE_E + 6.4, -169.2, 0.3, { variant: 'aperta' });
  put('cassa-vodka', SHORE_E + 5.6, -170.2, 0.1, { variant: 'chiusa' });
  put('cassa-sigarette', SHORE_E + 6.2, -172.4, 1.2, { variant: 'aperta' });
  put('cassa-sigarette', SHORE_E + 5.2, -172, 0.5, { variant: 'chiusa' });
  // il pesce affumicato appeso alla rastrelliera delle reti
  for (const dz of [-1.2, 0, 1.2]) stampAsset(ctx, 'storione', SHORE_E + 5.36, 1.9, -153.5 + dz, W);
  // al cantiere: il fuoribordo da riparare, la ruota e la bussola di una barca che non c'è più
  put('motore-fuoribordo', bx - 3.4, bz - 9, 0.4);
  put('timone', bx - 2.6, bz - 5.6, W);
  put('bussola', bx + 5.4, bz - 7.4, 2.6);
  // la torre: la campana accanto alla porta, il salvagente sul muro
  const [tx, tz] = [SHORE_E + 9, QUAY.z0 + 6];
  stampAsset(ctx, 'campana-bordo', tx + 2.5, 2, tz + 1.5, E);
  stampAsset(ctx, 'salvagente', tx + 2.5, 1.9, tz - 1.6, E);
  // e un salvagente su un palo ogni due del lungolago (arredo.ts, lakeside)
  for (const z of LAMPS) stampAsset(ctx, 'salvagente', SHORE_E + 12.28, h0(ctx, z) + 1.75, z, W);
  // le figure le fa vivere npc/life.ts; guardano -z
  FIGURES.push(
    // solo di giorno: di notte il capitano è nell'ufficio e il marinaio sulla chiatta (docs/porto.md)
    { id: 'capitano-porto', x: tx + 4.4, y: 0, z: tz, yaw: S, shop: true },
    { id: 'vecchio-marinaio', x: SHORE_E + 3.4, y: 0, z: -127.6, yaw: N, shop: true },
  );
  // un barile e due lenze sul pontile di mezzo: chi pesca torna sempre
  stampAsset(ctx, 'botte', SHORE_E - 4.6, LAKE_WATER + 0.6, 1.4, 0, { variant: 'piccola' });
}
const h0 = (ctx: BuildContext, z: number) => ctx.heightAt(SHORE_E + 12.4, z);
/** i lampioni del lungolago dove sta il salvagente (arredo.ts: uno ogni 15 m da SOUTH_BANK + 14,5) */
const LAMPS = [-31, -1, 29];
