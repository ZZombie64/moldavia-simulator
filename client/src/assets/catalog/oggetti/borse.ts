import { defineAssets } from '../../kit';

// Le borse dell'inventario, aperte e viste dall'alto: la roba ci cade dentro con la fisica
// (items/inventory.ts). Origine al centro del fondo, x larghezza, z profondità, aperte in alto. I modelli sono di
// Blender (blender/borse/borse.py, rifatti il 1 gennaio): le misure interne qui sotto sono scritte anche là.

/** misure interne (m) di ogni borsa: le pareti e i collisori dell'inventario vengono da qui */
export const BAGS = {
  tasca: { w: 0.3, d: 0.26, h: 0.16 },
  'tasca-interna': { w: 0.18, d: 0.4, h: 0.14 },
  // le borse sono un quinto più strette e un po' più basse di prima (c'era troppo spazio); il pezzo più lungo
  // (0,42 m, il videoregistratore: le misure sono size in shared/src/items.ts) ci sta ancora in sacco, borsone,
  // carrello e zaino (di traverso), quelli fino a 0,30 anche nel sacchetto
  sacco: { w: 0.45, d: 0.32, h: 0.26 },
  // il borsone un filo più piccolo ancora (Phil, 15 dicembre)
  borsone: { w: 0.65, d: 0.38, h: 0.28 },
  sacchetto: { w: 0.34, d: 0.24, h: 0.2 },
  carrello: { w: 0.58, d: 0.37, h: 0.34 },
  zaino: { w: 0.4, d: 0.29, h: 0.31 },
  astuccio: { w: 0.34, d: 0.12, h: 0.09 },
} as const;
export type BagLook = keyof typeof BAGS;

/** quanto sporge ogni borsa dalla misura interna (stoffa, manici, patta rovesciata): a sinistra, a destra, dietro, davanti */
export const BAG_ROOM: Record<BagLook, readonly [number, number, number, number]> = {
  tasca: [0.05, 0.05, 0.13, 0.05],
  'tasca-interna': [0.05, 0.06, 0.06, 0.06],
  sacco: [0.11, 0.11, 0.05, 0.05],
  borsone: [0.06, 0.06, 0.14, 0.14],
  sacchetto: [0.11, 0.11, 0.05, 0.05],
  carrello: [0.15, 0.03, 0.04, 0.04],
  zaino: [0.05, 0.05, 0.16, 0.13],
  astuccio: [0.03, 0.03, 0.13, 0.04],
};

export const BORSE = defineAssets([
  {
    id: 'borsa-aperta',
    name: 'Borsa dell’inventario, aperta',
    cat: 'bottino',
    variants: Object.keys(BAGS),
    build: (k) => k.model(`borsa-${k.variant}`),
  },
  {
    id: 'coperta-borse',
    name: 'Coperta dell’inventario, stesa',
    cat: 'bottino',
    build: (k) => k.model('coperta-borse'),
  },
]);
