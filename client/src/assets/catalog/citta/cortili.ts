import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// Cose che danno un carattere a ogni cortile (world/city/courtyards.ts) e i mosaici sui fianchi ciechi
// dei palazzi (world/city/building.ts). Tutto inventato: motivi geometrici, niente opere vere.

const BLUE: RGB = [0.2, 0.42, 0.62];
const WHITE: RGB = [0.86, 0.85, 0.78];
const VINE: RGB[] = [
  [0.24, 0.38, 0.14],
  [0.3, 0.42, 0.16],
  [0.2, 0.32, 0.13],
];
const TILE = {
  sfondo: [0.24, 0.4, 0.5] as RGB,
  giallo: [0.86, 0.66, 0.2] as RGB,
  rosso: [0.68, 0.22, 0.16] as RGB,
  bianco: [0.84, 0.82, 0.74] as RGB,
  verde: [0.28, 0.45, 0.26] as RGB,
  viola: [0.4, 0.2, 0.42] as RGB,
};
const RX = Math.PI / 2;

export const CORTILI = defineAssets([
  {
    id: 'piccionaia',
    name: 'Piccionaia sui pali',
    cat: 'cortile',
    build(k) {
      const w = C.lightWood;
      for (const x of [-0.9, 0.9])
        for (const z of [-0.9, 0.9]) k.post(x, 0, z, 0.08, 2.2, C.darkWood, { solid: true });
      k.block(-1.1, 1.1, 2.15, 2.27, -1.1, 1.1, w, { solid: true });
      // casetta di assi dipinte, una di un colore diverso, coi buchi tondi
      k.block(-1, 0.3, 2.27, 3.7, -1, 1, BLUE);
      for (let i = 0; i < 5; i++)
        k.block(0.3, 0.34, 2.27, 3.7, -0.97 + i * 0.4, -0.63 + i * 0.4, i === 3 ? C.rust : BLUE);
      for (const z of [-0.5, 0.1, 0.65])
        k.cyl(0.345, 3.2, z, 0.12, 0.02, C.black, { rot: [0, 0, RX], layer: 'decal' });
      k.block(0.34, 0.6, 2.98, 3.02, -0.9, 0.9, w);
      // voliera di rete davanti, tetto di lamiera in pendenza
      for (const z of [-1, -0.5, 0, 0.5, 1]) k.box(1.05, 2.95, z, 0.03, 1.35, 0.03, C.metal);
      for (const y of [2.6, 3.0, 3.4, 3.62]) k.box(1.05, y, 0, 0.025, 0.025, 2, C.metal);
      k.box(0, 3.85, 0, 2.5, 0.07, 2.4, C.rust, { rot: [0, 0, -0.1] });
      // scala a pioli e piccioni appollaiati
      for (const z of [-0.2, 0.2]) k.box(-1.35, 1.1, z, 0.05, 2.35, 0.05, w, { rot: [0, 0, -0.2] });
      for (let i = 0; i < 6; i++) k.box(-1.55 + i * 0.075, 0.3 + i * 0.36, 0, 0.04, 0.04, 0.4, w);
      for (const [x, z] of [
        [0.5, -0.6],
        [0.5, 0.35],
        [-0.5, 0.7],
      ] as const) {
        const y = x < 0 ? 4.02 : 3.12;
        k.blob(x, y, z, 0.14, 0.09, 0.08, k.pick([WHITE, [0.45, 0.46, 0.52]] as RGB[]));
        k.blob(x + 0.12, y + 0.1, z, 0.05, 0.055, 0.05, [0.4, 0.42, 0.5]);
      }
    },
  },
  {
    id: 'pozzo',
    name: 'Pozzo col tetto',
    cat: 'cortile',
    build(k) {
      // vera di pietre dipinte a calce
      k.post(0, 0, 0, 0.72, 0.85, WHITE, { solid: true });
      k.cyl(0, 0.88, 0, 0.78, 0.1, [0.6, 0.57, 0.5]);
      k.cyl(0, 0.94, 0, 0.55, 0.02, C.black, { layer: 'decal' });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        k.blob(
          Math.cos(a) * 0.7,
          0.3 + (i % 3) * 0.2,
          Math.sin(a) * 0.7,
          0.12,
          0.09,
          0.12,
          [0.68, 0.66, 0.58],
        );
      }
      for (const z of [-0.85, 0.85]) k.post(0, 0, z, 0.07, 2.2, BLUE, { solid: true });
      // rullo con la corda, manovella e secchio
      k.cyl(0, 1.55, 0, 0.1, 1.6, C.darkWood, { rot: [RX, 0, 0] });
      k.cyl(0, 1.55, 0, 0.13, 0.3, [0.6, 0.52, 0.36], { rot: [RX, 0, 0] });
      k.box(0.12, 1.55, 0.98, 0.3, 0.04, 0.04, C.metal);
      k.box(0.26, 1.55, 1.08, 0.04, 0.04, 0.2, C.metal);
      k.box(0.12, 1.3, 0, 0.02, 0.5, 0.02, [0.6, 0.52, 0.36]);
      k.post(0.12, 0.95, 0, 0.14, 0.24, C.metal);
      // tetto a due falde con il bordo intagliato
      for (const s of [-1, 1]) {
        k.box(s * 0.5, 2.4, 0, 1.25, 0.07, 2.3, C.rust, { rot: [0, 0, -s * 0.6] });
        for (let i = 0; i < 6; i++) k.blob(s * 1.0, 2.02, -0.95 + i * 0.38, 0.05, 0.1, 0.12, BLUE);
      }
    },
  },
  {
    id: 'pergola',
    name: "Pergola con la vite e l'uva",
    cat: 'cortile',
    build(k) {
      for (const x of [-1.6, 0, 1.6])
        for (const z of [-1.3, 1.3]) k.post(x, 0, z, 0.05, 2.3, BLUE, { solid: true });
      for (const z of [-1.3, 1.3]) k.box(0, 2.32, z, 3.6, 0.07, 0.07, BLUE);
      for (let i = 0; i < 7; i++) k.box(-1.65 + i * 0.55, 2.37, 0, 0.05, 0.05, 3, C.lightWood);
      // foglie sopra e grappoli che pendono
      for (let i = 0; i < 16; i++)
        k.blob(
          -1.6 + (i % 4) * 1.07 + (k.rnd() - 0.5) * 0.4,
          2.48,
          -1.2 + Math.floor(i / 4) * 0.8 + (k.rnd() - 0.5) * 0.3,
          0.55,
          0.16,
          0.45,
          k.pick(VINE),
        );
      for (let i = 0; i < 9; i++) {
        const x = (k.rnd() - 0.5) * 3,
          z = (k.rnd() - 0.5) * 2.4;
        k.blob(x, 2.15, z, 0.08, 0.16, 0.08, [0.3, 0.14, 0.34]);
      }
      for (const z of [-1.3, 1.3]) k.blob(-1.6, 1.2, z, 0.16, 1.1, 0.16, VINE[0]!);
      // tavolo con la tela cerata, due panche, il fiasco
      k.block(-0.9, 0.9, 0.7, 0.76, -0.4, 0.4, [0.7, 0.25, 0.2], { solid: true });
      for (const x of [-0.75, 0.75]) k.block(x - 0.05, x + 0.05, 0, 0.7, -0.3, 0.3, C.darkWood);
      for (const z of [-0.8, 0.8]) {
        k.block(-0.9, 0.9, 0.4, 0.46, z - 0.15, z + 0.15, C.lightWood, { solid: true });
        for (const x of [-0.7, 0.7])
          k.block(x - 0.04, x + 0.04, 0, 0.4, z - 0.12, z + 0.12, C.darkWood);
      }
      k.post(0.2, 0.76, 0.05, 0.09, 0.22, [0.35, 0.08, 0.12]);
      k.post(0.2, 0.98, 0.05, 0.03, 0.1, [0.35, 0.08, 0.12]);
    },
  },
  {
    id: 'cabina-elettrica',
    name: 'Cabina elettrica di mattoni',
    cat: 'cortile',
    build(k) {
      const brick: RGB = [0.56, 0.34, 0.26];
      k.block(-1.5, 1.5, 0, 3, -1.9, 1.9, brick, { solid: true });
      k.block(-1.55, 1.55, 0, 0.35, -1.95, 1.95, C.concrete);
      k.block(-1.75, 1.75, 3, 3.18, -2.15, 2.15, C.concrete);
      // due porte di lamiera con le feritoie e il triangolo giallo
      for (const z of [-0.85, 0.85]) {
        k.block(1.5, 1.57, 0.2, 2.3, z - 0.75, z + 0.75, [0.36, 0.42, 0.38]);
        for (let i = 0; i < 4; i++)
          k.box(1.575, 1.85 + i * 0.1, z, 0.02, 0.04, 0.9, C.black, { layer: 'decal' });
        for (let i = 0; i < 4; i++)
          k.box(1.578, 1.2 + i * 0.07, z, 0.015, 0.07, 0.36 - i * 0.09, [0.9, 0.75, 0.15], {
            layer: 'decal',
          });
      }
      // isolatori sul tetto
      for (const z of [-0.8, 0, 0.8]) {
        k.post(-0.8, 3.18, z, 0.05, 0.45, C.metal);
        for (const y of [3.45, 3.58]) k.cyl(-0.8, y, z, 0.12, 0.05, [0.5, 0.3, 0.2]);
      }
    },
  },
  {
    id: 'box-lamiera',
    name: 'Box auto di lamiera',
    cat: 'cortile',
    slots: { lamiera: [0.34, 0.42, 0.4] },
    build(k) {
      const c = k.c.lamiera!;
      const dark: RGB = [c[0] * 0.75, c[1] * 0.75, c[2] * 0.75];
      k.block(-2.6, 2.6, 0, 2.05, -1.45, 1.45, c, { solid: true });
      // tetto bombato e nervature
      k.box(0, 2.16, 0, 5.3, 0.1, 2.5, dark);
      for (const s of [-1, 1])
        k.box(0, 2.1, s * 1.35, 5.3, 0.08, 0.5, dark, { rot: [s * 0.35, 0, 0] });
      for (let i = 0; i < 6; i++)
        for (const s of [-1, 1]) k.box(-2.2 + i * 0.88, 1, s * 1.47, 0.07, 1.95, 0.05, dark);
      // ante, lucchetto, ruggine in basso
      for (const s of [-1, 1]) k.block(2.6, 2.66, 0.08, 1.95, s * 0.03, s * 1.35, dark);
      k.box(2.7, 1.05, 0, 0.06, 0.14, 0.12, C.chrome);
      for (let i = 0; i < 3; i++)
        k.box(2.665, 0.2 + k.rnd() * 0.2, -1 + i * 0.9, 0.01, 0.25, 0.4, C.rust, {
          layer: 'decal',
        });
    },
  },
  {
    id: 'porta-calcio',
    name: 'Porta da calcio di tubi',
    cat: 'cortile',
    build(k) {
      // il campo sta davanti (+x)
      for (const z of [-1.5, 1.5]) {
        k.post(0, 0, z, 0.05, 2, WHITE, { solid: true });
        k.box(-0.45, 1, z, 0.05, 2.2, 0.05, C.metal, { rot: [0, 0, -0.42] });
      }
      k.cyl(0, 2, 0, 0.05, 3.1, WHITE, { rot: [RX, 0, 0] });
      // quel che resta della rete
      for (let i = 0; i < 5; i++)
        k.box(-0.45, 1, -1.2 + i * 0.35, 0.012, 2.15, 0.012, WHITE, { rot: [0, 0, -0.42] });
      for (let i = 0; i < 4; i++)
        k.box(-0.2 - i * 0.18, 1.6 - i * 0.4, -0.5, 0.012, 0.012, 1.9, WHITE);
    },
  },
  {
    id: 'canestro',
    name: 'Canestro da basket',
    cat: 'cortile',
    build(k) {
      k.post(-0.7, 0, 0, 0.08, 3.1, C.metal, { solid: true });
      k.box(-0.35, 3.05, 0, 0.75, 0.07, 0.07, C.metal);
      k.block(0, 0.05, 2.7, 3.7, -0.8, 0.8, C.lightWood);
      k.box(0.056, 3.15, 0, 0.01, 0.5, 0.6, C.rust, { layer: 'decal' });
      k.box(0.06, 3.15, 0, 0.01, 0.4, 0.5, C.lightWood, { layer: 'decal' });
      k.torus(0.32, 2.95, 0, 0.24, [0.75, 0.3, 0.12], { rot: [RX, 0, 0] });
    },
  },
  {
    id: 'mosaico',
    name: 'Mosaico sul fianco del palazzo',
    cat: 'palazzo',
    // origine sul muro, in basso al centro: 8 m per 10
    variants: ['sole', 'onde', 'vite'],
    build(k) {
      const D = { layer: 'decal' } as const;
      const T = TILE;
      const tile = (z: number, y: number, s: number, c: RGB, turn = 0, d = 0.06) =>
        k.box(d, y, z, 0.02, s, s, c, { ...D, rot: [turn, 0, 0] });
      k.box(0.03, 5, 0, 0.04, 10, 8, T.bianco, D);
      k.box(0.045, 5, 0, 0.03, 9.5, 7.5, T.sfondo, D);
      if (k.variant === 'onde') {
        // file di rombi a onda, con gli uccelli sopra
        for (let r = 0; r < 5; r++)
          for (let i = 0; i < 9; i++)
            tile(
              -3.2 + i * 0.8,
              1 + r * 0.95 + Math.sin(i * 0.8 + r) * 0.35,
              0.5,
              r % 2 ? T.bianco : T.verde,
              RX / 2,
            );
        for (const [z, y] of [
          [-1.8, 7],
          [0.4, 8],
          [2.2, 7.3],
        ] as const)
          for (const s of [-1, 1])
            k.box(0.06, y, z + s * 0.4, 0.02, 0.22, 0.95, T.bianco, {
              ...D,
              rot: [s * -0.45, 0, 0],
            });
      } else if (k.variant === 'vite') {
        // un tralcio con le foglie e due grappoli di tessere
        k.box(0.06, 5, -0.2, 0.02, 8.2, 0.28, T.verde, { ...D, rot: [0.12, 0, 0] });
        for (const [z, y] of [
          [-1.5, 7.8],
          [1.3, 8.3],
          [-1.9, 3.1],
          [1.9, 5.2],
        ] as const) {
          tile(z, y, 1.3, T.verde, RX / 2);
          tile(z, y, 0.6, T.giallo, RX / 2, 0.075);
        }
        for (const [z, y] of [
          [1.6, 3.9],
          [-1.7, 6.4],
        ] as const)
          for (let r = 0; r < 4; r++)
            for (let i = 0; i < 4 - r; i++)
              k.cyl(0.07, y - r * 0.5, z + (i - (3 - r) / 2) * 0.56, 0.25, 0.02, T.viola, {
                ...D,
                rot: [0, 0, RX],
              });
      } else {
        // il sole coi raggi sopra i campi a strisce
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          k.box(
            0.06,
            6.3 + Math.sin(a) * 2.2,
            Math.cos(a) * 2.2,
            0.02,
            0.28,
            1.1,
            i % 2 ? T.giallo : T.rosso,
            { ...D, rot: [-a, 0, 0] },
          );
        }
        k.cyl(0.07, 6.3, 0, 1.35, 0.02, T.giallo, { ...D, rot: [0, 0, RX] });
        k.cyl(0.085, 6.3, 0, 0.8, 0.02, T.rosso, { ...D, rot: [0, 0, RX] });
        for (let i = 0; i < 4; i++)
          k.box(
            0.06,
            0.7 + i * 0.62,
            0,
            0.02,
            0.5,
            7.2,
            [T.verde, T.giallo, T.rosso, T.verde][i]!,
            D,
          );
      }
    },
  },
]);
