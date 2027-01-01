import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clayMaterial, type RGB } from '../render/clay';
import { LIMP_PIVOTS } from './gente';
import { assetMesh } from './index';
import { pupazzoFile } from './modelFiles';
import { bindSkeleton } from './skeletons';

// Il pupazzo della banda, fatto in Blender (blender/pupazzo/): una pelle sola, morbida alle giunture.
// Il file si carica all'avvio (loadPupazzo); da lì ogni pupazzo si costruisce subito. Le ossa del file
// sono raccolte nei pezzi che il gioco muove già (tags: busto, testa, braccia, gambe…): chi li fa
// camminare, mirare o cadere non sa che sotto c'è uno scheletro. Gli accessori (Acc_*) sono pezzi del file;
// i cappelli sono pezzi della libreria («pupazzo-accessori»). Davanti = -z, origine ai piedi, come le altre persone.

const SIDES = ['s', 'd'] as const;
type Pivot = [number, number, number];
/** i pezzi: perno da fermo, e il pezzo a cui sono attaccati */
const JOINTS: { tag: string; at: Pivot; parent?: string }[] = [
  { tag: 'busto', at: [0, 0.68, 0] },
  { tag: 'testa', at: [0, 1.24, 0] },
  { tag: 'palpebre', at: [0, 1.524, -0.2], parent: 'testa' },
  ...SIDES.flatMap((side) => {
    const s = side === 's' ? -1 : 1;
    return [
      { tag: `braccio-${side}`, at: [s * 0.3, 1.12, 0] as Pivot },
      {
        tag: `avambraccio-${side}`,
        at: [s * 0.36, 0.88, 0.03] as Pivot,
        parent: `braccio-${side}`,
      },
      { tag: `gamba-${side}`, at: [s * 0.13, 0.68, 0] as Pivot },
      { tag: `stinco-${side}`, at: [s * 0.145, 0.4, -0.02] as Pivot, parent: `gamba-${side}` },
      { tag: `scarpa-${side}`, at: [s * 0.13, 0.13, 0] as Pivot, parent: `stinco-${side}` },
    ];
  }),
];
const INDEX = new Map(JOINTS.map((j, i) => [j.tag, i]));

/** da osso di Blender a pezzo del gioco; il file guarda dall'altra parte, ma .L resta la sinistra */
const BONES: [RegExp, string][] = [
  [/^(head|socket_(hat|face|mouth))/, 'testa'],
  [/^palpebre/, 'palpebre'],
  [/^upper_arm/, 'braccio'],
  [/^(forearm|hand|fingers|thumb|socket_hand)/, 'avambraccio'],
  [/^thigh/, 'gamba'],
  [/^shin/, 'stinco'],
  [/^(foot|toe)/, 'scarpa'],
];
function tagOf(bone: string) {
  const part = BONES.find(([re]) => re.test(bone))?.[1];
  if (!part) return 'busto';
  return part === 'testa' || part === 'palpebre'
    ? part
    : `${part}-${bone.endsWith('L') ? 's' : 'd'}`;
}

/** il colore che l'armadio cambia, per mesh del file: cambiano solo i vertici che ne sono una sfumatura */
const JACKET: RGB = [0.13, 0.2, 0.52];
const SLOTS: Record<string, { slot: string; base: RGB }> = {
  Giacca_Tuta: { slot: 'tuta', base: JACKET },
  Giacca_Pelle: { slot: 'tuta', base: JACKET },
  Giacca_Bomber: { slot: 'tuta', base: JACKET },
  Giacca_Cappotto: { slot: 'tuta', base: JACKET },
  Giacca_Cappotto_falde: { slot: 'tuta', base: JACKET },
  Giacca_Cappotto_tasche: { slot: 'tuta', base: JACKET },
  Giacca_Navi: { slot: 'tuta', base: JACKET },
  Giacca_Abito: { slot: 'tuta', base: JACKET },
  Giacca_Montone: { slot: 'tuta', base: JACKET },
  Giacca_Chiodo: { slot: 'tuta', base: JACKET },
  Giacca_Drago: { slot: 'tuta', base: JACKET },
  Giacca_Pelliccia: { slot: 'tuta', base: JACKET },
  Giacca_Nonna: { slot: 'tuta', base: JACKET },
  Giacca_Tattica: { slot: 'tuta', base: JACKET },
  Maglietta: { slot: 'maglietta', base: [0.9, 0.9, 0.88] },
  Pantaloni_Jeans: { slot: 'pantaloni', base: [0.22, 0.3, 0.48] },
  Scarpe_Ginnastica: { slot: 'scarpe', base: [0.86, 0.84, 0.78] },
};

