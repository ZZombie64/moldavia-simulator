import type { Decor, Face, Plan } from './apartmentPlans';

// Dieci piante nuove (lista di fred, ramo `piante-nuove`), con le stesse regole di apartmentPlans.ts: u dal muro
// della scala (0.25..6.75), v verso il cortile (-5.75..5.75), porta d'ingresso a u=0, v 4.55..5.45. Arredate anche
// coi mobili nuovi (blender/casa/mobili2.py). Dopo ogni modifica: `npm run piante`.

const OUTER = 6.75;
const FRONT = 5.75;
const BACK = -5.75;

/** cucina in fila lungo un muro: fornello, lavello col pensile sopra */
const cucina = (d: Decor, u: number, fornello: number, lavello: number, face: Face) => {
  d.put('fornello', u, fornello, face);
  d.put('lavello', u, lavello, face);
  d.put('pensile', face === 'u-' ? u + 0.13 : u - 0.13, lavello, face);
};

/** famiglia numerosa: soggiorno con l'angolo cucina davanti, dietro la cameretta col letto a castello e la camera */
export const castello: Plan = {
  name: 'castello',
  walls: [
    { axis: 'u', at: 1.2, a: 0.25, b: OUTER, gaps: [1.5, 5.2] },
    { axis: 'v', at: 3.5, a: BACK, b: 1.2 },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 4.9, v0: 1.26, v1: FRONT },
    { kind: 'cucina', u0: 4.9, u1: OUTER, v0: 1.26, v1: FRONT },
    { kind: 'cameretta', u0: 0.25, u1: 3.44, v0: BACK, v1: 1.14 },
    { kind: 'camera', u0: 3.56, u1: OUTER, v0: BACK, v1: 1.14 },
  ],
  windows: { front: [1.9, 5.6], back: [1.8, 5.4] },
  route: [
    [1.4, 3.6],
    [1.5, 2.2],
    [1.5, 0.3],
    [2.0, -0.6],
    [2.0, -3.0],
    [2.0, -0.6],
    [1.5, 0.3],
    [1.5, 2.2],
    [4.0, 2.6],
    [5.2, 2.4],
    [5.2, 0.3],
    [5.0, -2.6],
  ],
  loop: false,
  bed: { at: [5.6, -4.75], face: 'v+' },
  sofa: { at: [3.6, 5.35], face: 'v-' },
  dog: [3.0, 2.9],
  // il comodino fra l'armadio e il letto: niente in mezzo
  keep: [
    [4.0, -3.4],
    [4.15, -4.6],
  ],
  mine: [2.4, -4.2],
  snare: [4.2, 3.3],
  secrets: {
    cassaforte: { at: [6.52, -0.4], face: 'u-' },
    baule: { at: [0.49, 0.6], face: 'u+' },
    vetrina: { at: [3.9, 1.46], face: 'v+' },
    tubi: { at: [6.7, 5.2], face: 'u-' },
  },
  hide: { at: [3.89, -1.6], face: 'u+' },
  phone: { at: [3.565, 0.6], face: 'u+' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    // soggiorno
    d.put('tappeto', 3.6, 3.9, 'v-', d.tappeto());
    d.put('divano', 3.6, 5.35, 'v-', d.stoffa());
    d.spot(4.1, 0.53, 5.3, 'surface');
    d.put('tavolino', 3.6, 4.3, 'v-', d.legno);
    d.spot(3.6, 0.47, 4.3, 'surface');
    d.put('mobile-tv', 2.7, 1.54, 'v+', d.legno);
    d.spot(2.7, 0.6, 1.54, 'tv');
    d.spot(2.7, 1.6, 1.28, 'carpet');
    d.put('mobile-bar', 0.47, 2.6, 'u+', d.legno);
    d.spot(0.47, 1.28, 2.75, 'surface', 'u+');
    d.put('lampadario', 3.0, 3.4, 'v+', undefined, 2.55);
    // cucina
    d.put('frigo', 6.42, 1.7, 'u-');
    d.spot(6.42, 1.72, 1.7, 'surface', 'u-');
    cucina(d, 6.43, 2.5, 3.4, 'u-');
    d.put('base-cucina', 6.47, 4.3, 'u-');
    d.lampada(5.6, 3.6, 0.35);
    // cameretta
    d.put('letto-castello', 0.7, -4.6, 'u+', d.legno);
    d.put('box-bambino', 0.78, -2.3, 'u+', d.legno);
    d.put('scrivania-bambino', 3.14, -2.0, 'u-', d.legno);
    d.spot(3.0, 0.67, -2.0, 'surface', 'u-');
    d.spot(2.6, 0.02, -3.6, 'floor');
    d.lampada(2.0, -2.0, 0.25);
    // camera
    d.put('letto', 5.6, -4.75, 'v+', d.letto());
    d.put('comodino', 4.15, -5.49, 'v+', d.legno);
    d.spot(4.15, 0.55, -5.49, 'surface');
    d.put('armadio', 3.89, -1.6, 'u+', d.legno);
    d.spot(5.9, 0.02, -2.6, 'floor');
    d.lampada(5.2, -2.4, 0.2);
  },
};

