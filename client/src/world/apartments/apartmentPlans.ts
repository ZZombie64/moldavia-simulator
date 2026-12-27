import type { RGB } from '../../render/clay';
import { CITY_SEED, hashSeed, type RoomKind, type SecretKind } from '@game/shared';
import type { AssetOpts } from '../../assets';
import { famiglia, kommunalka, officina, trenino, trilocale } from './apartmentPlans2';
import { PLANS3 } from './apartmentPlans3';
import { PLANS4 } from './apartmentPlans4';
import type { Theme } from './temi';

// Le piante degli appartamenti. Coordinate locali: u = distanza dal muro della scala (0.25..6.75),
// v verso il cortile (-5.75..5.75). La porta d'ingresso è sempre a u=0, v 4.55..5.45.
// Ogni pianta dice muri, stanze, mobili, dove vanno trappole e nascondiglio, e il giro che fa chi
// non dorme. Il giro (route) è anche la strada della milizia quando entra: ogni tratto è dritto e
// libero da mobili. Le piante valgono per i palazzi profondi 12 m: tutti quelli che si aprono lo sono
// (plan.ts). Chi ne cambia una lancia `npm run piante`.

export type Face = 'u+' | 'u-' | 'v+' | 'v-';
/** termosifone: sotto le finestre, ce lo mette apartment.ts */
export type SpotKind = 'tv' | 'carpet' | 'surface' | 'floor' | 'termosifone';
export type P2 = readonly [number, number];

/** Un tramezzo: corre lungo `axis` alla coordinata `at`, da `a` a `b`, con le aperture centrate in `gaps`. */
export interface Wall {
  axis: 'u' | 'v';
  at: number;
  a: number;
  b: number;
  gaps?: number[];
}
export interface Room {
  kind: RoomKind;
  /** fatta apposta per la mania di chi ci abita: muri, pavimento e mobili suoi (temi.ts) */
  theme?: Theme;
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}
/** un punto con il verso del mobile che ci sta */
export interface Mark {
  at: P2;
  face?: Face;
  y?: number;
}

/** quello che serve ad arredare: i mobili si mettono dal centro, `face` è dove guarda il davanti */
export interface Decor {
  put(id: string, u: number, v: number, face: Face, o?: AssetOpts, y?: number): void;
  spot(u: number, y: number, v: number, kind: SpotKind, face?: Face): void;
  rnd(): number;
  pick<T>(a: readonly T[]): T;
  legno: { colors: { legno: RGB } };
  stoffa(): { colors: { stoffa: RGB } };
  tappeto(): { colors: { a: RGB; b: RGB; c: RGB } };
  letto(): AssetOpts;
  /** lampada al soffitto: a volte accesa (lì sotto ti vedono meglio) */
  lampada(u: number, v: number, chance: number): void;
}

export interface Plan {
  name: string;
  walls: Wall[];
  rooms: Room[];
  /** blocchi pieni (il bagno chiuso): u0, u1, v0, v1, e la porta finta: u, v, verso */
  solids?: { box: [number, number, number, number]; door?: [number, number, Face] }[];
  /** finestre davanti e dietro */
  windows: { front: number[]; back: number[] };
  route: P2[];
  /** il giro si chiude ad anello (se no va avanti e indietro) */
  loop: boolean;
  bed: Mark;
  sofa: Mark;
  dog: P2;
  /** passaggi da lasciare liberi dai mobili messi a caso */
  keep?: P2[];
  /** mina e tagliola: in mezzo al passaggio, ma con lo spazio per girarci attorno */
  mine: P2;
  snare: P2;
  /** dove stanno i posti chiusi (chi c'è davvero lo decide la notte), con la schiena al muro */
  secrets: Record<SecretKind, Mark>;
  /** armadio in cui ci si nasconde */
  hide: Mark;
  /** telefono al muro: in fondo alla casa, mai vicino all'ingresso */
  phone: Mark;
  furnish(d: Decor): void;
}

const OUTER = 6.75;
const FRONT = 5.75;
const BACK = -5.75;

