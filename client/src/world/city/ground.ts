import { HALF, roadNet } from './plan';
import { BRIDGE, naviRoads, SHORE_E, SQUARE } from '../navi/layout';

/**
 * Che cosa si ha sotto, per gli effetti: 'terra' alza la polvere (prato, stradine, argini), 'duro' no (asfalto,
 * marciapiede, ponte, pavimenti).
 */
export function groundKind(
  x: number,
  z: number,
  inBuilding: (x: number, z: number) => boolean,
): 'terra' | 'duro' {
  if (inBuilding(x, z)) return 'duro';
  if (x >= HALF) {
    if (x < SHORE_E || Math.abs(z - BRIDGE.z) < BRIDGE.half) return 'duro';
    if (x > SQUARE.x0 && x < SQUARE.x1 && z > SQUARE.z0 && z < SQUARE.z1) return 'duro';
    return naviRoads.surface(x, z) ? 'duro' : 'terra';
  }
  const on = roadNet.surface(x, z);
  if (!on) return 'terra';
  // le stradine sono quasi tutte asfaltate: solo qualcuna è di terra battuta
  return on !== 'walk' && roadNet.roads[roadNet.nearest(x, z).road]!.dirt ? 'terra' : 'duro';
}

/** Quanto la strada e il marciapiede stanno sopra la terra, per posarci una foglia; null: qui non ce ne vanno. */
export function litterLift(
  x: number,
  z: number,
  inBuilding: (x: number, z: number) => boolean,
): number | null {
  if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 2 || inBuilding(x, z)) return null;
  const on = roadNet.surface(x, z);
  // sull'erba si posa in cima ai fili, se no non la si vede
  return on === 'walk' ? 0.12 : on ? 0.045 : 0.06;
}
