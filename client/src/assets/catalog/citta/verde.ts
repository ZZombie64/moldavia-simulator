import type { AssetDef } from '../../kit';
import { defineAssets } from '../../kit';

// Il verde e la roba per terra della città principale (Phil, 22 dicembre). Tutto in Blender (blender/citta/verde.py,
// dove stanno anche la siepe e il cespuglio rifatti); dove si mette lo decide world/city/suolo.ts.

const model = (id: string, name: string, variants?: string[]): AssetDef => ({
  id,
  name,
  cat: 'strada',
  variants,
  build: (k) => k.model(id),
});

export const VERDE = defineAssets([
  model('pioppo-viale', 'Pioppo cipressino del viale'),
  model('noce', 'Noce del marciapiede'),
  // senza urti, con le radici sei centimetri sotto terra
  model('ciuffo-erba', 'Ciuffo d’erba da prato e da crepa', ['verde', 'secca', 'bassa']),
  model('fiori-campo', 'Fiori di campo di fine estate', ['cicoria', 'achillea', 'verbasco']),
  // piatti, da appoggiare: larghi un metro e mezzo le foglie, uno le cartacce
  model('foglie-secche', 'Foglie cadute', ['pioppo', 'noce']),
  model('cartacce', 'Cartacce, pacchetti e bucce di semi', ['fogli', 'pacchetto', 'semi']),
  model('tombino', 'Tombino, grata di scolo, buco col ramo', ['chiuso', 'grata', 'aperto']),
]);
