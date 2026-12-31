import * as THREE from 'three';
import { assetMesh } from '../assets';

// Le cinghie della roba legata sul motorino e nel sidecar.

/**
 * Un giro di elastico attorno alla roba e sotto l'asse (`board`: da dove a dove in x, e a che altezza), dal lato s: il contorno teso (l'involucro convesso) della fetta
 * dell'oggetto a quella distanza dal mezzo. Fra qualche fetta si prende la più bassa: così scansa le antenne.
 */
export function strap(
  space: THREE.Object3D,
  item: THREE.Object3D,
  s: number,
  wide: number,
  board: { from: number; to: number; y: number },
) {
  space.updateMatrixWorld(true);
  const slice = (z: number) => {
    // l'asse c'è sempre
    const pts: [number, number][] = [
      [board.to + 0.01, board.y - 0.03],
      [board.from - 0.01, board.y - 0.03],
      [board.to + 0.01, board.y],
      [board.from - 0.01, board.y],
    ];
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    item.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const g = o.geometry as THREE.BufferGeometry;
      const p = g.attributes.position!;
      const n = g.index?.count ?? p.count;
      for (let i = 0; i + 2 < n; i += 3) {
        v.forEach((q, k) =>
          q
            .fromBufferAttribute(p, g.index ? g.index.getX(i + k) : i + k)
            .applyMatrix4(o.matrixWorld),
        );
        for (let k = 0; k < 3; k++) {
          const [a, b] = [v[k]!, v[(k + 1) % 3]!];
          if (a.z < z === b.z < z) continue;
          const t = (z - a.z) / (b.z - a.z);
          pts.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]);
        }
      }
    });
    return { z, pts, top: Math.max(...pts.map((q) => q[1])) };
  };
  const reach = Math.min(0.2, wide * 0.36);
  const best = [1, 0.8, 0.6, 0.4]
    .map((k) => slice(s * reach * k))
    .reduce((a, b) => (b.top < a.top - 0.02 ? b : a));
  // l'involucro convesso (catena monotona)
  const pts = best.pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const h: [number, number][] = [];
    for (const q of list) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2]!, h[h.length - 1]!];
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        h.pop();
      }
      h.push(q);
    }
    return h.slice(0, -1);
  };
  const ring = [...half(pts), ...half([...pts].reverse())];
  // i tratti cortissimi si saltano
  const knots = ring.filter((q, i) => {
    const p = ring[(i || ring.length) - 1]!;
    return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.015;
  });
  const out = new THREE.Group();
  knots.forEach((a, i) => {
    const b = knots[(i + 1) % knots.length]!;
    const o = assetMesh('cinghia-motorino').group;
    o.position.set(a[0], a[1], best.z);
    o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
    o.scale.x = Math.hypot(b[0] - a[0], b[1] - a[1]);
    out.add(o);
  });
  return out;
}
