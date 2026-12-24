import * as THREE from 'three';
import { MAX_LIGHTS, clayShared } from './clay';

export interface PointLight {
  pos: THREE.Vector3;
  /** colore già moltiplicato per l'intensità */
  col: THREE.Vector3;
  range: number;
  /** un faro o una torcia: dove punta, e il coseno del bordo del cono. Senza, illumina tutto attorno */
  dir?: THREE.Vector3;
  cone?: number;
  /** sta su una cosa che si muove: non prende mai il posto di una lampada nel foglio delle ombre */
  loose?: boolean;
}

const at = new THREE.Vector3();
const look = new THREE.Vector3();

/** Passa allo shader le luci che contano di più da qui (lo shader ne gestisce MAX_LIGHTS), e le restituisce in ordine. */
export function updateLights(
  lights: PointLight[],
  camera: THREE.Camera,
  /** quanto conta ogni luce (di giorno i lampioni sono spenti) */
  scale: (l: PointLight) => number = () => 1,
) {
  camera.updateMatrixWorld();
  const cam = at.setFromMatrixPosition(camera.matrixWorld);
  camera.getWorldDirection(look);
  const all = lights
    .map((l) => ({
      l,
      k: l.pos.distanceTo(cam) - l.range,
      // tutta alle spalle: non illumina niente di quello che si vede
      behind:
        (l.pos.x - cam.x) * look.x + (l.pos.y - cam.y) * look.y + (l.pos.z - cam.z) * look.z <
        -l.range,
    }))
    .filter((x) => !x.behind)
    .sort((a, b) => a.k - b.k);
  // la prima esclusa: chi le sta vicino è già quasi spenta, così camminando nessuna luce scatta
  const limit = all[MAX_LIGHTS]?.k ?? Infinity;
  const near = all.slice(0, MAX_LIGHTS);
  near.forEach(({ l, k }, i) => {
    clayShared.uPointPos.value[i]!.copy(l.pos);
    clayShared.uPointCol.value[i]!.copy(l.col).multiplyScalar(
      scale(l) * Math.min(1, (limit - k) / 3),
    );
    clayShared.uPointRange.value[i] = l.range;
    const to = clayShared.uPointDir.value[i]!;
    if (l.dir) to.set(l.dir.x, l.dir.y, l.dir.z, l.cone ?? 0.8);
    else to.set(0, 0, 0, -2);
  });
  clayShared.uPointCount.value = near.length;
  return near.map((x) => x.l);
}
