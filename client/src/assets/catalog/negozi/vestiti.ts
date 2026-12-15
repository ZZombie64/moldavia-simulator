import { defineAssets, type Kit } from '../../kit';
import type { RGB } from '../../../render/clay';

// Il negozio di vestiti sul viale, «Видишь туфли — видишь деньги» («vedi le scarpe, vedi i soldi»): un negozietto
// di roba importata degli anni 90, intonaco color crema, vetrine larghe coi manichini, l'insegna nera con le
// lettere d'oro e il logo (una scarpa a punta su una moneta d'oro, con una banconota che spunta dietro). Dentro
// stender coi vestiti appesi, scarpe in fila sullo scaffale, lo specchio e il bancone di Franciscu Conturv.
// I pezzi sono fatti in Blender (blender/<id>/, script blender/insegna-vestiti/negozio_vestiti.py); il guscio lo
// costruisce world/city/clothesShop.ts.

const BLACK: RGB = [0.07, 0.07, 0.08];
const STEEL: RGB = [0.62, 0.63, 0.66];

/** i colori dei vestiti appesi e piegati */
const CLOTH: RGB[] = [
  [0.09, 0.08, 0.08],
  [0.36, 0.2, 0.11],
  [0.26, 0.31, 0.18],
  [0.15, 0.2, 0.45],
  [0.7, 0.13, 0.12],
  [0.9, 0.9, 0.88],
  [0.62, 0.48, 0.3],
  [0.35, 0.15, 0.45],
  [0.3, 0.55, 0.75],
  [0.36, 0.36, 0.38],
];
const pickCloth = (k: Kit) => CLOTH[Math.floor(k.rnd() * CLOTH.length)]!;
const dim = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];

/** un vestito appeso a una gruccia, sul piano z; altezza della gruccia `y` */
function hanging(k: Kit, x: number, y: number, z: number, c: RGB, long: boolean) {
  k.box(x, y + 0.04, z, 0.32, 0.012, 0.012, STEEL);
  k.box(x, y + 0.08, z, 0.012, 0.06, 0.012, STEEL);
  const h = long ? 0.95 : 0.62;
  k.box(x, y - h / 2, z, 0.44, h, 0.05, c);
  // le maniche, un po' più scure
  for (const s of [-1, 1]) k.box(x + s * 0.24, y - h * 0.42, z, 0.07, h * 0.8, 0.05, dim(c, 0.85));
}

export const VESTITI = defineAssets([
  {
    id: 'insegna-vestiti',
    name: 'Insegna del negozio di vestiti: tabella nera, «ВИДИШЬ ТУФЛИ / ВИДИШЬ ДЕНЬГИ» in oro e il logo',
    cat: 'mercato',
    // in Blender (blender/insegna-vestiti/, script negozio_vestiti.py): origine al centro del bordo basso,
    // appoggiata al muro; davanti (+x) la strada. Larga 8,4, alta 1,25. Le righe d'oro sono CLOTHES_SIGN (shared)
    build: (k) => k.model('insegna-vestiti'),
  },
  {
    id: 'logo-vestiti',
    name: 'Logo del negozio di vestiti, da appendere in vetrina o sopra il bancone',
    cat: 'mercato',
    // in Blender (blender/logo-vestiti/): origine al centro, sul muro; davanti +x
    build: (k) => k.model('logo-vestiti'),
  },
  {
    id: 'vetrata-vestiti',
    name: 'Vetrata larga del negozio di vestiti, col telaio nero (4,4 × 2,2 m)',
    cat: 'mercato',
    // in Blender (blender/vetrata-vestiti/): origine al centro del davanzale, nel muro; davanti (+x) la strada
    build: (k) => k.model('vetrata-vestiti'),
  },
  {
    id: 'stender-vestiti',
    name: 'Stender cromato con giacche e magliette appese (varianti: lunghe, corte)',
    cat: 'mercato',
    variants: ['lunghe', 'corte'],
    build(k) {
      // lo stender cromato è in Blender (blender/stender-vestiti/); i vestiti appesi cambiano, li mette il codice.
      // Lungo z, 1,6 m; davanti (+x) i clienti
      const long = k.variant === 'lunghe';
      const Y = long ? 1.7 : 1.45;
      k.model('stender-vestiti');
      for (let z = -0.68; z <= 0.7; z += 0.12) hanging(k, 0, Y - 0.06, z, pickCloth(k), long);
    },
  },
  {
    id: 'manichino',
    name: 'Manichino da vetrina col vestito addosso (giacca a caso, colori con rnd)',
    cat: 'mercato',
    build(k) {
      // in Blender (blender/manichino/): davanti +x, sul piedistallo tondo; giacca e pantaloni a caso
      k.c.giacca = pickCloth(k);
      k.c.pantaloni = pickCloth(k);
      k.model('manichino');
    },
  },
  {
    id: 'scaffale-scarpe',
    name: 'Scaffale a muro con le scarpe in fila, a paia',
    cat: 'mercato',
    build(k) {
      // lo scaffale è in Blender (blender/scaffale-scarpe/); le scarpe a paia le mette il codice.
      // Origine al centro del fondo, contro il muro; davanti +x. Largo 1,8, alto 1,6
      k.model('scaffale-scarpe');
      for (const y of [0.15, 0.55, 0.95, 1.35]) {
        for (let z = -0.72; z <= 0.73; z += 0.36) {
          const c = k.rnd() < 0.55 ? BLACK : pickCloth(k);
          for (const s of [-1, 1]) {
            k.blob(0.16, y + 0.045, z + s * 0.06, 0.12, 0.04, 0.045, c);
            k.blob(0.12, y + 0.08, z + s * 0.06, 0.06, 0.05, 0.04, c);
          }
        }
      }
    },
  },
  {
    id: 'specchio-negozio',
    name: 'Specchio alto in piedi, con la cornice dorata',
    cat: 'mercato',
    // in Blender (blender/specchio-negozio/): davanti +x, appoggiato al muro
    build: (k) => k.model('specchio-negozio'),
  },
  {
    id: 'banco-vestiti',
    name: 'Bancone di legno del negozio di vestiti, col registratore e i vestiti piegati',
    cat: 'mercato',
    build(k) {
      // in Blender (blender/banco-vestiti/, col collisore): davanti (+x) i clienti, dietro (−x) il commesso;
      // lungo z, 2,4 m. Le pile di magliette piegate cambiano colore: le mette il codice
      k.model('banco-vestiti');
      for (const z of [-0.85, -0.45]) {
        let y = 0.99;
        for (let i = 0; i < 4; i++) {
          k.block(-0.12, 0.18, y, y + 0.045, z - 0.16, z + 0.16, pickCloth(k));
          y += 0.045;
        }
      }
    },
  },
  {
    id: 'franciscu-conturv',
    name: 'Franciscu Conturv, il commesso del negozio di vestiti',
    cat: 'persone',
    front: '-z',
    // in Blender (blender/franciscu-conturv/, script blender/persona/persone.py): in piedi, davanti −z, origine
    // ai piedi, misure delle persone del quartiere. Giovane e magro, capelli castani lisci fino alle spalle con la
    // riga in mezzo, occhiali tondi scuri, felpa blu col cappuccio e la tasca davanti, jeans
    build(k) {
      Object.assign(k.c, {
        pelle: [0.92, 0.76, 0.66],
        maglia: [0.2, 0.3, 0.55],
        sotto: [0.18, 0.2, 0.28],
        capelli: [0.36, 0.23, 0.13],
      });
      k.model('franciscu-conturv');
    },
  },
]);
