import * as THREE from 'three';
import { clayMaterial } from './clay';
import type { PointLight } from './lights';

// Notte d'estate: falene che girano attorno ai lampioni al sodio e lucciole nei cortili.
// Istanze di plastilina non illuminata: un solo draw call per tipo.

const MOTHS_PER_LAMP = 7;
const LAMPS = 6;
const FIREFLIES = 40;

export function createCritters(
  scene: THREE.Scene,
  lights: PointLight[],
  inBuilding: (x: number, z: number) => boolean,
) {
  const lamps = lights.filter((l) => l.pos.y > 5);
  const mothGeo = new THREE.OctahedronGeometry(0.035, 0);
  const moths = new THREE.InstancedMesh(
    mothGeo,
    clayMaterial({ color: [1, 0.85, 0.6], unlit: true, amp: 0, freq: 1 }),
    MOTHS_PER_LAMP * LAMPS,
  );
  const flyGeo = new THREE.SphereGeometry(0.03, 6, 4);
  const flies = new THREE.InstancedMesh(
    flyGeo,
    clayMaterial({ color: [0.75, 1, 0.35], unlit: true, amp: 0, freq: 1 }),
    FIREFLIES,
  );
  moths.frustumCulled = false;
  flies.frustumCulled = false;
  scene.add(moths, flies);

  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const near: PointLight[] = [];
  const fly = Array.from({ length: FIREFLIES }, () => ({
    base: new THREE.Vector3(0, -100, 0),
    phase: Math.random() * 10,
  }));

  return {
    /** solo di notte */
    set visible(on: boolean) {
      moths.visible = on;
      flies.visible = on;
    },
    update(t: number, cam: THREE.Vector3) {
      // le falene: solo attorno ai lampioni più vicini
      near.length = 0;
      near.push(
        ...lamps
          .sort((a, b) => a.pos.distanceToSquared(cam) - b.pos.distanceToSquared(cam))
          .slice(0, LAMPS),
      );
      let i = 0;
      for (const l of near)
        for (let k = 0; k < MOTHS_PER_LAMP; k++, i++) {
          const a = t * (2.5 + k * 0.37) + k * 2.1;
          const r = 0.35 + 0.25 * Math.sin(t * 1.7 + k);
          p.set(
            l.pos.x + Math.cos(a) * r,
            l.pos.y + 0.05 + Math.sin(a * 1.3 + k) * 0.25,
            l.pos.z + Math.sin(a) * r,
          );
          m.compose(p, q.identity(), s.setScalar(1));
          moths.setMatrixAt(i, m);
        }
      for (; i < moths.count; i++) moths.setMatrixAt(i, m.makeTranslation(0, -100, 0));
      moths.instanceMatrix.needsUpdate = true;

      // lucciole: nascono vicino a chi guarda, vagano, si accendono e spengono
      fly.forEach((f, j) => {
        if (f.base.distanceToSquared(cam) > 30 * 30 || Math.random() < 0.0008) {
          f.base.set(
            cam.x + (Math.random() - 0.5) * 50,
            0.4 + Math.random() * 1.6,
            cam.z + (Math.random() - 0.5) * 50,
          );
          if (inBuilding(f.base.x, f.base.z)) f.base.y = -100; // niente lucciole in casa
        }
        const blink = Math.max(0, Math.sin(t * 1.3 + f.phase * 3)) ** 6;
        p.set(
          f.base.x + Math.sin(t * 0.4 + f.phase) * 1.2,
          f.base.y + Math.sin(t * 0.7 + f.phase * 2) * 0.3,
          f.base.z + Math.cos(t * 0.33 + f.phase) * 1.2,
        );
        m.compose(p, q.identity(), s.setScalar(blink < 0.05 ? 0.0001 : blink));
        flies.setMatrixAt(j, m);
      });
      flies.instanceMatrix.needsUpdate = true;
    },
  };
}