/** due stanze: soggiorno con l'angolo cucina davanti, camera dietro */
const classica: Plan = {
  name: 'classica',
  walls: [{ axis: 'u', at: 0.6, a: 0.25, b: OUTER, gaps: [1.65] }],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: 0.66, v1: FRONT },
    { kind: 'camera', u0: 0.25, u1: OUTER, v0: BACK, v1: 0.54 },
  ],
  windows: { front: [2.0, 5.0], back: [2.0] },
  route: [
    [2.6, 4.9],
    [1.95, 3.3],
    [1.65, 1.6],
    [1.65, -0.4],
    [2.6, -2.0],
    [5.4, -2.2],
    [2.6, -2.0],
    [2.2, -3.8],
  ],
  loop: false,
  bed: { at: [4.5, -4.7], face: 'v+' },
  sofa: { at: [4.4, 5.3], face: 'v-' },
  dog: [3.2, 2.2],
  mine: [2.1, -2.3],
  snare: [2.5, 3.5],
  secrets: {
    cassaforte: { at: [0.5, -5.4], face: 'u+' },
    baule: { at: [5.6, 0.29], face: 'v-' },
    vetrina: { at: [6.55, -4.35], face: 'u-' },
    tubi: { at: [6.69, 4.85], face: 'u-' },
  },
  hide: { at: [6.45, -1.0], face: 'u-' },
  phone: { at: [2.6, 0.665], face: 'v+' },
  keep: [[6.0, 4.35]],
  furnish(d) {
    const living = d.pick(['parete', 'libri', 'piano'] as const);
    if (living === 'parete') {
      d.put('parete-attrezzata', 6.5, 2.6, 'u-', d.legno);
      d.spot(6.5, 0.86, 2.6, 'surface', 'u-');
      d.spot(6.5, 1.57, 2.3, 'surface', 'u-');
      d.spot(6.5, 0.82, 3.7, 'surface', 'u-');
    } else if (living === 'libri') {
      for (const v of [1.75, 2.7]) {
        d.put('libreria', 6.6, v, 'u-', { ...d.legno, rnd: d.rnd });
        d.spot(6.6, 1.9, v, 'surface', 'u-');
      }
      d.put('orologio-pendolo', 6.6, 3.75, 'u-', d.legno);
    } else {
      d.put('pianoforte', 6.45, 2.5, 'u-', d.legno);
      for (const v of [2.2, 2.8]) d.spot(6.57, 1.25, v, 'surface', 'u-');
      d.put('sgabello', 5.8, 2.5, 'u-');
    }
    d.put('divano', 4.4, 5.3, 'v-', d.stoffa());
    d.spot(4.9, 0.53, 5.25, 'surface');
    d.put('tappeto', 4.3, 3.3, 'v-', d.tappeto());
    d.put('tavolino', 4.35, 3.65, 'v-', d.legno);
    d.spot(4.35, 0.47, 3.65, 'surface');
    d.put('mobile-tv', 4.3, 1.0, 'v+', d.legno);
    d.spot(4.3, 0.6, 1.0, 'tv');
    d.spot(4.3, 1.6, 0.68, 'carpet');
    d.put('lampadario', 4.3, 2.6, 'v+', undefined, 2.55);
    d.put('frigo', 0.6, 1.03, 'u+');
    d.spot(0.6, 1.72, 1.03, 'surface');
    d.put('fornello', 0.58, 1.75, 'u+');
    d.put('tavolo-cucina', 0.8, 2.75, 'u+');
    d.spot(0.8, 0.77, 2.75, 'surface');
    d.put('sgabello', 0.8, 3.5, 'u+');
    d.put('attaccapanni', 0.45, 4.1, 'u+', { ...d.legno });
    d.lampada(1.6, 2.7, 0.35);
    d.put('letto', 4.5, -4.7, 'v+', d.letto());
    d.put('comodino', 6.05, -5.4, 'v+', d.legno);
    d.spot(6.05, 0.55, -5.4, 'surface');
    d.put('armadio', 6.42, -1.0, 'u-', d.legno);
    d.put('cassettiera', 0.55, -3.95, 'u+', d.legno);
    d.spot(0.55, 0.98, -3.6, 'surface', 'u+');
    d.put('macchina-cucire', 2.4, -5.4, 'v+', d.legno);
    d.spot(2.4, 0.75, -5.4, 'surface');
    d.spot(6.1, 0.02, -3.2, 'floor');
    d.spot(5.6, 0.02, 1.2, 'floor');
    d.put('tappeto-parete', 4.5, -5.745, 'v+', d.tappeto());
    d.lampada(3.2, -2.2, 0.2);
  },
};

