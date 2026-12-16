import type { Decor, Face, Plan } from './apartmentPlans';

// Altre piante, con le stesse regole di apartmentPlans.ts (coordinate, porta, giro degli abitanti).
// Dopo ogni modifica: `npm run piante`, che controlla mobili, passaggi, roba da rubare e telefoni.

const OUTER = 6.75;
const FRONT = 5.75;
const BACK = -5.75;

/** cucina in fila lungo un muro: fornello, lavello col pensile sopra */
const cucina = (d: Decor, u: number, fornello: number, lavello: number, face: Face) => {
  d.put('fornello', u, fornello, face);
  d.put('lavello', u, lavello, face);
  d.put('pensile', face === 'u-' ? u + 0.13 : u - 0.13, lavello, face);
};

/** tante porte: ingresso, disimpegno, e un bagno vero in cui si entra */
export const trilocale: Plan = {
  name: 'trilocale',
  walls: [
    { axis: 'v', at: 2.3, a: 1.5, b: FRONT, gaps: [3.0] },
    { axis: 'u', at: 1.5, a: 0.25, b: OUTER, gaps: [1.2] },
    { axis: 'u', at: 0.1, a: 0.25, b: OUTER, gaps: [1.1, 3.3, 4.6] },
    { axis: 'v', at: 2.1, a: -2.4, b: 0.1 },
    { axis: 'u', at: -2.4, a: 0.25, b: 2.16 },
    { axis: 'v', at: 3.9, a: BACK, b: 0.1 },
  ],
  rooms: [
    { kind: 'corridoio', u0: 0.25, u1: 2.24, v0: 1.56, v1: FRONT },
    { kind: 'soggiorno', u0: 2.36, u1: OUTER, v0: 1.56, v1: FRONT },
    { kind: 'corridoio', u0: 0.25, u1: OUTER, v0: 0.16, v1: 1.44 },
    { kind: 'bagno', u0: 0.25, u1: 2.04, v0: -2.34, v1: 0.04 },
    { kind: 'cucina', u0: 0.25, u1: 3.84, v0: BACK, v1: -2.46 },
    { kind: 'cucina', u0: 2.16, u1: 3.84, v0: -2.46, v1: 0.04 },
    { kind: 'camera', u0: 3.96, u1: OUTER, v0: BACK, v1: 0.04 },
  ],
  windows: { front: [4.6], back: [1.6] },
  route: [
    [1.3, 4.2],
    [1.2, 3.0],
    [3.2, 3.0],
    [1.2, 3.0],
    [1.2, 0.8],
    [3.3, 0.8],
    [3.35, -3.2],
    [2.3, -3.7],
    [3.35, -3.2],
    [3.3, 0.8],
    [4.6, 0.8],
    [4.35, -0.8],
    [4.35, -4.2],
  ],
  loop: false,
  bed: { at: [5.73, -2.6], face: 'u-' },
  sofa: { at: [4.6, 5.32], face: 'v-' },
  dog: [5.6, 2.9],
  mine: [2.9, -3.4],
  snare: [0.75, 2.5],
  secrets: {
    cassaforte: { at: [6.5, -4.35], face: 'u-' },
    baule: { at: [6.49, -0.45], face: 'u-' },
    vetrina: { at: [2.95, 1.79], face: 'v+' },
    tubi: { at: [1.98, -1.26], face: 'u-' },
  },
  hide: { at: [5.48, -5.42], face: 'v+' },
  phone: { at: [5.6, 1.435], face: 'v-' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    d.put('scarpiera', 2.07, 2.0, 'u-', d.legno);
    d.spot(2.07, 0.5, 2.0, 'surface', 'u-');
    d.lampada(1.3, 3.2, 0.4);
    // soggiorno
    d.put('tappeto', 4.6, 3.4, 'v-', d.tappeto());
    d.put('divano', 4.6, 5.32, 'v-', d.stoffa());
    d.spot(5.1, 0.53, 5.27, 'surface');
    d.put('tavolino', 4.6, 4.1, 'v-', d.legno);
    d.spot(4.6, 0.47, 4.1, 'surface');
    d.put('mobile-tv', 4.75, 1.87, 'v+', d.legno);
    d.spot(4.75, 0.6, 1.87, 'tv');
    d.put('parete-attrezzata', 6.48, 3.75, 'u-', d.legno);
    d.spot(6.48, 0.86, 3.75, 'surface', 'u-');
    d.spot(6.48, 1.57, 3.45, 'surface', 'u-');
    d.put('poltrona', 2.82, 4.95, 'u+', d.stoffa());
    d.spot(2.39, 1.6, 4.5, 'carpet', 'u+');
    d.put('lampadario', 4.6, 3.3, 'v+', undefined, 2.55);
    d.lampada(3.3, 0.8, 0.3);
    // bagno
    d.put('vasca', 1.1, -1.93, 'v+');
    d.put('scaldabagno', 0.49, -1.9, 'u+');
    d.put('water', 0.5, -1.05, 'u+');
    d.put('lavandino', 1.74, -0.62, 'u-');
    d.spot(1.2, 0.02, -1.35, 'floor');
    // cucina
    d.put('frigo', 2.51, -1.9, 'u+');
    d.spot(2.51, 1.72, -1.9, 'surface', 'u+');
    cucina(d, 0.57, -2.95, -3.85, 'u+');
    d.put('bombola', 0.45, -4.55, 'u+');
    d.put('tavolo-pranzo', 1.75, -5.12, 'v+', d.legno);
    d.spot(1.5, 0.77, -5.1, 'surface');
    d.spot(2.1, 0.77, -5.1, 'surface');
    for (const u of [1.35, 2.15]) d.put('sedia', u, -4.4, 'v-', d.legno);
    d.put('lavatrice', 3.52, -5.38, 'u-');
    d.lampada(2.2, -3.6, 0.3);
    // camera
    d.put('letto', 5.73, -2.6, 'u-', d.letto());
    d.put('comodino', 6.48, -1.18, 'u-', d.legno);
    d.spot(6.48, 0.55, -1.18, 'surface', 'u-');
    d.put('armadio', 5.48, -5.42, 'v+', d.legno);
    d.spot(5.4, 0.02, -0.7, 'floor');
  },
};

