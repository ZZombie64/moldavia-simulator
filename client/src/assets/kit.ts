import * as THREE from 'three';
import type { RGB } from '../render/clay';
import { getModel } from './models';

// Il "kit" con cui si descrive un asset: ogni chiamata aggiunge un pezzo nel sistema locale
// dell'asset (origine a terra al centro, davanti = +x, larghezza lungo z, metri).
// Eccezione: persone e animali guardano verso -z, come il giocatore (front: '-z').

export type V3 = [number, number, number];
export type Shape = 'box' | 'sphere' | 'cyl' | 'cone' | 'torus' | 'ring' | 'capsule';
/**
 * clay: plastilina illuminata · glow: fa luce da sé · decal: strato sottile appoggiato sopra altro ·
 * glass: vetro trasparente (negli asset mobili; cotto nella città diventa vetro scuro pieno)
 */
export type Layer = 'clay' | 'glow' | 'decal' | 'glass' | 'hidden';

export interface Part {
  shape: Shape;
  pos: V3;
  /** box: dimensioni intere · sphere: raggi · cyl/cone: [raggio, altezza, raggio] · torus: [raggio, raggio, raggio] · capsule: [raggio, lunghezza, raggio] */
  size: V3;
  rot?: V3;
  color: RGB;
  /** modelli di Blender (models.ts): la forma vera, in un cubo di lato 1 che `size` riporta in misura */
  geo?: THREE.BufferGeometry;
  /** con `geo`: un colore per vertice, al posto di `color` */
  colors?: Float32Array;
  /** con `geo`, modelli con le ossa (la gente, gente.ts): quattro ossa e quattro pesi per vertice */
  skin?: { joints: Uint8Array; weights: Float32Array };
  layer: Layer;
  /** ha un collisore (box che contiene il pezzo) */
  solid: boolean;
  /**
   * pezzi con un'etichetta finiscono in un gruppo a parte in assetMesh (lampeggianti, fari, coda…).
   * Se c'è un punto (anchor) con lo stesso nome, il gruppo ha lì il suo perno.
   */
  tag?: string;
}

export interface PartOpts {
  rot?: V3;
  layer?: Layer;
  solid?: boolean;
  tag?: string;
}

export interface AssetLight {
  pos: V3;
  color: RGB;
  intensity: number;
  range: number;
}

export interface Anchor {
  name: string;
  pos: V3;
}

export class Kit {
  readonly parts: Part[] = [];
  readonly lights: AssetLight[] = [];
  readonly anchors: Anchor[] = [];

  constructor(
    /** colori degli slot, già risolti (default dell'asset + quelli passati) */
    readonly c: Record<string, RGB>,
    readonly variant: string,
    readonly rnd: () => number,
    /** numero libero dell'asset (altezza del sedile, lato della porta…), vedi la sua descrizione */
    readonly n = 0,
  ) {}

  /** come includere un altro asset: lo collega index.ts (qui non si conosce il catalogo) */
  static resolve: (
    id: string,
    c: Record<string, RGB>,
    variant: string,
    rnd: () => number,
    n: number,
  ) => Kit;

  private push(shape: Shape, pos: V3, size: V3, color: RGB, o: PartOpts = {}) {
    this.parts.push({
      shape,
      pos,
      size,
      rot: o.rot,
      color,
      layer: o.layer ?? 'clay',
      solid: o.solid ?? false,
      tag: o.tag,
    });
  }

  /** pezzo qualunque: centro e scala della forma unitaria (sfera e cilindro di raggio 1, box di lato 1, anello spesso) */
  part(
    shape: Shape,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    c: RGB,
    o?: PartOpts,
  ) {
    this.push(shape, [x, y, z], [sx, sy, sz], c, o);
  }

