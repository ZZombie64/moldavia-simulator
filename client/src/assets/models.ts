import * as THREE from 'three';
import type { RGB } from '../render/clay';
import { boneIndex } from './gente';
import type { Anchor, Layer, Part, V3 } from './kit';

// I modelli fatti in Blender, letti come pezzi della libreria: dopo averli caricati (assets/blender.ts) si
// mettono in un asset con `k.model('cestino')` e si usano come tutti gli altri (stampAsset, assetMesh,
// galleria). Cosa vogliono dire i nomi degli oggetti: docs/assets.md, «Modelli fatti in Blender».

/** Pezzo di un modello: un «box» grande quanto il suo ingombro, con dentro la forma vera. */
interface ModelPart extends Part {
  /** colore_<slot>: il colore lo sceglie l'asset, dal file si tiene solo quanto è più chiaro o più scuro */
  slot?: string;
  shades?: Float32Array;
}
interface Model {
  parts: ModelPart[];
  anchors: Anchor[];
}
const models = new Map<string, Model>();

const LAYERS: Record<string, Layer> = { luce: 'glow', vetro: 'glass', piatto: 'decal' };
interface Meaning {
  layer: Layer;
  tag?: string;
  slot?: string;
}

const c = new THREE.Color();
const lum = (r: number, g: number, b: number) => r * 0.3 + g * 0.59 + b * 0.11;

/** colori del file come li vuole il gioco: quelli dei vertici o, se non ci sono, quello del materiale */
function colorsOf(mesh: THREE.Mesh, file: string) {
  const n = mesh.geometry.attributes.position!.count;
  const { color, color_1 } = mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
  // coi colori non collegati al materiale, Blender mette davanti un gruppo tutto bianco
  const blank = (a: THREE.BufferAttribute) =>
    Array.from({ length: n * 3 }, (_, i) => a.getComponent(Math.floor(i / 3), i % 3)).every(
      (v) => v === 1,
    );
  const src = color && color_1 && blank(color) ? color_1 : color;
  const mat = mesh.material as THREE.MeshStandardMaterial;
  if (mat.map) console.warn(`${file}: «${mesh.name}» ha una texture, il gioco usa solo i colori`);
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    if (src) c.fromBufferAttribute(src, i);
    else c.copy(mat.color);
    // il file ha i colori lineari; il gioco usa i numeri così come si vedono
    c.convertLinearToSRGB().toArray(out, i * 3);
  }
  return out;
}

const box = new THREE.Box3();
const size = new THREE.Vector3();
const mid = new THREE.Vector3();
const quat = new THREE.Quaternion();
const scale = new THREE.Vector3();
const eul = new THREE.Euler();

/** forma portata in un cubo di lato 1 attorno al centro: così `pos` e `size` sono l'ingombro, come per i box */
function unitGeometry(mesh: THREE.Mesh) {
  const src = mesh.geometry;
  const n = src.attributes.position!.count;
  const g = new THREE.BufferGeometry();
  const copy = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) out.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
    return new THREE.BufferAttribute(out, 3);
  };
  g.setAttribute('position', copy(src.attributes.position!));
  const index = src.index ? Array.from(src.index.array) : Array.from({ length: n }, (_, i) => i);
  // specchiato in Blender senza applicare la scala: i triangoli vanno rigirati
  if (mesh.matrixWorld.determinant() < 0)
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1]!, index[i]!];
  g.setIndex(index);
  if (src.attributes.normal) g.setAttribute('normal', copy(src.attributes.normal));
  g.applyMatrix4(mesh.matrixWorld);
  if (!src.attributes.normal) g.computeVertexNormals();
  // StaticBatch fonde solo geometrie con gli stessi attributi delle forme di base
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeBoundingBox();
  g.boundingBox!.getCenter(mid);
  g.boundingBox!.getSize(size).max(scale.setScalar(0.001)); // un foglio non ha spessore
  g.translate(-mid.x, -mid.y, -mid.z).scale(1 / size.x, 1 / size.y, 1 / size.z);
  return { geo: g, pos: mid.toArray() as V3, size: size.toArray() as V3 };
}

