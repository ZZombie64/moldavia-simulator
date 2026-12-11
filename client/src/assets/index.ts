import * as THREE from 'three';
import { clayMaterial, type RGB } from '../render/clay';
import { StaticBatch } from '../world/batch';
import { addLight, type BuildContext } from '../world/context';
import { BOTTINO } from './catalog/bottino';
import { CASA } from './catalog/casa';
import { CITTA } from './catalog/citta';
import { ESTERNI } from './catalog/esterni';
import { GARAGE } from './catalog/garage';
import { PERSONE } from './catalog/persone';
import { VEICOLI } from './catalog/veicoli';
import { Kit, type AssetDef, type Layer, type Part, type Shape } from './kit';

// La libreria: ogni modello visibile sta qui (vedi docs/assets.md), mai costruito a mano altrove.

export type { AssetDef, Category } from './kit';

export const ASSETS: AssetDef[] = [
  ...CASA,
  ...GARAGE,
  ...ESTERNI,
  ...CITTA,
  ...VEICOLI,
  ...PERSONE,
  ...BOTTINO,
];
const byId = new Map(ASSETS.map((a) => [a.id, a]));

export interface AssetOpts {
  /** colori degli slot da cambiare */
  colors?: Record<string, RGB>;
  variant?: string;
  /** generatore per i dettagli a caso (default: sempre lo stesso) */
  rnd?: () => number;
  /** scala uniforme */
  scale?: number;
  /** materiale con meno rumore, per cose piccole viste da vicino (mani, bottino) */
  fine?: boolean;
  /** il numero libero dell'asset (k.n): altezza del sedile, lato della porta… */
  n?: number;
}

// pochi vertici: la plastilina fa il rumore per vertice e sotto il VHS non si vede la differenza
const GEO: Record<Shape, THREE.BufferGeometry> = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(1, 9, 7),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
  cone: new THREE.ConeGeometry(1, 1, 12),
  capsule: new THREE.CapsuleGeometry(1, 1, 4, 10),
  torus: new THREE.TorusGeometry(1, 0.15, 6, 14),
  ring: new THREE.TorusGeometry(1, 0.3, 6, 14),
};
/** sfere piccole (pomelli, chicchi d'uva): ancora meno */
const SMALL_SPHERE = new THREE.SphereGeometry(1, 6, 4);
/** le capsule non si possono stirare: una geometria per misura */
const capsules = new Map<string, THREE.BufferGeometry>();
const geoOf = (p: Part) => {
  if (p.shape === 'capsule') {
    const key = `${p.size[0]}|${p.size[1]}`;
    let g = capsules.get(key);
    if (!g) capsules.set(key, (g = new THREE.CapsuleGeometry(p.size[0], p.size[1], 4, 10)));
    return g;
  }
  return p.shape === 'sphere' && Math.max(...p.size) < 0.06 ? SMALL_SPHERE : GEO[p.shape];
};

/** generatore a caso col suo seme (per dare a ogni cespuglio la sua forma senza toccare quello della città) */
export function seededRnd(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getAsset(id: string): AssetDef {
  const a = byId.get(id);
  if (!a) throw new Error(`asset sconosciuto: ${id}`);
  return a;
}

/** Le parti di un asset con colori e variante risolti. */
export function buildKit(id: string, o: AssetOpts = {}) {
  const def = getAsset(id);
  const k = new Kit(
    { ...def.slots, ...o.colors },
    o.variant ?? def.variants?.[0] ?? '',
    o.rnd ?? seededRnd(7),
    o.n ?? def.n ?? 0,
  );
  def.build(k);
  return k;
}
Kit.resolve = (id, colors, variant, rnd, n) => buildKit(id, { colors, variant: variant || undefined, rnd, n });

const pm = new THREE.Matrix4();
const pq = new THREE.Quaternion();
const pe = new THREE.Euler();
const pv = new THREE.Vector3();
const ps = new THREE.Vector3();

/** matrice di un pezzo nel sistema dell'asset */
function partMatrix(p: Part, out: THREE.Matrix4) {
  pq.setFromEuler(pe.set(p.rot?.[0] ?? 0, p.rot?.[1] ?? 0, p.rot?.[2] ?? 0));
  if (p.shape === 'capsule') ps.set(1, 1, 1);
  else ps.set(...p.size);
  return out.compose(pv.set(...p.pos), pq, ps);
}

/** mezze dimensioni del box che contiene il pezzo (nel suo sistema ruotato) */
function halfExtents(p: Part): [number, number, number] {
  switch (p.shape) {
    case 'box':
      return [p.size[0] / 2, p.size[1] / 2, p.size[2] / 2];
    case 'sphere':
      return [p.size[0], p.size[1], p.size[2]];
    case 'torus':
      return [p.size[0] * 1.15, p.size[1] * 1.15, p.size[0] * 0.15];
    case 'ring':
      return [p.size[0] * 1.3, p.size[1] * 1.3, p.size[2] * 0.3];
    case 'capsule':
      return [p.size[0], p.size[1] / 2 + p.size[0], p.size[0]];
    default:
      return [p.size[0], p.size[1] / 2, p.size[2]];
  }
}

const root = new THREE.Matrix4();
const full = new THREE.Matrix4();
const rq = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);
const cq = new THREE.Quaternion();
const ce = new THREE.Euler();
const cpos = new THREE.Vector3();
const cscale = new THREE.Vector3();

