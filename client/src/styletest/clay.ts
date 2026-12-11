import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clayMaterial, clayShared } from '../render/clay';
import { BULB_COLOR, BULB_POS, COLORS, type Maker } from './scene';

// Stile 1 — plastilina: usa lo stesso materiale del gioco (render/clay.ts).

export function setupClayLights() {
  clayShared.uPointPos.value[0]!.copy(BULB_POS);
  clayShared.uPointCol.value[0]!.copy(BULB_COLOR).multiplyScalar(2.2);
  clayShared.uPointRange.value[0] = 9;
  clayShared.uPointCount.value = 1;
}

export const clayMaker: Maker = (p) => {
  if (p.role === 'pin') return null;
  const [sx, sy, sz] = p.size;
  let geo: THREE.BufferGeometry;
  if (p.shape === 'sphere') geo = new THREE.SphereGeometry(sx, 40, 28);
  else if (p.shape === 'cyl')
    geo = new THREE.CylinderGeometry(sx, sx * (p.char ? 1.15 : 1), sy, 24, 4);
  else {
    const m = Math.min(sx, sy, sz);
    geo = new RoundedBoxGeometry(sx, sy, sz, p.char ? 5 : 3, m * (p.char ? 0.48 : 0.15));
  }
  if (p.role === 'bulb')
    return new THREE.Mesh(geo, clayMaterial({ color: [1, 0.95, 0.75], unlit: true }));
  const c = COLORS[p.role];
  return new THREE.Mesh(
    geo,
    clayMaterial({
      color: [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1],
      amp: p.char ? 0.02 : 0.012,
      freq: p.char ? 9 : 5,
    }),
  );
};
