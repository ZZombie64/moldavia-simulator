import * as THREE from 'three';
import type { Weapon } from '@game/shared';
import { assetMesh } from '../assets';
import { BRAKE, foldSights, mountMuzzle, mountOptic } from './optics';

const ASSET: Record<Weapon, string> = {
  fucile: 'doppietta',
  piombini: 'pistola-piombini',
  pistola: 'pistola',
  pistola9: 'pistola9',
  mitra9: 'mitraglietta9',
};

/** L'arma in mano a un compagno, in piedi (remotePlayers.ts) o seduto in macchina (vehicles/car/looks.ts). */
export function handGun(w: Weapon, optics: boolean) {
  const gun = assetMesh(ASSET[w], { fine: true });
  gun.group.scale.setScalar(1.5);
  /** la bocca, nel suo sistema */
  let muzzle: THREE.Vector3 = gun.anchors['bocca']!;
  const nine = w === 'pistola9' || w === 'mitra9';
  // il segno nella lente lo vede solo chi mira
  if (optics && nine) {
    mountOptic(gun, w).tags['reticolo']!.visible = false;
    muzzle = mountMuzzle(gun, BRAKE[w]).tip;
    foldSights(gun, true);
  }
  return { group: gun.group, muzzle, parts: nine ? gun.tags : null };
}
