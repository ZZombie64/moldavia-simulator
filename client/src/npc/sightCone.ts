import * as THREE from 'three';
import { clayMaterial } from '../render/clay';

// Il cono di vista di un abitante, disegnato per terra: un ventaglio che si ferma contro muri e mobili.
// Usa la stessa portata, lo stesso angolo e la stessa altezza dei raggi del controllo in residents.ts:
// dove arriva il colore, lì ti vede.

const RAYS = 26;
const CALM = new THREE.Vector3(1.0, 0.86, 0.35);
const DOUBT = new THREE.Vector3(1.0, 0.5, 0.1);
const SEEN = new THREE.Vector3(1.0, 0.1, 0.07);

export function createSightCone(scene: THREE.Scene) {
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  geo.setAttribute('position', pos);
  geo.setAttribute(
    'normal',
    new THREE.BufferAttribute(
      new Float32Array(Array.from({ length: RAYS + 2 }, () => [0, 1, 0]).flat()),
      3,
    ),
  );
  const index: number[] = [];
  for (let i = 1; i <= RAYS; i++) index.push(0, i, i + 1);
  geo.setIndex(index);
  const mat = clayMaterial({ unlit: true, opacity: 0.34, amp: 0, pull: 0.03 });
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const from = new THREE.Vector3();
  const dir = new THREE.Vector3();
  return {
    hide: () => void (mesh.visible = false),
    /** `at` ai piedi; `h` altezza dei raggi; `ray` distanza del primo ostacolo; `aware` 0..1 */
    show(
      at: THREE.Vector3,
      yaw: number,
      half: number,
      range: number,
      h: number,
      aware: number,
      ray: (from: THREE.Vector3, dir: THREE.Vector3, max: number) => number,
    ) {
      mesh.visible = true;
      const y = at.y + 0.085; // sopra i tappeti
      pos.setXYZ(0, at.x, y, at.z);
      from.set(at.x, at.y + h, at.z);
      for (let i = 0; i <= RAYS; i++) {
        const a = yaw - half + (2 * half * i) / RAYS;
        dir.set(-Math.sin(a), 0, -Math.cos(a));
        const d = ray(from, dir, range);
        pos.setXYZ(i + 1, at.x + dir.x * d, y, at.z + dir.z * d);
      }
      pos.needsUpdate = true;
      const c = mat.uniforms.uColor!.value as THREE.Vector3;
      if (aware < 0.5) c.lerpVectors(CALM, DOUBT, aware * 2);
      else c.lerpVectors(DOUBT, SEEN, (aware - 0.5) * 2);
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
