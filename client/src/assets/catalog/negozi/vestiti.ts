import { CLOTHES_SIGN } from '@game/shared';
import { defineAssets, type Kit } from '../../kit';
import type { RGB } from '../../../render/clay';
import { write } from './negozi';

// Il negozio di vestiti sul viale, «Видишь туфли — видишь деньги» («vedi le scarpe, vedi i soldi»): un negozietto
// di roba importata degli anni 90, intonaco color crema, vetrine larghe coi manichini, l'insegna nera con le
// lettere d'oro e il logo (una scarpa a punta su una moneta d'oro, con una banconota che spunta dietro). Dentro
// stender coi vestiti appesi, scarpe in fila sullo scaffale, lo specchio e il bancone di Franciscu Conturv.
// Il guscio lo costruisce world/city/clothesShop.ts.

const BLACK: RGB = [0.07, 0.07, 0.08];
const GOLD: RGB = [0.95, 0.72, 0.2];
const WOOD: RGB = [0.45, 0.28, 0.16];
const STEEL: RGB = [0.62, 0.63, 0.66];
const CREAM: RGB = [0.92, 0.88, 0.78];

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

/** il logo, sul piano x = `x` (davanti = +x), centrato in (y, z), largo circa 2·r */
function logo(k: Kit, x: number, y: number, z: number, r: number) {
  // la banconota verde che spunta dietro la moneta, storta
  k.box(x, y + r * 0.55, z + r * 0.55, 0.012, r * 0.75, r * 1.3, [0.3, 0.55, 0.32], {
    layer: 'decal',
    rot: [0.5, 0, 0],
  });
  k.box(x + 0.004, y + r * 0.55, z + r * 0.55, 0.012, r * 0.35, r * 0.35, [0.2, 0.4, 0.24], {
    layer: 'decal',
    rot: [0.5, 0, 0],
  });
  // la moneta d'oro col bordo più scuro
  k.cyl(x + 0.01, y, z, r, 0.03, dim(GOLD, 0.75), { rot: [0, 0, Math.PI / 2] });
  k.cyl(x + 0.02, y, z, r * 0.86, 0.03, GOLD, { rot: [0, 0, Math.PI / 2] });
  // la scarpa a punta, nera e lucida: suola, tomaia, punta lunga, tacco
  const sx = x + 0.045;
  k.box(sx, y - r * 0.3, z, 0.02, r * 0.1, r * 1.5, BLACK);
  k.blob(sx, y - r * 0.12, z + r * 0.25, 0.02, r * 0.26, r * 0.45, BLACK);
  k.blob(sx, y - r * 0.2, z - r * 0.4, 0.02, r * 0.14, r * 0.42, BLACK);
  k.box(sx, y - r * 0.42, z + r * 0.62, 0.02, r * 0.22, r * 0.14, BLACK);
  // il riflesso e i lacci d'oro
  k.box(sx + 0.012, y - r * 0.02, z + r * 0.15, 0.005, r * 0.05, r * 0.3, [0.5, 0.5, 0.55], {
    layer: 'decal',
  });
  for (const dz of [0.05, 0.2])
    k.box(sx + 0.012, y - r * 0.12, z + r * dz, 0.005, r * 0.18, r * 0.04, GOLD, {
      layer: 'decal',
    });
}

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
    build(k) {
      // origine al centro del bordo basso, appoggiata al muro; davanti (+x) la strada. Larga 8,4, alta 1,25
      const W = 8.4,
        H = 1.25;
      k.block(0, 0.08, 0, H, -W / 2, W / 2, BLACK);
      k.block(0.08, 0.1, H - 0.05, H, -W / 2, W / 2, GOLD); // filo d'oro sopra e sotto
      k.block(0.08, 0.1, 0, 0.05, -W / 2, W / 2, GOLD);
      // il logo a destra di chi guarda (−z), le due righe accanto
      logo(k, 0.08, H / 2, -W / 2 + 0.75, 0.5);
      const [a, b] = CLOTHES_SIGN;
      write(k, a, 0.09, 0.68, 0.068, GOLD, 'glow', 0, 0.6);
      write(k, b, 0.09, 0.14, 0.068, GOLD, 'glow', 0, 0.6);
    },
  },
  {
    id: 'logo-vestiti',
    name: 'Logo del negozio di vestiti, da appendere in vetrina o sopra il bancone',
    cat: 'mercato',
    build(k) {
      // origine al centro, sul muro; davanti +x
      k.cyl(0.005, 0, 0, 0.42, 0.01, BLACK, { rot: [0, 0, Math.PI / 2] });
      logo(k, 0.01, 0, 0, 0.36);
    },
  },
  {
    id: 'vetrata-vestiti',
    name: 'Vetrata larga del negozio di vestiti, col telaio nero (4,4 × 2,2 m)',
    cat: 'mercato',
    build(k) {
      // origine al centro del davanzale, nel muro; davanti (+x) la strada
      const W = 4.4,
        H = 2.2;
      for (const s of [-1, 1])
        k.block(-0.08, 0.08, 0, H, s * (W / 2) - 0.07, s * (W / 2) + 0.07, BLACK);
      for (const y of [0, H - 0.07]) k.block(-0.08, 0.08, y, y + 0.07, -W / 2, W / 2, BLACK);
      k.block(-0.06, 0.06, 0.07, H - 0.07, -0.03, 0.03, BLACK);
      k.block(-0.01, 0.01, 0.07, H - 0.07, -W / 2, W / 2, [0.6, 0.7, 0.75], { layer: 'glass' });
      // la scritta dei saldi sul vetro, a pennello
      k.block(0.012, 0.016, H - 0.55, H - 0.35, -W / 2 + 0.4, -W / 2 + 1.5, [0.85, 0.15, 0.1], {
        layer: 'decal',
      });
    },
  },
  {
    id: 'stender-vestiti',
    name: 'Stender cromato con giacche e magliette appese (varianti: lunghe, corte)',
    cat: 'mercato',
    variants: ['lunghe', 'corte'],
    build(k) {
      // lungo z, 1,6 m; davanti (+x) i clienti. La sbarra a 1,7 m
      const long = k.variant === 'lunghe';
      const Y = long ? 1.7 : 1.45;
      for (const s of [-1, 1]) {
        k.post(0, 0, s * 0.8, 0.02, Y, STEEL);
        k.box(0, 0.02, s * 0.8, 0.5, 0.03, 0.05, STEEL); // i piedi
        for (const t of [-1, 1]) k.blob(t * 0.24, 0.03, s * 0.8, 0.03, 0.03, 0.03, BLACK);
      }
      k.cyl(0, Y, 0, 0.015, 1.64, STEEL, { rot: [Math.PI / 2, 0, 0] });
      // i vestiti di fianco, uno dietro l'altro
      for (let z = -0.68; z <= 0.7; z += 0.12) hanging(k, 0, Y - 0.06, z, pickCloth(k), long);
    },
  },
  {
    id: 'manichino',
    name: 'Manichino da vetrina col vestito addosso (giacca a caso, colori con rnd)',
    cat: 'mercato',
    build(k) {
      // davanti +x; in piedi su un piedistallo tondo
      const skin: RGB = [0.88, 0.84, 0.78];
      const jacket = pickCloth(k);
      const trousers = pickCloth(k);
      k.post(0, 0, 0, 0.2, 0.04, BLACK);
      k.post(0, 0.04, 0, 0.025, 0.4, STEEL);
      for (const s of [-1, 1]) k.cyl(0, 0.7, s * 0.1, 0.07, 0.62, trousers);
      k.blob(0, 1.25, 0, 0.17, 0.38, 0.27, jacket);
      k.blob(0.02, 1.38, 0, 0.12, 0.12, 0.1, dim(jacket, 0.7)); // il collo della giacca aperto
      for (const s of [-1, 1])
        k.blob(0, 1.2, s * 0.32, 0.07, 0.3, 0.07, jacket, { rot: [s * 0.12, 0, 0] });
      for (const s of [-1, 1]) k.blob(0, 0.92, s * 0.35, 0.05, 0.06, 0.05, skin);
      k.cyl(0, 1.66, 0, 0.04, 0.1, skin);
      k.blob(0, 1.82, 0, 0.13, 0.16, 0.12, skin); // testa liscia, senza faccia
    },
  },
  {
    id: 'scaffale-scarpe',
    name: 'Scaffale a muro con le scarpe in fila, a paia',
    cat: 'mercato',
    build(k) {
      // origine al centro del fondo, contro il muro; davanti +x. Largo 1,8, alto 1,6
      k.block(-0.02, 0, 0, 1.6, -0.9, 0.9, WOOD);
      for (const y of [0.15, 0.55, 0.95, 1.35]) {
        k.block(0, 0.32, y - 0.03, y, -0.9, 0.9, WOOD);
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
    build(k) {
      // davanti +x, appoggiato al muro
      k.block(-0.06, 0, 0.05, 1.95, -0.4, 0.4, dim(GOLD, 0.8));
      k.block(0, 0.012, 0.12, 1.88, -0.33, 0.33, [0.72, 0.8, 0.84], { layer: 'glass' });
      k.block(-0.1, 0.06, 0, 0.06, -0.45, 0.45, WOOD);
    },
  },
  {
    id: 'banco-vestiti',
    name: 'Bancone di legno del negozio di vestiti, col registratore e i vestiti piegati',
    cat: 'mercato',
    build(k) {
      // davanti (+x) i clienti, dietro (−x) il commesso; lungo z, 2,4 m
      k.block(-0.3, 0.3, 0, 0.95, -1.2, 1.2, WOOD, { solid: true });
      k.block(0.3, 0.31, 0.1, 0.85, -1.15, 1.15, dim(WOOD, 0.8));
      k.block(-0.34, 0.34, 0.95, 0.99, -1.22, 1.22, CREAM);
      // il registratore di cassa
      k.block(-0.25, 0.05, 0.99, 1.11, 0.3, 0.7, [0.25, 0.25, 0.27]);
      k.box(-0.15, 1.18, 0.5, 0.16, 0.14, 0.3, [0.3, 0.3, 0.32], { rot: [0, 0, 0.3] });
      // pile di magliette piegate
      for (const z of [-0.85, -0.45]) {
        let y = 0.99;
        for (let i = 0; i < 4; i++) {
          k.block(-0.12, 0.18, y, y + 0.045, z - 0.16, z + 0.16, pickCloth(k));
          y += 0.045;
        }
      }
      // il sacchetto di plastica col logo, pronto per chi compra
      k.block(0, 0.22, 0.99, 1.33, 0.85, 1.12, [0.92, 0.92, 0.9]);
      k.blob(0.225, 1.15, 0.985, 0.005, 0.07, 0.07, GOLD, { layer: 'decal' });
    },
  },
  {
    id: 'franciscu-conturv',
    name: 'Franciscu Conturv, il commesso del negozio di vestiti',
    cat: 'persone',
    front: '-z',
    build(k) {
      // in piedi, davanti −z, origine ai piedi; le misure della persona del quartiere. Giovane, magro, capelli
      // castani lisci fino alle spalle con la riga in mezzo, occhiali tondi scuri, felpa blu col cappuccio
      const skin: RGB = [0.92, 0.76, 0.66];
      const hoodie: RGB = [0.2, 0.3, 0.55];
      const jeans: RGB = [0.18, 0.2, 0.28];
      const hair: RGB = [0.36, 0.23, 0.13];
      const hip = 0.62;
      for (const s of [-1, 1]) {
        k.cyl(s * 0.1, 0.31, 0, 0.07, 0.62, jeans);
        k.blob(s * 0.1, 0.05, -0.06, 0.085, 0.06, 0.14, [0.12, 0.11, 0.1]);
      }
      // la felpa: busto, tasca davanti, laccetti del cappuccio, cappuccio dietro il collo, maniche
      k.blob(0, hip + 0.33, 0, 0.25, 0.4, 0.2, hoodie);
      k.blob(0, hip + 0.12, -0.17, 0.15, 0.07, 0.04, dim(hoodie, 0.82));
      for (const s of [-1, 1])
        k.box(s * 0.05, hip + 0.55, -0.19, 0.012, 0.14, 0.012, [0.85, 0.85, 0.85]);
      k.blob(0, hip + 0.66, 0.13, 0.17, 0.1, 0.09, dim(hoodie, 0.9));
      k.blob(0, hip + 0.68, 0, 0.11, 0.05, 0.11, hoodie); // il collo della felpa
      for (const s of [-1, 1]) {
        k.blob(s * 0.28, hip + 0.3, 0, 0.085, 0.3, 0.085, hoodie, { rot: [0, 0, s * 0.12] });
        k.blob(s * 0.32, hip + 0.03, -0.02, 0.065, 0.065, 0.065, skin);
      }
      // la testa: viso giovane, naso, occhi, un'ombra di baffetti
      const hy = hip + 0.93;
      k.blob(0, hy, 0, 0.19, 0.21, 0.19, skin);
      k.blob(0, hy - 0.02, -0.19, 0.045, 0.055, 0.055, skin);
      for (const s of [-1, 1])
        k.blob(s * 0.072, hy + 0.04, -0.165, 0.022, 0.025, 0.015, [0.2, 0.17, 0.14]);
      k.blob(0, hy - 0.085, -0.17, 0.05, 0.012, 0.012, dim(skin, 0.8));
      // capelli lisci, riga in mezzo: calotta, la massa dietro fin sotto le spalle, i lati che coprono le
      // orecchie e scendono larghi, due ciocche davanti un po' ondulate
      k.blob(0, hy + 0.04, 0.01, 0.2, 0.19, 0.2, hair);
      k.box(0, hy - 0.16, 0.15, 0.36, 0.48, 0.05, hair, { rot: [-0.08, 0, 0] });
      for (const s of [-1, 1]) {
        k.box(s * 0.19, hy - 0.13, 0.04, 0.04, 0.44, 0.26, hair);
        k.blob(s * 0.17, hy - 0.33, -0.06, 0.05, 0.09, 0.06, hair, { rot: [0.2, 0, s * 0.2] });
        k.blob(s * 0.21, hy - 0.37, 0.08, 0.07, 0.08, 0.1, hair);
        k.blob(s * 0.07, hy + 0.15, -0.14, 0.1, 0.05, 0.06, hair, { rot: [0, 0, s * -0.35] }); // la frangia aperta
      }
      k.box(0, hy + 0.2, -0.07, 0.012, 0.012, 0.14, dim(hair, 0.6), { rot: [0.4, 0, 0] }); // la riga
      // occhiali tondi, montatura scura: due anelli, il ponte, le stanghette
      for (const s of [-1, 1]) {
        k.torus(s * 0.075, hy + 0.04, -0.2, 0.058, [0.1, 0.08, 0.07]);
        k.box(s * 0.075, hy + 0.04, -0.198, 0.1, 0.1, 0.004, [0.55, 0.6, 0.62], { layer: 'glass' });
        k.box(s * 0.17, hy + 0.05, -0.11, 0.01, 0.012, 0.18, [0.1, 0.08, 0.07]);
      }
      k.box(0, hy + 0.05, -0.205, 0.04, 0.012, 0.012, [0.1, 0.08, 0.07]);
    },
  },
]);