/** lo smanettone: dietro l'ingresso c'è lo sgabuzzino col banco e lo scaffale degli attrezzi */
export const ripostiglio: Plan = {
  name: 'ripostiglio',
  walls: [
    { axis: 'u', at: -0.4, a: 0.25, b: OUTER, gaps: [1.4, 5.6] },
    { axis: 'v', at: 4.4, a: -0.4, b: FRONT, gaps: [0.6] },
    { axis: 'v', at: 2.6, a: BACK, b: -0.4 },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 4.34, v0: -0.34, v1: FRONT },
    { kind: 'cucina', u0: 4.46, u1: OUTER, v0: -0.34, v1: FRONT },
    { kind: 'officina', u0: 0.25, u1: 2.54, v0: BACK, v1: -0.46 },
    { kind: 'camera', u0: 2.66, u1: OUTER, v0: BACK, v1: -0.46 },
  ],
  windows: { front: [2.0, 5.5], back: [4.6] },
  route: [
    [1.5, 3.6],
    [1.4, 0.6],
    [1.4, -0.4],
    [1.5, -2.0],
    [1.6, -4.4],
    [1.5, -2.0],
    [1.4, -0.4],
    [1.4, 0.6],
    [4.4, 0.6],
    [5.4, 0.6],
    [5.6, -0.4],
    [4.4, -1.8],
    [4.2, -4.6],
  ],
  loop: false,
  bed: { at: [5.75, -3.2], face: 'u-' },
  sofa: { at: [3.94, 3.6], face: 'u-' },
  dog: [2.2, 2.0],
  mine: [1.3, -4.6],
  snare: [5.4, 1.8],
  secrets: {
    cassaforte: { at: [6.2, -5.52], face: 'v+' },
    baule: { at: [3.0, -0.1], face: 'v+' },
    vetrina: { at: [4.14, 1.6], face: 'u-' },
    tubi: { at: [6.7, 5.2], face: 'u-' },
  },
  hide: { at: [2.99, -2.0], face: 'u+' },
  phone: { at: [2.665, -4.2], face: 'u+' },
  // fra il tavolo della cucina e il muro si passa, per arrivare ai tubi e al termosifone sotto la finestra
  keep: [[5.9, 4.3]],
  furnish(d) {
    d.put('specchiera-ingresso', 0.44, 3.6, 'u+', d.legno);
    // soggiorno: il divano, e quello letto per chi resta a dormire
    d.put('tappeto', 2.9, 3.6, 'u-', d.tappeto());
    d.put('divano', 3.94, 3.6, 'u-', d.stoffa());
    d.spot(3.89, 0.53, 2.75, 'surface', 'u-');
    d.put('tavolino', 2.9, 3.6, 'u-', d.legno);
    d.spot(2.9, 0.47, 3.6, 'surface', 'u-');
    d.put('mobile-tv', 0.53, 2.0, 'u+', d.legno);
    d.spot(0.53, 0.6, 2.0, 'tv', 'u+');
    d.spot(0.29, 1.6, 2.0, 'carpet', 'u+');
    d.put('divano-letto', 3.35, 5.29, 'v-', d.stoffa());
    d.put('lampadario', 2.6, 2.6, 'v+', undefined, 2.55);
    // cucina
    d.put('frigo', 6.42, 0.75, 'u-');
    d.spot(6.42, 1.72, 0.75, 'surface', 'u-');
    cucina(d, 6.43, 1.45, 2.3, 'u-');
    d.put('base-cucina', 6.47, 3.35, 'u-');
    d.put('tavolo-cucina', 5.0, 4.5, 'u-');
    d.spot(5.0, 0.77, 4.5, 'surface');
    d.put('sgabello', 5.0, 3.75, 'v+');
    d.lampada(5.4, 2.6, 0.35);
    // lo sgabuzzino
    d.put('banco-sgabuzzino', 0.55, -3.0, 'u+');
    d.put('scaffale-attrezzi', 1.6, -5.53, 'v+');
    d.spot(1.72, 0.75, -5.53, 'surface');
    d.put('congelatore', 2.22, -1.6, 'u-');
    d.spot(2.0, 0.02, -4.0, 'floor');
    d.lampada(1.5, -2.6, 0.3);
    // camera
    d.put('letto', 5.75, -3.2, 'u-', d.letto());
    d.put('comodino', 6.49, -1.7, 'u-', d.legno);
    d.spot(6.49, 0.55, -1.7, 'surface', 'u-');
    d.put('armadio', 2.99, -2.0, 'u+', d.legno);
    d.spot(3.6, 0.02, -4.8, 'floor');
    d.lampada(4.4, -3.0, 0.2);
  },
};

