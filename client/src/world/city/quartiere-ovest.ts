import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { lot } from '../spiazzo';
import type { Spot } from './places';

// L'arredo del quartiere, metà ovest (x < 0): cortili, davanti ai portoni, prati fra i palazzi (Phil, 22 dicembre).
// Ogni posto ha un'idea sua: il ping-pong e la griglia nel cortile della banda, la voliera nel cortile lungo, l'orso
// davanti al 4, il razzo e la barca davanti al 10, la cucina all'aperto su via dei frutteti, i fili dei panni dietro
// al 3, il cinema davanti all'1, la palestra davanti al 2, i cigni davanti al 14, le macchine sotto i teli. I modelli
// nuovi sono in assets/catalog/citta/quartiereOvest.ts. Niente si muove.

const E = 0,
  N = Math.PI / 2,
  W = Math.PI,
  S = -Math.PI / 2;

/** rettangoli occupati, [x0, x1, z0, z1]: lì non crescono alberi, cespugli ed erbacce a caso (courtyards.ts, suolo.ts) */
export const KEPT_OVEST: [number, number, number, number][] = [
  // davanti ai portoni: tettoie, aiuole, bacheche, biciclette
  [-57.2, -52.8, 31, 33.6],
  [-71.8, -68.2, 31.1, 32.9],
  [-101.6, -99, 50.4, 58.7],
  [-101.8, -100, 88.8, 92.4],
  [-120.2, -115.8, -39.8, -37.2],
  [-136.4, -132, -39.7, -37.7],
  [-103.2, -99.6, -39.7, -37.9],
  [-89.5, -86.5, -39.4, -38.4],
  [-10.2, 0, -41.8, -39.1],
  [-27.2, -23.8, -41.6, -39.6],
  [-93.6, -89.2, -85.8, -83.7],
  [-106.5, -103.1, -85.7, -83.7],
  [-126, -121.2, -85.6, -83.2],
  [-131.2, -126.8, -133.7, -131],
  [-148.3, -144.7, -133.8, -132],
  [-78.2, -73.8, -133, -130.3],
  [-93.4, -89, -132.9, -130.7],
  [-61.4, -59.6, -132.7, -130.9],
  [-49.2, -44.8, 122.2, 124.8],
  [-33.2, -24.6, 121.8, 123.7],
  [-63.7, -60.3, 121.4, 123.4],
  // la legna dietro al 4
  [-113.2, -110.8, -54, -52.5],
  // 11 e cortile della banda: le macchine coi teli, il ping-pong, la griglia
  [-94, -88, 49, 58],
  [-60, -39, 48, 51],
  [-89, -83, 76, 83],
  [-37, -31, 74, 78],
  // 12: davanti, e il parcheggio dietro
  [-117, -114, 51, 69],
  // cortile lungo
  [-142, -135, -73, -66],
  [-87, -84, -71, -66],
  // 4: l'orso sul prato verso il viale, le macchine coi teli
  [-124, -112, -30, -23],
  [-113, -95, -32, -29],
  // 10: i giochi
  [-30, -2, -31.3, -17],
  // via dei frutteti: la cucina all'aperto, la macchina dimenticata, i fili dei panni
  [-19, -8, -79, -65],
  [-45, -40, -74, -68],
  [-73, -56, -110, -103],
  // 1: il cinema; 2: la palestra
  [-143, -134, -120, -110],
  [-82, -74, -130, -127],
  // 14: i teli sul retro
  [-49, -36, 104, 108],
  // dietro ai box, gli orti
  [-149, -143, 26, 66],
  [-160, -155, 163, 172],
  [-84, -77, 164, 175],
  [-103, -99, 158, 161],
];

/** i teli: militare, azzurro sbiadito, marrone, grigio */
const TARPS: Record<string, RGB> = {
  army: [0.38, 0.42, 0.3],
  blue: [0.36, 0.48, 0.58],
  brown: [0.48, 0.38, 0.28],
  grey: [0.52, 0.52, 0.5],
};
const EARTH: RGB = [0.42, 0.34, 0.24];

