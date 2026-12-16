import type { RGB } from '../../../render/clay';
import { defineAssets, type Kit } from '../../kit';

// L'arsenale del garage aperto del vicino (world/garage/open.ts): roba dell'esercito sparita dai magazzini
// dopo il '91. Scaffale con le armi, rastrelliera dei fucili, casse di munizioni. Per ora solo da guardare.
// Davanti +x, origine a terra.

const OLIVE: RGB = [0.29, 0.32, 0.17];
const OLIVE_D: RGB = [0.21, 0.24, 0.13];
const ARMY: RGB = [0.33, 0.37, 0.3];
const ARMY_D: RGB = [0.24, 0.27, 0.22];
const STEEL: RGB = [0.17, 0.18, 0.2];
const STEEL_L: RGB = [0.3, 0.31, 0.34];
const WOOD: RGB = [0.45, 0.22, 0.09];
const MAG: RGB = [0.55, 0.24, 0.08];
const STENCIL: RGB = [0.86, 0.82, 0.62];
const ZINC: RGB = [0.5, 0.52, 0.5];
const BRASS: RGB = [0.8, 0.6, 0.24];
const ROPE: RGB = [0.5, 0.42, 0.28];
const HELMET: RGB = [0.27, 0.31, 0.2];

type V3 = [number, number, number];
/** come sta il fucile: a = lungo la canna (calcio → bocca), b = in altezza (mirino → caricatore), c = di lato */
type Pose = (a: number, b: number, c: number) => V3;

/**
 * Un fucile d'assalto militare, fatto di scatole: calcio e astina di legno, castello d'acciaio, caricatore
 * curvo di bachelite. `at` è il centro del fucile, `pose` gira i suoi assi in quelli dell'asset (solo
 * scambi e segni: le scatole restano dritte).
 */
function rifle(k: Kit, at: V3, pose: Pose) {
  const p = (a: number, b: number, c: number, sa: number, sb: number, sc: number, col: RGB) => {
    const [x, y, z] = pose(a, b, c);
    const [sx, sy, sz] = pose(sa, sb, sc).map(Math.abs) as V3;
    k.box(at[0] + x, at[1] + y, at[2] + z, sx, sy, sz, col);
  };
  p(-0.34, -0.035, 0, 0.22, 0.085, 0.04, WOOD); // calcio
  p(-0.44, -0.045, 0, 0.02, 0.1, 0.042, STEEL); // calciolo
  p(-0.18, -0.08, 0, 0.04, 0.1, 0.03, WOOD); // impugnatura
  p(-0.06, 0, 0, 0.24, 0.07, 0.046, STEEL); // castello
  p(-0.06, 0.04, 0, 0.22, 0.014, 0.04, STEEL_L); // coperchio
  p(-0.12, -0.045, 0, 0.06, 0.012, 0.012, STEEL); // ponticello
  p(0.0, -0.09, 0, 0.06, 0.1, 0.028, MAG); // caricatore, dritto…
  p(0.03, -0.17, 0, 0.055, 0.08, 0.028, MAG); // …e curvo in avanti
  p(0.14, -0.005, 0, 0.16, 0.05, 0.046, WOOD); // astina
  p(0.14, 0.034, 0, 0.16, 0.024, 0.036, WOOD); // copricanna
  p(0.33, 0, 0, 0.22, 0.018, 0.018, STEEL); // canna
  p(0.24, 0.03, 0, 0.12, 0.014, 0.014, STEEL); // tubo del gas
  p(0.37, 0.03, 0, 0.02, 0.04, 0.012, STEEL); // mirino
  p(0.45, 0, 0, 0.04, 0.026, 0.026, STEEL); // freno di bocca
}

/** fucile in piedi, bocca in su, caricatore verso il davanti (+x) */
const standing: Pose = (a, b, c) => [-b, a, c];
/** fucile coricato sul fianco lungo z, caricatore verso il fondo (-x) */
const lying: Pose = (a, b, c) => [b, c, a];

/** cassetta di zinco delle cartucce, col manico */
function zincCan(k: Kit, x: number, y: number, z: number) {
  k.block(x - 0.13, x + 0.13, y, y + 0.17, z - 0.1, z + 0.1, ZINC);
  k.block(x - 0.135, x + 0.135, y + 0.17, y + 0.185, z - 0.105, z + 0.105, [0.44, 0.46, 0.44]);
  k.box(x, y + 0.2, z, 0.12, 0.012, 0.02, STEEL);
  k.box(x + 0.131, y + 0.09, z, 0.004, 0.05, 0.1, STENCIL, { layer: 'decal' });
}

