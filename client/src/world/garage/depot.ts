import * as THREE from 'three';
import { depotItem, type GarageLevel } from '@game/shared';
import type { ExtraItem } from '../../items/loot';
import { GARAGES, toWorld } from './layout';

// La roba pesante sullo scaffale della stash (shared/src/depot.ts). Il modello è `scaffale-stash`
// (blender/garage/garage.py): tre posti per piano, e le misure dei piani sono le stesse di là.

const PER_SHELF = 3;
const TOP = 0.16;
const STEP = 0.9;
const WIDE = 0.93;
/** quanto può essere grossa una cosa nel suo posto: fondo, alta, lunga. Le più grosse si stringono un po' */
const ROOM = new THREE.Vector3(0.66, 0.8, 0.88);
const UP = new THREE.Vector3(0, 1, 0);

/** dove sta ogni cosa della stash, nell'ordine in cui ci è finita: dal piano di sotto, e dal mezzo */
export function depotItems(ids: readonly string[], level: GarageLevel): ExtraItem[] {
  const { at, yaw } = GARAGES[level];
  const base = toWorld(at.depot[0], 0, at.depot[2]);
  return ids.flatMap((id, i) => {
    const it = depotItem(id);
    if (!it) return [];
    const side = [0, -1, 1][i % PER_SHELF]! * WIDE;
    const pos = new THREE.Vector3(0, TOP + STEP * Math.floor(i / PER_SHELF), side)
      .applyAxisAngle(UP, yaw.depot)
      .add(base);
    return [{ id, kind: it.kind, pos, yaw: yaw.depot, yard: true, room: ROOM }];
  });
}
