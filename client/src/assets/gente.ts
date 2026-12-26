import * as THREE from 'three';
import { clayMaterial } from '../render/clay';
import type { Part } from './kit';
import { bindSkeleton } from './skeletons';

// La gente (blender/gente/): un modello solo a testa, con le ossa dentro. In piedi, seduto, a letto, sul divano,
// legato o a terra è sempre lo stesso: qui si muovono le ossa, i vertici restano quelli (e la geometria è una sola,
// condivisa fra tutte le pose). Le ossa sono i `tags` di assetMesh, come nel pupazzo della banda: chi li fa camminare
// (characters/wobble.ts) o cadere (characters/ragdoll.ts) non sa che sotto c'è uno scheletro.
// Davanti −z, origine ai piedi. Una rotazione positiva attorno a x porta in avanti gambe e braccia.

type P3 = [number, number, number];

/** anca, ginocchio e statura delle ossa: gli stessi numeri di blender/gente/corpo.py */
const HIP = 0.62;
const KNEE = 0.34;
const THIGH = HIP - KNEE;

/** le ossa: perno da fermo e osso a cui sono attaccate */
const BONES: { tag: string; at: P3; parent?: string }[] = [
  { tag: 'busto', at: [0, HIP, 0] },
  { tag: 'testa', at: [0, 1.27, 0] },
  { tag: 'palpebre', at: [0, 1.545, -0.142], parent: 'testa' },
  ...[-1, 1].flatMap((s): { tag: string; at: P3; parent?: string }[] => {
    const side = s < 0 ? 's' : 'd';
    return [
      { tag: `braccio-${side}`, at: [s * 0.265, 1.18, 0] },
      { tag: `avambraccio-${side}`, at: [s * 0.325, 0.93, 0], parent: `braccio-${side}` },
      { tag: `gamba-${side}`, at: [s * 0.1, HIP, 0] },
      { tag: `stinco-${side}`, at: [s * 0.108, KNEE, 0], parent: `gamba-${side}` },
      { tag: `scarpa-${side}`, at: [s * 0.112, 0.085, 0], parent: `stinco-${side}` },
    ];
  }),
  // la palpebra sinistra da sola, per chi apre un occhio per volta: nei file di Blender non c'è, i suoi punti li
  // prende skinGeometry da «palpebre»
  { tag: 'palpebra-s', at: [0, 1.545, -0.142], parent: 'palpebre' },
];
const INDEX = new Map(BONES.map((b, i) => [b.tag, i]));
export const boneIndex = (name: string) => INDEX.get(name) ?? 0;
const LIDS = boneIndex('palpebre');
const LEFT_LID = boneIndex('palpebra-s');

/** k.n della persona svenuta, e dove stanno i corpi rigidi del ragdoll (characters/ragdoll.ts) */
export const PERSON_LIMP = -2;
export const LIMP_PIVOTS: Record<string, P3> = {
  busto: [0, 0.92, 0],
  testa: [0, 1.47, 0],
  'braccio-s': [-0.36, 0.88, 0.02],
  'braccio-d': [0.36, 0.88, 0.02],
  'gamba-s': [-0.13, 0.36, 0],
  'gamba-d': [0.13, 0.36, 0],
};
/** un bambino: il suo .glb è già piccolo, le ossa si accorciano con lui */
export const KID_SCALE = 0.62;
/** ha la testa più grossa in proporzione: gli occhi (e il perno delle palpebre) stanno più avanti */
const KID_EYES = 0.034;

/** occhi chiusi: di quanto girano le palpebre (0 = aperti) */
const SHUT = -1.31;

type Tags = Record<string, THREE.Object3D>;
const SIDES = [
  ['s', -1],
  ['d', 1],
] as const;

export const shutEyes = (tags: Tags, on = true) => {
  if (tags.palpebre) tags.palpebre.rotation.x = on ? SHUT : 0;
};
/** quanto è chiuso ogni occhio, da 0 (aperto) a 1 */
export const lids = (tags: Tags, right: number, left = right) => {
  if (tags.palpebre) tags.palpebre.rotation.x = SHUT * right;
  if (tags['palpebra-s']) tags['palpebra-s'].rotation.x = SHUT * (left - right);
};

/**
 * Alza un braccio: a = quanto, da 0 (giù) a 1,5 (teso in avanti) fino a 2,9 (dritto in alto); out: quanto lo apre di
 * lato. Il gomito si piega da solo, così la mano arriva davanti alla bocca o all'orecchio; `tense`: braccio teso
 * (mira).
 */
