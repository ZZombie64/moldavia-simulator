import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// La roba dello Sputnik, fatta in Blender (blender/spesa/spesa.py; Phil, 27 dicembre): `spesa` è quello che si compra, sul
// bancone e in mano a chi lo consuma (characters/snack.ts); `scorta` riempie scaffali e banchi frigo. Origine sotto.

export const SPESA = defineAssets([
  {
    id: 'spesa',
    name: 'Quello che vende Filipp: cartoccio d’alette, acqua, mezza anguria, vino, biscotti, salame; e il pezzo in mano: ala, fetta, biscotto',
    cat: 'mercato',
    // i pezzi `morso1` e `morso2` spariscono mangiando, `tappo` bevendo. Il salame è coricato lungo z
    variants: [
      'alette',
      'ala',
      'acqua',
      'acquamelone',
      'fetta',
      'vino',
      'biscotti',
      'biscotto',
      'salame',
    ],
    build: (k) => k.model('spesa'),
  },
  {
    id: 'scorta',
    name: 'Merce degli scaffali (barattoli, scatolette, vasetti, pacchi, scatole, bottiglie, sacchetti) e dei banchi frigo (mortadella, formaggio, salsicce, pollo, pesci)',
    cat: 'mercato',
    slots: { tinta: [0.85, 0.2, 0.12] as RGB },
    variants: [
      'barattolo',
      'conserva',
      'vasetto',
      'pacco',
      'scatola',
      'bottiglia',
      'sacchetto',
      'mortadella',
      'formaggio',
      'salsicce',
      'pollo',
      'pesci',
    ],
    build: (k) => k.model('scorta'),
  },
]);
