import type { RGB } from '../../../render/clay';
import type { AssetDef } from '../../kit';

// Il furgone aggiustato della banda (blender/furgone/carrozzeria.py): terzo mezzo del sistema della macchina, accanto alla
// berlina e all'auto della fuga. Davanti = +x, origine a terra al centro, z a destra. Le misure sono quelle dello script:
// se cambiano di là, cambiano qui.

type P3 = [number, number, number];

export const VAN_BODY = {
  /** lunghezza (senza paraurti: con quelli 7 cm in più per parte), larghezza, altezza */
  L: 4.7,
  W: 1.9,
  H: 2.15,
  axleFront: 1.62,
  axleRear: -1.35,
  /** z del mozzo, a destra e a sinistra */
  track: 0.8,
  wheelR: 0.33,
  /** cuscini: guida, accanto, dietro a sinistra, dietro a destra, dietro in mezzo (quest'ultimo senza finestrino) */
  seats: [
    [0.4, 0.86, -0.47],
    [0.4, 0.86, 0.47],
    [-0.52, 0.86, -0.54],
    [-0.52, 0.86, 0.54],
    [-0.52, 0.86, 0],
  ] as [P3, P3, P3, P3, P3],
  /** mozzo del volante (z: quella del posto di guida) e quanto è inclinato */
  steering: { x: 0.96, y: 1.3, tilt: -0.6 },
  roofY: 2.15,
  /** il cielo, da dentro */
  skyY: 2.05,
  /** il filo di sotto dei finestrini */
  belt: 1.22,
  /** il pavimento, e il sotto della scocca */
  floor: 0.5,
  belly: 0.3,
  /**
   * il vano di carico, vuoto: da x0 a x1, largo ±z; sotto archTop le scatole delle ruote (x −1,81…−0,89) lo stringono a
   * ±archZ. Con gli scaffali in mezzo restano liberi ±0,49
   */
  cargo: { x0: -2.27, x1: -0.98, z: 0.84, yFloor: 0.52, yTop: 2.0, archZ: 0.56, archTop: 0.85 },
  nose: 2.35,
  tail: -2.35,
  /** base del parabrezza */
  cowl: 1.45,
  /**
   * le due ante dietro hanno i cardini verticali: «baule» (sinistra) si apre con rotation.y = −open, «baule-2» (destra)
   * con rotation.y = +open
   */
  doors: { left: 'baule', right: 'baule-2', open: 1.75 },
};

const GREEN: RGB = [0.5, 0.56, 0.5];

export const FURGONE: AssetDef[] = [
  {
    id: 'furgone-banda',
    name: 'Furgone della banda, aggiustato (senza ruote né volante)',
    cat: 'veicoli',
    // gli stessi tag dell'auto della fuga, più "baule-2"; punti: motore, scarico, specchio-s/d/c, radio, baule-dentro,
    // scaffali, volante, tetto, posto-0..4
    slots: { carrozzeria: GREEN },
    build(k) {
      k.model('furgone-banda');
      k.model('sotto-mezzi', 'furgone');
    },
  },
  {
    // sopra il furgone, stesso sistema: "presa" sta sul cofano (tag "cofano"); gli altri sono fermi sulla scocca
    id: 'furgone-banda-kit',
    name: 'Pezzi del furgone della banda',
    cat: 'veicoli',
    slots: { carrozzeria: GREEN },
    variants: [
      'spoiler',
      'minigonne',
      'paraurti',
      'paraurti-dietro',
      'presa',
      'portapacchi',
      'scaffali',
    ],
    build: (k) => k.model('furgone-banda-kit'),
  },
  {
    id: 'furgone-banda-ruota',
    name: 'Ruota del furgone: lamiera coi fori, o cerchi in lega',
    cat: 'veicoli',
    variants: ['', 'sportive', 'lega', 'corsa'],
    build: (k) => k.model('furgone-banda-ruota'),
  },
  {
    id: 'furgone-banda-volante',
    name: 'Volante del furgone, col nastro',
    cat: 'veicoli',
    build: (k) => k.model('furgone-banda-volante'),
  },
];