export function raiseArm(tags: Tags, side: 's' | 'd', a: number, out = 0, tense = false) {
  const arm = tags[`braccio-${side}`],
    elbow = tags[`avambraccio-${side}`];
  if (!arm) return;
  if (!elbow) {
    // i modelli a pezzi (il milite) non hanno il gomito
    arm.rotation.set(a, 0, side === 's' ? -out : out);
    return;
  }
  // in alto il braccio torna dritto
  const k = tense ? 1 : THREE.MathUtils.smoothstep(a, 2.25, 2.6);
  arm.rotation.set(a * (0.6 + 0.4 * k), 0, side === 's' ? -out : out);
  elbow.rotation.x = Math.max(tense ? 0 : 0.08, a * 0.75 * (1 - k));
}

/** la mano chiusa, nel sistema dell'avambraccio: qui si attacca quello che si tiene in mano (canna o manico in giù) */
export const HAND: P3 = [0.003, -0.325, -0.03];
/** mette in mano un oggetto; `off`: spostamento dalla presa */
export function inHand(tags: Tags, obj: THREE.Object3D, off: P3 = [0, 0, 0]) {
  const elbow = tags['avambraccio-d'];
  if (!elbow) return false;
  obj.position.set(HAND[0] + off[0], HAND[1] + off[1], HAND[2] + off[2]);
  elbow.add(obj);
  return true;
}

/** in piedi: gambe dritte (le braccia le muove chi cammina) */
function legsDown(tags: Tags) {
  for (const [side] of SIDES)
    for (const b of ['gamba', 'stinco', 'scarpa']) tags[`${b}-${side}`]?.rotation.set(0, 0, 0);
}

/**
 * Gambe da seduto, con l'anca a `hip` metri: le cosce scendono un po' verso il ginocchio perché i piedi arrivino a
 * terra, ma mai tanto da sembrare accovacciati (hanno le gambe corte: su una sedia alta i piedi penzolano). Sotto i 20 cm si è per terra, a gambe distese. Il corpo lo abbassa chi chiama, di HIP − hip.
 */
export function sitLegs(tags: Tags, hip: number, seated = true) {
  if (!seated) return legsDown(tags);
  const flat = hip < 0.2;
  const drop = THREE.MathUtils.clamp((hip - KNEE) / THIGH, -0.9, 0.3);
  const a = flat ? Math.PI / 2 - 0.05 : Math.PI / 2 - Math.asin(drop);
  for (const [side, s] of SIDES) {
    tags[`gamba-${side}`]?.rotation.set(a, 0, s * 0.07);
    if (tags[`stinco-${side}`]) tags[`stinco-${side}`]!.rotation.x = flat ? -0.06 : -a;
  }
}
/** di quanto scende il corpo di chi si siede su un sedile alto così (l'anca sta 8 cm sopra) */
export const sitDrop = (hip: number) => hip - HIP;

/** mani in grembo */
function handsInLap(tags: Tags) {
  for (const [side, s] of SIDES) {
    tags[`braccio-${side}`]?.rotation.set(0.32, 0, s * 0.04);
    tags[`avambraccio-${side}`]?.rotation.set(0.95, 0, -s * 0.45);
  }
}

export type LiePose = 'letto' | 'divano';
/** dove sta il bacino di chi è sdraiato, nel sistema del letto (testata a −x) e del divano (lungo z, schienale a −x) */
const LIE_HIP: Record<LiePose, P3> = { letto: [0.24, 0.8, 0], divano: [0.1, 0.7, -0.1] };

/**
 * Sdraia una persona su un letto o su un divano. Torna `su`, il gruppo col perno al bacino che chi la usa inclina per
 * farla tirare su, e `lift`, che lo inclina tenendo le gambe dove sono.
 */