/** l'ingresso lungo con la specchiera: di lì si va in tutte le stanze, e cucina e soggiorno si toccano */
export const ingresso: Plan = {
  name: 'ingresso',
  walls: [
    { axis: 'v', at: 2.1, a: -1.4, b: FRONT, gaps: [3.6, 0.0] },
    { axis: 'u', at: 1.6, a: 2.1, b: OUTER, gaps: [5.4] },
    { axis: 'u', at: -1.4, a: 0.25, b: OUTER, gaps: [1.2, 4.8] },
    { axis: 'v', at: 3.4, a: BACK, b: -1.4 },
  ],
  rooms: [
    { kind: 'corridoio', u0: 0.25, u1: 2.04, v0: -1.34, v1: FRONT },
    { kind: 'soggiorno', u0: 2.16, u1: OUTER, v0: 1.66, v1: FRONT },
    { kind: 'cucina', u0: 2.16, u1: OUTER, v0: -1.34, v1: 1.54 },
    { kind: 'studio', u0: 0.25, u1: 3.34, v0: BACK, v1: -1.46 },
    { kind: 'camera', u0: 3.46, u1: OUTER, v0: BACK, v1: -1.46 },
  ],
  windows: { front: [3.0, 6.0], back: [2.6, 5.2] },
  route: [
    [1.2, 3.6],
    [2.6, 3.6],
    [4.2, 3.0],
    [5.4, 2.6],
    [5.4, 1.0],
    [4.8, -0.4],
    [4.8, -2.4],
    [4.8, -0.4],
    [3.4, 0.0],
    [1.4, 0.0],
    [1.2, -1.4],
    [1.9, -2.4],
    [1.9, -4.4],
  ],
  loop: false,
  bed: { at: [5.4, -4.75], face: 'v+' },
  sofa: { at: [4.3, 5.35], face: 'v-' },
  dog: [3.0, 4.4],
  mine: [1.6, -4.0],
  snare: [5.4, 2.3],
  secrets: {
    cassaforte: { at: [6.52, -2.2], face: 'u-' },
    baule: { at: [2.6, -5.51], face: 'v+' },
    vetrina: { at: [2.65, 1.86], face: 'v+' },
    tubi: { at: [0.32, 0.9], face: 'u+' },
  },
  hide: { at: [3.79, -3.0], face: 'u+' },
  phone: { at: [0.275, -0.9], face: 'u+' },
  furnish(d) {
    // l'ingresso
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    d.put('specchiera-ingresso', 0.44, 2.2, 'u+', d.legno);
    d.put('scarpiera', 1.88, 4.9, 'u-', d.legno);
    d.spot(1.88, 0.5, 4.9, 'surface', 'u-');
    d.lampada(1.2, 1.8, 0.4);
    // soggiorno
    d.put('tappeto', 4.3, 3.9, 'v-', d.tappeto());
    d.put('divano', 4.3, 5.35, 'v-', d.stoffa());
    d.spot(4.8, 0.53, 5.3, 'surface');
    d.put('tavolino', 4.3, 4.3, 'v-', d.legno);
    d.spot(4.3, 0.47, 4.3, 'surface');
    d.put('mobile-tv', 4.0, 1.94, 'v+', d.legno);
    d.spot(4.0, 0.6, 1.94, 'tv');
    d.spot(4.0, 1.6, 1.68, 'carpet');
    d.put('credenza', 6.48, 3.2, 'u-', d.legno);
    d.spot(6.4, 0.94, 3.4, 'surface', 'u-');
    d.put('lampadario', 4.4, 3.6, 'v+', undefined, 2.55);
    // cucina
    d.put('frigo', 6.42, 1.1, 'u-');
    d.spot(6.42, 1.72, 1.1, 'surface', 'u-');
    cucina(d, 6.43, 0.3, -0.6, 'u-');
    d.put('congelatore', 3.0, -1.02, 'v+');
    d.put('tavolo-cucina', 3.4, 0.9, 'v-');
    d.spot(3.4, 0.77, 0.9, 'surface');
    d.lampada(4.4, 0.0, 0.35);
    // studio, col divano letto degli ospiti
    d.put('scrivania', 0.57, -3.0, 'u+', d.legno);
    d.spot(0.57, 0.82, -2.75, 'surface', 'u+');
    d.put('sedia', 1.1, -3.0, 'u-', d.legno);
    d.put('libreria', 1.6, -5.6, 'v+', { ...d.legno, rnd: d.rnd });
    d.spot(1.6, 1.9, -5.6, 'surface');
    d.put('divano-letto', 2.88, -3.6, 'u-', d.stoffa());
    // camera
    d.put('letto', 5.4, -4.75, 'v+', d.letto());
    d.put('comodino', 6.49, -3.3, 'u-', d.legno);
    d.spot(6.49, 0.55, -3.3, 'surface', 'u-');
    d.put('armadio', 3.79, -3.0, 'u+', d.legno);
    d.spot(4.6, 0.02, -2.0, 'floor');
    d.lampada(4.8, -3.0, 0.2);
  },
};

/** si entra nel cucinone col tavolo grande; dietro, soggiorno e camera, e il telefono è in cucina */
export const cucinone: Plan = {
  name: 'cucinone',
  walls: [
    { axis: 'u', at: 0.6, a: 0.25, b: OUTER, gaps: [1.4] },
    { axis: 'v', at: 3.6, a: BACK, b: 0.6, gaps: [-0.4] },
  ],
  rooms: [
    { kind: 'cucina', u0: 0.25, u1: OUTER, v0: 0.66, v1: FRONT },
    { kind: 'soggiorno', u0: 0.25, u1: 3.54, v0: BACK, v1: 0.54 },
    { kind: 'camera', u0: 3.66, u1: OUTER, v0: BACK, v1: 0.54 },
  ],
  windows: { front: [1.8, 5.2], back: [1.4, 5.2] },
  route: [
    [1.6, 3.8],
    [1.4, 1.6],
    [1.4, -0.6],
    [2.6, -0.4],
    [4.4, -0.4],
    [5.0, -0.6],
    [5.2, -2.6],
  ],
  loop: false,
  bed: { at: [5.2, -4.75], face: 'v+' },
  sofa: { at: [1.6, -5.35], face: 'v+' },
  dog: [5.4, 2.0],
  mine: [2.2, -2.4],
  snare: [5.1, -1.6],
  secrets: {
    cassaforte: { at: [6.52, -1.6], face: 'u-' },
    baule: { at: [0.49, -2.4], face: 'u+' },
    vetrina: { at: [3.2, 0.86], face: 'v+' },
    tubi: { at: [0.32, -1.0], face: 'u+' },
  },
  hide: { at: [3.99, -2.2], face: 'u+' },
  phone: { at: [3.4, 5.725], face: 'v-' },
  furnish(d) {
    // il cucinone: si mangia tutti insieme
    d.put('frigo', 6.42, 2.2, 'u-');
    d.spot(6.42, 1.72, 2.2, 'surface', 'u-');
    cucina(d, 6.43, 3.0, 3.9, 'u-');
    d.put('base-cucina', 6.47, 4.95, 'u-');
    d.put('tavolo-pranzo', 3.6, 3.4, 'v+', d.legno);
    d.spot(3.35, 0.77, 3.4, 'surface');
    d.spot(3.95, 0.77, 3.4, 'surface');
    for (const u of [3.2, 4.0]) {
      d.put('sedia', u, 4.3, 'v-', d.legno);
      d.put('sedia', u, 2.5, 'v+', d.legno);
    }
    d.put('congelatore', 5.2, 0.98, 'v+');
    d.put('mobile-bar', 0.47, 2.6, 'u+', d.legno);
    d.spot(0.47, 1.28, 2.75, 'surface', 'u+');
    d.put('lampadario', 3.6, 3.4, 'v+', undefined, 2.55);
    // soggiorno
    d.put('tappeto', 1.6, -4.3, 'v+', d.tappeto());
    d.put('divano', 1.6, -5.35, 'v+', d.stoffa());
    d.spot(2.1, 0.53, -5.15, 'surface');
    d.put('tavolino', 1.4, -4.0, 'v+', d.legno);
    d.spot(1.4, 0.47, -4.0, 'surface');
    d.put('mobile-tv', 3.26, -4.3, 'u-', d.legno);
    d.spot(3.26, 0.6, -4.3, 'tv', 'u-');
    d.spot(3.52, 1.6, -3.4, 'carpet', 'u-');
    d.lampada(2.0, -1.4, 0.35);
    // camera
    d.put('letto', 5.2, -4.75, 'v+', d.letto());
    d.put('comodino', 6.49, -3.4, 'u-', d.legno);
    d.spot(6.49, 0.55, -3.4, 'surface', 'u-');
    d.put('armadio', 3.99, -2.2, 'u+', d.legno);
    d.spot(5.6, 0.02, -2.4, 'floor');
    d.lampada(5.2, -1.6, 0.2);
  },
};

