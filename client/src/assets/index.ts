import * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import { clayDecal, clayMaterial, type RGB } from '../render/clay';
import { StaticBatch } from '../world/batch';
import { addLight, type BuildContext } from '../world/context';
import { ABITANTI } from './catalog/persone/abitanti';
import { APPESI } from './catalog/casa/appesi';
import { ARMI } from './catalog/oggetti/armi';
import { ARSENALE } from './catalog/oggetti/arsenale';
import { ARREDI } from './catalog/casa/arredi';
import { TEMA } from './catalog/casa/tema';
import { ATTREZZI } from './catalog/oggetti/attrezzi';
import { BORSE } from './catalog/oggetti/borse';
import { BOTTINO } from './catalog/oggetti/bottino';
import { CASA } from './catalog/casa/casa';
import { CITTA } from './catalog/citta/citta';
import { COLPI } from './catalog/casa/colpi';
import { VILLETTE } from './catalog/casa/villette';
import { NASCONDIGLI } from './catalog/casa/nascondigli';
import { CORTILI } from './catalog/citta/cortili';
import { SCALA_CROLLATA } from './catalog/citta/scalaCrollata';
import { ARREDO_EDIFICI } from './catalog/citta/edifici';
import { ESTERNI } from './catalog/citta/esterni';
import { ARREDO_MERCATO } from './catalog/citta/mercato';
import { SCALA_BALLATOIO } from './catalog/citta/scalaBallatoio';
import { SCALE_INTERNE } from './catalog/citta/scaleInterne';
import { GARAGE } from './catalog/citta/garage';
import { LUSSO } from './catalog/citta/lusso';
import { NEGOZI } from './catalog/negozi/negozi';
import { SPESA } from './catalog/negozi/spesa';
import { PALAZZO19 } from './catalog/citta/palazzo19';
import { QUARTIERE_EST } from './catalog/citta/quartiereEst';
import { QUARTIERE_OVEST } from './catalog/citta/quartiereOvest';
import { SCALA_PORTINAIA } from './catalog/citta/scalaPortinaia';
import { VERDE } from './catalog/citta/verde';
import { VESTITI } from './catalog/negozi/vestiti';
import { PROFUMINI } from './catalog/oggetti/profumini';
import { TROFEI } from './catalog/oggetti/trofei';
import { NAVI } from './catalog/citta/navi';
import { PORTO } from './catalog/navi/porto';
import { CONFINI } from './catalog/navi/confini';
import { ARREDO_NAVI } from './catalog/navi/arredo';
import { BANCA } from './catalog/navi/banca';
import { CITTA_NAVI } from './catalog/navi/citta';
import { UFFICIO } from './catalog/navi/ufficio';
import { PERSONE } from './catalog/persone/persone';
import { VEICOLI } from './catalog/veicoli/veicoli';
import { posedParts, skinnedMesh } from './gente';
import { Kit, type AssetDef, type Layer, type Part, type Shape } from './kit';

// La libreria: ogni modello visibile sta qui (vedi docs/assets.md), mai costruito a mano altrove.

export type { AssetDef, Category } from './kit';

