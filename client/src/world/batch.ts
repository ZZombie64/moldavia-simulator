import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RGB } from '../render/clay';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const v = new THREE.Vector3();
const s = new THREE.Vector3();

/**
 * Raccoglie geometria statica e la fonde in poche mesh, una per riquadro della città:
 * pochi draw call e i riquadri fuori vista vengono scartati.
 */
export class StaticBatch {
  private chunks = new Map<string, THREE.BufferGeometry[]>();

  constructor(private chunkSize = 64) {}

  /** color: uno per tutta la geometria, o tre numeri per vertice (Float32Array) */
  add(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: RGB | Float32Array) {
    const g = geo.clone().applyMatrix4(matrix);
    const count = g.attributes.position!.count;
    const colors = color instanceof Float32Array ? color : new Float32Array(count * 3);
    if (colors !== color) for (let i = 0; i < count; i++) colors.set(color, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const key = `${Math.floor(matrix.elements[12]! / this.chunkSize)},${Math.floor(matrix.elements[14]! / this.chunkSize)}`;
    let list = this.chunks.get(key);
    if (!list) this.chunks.set(key, (list = []));
    list.push(g);
  }

  /** Box con centro, dimensioni e rotazione opzionale (radianti, ordine XYZ). */
  box(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    color: RGB,
    rot?: [number, number, number],
  ) {
    q.setFromEuler(e.set(rot?.[0] ?? 0, rot?.[1] ?? 0, rot?.[2] ?? 0));
    m.compose(v.set(cx, cy, cz), q, s.set(sx, sy, sz));
    this.add(UNIT_BOX, m, color);
  }

  build(material: THREE.Material): THREE.Group {
    const group = new THREE.Group();
    for (const list of this.chunks.values()) {
      const merged = mergeGeometries(list);
      if (!merged) continue;
      merged.computeBoundingSphere();
      group.add(new THREE.Mesh(merged, material));
      list.forEach((g) => g.dispose());
    }
    this.chunks.clear();
    return group;
  }

  /**
   * Come build, ma ogni riquadro si vede solo con la camera entro `far` metri dal suo centro: per i dettagli
   * piccoli che da lontano non si notano. Three.js sceglie da solo a ogni fotogramma (THREE.LOD)
   */
  buildNear(material: THREE.Material, far: number): THREE.Group {
    const group = this.build(material);
    for (const mesh of [...group.children] as THREE.Mesh[]) {
      const c = mesh.geometry.boundingSphere!.center.clone();
      mesh.geometry.translate(-c.x, -c.y, -c.z);
      mesh.geometry.computeBoundingSphere();
      const lod = new THREE.LOD();
      lod.position.copy(c);
      lod.addLevel(mesh, 0);
      lod.addLevel(new THREE.Object3D(), far);
      group.add(lod);
    }
    return group;
  }
}

const moved = new THREE.Matrix4();
/**
 * Passa tutto a un altro StaticBatch dopo averlo spostato con `place`: si disegna un pezzo dritto
 * e centrato in zero, e finisce dove deve stare. Non si costruisce da solo: lo fa quello sotto.
 */
export class MovedBatch extends StaticBatch {
  constructor(
    private target: StaticBatch,
    private place: THREE.Matrix4,
  ) {
    super();
  }

  override add(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: RGB | Float32Array) {
    this.target.add(geo, moved.multiplyMatrices(this.place, matrix), color);
  }

  override build(): THREE.Group {
    throw new Error('MovedBatch non si costruisce: si costruisce il batch che riceve');
  }
}