interface Model {
  geo: THREE.BufferGeometry;
  /** vertici senza la testa, raccolta in un tappo alla base del collo: il proprio corpo in prima persona */
  headless: THREE.BufferAttribute;
  /** le normali e i vertici di quel tappo: liscio e tutto color pelle, se no guardando giù si vedono spicchi */
  neckNormal: THREE.BufferAttribute;
  neck: number[];
  /** il colore della pelle, preso da una mano */
  skin: THREE.Color;
  /** per ogni vertice: quale colore segue e quanto è più chiaro o più scuro */
  slots: (string | undefined)[];
  shades: Float32Array;
  /** per ogni vertice: di quale pezzo del file è (Corpo, Giacca_Pelle, Stampa_Stella…) */
  piece: string[];
  /** i vertici degli accessori che stanno sulla testa */
  onHead: number[];
  /** braccia nude del corpo, colorate come la giacca: senza giacca restano pelle */
  under: boolean[];
  mouth: THREE.Vector3;
  palm: THREE.Vector3;
}
let model: Model | undefined;
const ready = () => {
  if (!model) throw new Error('pupazzo non caricato: prima loadPupazzo()');
  return model;
};

export async function loadPupazzo() {
  const { scene } = await new GLTFLoader().parseAsync(await pupazzoFile(), '');
  scene.rotation.y = Math.PI;
  scene.updateMatrixWorld(true);
  const skins: THREE.SkinnedMesh[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.SkinnedMesh) skins.push(o);
  });
  const slots: Model['slots'] = [];
  const shades: number[] = [];
  const piece: string[] = [];
  const underArm: boolean[] = [];
  /** vertici del corpo, non dei vestiti */
  const naked: boolean[] = [];
  /** vertici degli accessori (occhiali, baffi…): quelli sulla testa spariscono con lei */
  const worn: boolean[] = [];
  /** vertici delle facce e dei loro baffetti */
  const face: boolean[] = [];
  const c = new THREE.Color();
  const parts = skins.map((skin) => {
    const src = skin.geometry;
    const n = src.attributes.position!.count;
    const joints = src.attributes.skinIndex!;
    const toPart = skin.skeleton.bones.map((b) => INDEX.get(tagOf(b.name))!);
    const index = new Uint16Array(n * 4);
    const color = new Float32Array(n * 3);
    const dye = SLOTS[skin.name];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) index[i * 4 + k] = toPart[joints.getComponent(i, k)]!;
      // il file ha i colori lineari; il gioco usa i numeri così come si vedono
      c.fromBufferAttribute(src.attributes.color as THREE.BufferAttribute, i).convertLinearToSRGB();
      c.toArray(color, i * 3);
      const f = dye ? c.b / dye.base[2] : 0;
      const same =
        dye &&
        [c.r, c.g, c.b].every((v, k) => Math.abs(v - dye.base[k]! * f) < 0.02 * Math.max(f, 0.5));
      // spalle e braccia nude sotto la giacca: spuntano dall'attaccatura delle maniche, meglio di stoffa
      const x = Math.abs(src.attributes.position!.getX(i)),
        y = src.attributes.position!.getY(i);
      const under = skin.name === 'Corpo' && x > 0.22 && y > 0.72 && y < 1.25;
      slots.push(under ? 'tuta' : same ? dye.slot : undefined);
      shades.push(under ? 0.8 : f);
      piece.push(skin.name);
      underArm.push(under);
      naked.push(skin.name === 'Corpo');
      worn.push(skin.name.startsWith('Acc_'));
      face.push(/^(Faccia|Pelo)_/.test(skin.name));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', src.attributes.position!);
    g.setAttribute('normal', src.attributes.normal!);
    g.setAttribute('skinWeight', src.attributes.skinWeight!);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setIndex(src.index);
    return g.applyMatrix4(skin.matrixWorld);
  });
  const geo = mergeGeometries(parts);
  const head = INDEX.get('testa')!;
  const headless = (geo.attributes.position as THREE.BufferAttribute).clone();
  const neckNormal = (geo.attributes.normal as THREE.BufferAttribute).clone();
  const neck: number[] = [];
  for (let i = 0; i < headless.count; i++)
    if (
      face[i] ||
      (naked[i] && (headless.getY(i) > 1.19 || weightOn(geo, i, (j) => j === head) > 0.2)) ||
      (worn[i] && weightOn(geo, i, (j) => j === head) > 0.2)
    ) {
      headless.setXYZ(i, 0, 1.17, 0.02);
      neckNormal.setXYZ(i, 0, 1, 0);
      neck.push(i);
    }
  const wrist = INDEX.get('avambraccio-d')!;
  const hand = naked.findIndex(
    (on, i) => on && !slots[i] && weightOn(geo, i, (j) => j === wrist) > 0.9,
  );
  const socket = (name: string, tag: string) =>
    scene
      .getObjectByName(name)!
      .getWorldPosition(new THREE.Vector3())
      .sub(new THREE.Vector3(...JOINTS[INDEX.get(tag)!]!.at));
  model = {
    geo,
    headless,
    neckNormal,
    neck,
    skin: new THREE.Color().fromBufferAttribute(
      geo.attributes.color as THREE.BufferAttribute,
      hand,
    ),
    slots,
    shades: new Float32Array(shades),
    piece,
    onHead: worn.flatMap((w, i) => (w && weightOn(geo, i, (j) => j === head) > 0.2 ? [i] : [])),
    under: underArm,
    mouth: socket('socket_mouth', 'testa'),
    palm: socket('socket_handR', 'braccio-d'),
  };
}