/** le tettoie davanti ai portoni: di giorno ci si siedono le nonne (npc/life.ts) */
export const SHELTERS: Spot[] = [
  [-55, 32.3, S],
  [-100.3, 52.6, E],
  [-118, -38.5, S],
  [-8, -40.4, S],
  [-129, -132.3, S],
  [-76, -131.6, S],
  [-47, 123.5, S],
];

export function buildOvest(ctx: BuildContext, rnd: () => number) {
  /** le cose piccole e ripetute: da lontano non si disegnano (come le cornici delle finestre) */
  const near: BuildContext = ctx.detail ? { ...ctx, clay: ctx.detail } : ctx;
  const place =
    (to: BuildContext) =>
    (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
      stampAsset(to, id, x, ctx.heightAt(x, z), z, yaw, { rnd, ...o });
  const put = place(ctx);
  const small = place(near);
  const bench = (x: number, z: number, yaw: number, variant = 'sana') =>
    small('panchina', x, z, yaw, { variant });
  const tarp = (x: number, z: number, yaw: number, color: keyof typeof TARPS) =>
    put('auto-telo', x, z, yaw + (rnd() - 0.5) * 0.1, { colors: { telo: TARPS[color]! } });
  /** una chiazza piatta per terra: solo dove il prato è in piano */
  const patch = (x: number, z: number, w: number, d: number, c: RGB) =>
    lot(ctx.decal, [x - w / 2, x + w / 2, z - d / 2, z + d / 2], 0.025, c, 'terra');

  for (const [x, z, yaw] of SHELTERS) put('tettoia-nonne', x, z, yaw);

  // --- 11, il palazzo della banda: davanti alla porta del garage non c'è niente
  small('aiuola-copertoni', -70, 32, N);
  // nel cortile: tre macchine che non partono più, a sud della manovra
  tarp(-91.4, 50.4, E, 'army');
  tarp(-91.2, 53.4, W, 'blue');
  tarp(-91.5, 56.4, E, 'grey');
  // il torneo di ping-pong accanto al campetto, col divano per gli spettatori che c'era già
  patch(-86, 79.5, 5, 6, EARTH);
  put('tavolo-pingpong', -86, 79.5, 0.08);
  // la griglia sotto la piccionaia: i piccioni fanno finta di niente
  small('griglia-bidone', -35, 76, W);
  bench(-32.4, 76, W, 'cemento');
  // i due cigni in capo alla fila di copertoni
  small('cigno-copertone', -58.8, 49.6, W);
  small('cigno-copertone', -40.2, 48.9, E);

  // --- 12: davanti la tettoia e le notizie, dietro il parcheggio di chi è emigrato
  small('bacheca-manifesti', -100.9, 57.2, E);
  small('aiuola-copertoni', -100.9, 90.6, E);
  tarp(-115.5, 54, N, 'brown');
  tarp(-115.5, 59.4, S, 'army');
  tarp(-115.5, 64.8, N, 'blue');
  small('gomme', -115.6, 68);

  // --- cortile lungo: la voliera di qualcuno che non ama i gatti, e le galline libere
  put('voliera', -140.1, -69, E);
  bench(-136.2, -69, W);
  for (const [x, z, yaw, v] of [
    [-138, -67.2, 1, 'rossa'],
    [-137.6, -70.6, 2.6, 'bianca'],
    [-139.2, -71.8, 4.4, 'nera'],
  ] as const)
    small('gallina', x, z, yaw, { variant: v });
  small('aiuola-copertoni', -85.6, -68.5, E);
  small('catasta-legna', -112, -52.95, N);

  // --- 4: l'orso guarda passare il filobus
  small('aiuola-rose', -134.2, -38.7, N);
  small('aiuola-copertoni', -101.4, -38.8, N);
  small('bacheca-manifesti', -88, -38.9, S);
  put('orso-cemento', -118, -26.5, S);
  bench(-121.9, -26.5, E);
  bench(-114.1, -26.5, W, 'asse-mancante');
  for (const x of [-120.4, -115.6]) small('fioriera-cemento', x, -24.2);
  tarp(-110, -30.6, E, 'grey');
  tarp(-98.1, -30.7, W, 'brown');

  // --- 10: il cortile dei cosmonauti, e una barca lontana dal lago
  small('aiuola-copertoni', -1.8, -40.9, N);
  small('biciclette', -25.5, -40.6, N);
  put('razzo-giochi', -11, -29.6, E);
  put('giostra-girevole', -5.6, -29.6);
  // arenata in cima alla gobba del prato
  put('barca-remi', -26, -22, 0.5);
  bench(-8.4, -26.4, N);
  bench(-16, -29.6, E, 'asse-mancante');
  small('cestino', -10.4, -26.2, N, { variant: 'traboccante' });
  small('cigno-copertone', -27, -30, N);
  small('cigno-copertone', -20.5, -30, N);

  // --- via dei frutteti: la cucina all'aperto della domenica
  put('forno-cortile', -10.5, -76.5, W);
  small('griglia-bidone', -14.5, -72.6, E);
  put('tavolo-domino', -13.5, -68, 0.2);
  bench(-17.6, -72.6, E, 'cemento');
  small('bidone-pioggia', -13, -77.4);
  tarp(-42.3, -71.2, 1.2, 'army');
  // dietro al 3 i fili dei panni di tutto il palazzo
  for (const z of [-108.3, -106.4, -104.5]) put('stendipanni', -68, z, N);
  put('battitappeti', -60, -106.2, 0.1);
  small('divano-sfondato', -57.4, -106.2, W, { colors: { stoffa: [0.42, 0.24, 0.3] } });

  // --- 3: poco posto fra il muro e la stradina
  small('aiuola-rose', -91.4, -84.75, N);
  small('biciclette', -104.8, -84.7, N);
  tarp(-123.6, -84.4, E, 'blue');

  // --- 1: il cinema all'aperto, col film che è finito nel 1991
  small('aiuola-copertoni', -146.5, -132.9, N);
  small('tv-rotta', -138, -112.6, N);
  small('divano-sfondato', -139.2, -117.2, S + 0.15, { colors: { stoffa: [0.3, 0.38, 0.45] } });
  bench(-136.4, -117.2, S - 0.2, 'asse-mancante');
  small('gomme', -141.6, -115.6);

  // --- 2: la palestra dei militari in congedo
  small('aiuola-rose', -91.2, -131.8, N);
  small('fioriera-cemento', -60.5, -131.8);
  put('sbarre-ginnastica', -78, -128.6, N);

  // --- 14: il lago dei cigni, sotto al ballatoio
  small('aiuola-copertoni', -29, 122.7, N);
  small('cigno-copertone', -32.2, 122.7, S);
  small('cigno-copertone', -25.6, 122.7, S);
  small('biciclette', -62, 122.4, N);
  tarp(-45.4, 106.2, E, 'grey');
  tarp(-39.2, 106.3, W, 'army');

  // --- dietro ai box: l'officina senza licenza, e la pausa
  tarp(-146, 30, N, 'brown');
  tarp(-146.2, 36, S, 'blue');
  small('griglia-bidone', -145.4, 48, E);
  small('divano-sfondato', -148.2, 48, E, { colors: { stoffa: [0.34, 0.3, 0.22] } });
  small('mucchio-rottami', -147.6, 55, 1);
  small('gomme', -146.6, 57.4);
  small('gomme', -147.4, 58.2, 1);
  small('tanica', -146.4, 58.6);

  // --- gli orti: il capanno, la latrina, la panchina sul fosso
  put('capanno', -80.5, 170, W);
  small('catasta-legna', -80.5, 166.6, N);
  put('latrina', -157.5, 165.5, E);
  small('bidone-pioggia', -157.5, 169.5);
  bench(-101, 159.4, N, 'cemento');
}