/** le stanze in fila come vagoni: per arrivare in fondo si attraversa tutta la casa */
export const trenino: Plan = {
  name: 'trenino',
  walls: [
    { axis: 'u', at: 2.5, a: 0.25, b: OUTER, gaps: [5.6] },
    { axis: 'u', at: -1.7, a: 0.25, b: OUTER, gaps: [1.2] },
    { axis: 'v', at: 4.7, a: BACK, b: -1.7, gaps: [-2.6] },
  ],
  rooms: [
    { kind: 'cucina', u0: 0.25, u1: OUTER, v0: 2.56, v1: FRONT },
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: -1.64, v1: 2.44 },
    { kind: 'camera', u0: 0.25, u1: 4.64, v0: BACK, v1: -1.76 },
    { kind: 'bagno', u0: 4.76, u1: OUTER, v0: BACK, v1: -1.76 },
  ],
  windows: { front: [2.0, 5.0], back: [2.2] },
  route: [
    [1.9, 4.7],
    [2.4, 5.2],
    [5.2, 5.2],
    [5.35, 3.6],
    [5.6, 2.5],
    [5.5, 1.3],
    [4.2, 0.2],
    [1.3, -0.8],
    [1.2, -2.6],
    [2.6, -3.0],
    [4.0, -2.6],
    [5.5, -2.6],
  ],
  loop: false,
  bed: { at: [1.6, -4.73], face: 'v+' },
  sofa: { at: [0.67, 1.0], face: 'u+' },
  dog: [3.4, 1.0],
  mine: [5.2, 1.0],
  snare: [2.9, -0.4],
  secrets: {
    cassaforte: { at: [0.5, -3.3], face: 'u+' },
    baule: { at: [2.3, 2.18], face: 'v-' },
    vetrina: { at: [4.5, -1.42], face: 'v+' },
    tubi: { at: [4.83, -4.4], face: 'u+' },
  },
  hide: { at: [4.3, -4.45], face: 'u-' },
  phone: { at: [6.745, 1.2], face: 'u-' },
  furnish(d) {
    // ingresso e cucina insieme, col tavolo in mezzo
    d.put('attaccapanni', 0.45, 4.1, 'u+', d.legno);
    d.put('credenza', 1.5, 2.84, 'v+', d.legno);
    d.spot(1.3, 0.94, 2.94, 'surface');
    d.put('tavolo-pranzo', 3.6, 3.85, 'v+', d.legno);
    d.spot(3.35, 0.77, 3.85, 'surface');
    d.spot(3.95, 0.77, 3.85, 'surface');
    for (const u of [3.2, 4.0]) {
      d.put('sedia', u, 4.55, 'v-', d.legno);
      d.put('sedia', u, 3.15, 'v+', d.legno);
    }
    cucina(d, 6.43, 3.94, 4.79, 'u-');
    d.put('frigo', 6.44, 3.3, 'u-');
    d.spot(6.44, 1.72, 3.3, 'surface', 'u-');
    d.lampada(3.6, 3.9, 0.4);
    // soggiorno
    d.put('tappeto', 2.4, 0.9, 'u+', d.tappeto());
    d.put('divano', 0.67, 1.0, 'u+', d.stoffa());
    d.spot(0.72, 0.53, 1.5, 'surface', 'u+');
    d.spot(0.29, 1.6, 1.0, 'carpet', 'u+');
    d.put('tavolino', 1.95, 1.0, 'u+', d.legno);
    d.spot(1.95, 0.47, 1.0, 'surface', 'u+');
    d.put('mobile-tv', 6.45, -0.4, 'u-', d.legno);
    d.spot(6.45, 0.6, -0.4, 'tv', 'u-');
    d.put('pianoforte', 3.9, 2.12, 'v-', d.legno);
    d.spot(3.6, 1.25, 2.24, 'surface', 'v-');
    d.put('libreria', 3.4, -1.47, 'v+', { ...d.legno, rnd: d.rnd });
    d.spot(3.4, 1.9, -1.47, 'surface');
    d.put('lampadario', 3.2, 0.5, 'v+', undefined, 2.55);
    // camera
    d.put('letto', 1.6, -4.73, 'v+', d.letto());
    d.put('comodino', 3.05, -5.48, 'v+', d.legno);
    d.spot(3.05, 0.55, -5.48, 'surface');
    d.put('armadio', 4.3, -4.45, 'u-', d.legno);
    d.put('cassettiera', 2.9, -2.06, 'v-', d.legno);
    d.spot(3.2, 0.93, -2.06, 'surface', 'v-');
    d.lampada(2.4, -3.2, 0.2);
    // bagno
    d.put('vasca', 5.75, -5.34, 'v+');
    d.put('water', 6.48, -4.2, 'u-');
    d.put('lavandino', 6.45, -3.2, 'u-');
    d.put('lavatrice', 6.43, -2.12, 'u-');
    d.put('scaldabagno', 5.0, -5.3, 'u+');
    d.spot(5.5, 0.02, -4.3, 'floor');
  },
};

