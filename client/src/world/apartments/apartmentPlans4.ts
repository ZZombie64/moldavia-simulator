import type { Decor, Face, Plan } from './apartmentPlans';

// Sei piante con una stanza fatta apposta per la mania di chi ci abita (Phil, 27 dicembre: «stanze per gli edifici più
// variate»): la distilleria, l'orto in cucina, la camera oscura, la palestra, il radioamatore coi piccioni, la sala prove.
// Stesse regole di apartmentPlans.ts: u dal muro della scala (0.25..6.75), v verso il cortile (-5.75..5.75), porta
// d'ingresso a u=0, v 4.55..5.45. `theme` dà alla stanza muri e pavimento suoi (temi.ts). Dopo ogni modifica: `npm run piante`.

const OUTER = 6.75;
const FRONT = 5.75;
const BACK = -5.75;

/** cucina in fila lungo un muro: fornello, lavello col pensile sopra */
const cucina = (d: Decor, u: number, fornello: number, lavello: number, face: Face) => {
  d.put('fornello', u, fornello, face);
  d.put('lavello', u, lavello, face);
  d.put('pensile', face === 'u-' ? u + 0.13 : u - 0.13, lavello, face);
};

/** chi fa la samogon: dietro la camera c'è l'alambicco, e si gira in tondo passando di lì */
const distilleria: Plan = {
  name: 'distilleria',
  walls: [
    { axis: 'u', at: 1.4, a: 0.25, b: OUTER, gaps: [1.4, 5.4] },
    { axis: 'v', at: 3.6, a: BACK, b: 1.4, gaps: [-3.4] },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 4.9, v0: 1.46, v1: FRONT },
    { kind: 'cucina', u0: 4.9, u1: OUTER, v0: 1.46, v1: FRONT },
    { kind: 'camera', u0: 0.25, u1: 3.54, v0: BACK, v1: 1.34 },
    { kind: 'officina', theme: 'distilleria', u0: 3.66, u1: OUTER, v0: BACK, v1: 1.34 },
  ],
  windows: { front: [1.9, 5.4], back: [1.9, 5.2] },
  route: [
    [1.6, 3.2],
    [1.4, 1.4],
    [1.5, -0.6],
    [2.2, -3.35],
    [3.6, -3.4],
    [4.8, -3.2],
    [5.1, -0.6],
    [5.4, 1.4],
    [5.0, 3.0],
  ],
  loop: true,
  bed: { at: [1.37, -4.72], face: 'v+' },
  sofa: { at: [3.6, 5.33], face: 'v-' },
  dog: [4.6, 2.6],
  mine: [4.5, -4.2],
  snare: [2.7, 3.2],
  secrets: {
    cassaforte: { at: [0.5, 0.6], face: 'u+' },
    baule: { at: [3.25, 0.3], face: 'u-' },
    vetrina: { at: [0.46, 2.6], face: 'u+' },
    tubi: { at: [6.7, 5.3], face: 'u-' },
  },
  hide: { at: [0.58, -1.7], face: 'u+' },
  phone: { at: [2.5, 1.335], face: 'v-' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    d.put('tappeto', 3.6, 3.9, 'v-', d.tappeto());
    d.put('divano', 3.6, 5.33, 'v-', d.stoffa());
    d.spot(4.1, 0.53, 5.28, 'surface');
    d.put('tavolino', 3.6, 4.25, 'v-', d.legno);
    d.spot(3.6, 0.47, 4.25, 'surface');
    d.put('mobile-tv', 3.4, 1.76, 'v+', d.legno);
    d.spot(3.4, 0.6, 1.76, 'tv');
    d.spot(3.4, 1.6, 1.48, 'carpet');
    d.put('lampadario', 3.2, 3.2, 'v+', undefined, 2.55);
    d.put('frigo', 6.42, 1.9, 'u-');
    d.spot(6.42, 1.72, 1.9, 'surface', 'u-');
    cucina(d, 6.43, 2.7, 3.5, 'u-');
    d.put('base-cucina', 6.47, 4.42, 'u-');
    d.lampada(5.6, 3.4, 0.35);
    // camera
    d.put('letto', 1.37, -4.72, 'v+', d.letto());
    d.put('comodino', 2.8, -5.49, 'v+', d.legno);
    d.spot(2.8, 0.55, -5.49, 'surface');
    d.put('armadio', 0.58, -1.7, 'u+', d.legno);
    d.spot(2.9, 0.02, -1.4, 'floor');
    d.lampada(2.0, -1.6, 0.2);
    // la distilleria: l'alambicco, il mosto che fermenta, le conserve per far finta di niente
    d.put('alambicco', 6.31, -2.2, 'u-');
    d.put('banco-mosto', 3.92, -1.3, 'u+', d.legno);
    d.put('cassa-bottiglie', 3.86, -4.6, 'u+');
    d.spot(4.35, 0.02, -5.3, 'floor');
    d.put('damigiane', 6.5, -4.4, 'u-');
    d.put('dispensa', 6.55, 0.2, 'u-', { ...d.legno, rnd: d.rnd });
    d.spot(4.2, 0.02, 0.5, 'floor');
    d.lampada(5.2, -2.4, 0.4);
  },
};