export function lieDown(m: { group: THREE.Group; tags: Tags; body: THREE.Group }, pose: LiePose) {
  const { tags, body } = m;
  const su = new THREE.Group();
  su.name = 'su';
  su.position.set(...LIE_HIP[pose]);
  const sofa = pose === 'divano';
  // da in piedi (x destra, y su, z dietro) a pancia in su: a letto la testa va a −x, sul divano a +z
  const [X, Y, Z] = sofa
    ? [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)]
    : [new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -1, 0)];
  body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  body.position.set(0, -HIP, 0).applyQuaternion(body.quaternion);
  m.group.add(su);
  su.add(body);
  shutEyes(tags);
  tags.testa!.rotation.x = -0.22; // il mento verso il petto: la testa è sul cuscino
  /** le gambe da sdraiato: qui sotto lift ci aggiunge la piega di chi si tira su */
  const legs = { s: 0.04, d: 0.04 };
  for (const [side, s] of SIDES) {
    // mani sulla pancia
    tags[`braccio-${side}`]!.rotation.set(0.12, 0, s * 0.16);
    tags[`avambraccio-${side}`]!.rotation.set(0.75, 0, -s * 1.15);
    tags[`scarpa-${side}`]!.rotation.x = sofa ? -0.35 : 0; // a letto le punte tengono su la coperta
  }
  if (sofa) {
    // una gamba giù dal divano col piede per terra, un braccio che penzola
    tags['gamba-d']!.rotation.z = 1.0;
    tags['stinco-d']!.rotation.set(-1.45, 0, 0);
    tags['scarpa-d']!.rotation.x = 0;
    tags['braccio-d']!.rotation.set(-0.35, 0, 1.0);
    tags['avambraccio-d']!.rotation.set(-0.9, 0, 0);
    legs.d = 0.1;
  }
  const lift = (a: number) => {
    if (sofa) su.rotation.x = -a;
    else su.rotation.z = -a;
    for (const [side] of SIDES) tags[`gamba-${side}`]!.rotation.x = legs[side] + a;
    shutEyes(tags, a < 0.15);
  };
  lift(0);
  return { su, lift };
}

// ---------------------------------------------------------------- la pelle
let clay: THREE.Material | undefined;
let glow: THREE.Material | undefined;
/** una geometria per personaggio e colori, la stessa in tutte le pose; se nessuno la usa più se ne va da sé */
const cache = new Map<string, WeakRef<THREE.BufferGeometry>>();