/** famiglia con due bambini: corridoio in mezzo, cameretta, bagno e cucina sui lati */
export const famiglia: Plan = {
  name: 'famiglia',
  walls: [
    { axis: 'u', at: 1.8, a: 0.25, b: OUTER, gaps: [3.45] },
    { axis: 'v', at: 2.8, a: BACK, b: 1.8, gaps: [0.8, -3.6] },
    { axis: 'v', at: 4.1, a: BACK, b: 1.8, gaps: [0.8, -3.6] },
    { axis: 'u', at: -0.95, a: 0.25, b: 2.8 },
    { axis: 'u', at: -0.95, a: 4.1, b: OUTER },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: 1.86, v1: FRONT },
    { kind: 'corridoio', u0: 2.86, u1: 4.04, v0: BACK, v1: 1.74 },
    { kind: 'bagno', u0: 0.25, u1: 2.74, v0: -0.89, v1: 1.74 },
    { kind: 'cucina', u0: 4.16, u1: OUTER, v0: -0.89, v1: 1.74 },
    { kind: 'cameretta', u0: 0.25, u1: 2.74, v0: BACK, v1: -1.01 },
    { kind: 'camera', u0: 4.16, u1: OUTER, v0: BACK, v1: -1.01 },
  ],
  windows: { front: [2.0, 5.0], back: [1.5, 3.45] },
  route: [
    [1.8, 4.3],
    [3.4, 3.2],
    [3.45, 0.8],
    [4.9, 0.8],
    [3.45, 0.8],
    [3.45, -3.6],
    [5.2, -3.8],
    [3.45, -3.6],
    [1.8, -3.8],
  ],
  loop: false,
  bed: { at: [5.73, -2.2], face: 'u-' },
  sofa: { at: [6.33, 3.75], face: 'u-' },
  dog: [3.9, 4.4],
  mine: [2.6, 3.5],
  snare: [5.1, -4.3],
  secrets: {
    cassaforte: { at: [6.5, -3.75], face: 'u-' },
    baule: { at: [3.45, -5.49], face: 'v+' },
    vetrina: { at: [3.55, 5.53], face: 'v-' },
    tubi: { at: [0.32, 0.06], face: 'u+' },
  },
  hide: { at: [5.48, -5.42], face: 'v+' },
  phone: { at: [2.865, -2.0], face: 'u+' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 4.0, 'u+', d.legno);
    d.put('passeggino', 0.95, 2.41, 'v+');
    // soggiorno
    d.put('tappeto', 4.6, 3.75, 'u-', d.tappeto());
    d.put('divano', 6.33, 3.75, 'u-', d.stoffa());
    d.spot(6.28, 0.53, 4.25, 'surface', 'u-');
    d.spot(6.71, 1.6, 3.75, 'carpet', 'u-');
    d.put('tavolino', 4.9, 3.75, 'u-', d.legno);
    d.spot(4.9, 0.47, 3.75, 'surface', 'u-');
    d.put('mobile-tv', 2.2, 2.17, 'v+', d.legno);
    d.spot(2.2, 0.6, 2.17, 'tv');
    for (const u of [4.75, 5.7]) {
      d.put('libreria', u, 2.04, 'v+', { ...d.legno, rnd: d.rnd });
      d.spot(u, 1.9, 2.04, 'surface');
    }
    d.put('lampadario', 4.2, 3.6, 'v+', undefined, 2.55);
    d.lampada(3.45, -1.4, 0.4);
    // bagno
    d.put('vasca', 1.3, -0.5, 'v+');
    d.put('water', 0.53, 0.8, 'u+');
    d.put('lavandino', 1.2, 1.44, 'v-');
    d.put('lavatrice', 2.43, -0.55, 'v+');
    d.put('scaldabagno', 1.95, 1.5, 'v-');
    d.spot(1.6, 0.02, 0.6, 'floor');
    // cucina
    cucina(d, 6.43, 0.1, 1.0, 'u-');
    d.put('frigo', 6.4, -0.54, 'u-');
    d.spot(6.4, 1.72, -0.54, 'surface', 'u-');
    d.put('tavolo-cucina', 4.95, -0.36, 'v+');
    d.spot(4.95, 0.77, -0.36, 'surface');
    d.put('sgabello', 5.3, 1.52, 'v-');
    // la cameretta dei due figli
    d.put('letto-singolo', 1.28, -1.49, 'u+', d.letto());
    d.put('letto-singolo', 1.28, -5.27, 'u+', d.letto());
    d.put('scrivania', 0.6, -3.35, 'u+', d.legno);
    d.spot(0.6, 0.82, -3.1, 'surface', 'u+');
    d.put('sedia', 1.12, -3.35, 'u-', d.legno);
    d.spot(2.0, 0.02, -2.5, 'floor');
    // camera
    d.put('letto', 5.73, -2.2, 'u-', d.letto());
    d.put('comodino', 6.48, -4.4, 'u-', d.legno);
    d.spot(6.48, 0.55, -4.4, 'surface', 'u-');
    d.put('armadio', 5.48, -5.42, 'v+', d.legno);
    d.lampada(5.3, -3.8, 0.2);
  },
};