/** la pensionata coi pomodori: la cucina davanti è una serra, il soggiorno sta in mezzo, dietro nipoti e camera */
const orto: Plan = {
  name: 'orto',
  walls: [
    { axis: 'v', at: 2.4, a: -0.6, b: FRONT, gaps: [4.0, 0.6] },
    { axis: 'u', at: 2.6, a: 2.4, b: OUTER, gaps: [3.4] },
    { axis: 'u', at: -0.6, a: 0.25, b: OUTER, gaps: [1.2, 5.6] },
    { axis: 'v', at: 3.4, a: BACK, b: -0.6 },
  ],
  rooms: [
    { kind: 'corridoio', u0: 0.25, u1: 2.34, v0: -0.54, v1: FRONT },
    { kind: 'cucina', theme: 'orto', u0: 2.46, u1: OUTER, v0: 2.66, v1: FRONT },
    { kind: 'soggiorno', u0: 2.46, u1: OUTER, v0: -0.54, v1: 2.54 },
    { kind: 'cameretta', u0: 0.25, u1: 3.34, v0: BACK, v1: -0.66 },
    { kind: 'camera', u0: 3.46, u1: OUTER, v0: BACK, v1: -0.66 },
  ],
  windows: { front: [1.5, 4.6], back: [1.8, 5.2] },
  route: [
    [1.3, 4.0],
    [2.4, 4.0],
    [3.4, 3.9],
    [3.4, 2.6],
    [3.4, 0.6],
    [5.6, 0.5],
    [5.6, -0.6],
    [5.2, -2.4],
    [5.6, -0.6],
    [5.6, 0.5],
    [2.4, 0.6],
    [1.3, 0.5],
    [1.2, -0.6],
    [1.8, -2.6],
  ],
  loop: false,
  bed: { at: [5.6, -4.72], face: 'v+' },
  sofa: { at: [5.3, 2.12], face: 'v-' },
  dog: [4.4, 0.6],
  mine: [5.2, -3.0],
  snare: [1.3, 2.3],
  secrets: {
    cassaforte: { at: [0.5, 0.25], face: 'u+' },
    baule: { at: [6.46, -1.9], face: 'u-' },
    vetrina: { at: [6.52, 0.6], face: 'u-' },
    tubi: { at: [6.7, 5.36], face: 'u-' },
  },
  hide: { at: [3.79, -2.5], face: 'u+' },
  phone: { at: [0.255, 1.3], face: 'u+' },
  keep: [[4.15, -4.6]],
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.7, 'u+', d.legno);
    d.put('specchiera-ingresso', 0.44, 2.6, 'u+', d.legno);
    d.put('scarpiera', 2.18, 2.6, 'u-', d.legno);
    d.spot(2.18, 0.5, 2.6, 'surface', 'u-');
    d.lampada(1.3, 2.2, 0.4);
    // l'orto in cucina
    d.put('banco-piantine', 2.68, 5.12, 'u+', d.legno);
    d.put('vasca-pomodori', 5.15, 2.93, 'v+');
    d.put('frigo', 6.42, 3.05, 'u-');
    d.spot(6.42, 1.72, 3.05, 'surface', 'u-');
    cucina(d, 6.43, 3.7, 4.49, 'u-');
    d.put('tavolo-cucina', 4.7, 4.55, 'u+');
    d.spot(4.7, 0.77, 4.55, 'surface');
    d.put('sgabello', 4.7, 5.25, 'v-');
    d.spot(3.6, 0.02, 5.1, 'floor');
    d.lampada(4.4, 3.8, 0.4);
    // soggiorno
    d.put('tappeto', 4.7, 0.9, 'v-', d.tappeto());
    d.put('divano', 5.3, 2.12, 'v-', d.stoffa());
    d.spot(5.8, 0.53, 2.07, 'surface');
    d.put('mobile-tv', 4.1, -0.24, 'v+', d.legno);
    d.spot(4.1, 0.6, -0.24, 'tv');
    d.spot(4.1, 1.6, -0.52, 'carpet');
    d.put('lampadario', 4.6, 1.0, 'v+', undefined, 2.55);
    // cameretta dei nipoti
    d.put('letto-castello', 0.72, -4.6, 'u+', d.legno);
    d.put('scrivania-bambino', 3.03, -2.4, 'u-', d.legno);
    d.spot(2.9, 0.67, -2.4, 'surface', 'u-');
    d.spot(2.5, 0.02, -4.3, 'floor');
    // camera
    d.put('letto', 5.6, -4.72, 'v+', d.letto());
    d.put('comodino', 4.15, -5.49, 'v+', d.legno);
    d.spot(4.15, 0.55, -5.49, 'surface');
    d.put('armadio', 3.79, -2.5, 'u+', d.legno);
    d.lampada(5.0, -2.4, 0.2);
  },
};