/** la casa della nonna: si entra in cucina con la stufa a legna, il soggiorno ha la stufa di maiolica */
export const nonna: Plan = {
  name: 'nonna',
  walls: [
    { axis: 'v', at: 3.0, a: -1.0, b: FRONT, gaps: [1.4] },
    { axis: 'u', at: -1.0, a: 0.25, b: OUTER, gaps: [2.2, 4.8] },
    { axis: 'v', at: 4.0, a: BACK, b: -1.0 },
  ],
  rooms: [
    { kind: 'cucina', u0: 0.25, u1: 2.94, v0: -0.94, v1: FRONT },
    { kind: 'soggiorno', u0: 3.06, u1: OUTER, v0: -0.94, v1: FRONT },
    { kind: 'camera', u0: 0.25, u1: 3.94, v0: BACK, v1: -1.06 },
    { kind: 'bagno', u0: 4.06, u1: OUTER, v0: BACK, v1: -1.06 },
  ],
  windows: { front: [1.4, 5.0], back: [0.8, 5.8] },
  route: [
    [1.8, 4.0],
    [2.4, 1.4],
    [3.8, 1.4],
    [4.8, 1.6],
    [4.8, -0.4],
    [5.2, -2.4],
    [4.8, -0.4],
    [3.8, 1.4],
    [2.4, 1.4],
    [2.2, -0.2],
    [2.2, -1.4],
    [2.8, -1.8],
    [2.8, -4.0],
  ],
  loop: false,
  bed: { at: [1.25, -3.1], face: 'u+' },
  sofa: { at: [6.33, 3.4], face: 'u-' },
  dog: [5.4, 1.9],
  mine: [1.5, 2.9],
  // il passaggio dietro il letto, verso la cassaforte
  keep: [[1.6, -4.85]],
  snare: [2.7, -3.4],
  secrets: {
    cassaforte: { at: [1.6, -5.46], face: 'v+' },
    baule: { at: [3.7, -0.7], face: 'v+' },
    vetrina: { at: [3.26, 4.35], face: 'u+' },
    tubi: { at: [4.11, -3.2], face: 'u+' },
  },
  hide: { at: [3.61, -4.5], face: 'u-' },
  phone: { at: [6.745, 1.6], face: 'u-' },
  furnish(d) {
    // cucina, che è anche l'ingresso
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    d.put('cucina-economica', 0.55, 2.6, 'u+');
    d.put('dispensa', 0.43, 1.4, 'u+', d.legno);
    d.spot(0.43, 1.79, 1.4, 'surface', 'u+');
    d.put('lavello', 1.1, -0.64, 'v+');
    d.put('pensile', 1.1, -0.77, 'v+');
    d.put('tavolo-cucina', 1.2, 0.5, 'u+');
    d.spot(1.2, 0.77, 0.5, 'surface');
    d.put('sedia', 1.2, 1.25, 'v-', d.legno);
    d.put('frigo', 2.61, 4.4, 'u-');
    d.spot(2.61, 1.72, 4.4, 'surface', 'u-');
    d.lampada(1.6, 2.4, 0.35);
    // soggiorno
    d.put('stufa-ceramica', 3.36, 5.33, 'u+');
    d.put('tappeto', 4.9, 3.0, 'u-', d.tappeto());
    d.put('divano', 6.33, 3.4, 'u-', d.stoffa());
    d.spot(6.28, 0.53, 3.9, 'surface', 'u-');
    d.put('tavolino', 5.0, 3.4, 'u-', d.legno);
    d.spot(5.0, 0.47, 3.4, 'surface', 'u-');
    d.put('mobile-tv', 3.34, 3.0, 'u+', d.legno);
    d.spot(3.34, 0.6, 3.0, 'tv', 'u+');
    d.spot(3.08, 1.6, 3.0, 'carpet', 'u+');
    d.put('radiogrammofono', 3.26, 0.4, 'u+', d.legno);
    d.put('orologio-pendolo', 5.6, -0.79, 'v+', d.legno);
    d.put('dondolo', 6.34, 0.6, 'u-', d.legno);
    d.put('lampadario', 4.8, 2.6, 'v+', undefined, 2.55);
    // camera, con la macchina da cucire
    d.put('letto', 1.25, -3.1, 'u+', d.letto());
    d.put('comodino', 0.51, -1.6, 'u+', d.legno);
    d.spot(0.51, 0.55, -1.6, 'surface', 'u+');
    d.put('armadio', 3.61, -4.5, 'u-', d.legno);
    d.put('macchina-cucire', 3.66, -2.4, 'u-', d.legno);
    d.spot(3.66, 0.75, -2.4, 'surface', 'u-');
    d.lampada(2.0, -1.8, 0.2);
    // bagno
    d.put('vasca', 5.8, -5.29, 'v+');
    d.put('water', 6.48, -3.0, 'u-');
    d.put('lavandino', 6.47, -2.0, 'u-');
    d.put('lavatrice', 4.36, -2.4, 'u+');
    d.put('scaldabagno', 4.28, -4.0, 'u+');
    d.spot(5.2, 0.02, -3.6, 'floor');
  },
};