/** quanto pesano su un vertice i pezzi scelti */
function weightOn(geo: THREE.BufferGeometry, i: number, pick: (joint: number) => boolean) {
  const j = geo.attributes.skinIndex!,
    w = geo.attributes.skinWeight!;
  let sum = 0;
  for (let k = 0; k < 4; k++) if (pick(j.getComponent(i, k))) sum += w.getComponent(i, k);
  return sum;
}
/** i triangoli con tutti e tre i vertici che vanno bene */
function triangles(geo: THREE.BufferGeometry, keep: (vertex: number) => boolean) {
  const all = geo.index!;
  const out: number[] = [];
  for (let t = 0; t < all.count; t += 3) {
    const tri = [all.getX(t), all.getX(t + 1), all.getX(t + 2)];
    if (tri.every(keep)) out.push(...tri);
  }
  // coi vestiti e gli accessori i vertici possono passare i 65 536: allora indici a 32 bit
  return new THREE.BufferAttribute(
    geo.attributes.position!.count > 65535 ? new Uint32Array(out) : new Uint16Array(out),
    1,
  );
}

type Colors = Record<string, RGB>;
/** pezzi del file che ci sono sempre; gli altri (giacche, maglietta, stampe) solo se si indossano */
const ALWAYS = new Set(['Corpo', 'Pantaloni_Jeans']);
/** senza maniche: le braccia restano pelle, come senza giacca */
const SLEEVELESS = 'Giacca_Bundita';
/** cosa ha addosso chi non dice niente: la giacca della tuta, e il berretto (n = 0) coi capelli sotto */
const DEFAULT_WEAR = ['Giacca_Tuta', 'Acc_Capelli_Sotto', 'Faccia_Autista'];
const visible = (wear: string[]) => {
  const on = new Set(wear);
  // un paio di scarpe solo: quelle da ginnastica se non ce ne sono altre
  if (!wear.some((w) => w.startsWith('Scarpe_'))) on.add('Scarpe_Ginnastica');
  return (piece: string) => ALWAYS.has(piece) || on.has(piece);
};
/**
 * La mandibola di ogni faccia: quanto è più larga, più avanti (m) e più giù (m) di quella di mezzo. Barba, passamontagna
 * e cinturini sono fatti su quella di mezzo e si allargano con la faccia (stessi numeri in blender/pupazzo/vestiti/testa.py)
 */