/** il fotografo: in mezzo alla casa una stanza senza finestre, coi muri neri e la lampadina rossa */
const fotografo: Plan = {
  name: 'fotografo',
  walls: [
    { axis: 'u', at: 2.2, a: 0.25, b: OUTER, gaps: [1.3] },
    { axis: 'v', at: 2.4, a: -0.9, b: 2.2, gaps: [0.6] },
    { axis: 'u', at: -0.9, a: 0.25, b: OUTER, gaps: [1.4] },
    { axis: 'v', at: 3.2, a: BACK, b: -0.9, gaps: [-2.0] },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: 2.26, v1: FRONT },
    { kind: 'corridoio', u0: 0.25, u1: 2.34, v0: -0.84, v1: 2.14 },
    { kind: 'studio', theme: 'oscura', u0: 2.46, u1: OUTER, v0: -0.84, v1: 2.14 },
    { kind: 'cucina', u0: 0.25, u1: 3.14, v0: BACK, v1: -0.96 },
    { kind: 'camera', u0: 3.26, u1: OUTER, v0: BACK, v1: -0.96 },
  ],
  windows: { front: [1.9, 5.0], back: [1.7, 5.2] },
  route: [
    [1.6, 3.6],
    [1.3, 2.2],
    [1.3, 0.6],
    [2.4, 0.6],
    [4.6, 0.6],
    [2.4, 0.6],
    [1.3, 0.6],
    [1.4, -0.9],
    [1.7, -2.0],
    [3.2, -2.0],
    [4.6, -2.2],
  ],
  loop: false,
  bed: { at: [5.6, -4.72], face: 'v+' },
  sofa: { at: [3.9, 5.33], face: 'v-' },
  dog: [3.7, 0.7],
  mine: [4.8, -3.0],
  snare: [2.5, 3.5],
  secrets: {
    cassaforte: { at: [5.7, -0.59], face: 'v+' },
    baule: { at: [4.4, -1.21], face: 'v-' },
    vetrina: { at: [0.46, 2.9], face: 'u+' },
    tubi: { at: [0.31, -5.25], face: 'u+' },
  },
  hide: { at: [6.42, -2.35], face: 'u-' },
  phone: { at: [2.465, -0.3], face: 'u+' },
  keep: [
    [4.15, -4.6],
    [3.75, -3.4],
  ],
  furnish(d) {
    d.put('attaccapanni', 0.45, 4.05, 'u+', d.legno);
    // soggiorno
    d.put('tappeto', 3.9, 3.9, 'v-', d.tappeto());
    d.put('divano', 3.9, 5.33, 'v-', d.stoffa());
    d.spot(4.4, 0.53, 5.28, 'surface');
    d.put('tavolino', 3.9, 4.25, 'v-', d.legno);
    d.spot(3.9, 0.47, 4.25, 'surface');
    d.put('mobile-tv', 3.8, 2.56, 'v+', d.legno);
    d.spot(3.8, 0.6, 2.56, 'tv');
    d.spot(3.8, 1.6, 2.28, 'carpet');
    for (const v of [3.1, 4.05]) {
      d.put('libreria', 6.59, v, 'u-', { ...d.legno, rnd: d.rnd });
      d.spot(6.59, 1.9, v, 'surface', 'u-');
    }
    d.put('lampadario', 3.6, 3.6, 'v+', undefined, 2.55);
    // corridoio
    d.put('scarpiera', 0.42, 1.2, 'u+', d.legno);
    d.spot(0.42, 0.5, 1.2, 'surface', 'u+');
    // la camera oscura
    d.put('banco-oscura', 4.4, 1.85, 'v-', d.legno);
    d.put('filo-foto', 4.4, 2.13, 'v-');
    d.put('filo-foto', 6.74, 1.0, 'u-');
    d.put('scrivania', 6.42, 0.3, 'u-', d.legno);
    d.spot(6.42, 0.76, 0.3, 'surface', 'u-');
    d.put('sedia', 5.8, 0.4, 'u+', d.legno);
    d.put('scaffale', 4.4, -0.62, 'v+', d.legno);
    d.spot(3.2, 0.02, 1.7, 'floor');
    // cucina
    d.put('frigo', 0.6, -1.9, 'u+');
    d.spot(0.6, 1.72, -1.9, 'surface', 'u+');
    cucina(d, 0.57, -2.6, -3.45, 'u+');
    d.put('base-cucina', 0.53, -4.4, 'u+');
    d.put('tavolo-cucina', 2.3, -4.3, 'u+');
    d.spot(2.3, 0.77, -4.3, 'surface');
    d.put('sgabello', 2.3, -5.05, 'v+');
    d.lampada(1.8, -3.0, 0.35);
    // camera
    d.put('letto', 5.6, -4.72, 'v+', d.letto());
    d.put('comodino', 4.15, -5.49, 'v+', d.legno);
    d.spot(4.15, 0.55, -5.49, 'surface');
    d.put('armadio', 6.42, -2.35, 'u-', d.legno);
    d.lampada(4.8, -2.4, 0.2);
  },
};

