import * as THREE from 'three';
import { WEAPONS, type ShotHit, type Weapon } from '@game/shared';

// Chi prende un colpo: la pistola il primo sulla linea, la doppietta tutti quelli nel cono dei pallini.
// Lo decide chi spara, da quello che vede; gli agenti poi li stende il capo, che li simula. La spinta
// si ricava da arma e traiettoria: ogni client calcola la stessa, così il volo si somiglia ovunque.
// Ogni bersaglio è fatto di capsule che seguono la posa vera: in piedi, accovacciato, seduto, a letto, a
// terra (quelle del ragdoll). Fra le gambe e sopra la spalla si passa, e chi sta accucciato è basso.

/** un pezzo di corpo: il segmento da a a b, grosso r */
export interface Capsule {
  a: THREE.Vector3;
  b: THREE.Vector3;
  r: number;
}
export interface ShotTarget {
  hit: ShotHit;
  parts: Capsule[];
  /** quanto oltre il punto d'arrivo si può ancora essere presi: chi ha un corpo fisico suo ferma il colpo prima */
  slack?: number;
}

/** capsule scritte nel sistema di chi le porta: piedi in `at`, davanti = -z girato di yaw */
type Local = readonly [
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  r: number,
];
const up = new THREE.Vector3(0, 1, 0);
export const placed = (local: readonly Local[], at: THREE.Vector3, yaw: number): Capsule[] =>
  local.map(([a, b, r]) => ({
    a: new THREE.Vector3(...a).applyAxisAngle(up, yaw).add(at),
    b: new THREE.Vector3(...b).applyAxisAngle(up, yaw).add(at),
    r,
  }));

/** testa, busto con le spalle, gambe: le misure della gente e dei pupazzi */
export const STANDING: Local[] = [
  [[0, 1.5, 0], [0, 1.62, 0], 0.2],
  [[0, 0.78, 0], [0, 1.16, 0], 0.27],
  [[-0.12, 0.08, 0], [-0.12, 0.6, 0], 0.11],
  [[0.12, 0.08, 0], [0.12, 0.6, 0], 0.11],
  [[-0.3, 0.75, 0], [-0.3, 1.15, 0], 0.09],
  [[0.3, 0.75, 0], [0.3, 1.15, 0], 0.09],
];
/** un bambino in piedi: la persona in piccolo (catalog/persone, scala 0,62) */
export const KID: Local[] = STANDING.map(([a, b, r]) => [
  [a[0] * 0.62, a[1] * 0.62, a[2] * 0.62],
  [b[0] * 0.62, b[1] * 0.62, b[2] * 0.62],
  r * 0.7,
]);
/** accovacciato (characters/wobble.ts): bacino a 30 cm, busto piegato in avanti */
export const CROUCHED: Local[] = [
  [[0, 1.02, -0.45], [0, 1.12, -0.48], 0.2],
  [[0, 0.45, -0.08], [0, 0.78, -0.28], 0.27],
  [[-0.14, 0.1, -0.05], [-0.14, 0.35, -0.3], 0.13],
  [[0.14, 0.1, -0.05], [0.14, 0.35, -0.3], 0.13],
];
/** seduto per terra, legato */
export const SEATED: Local[] = [
  [[0, 0.9, 0], [0, 1.02, 0], 0.2],
  [[0, 0.22, 0], [0, 0.6, 0], 0.27],
  [[0, 0.1, -0.1], [0, 0.1, -0.65], 0.14],
];
export const DOG_UP: Local[] = [
  [[0, 0.42, -0.2], [0, 0.42, 0.2], 0.17],
  [[0, 0.6, -0.34], [0, 0.57, -0.5], 0.13],
  [[0, 0.06, -0.2], [0, 0.3, -0.2], 0.11],
  [[0, 0.06, 0.2], [0, 0.3, 0.2], 0.11],
];

const ray = new THREE.Ray();
const onRay = new THREE.Vector3();
const onSeg = new THREE.Vector3();

/** distanza a cui il colpo entra nel bersaglio, e in che pezzo; altrimenti null */
function entry(
  weapon: Weapon,
  from: THREE.Vector3,
  dir: THREE.Vector3,
  len: number,
  t: ShotTarget,
) {
  const w = WEAPONS[weapon];
  let best: { a: number; part: number } | null = null;
  ray.set(from, dir);
  for (const [part, p] of t.parts.entries()) {
    const off = Math.sqrt(ray.distanceSqToSegment(p.a, p.b, onRay, onSeg));
    const along = onRay.sub(from).dot(dir);
    // i pallini si aprono: più lontano, più largo
    if (along <= 0 || off > p.r + along * w.spread) continue;
    const at = along - Math.sqrt(Math.max(0, p.r * p.r - off * off));
    if (at > Math.min(len, w.range) + (t.slack ?? 0.08)) continue;
    if (!best || at < best.a) best = { a: at, part };
  }
  return best;
}

/** il punto più in mezzo del bersaglio (il pezzo più grosso) */
const centre = (t: ShotTarget) => {
  const p = t.parts.reduce((a, b) => (b.r > a.r ? b : a));
  return p.a.clone().lerp(p.b, 0.5);
};

export function pickHits(
  weapon: Weapon,
  from: THREE.Vector3,
  to: THREE.Vector3,
  targets: ShotTarget[],
  blocked: (a: THREE.Vector3, b: THREE.Vector3, margin: number) => boolean,
): ShotHit[] {
  const dir = to.clone().sub(from);
  const line = dir.length();
  dir.normalize();
  // i pallini si aprono: contano fino in fondo, anche se quello in mezzo si è fermato su uno stipite
  const len = weapon === 'fucile' ? WEAPONS.fucile.range : line;
  const got = targets
    .map((t) => ({ t, ...(entry(weapon, from, dir, len, t) ?? { a: null, part: -1 }) }))
    .filter(
      (x) =>
        x.a !== null &&
        (weapon !== 'fucile' || !blocked(from, centre(x.t), (x.t.slack ?? 0.2) + 0.25)),
    )
    .sort((x, y) => x.a! - y.a!)
    // le guardie della banca: la testa è sempre il primo pezzo
    .map((x) =>
      x.t.hit.who === 'banca' && x.part === 0 ? { ...x.t.hit, head: true as const } : x.t.hit,
    );
  return got.slice(0, weapon === 'fucile' ? 6 : 1);
}

/** la spinta di chi è stato preso: la doppietta da vicino fa volare */
export function shotPush(
  weapon: Weapon,
  from: THREE.Vector3,
  to: THREE.Vector3,
  at: THREE.Vector3,
) {
  const w = WEAPONS[weapon];
  const d = at.distanceTo(from);
  const k = w.push * (weapon === 'fucile' ? 1.25 - 0.75 * Math.min(1, d / w.range) : 1);
  return to
    .clone()
    .sub(from)
    .setY(0)
    .normalize()
    .multiplyScalar(k)
    .setY(weapon === 'fucile' ? 2 + k * 0.28 : 2.5);
}