/** i pezzi del modello fusi in una pelle sola, coi pesi delle ossa */
function skinGeometry(parts: Part[], place: (p: Part) => THREE.Matrix4) {
  const n = parts.reduce((s, p) => s + p.geo!.attributes.position!.count, 0);
  const m = parts.reduce((s, p) => s + p.geo!.index!.count, 0);
  const position = new Float32Array(n * 3),
    normal = new Float32Array(n * 3),
    color = new Float32Array(n * 3);
  const index = new Uint32Array(m);
  const joints = new Uint8Array(n * 4),
    weights = new Float32Array(n * 4);
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  let at = 0,
    tri = 0;
  for (const p of parts) {
    const { position: pos, normal: nor } = p.geo!.attributes as Record<
      string,
      THREE.BufferAttribute
    >;
    const mat = place(p);
    nm.getNormalMatrix(mat);
    for (let i = 0; i < pos!.count; i++) {
      v.fromBufferAttribute(pos!, i)
        .applyMatrix4(mat)
        .toArray(position, (at + i) * 3);
      v.fromBufferAttribute(nor!, i)
        .applyMatrix3(nm)
        .normalize()
        .toArray(normal, (at + i) * 3);
    }
    color.set(p.colors!, at * 3);
    joints.set(p.skin!.joints, at * 4);
    weights.set(p.skin!.weights, at * 4);
    // le palpebre di sinistra (x < 0) vanno sul loro osso
    for (let i = at * 4; i < (at + pos!.count) * 4; i++)
      if (joints[i] === LIDS && position[(i >> 2) * 3]! < 0) joints[i] = LEFT_LID;
    for (const i of p.geo!.index!.array) index[tri++] = i + at;
    at += pos!.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(joints, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

/** le ossa da ferme (o coi perni del ragdoll), una dentro l'altra */
function skeleton(kid: boolean, limp: boolean) {
  const sc = kid ? KID_SCALE : 1;
  const body = new THREE.Group();
  body.name = 'corpo';
  const tags: Record<string, THREE.Group> = {};
  const at: Record<string, THREE.Vector3> = {};
  const bones: THREE.Bone[] = [];
  const inverses: THREE.Matrix4[] = [];
  for (const b of BONES) {
    const p = new THREE.Vector3(...((limp && LIMP_PIVOTS[b.tag]) || b.at));
    if (kid && b.tag.startsWith('palpebr')) p.z -= KID_EYES;
    p.multiplyScalar(sc);
    at[b.tag] = p;
    const tag = (tags[b.tag] = new THREE.Group());
    tag.name = b.tag;
    tag.position.copy(p);
    if (b.parent) tag.position.sub(at[b.parent]!);
    (b.parent ? tags[b.parent]! : body).add(tag);
    const bone = new THREE.Bone();
    tag.add(bone);
    bones.push(bone);
    inverses.push(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  }
  return { body, tags, bones, inverses };
}

/** Un modello con le ossa come oggetto mobile. n: sedile (≥ 0), PERSON_LIMP per il ragdoll, se no in piedi */
export function skinnedMesh(
  key: string,
  parts: Part[],
  place: (p: Part) => THREE.Matrix4,
  n: number,
  kid: boolean,
) {
  const sc = kid ? KID_SCALE : 1;
  const limp = n === PERSON_LIMP;
  const { body, tags, bones, inverses } = skeleton(kid, limp);
  const group = new THREE.Group();
  group.add(body);
  const skel = new THREE.Skeleton(bones, inverses);
  clay ??= clayMaterial({ vertexColors: true, amp: 0.006, freq: 4 });
  glow ??= clayMaterial({ vertexColors: true, unlit: true, amp: 0, freq: 1 });
  for (const layer of ['clay', 'glow'] as const) {
    const own = parts.filter((p) => p.layer === layer);
    if (!own.length) continue;
    const k = `${key}|${layer}`;
    let geo = cache.get(k)?.deref();
    if (!geo) cache.set(k, new WeakRef((geo = skinGeometry(own, place))));
    const skin = new THREE.SkinnedMesh(geo, layer === 'glow' ? glow : clay);
    bindSkeleton(skin, skel);
    // la pelle segue le ossa ovunque siano: a terra sta col busto, così si scarta quando non si vede
    skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, limp ? 0 : 0.9 * sc, 0), 1.9);
    (limp ? tags.busto! : body).add(skin);
  }
  if (limp) {
    // svenuto: occhi chiusi, gomiti e ginocchia molli
    shutEyes(tags);
    for (const [side, s] of SIDES) {
      tags[`avambraccio-${side}`]!.rotation.set(0.45, s * 0.3, 0);
      tags[`stinco-${side}`]!.rotation.x = side === 's' ? -0.35 : -0.12;
    }
  } else if (n >= 0) {
    const hip = n / sc + 0.08; // il sedile è in metri, le ossa del bambino sono più piccole
    body.position.y = sitDrop(hip) * sc;
    sitLegs(tags, hip);
    handsInLap(tags);
  } else
    for (const [side, s] of SIDES) {
      // fermo: gomiti appena piegati, non sull'attenti
      tags[`braccio-${side}`]!.rotation.set(0.03, 0, s * 0.02);
      tags[`avambraccio-${side}`]!.rotation.x = 0.16;
    }
  group.updateMatrixWorld(true);
  return { group, tags, body };
}

const bone = new THREE.Matrix4();
const v0 = new THREE.Vector3();
const v1 = new THREE.Vector3();
const vs = new THREE.Vector3();
/**
 * Per chi è cotto nella città (stampAsset): lo stesso modello fermo, coi vertici già spostati dalle ossa. Torna
 * geometrie in coordinate dell'asset, da aggiungere con la matrice dell'asset.
 */
export function posedParts(parts: Part[], place: (p: Part) => THREE.Matrix4, n: number) {
  const { tags, body } = skinnedMesh('', [], place, n, false);
  body.updateMatrixWorld(true);
  const mats = BONES.map(({ tag, at }) =>
    tags[tag]!.matrixWorld.clone().multiply(bone.makeTranslation(-at[0], -at[1], -at[2])),
  );
  return parts.map((p) => {
    const geo = p.geo!.clone().applyMatrix4(place(p));
    const pos = geo.attributes.position as THREE.BufferAttribute,
      nor = geo.attributes.normal as THREE.BufferAttribute;
    const { joints, weights } = p.skin!;
    for (let i = 0; i < pos.count; i++) {
      for (const [a, dir] of [
        [pos, false],
        [nor, true],
      ] as const) {
        v0.fromBufferAttribute(a, i);
        vs.set(0, 0, 0);
        for (let k = i * 4; k < i * 4 + 4; k++) {
          if (!weights[k]) continue;
          v1.copy(v0);
          if (dir) v1.transformDirection(mats[joints[k]!]!);
          else v1.applyMatrix4(mats[joints[k]!]!);
          vs.addScaledVector(v1, weights[k]!);
        }
        if (dir) vs.normalize();
        a.setXYZ(i, vs.x, vs.y, vs.z);
      }
    }
    return { geo, part: p };
  });
}