/** il pugile in pensione: la camera di dietro è una palestra */
const palestra: Plan = {
  name: 'palestra',
  walls: [
    { axis: 'v', at: 4.0, a: 0.4, b: FRONT, gaps: [2.3] },
    { axis: 'u', at: 0.4, a: 0.25, b: OUTER, gaps: [1.6, 5.3] },
    { axis: 'v', at: 3.6, a: BACK, b: 0.4 },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 3.94, v0: 0.46, v1: FRONT },
    { kind: 'cucina', u0: 4.06, u1: OUTER, v0: 0.46, v1: FRONT },
    { kind: 'studio', theme: 'palestra', u0: 0.25, u1: 3.54, v0: BACK, v1: 0.34 },
    { kind: 'camera', u0: 3.66, u1: OUTER, v0: BACK, v1: 0.34 },
  ],
  windows: { front: [1.8, 5.4], back: [1.9, 5.2] },
  route: [
    [1.5, 3.4],
    [1.6, 1.6],
    [1.6, 0.4],
    [2.1, -2.2],
    [2.0, -4.0],
    [2.1, -2.2],
    [1.6, 0.4],
    [1.6, 1.6],
    [2.6, 2.3],
    [4.0, 2.3],
    [5.2, 2.2],
    [5.3, 0.4],
    [4.9, -2.4],
  ],
  loop: false,
  bed: { at: [5.6, -4.72], face: 'v+' },
  sofa: { at: [3.51, 4.35], face: 'u-' },
  dog: [2.8, 1.8],
  mine: [2.2, -3.2],
  snare: [5.0, 3.1],
  secrets: {
    cassaforte: { at: [0.5, -3.0], face: 'u+' },
    baule: { at: [3.05, -5.49], face: 'v+' },
    vetrina: { at: [2.95, 0.68], face: 'v+' },
    tubi: { at: [6.7, 5.3], face: 'u-' },
  },
  hide: { at: [3.99, -1.8], face: 'u+' },
  phone: { at: [3.535, -1.75], face: 'u-' },
  keep: [[4.15, -4.6]],
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    // soggiorno
    d.put('tappeto', 2.4, 4.0, 'u-', d.tappeto());
    d.put('divano', 3.51, 4.35, 'u-', d.stoffa());
    d.spot(3.46, 0.53, 3.45, 'surface', 'u-');
    d.put('tavolino', 2.5, 4.35, 'u-', d.legno);
    d.spot(2.5, 0.47, 4.35, 'surface', 'u-');
    d.put('mobile-tv', 0.55, 2.4, 'u+', d.legno);
    d.spot(0.55, 0.6, 2.4, 'tv', 'u+');
    d.spot(0.29, 1.6, 2.4, 'carpet', 'u+');
    d.put('lampadario', 2.1, 2.8, 'v+', undefined, 2.55);
    // cucina
    d.put('frigo', 6.42, 1.0, 'u-');
    d.spot(6.42, 1.72, 1.0, 'surface', 'u-');
    cucina(d, 6.43, 1.75, 2.6, 'u-');
    d.put('base-cucina', 6.47, 3.6, 'u-');
    d.put('tavolo-cucina', 4.62, 4.5, 'u+');
    d.spot(4.62, 0.77, 4.5, 'surface');
    d.put('sgabello', 4.62, 5.25, 'v-');
    d.lampada(5.3, 3.0, 0.35);
    // la palestra
    d.put('panca-pesi', 0.8, -1.15, 'u+');
    d.put('manubri', 3.36, -0.85, 'u-', d.legno);
    d.put('spalliera', 3.45, -2.7, 'u-', d.legno);
    d.put('specchio-parete', 0.28, -4.2, 'u+');
    d.spot(0.8, 0.02, -4.8, 'floor');
    d.spot(2.9, 0.02, -4.4, 'floor');
    d.lampada(1.9, -2.6, 0.35);
    // camera
    d.put('letto', 5.6, -4.72, 'v+', d.letto());
    d.put('comodino', 4.15, -5.49, 'v+', d.legno);
    d.spot(4.15, 0.55, -5.49, 'surface');
    d.put('armadio', 3.99, -1.8, 'u+', d.legno);
    d.put('cassettiera', 6.46, -1.6, 'u-', d.legno);
    d.spot(6.46, 0.93, -1.3, 'surface', 'u-');
    d.lampada(5.2, -2.2, 0.2);
  },
};

