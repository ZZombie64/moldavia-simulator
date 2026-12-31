import * as THREE from 'three';
import { CLOTHES_SHOP, type PlayerState, type Vec3 } from '@game/shared';
import { assetMesh } from '../assets';

// Il camerino del negozio di vestiti, quello con la tenda azzurra (Phil, 31 dicembre): ci si cambia coi vestiti che si
// hanno già, come all'armadio del garage. Ci sta uno alla volta. Gli altri vedono la tenda tirata finché c'è dentro
// qualcuno: basta sapere dove sta, quindi il server non c'entra. Chi è dentro la tenda non la vede.
// Le misure sono quelle dei camerini in blender/negozio-vestiti/negozio_vestiti.py.

/** il palo dove si raccoglie la tenda, sul filo */
const POLE = { x: CLOTHES_SHOP.x - 3.72, z: CLOTHES_SHOP.z + 3.5 };
const FLOOR = 0.25;
const X = CLOTHES_SHOP.x - 4.3;
/** quanto è larga la tenda raccolta, rispetto a tirata */
const OPEN = 0.27;
const inside = ([x, y, z]: Vec3) =>
  Math.abs(x - X) < 0.6 && z > POLE.z && z < POLE.z + 1.3 && Math.abs(y - FLOOR) < 1;

export function createBooth(
  scene: THREE.Scene,
  /** gli altri della banda, senza chi gioca qui */
  others: () => readonly PlayerState[],
  signal: AbortSignal,
) {
  const curtain = assetMesh('negozio-vestiti', { variant: 'tenda' }).group;
  curtain.position.set(POLE.x, 0, POLE.z);
  curtain.scale.x = OPEN;
  scene.add(curtain);
  signal.addEventListener('abort', () => scene.remove(curtain));
  const busy = () => others().some((p) => inside(p.pos));
  return {
    /** dove si guarda per entrare */
    point: new THREE.Vector3(X, FLOOR + 1.15, POLE.z + 0.4),
    /** dove si sta mentre ci si cambia, faccia al negozio */
    spot: new THREE.Vector3(X, FLOOR, POLE.z + 0.6),
    busy,
    update(dt: number) {
      const s = curtain.scale;
      s.x += ((busy() ? 1 : OPEN) - s.x) * Math.min(1, dt * 7);
    },
  };
}
