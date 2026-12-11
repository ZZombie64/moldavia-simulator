import * as THREE from 'three';
import { ITEMS, type ItemKind } from '@game/shared';
import { clayMaterial, type RGB } from '../render/clay';

// Modellini di plastilina del bottino. Pezzi semplici e paffuti, colori pieni:
// devono leggersi bene anche a 240 righe sotto il filtro VHS.

const mats = new Map<string, THREE.Material>();
const mat = (c: RGB) => {
  const key = c.join(',');
  let m = mats.get(key);
  if (!m) mats.set(key, (m = clayMaterial({ color: c, amp: 0.004, freq: 14 })));
  return m;
};
const glowMats = new Map<string, THREE.Material>();
const glow = (c: RGB) => {
  const key = c.join(',');
  let m = glowMats.get(key);
  if (!m) glowMats.set(key, (m = clayMaterial({ color: c, unlit: true, amp: 0.002, freq: 10 })));
  return m;
};

const BOX = new THREE.BoxGeometry(1, 1, 1);
const SPH = new THREE.SphereGeometry(1, 14, 10);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const TOR = new THREE.TorusGeometry(1, 0.3, 8, 16);

type Part = [
  geo: THREE.BufferGeometry,
  color: RGB,
  pos: [number, number, number],
  scale: [number, number, number],
  rot?: [number, number, number],
  lit?: boolean,
];

const B = (c: RGB, p: Part[2], s: Part[3], r?: Part[4]): Part => [BOX, c, p, s, r];
const S = (c: RGB, p: Part[2], s: Part[3]): Part => [SPH, c, p, s];
const C = (c: RGB, p: Part[2], s: Part[3], r?: Part[4]): Part => [CYL, c, p, s, r];

const BLACK: RGB = [0.07, 0.07, 0.08];
const SILVER: RGB = [0.62, 0.63, 0.62];
const GOLD: RGB = [0.85, 0.66, 0.2];
const WHITE: RGB = [0.92, 0.9, 0.86];

