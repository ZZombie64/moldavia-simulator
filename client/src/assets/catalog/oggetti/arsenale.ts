import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// L'arsenale del garage aperto del vicino (world/garage/open.ts): roba dell'esercito sparita dai magazzini
// dopo il '91. Scaffale con le armi, rastrelliera dei fucili, casse di munizioni, la bandiera, Prigozhin e la
// pistola a piombini. Tutto in Blender (fred, 16 dicembre): blender/arsenale/arsenale.py e, per Prigozhin,
// blender/persona/prigozhin.py. Davanti +x, origine a terra (Prigozhin e la pistola: davanti -z).

/** il venditore d'armi del garage aperto: pelato, robusto, felpa col cappuccio marrone, pantaloni scuri */
const DEALER: Record<string, RGB> = {
  pelle: [0.86, 0.64, 0.54],
  maglia: [0.42, 0.32, 0.19],
  sotto: [0.16, 0.16, 0.17],
  // pelato: restano due ciuffi grigi sopra le orecchie
  capelli: [0.62, 0.6, 0.57],
};

/** il meccanico: salopette blu, coppola e baffi grigi (blender/gente/gente.py) */
const PONCHUTOV: Record<string, RGB> = {
  pelle: [0.84, 0.6, 0.49],
  maglia: [0.24, 0.33, 0.5],
  sotto: [0.24, 0.33, 0.5],
  capelli: [0.36, 0.34, 0.32],
};

export const ARSENALE = defineAssets([
  {
    id: 'bandiera-russa',
    name: 'Bandiera russa di stoffa appesa al muro con le puntine',
    cat: 'garage',
    // origine al muro, in basso al centro della bandiera; lunga lungo z, si appende con y
    build: (k) => k.model('bandiera-russa'),
  },
  {
    id: 'venditore-armi',
    name: 'Yevgeny Prigozhin, il venditore d’armi del garage aperto, in piedi',
    cat: 'persone',
    front: '-z',
    n: -1,
    build(k) {
      Object.assign(k.c, DEALER);
      k.model('venditore-armi');
      k.collider(0, 0.9, 0, 0.5, 1.8, 0.4);
    },
  },
  {
    // le ossa sono quelle della gente (assets/gente.ts): lo muove npc/ponchutov.ts
    id: 'ponchutov',
    name: 'Ponchutov, il meccanico, con la chiave in mano',
    cat: 'persone',
    front: '-z',
    n: -1,
    build(k) {
      Object.assign(k.c, PONCHUTOV);
      k.model('ponchutov');
    },
  },
  {
    // la pistola a piombini che vende Prigozhin: plastica nera, canna lunga e sottile, la bomboletta
    // di CO2 nel calcio col tappo d'ottone. Come le armi dell'Armato: canna verso -z, origine all'impugnatura;
    // punti bocca e finestra
    id: 'pistola-piombini',
    name: 'Pistola a piombini (plastica, CO2 nel calcio)',
    cat: 'garage',
    front: '-z',
    build: (k) => k.model('pistola-piombini'),
  },
  {
    id: 'fucile-militare',
    name: 'Fucile d’assalto militare (solo da vedere), in piedi',
    cat: 'garage',
    build: (k) => k.model('fucile-militare'),
  },
  {
    id: 'scaffale-armi',
    name: 'Scaffale di metallo con armi, cartucce ed elmetti',
    cat: 'garage',
    build(k) {
      k.model('scaffale-armi');
      k.collider(0.24, 0.97, 0, 0.48, 1.94, 1.8);
    },
  },
  {
    id: 'rastrelliera-fucili',
    name: 'Rastrelliera da muro con sei fucili',
    cat: 'garage',
    build(k) {
      k.model('rastrelliera-fucili');
      k.collider(0.14, 0.65, 0, 0.26, 1.3, 1.5);
    },
  },
  {
    id: 'cassa-munizioni',
    name: 'Cassa di munizioni dell’esercito, verde, chiusa o aperta',
    cat: 'garage',
    variants: ['chiusa', 'aperta'],
    build(k) {
      k.model('cassa-munizioni');
      k.collider(0, 0.15, 0, 0.44, 0.3, 0.78);
    },
  },
  {
    // dentro il garage aperto: pavimento a lastre, zoccolo verde e calce scrostata, trave, cornice del portone.
    // I muri pieni (coi colori del palazzo) li fa world/garage/open.ts. Origine al centro del portone, +x verso
    // dentro, z lungo la facciata; fatto per un palazzo profondo 12 m
    id: 'garage-aperto',
    name: 'Il garage aperto del vicino, dentro: pavimento, intonaco, trave',
    cat: 'garage',
    build: (k) => k.model('garage-aperto'),
  },
]);
