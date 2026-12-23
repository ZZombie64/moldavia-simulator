import * as THREE from 'three';
import { GARAGE_AT } from '@game/shared';

// Dove sta ogni cosa nel garage: l'unico posto in cui si scrivono queste misure. Coordinate locali: origine al
// centro del palazzo, x verso est, z verso sud (il cortile). Dentro si va da x -29.7 a -21.3 e da z -5.7 a 5.7; il
// portone è a x -25.5. Da tenere libero: il corridoio della macchina, x da -27.1 a -23.9, dal ponte al portone.

type P3 = [number, number, number];

export const toWorld = (x: number, y: number, z: number) =>
  new THREE.Vector3(GARAGE_AT.x + x, y, GARAGE_AT.z + z);

/** dove si compare, alle spalle del ponte lato portone */
export const SPAWNS: [number, number][] = [
  [-27, 2.6],
  [-25.5, 2.6],
  [-24, 2.6],
  [-26.3, 4],
  [-24.7, 4],
];

/** quello che si guarda per usarlo */
export const POINTS = {
  stash: [-28.3, 1.0, -5.2],
  board: [-29.6, 1.5, 0],
  boardCenter: [-29.57, 1.6, 0],
  shop: [-22.6, 1.05, 0],
  wardrobe: [-28.8, 1.2, -3.3],
  /** colonnina del ponte */
  lift: [-27.35, 1.05, 0.9],
  /** pulsantiera della saracinesca, dentro e fuori */
  shutterIn: [-23.45, 1.35, 5.66],
  shutterOut: [-23.45, 1.35, 6.06],
  lightSwitch: [-27.55, 1.35, 5.66],
  radio: [-29.3, 1.85, 5.2],
  /** la bacheca dei trofei (client/src/garage/trophyBoard.ts): parete est, fra i cavi e il bancone dello Zio Tolea */
  trophyWall: [-21.32, 0, -2.4],
  trophies: [-21.4, 1.56, -2.4],
  /** la lavagna del colpo in banca (garage/heistBoard.ts): parete est, verso il portone */
  heistWall: [-21.33, 1.0, 4.2],
  heist: [-21.45, 1.75, 4.2],
  /** Persian, il gatto dello Zio Tolea, sul bancone (garage/persian.ts) */
  persian: [-22.6, 1.045, -1.0],
} satisfies Record<string, P3>;

/** il buco nel solaio sopra il ponte: ci sale la macchina */
export const LIFT_WELL = { x0: -27.5, x1: -23.5, z0: -4.3, z1: 1.1, top: 3.4 };

/** lampade comandate dall'interruttore */
export const GARAGE_LAMPS: {
  id: 'neon' | 'lampadina-filo';
  at: P3;
  power: number;
  range: number;
}[] = [
  { id: 'neon', at: [-26.5, 3.36, -1.6], power: 1.2, range: 9 },
  { id: 'neon', at: [-24.5, 3.36, -1.6], power: 1.2, range: 9 },
  { id: 'lampadina-filo', at: [-22.9, 2.45, 0.4], power: 1.2, range: 7 },
  { id: 'lampadina-filo', at: [-28.2, 2.45, 3.6], power: 1.3, range: 7 },
];