/** due camere in fondo, una per i genitori e una per i bambini, e un disimpegno di traverso col telefono */
export const doppia: Plan = {
  name: 'doppia',
  walls: [
    { axis: 'u', at: 0.6, a: 0.25, b: OUTER, gaps: [1.6, 5.0] },
    { axis: 'u', at: -0.8, a: 0.25, b: OUTER, gaps: [1.6, 5.0] },
    { axis: 'v', at: 3.6, a: 0.6, b: FRONT },
    { axis: 'v', at: 3.6, a: BACK, b: -0.8 },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 3.54, v0: 0.66, v1: FRONT },
    { kind: 'cucina', u0: 3.66, u1: OUTER, v0: 0.66, v1: FRONT },
    { kind: 'corridoio', u0: 0.25, u1: OUTER, v0: -0.74, v1: 0.54 },
    { kind: 'cameretta', u0: 0.25, u1: 3.54, v0: BACK, v1: -0.86 },
    { kind: 'camera', u0: 3.66, u1: OUTER, v0: BACK, v1: -0.86 },
  ],
  windows: { front: [2.0, 5.2], back: [2.0, 5.6] },
  route: [
    [1.6, 3.6],
    [1.6, -0.1],
    [5.0, -0.1],
    [5.0, 2.4],
    [5.0, -0.1],
    [5.0, -1.4],
    [5.2, -3.2],
    [5.0, -1.4],
    [5.0, -0.1],
    [1.6, -0.1],
    [1.6, -1.4],
    [1.9, -3.0],
  ],
  loop: false,
  bed: { at: [5.6, -4.75], face: 'v+' },
  sofa: { at: [3.14, 1.9], face: 'u-' },
  dog: [2.6, 4.2],
  mine: [4.6, 1.6],
  snare: [3.2, -0.1],
  secrets: {
    cassaforte: { at: [6.52, -1.6], face: 'u-' },
    baule: { at: [2.6, -5.45], face: 'v+' },
    vetrina: { at: [3.86, 2.6], face: 'u+' },
    tubi: { at: [0.32, -0.1], face: 'u+' },
  },
  hide: { at: [3.99, -2.2], face: 'u+' },
  phone: { at: [3.3, 0.535], face: 'v-' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    // soggiorno
    d.put('pianoforte', 0.55, 2.9, 'u+', d.legno);
    d.spot(0.6, 1.25, 2.6, 'surface', 'u+');
    d.put('tappeto', 2.2, 1.9, 'u-', d.tappeto());
    d.put('divano', 3.14, 1.9, 'u-', d.stoffa());
    d.spot(3.09, 0.53, 2.4, 'surface', 'u-');
    d.put('tavolino', 2.3, 1.9, 'u-', d.legno);
    d.spot(2.3, 0.47, 1.9, 'surface', 'u-');
    d.put('lampadario', 2.0, 2.8, 'v+', undefined, 2.55);
    // cucina
    d.put('frigo', 6.42, 1.4, 'u-');
    d.spot(6.42, 1.72, 1.4, 'surface', 'u-');
    cucina(d, 6.43, 2.2, 3.1, 'u-');
    d.put('base-cucina', 6.47, 4.15, 'u-');
    d.put('dispensa', 3.84, 1.6, 'u+', d.legno);
    d.put('panca-cucina', 3.93, 4.4, 'u+', d.legno);
    d.put('tavolo-cucina', 4.7, 4.4, 'u+');
    d.spot(4.7, 0.77, 4.4, 'surface');
    d.lampada(5.0, 3.2, 0.35);
    // cameretta
    d.put('letto-castello', 0.7, -4.6, 'u+', d.legno);
    d.put('box-bambino', 0.78, -2.0, 'u+', d.legno);
    d.put('scrivania-bambino', 3.24, -2.2, 'u-', d.legno);
    d.spot(3.1, 0.67, -2.2, 'surface', 'u-');
    d.spot(2.4, 0.02, -4.2, 'floor');
    // camera
    d.put('letto', 5.6, -4.75, 'v+', d.letto());
    d.put('comodino', 6.49, -3.4, 'u-', d.legno);
    d.spot(6.49, 0.55, -3.4, 'surface', 'u-');
    d.put('armadio', 3.99, -2.2, 'u+', d.legno);
    d.spot(5.9, 0.02, -2.2, 'floor');
    d.lampada(5.0, -2.2, 0.2);
  },
};