/** un corridoio lungo e stretto, le stanze in fila su un lato; cucina e soggiorno comunicano */
const corridoio: Plan = {
  name: 'corridoio',
  walls: [
    { axis: 'v', at: 1.75, a: BACK, b: FRONT, gaps: [2.6, -0.6, -3.0] },
    { axis: 'u', at: 1.1, a: 1.75, b: OUTER, gaps: [3.0] },
    { axis: 'u', at: -1.9, a: 1.75, b: OUTER },
  ],
  rooms: [
    { kind: 'corridoio', u0: 0.25, u1: 1.69, v0: BACK, v1: FRONT },
    { kind: 'soggiorno', u0: 1.81, u1: OUTER, v0: 1.16, v1: FRONT },
    { kind: 'cucina', u0: 1.81, u1: OUTER, v0: -1.84, v1: 1.04 },
    { kind: 'camera', u0: 1.81, u1: OUTER, v0: BACK, v1: -1.96 },
  ],
  windows: { front: [4.6], back: [5.7] },
  route: [
    [1.2, 4.0],
    [1.2, 2.6],
    [3.0, 2.5],
    [3.0, 1.1],
    [3.0, -0.1],
    [2.5, -0.6],
    [1.2, -0.6],
    [1.2, -3.0],
    [2.8, -3.0],
    [4.0, -2.9],
  ],
  loop: false,
  bed: { at: [5.7, -4.4], face: 'u-' },
  sofa: { at: [4.4, 5.3], face: 'v-' },
  dog: [3.8, 2.6],
  mine: [3.2, 0.5],
  snare: [0.8, -0.7],
  secrets: {
    cassaforte: { at: [5.7, 0.78], face: 'v-' },
    baule: { at: [1.0, -5.5], face: 'v+' },
    vetrina: { at: [5.97, -2.15], face: 'v-' },
    tubi: { at: [6.3, 5.69], face: 'v-' },
  },
  hide: { at: [3.06, -5.42], face: 'v+' },
  phone: { at: [0.275, -2.2], face: 'u+' },
  // in fondo al corridoio, fra la cassettiera e il muro, si passa per arrivare al baule
  keep: [[1.3, -4.4]],
  furnish(d) {
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    d.put('specchiera-ingresso', 0.44, 3.0, 'u+', d.legno);
    d.put('scarpiera', 0.42, 1.5, 'u+', d.legno);
    d.spot(0.42, 0.5, 1.5, 'surface', 'u+');
    d.put('cassettiera', 0.55, -4.45, 'u+', d.legno);
    d.spot(0.55, 0.93, -4.15, 'surface', 'u+');
    d.lampada(0.95, 0.6, 0.45);
    d.put('tappeto', 4.7, 3.7, 'v-', d.tappeto());
    d.put('divano', 4.4, 5.3, 'v-', d.stoffa());
    d.spot(4.9, 0.53, 5.25, 'surface');
    d.put('tavolino', 4.6, 4.2, 'v-', d.legno);
    d.spot(4.6, 0.47, 4.2, 'surface');
    d.put('mobile-tv', 5.1, 1.47, 'v+', d.legno);
    d.spot(5.1, 0.6, 1.47, 'tv');
    d.put('parete-attrezzata', 6.5, 2.85, 'u-', d.legno);
    d.spot(6.5, 0.86, 2.85, 'surface', 'u-');
    d.spot(6.5, 1.57, 2.55, 'surface', 'u-');
    d.put('poltrona', 2.4, 4.9, 'u+', d.stoffa());
    d.spot(1.83, 1.6, 4.6, 'carpet', 'u+');
    d.put('lampadario', 4.4, 3.4, 'v+', undefined, 2.55);
    d.put('frigo', 6.4, 0.65, 'u-');
    d.spot(6.4, 1.72, 0.65, 'surface', 'u-');
    d.put('fornello', 6.42, -0.15, 'u-');
    d.put('lavello', 6.42, -1.15, 'u-');
    d.put('pensile', 6.56, -1.15, 'u-');
    d.put('tavolo-cucina', 4.4, -1.2, 'v+');
    d.spot(4.4, 0.77, -1.2, 'surface');
    for (const u of [3.6, 5.2]) d.put('sgabello', u, -1.2, 'v+');
    d.spot(4.6, 0.02, 0.6, 'floor');
    d.lampada(4.4, -0.6, 0.3);
    d.put('letto', 5.7, -4.4, 'u-', d.letto());
    d.put('comodino', 6.45, -2.95, 'u-', d.legno);
    d.spot(6.45, 0.55, -2.95, 'surface', 'u-');
    d.put('armadio', 3.06, -5.42, 'v+', d.legno);
    d.put('macchina-cucire', 5.0, -2.28, 'v-', d.legno);
    d.spot(5.0, 0.75, -2.28, 'surface');
    d.spot(4.2, 0.02, -4.0, 'floor');
  },
};

