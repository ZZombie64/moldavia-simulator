import { defineAssets, type AssetDef } from '../../kit';

// La roba in più della piazza del mercato (Phil, 22 dicembre), in Blender (blender/citta/mercato_strada.py).
// Davanti +x (chi compra), origine a terra.

const model = (id: string, name: string): AssetDef => ({
  id,
  name,
  cat: 'mercato',
  build: (k) => k.model(id),
});

export const ARREDO_MERCATO = defineAssets([
  // la colonna sta dietro, a -x
  model('bilancia-colonna', 'Bilancia a colonna «onesta»'),
  // il pianale carico davanti, le stanghe verso -x
  model('carretto-mano', 'Carretto a mano coi sacchi e la borsa a quadri'),
  // tre pile; quella alta a -x -z
  model('cassette-vuote', 'Pile di cassette vuote'),
  // telo a terra, ci si cammina sopra: d'urto c'è solo la borsa. La venditrice sta sullo sgabello, a -x
  model('vestiti-terra', 'Vestiti cinesi stesi su un telo'),
]);