/** la kommunalka: cucina in comune con due fornelli, e tre famiglie in tre stanze sullo stesso corridoio */
export const kommunalka: Plan = {
  name: 'kommunalka',
  walls: [
    { axis: 'u', at: 2.95, a: 0.25, b: OUTER, gaps: [6.1] },
    { axis: 'v', at: 5.45, a: BACK, b: 2.95, gaps: [1.6, -1.3, -4.2] },
    { axis: 'u', at: 0.15, a: 0.25, b: 5.45 },
    { axis: 'u', at: -2.75, a: 0.25, b: 5.45 },
  ],
  rooms: [
    { kind: 'cucina', u0: 0.25, u1: OUTER, v0: 3.01, v1: FRONT },
    { kind: 'corridoio', u0: 5.51, u1: OUTER, v0: BACK, v1: 2.89 },
    { kind: 'soggiorno', u0: 0.25, u1: 5.39, v0: 0.21, v1: 2.89 },
    { kind: 'camera', u0: 0.25, u1: 5.39, v0: -2.69, v1: 0.09 },
    { kind: 'cameretta', u0: 0.25, u1: 5.39, v0: BACK, v1: -2.81 },
  ],
  windows: { front: [2.0, 5.0], back: [1.4, 3.6] },
  route: [
    [2.2, 4.3],
    [4.6, 4.15],
    [6.1, 4.15],
    [6.1, 1.6],
    [4.8, 1.65],
    [1.8, 1.65],
    [4.8, 1.65],
    [6.1, 1.6],
    [6.1, -1.3],
    [2.9, -1.4],
    [6.1, -1.3],
    [6.1, -4.2],
    [3.0, -4.2],
  ],
  loop: false,
  bed: { at: [1.32, -1.3], face: 'u+' },
  sofa: { at: [3.0, 0.63], face: 'v+' },
  dog: [1.0, -4.3],
  mine: [3.7, -1.4],
  snare: [3.2, 4.4],
  secrets: {
    cassaforte: { at: [4.3, -2.44], face: 'v+' },
    baule: { at: [6.13, -5.49], face: 'v+' },
    vetrina: { at: [4.2, 2.67], face: 'v-' },
    tubi: { at: [6.69, 0.3], face: 'u-' },
  },
  hide: { at: [3.7, -0.25], face: 'v-' },
  phone: { at: [6.745, -2.75], face: 'u-' },
  furnish(d) {
    // la cucina di tutti
    d.put('attaccapanni', 0.45, 4.0, 'u+', d.legno);
    for (const u of [1.9, 2.55]) d.put('fornello', u, 3.33, 'v+');
    d.put('lavello', 3.4, 3.33, 'v+');
    d.put('pensile', 3.4, 3.2, 'v+');
    for (const u of [4.28, 5.0]) {
      d.put('frigo', u, 3.36, 'v+');
      d.spot(u, 1.72, 3.36, 'surface');
    }
    d.put('tavolo-pranzo', 4.9, 5.2, 'v+', d.legno);
    d.spot(4.6, 0.77, 5.2, 'surface');
    d.spot(5.3, 0.77, 5.2, 'surface');
    for (const u of [3.85, 5.95]) d.put('sgabello', u, 5.2, 'v+');
    d.lampada(3.6, 4.4, 0.5);
    d.lampada(6.13, -1.0, 0.4);
    // prima stanza
    d.put('tappeto', 2.9, 1.65, 'v+', d.tappeto());
    d.put('divano', 3.0, 0.63, 'v+', d.stoffa());
    d.spot(3.5, 0.53, 0.68, 'surface');
    d.spot(3.0, 1.6, 0.24, 'carpet');
    d.put('mobile-tv', 2.6, 2.59, 'v-', d.legno);
    d.spot(2.6, 0.6, 2.59, 'tv', 'v-');
    d.put('cassettiera', 0.55, 1.55, 'u+', d.legno);
    d.spot(0.55, 0.93, 1.85, 'surface', 'u+');
    d.lampada(2.9, 1.6, 0.25);
    // seconda stanza
    d.put('tappeto-parete', 0.26, -1.3, 'u+', d.tappeto());
    d.put('letto', 1.32, -1.3, 'u+', d.letto());
    d.put('armadio', 3.7, -0.25, 'v-', d.legno);
    d.put('comodino', 2.75, -2.42, 'v+', d.legno);
    d.spot(2.75, 0.55, -2.42, 'surface');
    d.spot(4.9, 0.02, -2.2, 'floor');
    // terza stanza: chi ci sta non ha comprato niente
    d.put('letto-singolo', 1.28, -5.27, 'u+', d.letto());
    d.put('materasso', 1.23, -3.29, 'u+');
    d.put('divano-sfondato', 3.7, -5.26, 'v+');
    d.put('scrivania', 3.6, -3.15, 'v-', d.legno);
    d.spot(3.35, 0.82, -3.15, 'surface', 'v-');
    d.spot(2.5, 0.02, -5.2, 'floor');
  },
};