/** quattro stanze attorno al bagno: si gira in tondo, e ci si può sempre scappare dall'altra parte */
const anello: Plan = {
  name: 'anello',
  walls: [
    { axis: 'u', at: 1.6, a: 0.25, b: 2.6, gaps: [2.0] },
    { axis: 'u', at: 1.6, a: 4.4, b: OUTER, gaps: [5.0] },
    { axis: 'u', at: -1.2, a: 0.25, b: 2.6, gaps: [1.9] },
    { axis: 'u', at: -1.2, a: 4.4, b: OUTER, gaps: [5.0] },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: 1.66, v1: FRONT },
    { kind: 'cucina', u0: 0.25, u1: 2.6, v0: -1.14, v1: 1.54 },
    { kind: 'studio', u0: 4.4, u1: OUTER, v0: -1.14, v1: 1.54 },
    { kind: 'camera', u0: 0.25, u1: OUTER, v0: BACK, v1: -1.26 },
  ],
  solids: [{ box: [2.6, 4.4, -1.26, 1.66], door: [4.4, 0.1, 'u+'] }],
  windows: { front: [2.0, 5.0], back: [1.2, 5.5] },
  route: [
    [1.6, 3.0],
    [2.0, 1.6],
    [1.9, 0.2],
    [1.9, -1.2],
    [1.9, -2.4],
    [3.5, -2.8],
    [5.0, -2.4],
    [5.0, -1.2],
    [5.0, 1.6],
    [5.0, 2.9],
  ],
  loop: true,
  bed: { at: [3.2, -4.7], face: 'v+' },
  sofa: { at: [3.7, 5.3], face: 'v-' },
  dog: [5.5, 2.4],
  mine: [3.9, -2.7],
  snare: [2.0, 2.6],
  secrets: {
    cassaforte: { at: [0.5, -5.42], face: 'u+' },
    baule: { at: [5.63, -5.5], face: 'v+' },
    vetrina: { at: [6.55, -2.15], face: 'u-' },
    tubi: { at: [0.31, -3.3], face: 'u+' },
  },
  hide: { at: [6.42, -4.1], face: 'u-' },
  phone: { at: [4.405, 1.1], face: 'u+' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 4.1, 'u+', d.legno);
    d.put('orologio-pendolo', 0.42, 3.2, 'u+', d.legno);
    d.put('tappeto', 3.6, 3.9, 'v-', d.tappeto());
    d.put('divano', 3.7, 5.3, 'v-', d.stoffa());
    d.spot(4.2, 0.53, 5.25, 'surface');
    d.put('tavolino', 3.7, 4.2, 'v-', d.legno);
    d.spot(3.7, 0.47, 4.2, 'surface');
    d.put('mobile-tv', 3.5, 1.96, 'v+', d.legno);
    d.spot(3.5, 0.6, 1.96, 'tv');
    d.spot(3.5, 1.6, 1.68, 'carpet');
    d.put('parete-attrezzata', 6.5, 4.0, 'u-', d.legno);
    d.spot(6.5, 0.86, 4.0, 'surface', 'u-');
    d.spot(6.5, 0.82, 5.0, 'surface', 'u-');
    d.put('lampadario', 3.6, 3.6, 'v+', undefined, 2.55);
    d.put('fornello', 0.58, 1.15, 'u+');
    d.put('lavello', 0.58, 0.25, 'u+');
    d.put('pensile', 0.44, 0.25, 'u+');
    d.put('frigo', 0.6, -0.7, 'u+');
    d.spot(0.6, 1.72, -0.7, 'surface', 'u+');
    d.lampada(1.5, 0.4, 0.35);
    d.put('scrivania', 6.4, 0.0, 'u-', d.legno);
    d.spot(6.4, 0.76, 0.0, 'surface', 'u-');
    d.put('sedia', 5.85, 0.0, 'u+', d.legno);
    d.put('libreria', 6.57, 1.05, 'u-', { ...d.legno, rnd: d.rnd });
    d.spot(6.57, 1.9, 1.05, 'surface', 'u-');
    d.spot(5.9, 0.02, -0.75, 'floor');
    d.put('letto', 3.2, -4.7, 'v+', d.letto());
    d.put('comodino', 4.7, -5.4, 'v+', d.legno);
    d.spot(4.7, 0.55, -5.4, 'surface');
    d.put('armadio', 6.42, -4.1, 'u-', d.legno);
    d.put('cassettiera', 0.55, -4.4, 'u+', d.legno);
    d.spot(0.55, 0.93, -4.1, 'surface', 'u+');
    d.spot(1.6, 0.02, -5.2, 'floor');
    d.put('tappeto-parete', 3.2, -5.745, 'v+', d.tappeto());
    d.lampada(3.5, -2.4, 0.25);
  },
};