/** il radioamatore: la stanza della radio in mezzo, e davanti, dove c'è aria, i piccioni viaggiatori */
const radioamatore: Plan = {
  name: 'radioamatore',
  walls: [
    { axis: 'u', at: 2.6, a: 0.25, b: OUTER, gaps: [1.5] },
    { axis: 'v', at: 4.6, a: 2.6, b: FRONT, gaps: [3.65] },
    { axis: 'v', at: 2.9, a: BACK, b: 2.6, gaps: [1.0, -3.0] },
    { axis: 'u', at: -1.2, a: 2.9, b: OUTER },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: 4.54, v0: 2.66, v1: FRONT },
    { kind: 'officina', theme: 'piccionaia', u0: 4.66, u1: OUTER, v0: 2.66, v1: FRONT },
    { kind: 'cucina', u0: 0.25, u1: 2.84, v0: BACK, v1: 2.54 },
    { kind: 'studio', theme: 'radio', u0: 2.96, u1: OUTER, v0: -1.14, v1: 2.54 },
    { kind: 'camera', u0: 2.96, u1: OUTER, v0: BACK, v1: -1.26 },
  ],
  windows: { front: [1.5, 5.7], back: [1.5, 5.4] },
  route: [
    [1.5, 3.7],
    [4.6, 3.65],
    [5.3, 4.1],
    [4.6, 3.65],
    [1.5, 3.7],
    [1.5, 2.6],
    [1.6, 1.0],
    [2.9, 1.0],
    [4.6, 0.8],
    [2.9, 1.0],
    [1.6, 1.0],
    [1.7, -3.0],
    [2.9, -3.0],
    [4.4, -2.7],
  ],
  loop: false,
  bed: { at: [5.6, -4.72], face: 'v+' },
  sofa: { at: [3.3, 5.33], face: 'v-' },
  dog: [5.6, 0.4],
  mine: [2.0, -4.2],
  snare: [1.6, -1.2],
  secrets: {
    cassaforte: { at: [0.5, -2.8], face: 'u+' },
    baule: { at: [4.2, -0.88], face: 'v+' },
    vetrina: { at: [0.46, 3.14], face: 'u+' },
    tubi: { at: [0.31, -1.7], face: 'u+' },
  },
  hide: { at: [4.85, -1.59], face: 'v-' },
  phone: { at: [3.7, 2.535], face: 'v-' },
  keep: [[4.15, -4.6]],
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.95, 'u+', d.legno);
    // soggiorno
    d.put('tappeto', 3.1, 4.1, 'v-', d.tappeto());
    d.put('divano', 3.3, 5.33, 'v-', d.stoffa());
    d.spot(3.8, 0.53, 5.28, 'surface');
    d.put('tavolino', 3.3, 4.4, 'v-', d.legno);
    d.spot(3.3, 0.47, 4.4, 'surface');
    d.put('mobile-tv', 3.1, 2.96, 'v+', d.legno);
    d.spot(3.1, 0.6, 2.96, 'tv');
    d.spot(3.1, 1.6, 2.68, 'carpet');
    d.put('lampadario', 2.8, 3.8, 'v+', undefined, 2.55);
    // i piccioni
    d.put('gabbia-piccioni', 6.5, 4.4, 'u-');
    d.put('sacchi-mangime', 4.85, 5.2, 'u+');
    d.put('scaffale-attrezzi', 5.7, 2.89, 'v+');
    d.spot(5.82, 0.75, 2.89, 'surface');
    d.spot(5.5, 0.02, 5.1, 'floor');
    // cucina, lunga fino in fondo
    d.put('frigo', 0.6, 1.9, 'u+');
    d.spot(0.6, 1.72, 1.9, 'surface', 'u+');
    cucina(d, 0.57, 1.2, 0.35, 'u+');
    d.put('base-cucina', 0.53, -0.65, 'u+');
    d.put('dispensa', 2.65, -0.8, 'u-', { ...d.legno, rnd: d.rnd });
    d.put('tavolo-cucina', 0.8, -4.5, 'u+');
    d.spot(0.8, 0.77, -4.5, 'surface');
    d.put('sgabello', 0.8, -5.25, 'v+');
    d.lampada(1.6, 0.0, 0.35);
    // la stanza della radio
    d.put('banco-radio', 5.2, 2.25, 'v-', d.legno);
    d.put('sedia', 5.2, 1.6, 'v+', d.legno);
    d.put('mappa-antenne', 6.74, 0.9, 'u-');
    d.put('libreria', 6.59, -0.55, 'u-', { ...d.legno, rnd: d.rnd });
    d.spot(6.59, 1.9, -0.55, 'surface', 'u-');
    d.spot(6.3, 0.02, 1.8, 'floor');
    d.lampada(4.6, 0.6, 0.3);
    // camera
    d.put('letto', 5.6, -4.72, 'v+', d.letto());
    d.put('comodino', 4.15, -5.49, 'v+', d.legno);
    d.spot(4.15, 0.55, -5.49, 'surface');
    d.put('armadio', 4.85, -1.59, 'v-', d.legno);
    d.put('cassettiera', 6.46, -2.75, 'u-', d.legno);
    d.spot(6.46, 0.93, -2.45, 'surface', 'u-');
  },
};

