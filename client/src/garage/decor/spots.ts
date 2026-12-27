import {
  BILLIARD,
  GARAGE_AT,
  GARAGE_LEVELS,
  LUXURY,
  LUXURY_IDS,
  type GarageLevel,
  type LuxuryId,
} from '@game/shared';
import type { AssetOpts } from '../../assets';
import { EAST, NORTH, SOUTH, WEST } from '../../world/garage/layout';

// Dove stanno gli abbellimenti in ogni garage. Li controlla scripts/controlla-garage.ts (npm run garage).

/** un posto: coordinate di world/garage/layout.ts, e da che parte guarda */
export type Spot = [x: number, y: number, z: number, yaw: number];
interface Piece {
  asset: string;
  /** dove sta in ogni garage in cui c'è */
  at: Partial<Record<GarageLevel, Spot[]>>;
  /** ingombro da fermo, com'è girato lui (davanti +x): mezze misure */
  half?: [number, number, number];
  opts?: AssetOpts;
}

export const PIECES: Record<LuxuryId, Piece> = {
  poster: {
    asset: 'poster-capitana',
    at: {
      1: [[-28.87, 0, 3.6, EAST]],
      2: [[-21.33, 0.6, 0.55, WEST]],
      3: [[-15.3, 0.15, -5.67, SOUTH]],
    },
  },
  quadro: {
    asset: 'luce-quadro',
    at: {
      1: [[-22.33, 0, -2.1, WEST]],
      2: [[-21.33, 0.25, -1.2, WEST]],
      3: [[-13.2, 0.15, 5.67, NORTH]],
    },
  },
  lucine: {
    asset: 'lucine-natale',
    at: {
      1: [
        [-22.34, 2.3, -1.25, WEST],
        [-28.86, 2.3, 3.8, EAST],
        [-24.3, 2.3, -5.26, SOUTH],
      ],
      2: [
        [-29.67, 2.6, 3.9, EAST],
        [-21.33, 2.6, -1.6, WEST],
        [-23.0, 2.6, -5.66, SOUTH],
      ],
      3: [
        [-10.63, 3.15, 2.2, WEST],
        [-10.63, 3.15, -1.05, WEST],
        [-13.0, 3.15, 5.67, NORTH],
      ],
    },
  },
  cucu: {
    asset: 'cucu-garage',
    at: {
      1: [[-22.33, 0, 3.32, WEST]],
      2: [[-21.33, 0, 1.4, WEST]],
      3: [[-12.1, 0, 5.67, NORTH]],
    },
  },
  ventilatore: {
    asset: 'ventilatore-garage',
    half: [0.2, 0.6, 0.2],
    at: { 2: [[-22.05, 0, -1.75, SOUTH]], 3: [[-16.3, 0, 4.7, NORTH]] },
  },
  acquario: {
    asset: 'acquario-garage',
    half: [0.2, 0.65, 0.45],
    at: { 2: [[-21.55, 0, 2.372, WEST]], 3: [[-14.0, 0, -5.42, SOUTH]] },
  },
  pendolo: {
    asset: 'pendolo-garage',
    half: [0.15, 0.95, 0.25],
    at: { 3: [[-10.8, 0, -5.25, WEST]] },
  },
  bar: {
    asset: 'mobile-bar',
    half: [0.25, 0.6, 0.5],
    opts: { variant: 'aperto' },
    at: { 3: [[-10.9, 0, -0.75, WEST]] },
  },
  neon: { asset: 'insegna-neon', at: { 3: [[-12.3, 2.8, -5.68, SOUTH]] } },
  tv: {
    asset: 'televisore-grande',
    half: [0.33, 0.87, 0.81],
    at: { 3: [[-11.1, 0.02, 2.6, WEST]] },
  },
  biliardo: {
    asset: 'biliardo',
    opts: { fine: true },
    half: [0.72, 0.46, 1.3],
    at: { 3: [[BILLIARD.x - GARAGE_AT.x, 0.03, BILLIARD.z - GARAGE_AT.z, NORTH]] },
  },
};
for (const id of LUXURY_IDS)
  for (const level of GARAGE_LEVELS)
    if (level >= LUXURY[id].garage !== !!PIECES[id].at[level])
      throw new Error(`${id}: il posto nel garage ${level} non torna col prezzo (LUXURY)`);