/** Le parti di ogni oggetto, con l'origine alla base. */
function parts(kind: ItemKind, inPlace: boolean): Part[] {
  const c = ITEMS[kind].color;
  switch (kind) {
    case 'orologio':
      return [
        [TOR, [0.35, 0.22, 0.12], [0, 0.02, 0], [0.05, 0.05, 0.08], [Math.PI / 2, 0, 0]],
        C(GOLD, [0, 0.03, 0], [0.03, 0.015, 0.03]),
        C(WHITE, [0, 0.04, 0], [0.025, 0.005, 0.025]),
      ];
    case 'anello':
      return [
        [TOR, GOLD, [0, 0.03, 0], [0.022, 0.022, 0.03]],
        S([0.7, 0.15, 0.2], [0, 0.055, 0], [0.012, 0.012, 0.012]),
      ];
    case 'banconote':
      return [
        B(c, [0, 0.03, 0], [0.16, 0.06, 0.08]),
        B([0.75, 0.3, 0.25], [0, 0.03, 0], [0.02, 0.065, 0.085]),
      ];
    case 'calzino':
      return [
        C(c, [0, 0.12, 0], [0.05, 0.22, 0.05]),
        S(c, [0, 0.03, 0.05], [0.055, 0.045, 0.09]),
        S([0.6, 0.15, 0.12], [0, 0.22, 0], [0.052, 0.02, 0.052]),
      ];
    case 'videocassetta':
      return [
        B(c, [0, 0.013, 0], [0.19, 0.025, 0.105]),
        B(WHITE, [0, 0.027, 0.01], [0.12, 0.003, 0.05]),
      ];
    case 'walkman':
      return [
        B(c, [0, 0.02, 0], [0.14, 0.035, 0.1]),
        B(SILVER, [0, 0.04, 0], [0.1, 0.005, 0.06]),
        C(BLACK, [0.05, 0.04, -0.03], [0.012, 0.01, 0.012]),
      ];
    case 'macchinaFoto':
      return [
        B(c, [0, 0.05, 0], [0.14, 0.09, 0.06]),
        C(BLACK, [0, 0.05, 0.05], [0.035, 0.05, 0.035], [Math.PI / 2, 0, 0]),
        C(SILVER, [0, 0.05, 0.078], [0.025, 0.005, 0.025], [Math.PI / 2, 0, 0]),
        B(SILVER, [0.04, 0.1, 0], [0.03, 0.02, 0.03]),
      ];
    case 'cognac':
      return [
        C(c, [0, 0.11, 0], [0.04, 0.22, 0.04]),
        C(c, [0, 0.25, 0], [0.015, 0.08, 0.015]),
        B([0.85, 0.75, 0.45], [0, 0.1, 0.04], [0.05, 0.06, 0.005]),
      ];
    case 'cetriolini':
      return [
        C([0.75, 0.82, 0.7], [0, 0.08, 0], [0.055, 0.16, 0.055]),
        C(c, [0, 0.08, 0], [0.045, 0.14, 0.045]),
        C(GOLD, [0, 0.17, 0], [0.058, 0.02, 0.058]),
      ];
    case 'telefono':
      return [
        B(c, [0, 0.04, 0], [0.18, 0.08, 0.2]),
        C(WHITE, [0, 0.085, 0.03], [0.06, 0.01, 0.06]),
        C(c, [0, 0.1, -0.05], [0.025, 0.2, 0.025], [0, 0, Math.PI / 2]),
        S(c, [-0.09, 0.1, -0.05], [0.035, 0.03, 0.04]),
        S(c, [0.09, 0.1, -0.05], [0.035, 0.03, 0.04]),
      ];
    case 'cristalli':
      return [
        C(c, [0, 0.12, 0], [0.07, 0.24, 0.07]),
        C(c, [0, 0.26, 0], [0.09, 0.04, 0.09]),
        S(c, [0, 0.05, 0], [0.09, 0.06, 0.09]),
      ];
    case 'icona':
      return [
        B([0.3, 0.18, 0.1], [0, 0.18, 0], [0.24, 0.32, 0.03]),
        B(c, [0, 0.18, 0.016], [0.2, 0.28, 0.005]),
        S([0.85, 0.65, 0.5], [0, 0.22, 0.02], [0.04, 0.05, 0.01]),
        [TOR, GOLD, [0, 0.23, 0.02], [0.06, 0.06, 0.02]],
      ];
    case 'trapano':
      return [
        B(c, [0, 0.12, 0], [0.22, 0.08, 0.07]),
        B(c, [-0.06, 0.05, 0], [0.06, 0.12, 0.06]),
        C(SILVER, [0.15, 0.12, 0], [0.012, 0.12, 0.012], [0, 0, Math.PI / 2]),
      ];
    case 'radio':
      return [
        B(c, [0, 0.1, 0], [0.48, 0.2, 0.12]),
        C(SILVER, [-0.14, 0.1, 0.06], [0.07, 0.01, 0.07], [Math.PI / 2, 0, 0]),
        C(SILVER, [0.14, 0.1, 0.06], [0.07, 0.01, 0.07], [Math.PI / 2, 0, 0]),
        B(BLACK, [0, 0.12, 0.061], [0.12, 0.07, 0.005]),
        C(SILVER, [0, 0.23, 0], [0.01, 0.5, 0.01], [0, 0, Math.PI / 2]),
      ];
    case 'videoregistratore':
      return [
        B(c, [0, 0.045, 0], [0.42, 0.09, 0.3]),
        B(BLACK, [-0.06, 0.05, 0.151], [0.2, 0.025, 0.005]),
        [BOX, [0.3, 1, 0.4], [0.13, 0.05, 0.152], [0.06, 0.015, 0.005], undefined, true],
      ];
    case 'servizio':
      return [
        C(WHITE, [0, 0.01, 0], [0.13, 0.02, 0.13]),
        C(WHITE, [0, 0.03, 0], [0.12, 0.02, 0.12]),
        C(WHITE, [0, 0.05, 0], [0.11, 0.02, 0.11]),
        C([0.25, 0.35, 0.65], [0, 0.061, 0], [0.09, 0.002, 0.09]),
        S(WHITE, [0.12, 0.1, 0], [0.06, 0.07, 0.06]),
      ];
    case 'pelliccia':
      return inPlace
        ? [S(c, [0, 0.55, 0], [0.25, 0.5, 0.12]), S(c, [0, 1.0, 0], [0.2, 0.08, 0.08])]
        : [
            S(c, [0, 0.08, 0], [0.3, 0.09, 0.22]),
            S([0.5, 0.36, 0.25], [0.1, 0.13, 0.05], [0.12, 0.06, 0.1]),
          ];
    case 'samovar':
      return [
        C(c, [0, 0.03, 0], [0.12, 0.06, 0.12]),
        S(c, [0, 0.22, 0], [0.16, 0.2, 0.16]),
        C(c, [0, 0.42, 0], [0.05, 0.08, 0.05]),
        S(c, [0, 0.48, 0], [0.06, 0.03, 0.06]),
        C(BLACK, [0.17, 0.18, 0], [0.012, 0.08, 0.012], [0, 0, Math.PI / 2]),
        [TOR, BLACK, [-0.17, 0.26, 0], [0.05, 0.05, 0.04]],
      ];
    case 'televisore':
      return [
        B(c, [0, 0.26, 0], [0.62, 0.5, 0.5]),
        B([0.15, 0.17, 0.2], [-0.06, 0.27, 0.251], [0.42, 0.36, 0.01]),
        C(SILVER, [0.22, 0.32, 0.252], [0.03, 0.01, 0.03], [Math.PI / 2, 0, 0]),
        C(SILVER, [0.22, 0.2, 0.252], [0.03, 0.01, 0.03], [Math.PI / 2, 0, 0]),
        C(SILVER, [-0.08, 0.6, 0], [0.008, 0.35, 0.008], [0, 0, 0.6]),
        C(SILVER, [0.08, 0.6, 0], [0.008, 0.35, 0.008], [0, 0, -0.6]),
      ];
    case 'tappeto':
      return inPlace
        ? [
            B(c, [0, 0, 0], [1.6, 1.1, 0.03]),
            B([0.12, 0.1, 0.25], [0, 0, 0.012], [1.3, 0.8, 0.03]),
            B([0.85, 0.65, 0.3], [0, 0, 0.02], [0.5, 0.4, 0.03]),
            B([0.85, 0.65, 0.3], [0, 0.45, 0.02], [1.5, 0.05, 0.03]),
            B([0.85, 0.65, 0.3], [0, -0.45, 0.02], [1.5, 0.05, 0.03]),
          ]
        : [
            C(c, [0, 0.13, 0], [0.13, 1.5, 0.13], [0, 0, Math.PI / 2]),
            C([0.85, 0.65, 0.3], [0.76, 0.13, 0], [0.11, 0.02, 0.11], [0, 0, Math.PI / 2]),
            C([0.85, 0.65, 0.3], [-0.76, 0.13, 0], [0.11, 0.02, 0.11], [0, 0, Math.PI / 2]),
          ];
  }
}

/** Modellino di un oggetto. `inPlace`: com'è nell'appartamento (tappeto appeso, pelliccia sulla gruccia). */
export function makeItemModel(kind: ItemKind, inPlace = false) {
  const g = new THREE.Group();
  for (const [geo, color, p, s, r, lit] of parts(kind, inPlace)) {
    const m = new THREE.Mesh(geo, lit ? glow(color) : mat(color));
    m.position.set(...p);
    m.scale.set(...s);
    if (r) m.rotation.set(...r);
    g.add(m);
  }
  // gli oggetti piccoli si gonfiano un po': più leggibili e più "pupazzo"
  if (!ITEMS[kind].hands && kind !== 'pelliccia') g.scale.setScalar(1.8);
  return g;
}

/** Altezza del punto in cui il modellino si afferra (per l'interazione). */
export function itemCenterY(kind: ItemKind) {
  return ITEMS[kind].hands ? 0.25 : 0.06;
}
