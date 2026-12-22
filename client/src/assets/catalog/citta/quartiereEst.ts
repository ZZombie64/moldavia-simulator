import { defineAssets, type AssetDef } from '../../kit';

// L'arredo del quartiere, metà est (Phil, 22 dicembre): casa della cultura, cantiere fermo, scuola, parcheggi. Tutto in
// Blender (blender/citta/quartiere_est.py); dove sta lo decide world/city/quartiere-est.ts. Davanti +x, origine a terra.

const model = (id: string, name: string, cat: AssetDef['cat'], variants?: string[]): AssetDef => ({
  id,
  name,
  cat,
  variants,
  build: (k) => k.model(id),
});

export const QUARTIERE_EST = defineAssets([
  model('busto-poeta', 'Busto del poeta, col piccione', 'strada'),
  // tre in fila lungo z, 5,4 m; quello di mezzo è senza bandiera
  model('pennoni', 'Pennoni con le bandiere', 'strada'),
  // il braccio verso +x, 16 m, il gancio a 10,4
  model('gru-cantiere', 'Gru a torre ferma, col nido', 'strada'),
  // lunga lungo z, la porta su +x
  model('baracca-cantiere', 'Vagoncino degli operai', 'strada'),
  model('materiali-cantiere', 'Roba di cantiere (varianti: tubi, bobina)', 'strada', [
    'tubi',
    'bobina',
  ]),
  model('macchina-mattoni', 'Macchina senza ruote sui mattoni', 'cortile'),
  // lunga 7 lungo z, si guarda verso +x
  model('tribunetta', 'Tribunetta del campo', 'cortile'),
  // in fila lungo z, da -5,6 a 7,6
  model('attrezzi-ginnici', 'Attrezzi ginnici di tubo', 'cortile'),
  // il muso verso +x, la porta e la veranda verso +z
  model('autobus-baracca', 'Autobus dove abita il guardiano', 'cortile'),
]);
