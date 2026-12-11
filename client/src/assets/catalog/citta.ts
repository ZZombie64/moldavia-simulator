import type { RGB } from '../../render/clay';
import { C, defineAssets } from '../kit';
import { LEAVES } from './esterni';

// Quello che city.ts mette in giro: pezzi dei palazzi, giostre dei cortili, mercato, strada.
// I muri, le finestre, i viali e le strisce restano generazione della città.
// Molti usano k.rnd: city.ts passa il generatore della città, così ogni cliente vede la stessa cosa.

const DARK_WINDOW: RGB = [0.05, 0.06, 0.09];
const LIT_WINDOW: RGB = [1.0, 0.72, 0.38];
const SODIUM: RGB = [1.0, 0.55, 0.15];
const RED: RGB = [0.6, 0.2, 0.15];
const BLUE: RGB = [0.2, 0.3, 0.55];
const YELLOW: RGB = [0.75, 0.6, 0.2];
const MELON: RGB = [0.2, 0.42, 0.2];
const FENCE: RGB = [0.75, 0.72, 0.62];
const RAIL: RGB = [0.25, 0.42, 0.3];
const CHALK: RGB = [0.9, 0.9, 0.88];
const BALCONY: RGB[] = [
  [0.55, 0.5, 0.45],
  [0.62, 0.6, 0.55],
  [0.4, 0.45, 0.5],
  [0.5, 0.36, 0.3],
];
const laundry = (r: () => number): RGB => [0.5 + r() * 0.45, 0.4 + r() * 0.5, 0.35 + r() * 0.5];