/** il figlio suona: davanti la sala prove coi cartoni delle uova al muro, gli altri si arrangiano */
const musicista: Plan = {
  name: 'musicista',
  walls: [
    { axis: 'v', at: 3.0, a: 1.8, b: FRONT, gaps: [3.2] },
    { axis: 'u', at: 1.8, a: 0.25, b: OUTER, gaps: [1.5, 4.8] },
    { axis: 'u', at: -1.8, a: 0.25, b: OUTER, gaps: [1.9] },
  ],
  rooms: [
    { kind: 'cucina', u0: 0.25, u1: 2.94, v0: 1.86, v1: FRONT },
    { kind: 'cameretta', theme: 'musica', u0: 3.06, u1: OUTER, v0: 1.86, v1: FRONT },
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: -1.74, v1: 1.74 },
    { kind: 'camera', u0: 0.25, u1: OUTER, v0: BACK, v1: -1.86 },
  ],
  windows: { front: [1.6, 5.0], back: [2.0, 5.4] },
  route: [
    [1.6, 4.4],
    [1.6, 3.2],
    [3.0, 3.2],
    [4.7, 3.1],
    [4.8, 1.8],
    [4.6, 0.2],
    [1.9, 0.2],
    [1.5, 1.8],
    [1.9, 0.2],
    [1.9, -1.8],
    [2.4, -2.8],
    [5.0, -2.9],
  ],
  loop: false,
  bed: { at: [3.7, -4.72], face: 'v+' },
  sofa: { at: [3.8, -1.33], face: 'v+' },
  dog: [1.2, 0.7],
  mine: [5.2, -3.4],
  snare: [4.0, 3.2],
  secrets: {
    cassaforte: { at: [0.5, -0.7], face: 'u+' },
    baule: { at: [0.5, -4.45], face: 'u+' },
    vetrina: { at: [6.52, 0.9], face: 'u-' },
    tubi: { at: [0.31, -5.33], face: 'u+' },
  },
  hide: { at: [6.42, -3.3], face: 'u-' },
  phone: { at: [6.0, -1.735], face: 'v+' },
  furnish(d) {
    // cucina, appena entrati
    d.put('frigo', 0.6, 2.5, 'u+');
    d.spot(0.6, 1.72, 2.5, 'surface', 'u+');
    cucina(d, 0.57, 3.15, 3.95, 'u+');
    d.put('attaccapanni', 2.75, 4.15, 'u-', d.legno);
    d.put('base-cucina', 2.65, 5.1, 'u-');
    d.lampada(1.6, 3.8, 0.4);
    // la sala prove (ci dorme anche)
    d.put('batteria-musica', 6.01, 4.65, 'u-');
    d.put('amplificatore', 6.53, 2.75, 'u-');
    d.put('cartoni-uova', 6.73, 3.7, 'u-');
    d.put('cartoni-uova', 3.08, 4.7, 'u+');
    d.put('divano-letto', 3.54, 4.72, 'u+', d.stoffa());
    d.spot(4.5, 0.02, 4.9, 'floor');
    d.spot(3.4, 0.02, 2.3, 'floor');
    d.lampada(4.8, 3.6, 0.35);
    // soggiorno
    d.put('tappeto', 3.4, 0.1, 'v+', d.tappeto());
    d.put('divano', 3.8, -1.33, 'v+', d.stoffa());
    d.spot(4.3, 0.53, -1.28, 'surface');
    d.put('mobile-tv', 3.15, 1.46, 'v-', d.legno);
    d.spot(3.15, 0.6, 1.46, 'tv');
    d.spot(3.15, 1.6, 1.72, 'carpet');
    d.put('libreria', 6.59, -0.6, 'u-', { ...d.legno, rnd: d.rnd });
    d.spot(6.59, 1.9, -0.6, 'surface', 'u-');
    d.put('lampadario', 3.4, 0.2, 'v+', undefined, 2.55);
    // camera
    d.put('letto', 3.7, -4.72, 'v+', d.letto());
    d.put('comodino', 5.12, -5.49, 'v+', d.legno);
    d.spot(5.12, 0.55, -5.49, 'surface');
    d.put('armadio', 6.42, -3.3, 'u-', d.legno);
    d.put('cassettiera', 0.54, -2.95, 'u+', d.legno);
    d.spot(0.54, 0.93, -2.65, 'surface', 'u+');
    d.lampada(3.4, -3.0, 0.2);
  },
};

export const PLANS4: Plan[] = [distilleria, orto, fotografo, palestra, radioamatore, musicista];
