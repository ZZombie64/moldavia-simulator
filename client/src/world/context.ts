import * as THREE from 'three';
import type { RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { StaticBatch } from './batch';
import type { Physics } from './physics';

export const FLOOR_H = 2.8;

export const PALETTE = {
  snow: [0.86, 0.88, 0.92] as RGB,
  slush: [0.3, 0.29, 0.29] as RGB,
  concrete: [0.56, 0.54, 0.5] as RGB,
  wallGreen: [0.3, 0.47, 0.38] as RGB,
  whitewash: [0.8, 0.77, 0.68] as RGB,
  rust: [0.45, 0.3, 0.2] as RGB,
  darkWood: [0.3, 0.18, 0.11] as RGB,
  metal: [0.45, 0.45, 0.42] as RGB,
  sodium: [1.0, 0.55, 0.15] as RGB,
  bulb: [1.0, 0.78, 0.45] as RGB,
  litWindow: [1.0, 0.72, 0.38] as RGB,
  darkWindow: [0.05, 0.06, 0.09] as RGB,
};

/** Tutto ciò che serve per costruire un pezzo di città. */
export interface BuildContext {
  /** geometria in plastilina illuminata */
  clay: StaticBatch;
  /** geometria che emette luce (finestre accese, lampadine) */
  glow: StaticBatch;
  /** strati sottili appoggiati sopra altro (strisce, macchie): disegnati sempre sopra, niente sfarfallio */
  decal: StaticBatch;
  phys: Physics;
  lights: PointLight[];
  /** quota del terreno (world/city/terrain.ts): zero su strade e palazzi */
  heightAt(x: number, z: number): number;
}

/** Box visibile e solido insieme. */
export function solid(
  ctx: BuildContext,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  color: RGB,
) {
  ctx.clay.box(cx, cy, cz, sx, sy, sz, color);
  ctx.phys.box(cx, cy, cz, sx / 2, sy / 2, sz / 2);
}

export function addLight(
  ctx: BuildContext,
  x: number,
  y: number,
  z: number,
  color: RGB,
  intensity: number,
  range: number,
) {
  ctx.lights.push({
    pos: new THREE.Vector3(x, y, z),
    col: new THREE.Vector3(...color).multiplyScalar(intensity),
    range,
  });
}