export const CITTA = defineAssets([
  // ---------------- palazzo ----------------
  {
    id: 'balcone',
    name: 'Balcone',
    cat: 'palazzo',
    // origine sul muro all'altezza del pavimento; a-caso: veranda, panni o niente secondo k.rnd
    variants: ['a-caso', 'vuoto', 'veranda', 'panni'],
    build(k) {
      const v = k.variant;
      const bc = k.pick(BALCONY);
      k.box(0.6, 0.55, 0, 1.2, 1.1, 2.6, bc);
      const veranda = v === 'a-caso' ? k.rnd() < 0.3 : v === 'veranda';
      if (veranda) {
        k.box(0.6, 2.55, 0, 1.2, 0.1, 2.6, bc);
        k.box(1.21, 1.75, 0, 0.02, 1.2, 2.4, DARK_WINDOW, { layer: 'glow' });
      } else if (v === 'a-caso' ? k.rnd() < 0.4 : v === 'panni') {
        for (let i = 0; i < 3; i++) k.box(1.0, 1.5, (i - 1) * 0.7, 0.03, 0.6, 0.5, laundry(k.rnd));
      }
    },
  },
  {
    id: 'portone',
    name: 'Portone con pensilina',
    cat: 'palazzo',
    variants: ['luce-accesa', 'luce-spenta'],
    build(k) {
      k.box(0.05, 1.05, 0, 0.1, 2.1, 1.2, C.darkWood);
      k.box(0.65, 2.55, 0, 1.3, 0.15, 2.4, C.concrete);
      const lit = k.variant === 'luce-accesa';
      k.box(0.5, 2.43, 0, 0.08, 0.1, 0.08, lit ? [1, 0.95, 0.75] : [0.5, 0.48, 0.42], {
        layer: lit ? 'glow' : 'clay',
      });
      if (lit) k.light(0.5, 2.4, 0, C.bulb, 1.2, 6);
    },
  },
  {
    id: 'saracinesca',
    name: 'Saracinesca del box',
    cat: 'palazzo',
    build(k) {
      const c: RGB = [0.3 + k.rnd() * 0.25, 0.25 + k.rnd() * 0.2, 0.2 + k.rnd() * 0.2];
      k.box(0.04, 1.05, 0, 0.08, 2.1, 2.8, c);
      // scritte col gesso e ruggine
      if (k.rnd() < 0.3) {
        const y = 0.5 + k.rnd(),
          z = k.rnd() - 0.5;
        k.box(0.09, y, z, 0.02, 0.25, 0.8, C.rust, { layer: 'decal' });
      }
    },
  },
  {
    id: 'antenna',
    name: 'Antenna sul tetto',
    cat: 'palazzo',
    build(k) {
      k.post(0, 0.1, 0, 0.03, 2.2, C.metal);
      k.box(0, 2.1, 0, 1.2, 0.04, 0.04, C.metal);
      for (const x of [-0.4, 0, 0.4]) k.box(x, 2.1, 0, 0.03, 0.03, 0.5, C.metal);
    },
  },

  {
    id: 'porta-appartamento',
    name: "Porta d'appartamento",
    cat: 'palazzo',
    // legno: senza chiave · imbottita: finta pelle coi bottoni · blindata: lamiera e serratura grossa
    variants: ['legno', 'imbottita', 'blindata'],
    // origine sul cardine a terra, l'anta va da z 0 a z 0.9; n: lato dell'appartamento, la faccia verso la scala è -n
    n: 1,
    build(k) {
      const W = 0.9,
        H = 2.05,
        z = W / 2;
      const v = k.variant;
      const leaf: RGB =
        v === 'blindata' ? [0.42, 0.43, 0.42] : v === 'imbottita' ? [0.38, 0.19, 0.12] : [0.5, 0.35, 0.2];
      k.box(0, H / 2, z, 0.07, H - 0.02, W - 0.02, leaf);
      const face = -k.n * 0.045;
      if (v === 'imbottita')
        for (let r = 0; r < 5; r++)
          for (let c = 0; c < 3; c++)
            k.box(face, 0.3 + r * 0.38, 0.17 + c * 0.28, 0.02, 0.05, 0.05, [0.55, 0.45, 0.25]);
      if (v === 'blindata') {
        for (const y of [0.25, 1.0, 1.75]) k.box(face, y, z, 0.02, 0.06, W - 0.1, [0.3, 0.3, 0.3]);
        k.box(face * 1.2, 1.15, W - 0.15, 0.03, 0.12, 0.08, [0.75, 0.65, 0.3]);
      }
      k.box(face * 1.5, 1.0, W - 0.12, 0.1, 0.04, 0.14, [0.7, 0.7, 0.65]); // maniglia
      k.box(face * 1.1, 1.55, z, 0.02, 0.03, 0.03, [0.1, 0.1, 0.1]); // spioncino
    },
  },

  // ---------------- strada ----------------
  {
    id: 'lampione',
    name: 'Lampione del viale',
    cat: 'strada',
    variants: ['acceso', 'rotto'],
    build(k) {
      k.box(0, 3.5, 0, 0.2, 7, 0.2, C.metal, { solid: true });
      k.box(0.8, 7, 0, 1.6, 0.12, 0.12, C.metal);
      if (k.variant === 'rotto') k.box(1.5, 6.9, 0, 0.5, 0.2, 0.5, C.metal);
      else {
        k.box(1.5, 6.9, 0, 0.5, 0.2, 0.5, [1, 0.7, 0.35], { layer: 'glow' });
        k.light(1.5, 6.7, 0, SODIUM, 2.8, 22);
      }
    },
  },
  {
    id: 'portale-filobus',
    name: 'Pali dei fili del filobus',
    cat: 'strada',
    build(k) {
      const c: RGB = [0.35, 0.4, 0.35];
      for (const z of [-6.8, 6.8]) k.box(0, 3.5, z, 0.22, 7, 0.22, c, { solid: true });
      k.box(0, 6.8, 0, 0.08, 0.08, 13.6, c);
    },
  },
  {
    id: 'chiosco',
    name: 'Chiosco aperto tutta la notte',
    cat: 'strada',
    build(k) {
      k.box(0, 1.3, 0, 2.4, 2.6, 3, [0.35, 0.45, 0.4], { solid: true });
      k.box(1.25, 1.5, 0, 0.05, 1.0, 2.4, LIT_WINDOW, { layer: 'glow' });
      k.box(0.6, 2.75, 0, 3.4, 0.15, 3.4, [0.55, 0.2, 0.15]);
      // il banchetto sotto la vetrina
      k.box(1.35, 0.95, 0, 0.25, 0.05, 2.4, [0.3, 0.38, 0.34]);
      k.light(2.0, 2.0, 0, LIT_WINDOW, 1.2, 7);
    },
  },
  {
    id: 'fermata-filobus',
    name: 'Fermata del filobus',
    cat: 'strada',
    build(k) {
      k.box(-0.4, 1.3, 0, 0.2, 2.6, 4, [0.7, 0.68, 0.62], { solid: true });
      k.box(0, 2.65, 0, 1.4, 0.15, 4.4, [0.62, 0.6, 0.55]);
      for (const z of [-1.9, 1.9]) k.post(0.5, 0, z, 0.06, 2.6, C.metal);
      k.box(-0.1, 0.45, 0, 0.45, 0.08, 3, C.darkWood);
      // a mosaico sul muro: un girasole stilizzato
      k.blob(-0.28, 1.6, 0, 0.04, 0.5, 0.5, [0.85, 0.65, 0.15], { layer: 'decal' });
      k.blob(-0.26, 1.6, 0, 0.04, 0.25, 0.25, [0.35, 0.22, 0.12], { layer: 'decal' });
      // il cartello con la T del filobus
      k.post(0.7, 0, 2.6, 0.04, 2.6, C.metal);
      k.box(0.7, 2.5, 2.6, 0.05, 0.5, 0.5, [0.9, 0.9, 0.85]);
      k.box(0.74, 2.5, 2.6, 0.02, 0.07, 0.3, [0.2, 0.3, 0.6], { layer: 'decal' });
      k.box(0.74, 2.44, 2.6, 0.02, 0.25, 0.07, [0.2, 0.3, 0.6], { layer: 'decal' });
    },
  },
  {
    id: 'siepe',
    name: 'Siepe',
    cat: 'strada',
    build(k) {
      k.blob(0, 0.4, 0, 0.9, 0.55, 0.9, k.pick(LEAVES));
    },
  },
  {
    id: 'cespuglio',
    name: 'Cespuglio',
    cat: 'strada',
    build(k) {
      const s = 0.6 + k.rnd() * 0.6;
      const leaf = k.pick(LEAVES);
      k.blob(0, s * 0.5, 0, s * 1.4, s, s * 1.2, leaf);
      k.blob(s * 0.6, s * 0.35, s * 0.5, s * 0.6, s * 0.5, s * 0.6, [
        leaf[0] * 0.85,
        leaf[1] * 0.85,
        leaf[2] * 0.85,
      ]);
    },
  },

  // ---------------- cortile ----------------
  {
    id: 'altalena',
    name: 'Altalena',
    cat: 'cortile',
    build(k) {
      for (const z of [-1.6, 1.6]) k.box(0, 1.25, z, 0.12, 2.5, 0.12, RED, { solid: true });
      k.box(0, 2.5, 0, 0.12, 0.12, 3.4, RED);
      k.box(0, 0.6, 0, 0.35, 0.06, 0.8, YELLOW);
      for (const z of [-0.35, 0.35]) k.box(0, 1.55, z, 0.02, 1.9, 0.02, C.metal);
    },
  },
  {
    id: 'castello-scivolo',
    name: 'Castello con lo scivolo',
    cat: 'cortile',
    build(k) {
      k.box(0, 1, 0, 2.4, 2, 2.4, BLUE, { solid: true });
      k.box(0, 2.1, 0, 2.6, 0.2, 2.6, YELLOW);
      k.box(2.4, 1.0, 0, 2.6, 0.08, 0.9, RED, { rot: [0, 0, -0.65] });
      for (let i = 0; i < 4; i++) k.box(-1.25, 0.4 + i * 0.45, 0, 0.06, 0.05, 0.6, RED);
    },
  },
  {
    id: 'sabbiera',
    name: 'Sabbiera',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.15, 0, 3, 0.3, 3, C.darkWood);
      k.box(0, 0.25, 0, 2.6, 0.1, 2.6, [0.75, 0.66, 0.45]);
      k.post(0.6, 0.3, -0.5, 0.08, 0.12, RED); // il secchiello dimenticato
    },
  },
  {
    id: 'tavolo-domino',
    name: 'Tavolo del domino',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.4, 0, 1.6, 0.8, 1.0, C.darkWood, { solid: true });
      for (const z of [-0.9, 0.9]) k.box(0, 0.25, z, 1.6, 0.06, 0.35, C.darkWood);
      for (let i = 0; i < 6; i++)
        k.box(-0.5 + i * 0.2, 0.805, (i % 2) * 0.12 - 0.06, 0.05, 0.01, 0.1, [0.9, 0.88, 0.8], {
          layer: 'decal',
        });
    },
  },
  {
    id: 'battitappeti',
    name: 'Telaio per battere i tappeti',
    cat: 'cortile',
    build(k) {
      for (const z of [-1.5, 1.5]) k.box(0, 1.1, z, 0.1, 2.2, 0.1, C.metal, { solid: true });
      k.box(0, 1.9, 0, 0.06, 0.06, 3.0, C.metal);
    },
  },
  {
    id: 'stendipanni',
    name: 'Fili per i panni',
    cat: 'cortile',
    build(k) {
      for (const z of [-4, 4]) k.box(0, 1.1, z, 0.1, 2.2, 0.1, C.metal, { solid: true });
      k.box(0, 2.0, 0, 0.02, 0.02, 8, [0.8, 0.8, 0.8]);
      for (let i = 0; i < 6; i++) {
        if (k.rnd() < 0.3) continue;
        k.box(0, 1.65, -3 + i * 1.2, 0.03, 0.7, 0.8, laundry(k.rnd));
      }
    },
  },
  {
    id: 'girasole',
    name: 'Girasole',
    cat: 'cortile',
    // n = altezza
    n: 2,
    build(k) {
      const h = k.n;
      k.post(0, 0, 0, 0.04, h, [0.3, 0.45, 0.2]);
      k.blob(0.08, h, 0, 0.07, 0.26, 0.26, [0.9, 0.7, 0.1]);
      k.blob(0.12, h, 0, 0.04, 0.13, 0.13, [0.3, 0.2, 0.1]);
    },
  },
  {
    id: 'pianta-pomodori',
    name: 'Pianta di pomodori',
    cat: 'cortile',
    build(k) {
      k.post(0, 0, 0, 0.025, 1, [0.5, 0.4, 0.3]);
      k.blob(0, 0.4, 0, 0.3, 0.35, 0.3, [0.25, 0.45, 0.2]);
      for (let t = 0; t < 3; t++) {
        const a = k.rnd(),
          b = k.rnd();
        k.blob(0.2, 0.3 + b * 0.3, (a - 0.5) * 0.4, 0.06, 0.06, 0.06, [0.85, 0.15, 0.1]);
      }
    },
  },
  {
    id: 'orto',
    name: 'Orto con steccato',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.02, 0, 7, 0.02, 4, [0.33, 0.25, 0.17], { layer: 'decal' });
      for (let i = 0; i < 16; i++) {
        const x = -3 + (i % 8) * 0.85,
          z = -1 + Math.floor(i / 8) * 1.6;
        // le piante guardano verso -z, il vialetto
        if (k.rnd() < 0.6) k.include('girasole', x, 0, z, Math.PI / 2, { n: 1.6 + k.rnd() * 0.8 });
        else k.include('pianta-pomodori', x, 0, z, Math.PI / 2);
      }
      for (let i = 0; i <= 14; i++)
        for (const s of [-1, 1]) k.box(-3.5 + i * 0.5, 0.45, s * 2.1, 0.08, 0.9, 0.04, FENCE);
      for (const s of [-1, 1]) k.box(0, 0.6, s * 2.1, 7, 0.06, 0.04, FENCE);
    },
  },
  {
    id: 'copertone-fiori',
    name: 'Copertone dipinto con fiori',
    cat: 'cortile',
    slots: { vernice: [0.85, 0.75, 0.25] },
    build(k) {
      k.post(0, 0, 0, 0.45, 0.24, k.c.vernice!);
      k.blob(0, 0.26, 0, 0.35, 0.2, 0.35, [0.25, 0.4, 0.18]);
      for (let f = 0; f < 4; f++) {
        const x = (k.rnd() - 0.5) * 0.45,
          z = (k.rnd() - 0.5) * 0.45;
        k.blob(
          x,
          0.38,
          z,
          0.07,
          0.05,
          0.07,
          k.pick<RGB>([
            [0.9, 0.3, 0.4],
            [0.95, 0.85, 0.3],
            [0.9, 0.9, 0.9],
            [0.6, 0.3, 0.7],
          ]),
        );
      }
    },
  },
  {
    id: 'ringhiera',
    name: 'Ringhiera bassa (4 m)',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.55, 2, 0.04, 0.04, 4, RAIL);
      k.post(0, 0, 0, 0.03, 0.56, RAIL);
    },
  },
  {
    id: 'campana',
    name: 'Campana disegnata col gesso',
    cat: 'cortile',
    build(k) {
      for (const [x, z] of [
        [0, 0],
        [0, 0.7],
        [-0.35, 1.4],
        [0.35, 1.4],
        [0, 2.1],
        [-0.35, 2.8],
        [0.35, 2.8],
        [0, 3.5],
      ] as const) {
        const o = { layer: 'decal' } as const;
        k.box(x, 0.035, z - 0.33, 0.66, 0.005, 0.04, CHALK, o);
        k.box(x, 0.035, z + 0.33, 0.66, 0.005, 0.04, CHALK, o);
        k.box(x - 0.33, 0.035, z, 0.04, 0.005, 0.66, CHALK, o);
        k.box(x + 0.33, 0.035, z, 0.04, 0.005, 0.66, CHALK, o);
      }
    },
  },
  {
    id: 'sacco-spazzatura',
    name: 'Sacco della spazzatura',
    cat: 'cortile',
    build(k) {
      const c = k.pick<RGB>([
        [0.1, 0.1, 0.1],
        [0.3, 0.3, 0.35],
        [0.75, 0.74, 0.7],
      ]);
      k.blob(0, 0.22, 0, 0.3, 0.25, 0.3, c);
      k.blob(0, 0.48, 0, 0.06, 0.06, 0.06, c); // il nodo
    },
  },
  {
    id: 'tv-rotta',
    name: 'Televisore rotto',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.25, 0, 0.5, 0.5, 0.6, [0.35, 0.25, 0.18]);
      k.box(0.26, 0.27, 0, 0.02, 0.34, 0.42, [0.15, 0.2, 0.2]);
      k.box(0.272, 0.3, 0.05, 0.01, 0.2, 0.02, [0.5, 0.55, 0.55], { layer: 'decal', rot: [0.7, 0, 0] });
    },
  },

  // ---------------- mercato ----------------
  {
    id: 'banco-mercato',
    name: 'Banco del mercato con tendone',
    cat: 'mercato',
    build(k) {
      k.box(0, 0.45, 0, 1.0, 0.9, 2.4, C.darkWood, { solid: true });
      for (const x of [-0.45, 0.45])
        for (const z of [-1.1, 1.1]) k.post(x, 0, z, 0.04, 2.5, C.metal);
      const tarp = k.pick<RGB>([
        [0.7, 0.2, 0.18],
        [0.2, 0.35, 0.6],
        [0.25, 0.5, 0.3],
        [0.8, 0.6, 0.2],
      ]);
      // tendone a strisce, più alto dalla parte di chi compra
      for (let st = 0; st < 5; st++)
        k.box(0, 2.5, -0.96 + st * 0.48, 1.3, 0.05, 0.48, st % 2 ? [0.9, 0.88, 0.8] : tarp, {
          rot: [0, 0, 0.12],
        });
      // merce: angurie, pomodori, uva, peperoni in cassette
      const goods = k.pick<RGB[]>([
        [MELON, [0.25, 0.5, 0.22]],
        [
          [0.8, 0.15, 0.1],
          [0.75, 0.2, 0.12],
        ],
        [
          [0.35, 0.15, 0.35],
          [0.55, 0.65, 0.25],
        ],
        [
          [0.85, 0.65, 0.15],
          [0.8, 0.2, 0.1],
        ],
      ]);
      const big = goods[0] === MELON;
      for (let c = 0; c < 3; c++) {
        const z = -0.75 + c * 0.75;
        k.box(0, 0.98, z, 0.7, 0.14, 0.62, [0.6, 0.45, 0.28]);
        for (let i = 0; i < (big ? 3 : 9); i++) {
          const r = big ? 0.17 : 0.07;
          const a = k.rnd(),
            b = k.rnd();
          k.blob(-(b - 0.5) * 0.45, 1.08 + r * 0.7, z + (a - 0.5) * 0.4, r, r, r * 1.15, goods[i % 2]!);
        }
      }
      k.anchor('piano', 0, 0.9, 0);
    },
  },
  {
    id: 'gabbia-angurie',
    name: 'Gabbia delle angurie',
    cat: 'mercato',
    build(k) {
      for (const [x, z, w, d] of [
        [0, -1.3, 3, 0.05],
        [0, 1.3, 3, 0.05],
        [-1.5, 0, 0.05, 2.6],
        [1.5, 0, 0.05, 2.6],
      ] as const)
        k.box(x, 0.6, z, w, 1.2, d, C.metal);
      k.collider(0, 0.6, 0, 3, 1.2, 2.6);
      for (let i = 0; i < 26; i++) {
        const h = Math.floor(i / 10);
        const x = (k.rnd() - 0.5) * (2.6 - h * 0.8),
          z = (k.rnd() - 0.5) * (2.2 - h * 0.6);
        k.blob(x, 0.25 + h * 0.35, z, 0.32, 0.25, 0.25, k.rnd() < 0.5 ? MELON : [0.28, 0.48, 0.22]);
      }
    },
  },
  {
    id: 'cisterna-kvas',
    name: 'Cisterna del kvas',
    cat: 'mercato',
    build(k) {
      const yellow: RGB = [0.85, 0.65, 0.15];
      k.cyl(0, 1.1, 0, 0.75, 2.6, yellow, { rot: [Math.PI / 2, 0, 0] });
      for (const x of [-0.7, 0.7])
        for (const z of [-0.8, 0.8]) k.blob(x, 0.3, z, 0.1, 0.3, 0.3, [0.1, 0.1, 0.1]);
      k.box(0.8, 1.0, 0, 0.08, 0.2, 0.08, C.metal); // rubinetto
      k.box(0, 0.5, 1.7, 0.06, 0.06, 0.8, C.metal); // timone
      k.box(1.4, 0.35, -0.2, 0.5, 0.7, 0.5, [0.75, 0.74, 0.7], { solid: true }); // sgabello della venditrice
      k.collider(0, 1.1, 0, 1.6, 1.6, 2.6);
    },
  },
]);
