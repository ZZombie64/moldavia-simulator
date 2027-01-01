import * as THREE from 'three';
import { GARAGE_AT, type GarageLevel } from '@game/shared';

// Dove sta ogni cosa nel garage: l'unico posto in cui si scrivono queste misure. Coordinate locali: origine al centro del
// palazzo, x verso est, z verso sud (il cortile). I garage sono tre [deciso da Phil, 25 dicembre]: il box basso e stretto
// da cui si parte, l'officina, e quello grande, che si allarga a est buttando giù il muro. Portone (x -25.5) e ponte
// stanno fermi: cambiano i muri, il soffitto e l'arredo. Da tenere libero: il corridoio della macchina, x da -27.1 a
// -23.9, dal ponte al portone.

type P3 = [number, number, number];

export const toWorld = (x: number, y: number, z: number) =>
  new THREE.Vector3(GARAGE_AT.x + x, y, GARAGE_AT.z + z);

/** verso di un mobile: da che parte guarda il suo davanti */
export const EAST = 0;
export const WEST = Math.PI;
export const SOUTH = -Math.PI / 2;
export const NORTH = Math.PI / 2;

/** dove si compare, alle spalle del ponte lato portone: libero in tutti e tre */
export const SPAWNS: [number, number][] = [
  [-27, 2.6],
  [-25.5, 2.6],
  [-24, 2.6],
  [-26.3, 4],
  [-24.7, 4],
];

/** il vuoto lasciato nel palazzo (city/base.ts): quanto serve al garage grande. Lo riempie shell.ts */
export const HOLLOW = { x0: -29.7, x1: -10.6, z0: -5.7, z1: 5.7, top: 3.4 };

/** il buco nel solaio sopra il ponte: ci sale la macchina */
export const LIFT_WELL = { x0: -27.5, x1: -23.5, z0: -4.3, z1: 1.1 };

/** quello che si guarda per usarlo, e i mobili che ci stanno sotto */
interface Spots {
  stash: P3;
  /** lo scaffale della roba pesante (depot.ts) */
  depot: P3;
  board: P3;
  boardCenter: P3;
  shop: P3;
  wardrobe: P3;
  /** colonnina del ponte */
  lift: P3;
  /** pulsantiera della saracinesca, dentro e fuori */
  shutterIn: P3;
  shutterOut: P3;
  lightSwitch: P3;
  radio: P3;
  /** la bacheca dei trofei (garage/trophyBoard.ts) */
  trophyWall: P3;
  trophies: P3;
  /** la lavagna del colpo in banca (garage/heistBoard.ts), e sul bancone il samovar d'oro */
  heistWall: P3;
  heist: P3;
  samovar: P3;
  /** Persian, il gatto dello Zio Tolea, sul bancone (garage/persian.ts) */
  persian: P3;
  /** lo Zio Tolea, dietro al bancone */
  tolea: P3;
  /** il foglio della quota, al muro (garage/quotaSheet.ts) */
  quota: P3;
}
export interface Lamp {
  id: 'neon' | 'lampadina-filo';
  at: P3;
  power: number;
  range: number;
}
export interface GaragePlan {
  /** i muri dentro: il lato del portone è a z 5.7 per tutti */
  room: { x0: number; x1: number; z0: number; ceil: number };
  at: Spots;
  /** da che parte guardano il bancone (col gatto e il samovar), i trofei, la lavagna del colpo, il foglio della quota e la stash */
  yaw: { counter: number; trophies: number; heist: number; quota: number; depot: number };
  /** lampade comandate dall'interruttore */
  lamps: Lamp[];
  /** i posti dei mezzi che non si stanno usando: centro e lunghezza lungo z, muso verso il portone */
  bays: [x: number, z: number][];
}

const DOOR_SIDE = {
  lift: [-27.35, 1.05, 0.9],
  shutterOut: [-23.45, 1.35, 6.06],
} satisfies Partial<Spots>;

