import * as THREE from 'three';
import type { RGB } from '../render/clay';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const v = new THREE.Vector3();
const s = new THREE.Vector3();

const nm = new THREE.Matrix3();
/** quanto cresce un pezzo quando è pieno */
const more = (need: number, have: number) => Math.max(need, Math.ceil(have * 1.6), 256);

/** i numeri di un attributo, senza una chiamata per ognuno: l'elenco, ogni quanti sta un punto, da dove si parte */
const raw = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) =>
  a instanceof THREE.InterleavedBufferAttribute
    ? { a: a.data.array, step: a.data.stride, at: a.offset }
    : { a: a.array, step: a.itemSize, at: 0 };

/** Un riquadro in costruzione: si scrive subito nella forma finale, senza copiare ogni pezzo due volte. */
class Chunk {
  private pos = new Float32Array(0);
  /** direzioni in un byte per asse: a occhio non cambia, e pesano un terzo */
  private nor = new Int8Array(0);
  private col = new Float32Array(0);
  private idx = new Uint32Array(0);
  private n = 0;
  private i = 0;
  /** il colore più acceso: le luci passano 1, e allora i byte non bastano */
  private top = 0;

  add(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: RGB | Float32Array) {
    const P = geo.attributes.position!,
      N = geo.attributes.normal!,
      I = geo.index;
    const n = P.count,
      len = I ? I.count : n;
    if ((this.n + n) * 3 > this.pos.length) {
      const cap = more(this.n + n, this.n);
      const pos = new Float32Array(cap * 3),
        nor = new Int8Array(cap * 4),
        col = new Float32Array(cap * 3);
      pos.set(this.pos.subarray(0, this.n * 3));
      nor.set(this.nor.subarray(0, this.n * 4));
      col.set(this.col.subarray(0, this.n * 3));
      [this.pos, this.nor, this.col] = [pos, nor, col];
    }
    if (this.i + len > this.idx.length) {
      const idx = new Uint32Array(more(this.i + len, this.i));
      idx.set(this.idx.subarray(0, this.i));
      this.idx = idx;
    }
    const { pos, nor, col, idx } = this;
    const m4 = matrix.elements,
      m3 = nm.getNormalMatrix(matrix).elements;
    // le normali in byte non si riportano fra -1 e 1: tanto si rimettono lunghe uguali qui sotto
    const vp = raw(P),
      vn = raw(N);
    const flat = color.length === 3 && n !== 1;
    for (let k = 0, p = this.n * 3, q = this.n * 4; k < n; k++, p += 3, q += 4) {
      const f = vp.at + k * vp.step,
        h = vn.at + k * vn.step;
      const x = vp.a[f]!,
        y = vp.a[f + 1]!,
        z = vp.a[f + 2]!;
      pos[p] = m4[0]! * x + m4[4]! * y + m4[8]! * z + m4[12]!;
      pos[p + 1] = m4[1]! * x + m4[5]! * y + m4[9]! * z + m4[13]!;
      pos[p + 2] = m4[2]! * x + m4[6]! * y + m4[10]! * z + m4[14]!;
      const a = vn.a[h]!,
        b = vn.a[h + 1]!,
        c = vn.a[h + 2]!;
      const nx = m3[0]! * a + m3[3]! * b + m3[6]! * c,
        ny = m3[1]! * a + m3[4]! * b + m3[7]! * c,
        nz = m3[2]! * a + m3[5]! * b + m3[8]! * c;
      const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      nor[q] = Math.round(nx * l);
      nor[q + 1] = Math.round(ny * l);
      nor[q + 2] = Math.round(nz * l);
      const from = flat ? 0 : k * 3;
      for (let j = 0; j < 3; j++) {
        const v = color[from + j]!;
        col[p + j] = v;
        if (v > this.top) this.top = v;
      }
    }
    for (let k = 0; k < len; k++) idx[this.i + k] = this.n + (I ? I.array[k]! : k);
    this.n += n;
    this.i += len;
  }

  /** la sfera che contiene tutto: come computeBoundingSphere, senza passare da un Vector3 per ogni punto */
  private sphere(pos: Float32Array) {
    let x0 = Infinity,
      y0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity,
      z1 = -Infinity;
    for (let k = 0; k < pos.length; k += 3) {
      const x = pos[k]!,
        y = pos[k + 1]!,
        z = pos[k + 2]!;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    const x = (x0 + x1) / 2,
      y = (y0 + y1) / 2,
      z = (z0 + z1) / 2;
    let r = 0;
    for (let k = 0; k < pos.length; k += 3) {
      const dx = pos[k]! - x,
        dy = pos[k + 1]! - y,
        dz = pos[k + 2]! - z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d > r) r = d;
    }
    return new THREE.Sphere(new THREE.Vector3(x, y, z), Math.sqrt(r));
  }

  build() {
    const g = new THREE.BufferGeometry();
    const { n } = this;
    const pos = this.pos.slice(0, n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
    // sempre quattro numeri per colore (il quarto non si usa): se cambiasse da una mesh all'altra Three.js
    // cambierebbe programma a ogni disegno
    const bytes = this.top <= 1;
    const c = bytes ? new Uint8Array(n * 4) : new Float32Array(n * 4);
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 3; j++) {
        const v = this.col[k * 3 + j]!;
        c[k * 4 + j] = bytes ? Math.round(v * 255) : v;
      }
    g.setAttribute('color', new THREE.BufferAttribute(c, 4, bytes));
    const Index = n > 65535 ? Uint32Array : Uint16Array;
    g.setIndex(new THREE.BufferAttribute(new Index(this.idx.subarray(0, this.i)), 1));
    g.boundingSphere = this.sphere(pos);
    return g;
  }
}

/**
 * Raccoglie geometria statica e la fonde in poche mesh, una per riquadro della città:
 * pochi draw call e i riquadri fuori vista vengono scartati.
 */
export class StaticBatch {
  private chunks = new Map<string, Chunk>();

  constructor(private chunkSize = 64) {}

  /** color: uno per tutta la geometria, o tre numeri per vertice (Float32Array) */
  add(geo: THREE.BufferGeometry, matrix: THREE.Matrix4, color: RGB | Float32Array) {
    const key = `${Math.floor(matrix.elements[12]! / this.chunkSize)},${Math.floor(matrix.elements[14]! / this.chunkSize)}`;
    let c = this.chunks.get(key);
    if (!c) this.chunks.set(key, (c = new Chunk()));
    c.add(geo, matrix, color);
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
    for (const c of this.chunks.values()) group.add(new THREE.Mesh(c.build(), material));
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
      const pos = mesh.geometry.attributes.position!.array;
      for (let k = 0; k < pos.length; k += 3) {
        pos[k]! -= c.x;
        pos[k + 1]! -= c.y;
        pos[k + 2]! -= c.z;
      }
      mesh.geometry.boundingSphere!.center.set(0, 0, 0);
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
