import * as THREE from 'three';
import { settings } from '../base/settings';

/** Quanto si disegna, secondo la qualità scelta nelle impostazioni. */
export interface Quality {
  /** dettagli piccoli delle facciate: fino a quanti metri */
  detail: number;
  /** scale e appartamenti dei palazzi aperti, visti da fuori: fino a quanti metri */
  inside: number;
  /** fin dove la plastilina è bitorzoluta: più in là un bitorzolo è meno di un pixel */
  rough: number;
  /** cose che si vedono piccole così (raggio diviso distanza) non si disegnano */
  tiny: number;
  /** l'erba del prato attorno a chi guarda: fino a quanti metri (0: niente) */
  grass: number;
  /** ditate, grana e riflessi sulle superfici */
  grain: boolean;
  /** ombre del sole e della luna: lato della mappa in punti (0: niente) */
  sunMap: number;
  /** le cose fanno ombra nella luce della torcia */
  torchShade: boolean;
  /** quante lampade hanno la loro ombra, e quante facce se ne ridisegnano a ogni fotogramma */
  lampShades: number;
  lampFaces: number;
}

const QUALITY: Record<typeof settings.quality, Quality> = {
  low: {
    detail: 30,
    inside: 40,
    rough: 10,
    tiny: 0.02,
    grass: 0,
    grain: false,
    sunMap: 0,
    torchShade: false,
    lampShades: 0,
    lampFaces: 0,
  },
  medium: {
    detail: 45,
    inside: 60,
    rough: 25,
    tiny: 0.012,
    grass: 16,
    grain: true,
    sunMap: 1024,
    torchShade: true,
    lampShades: 2,
    lampFaces: 1,
  },
  high: {
    detail: 60,
    inside: 90,
    rough: 45,
    tiny: 0.008,
    grass: 28,
    grain: true,
    sunMap: 1536,
    torchShade: true,
    lampShades: 4,
    lampFaces: 1,
  },
};
export const quality = () => QUALITY[settings.quality];

/** quanto è grande una cosa attorno al suo punto; si misura la prima volta (e di nuovo se le si aggancia qualcosa) */
const sizes = new WeakMap<THREE.Object3D, { r: number; parts: number }>();
const ball = new THREE.Sphere();
const inv = new THREE.Matrix4();
const rel = new THREE.Matrix4();
function sizeOf(o: THREE.Object3D) {
  const known = sizes.get(o);
  if (known?.parts === o.children.length) return known.r;
  let r = 0;
  o.updateWorldMatrix(true, true);
  inv.copy(o.matrixWorld).invert();
  o.traverse((m) => {
    // le copie di una InstancedMesh stanno ovunque
    if ((m as THREE.InstancedMesh).isInstancedMesh) r = Infinity;
    if (!(m as THREE.Mesh).isMesh) return;
    const g = (m as THREE.Mesh).geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    ball.copy(g.boundingSphere!).applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld));
    r = Math.max(r, ball.center.length() + ball.radius);
  });
  // chi sta nell'origine ha le parti sparse per il mondo (la città, i gruppi di comodo), e chi non ha mesh non costa
  const loose = !(r > 0) || o.position.lengthSq() === 0;
  r = (loose ? Infinity : r) * Math.max(o.scale.x, o.scale.y, o.scale.z, 1);
  sizes.set(o, { r, parts: o.children.length });
  return r;
}

/**
 * Per un fotogramma, i gruppi `roots` tengono solo i figli che contano: non quelli nascosti (di notte due terzi della
 * scena: chi dorme altrove, i passanti di giorno) e non quelli grandi meno di un pixel o due (trappole, tubi e
 * telefoni nelle case lontane: erano la metà dei disegni). Ognuno va messo nel mondo col suo punto. Restituisce come
 * rimettere tutto com'era, da chiamare dopo il disegno
 */
export function lighten(roots: THREE.Object3D[], at: THREE.Vector3) {
  const { tiny } = quality();
  return only(
    roots,
    (c) =>
      c.visible && (c.position.distanceTo(at) < 15 || sizeOf(c) > c.position.distanceTo(at) * tiny),
  );
}

/** lascia sotto le radici solo le cose a meno di `reach` metri da `at` (per l'ombra di una luce); poi rimette tutto */
export function within(
  roots: THREE.Object3D[],
  at: THREE.Vector3,
  reach: number,
  skip: THREE.Object3D[] = [],
) {
  return only(roots, (c) => !skip.includes(c) && c.position.distanceTo(at) < reach + sizeOf(c));
}

function only(roots: THREE.Object3D[], keep: (c: THREE.Object3D) => boolean) {
  const all = roots.map((o) => o.children);
  roots.forEach((o, i) => {
    o.children = all[i]!.filter((c) => roots.includes(c) || keep(c));
  });
  return () => roots.forEach((o, i) => (o.children = all[i]!));
}
