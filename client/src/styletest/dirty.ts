import * as THREE from 'three';
import { BULB_COLOR, BULB_POS, COLORS, type Maker } from './scene';

// Stile 3 — realismo sporco: niente texture, luce, ombre e sporco "dipinti" sui vertici
// una volta sola (come i lightmap fine anni '90), con la pozza di luce al sodio della finestra.

export const dirtyMaker: Maker = (p) => {
  if (p.role === 'pin') return null;
  const [sx, sy, sz] = p.size;
  const seg = (v: number) => Math.max(1, Math.min(48, Math.ceil(v / 0.08)));
  let geo: THREE.BufferGeometry;
  if (p.shape === 'sphere') geo = new THREE.SphereGeometry(sx, 10, 8);
  else if (p.shape === 'cyl') geo = new THREE.CylinderGeometry(sx, sx, sy, 8, seg(sy));
  else geo = new THREE.BoxGeometry(sx, sy, sz, seg(sx), seg(sy), seg(sz));
  if (p.role === 'bulb')
    return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
  geo.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position!.count * 3), 3),
  );
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
  mesh.userData.base = COLORS[p.role];
  mesh.userData.char = p.char;
  return mesh;
};

// value noise deterministico per lo sporco
function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    zi = Math.floor(z);
  const xf = x - xi,
    yf = y - yi,
    zf = z - zi;
  const u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf),
    w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(
      l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u),
      l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u),
      v,
    ),
    l(
      l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u),
      l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u),
      v,
    ),
    w,
  );
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// luce al sodio dalla finestra (fuori inquadratura, a destra)
const SODIUM_POS = new THREE.Vector3(3.6, 2.7, 1.6);
const SODIUM_DIR = new THREE.Vector3(-0.6, 0, 0.2).sub(SODIUM_POS).normalize();
const U1 = new THREE.Vector3().crossVectors(SODIUM_DIR, new THREE.Vector3(0, 1, 0)).normalize();
const U2 = new THREE.Vector3().crossVectors(U1, SODIUM_DIR);

// ombre di contatto finte sotto TV e ladro
const BLOBS: [number, number, number][] = [
  [0.75, 0.45, 0.5],
  [-1.2, 1.45, 0.55],
  [-0.6, 1.4, 0.4],
];

export function bakeDirty(root: THREE.Object3D) {
  const p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    L = new THREE.Vector3(),
    v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.userData.base) return;
    const base = o.userData.base as [number, number, number];
    const pos = o.geometry.attributes.position as THREE.BufferAttribute;
    const nor = o.geometry.attributes.normal as THREE.BufferAttribute;
    const col = o.geometry.attributes.color as THREE.BufferAttribute;
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();

      // ambiente freddo, più scuro negli angoli e vicino al pavimento
      let ao = 0.55 + 0.45 * smooth(0, 0.7, Math.min(p.z + 1.8, p.x + 2.7));
      ao *= 0.7 + 0.3 * smooth(0, 0.6, p.y);
      let r = 0.07 * ao,
        g = 0.08 * ao,
        b = 0.14 * ao;

      // lampadina nuda
      L.copy(BULB_POS).sub(p);
      const d = L.length();
      const ndl = Math.max(0, n.dot(L.divideScalar(d)));
      const att = 1.9 / (1 + 0.55 * d * d);
      r += BULB_COLOR.x * ndl * att;
      g += BULB_COLOR.y * ndl * att;
      b += BULB_COLOR.z * ndl * att;

      // pozza al sodio con la croce del telaio della finestra
      v.copy(p).sub(SODIUM_POS);
      const along = v.dot(SODIUM_DIR);
      if (along > 0) {
        const a = v.dot(U1) / along,
          c = v.dot(U2) / along;
        const win = smooth(0.24, 0.225, Math.abs(a)) * smooth(0.3, 0.285, Math.abs(c));
        const mull = smooth(0.008, 0.016, Math.abs(a)) * smooth(0.008, 0.016, Math.abs(c));
        const ndl2 = Math.max(0, -n.dot(SODIUM_DIR));
        const s = win * mull * ndl2 * 0.9;
        r += 1.0 * s;
        g += 0.5 * s;
        b += 0.12 * s;
      }

      // ombre di contatto sul pavimento
      if (n.y > 0.9 && p.y < 0.02) {
        for (const [bx, bz, br] of BLOBS) {
          const k = smooth(br, br * 0.2, Math.hypot(p.x - bx, p.z - bz));
          r *= 1 - 0.65 * k;
          g *= 1 - 0.65 * k;
          b *= 1 - 0.65 * k;
        }
      }

      // sporco: macchie a bassa frequenza + sporco in basso sui muri
      let dirt =
        0.78 +
        0.35 * vnoise(p.x * 3.1, p.y * 3.1, p.z * 3.1) +
        0.12 * vnoise(p.x * 13, p.y * 13, p.z * 13);
      if (Math.abs(n.y) < 0.5) dirt *= 0.7 + 0.3 * smooth(0, 0.4, p.y);
      if (o.userData.char) dirt = 0.95 + 0.1 * vnoise(p.x * 20, p.y * 20, p.z * 20);

      col.setXYZ(i, base[0] * r * dirt * 1.6, base[1] * g * dirt * 1.6, base[2] * b * dirt * 1.6);
    }
    col.needsUpdate = true;
  });
}