export const ASSETS: AssetDef[] = [
  ...CASA,
  ...ARREDI,
  ...TEMA,
  ...APPESI,
  ...GARAGE,
  ...LUSSO,
  ...ARMI,
  ...ARSENALE,
  ...ATTREZZI,
  ...CORTILI,
  ...QUARTIERE_EST,
  ...QUARTIERE_OVEST,
  ...SCALA_CROLLATA,
  ...ESTERNI,
  ...ARREDO_EDIFICI,
  ...ARREDO_MERCATO,
  ...SCALA_BALLATOIO,
  ...SCALE_INTERNE,
  ...CITTA,
  ...PALAZZO19,
  ...VERDE,
  ...SCALA_PORTINAIA,
  ...NEGOZI,
  ...SPESA,
  ...VESTITI,
  ...TROFEI,
  ...PROFUMINI,
  ...VEICOLI,
  ...NAVI,
  ...PORTO,
  ...CONFINI,
  ...ARREDO_NAVI,
  ...BANCA,
  ...CITTA_NAVI,
  ...UFFICIO,
  ...PERSONE,
  ...BOTTINO,
  ...BORSE,
  ...ABITANTI,
  ...COLPI,
  ...VILLETTE,
  ...NASCONDIGLI,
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
  /** stiramento per asse, nelle coordinate del modello (x davanti, y su, z): oltre a scale */
  stretch?: [number, number, number];
  /** materiale con meno rumore, per cose piccole viste da vicino (mani, bottino) */
  fine?: boolean;
  /** quasi senza rumore: strati spessi un millimetro (profumini), che gonfiandosi si mescolerebbero */
  tiny?: boolean;
  /** il numero libero dell'asset (k.n): altezza del sedile, lato della porta… */
  n?: number;
  /** solo stampAsset: pezzi da lasciar fuori, per tag (la porta della casetta, che si apre a parte) */
  skip?: string[];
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
  if (p.geo) return p.geo;
  if (p.shape === 'capsule') {
    const key = `${p.size[0]}|${p.size[1]}`;
    let g = capsules.get(key);
    if (!g) capsules.set(key, (g = new THREE.CapsuleGeometry(p.size[0], p.size[1], 4, 10)));
    return g;
  }
  return p.shape === 'sphere' && Math.max(...p.size) < 0.06 ? SMALL_SPHERE : GEO[p.shape];
};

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
    o.rnd ?? mulberry32(7),
    o.n ?? def.n ?? 0,
  );
  def.build(k);
  return k;
}
Kit.resolve = (id, colors, variant, rnd, n) =>
  buildKit(id, { colors, variant: variant || undefined, rnd, n });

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

/** ingombro di un asset nel suo sistema: [x0, x1, y0, y1, z0, z1] (serve a trovargli posto) */
export function assetBounds(id: string, o: AssetOpts = {}) {
  const b: [number, number, number, number, number, number] = [
    Infinity,
    -Infinity,
    Infinity,
    -Infinity,
    Infinity,
    -Infinity,
  ];
  const r = new THREE.Matrix4();
  for (const p of buildKit(id, o).parts) {
    const h = halfExtents(p);
    partMatrix(p, pm);
    const e = r.makeRotationFromQuaternion(pq).elements;
    for (let a = 0; a < 3; a++) {
      // il pezzo ruotato: le mezze misure proiettate sull'asse
      const half = Math.abs(e[a]!) * h[0] + Math.abs(e[a + 4]!) * h[1] + Math.abs(e[a + 8]!) * h[2];
      b[a * 2] = Math.min(b[a * 2]!, p.pos[a]! - half);
      b[a * 2 + 1] = Math.max(b[a * 2 + 1]!, p.pos[a]! + half);
    }
  }
  return b;
}