export const GARAGES: Record<GarageLevel, GaragePlan> = {
  // il box: ci stanno la macchina, un materasso e lo Zio Tolea nell'angolo
  1: {
    room: { x0: -28.9, x1: -22.3, z0: -5.3, ceil: 2.4 },
    at: {
      ...DOOR_SIDE,
      stash: [-27.55, 1.0, -4.8],
      depot: [-22.7, 0.5, -2.85],
      board: [-28.8, 1.3, 0],
      boardCenter: [-28.77, 1.4, 0],
      wardrobe: [-28.0, 1.2, -2.75],
      shutterIn: [-27.45, 1.35, 5.66],
      lightSwitch: [-27.95, 1.35, 5.66],
      radio: [-28.55, 0.75, 4.85],
      shop: [-23.3, 1.05, 3.95],
      tolea: [-23.3, 0, 4.75],
      quota: [-22.72, 1.72, 5.65],
      persian: [-22.72, 1.045, 3.95],
      samovar: [-23.6, 1.045, 3.95],
      trophyWall: [-22.32, 0, -0.25],
      trophies: [-22.4, 1.56, -0.25],
      heistWall: [-22.33, 0.55, 1.75],
      heist: [-22.45, 1.3, 1.75],
    },
    yaw: { counter: NORTH, trophies: WEST, heist: WEST, quota: NORTH, depot: WEST },
    lamps: [
      { id: 'lampadina-filo', at: [-25.5, 3.23, -1.6], power: 1.5, range: 8 },
      { id: 'lampadina-filo', at: [-24.9, 2.23, 2.7], power: 1.1, range: 7 },
    ],
    bays: [],
  },
  // l'officina: grande com'è sempre stata, rimessa a posto
  2: {
    room: { x0: -29.7, x1: -21.3, z0: -5.7, ceil: 2.75 },
    at: {
      ...DOOR_SIDE,
      stash: [-28.3, 1.0, -5.2],
      depot: [-22.8, 1.0, -5.32],
      board: [-29.6, 1.5, 0],
      boardCenter: [-29.57, 1.6, 0],
      wardrobe: [-28.8, 1.2, -3.3],
      shutterIn: [-23.45, 1.35, 5.66],
      lightSwitch: [-27.55, 1.35, 5.66],
      radio: [-29.3, 1.85, 5.2],
      shop: [-22.6, 1.05, 0],
      tolea: [-21.8, 0, 0],
      quota: [-21.37, 1.72, 1.35],
      persian: [-22.6, 1.045, -1.0],
      samovar: [-22.6, 1.045, 0.95],
      trophyWall: [-21.32, 0, -2.6],
      trophies: [-21.4, 1.56, -2.6],
      heistWall: [-21.33, 1.0, 4.2],
      heist: [-21.45, 1.75, 4.2],
    },
    yaw: { counter: WEST, trophies: WEST, heist: WEST, quota: WEST, depot: SOUTH },
    lamps: [
      { id: 'neon', at: [-26.5, 3.36, -1.6], power: 1.2, range: 9 },
      { id: 'neon', at: [-24.5, 3.36, -1.6], power: 1.2, range: 9 },
      { id: 'neon', at: [-25.5, 2.73, 3.6], power: 1.0, range: 8 },
      { id: 'lampadina-filo', at: [-22.9, 2.58, 0.4], power: 1.1, range: 7 },
    ],
    bays: [],
  },
  // il capannone: il muro a est è giù. Officina, posti per i mezzi, il banco dello Zio Tolea, e in fondo si sta comodi
  3: {
    room: { x0: -29.7, x1: -10.6, z0: -5.7, ceil: 3.4 },
    at: {
      ...DOOR_SIDE,
      stash: [-28.3, 1.0, -5.2],
      depot: [-22.8, 1.0, -5.32],
      board: [-29.6, 1.5, 0],
      boardCenter: [-29.57, 1.6, 0],
      wardrobe: [-28.8, 1.2, -3.3],
      shutterIn: [-23.45, 1.35, 5.66],
      lightSwitch: [-27.55, 1.35, 5.66],
      radio: [-11.0, 1.85, 5.2],
      shop: [-17.9, 1.05, 3.3],
      tolea: [-17.9, 0, 4.1],
      quota: [-20.05, 1.95, 5.62],
      persian: [-16.9, 1.045, 3.3],
      samovar: [-18.85, 1.045, 3.3],
      trophyWall: [-14.7, 0, 5.68],
      trophies: [-14.7, 1.56, 5.6],
      heistWall: [-21.65, 1.0, 5.67],
      heist: [-21.65, 1.75, 5.55],
    },
    yaw: { counter: NORTH, trophies: NORTH, heist: NORTH, quota: NORTH, depot: SOUTH },
    lamps: [
      { id: 'neon', at: [-26.5, 3.38, -1.6], power: 1.2, range: 10 },
      { id: 'neon', at: [-24.5, 3.38, 2.6], power: 1.1, range: 10 },
      { id: 'neon', at: [-19.4, 3.38, -2.2], power: 1.1, range: 9 },
      { id: 'neon', at: [-16.2, 3.38, -2.2], power: 1.1, range: 9 },
      { id: 'lampadina-filo', at: [-19.2, 3.2, 2.5], power: 1.3, range: 8 },
      { id: 'lampadina-filo', at: [-12.85, 3.2, -3.05], power: 1.3, range: 7 },
      { id: 'lampadina-filo', at: [-12.6, 3.2, 2.7], power: 1.2, range: 8 },
    ],
    bays: [
      [-19.4, -2.75],
      [-16.2, -2.75],
    ],
  },
};