/** il corridoio lungo sul muro della scala: tutte le stanze in fila sulla destra, il soggiorno davanti */
export const lungo: Plan = {
  name: 'lungo',
  walls: [
    { axis: 'v', at: 1.6, a: BACK, b: 3.0, gaps: [1.2, -1.2, -3.6] },
    { axis: 'u', at: 3.0, a: 1.6, b: OUTER },
    { axis: 'u', at: 0.0, a: 1.6, b: OUTER, gaps: [5.2] },
    { axis: 'u', at: -2.4, a: 1.6, b: OUTER },
    { axis: 'v', at: 3.9, a: -2.4, b: 0.0 },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: 3.06, v1: FRONT },
    { kind: 'corridoio', u0: 0.25, u1: 1.54, v0: BACK, v1: 2.94 },
    { kind: 'cucina', u0: 1.66, u1: OUTER, v0: 0.06, v1: 2.94 },
    { kind: 'bagno', u0: 1.66, u1: 3.84, v0: -2.34, v1: -0.06 },
    { kind: 'studio', u0: 3.96, u1: OUTER, v0: -2.34, v1: -0.06 },
    { kind: 'camera', u0: 1.66, u1: OUTER, v0: BACK, v1: -2.46 },
  ],
  windows: { front: [2.0, 6.0], back: [1.0, 5.3] },
  route: [
    [1.0, 3.6],
    [1.0, 1.2],
    [2.2, 1.2],
    [2.4, 0.6],
    [5.2, 0.6],
    [5.2, -1.2],
    [5.2, 0.6],
    [2.4, 0.6],
    [2.2, 1.2],
    [1.0, 1.2],
    [1.0, -1.2],
    [2.6, -1.2],
    [1.0, -1.2],
    [1.0, -3.6],
    [3.4, -3.8],
  ],
  loop: false,
  bed: { at: [5.6, -4.75], face: 'v+' },
  sofa: { at: [4.0, 5.35], face: 'v-' },
  dog: [2.2, 4.2],
  // la corsia fra il tavolino e il muro della cucina
  keep: [
    [0.95, -5.05],
    [2.8, 3.7],
    [3.6, 3.7],
    [4.4, 3.7],
    [5.2, 3.7],
  ],
  mine: [3.8, -4.2],
  snare: [1.0, -0.4],
  secrets: {
    cassaforte: { at: [2.4, -2.69], face: 'v-' },
    baule: { at: [5.4, 3.3], face: 'v+' },
    vetrina: { at: [4.6, -2.14], face: 'v+' },
    tubi: { at: [0.32, -2.0], face: 'u+' },
  },
  hide: { at: [2.9, -5.42], face: 'v+' },
  phone: { at: [1.535, 0.0], face: 'u-' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    // soggiorno, largo quanto la casa
    d.put('tappeto', 4.0, 4.3, 'v-', d.tappeto());
    d.put('divano', 4.0, 5.35, 'v-', d.stoffa());
    d.spot(4.5, 0.53, 5.3, 'surface');
    d.put('tavolino', 4.0, 4.45, 'v-', d.legno);
    d.spot(4.0, 0.47, 4.45, 'surface');
    d.put('secretaire', 6.53, 4.4, 'u-', d.legno);
    d.spot(6.4, 0.74, 4.4, 'surface', 'u-');
    d.put('acquario', 6.3, 3.24, 'v+');
    d.put('lampadario', 3.6, 4.4, 'v+', undefined, 2.55);
    // cucina
    d.put('frigo', 6.42, 0.6, 'u-');
    d.spot(6.42, 1.72, 0.6, 'surface', 'u-');
    cucina(d, 6.43, 1.4, 2.3, 'u-');
    d.put('base-cucina', 5.4, 2.66, 'v-');
    d.put('congelatore', 1.98, 2.3, 'u+');
    d.put('tavolo-pranzo', 3.6, 1.5, 'v+', d.legno);
    d.spot(3.35, 0.77, 1.5, 'surface');
    d.spot(3.95, 0.77, 1.5, 'surface');
    for (const u of [3.2, 4.0]) d.put('sedia', u, 2.4, 'v-', d.legno);
    d.lampada(3.6, 0.9, 0.35);
    // studio
    d.put('scrivania', 6.43, -1.6, 'u-', d.legno);
    d.spot(6.43, 0.82, -1.85, 'surface', 'u-');
    d.put('sedia', 5.9, -1.6, 'u+', d.legno);
    d.put('libreria', 4.11, -1.4, 'u+', { ...d.legno, rnd: d.rnd });
    d.spot(4.11, 1.9, -1.4, 'surface', 'u+');
    // bagno
    d.put('vasca', 2.95, -0.46, 'v-');
    d.put('water', 3.58, -1.6, 'u-');
    d.put('lavandino', 2.4, -2.06, 'v+');
    d.spot(2.2, 0.02, -1.6, 'floor');
    // camera
    d.put('letto', 5.6, -4.75, 'v+', d.letto());
    d.put('comodino', 6.49, -3.4, 'u-', d.legno);
    d.spot(6.49, 0.55, -3.4, 'surface', 'u-');
    d.put('armadio', 2.9, -5.42, 'v+', d.legno);
    d.lampada(3.4, -3.2, 0.2);
  },
};