/** una stanza sola con l'alcova del letto dietro mezzo muro, cucina in fondo, bagno chiuso */
const monolocale: Plan = {
  name: 'monolocale',
  walls: [
    { axis: 'u', at: 1.2, a: 3.0, b: OUTER },
    { axis: 'u', at: -2.2, a: 0.25, b: 3.6, gaps: [1.5] },
  ],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: 1.2, v1: FRONT },
    { kind: 'camera', u0: 0.25, u1: OUTER, v0: -2.14, v1: 1.2 },
    { kind: 'cucina', u0: 0.25, u1: 3.6, v0: BACK, v1: -2.26 },
  ],
  solids: [{ box: [3.6, OUTER, BACK, -2.2], door: [4.9, -2.2, 'v+'] }],
  windows: { front: [1.9, 5.0], back: [2.0] },
  route: [
    [2.6, 4.4],
    [2.3, 2.6],
    [2.3, 0.4],
    [3.6, -0.6],
    [2.0, -1.2],
    [1.5, -2.2],
    [1.7, -3.6],
    [2.2, -4.6],
  ],
  loop: false,
  bed: { at: [5.7, -0.78], face: 'u-' },
  sofa: { at: [4.9, 1.68], face: 'v+' },
  dog: [3.0, 3.4],
  mine: [2.7, 0.6],
  snare: [2.9, 4.6],
  secrets: {
    cassaforte: { at: [3.35, -3.5], face: 'u-' },
    baule: { at: [0.5, 1.14], face: 'u+' },
    vetrina: { at: [6.55, 2.7], face: 'u-' },
    tubi: { at: [6.3, 5.69], face: 'v-' },
  },
  hide: { at: [0.58, -0.5], face: 'u+' },
  phone: { at: [3.5, 1.135], face: 'v-' },
  furnish(d) {
    d.put('attaccapanni', 0.45, 4.1, 'u+', d.legno);
    d.put('tavolo-cucina', 0.8, 2.6, 'u+');
    d.spot(0.8, 0.77, 2.6, 'surface', 'u+');
    for (const v of [1.85, 3.35]) d.put('sgabello', 0.8, v, 'u+');
    d.put('tappeto', 4.9, 3.5, 'v-', d.tappeto());
    d.put('divano', 4.9, 1.68, 'v+', d.stoffa());
    d.spot(5.4, 0.53, 1.73, 'surface');
    d.put('tavolino', 4.65, 3.1, 'v-', d.legno);
    d.spot(4.65, 0.47, 3.1, 'surface');
    d.put('mobile-tv', 4.6, 5.42, 'v-', d.legno);
    d.spot(4.6, 0.6, 5.42, 'tv');
    d.spot(4.9, 1.6, 1.28, 'carpet');
    d.put('pianoforte', 6.45, 4.15, 'u-', d.legno);
    d.spot(6.57, 1.25, 3.95, 'surface', 'u-');
    d.lampada(2.4, 3.4, 0.4);
    d.put('letto', 5.7, -0.78, 'u-', d.letto());
    d.put('comodino', 6.45, 0.85, 'u-', d.legno);
    d.spot(6.45, 0.55, 0.85, 'surface', 'u-');
    d.put('armadio', 0.58, -0.5, 'u+', d.legno);
    d.put('cassettiera', 2.9, -1.83, 'v+', d.legno);
    d.spot(2.6, 0.93, -1.83, 'surface');
    d.spot(4.2, 0.02, 0.8, 'floor');
    d.put('frigo', 3.25, -2.65, 'u-');
    d.spot(3.25, 1.72, -2.65, 'surface', 'u-');
    d.put('fornello', 0.58, -3.9, 'u+');
    d.put('lavello', 0.58, -4.85, 'u+');
    d.put('pensile', 0.44, -4.85, 'u+');
    d.put('lavatrice', 3.25, -5.4, 'u-');
    d.put('bombola', 0.5, -3.3, 'u+');
    d.spot(2.9, 0.02, -4.2, 'floor');
    d.lampada(1.9, -3.8, 0.3);
  },
};