const DARK_GLASS: RGB = [0.3, 0.33, 0.36];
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
  const [sx, sy, sz] = o.stretch ?? [1, 1, 1];
  rq.setFromAxisAngle(up, yaw);
  root.compose(pv.set(x, y, z), rq, ps.set(s * sx, s * sy, s * sz));
  // la gente cotta nella città: lo stesso modello, fermo nella sua posa
  const people = k.parts.filter((p) => p.skin);
  if (people.length)
    for (const { geo, part } of posedParts(
      people,
      (p) => partMatrix(p, new THREE.Matrix4()),
      seatOf(id, o),
    ))
      ctx[part.layer === 'glow' ? 'glow' : 'clay'].add(geo, root, part.colors!);
  for (const p of k.parts) {
    if (p.skin || (p.tag && o.skip?.includes(p.tag))) continue;
    if (p.layer !== 'hidden') {
      full.multiplyMatrices(root, partMatrix(p, pm));
      // il vetro cotto nella città è un vetro scuro pieno (niente trasparenze nella geometria statica)
      if (p.layer === 'glass')
        ctx.glow.add(
          geoOf(p),
          full,
          p.colors?.map((v, i) => v * DARK_GLASS[i % 3]!) ??
            (p.color.map((v, i) => v * DARK_GLASS[i]!) as RGB),
        );
      else ctx[p.layer].add(geoOf(p), full, p.colors ?? p.color);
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
      ctx.phys.still(cpos.x, cpos.y, cpos.z, hx * s * sx, hy * s * sy, hz * s * sz, [
        ce.x,
        ce.y,
        ce.z,
      ]);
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

/** il numero libero di una persona: sedile, a terra, o in piedi se non lo dice nessuno */
const seatOf = (id: string, o: AssetOpts) => o.n ?? getAsset(id).n ?? -1;

type Mats = Record<'clay' | 'glow' | 'decal' | 'glass', THREE.Material>;
/** quanto si gonfia la plastilina: [ampiezza, frequenza, di quanto vengono avanti gli strati sottili] */
const GRAIN = {
  normale: [0.01, 4, undefined],
  fine: [0.004, 14, undefined],
  minuta: [0.0004, 60, undefined],
  // lamiera: pannelli sottili che si toccano. Gonfiandosi di un centimetro aprivano le giunture e si
  // attraversavano (e, dato che il rumore sta nel mondo, cambiavano mentre la macchina andava)
  lamiera: [0.0015, 5, 0.006],
} as const;
const mats = new Map<keyof typeof GRAIN, Mats>();
function meshMats(grain: keyof typeof GRAIN) {
  let m = mats.get(grain);
  if (!m) {
    const [amp, freq, pull] = GRAIN[grain];
    m = {
      clay: clayMaterial({ vertexColors: true, amp, freq }),
      glow: clayMaterial({ vertexColors: true, unlit: true, amp: 0, freq: 1 }),
      decal: clayDecal({ vertexColors: true, amp, freq, pull }),
      glass: clayMaterial({ vertexColors: true, amp: 0, freq: 1, opacity: 0.45 }),
    };
    mats.set(grain, m);
  }
  return m;
}

/**
 * Costruisce un asset come oggetto mobile. I pezzi con etichetta stanno in `tags[nome]`,
 * un gruppo figlio da accendere, spegnere o muovere a parte.
 */
export function assetMesh(id: string, o: AssetOpts = {}) {
  const k = buildKit(id, o);
  const people = k.parts.filter((p) => p.skin);
  if (people.length) {
    // la gente: una pelle sola con le ossa, che sono i suoi tags (gente.ts)
    const colors = Object.entries(k.c).map(([slot, c]) => slot + c.join());
    const model = [id, k.variant, ...people.map((p) => p.colors!.length), ...colors].join('|');
    const place = (p: Part) => partMatrix(p, new THREE.Matrix4());
    const m = skinnedMesh(model, people, place, seatOf(id, o), k.variant === 'bimbo');
    m.group.name = id;
    if (o.scale) m.group.scale.setScalar(o.scale);
    return { ...m, anchors: {} as Record<string, THREE.Vector3>, lights: k.lights };
  }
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
    b.add(geoOf(p), mat, p.colors ?? p.color);
  }
  const tags: Record<string, THREE.Group> = {};
  const m = meshMats(
    o.tiny ? 'minuta' : o.fine ? 'fine' : getAsset(id).cat === 'veicoli' ? 'lamiera' : 'normale',
  );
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
  if (o.stretch) group.scale.multiply(new THREE.Vector3(...o.stretch));
  const anchors = Object.fromEntries(
    k.anchors.map((a) => [a.name, new THREE.Vector3(...a.pos)]),
  ) as Record<string, THREE.Vector3>;
  /** tutto il corpo di una persona (gente.ts); negli altri asset è il gruppo stesso */
  return { group, tags, body: group, anchors, lights: k.lights };
}