/** la sarta: tre strisce, a sinistra soggiorno e laboratorio, in mezzo cucina e bagno, a destra la camera lunga */
export const sartoria: Plan = {
  name: 'sartoria',
  walls: [
    { axis: 'v', at: 2.4, a: BACK, b: FRONT, gaps: [3.2] },
    { axis: 'u', at: 0.2, a: 0.25, b: 2.4, gaps: [1.3] },
    { axis: 'u', at: -1.6, a: 2.4, b: 4.6, gaps: [3.0] },
    { axis: 'v', at: 4.6, a: BACK, b: FRONT, gaps: [0.4] },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 2.34, v0: 0.26, v1: FRONT },
    { kind: 'studio', u0: 0.25, u1: 2.34, v0: BACK, v1: 0.14 },
    { kind: 'cucina', u0: 2.46, u1: 4.54, v0: -1.54, v1: FRONT },
    { kind: 'bagno', u0: 2.46, u1: 4.54, v0: BACK, v1: -1.66 },
    { kind: 'camera', u0: 4.66, u1: OUTER, v0: BACK, v1: FRONT },
  ],
  windows: { front: [1.3, 5.6], back: [1.3, 3.5] },
  route: [
    [1.4, 4.0],
    [1.4, 3.2],
    [2.4, 3.2],
    [3.2, 2.8],
    [3.4, 0.6],
    [4.6, 0.4],
    [5.6, 0.4],
    [5.4, -1.4],
    [5.6, 0.4],
    [4.6, 0.4],
    [3.4, 0.6],
    [3.0, -1.0],
    [3.0, -2.8],
    [3.0, -1.0],
    [3.4, 0.6],
    [3.2, 2.8],
    [2.4, 3.2],
    [1.4, 3.2],
    [1.3, 0.6],
    [1.5, -0.6],
    [1.5, -3.6],
  ],
  loop: false,
  bed: { at: [5.75, -4.6], face: 'u-' },
  sofa: { at: [0.65, 2.4], face: 'u+' },
  dog: [3.6, 4.2],
  // il passaggio fra il divano e la cucina, verso il laboratorio, e quello lungo la camera
  keep: [
    [6.0, -2.95],
    [1.4, 1.0],
    [1.4, 1.8],
    [5.6, 2.4],
    [5.6, 3.6],
  ],
  mine: [1.0, -4.4],
  snare: [5.6, 0.0],
  secrets: {
    cassaforte: { at: [4.89, -0.8], face: 'u+' },
    baule: { at: [1.3, -5.45], face: 'v+' },
    vetrina: { at: [4.05, -1.34], face: 'v+' },
    tubi: { at: [6.7, 1.6], face: 'u-' },
  },
  hide: { at: [6.42, 3.9], face: 'u-' },
  phone: { at: [2.465, 0.6], face: 'u+' },
  furnish(d) {
    // soggiorno
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    d.put('divano', 0.65, 2.4, 'u+', d.stoffa());
    d.spot(0.7, 0.53, 2.9, 'surface', 'u+');
    d.put('radiogrammofono', 2.14, 4.2, 'u-', d.legno);
    d.lampada(1.4, 2.2, 0.35);
    // il laboratorio della sarta
    d.put('macchina-cucire', 0.53, -1.4, 'u+', d.legno);
    d.spot(0.53, 0.75, -1.4, 'surface', 'u+');
    d.put('sedia', 1.0, -1.2, 'u-', d.legno);
    d.put('cassettiera', 2.07, -2.8, 'u-', d.legno);
    d.spot(2.07, 0.93, -2.5, 'surface', 'u-');
    d.put('stendino', 0.47, -3.4, 'u+');
    d.spot(1.0, 0.02, -2.6, 'floor');
    // cucina
    d.put('cucina-economica', 2.76, 4.6, 'u+');
    cucina(d, 4.24, 1.6, 2.5, 'u-');
    d.put('frigo', 4.21, 3.4, 'u-');
    d.spot(4.21, 1.72, 3.4, 'surface', 'u-');
    d.put('dispensa', 2.64, 2.0, 'u+', d.legno);
    d.spot(2.64, 1.79, 2.0, 'surface', 'u+');
    d.lampada(3.5, 3.6, 0.35);
    // bagno
    d.put('vasca', 2.86, -4.6, 'u+');
    d.put('water', 4.28, -4.8, 'u-');
    d.put('lavandino', 4.26, -3.6, 'u-');
    d.put('lavatrice', 4.23, -2.6, 'u-');
    d.put('scaldabagno', 4.31, -5.4, 'u-');
    d.spot(3.4, 0.02, -3.4, 'floor');
    // camera
    d.put('letto', 5.75, -4.6, 'u-', d.letto());
    d.put('comodino', 6.49, -3.2, 'u-', d.legno);
    d.spot(6.49, 0.55, -3.2, 'surface', 'u-');
    d.put('armadio', 6.42, 3.9, 'u-', d.legno);
    d.put('toeletta', 4.88, 1.4, 'u+', d.legno);
    d.spot(4.95, 0.8, 1.4, 'surface', 'u+');
    d.lampada(5.6, 3.2, 0.2);
  },
};

/** due studenti: davanti il soggiorno e la camera, dietro lo studio col telefono e la cucina in fondo */
export const studenti: Plan = {
  name: 'studenti',
  walls: [
    { axis: 'v', at: 3.2, a: BACK, b: FRONT, gaps: [3.6, -2.6] },
    { axis: 'u', at: 1.0, a: 0.25, b: 3.2, gaps: [1.6] },
    { axis: 'u', at: 0.4, a: 3.2, b: OUTER },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 3.14, v0: 1.06, v1: FRONT },
    { kind: 'studio', u0: 0.25, u1: 3.14, v0: BACK, v1: 0.94 },
    { kind: 'camera', u0: 3.26, u1: OUTER, v0: 0.46, v1: FRONT },
    { kind: 'cucina', u0: 3.26, u1: OUTER, v0: BACK, v1: 0.34 },
  ],
  windows: { front: [1.6, 5.0], back: [1.5, 4.6] },
  route: [
    [1.4, 3.8],
    [2.6, 3.6],
    [3.8, 3.6],
    [4.2, 2.4],
    [3.8, 3.6],
    [2.6, 3.6],
    [1.8, 3.4],
    [1.6, 2.2],
    [1.6, 0.0],
    [2.2, -2.6],
    [4.0, -2.6],
    [4.8, -1.6],
  ],
  loop: false,
  bed: { at: [5.75, 3.6], face: 'u-' },
  sofa: { at: [0.65, 2.3], face: 'u+' },
  dog: [4.4, -1.0],
  mine: [1.6, -3.6],
  snare: [4.0, 3.0],
  secrets: {
    cassaforte: { at: [3.7, 0.69], face: 'v+' },
    baule: { at: [2.9, -4.4], face: 'u-' },
    vetrina: { at: [0.45, 4.0], face: 'u+' },
    tubi: { at: [3.31, -4.0], face: 'u+' },
  },
  hide: { at: [5.4, 0.79], face: 'v+' },
  phone: { at: [3.135, -0.4], face: 'u-' },
  keep: [
    [4.7, 5.3],
    [5.4, 5.35],
  ],
  furnish(d) {
    // soggiorno
    d.put('divano', 0.65, 2.3, 'u+', d.stoffa());
    d.spot(0.7, 0.53, 2.8, 'surface', 'u+');
    d.put('mobile-tv', 2.86, 2.4, 'u-', d.legno);
    d.spot(2.86, 0.6, 2.4, 'tv', 'u-');
    d.lampada(1.6, 3.0, 0.35);
    // lo studio, col divano letto per chi resta
    d.put('scrivania', 0.57, -1.0, 'u+', d.legno);
    d.spot(0.57, 0.82, -0.75, 'surface', 'u+');
    d.put('sedia', 1.1, -1.0, 'u-', d.legno);
    d.put('libreria', 0.4, -3.0, 'u+', { ...d.legno, rnd: d.rnd });
    d.spot(0.4, 1.9, -3.0, 'surface', 'u+');
    d.put('divano-letto', 1.5, -5.29, 'v+', d.stoffa());
    d.lampada(2.0, -1.6, 0.3);
    // camera
    d.put('letto', 5.75, 3.6, 'u-', d.letto());
    d.put('comodino', 6.49, 5.0, 'u-', d.legno);
    d.spot(6.49, 0.55, 5.0, 'surface', 'u-');
    d.put('armadio', 5.4, 0.79, 'v+', d.legno);
    d.spot(4.2, 0.02, 4.6, 'floor');
    d.lampada(4.4, 1.8, 0.2);
    // la cucina in fondo
    d.put('frigo', 6.42, -0.6, 'u-');
    d.spot(6.42, 1.72, -0.6, 'surface', 'u-');
    cucina(d, 6.43, -1.6, -2.5, 'u-');
    d.put('base-cucina', 6.47, -3.55, 'u-');
    d.put('congelatore', 6.0, -5.43, 'v+');
    d.put('dispensa', 3.44, -0.6, 'u+', d.legno);
    d.spot(3.44, 1.79, -0.6, 'surface', 'u+');
    d.put('tavolo-cucina', 4.4, -4.6, 'u+');
    d.spot(4.4, 0.77, -4.6, 'surface');
    d.put('sgabello', 4.4, -3.9, 'v-');
    d.lampada(4.8, -2.6, 0.35);
  },
};

