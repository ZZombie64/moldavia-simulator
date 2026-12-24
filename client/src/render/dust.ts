import * as THREE from 'three';
import { clayMaterial } from './clay';
import { quality } from './quality';

// La polvere nell'aria: briciole chiare che scendono piano attorno a chi guarda. Non fanno luce loro: si vedono dove
// la luce le prende (la torcia, una finestra, una lampadina) e spariscono nel buio e nell'ombra.

const COUNT = 110;
/** lato del cubo d'aria attorno alla videocamera: chi esce da una parte rientra dall'altra */
const BOX = 6;

export function createDust(scene: THREE.Scene) {
  const mesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1, 0),
    clayMaterial({ color: [0.95, 0.9, 0.8], amp: 0, freq: 1 }),
    COUNT,
  );
  mesh.frustumCulled = false;
  // niente ombre dai granelli
  mesh.userData.backdrop = true;
  scene.add(mesh);
  const grains = Array.from({ length: COUNT }, () => ({
    at: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(BOX),
    phase: Math.random() * 20,
    size: 0.0035 + Math.random() * 0.005,
  }));
  const m = new THREE.Matrix4();
  /** la coordinata riportata nel cubo attorno a c */
  const wrap = (x: number, c: number) => c + THREE.MathUtils.euclideanModulo(x - c, BOX) - BOX / 2;
  return {
    /** thick: quanta ce n'è (in casa tutta, fuori qualche granello) */
    update(t: number, cam: THREE.Vector3, thick: number) {
      mesh.visible = quality().grain && thick > 0;
      if (!mesh.visible) return;
      mesh.count = Math.round(COUNT * Math.min(1, thick));
      for (let i = 0; i < mesh.count; i++) {
        const g = grains[i]!;
        const x = wrap(g.at.x + Math.sin(t * 0.23 + g.phase) * 0.35 + t * 0.03, cam.x);
        const y = wrap(g.at.y - t * 0.035 + Math.sin(t * 0.4 + g.phase * 2) * 0.08, cam.y);
        const z = wrap(g.at.z + Math.cos(t * 0.19 + g.phase) * 0.35, cam.z);
        // proprio davanti all'occhio sarebbe un sasso
        const near = Math.hypot(x - cam.x, y - cam.y, z - cam.z);
        const s = g.size * THREE.MathUtils.smoothstep(near, 0.4, 1.1);
        mesh.setMatrixAt(i, m.makeScale(s, s, s).setPosition(x, y, z));
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
