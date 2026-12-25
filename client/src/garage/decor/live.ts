import type * as THREE from 'three';
import type { PointLight } from '../../render/lights';

/** un abbellimento posato: il gruppo del modello, i suoi pezzi staccati, le sue luci */
export interface Body {
  group: THREE.Group;
  tags: Record<string, THREE.Object3D>;
  anchors: Record<string, THREE.Vector3>;
  lights: PointLight[];
}

/** Come vive un abbellimento. `n` è il suo numero in GarageState.deco, uguale per tutti. */
export interface Live {
  /** dove guardarlo, in coordinate sue (davanti +x) */
  look: [number, number, number];
  prompt(n: number): string;
  /** a ogni fotogramma, da vicino. t: secondi d'orologio, uguali per tutti */
  update?(t: number, dt: number, n: number): void;
  /** qualcuno lo ha appena usato (p: dove sta, per i suoni) */
  used?(p: [number, number, number], n: number): void;
  /** l'ho usato io */
  mine?(): void;
}
export type Animate = (b: Body) => Live;

/** le luci di un pezzo: quanto sono accese (0 spente, 1 come nel modello) */
export function dimmer({ lights }: Body) {
  const full = lights.map((l) => l.col.clone());
  return (k: number) => lights.forEach((l, i) => l.col.copy(full[i]!).multiplyScalar(k));
}
export const ease = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