  /** box dal centro */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB, o?: PartOpts) {
    this.push('box', [x, y, z], [sx, sy, sz], c, o);
  }

  /** box dai limiti: comodo per i mobili, che si pensano da terra */
  block(
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    c: RGB,
    o?: PartOpts,
  ) {
    this.push(
      'box',
      [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
      [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)],
      c,
      o,
    );
  }

  /** ellissoide: centro e raggi */
  blob(x: number, y: number, z: number, rx: number, ry: number, rz: number, c: RGB, o?: PartOpts) {
    this.push('sphere', [x, y, z], [rx, ry, rz], c, o);
  }

  /** cilindro in piedi: centro della base, raggio, altezza */
  post(x: number, y0: number, z: number, r: number, h: number, c: RGB, o?: PartOpts) {
    this.push('cyl', [x, y0 + h / 2, z], [r, h, r], c, o);
  }

  /** cilindro dal centro con rotazione libera (ruote, tubi) */
  cyl(x: number, y: number, z: number, r: number, h: number, c: RGB, o?: PartOpts) {
    this.push('cyl', [x, y, z], [r, h, r], c, o);
  }

  cone(x: number, y0: number, z: number, r: number, h: number, c: RGB, o?: PartOpts) {
    this.push('cone', [x, y0 + h / 2, z], [r, h, r], c, o);
  }

  /** anello nel piano XY (asse lungo z), spessore 0.15 del raggio */
  torus(x: number, y: number, z: number, r: number, c: RGB, o?: PartOpts) {
    this.push('torus', [x, y, z], [r, r, r], c, o);
  }

  capsule(x: number, y: number, z: number, r: number, len: number, c: RGB, o?: PartOpts) {
    this.push('capsule', [x, y, z], [r, len, r], c, o);
  }

  /** collisore senza niente da vedere */
  collider(x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    this.push('box', [x, y, z], [sx, sy, sz], [0, 0, 0], { layer: 'hidden', solid: true });
  }

  /**
   * Mette dentro un altro asset (pezzi, luci, punti) spostato e girato attorno a y, e ingrandito di `scale`.
   * Usa lo stesso generatore a caso di questo, se non se ne passa un altro.
   */
  include(
    id: string,
    x: number,
    y: number,
    z: number,
    yaw = 0,
    o: {
      colors?: Record<string, RGB>;
      variant?: string;
      rnd?: () => number;
      n?: number;
      tag?: string;
      scale?: number;
    } = {},
  ) {
    const k = Kit.resolve(id, o.colors ?? {}, o.variant ?? '', o.rnd ?? this.rnd, o.n ?? 0);
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      m = o.scale ?? 1;
    const tr = (p: V3): V3 => [
      x + (p[0] * c + p[2] * s) * m,
      y + p[1] * m,
      z + (-p[0] * s + p[2] * c) * m,
    ];
    for (const p of k.parts) {
      const rot: V3 | undefined = yaw || p.rot ? composeYaw(p.rot, yaw) : undefined;
      const size = m === 1 ? p.size : (p.size.map((v) => v * m) as V3);
      this.parts.push({ ...p, pos: tr(p.pos), size, rot, tag: o.tag ?? p.tag });
    }
    for (const l of k.lights) this.lights.push({ ...l, pos: tr(l.pos) });
    for (const a of k.anchors) this.anchors.push({ ...a, pos: tr(a.pos) });
  }

  /**
   * Un modello fatto in Blender (blender/<id>/): pezzi, collisori e punti. Se l'asset ha varianti prende il
   * file della sua, o quello senza variante se non c'è. Le luci vere si aggiungono con `light`.
   */
  model(id: string, variant = this.variant) {
    const m = getModel(id, variant, this.c);
    this.parts.push(...m.parts);
    this.anchors.push(...m.anchors);
  }

  light(x: number, y: number, z: number, color: RGB, intensity: number, range: number) {
    this.lights.push({ pos: [x, y, z], color, intensity, range });
  }

  /** punto con un nome (piani d'appoggio, sedili…), restituito in coordinate del mondo */
  anchor(name: string, x: number, y: number, z: number) {
    this.anchors.push({ name, pos: [x, y, z] });
  }

  /** a caso fra le scelte, col generatore dell'asset (stesso seme = stesso risultato) */
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.rnd() * a.length)]!;
  }
}

const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const eu = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);
/** rotazione XYZ di un pezzo, seguita da una rotazione yaw attorno a y (risultato in XYZ) */
function composeYaw(rot: V3 | undefined, yaw: number): V3 {
  qa.setFromEuler(eu.set(rot?.[0] ?? 0, rot?.[1] ?? 0, rot?.[2] ?? 0));
  qb.setFromAxisAngle(UP, yaw).multiply(qa);
  eu.setFromQuaternion(qb, 'XYZ');
  return [eu.x, eu.y, eu.z];
}

export type Category =
  | 'soggiorno'
  | 'cucina'
  | 'camera'
  | 'bagno'
  | 'ingresso'
  | 'palazzo'
  | 'garage'
  | 'cortile'
  | 'mercato'
  | 'strada'
  | 'veicoli'
  | 'persone'
  | 'bottino';

export interface AssetDef {
  id: string;
  /** nome da mostrare */
  name: string;
  cat: Category;
  /** colori di default degli slot */
  slots?: Record<string, RGB>;
  /** varianti di forma; la prima è quella di default */
  variants?: string[];
  /** davanti: +x (default) o -z (persone e animali) */
  front?: 'x' | '-z';
  /** valore di default del numero libero k.n */
  n?: number;
  build(k: Kit): void;
}

export const defineAssets = (list: AssetDef[]) => list;

// colori comuni
export const C = {
  wood: [0.42, 0.26, 0.15] as RGB,
  darkWood: [0.3, 0.18, 0.11] as RGB,
  lightWood: [0.62, 0.45, 0.28] as RGB,
  metal: [0.45, 0.45, 0.42] as RGB,
  chrome: [0.7, 0.7, 0.68] as RGB,
  black: [0.07, 0.07, 0.08] as RGB,
  white: [0.88, 0.88, 0.84] as RGB,
  enamel: [0.9, 0.9, 0.86] as RGB,
  linen: [0.92, 0.9, 0.86] as RGB,
  glass: [0.12, 0.13, 0.12] as RGB,
  mirror: [0.15, 0.17, 0.2] as RGB,
  skin: [0.88, 0.66, 0.52] as RGB,
  bulb: [1.0, 0.78, 0.45] as RGB,
  rust: [0.45, 0.3, 0.2] as RGB,
  concrete: [0.56, 0.54, 0.5] as RGB,
  green: [0.2, 0.42, 0.2] as RGB,
};