/** pistola coricata, canna verso +z */
function pistolFlat(k: Kit, x: number, y: number, z: number, flip = false) {
  const s = flip ? -1 : 1;
  k.box(x, y + 0.016, z, 0.03, 0.03, 0.18, STEEL);
  k.box(x - 0.055 * s, y + 0.014, z - 0.055, 0.08, 0.026, 0.04, WOOD);
}

/** elmetto di metallo, verde */
function helmet(k: Kit, x: number, y: number, z: number) {
  k.blob(x, y + 0.02, z, 0.15, 0.13, 0.17, HELMET);
  k.cyl(x, y + 0.015, z, 0.165, 0.03, OLIVE_D);
}

/** il venditore d'armi del garage aperto: pelato, robusto, felpa col cappuccio marrone, pantaloni scuri */
const DEALER: Record<string, RGB> = {
  pelle: [0.86, 0.64, 0.54],
  maglia: [0.42, 0.32, 0.19],
  sotto: [0.16, 0.16, 0.17],
  // pelato: i capelli del modello prendono il colore della pelle, un po' più rosa
  capelli: [0.88, 0.66, 0.57],
};

export const ARSENALE = defineAssets([
  {
    id: 'bandiera-russa',
    name: 'Bandiera russa di stoffa appesa al muro con le puntine',
    cat: 'garage',
    // origine al muro, in basso al centro della bandiera; lunga lungo z, si appende con y
    build(k) {
      const W = 1.2,
        H = 0.8;
      const bands: RGB[] = [
        [0.92, 0.92, 0.9],
        [0.1, 0.24, 0.62],
        [0.78, 0.1, 0.12],
      ];
      // a strisce verticali un po' sfalsate: la stoffa fa le pieghe
      const strips = 8;
      for (let i = 0; i < strips; i++) {
        const z0 = -W / 2 + (i * W) / strips;
        const out = 0.012 + (i % 2 ? 0.012 : 0) + k.rnd() * 0.006;
        bands.forEach((c, j) => {
          const y1 = H - (j * H) / 3;
          k.block(0, out, y1 - H / 3, y1, z0, z0 + W / strips + 0.002, c);
        });
      }
      // le puntine ai quattro angoli, e un orlo che pende in basso
      for (const z of [-W / 2 + 0.03, W / 2 - 0.03])
        for (const y of [0.03, H - 0.03]) k.blob(0.03, y, z, 0.012, 0.012, 0.012, [0.75, 0.7, 0.3]);
    },
  },
  {
    id: 'venditore-armi',
    name: 'Il venditore d’armi del garage aperto, in piedi',
    cat: 'persone',
    front: '-z',
    // la persona del quartiere fatta in Blender (blender/persona/persona-uomo.glb) coi colori suoi
    variants: ['uomo'],
    n: -1,
    build(k) {
      Object.assign(k.c, DEALER);
      k.model('persona');
      const hood: RGB = [0.36, 0.27, 0.16];
      // il cappuccio abbassato, raccolto dietro il collo, e i due lacci sul petto
      k.blob(0, 1.26, 0.11, 0.2, 0.085, 0.1, hood);
      k.blob(0, 1.24, -0.06, 0.16, 0.04, 0.12, hood);
      for (const x of [-0.045, 0.045]) k.cyl(x, 1.13, -0.155, 0.007, 0.16, [0.8, 0.76, 0.66]);
      k.collider(0, 0.9, 0, 0.5, 1.8, 0.4);
    },
  },
  {
    // la pistola a piombini che vende Prigozhin: plastica nera, canna lunga e sottile, la bomboletta
    // di CO2 nel calcio col tappo d'ottone. Come le armi dell'Armato: canna verso -z, origine all'impugnatura
    id: 'pistola-piombini',
    name: 'Pistola a piombini (plastica, CO2 nel calcio)',
    cat: 'garage',
    front: '-z',
    build(k) {
      const PLASTIC: RGB = [0.08, 0.08, 0.09];
      const PLASTIC_L: RGB = [0.16, 0.16, 0.18];
      const HOLE: RGB = [0.02, 0.02, 0.02];
      const ALONG: [number, number, number] = [Math.PI / 2, 0, 0];
      // corpo e canna
      k.box(0, 0.058, -0.085, 0.028, 0.03, 0.18, PLASTIC);
      k.box(0, 0.075, -0.085, 0.02, 0.006, 0.17, PLASTIC_L); // costola in cima
      k.cyl(0, 0.062, -0.205, 0.0075, 0.08, STEEL_L, { rot: ALONG });
      k.cyl(0, 0.062, -0.2455, 0.0045, 0.004, HOLE, { rot: ALONG });
      k.box(0, 0.082, -0.235, 0.004, 0.01, 0.008, PLASTIC_L); // mirino
      k.box(0, 0.082, -0.005, 0.014, 0.008, 0.008, PLASTIC_L); // tacca
      k.box(0.0145, 0.06, -0.1, 0.0015, 0.008, 0.06, [0.75, 0.72, 0.6], { layer: 'decal' }); // scritta «4.5mm»
      k.box(0, 0.037, -0.07, 0.024, 0.012, 0.12, PLASTIC);
      // grilletto e ponticello
      k.box(0, 0.016, -0.048, 0.005, 0.022, 0.005, STEEL, { rot: [0.25, 0, 0] });
      k.part('torus', 0, 0.012, -0.052, 0.022, 0.02, 0.032, PLASTIC_L, {
        rot: [0, Math.PI / 2, 0],
      });
      // calcio con la bomboletta: il tappo d'ottone si vede sotto
      const g: [number, number, number] = [-0.22, 0, 0];
      k.box(0, -0.016, 0.004, 0.026, 0.1, 0.045, PLASTIC, { rot: g });
      for (const x of [-1, 1])
        for (let i = 0; i < 5; i++)
          k.box(
            x * 0.0135,
            0.012 - i * 0.015,
            -0.004 + i * 0.0033,
            0.0012,
            0.004,
            0.036,
            PLASTIC_L,
            {
              layer: 'decal',
              rot: g,
            },
          );
      k.cyl(0, -0.072, 0.02, 0.009, 0.012, BRASS);
      k.anchor('bocca', 0, 0.062, -0.25);
      k.anchor('finestra', 0.018, 0.072, -0.09);
    },
  },
  {
    id: 'fucile-militare',
    name: 'Fucile d’assalto militare (solo da vedere), in piedi',
    cat: 'garage',
    build(k) {
      rifle(k, [0, 0.46, 0], standing);
    },
  },
  {
    id: 'scaffale-armi',
    name: 'Scaffale di metallo con armi, cartucce ed elmetti',
    cat: 'garage',
    build(k) {
      const shelves = [0.08, 0.55, 1.02, 1.49, 1.9];
      for (const x of [0.03, 0.45])
        for (const z of [-0.88, 0.88])
          k.block(x - 0.02, x + 0.02, 0, 1.94, z - 0.02, z + 0.02, ARMY_D);
      for (const y of shelves) k.block(0.01, 0.47, y - 0.02, y, -0.9, 0.9, ARMY);
      k.collider(0.24, 0.97, 0, 0.48, 1.94, 1.8);
      // in basso: le cassette di zinco
      for (const z of [-0.55, -0.1, 0.35]) zincCan(k, 0.25, shelves[0]!, z);
      // due fucili coricati
      rifle(k, [0.26, shelves[1]! + 0.024, -0.42], lying);
      rifle(k, [0.26, shelves[1]! + 0.024, 0.46], lying);
      // pistole, caricatori e scatole di cartucce
      for (const [i, z] of [-0.7, -0.4, -0.1].entries())
        pistolFlat(k, 0.27, shelves[2]!, z, i % 2 === 1);
      for (let i = 0; i < 4; i++)
        k.block(
          0.12,
          0.16,
          shelves[2]!,
          shelves[2]! + 0.17,
          0.15 + i * 0.07,
          0.18 + i * 0.07,
          MAG,
          {
            rot: [0.25, 0, 0],
          },
        );
      for (let i = 0; i < 3; i++) {
        const z = 0.5 + i * 0.13;
        k.block(0.2, 0.36, shelves[2]!, shelves[2]! + 0.08, z - 0.05, z + 0.05, [0.48, 0.42, 0.28]);
        k.box(0.361, shelves[2]! + 0.04, z, 0.004, 0.03, 0.06, OLIVE_D, { layer: 'decal' });
      }
      // in alto: elmetti e una cassetta aperta di cartucce sciolte
      helmet(k, 0.25, shelves[3]!, -0.55);
      helmet(k, 0.25, shelves[3]!, -0.15);
      k.block(0.12, 0.4, shelves[3]!, shelves[3]! + 0.06, 0.25, 0.65, OLIVE);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++)
          k.cyl(0.17 + j * 0.08, shelves[3]! + 0.07, 0.3 + i * 0.06, 0.008, 0.05, BRASS);
    },
  },
  {
    id: 'rastrelliera-fucili',
    name: 'Rastrelliera da muro con sei fucili',
    cat: 'garage',
    build(k) {
      // schienale, vaschetta per i calci in basso, barra con le tacche in alto
      k.block(0, 0.03, 0, 1.3, -0.75, 0.75, ARMY_D);
      k.block(0.03, 0.26, 0, 0.12, -0.75, 0.75, ARMY, { solid: true });
      k.block(0.03, 0.26, 1.02, 1.07, -0.75, 0.75, ARMY);
      for (let i = 0; i < 7; i++)
        k.block(0.03, 0.26, 1.07, 1.12, -0.72 + i * 0.24, -0.68 + i * 0.24, ARMY_D);
      for (const z of [-0.74, 0.74]) k.block(0.03, 0.26, 0, 1.12, z - 0.01, z + 0.01, ARMY);
      for (let i = 0; i < 6; i++) rifle(k, [0.12, 0.12 + 0.46, -0.6 + i * 0.24], standing);
      k.collider(0.14, 0.65, 0, 0.26, 1.3, 1.5);
      k.box(0.031, 1.22, 0, 0.004, 0.08, 0.5, STENCIL, { layer: 'decal' });
    },
  },
  {
    id: 'cassa-munizioni',
    name: 'Cassa di munizioni dell’esercito, verde, chiusa o aperta',
    cat: 'garage',
    variants: ['chiusa', 'aperta'],
    build(k) {
      const open = k.variant === 'aperta';
      const W = 0.21, // mezza profondità (x)
        L = 0.38, // mezza lunghezza (z)
        H = 0.3;
      k.block(-W, W, 0, H, -L, L, OLIVE, { solid: true });
      // fasce di rinforzo agli spigoli e listelli
      for (const z of [-L + 0.03, L - 0.03])
        k.block(-W - 0.01, W + 0.01, 0, H, z - 0.03, z + 0.03, OLIVE_D);
      k.block(-W - 0.005, W + 0.005, 0.02, 0.05, -L, L, OLIVE_D);
      // maniglie di corda ai due capi
      for (const s of [-1, 1]) {
        k.box(0, H * 0.62, s * (L + 0.025), 0.16, 0.02, 0.02, ROPE);
        for (const x of [-0.07, 0.07])
          k.box(x, H * 0.62, s * (L + 0.012), 0.02, 0.03, 0.025, STEEL);
      }
      // scritte a stampino sul davanti: righe e un numero di lotto
      k.box(W + 0.002, 0.2, -0.08, 0.004, 0.035, 0.36, STENCIL, { layer: 'decal' });
      k.box(W + 0.002, 0.14, -0.14, 0.004, 0.025, 0.24, STENCIL, { layer: 'decal' });
      k.box(W + 0.002, 0.14, 0.2, 0.004, 0.06, 0.08, STENCIL, { layer: 'decal' });
      if (!open) {
        k.block(-W - 0.01, W + 0.01, H, H + 0.05, -L - 0.01, L + 0.01, OLIVE);
        for (const z of [-0.2, 0.2]) k.box(W + 0.015, H, z, 0.02, 0.06, 0.04, STEEL); // chiusure
        return;
      }
      // aperta: il coperchio appoggiato dietro, dentro due cassette di zinco e le cartucce sciolte
      for (const [x0, x1, z0, z1] of [
        [-W, W, -L, -L + 0.02],
        [-W, W, L - 0.02, L],
        [-W, -W + 0.02, -L, L],
        [W - 0.02, W, -L, L],
      ] as const)
        k.block(x0, x1, H, H + 0.04, z0, z1, OLIVE);
      k.block(-W + 0.02, W - 0.02, H - 0.005, H, -L + 0.02, L - 0.02, [0.12, 0.1, 0.07]);
      k.block(-W - 0.06, -W - 0.01, 0.02, H + 0.3, -L - 0.01, L + 0.01, OLIVE, {
        rot: [0, 0, 0.18],
      });
      k.block(-0.17, 0.17, H, H + 0.03, -0.33, -0.02, ZINC);
      k.block(-0.17, 0.17, H, H + 0.03, 0.02, 0.33, ZINC);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          const pick = k.rnd() < 0.8;
          if (pick) k.cyl(-0.12 + j * 0.08, H + 0.055, 0.06 + i * 0.055, 0.008, 0.05, BRASS);
        }
    },
  },
]);