const JAWS: Record<string, [number, number, number]> = {
  Faccia_Scassinatore: [-0.2, 0.012, 0.008],
  Faccia_Armato: [0.13, 0.018, 0.01],
  Faccia_Forte: [0.2, 0.03, 0.02],
  Faccia_Fred: [-0.13, 0, -0.012],
};
const soft = THREE.MathUtils.smoothstep;
function fitJaw(m: Model, from: THREE.BufferAttribute, wear: string[]) {
  const jaw = JAWS[wear.find((w) => w.startsWith('Faccia_')) ?? ''];
  const on = new Set(wear.filter((w) => w.startsWith('Acc_') && !w.startsWith('Acc_Capelli')));
  if (!jaw || !on.size) return from;
  const p = from.clone();
  const [wide, fwd, down] = jaw;
  for (const i of m.onHead) {
    if (!on.has(m.piece[i]!)) continue;
    const y = p.getY(i),
      z = p.getZ(i);
    const k = (1 - soft(y, 1.29, 1.46)) * (0.35 + 0.65 * soft(y, 1.2, 1.29));
    if (k <= 0) continue;
    p.setXYZ(
      i,
      p.getX(i) * (1 + wide * k * (1 - soft(z, 0, 0.13))),
      y - down * k * (1 - soft(z, -0.1, 0.1)),
      z - fwd * k * (1 - soft(z, -0.2, 0.05)),
    );
  }
  return p;
}
/** la stessa pelle con altri colori: si tiene da parte, gli aspetti possibili sono pochi */
const dyed = new Map<string, THREE.BufferGeometry>();
function dye(colors: Colors, headless = false, wear = DEFAULT_WEAR) {
  const m = ready();
  const key = `${headless}|${wear.join(',')}|${Object.values(SLOTS).map(({ slot }) => colors[slot] ?? '')}`;
  let g = dyed.get(key);
  if (g) return g;
  g = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(m.geo.attributes)) g.setAttribute(name, a);
  const shown = visible(wear);
  g.setIndex(triangles(m.geo, (i) => shown(m.piece[i]!)));
  const at = headless ? m.headless : (m.geo.attributes.position as THREE.BufferAttribute);
  g.setAttribute('position', headless ? at : fitJaw(m, at, wear));
  const color = (m.geo.attributes.color as THREE.BufferAttribute).clone();
  // senza giacca le braccia restano pelle
  const jacket = wear.some((w) => w.startsWith('Giacca_') && w !== SLEEVELESS);
  m.slots.forEach((slot, i) => {
    if (m.under[i] && !jacket) return;
    const c = slot && colors[slot];
    const f = m.shades[i]!;
    if (c) color.setXYZ(i, c[0] * f, c[1] * f, c[2] * f);
  });
  if (headless) {
    g.setAttribute('normal', m.neckNormal);
    for (const i of m.neck) color.setXYZ(i, m.skin.r, m.skin.g, m.skin.b);
  }
  g.setAttribute('color', color);
  dyed.set(key, g);
  return g;
}

// la giacca è aperta e si vede anche da dentro
const clay = (amp: number, freq: number) => {
  const m = clayMaterial({ vertexColors: true, amp, freq });
  m.side = THREE.DoubleSide;
  return m;
};
let skinMat: THREE.Material | undefined;
let armMat: THREE.Material | undefined;

export interface PupazzoOpts {
  /** tuta (la giacca), pantaloni, scarpe, maglietta */
  colors: Colors;
  /** pezzi del file da mostrare oltre al corpo: giacca (Giacca_<forma>), Maglietta o Canottiera, Stampa_<stampa>,
   * accessori (Acc_<nome>) */
  wear?: string[];
  /** cappello (unità), accessorio (decine), al collo (centinaia), alle mani (migliaia): OUTFIT in shared */
  n?: number;
  /**
   * - intero / senza-testa: perni alle giunture (characters/wobble.ts); senza testa è il proprio corpo
   * - svenuto: busto, testa, braccia e gambe col perno al centro del loro corpo rigido (ragdoll.ts)
   */
  variant?: 'intero' | 'senza-testa' | 'svenuto';
}

