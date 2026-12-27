import { FRESHENER_IDS } from '@game/shared';
import { defineAssets } from '../../kit';

// I profumini dello specchietto (shared/src/fresheners.ts), uno per variante: oggetti veri, vecchi e scoloriti (Blender,
// blender/profumini/), appesi al laccetto. Origine dove il laccetto si lega: il resto pende sotto, fino a -165 mm. Davanti +x.
// Come si muovono: vehicles/car/freshener.ts

export const PROFUMINI = defineAssets([
  {
    id: 'profumino',
    name: 'Profumino dello specchietto: alberello, o uno di quelli degli achievement (variante)',
    cat: 'garage',
    variants: FRESHENER_IDS,
    build: (k) => k.model('profumino'),
  },
]);