/** ossa e pesi di una persona (blender/gente): il numero dell'osso è il suo posto in gente.ts */
function skinOf(mesh: THREE.SkinnedMesh) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes as Record<
    string,
    THREE.BufferAttribute
  >;
  const to = mesh.skeleton.bones.map((b) => boneIndex(String(b.userData.name ?? b.name)));
  const n = skinIndex!.count * 4;
  const joints = new Uint8Array(n),
    weights = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    joints[i] = to[skinIndex!.getComponent(i >> 2, i % 4)] ?? 0;
    weights[i] = skinWeight!.getComponent(i >> 2, i % 4);
  }
  return { joints, weights };
}

/** Legge un file già aperto: `file` è il nome senza cartella né estensione («steccato-storto»). */
export function addModel(file: string, scene: THREE.Object3D) {
  const model: Model = { parts: [], anchors: [] };
  scene.updateMatrixWorld(true);
  const visit = (o: THREE.Object3D, from: Meaning) => {
    const own = { ...from };
    // «pezzo_anta.001» → pezzo, anta (Blender numera i doppioni)
    const name = String(o.userData.name ?? '').replace(/\.\d+$/, '');
    const cut = name.indexOf('_');
    const kind = name.slice(0, Math.max(cut, 0)).toLowerCase();
    const what = name.slice(cut + 1);
    if (LAYERS[kind]) own.layer = LAYERS[kind];
    else if (kind === 'colore') own.slot = what;
    else if (kind === 'pezzo') own.tag = what;
    else if (kind === 'col') own.layer = 'hidden';
    if (kind === 'punto' || (kind === 'pezzo' && !model.anchors.some((a) => a.name === what)))
      model.anchors.push({
        name: what,
        pos: o.getWorldPosition(new THREE.Vector3()).toArray() as V3,
      });
    if (o instanceof THREE.Mesh) {
      if (own.layer === 'hidden') model.parts.push(collider(o));
      else {
        const colors = colorsOf(o, file);
        const part: ModelPart = {
          shape: 'box',
          ...unitGeometry(o),
          color: [1, 1, 1],
          colors,
          layer: own.layer,
          solid: false,
          tag: own.tag,
          skin: o instanceof THREE.SkinnedMesh ? skinOf(o) : undefined,
        };
        if (own.slot) {
          part.slot = own.slot;
          const l = new Float32Array(colors.length / 3).map((_, i) =>
            lum(colors[i * 3]!, colors[i * 3 + 1]!, colors[i * 3 + 2]!),
          );
          const mean = l.reduce((a, b) => a + b, 0) / l.length || 1;
          part.shades = l.map((v) => v / mean);
        }
        model.parts.push(part);
      }
    }
    for (const child of o.children) visit(child, own);
  };
  visit(scene, { layer: 'clay' });
  models.set(file, model);
}

/** la scatola che contiene l'oggetto `col_…`, girata come lui */
function collider(mesh: THREE.Mesh): Part {
  box.setFromBufferAttribute(mesh.geometry.attributes.position as THREE.BufferAttribute);
  box.getSize(size);
  const pos = box.getCenter(new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
  mesh.matrixWorld.decompose(mid, quat, scale);
  eul.setFromQuaternion(quat, 'XYZ');
  return {
    shape: 'box',
    pos: pos.toArray() as V3,
    size: size
      .multiply(scale)
      .toArray()
      .map((v) => Math.max(Math.abs(v), 0.001)) as V3,
    rot: [eul.x, eul.y, eul.z],
    color: [0, 0, 0],
    layer: 'hidden',
    solid: true,
  };
}

/** C'è un file per questo id (e variante, se data)? */
export const hasModel = (id: string, variant = '') => models.has(variant ? `${id}-${variant}` : id);

/** I pezzi di un modello coi colori scelti. Con una variante si usa `<id>-<variante>.glb`, se c'è. */
export function getModel(id: string, variant: string, slots: Record<string, RGB>) {
  const m = models.get(`${id}-${variant}`) ?? models.get(id);
  if (!m)
    throw new Error(
      `modello di Blender non trovato: blender/${id}/${variant ? `${id}-${variant}.glb o ` : ''}${id}.glb`,
    );
  const parts = m.parts.map(({ slot, shades, ...p }): Part => {
    const dye = slot && slots[slot];
    if (!dye || !shades) return { ...p };
    const colors = new Float32Array(shades.length * 3);
    shades.forEach((f, i) => colors.set([dye[0] * f, dye[1] * f, dye[2] * f], i * 3));
    return { ...p, colors };
  });
  return { parts, anchors: m.anchors.map((a) => ({ ...a })) };
}