/**
 * I punti del garage di adesso, nel mondo. Sono sempre gli stessi vettori: quando il garage cresce cambiano posto loro,
 * e chi li tiene in mano (la mira, la guida, i comandi) non se ne accorge
 */
export const SPOT = Object.fromEntries(
  Object.entries(GARAGES[1].at).map(([k, p]) => [k, toWorld(...(p as P3))]),
) as Record<keyof Spots, THREE.Vector3>;

/**
 * Dove ci si siede: il divano (due posti: in mezzo manca il cuscino) e la poltrona, girata verso il televisore. Il loro
 * davanti è +x, girato di `yaw`
 */
export const COUCHES: Record<
  GarageLevel,
  [kind: 'divano' | 'poltrona', x: number, z: number, yaw: number][]
> = {
  1: [],
  2: [['divano', -29.2, 3.4, EAST]],
  3: [
    ['divano', -14.0, 2.6, EAST],
    ['poltrona', -12.7, 4.4, 0.85],
  ],
};
export interface CouchSeat {
  /** la posa (characters/sit.ts) e il numero del posto */
  kind: 'divano' | 'poltrona';
  n: number;
  /** il mobile, nel mondo */
  at: THREE.Vector3;
  yaw: number;
  cushion: THREE.Vector3;
  feet: THREE.Vector3;
  eye: THREE.Vector3;
}
const SEATS = Object.fromEntries(
  Object.entries(COUCHES).map(([k, list]) => [
    k,
    list.flatMap(([kind, x, z, yaw]) =>
      (kind === 'divano' ? [-0.5, 0.5] : [0]).map((side, n): CouchSeat => {
        const at = toWorld(x, 0, z);
        const p = (px: number, y: number) =>
          new THREE.Vector3(px, y, side).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(at);
        return { kind, n, at, yaw, cushion: p(0, 0.5), feet: p(0.05, 0.05), eye: p(0.02, 1.36) };
      }),
    ),
  ]),
) as unknown as Record<GarageLevel, CouchSeat[]>;
/** i posti del garage di adesso: la stessa lista finché non cambia garage */
export const couchSeats = () => SEATS[level];

let level: GarageLevel = 1;
const followers: ((plan: GaragePlan, level: GarageLevel) => void)[] = [];

/** chiamata subito, e poi ogni volta che il garage cambia: per chi deve spostare un modello o accendere altre luci */
export function onGarage(fn: (plan: GaragePlan, level: GarageLevel) => void) {
  followers.push(fn);
  fn(GARAGES[level], level);
}
/** il garage è diventato un altro: true se è cambiato davvero */
export function setGaragePlan(next: GarageLevel) {
  if (next === level) return false;
  level = next;
  for (const [k, p] of Object.entries(GARAGES[next].at) as [keyof Spots, P3][])
    SPOT[k].copy(toWorld(...p));
  for (const f of followers) f(GARAGES[next], next);
  return true;
}
