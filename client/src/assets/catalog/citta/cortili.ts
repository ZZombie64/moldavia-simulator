import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// Cose che danno un carattere a ogni cortile (world/city/courtyards.ts) e i mosaici sui fianchi ciechi
// dei palazzi (world/city/building.ts). Tutto inventato: motivi geometrici, niente opere vere.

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
    // in Blender (blender/citta/strutture.py), come tutte le strutture qui sotto; i pali e il piano fanno da urto
    build: (k) => k.model('piccionaia'),
  },
  {
    id: 'pozzo',
    name: 'Pozzo col tetto',
    cat: 'cortile',
    // vera di pietre a calce, rullo con la corda e il secchio, tetto di latta col galletto
    build: (k) => k.model('pozzo'),
  },
  {
    id: 'pergola',
    name: "Pergola con la vite e l'uva",
    cat: 'cortile',
    // vite, uva, tavolo con la tela cerata e due panche; l'arredo delle villette la stira
    build: (k) => k.model('pergola'),
  },
  {
    id: 'cabina-elettrica',
    name: 'Cabina elettrica di mattoni',
    cat: 'cortile',
    // mattoni, due porte di lamiera a +x, gli isolatori sul tetto
    build: (k) => k.model('cabina-elettrica'),
  },
  {
    id: 'box-lamiera',
    name: 'Box auto di lamiera',
    cat: 'cortile',
    slots: { lamiera: [0.34, 0.42, 0.4] },
    // le ante a +x; lo slot colora tutta la lamiera
    build: (k) => k.model('box-lamiera'),
  },
  {
    id: 'porta-calcio',
    name: 'Porta da calcio di tubi',
    cat: 'cortile',
    // il campo sta davanti (+x)
    build: (k) => k.model('porta-calcio'),
  },
  {
    id: 'canestro',
    name: 'Canestro da basket',
    cat: 'cortile',
    // il palo a x -0.7, il ferro a x 0.32
    build: (k) => k.model('canestro'),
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
