import * as THREE from 'three';
import { clayMaterial, type RGB } from './clay';
import { quality } from './quality';

// Foglie secche e cartacce che il vento sposta per il quartiere: poche, un disegno solo. Stanno ferme per terra finché
// non passa una folata, poi strisciano, fanno due saltelli e si riposano. Le vede ognuno per conto suo.

const COUNT = 64;
/** si tengono attorno a chi guarda: chi resta indietro rientra dall'altra parte, dove è meno di un punto */
const BOX = 30;
/** ogni quante una è una cartaccia (grigia e più grande) */
const PAPER = 5;

const LEAVES: RGB[] = [
  [0.52, 0.36, 0.14],
  [0.6, 0.46, 0.17],
  [0.42, 0.24, 0.11],
  [0.46, 0.44, 0.2],
];
const PAPERS: RGB[] = [
  [0.78, 0.75, 0.66],
  [0.62, 0.62, 0.6],
  [0.66, 0.5, 0.34],
];

/** leaf: la foglia, da Blender (`foglia-vento`) */
export function createLitter(
  scene: THREE.Scene,
  leaf: THREE.BufferGeometry,
  d: {
    heightAt(x: number, z: number): number;
    /** quanto la strada o il marciapiede stanno sopra la terra; null: qui non ce ne vanno (dentro, in acqua) */
    lift(x: number, z: number): number | null;
  },
) {
  const mat = clayMaterial({ vertexColors: true, amp: 0 });
  mat.side = THREE.DoubleSide;
  const mesh = new THREE.InstancedMesh(leaf, mat, COUNT);
  mesh.name = 'foglie';
  mesh.frustumCulled = false;
  mesh.userData.backdrop = true;
  const bits = Array.from({ length: COUNT }, (_, i) => {
    const paper = i % PAPER === 0;
    const from = paper ? PAPERS : LEAVES;
    mesh.setColorAt(i, new THREE.Color(...from[Math.floor(i / PAPER) % from.length]!));
    return {
      at: new THREE.Vector3((Math.random() - 0.5) * BOX, 0, (Math.random() - 0.5) * BOX),
      /** alta da terra, e quanto sale */
      up: 0,
      rise: 0,
      ground: null as number | null,
      yaw: Math.random() * 6,
      roll: 0,
      size: paper ? 2.2 + Math.random() * 1.2 : 1.2 + Math.random() * 0.9,
      wide: paper ? 1.5 : 1,
      phase: Math.random() * 9,
      fresh: true,
    };
  });
  scene.add(mesh);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  /** quanto tira adesso in un punto: folate larghe che attraversano il cortile */
  const gust = (t: number, x: number, z: number) => {
    const w =
      Math.sin(t * 0.21 - x * 0.06) * Math.sin(t * 0.13 + z * 0.045 + 2) +
      0.35 * Math.sin(t * 0.7 - x * 0.2);
    return Math.max(0, w - 0.25) * 2.6;
  };
  return {
    update(dt: number, t: number, cam: THREE.Vector3) {
      mesh.visible = quality().grain && cam.y > -15;
      if (!mesh.visible) return;
      const a = 0.7 + Math.sin(t * 0.02) * 0.5;
      bits.forEach((b, i) => {
        const wx = THREE.MathUtils.euclideanModulo(b.at.x - cam.x + BOX / 2, BOX) + cam.x - BOX / 2;
        const wz = THREE.MathUtils.euclideanModulo(b.at.z - cam.z + BOX / 2, BOX) + cam.z - BOX / 2;
        const jumped = Math.abs(wx - b.at.x) + Math.abs(wz - b.at.z) > 1;
        b.at.x = wx;
        b.at.z = wz;
        const pull = gust(t, wx, wz) * (0.6 + 0.4 * Math.sin(t * 3 + b.phase));
        const moving = pull > 0.12 || b.up > 0;
        if (moving) {
          b.at.x += Math.cos(a + Math.sin(b.phase) * 0.5) * pull * dt;
          b.at.z += Math.sin(a + Math.sin(b.phase) * 0.5) * pull * dt;
          if (b.up <= 0 && Math.random() < pull * dt * 1.4)
            b.rise = 0.5 + Math.random() * pull * 0.6;
          // cadono piano, dondolando
          b.rise -= 2.2 * dt;
          b.up = Math.max(0, b.up + b.rise * dt);
          b.yaw += pull * dt * (2 + Math.sin(b.phase) * 3);
          b.roll = b.up > 0 ? b.roll + (3 + pull * 2) * dt : 0;
        }
        if (b.fresh || jumped || moving) {
          b.fresh = false;
          const over = d.lift(b.at.x, b.at.z);
          b.ground = over === null ? null : d.heightAt(b.at.x, b.at.z) + over + 0.012;
        }
        q.setFromEuler(e.set(b.roll, b.yaw, b.up > 0 ? Math.sin(t * 5 + b.phase) * 0.5 : 0));
        s.set(b.size, b.size, b.size * b.wide);
        if (b.ground === null) s.setScalar(0);
        mesh.setMatrixAt(i, m.compose(p.set(b.at.x, (b.ground ?? 0) + b.up, b.at.z), q, s));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