/** la casa dell'accumulatore: pile di roba fino al petto o al soffitto, si passa a serpentina */
const accumulatore: Plan = {
  name: 'accumulatore',
  walls: [{ axis: 'u', at: -0.9, a: 0.25, b: OUTER, gaps: [5.6] }],
  rooms: [
    { kind: 'soggiorno', u0: 0.25, u1: OUTER, v0: 2.9, v1: FRONT },
    { kind: 'corridoio', u0: 0.25, u1: OUTER, v0: 1.0, v1: 2.9 },
    { kind: 'cucina', u0: 0.25, u1: OUTER, v0: -0.84, v1: 1.0 },
    { kind: 'camera', u0: 0.25, u1: OUTER, v0: BACK, v1: -0.96 },
  ],
  windows: { front: [2.0, 5.0], back: [4.6] },
  route: [
    [2.2, 4.1],
    [5.8, 4.1],
    [5.8, 1.95],
    [1.1, 1.95],
    [1.1, 0.3],
    [5.6, 0.2],
    [5.6, -2.3],
    [3.4, -2.7],
    [2.2, -2.7],
  ],
  loop: false,
  bed: { at: [2.2, -4.72], face: 'v+' },
  sofa: { at: [3.6, 5.3], face: 'v-' },
  dog: [4.2, 1.95],
  // fra il letto e il muro non ci si mette niente: in fondo non ci si arriverebbe
  keep: [
    [0.6, -4.1],
    [0.6, -4.8],
    [0.6, -5.4],
  ],
  mine: [5.1, 4.4],
  snare: [2.6, -2.6],
  secrets: {
    cassaforte: { at: [4.4, -1.21], face: 'v-' },
    baule: { at: [3.2, -1.21], face: 'v-' },
    vetrina: { at: [1.5, -1.16], face: 'v-' },
    tubi: { at: [4.2, -5.69], face: 'v+' },
  },
  hide: { at: [0.58, -2.5], face: 'u+' },
  phone: { at: [4.6, -0.835], face: 'v+' },
  furnish(d) {
    // le pile: alte dove coprono chi sta in piedi, basse dove copre solo chi sta accucciato
    for (let i = 0; i < 4; i++)
      d.put('pila-roba', 0.8 + i * 1.1, 2.9, 'v+', {
        variant: i === 2 ? 'bassa' : 'alta',
        rnd: d.rnd,
      });
    for (let i = 0; i < 4; i++)
      d.put('pila-roba', 6.2 - i * 1.1, 1.0, 'v-', {
        variant: i % 2 ? 'bassa' : 'alta',
        rnd: d.rnd,
      });
    d.spot(3.0, 1.05, 2.9, 'surface');
    d.spot(5.1, 1.05, 1.0, 'surface');
    d.spot(2.9, 1.05, 1.0, 'surface');
    d.put('attaccapanni', 0.45, 3.9, 'u+', d.legno);
    d.put('divano', 3.6, 5.3, 'v-', d.stoffa());
    d.spot(4.1, 0.53, 5.25, 'surface');
    d.put('mobile-tv', 6.43, 5.0, 'u-', d.legno);
    d.spot(6.43, 0.6, 5.0, 'tv', 'u-');
    d.spot(0.29, 1.6, 1.95, 'carpet', 'u+');
    d.put('fornello', 0.58, -0.5, 'u+');
    d.put('lavello', 2.2, -0.53, 'v+');
    d.put('pensile', 2.2, -0.66, 'v+');
    d.put('frigo', 3.2, -0.5, 'v+');
    d.spot(3.2, 1.72, -0.5, 'surface');
    d.spot(4.3, 0.02, -0.5, 'floor');
    d.lampada(3.4, 0.2, 0.35);
    d.put('letto', 2.2, -4.72, 'v+', d.letto());
    d.put('comodino', 3.58, -5.4, 'v+', d.legno);
    d.spot(3.58, 0.55, -5.4, 'surface');
    d.put('armadio', 0.58, -2.5, 'u+', d.legno);
    d.put('cassettiera', 6.45, -3.6, 'u-', d.legno);
    d.spot(6.45, 0.93, -3.3, 'surface', 'u-');
    d.put('pila-roba', 4.9, -4.9, 'v+', { variant: 'alta', rnd: d.rnd });
    d.put('pila-roba', 6.1, -5.35, 'v+', { variant: 'bassa', rnd: d.rnd });
    d.spot(4.4, 0.02, -3.9, 'floor');
  },
};

