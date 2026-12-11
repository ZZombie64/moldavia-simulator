import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

export type Physics = Awaited<ReturnType<typeof createPhysics>>;

const q = new THREE.Quaternion();
const e = new THREE.Euler();

export async function createPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });

  return {
    RAPIER,
    world,
    /** Collisore statico a forma di box (centro, mezze dimensioni, rotazione XYZ opzionale). */
    box(
      cx: number,
      cy: number,
      cz: number,
      hx: number,
      hy: number,
      hz: number,
      rot?: [number, number, number],
    ) {
      const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz);
      if (rot) {
        q.setFromEuler(e.set(rot[0], rot[1], rot[2]));
        desc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      }
      return world.createCollider(desc);
    },
    /** true se fra due punti c'è un ostacolo (escluso un margine finale e un collider da ignorare). */
    blocked(
      from: THREE.Vector3,
      to: THREE.Vector3,
      margin = 0.2,
      exclude?: RAPIER.Collider,
      /** collider da ignorare (la propria macchina, la roba trascinata) */
      skip?: (c: RAPIER.Collider) => boolean,
    ) {
      const d = to.clone().sub(from);
      const len = d.length();
      if (len < 1e-3) return false;
      d.divideScalar(len);
      const ray = new RAPIER.Ray(from, d);
      const hit = world.castRay(
        ray,
        len,
        true,
        undefined,
        undefined,
        exclude,
        undefined,
        skip ? (c: RAPIER.Collider) => !skip(c) : undefined,
      );
      return !!hit && hit.toi < len - margin;
    },
  };
}