/**
 * Cuoce un asset nella geometria statica (città, appartamenti, garage): pezzi, collisori e luci.
 * Restituisce i punti con nome in coordinate del mondo.
 */
export function stampAsset(
  ctx: BuildContext,
  id: string,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  o: AssetOpts = {},
) {
  const k = buildKit(id, o);
  const s = o.scale ?? 1;
  rq.setFromAxisAngle(up, yaw);
  root.compose(pv.set(x, y, z), rq, ps.set(s, s, s));
  for (const p of k.parts) {
    if (p.layer !== 'hidden') {
      full.multiplyMatrices(root, partMatrix(p, pm));
      ctx[p.layer].add(geoOf(p), full, p.color);
    }
    if (p.solid) {
      const [hx, hy, hz] = halfExtents(p);
      // il collisore segue posizione e rotazione del pezzo, senza la sua scala
      full.multiplyMatrices(
        root,
        pm.compose(
          pv.set(...p.pos),
          pq.setFromEuler(pe.set(p.rot?.[0] ?? 0, p.rot?.[1] ?? 0, p.rot?.[2] ?? 0)),
          ps.set(1, 1, 1),
        ),
      );
      full.decompose(cpos, cq, cscale);
      ce.setFromQuaternion(cq, 'XYZ');
      ctx.phys.box(cpos.x, cpos.y, cpos.z, hx * s, hy * s, hz * s, [ce.x, ce.y, ce.z]);
    }
  }
  for (const l of k.lights) {
    const w = new THREE.Vector3(...l.pos).applyMatrix4(root);
    addLight(ctx, w.x, w.y, w.z, l.color, l.intensity, l.range);
  }
  return Object.fromEntries(
    k.anchors.map((a) => [a.name, new THREE.Vector3(...a.pos).applyMatrix4(root)]),
  ) as Record<string, THREE.Vector3>;
}

type Mats = Record<'clay' | 'glow' | 'decal', THREE.Material>;
const mats = new Map<boolean, Mats>();
function meshMats(fine = false) {
  let m = mats.get(fine);
  if (!m) {
    const amp = fine ? 0.004 : 0.01,
      freq = fine ? 14 : 4;
    const decal = clayMaterial({ vertexColors: true, amp, freq });
    decal.polygonOffset = true;
    decal.polygonOffsetFactor = -2;
    decal.polygonOffsetUnits = -4;
    m = {
      clay: clayMaterial({ vertexColors: true, amp, freq }),
      glow: clayMaterial({ vertexColors: true, unlit: true, amp: 0, freq: 1 }),
      decal,
    };
    mats.set(fine, m);
  }
  return m;
}

/**
 * Costruisce un asset come oggetto mobile. I pezzi con etichetta stanno in `tags[nome]`,
 * un gruppo figlio da accendere, spegnere o muovere a parte.
 */
export function assetMesh(id: string, o: AssetOpts = {}) {
  const k = buildKit(id, o);
  const group = new THREE.Group();
  group.name = id;
  const batches = new Map<string, StaticBatch>();
  const pivots = new Map(k.anchors.map((a) => [a.name, new THREE.Vector3(...a.pos)]));
  const shift = new THREE.Matrix4();
  for (const p of k.parts) {
    if (p.layer === 'hidden') continue;
    const key = `${p.tag ?? ''}|${p.layer}`;
    let b = batches.get(key);
    if (!b) batches.set(key, (b = new StaticBatch(1e6)));
    // i pezzi di un gruppo col perno si spostano attorno al perno
    const pv0 = p.tag ? pivots.get(p.tag) : undefined;
    const mat = partMatrix(p, pm);
    if (pv0) mat.premultiply(shift.makeTranslation(-pv0.x, -pv0.y, -pv0.z));
    b.add(geoOf(p), mat, p.color);
  }
  const tags: Record<string, THREE.Group> = {};
  const m = meshMats(o.fine);
  for (const [key, b] of batches) {
    const [tag, layer] = key.split('|') as [string, Exclude<Layer, 'hidden'>];
    const g = b.build(m[layer]);
    if (tag) {
      if (!tags[tag]) {
        tags[tag] = new THREE.Group();
        tags[tag].name = tag;
        const pv0 = pivots.get(tag);
        if (pv0) tags[tag].position.copy(pv0);
      }
      tags[tag].add(...g.children);
    } else group.add(...g.children);
  }
  for (const t of Object.values(tags)) group.add(t);
  if (o.scale) group.scale.setScalar(o.scale);
  const anchors = Object.fromEntries(
    k.anchors.map((a) => [a.name, new THREE.Vector3(...a.pos)]),
  ) as Record<string, THREE.Vector3>;
  return { group, tags, anchors, lights: k.lights };
}