export const PLANS: Plan[] = [
  classica,
  trilocale,
  corridoio,
  famiglia,
  anello,
  officina,
  monolocale,
  kommunalka,
  accumulatore,
  trenino,
  // le dieci nuove della lista di fred
  ...PLANS3,
  // le sei con la stanza a tema
  ...PLANS4,
];

/**
 * Il balcone in cui si esce davvero: solo certe case (circa tre su quattro fra quelle che possono averlo),
 * sempre le stesse. Dà la u della portafinestra, al posto della finestra vicino all'ingresso; null = niente balcone.
 */
export function balconyOf(aptId: string): number | null {
  const floor = Number(aptId.split('-')[1]);
  const u = planOf(aptId).windows.front.find((w) => w < 2.5);
  if (!floor || u === undefined) return null;
  return hashSeed(CITY_SEED, aptId + '/balcone') % 100 < 75 ? u : null;
}
/** mezza portafinestra, mezzo balcone, quanto sporge, ringhiera (m) */
export const BALCONY = { door: 0.48, half: 1.3, depth: 1.4, rail: 1.0 };

/** La pianta di una casa: sul pianerottolo e fra un piano e l'altro sono sempre diverse. */
export function planOf(aptId: string): Plan {
  const [, b, f, s] = /^a(\d+)-(\d+)-([LR])$/.exec(aptId)!;
  // più piante che case in un palazzo di cinque piani: non se ne ripete nessuna
  return PLANS[(Number(f) * 2 + (s === 'R' ? 1 : 0) + Number(b) * 3) % PLANS.length]!;
}
