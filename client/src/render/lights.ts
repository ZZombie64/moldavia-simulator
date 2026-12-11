import * as THREE from 'three';
import { MAX_LIGHTS, clayShared } from './clay';

export interface PointLight {
  pos: THREE.Vector3;
  /** colore già moltiplicato per l'intensità */
  col: THREE.Vector3;
  range: number;
}

/** Passa allo shader le luci più vicine alla camera (lo shader ne gestisce MAX_LIGHTS). */
export function updateLights(
  lights: PointLight[],
  cam: THREE.Vector3,
  /** quanto conta ogni luce (di giorno i lampioni sono spenti) */
  scale: (l: PointLight) => number = () => 1,
) {
  const near = lights
    .map((l) => ({ l, k: l.pos.distanceTo(cam) - l.range }))
    .sort((a, b) => a.k - b.k)
    .slice(0, MAX_LIGHTS);
  near.forEach(({ l }, i) => {
    clayShared.uPointPos.value[i]!.copy(l.pos);
    clayShared.uPointCol.value[i]!.copy(l.col).multiplyScalar(scale(l));
    clayShared.uPointRange.value[i] = l.range;
  });
  clayShared.uPointCount.value = near.length;
}