/** il disimpegno davanti porta in cucina e nel soggiorno in mezzo, da cui si va nelle due camere */
export const centrale: Plan = {
  name: 'centrale',
  walls: [
    { axis: 'u', at: 4.3, a: 0.25, b: 4.0, gaps: [2.4] },
    { axis: 'v', at: 4.0, a: BACK, b: FRONT, gaps: [4.9, 0.8] },
    { axis: 'u', at: 1.6, a: 4.0, b: OUTER },
    { axis: 'u', at: 0.0, a: 0.25, b: 4.0, gaps: [1.6] },
  ],
  rooms: [
    { kind: 'corridoio', u0: 0.25, u1: 3.94, v0: 4.36, v1: FRONT },
    { kind: 'cucina', u0: 4.06, u1: OUTER, v0: 1.66, v1: FRONT },
    { kind: 'soggiorno', u0: 0.25, u1: 3.94, v0: 0.06, v1: 4.24 },
    { kind: 'cameretta', u0: 0.25, u1: 3.94, v0: BACK, v1: -0.06 },
    { kind: 'camera', u0: 4.06, u1: OUTER, v0: BACK, v1: 1.54 },
  ],
  windows: { front: [2.6, 5.4], back: [2.6, 5.3] },
  route: [
    [1.6, 4.85],
    [3.6, 4.9],
    [4.6, 4.9],
    [5.6, 4.7],
    [4.6, 4.9],
    [3.6, 4.9],
    [2.4, 4.6],
    [2.4, 2.0],
    [3.2, 0.8],
    [4.6, 0.8],
    [5.2, 0.4],
    [5.2, -2.6],
    [5.2, 0.4],
    [4.6, 0.8],
    [3.2, 0.8],
    [2.2, 0.8],
    [1.6, 0.0],
    [1.8, -2.6],
  ],
  loop: false,
  bed: { at: [5.6, -4.75], face: 'v+' },
  sofa: { at: [0.65, 2.2], face: 'u+' },
  dog: [2.0, 3.0],
  mine: [2.6, -2.0],
  snare: [3.0, 4.85],
  secrets: {
    cassaforte: { at: [6.52, -1.4], face: 'u-' },
    baule: { at: [2.6, -5.45], face: 'v+' },
    vetrina: { at: [3.2, 0.26], face: 'v+' },
    tubi: { at: [4.11, 4.0], face: 'u+' },
  },
  hide: { at: [4.39, -1.6], face: 'u+' },
  phone: { at: [3.4, 4.365], face: 'v+' },
  furnish(d) {
    // il disimpegno
    d.put('scarpiera', 1.8, 5.59, 'v-', d.legno);
    d.spot(1.8, 0.5, 5.59, 'surface');
    d.lampada(3.0, 5.0, 0.4);
    // cucina
    d.put('frigo', 6.42, 2.4, 'u-');
    d.spot(6.42, 1.72, 2.4, 'surface', 'u-');
    cucina(d, 6.43, 3.2, 4.1, 'u-');
    d.put('tavolo-cucina', 5.0, 2.4, 'u+');
    d.spot(5.0, 0.77, 2.4, 'surface');
    d.lampada(5.4, 4.4, 0.35);
    // soggiorno
    d.put('tappeto', 2.0, 2.2, 'u+', d.tappeto());
    d.put('divano', 0.65, 2.2, 'u+', d.stoffa());
    d.spot(0.7, 0.53, 2.7, 'surface', 'u+');
    d.put('mobile-tv', 3.66, 2.6, 'u-', d.legno);
    d.spot(3.66, 0.6, 2.6, 'tv', 'u-');
    d.spot(3.92, 1.6, 2.0, 'carpet', 'u-');
    d.put('lampadario', 2.2, 2.2, 'v+', undefined, 2.55);
    // cameretta col neonato
    d.put('letto-castello', 0.7, -4.6, 'u+', d.legno);
    d.put('culla', 0.55, -1.6, 'u+', d.legno);
    d.put('scrivania-bambino', 3.64, -1.0, 'u-', d.legno);
    d.spot(3.5, 0.67, -1.0, 'surface', 'u-');
    d.spot(2.8, 0.02, -3.6, 'floor');
    // camera
    d.put('letto', 5.6, -4.75, 'v+', d.letto());
    d.put('comodino', 6.49, -3.4, 'u-', d.legno);
    d.spot(6.49, 0.55, -3.4, 'surface', 'u-');
    d.put('armadio', 4.39, -1.6, 'u+', d.legno);
    d.lampada(4.4, -3.4, 0.2);
  },
};

export const PLANS3: Plan[] = [
  castello,
  ripostiglio,
  ingresso,
  cucinone,
  nonna,
  doppia,
  lungo,
  sartoria,
  studenti,
  centrale,
];