/** lo smanettone: mezza casa è un'officina, e le quattro stanze girano in tondo */
export const officina: Plan = {
  name: 'officina',
  walls: [
    { axis: 'v', at: 3.4, a: -2.2, b: FRONT, gaps: [3.0] },
    { axis: 'u', at: 0.7, a: 3.4, b: OUTER, gaps: [4.3] },
    { axis: 'u', at: -2.2, a: 0.25, b: OUTER, gaps: [1.6, 5.5] },
  ],
  rooms: [
    { kind: 'officina', u0: 0.25, u1: 3.34, v0: -2.14, v1: FRONT },
    { kind: 'soggiorno', u0: 3.46, u1: OUTER, v0: 0.76, v1: FRONT },
    { kind: 'cucina', u0: 3.46, u1: OUTER, v0: -2.14, v1: 0.64 },
    { kind: 'camera', u0: 0.25, u1: OUTER, v0: BACK, v1: -2.26 },
  ],
  windows: { front: [1.9, 5.0], back: [5.2] },
  route: [
    [1.8, 3.8],
    [2.0, 3.0],
    [3.4, 3.0],
    [4.3, 2.4],
    [4.3, 0.0],
    [5.3, -0.9],
    [5.5, -2.2],
    [5.4, -3.2],
    [1.7, -3.25],
    [1.6, -2.2],
    [1.8, 0.0],
  ],
  loop: true,
  bed: { at: [3.4, -4.7], face: 'v+' },
  sofa: { at: [6.33, 3.75], face: 'u-' },
  dog: [5.0, 1.75],
  mine: [2.0, 0.9],
  snare: [4.9, -3.3],
  secrets: {
    cassaforte: { at: [6.5, -3.2], face: 'u-' },
    baule: { at: [3.4, -2.53], face: 'v-' },
    vetrina: { at: [5.9, 0.99], face: 'v+' },
    tubi: { at: [3.53, 0.1], face: 'u+' },
  },
  hide: { at: [0.6, -4.45], face: 'u+' },
  phone: { at: [2.5, -2.265], face: 'v-' },
  furnish(d) {
    // l'officina
    d.put('attaccapanni', 0.45, 4.1, 'u+', d.legno);
    d.put('banco-lavoro', 0.63, 2.2, 'u+');
    d.spot(0.63, 0.92, 2.0, 'surface', 'u+');
    d.put('scaffale', 0.5, 0.5, 'u+');
    d.put('scaffale', 3.1, 1.6, 'u-');
    d.put('gomme', 0.66, -1.7, 'u+');
    d.put('tanica', 0.38, -0.75, 'u+');
    d.put('materasso', 2.87, -0.2, 'v+');
    d.spot(1.2, 0.02, -1.0, 'floor');
    d.put('porta-interna', 3.34, 4.6, 'u-'); // il bagno è murato: ci passava un tubo
    d.lampada(1.8, 1.6, 0.5);
    // soggiorno
    d.put('tappeto', 4.9, 3.75, 'u-', d.tappeto());
    d.put('divano', 6.33, 3.75, 'u-', d.stoffa());
    d.spot(6.28, 0.53, 4.25, 'surface', 'u-');
    d.spot(6.71, 1.6, 3.75, 'carpet', 'u-');
    d.put('tavolino', 4.85, 3.75, 'u-', d.legno);
    d.spot(4.85, 0.47, 3.75, 'surface', 'u-');
    d.put('mobile-tv', 3.76, 4.6, 'u+', d.legno);
    d.spot(3.76, 0.6, 4.6, 'tv', 'u+');
    d.put('lampadario', 4.9, 3.2, 'v+', undefined, 2.55);
    // cucina
    d.put('frigo', 6.4, 0.28, 'u-');
    d.spot(6.4, 1.72, 0.28, 'surface', 'u-');
    cucina(d, 6.43, -0.4, -1.25, 'u-');
    d.put('tavolo-cucina', 3.98, -1.2, 'u+');
    d.spot(3.98, 0.77, -1.2, 'surface', 'u+');
    d.put('sgabello', 3.98, -1.9, 'v+');
    d.lampada(4.8, -0.9, 0.3);
    // camera
    d.put('letto', 3.4, -4.7, 'v+', d.letto());
    d.put('tappeto-parete', 3.4, -5.745, 'v+', d.tappeto());
    d.put('comodino', 1.98, -5.48, 'v+', d.legno);
    d.spot(1.98, 0.55, -5.48, 'surface');
    d.put('armadio', 0.6, -4.45, 'u+', d.legno);
    d.put('cassettiera', 6.45, -4.6, 'u-', d.legno);
    d.spot(6.45, 0.93, -4.3, 'surface', 'u-');
    d.spot(5.2, 0.02, -5.2, 'floor');
  },
};