export function pupazzoMesh(o: PupazzoOpts) {
  const m = ready();
  const variant = o.variant ?? 'intero';
  const limp = variant === 'svenuto';
  const group = new THREE.Group();
  group.name = 'pupazzo';
  const tags: Record<string, THREE.Group> = {};
  const at: Record<string, THREE.Vector3> = {};
  const bones: THREE.Bone[] = [];
  const inverses: THREE.Matrix4[] = [];
  for (const j of JOINTS) {
    const p = (at[j.tag] = new THREE.Vector3(...((limp && LIMP_PIVOTS[j.tag]) || j.at)));
    const tag = (tags[j.tag] = new THREE.Group());
    tag.name = j.tag;
    tag.position.copy(p);
    if (j.parent) tag.position.sub(at[j.parent]!);
    (j.parent ? tags[j.parent]! : group).add(tag);
    const bone = new THREE.Bone();
    tag.add(bone);
    bones.push(bone);
    inverses.push(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  }
  skinMat ??= clay(0.01, 4);
  const skin = new THREE.SkinnedMesh(dye(o.colors, variant === 'senza-testa', o.wear), skinMat);
  bindSkeleton(skin, new THREE.Skeleton(bones, inverses));
  // la pelle segue le ossa ovunque siano: a terra sta col busto, così si scarta quando non si vede
  skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, limp ? 0 : 0.9, 0), 1.7);
  (limp ? tags.busto! : group).add(skin);

  const extras = assetMesh('pupazzo-accessori', { n: o.n ?? 0 });
  for (const [name, g] of Object.entries(extras.tags)) {
    if (name === 'testa' && variant === 'senza-testa') continue;
    g.position.sub(at[name]!);
    tags[name]!.add(g);
  }
  group.updateMatrixWorld(true);
  return {
    group,
    tags,
    /** angolo della bocca (dal perno della testa) e palmo della destra (dalla spalla) */
    mouth: m.mouth.clone(),
    palm: m.palm.clone(),
  };
}

/**
 * Mano e manica in prima persona, ritagliate dallo stesso pupazzo: side 1 destra, -1 sinistra; origine al
 * centro della mano, dita verso -z, dorso in su, un po' chiusa.
 */
export function pupazzoArm(side: 1 | -1, colors: Colors, wear = DEFAULT_WEAR) {
  const { geo, piece } = ready();
  const part = INDEX.get(`avambraccio-${side < 0 ? 's' : 'd'}`)!;
  const g = dye(colors, false, wear).clone();
  const shown = visible(wear);
  g.setIndex(triangles(geo, (i) => shown(piece[i]!) && weightOn(geo, i, (j) => j === part) > 0.45));
  g.deleteAttribute('skinIndex');
  g.deleteAttribute('skinWeight');
  g.translate(-side * 0.385, -0.625, 0.01);
  // dita da -y a -z, fuori da ±x a +y
  g.applyMatrix4(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, side, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(side, 0, 0),
    ),
  );
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      z = p.getZ(i);
    if (z < -0.045) {
      // le dita si chiudono attorno alle nocche
      const a = -0.6,
        dz = z + 0.045;
      p.setY(i, y * Math.cos(a) - dz * Math.sin(a));
      p.setZ(i, -0.045 + y * Math.sin(a) + dz * Math.cos(a));
    } else if (z > 0.06) {
      // la manica arriva fin sotto l'inquadratura, e verso il gomito si stringe: da vicino copriva mezzo schermo
      const thin = 1 - 0.42 * THREE.MathUtils.smoothstep(z, 0.06, 0.2);
      const ax = -0.08 * side * z,
        ay = -0.1 * z;
      p.setX(i, ax + (p.getX(i) - ax) * thin);
      p.setY(i, ay + (y - ay) * thin);
      if (z > 0.12) p.setZ(i, 0.12 + (z - 0.12) * 2.4);
    }
  }
  g.computeBoundingSphere();
  armMat ??= clay(0.004, 14);
  const group = new THREE.Group();
  group.add(new THREE.Mesh(g, armMat));
  return group;
}
