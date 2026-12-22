import { defineAssets, type AssetDef } from '../../kit';

// Gli edifici della città che non sono palazzi (Phil, 22 dicembre): negozi, casa della cultura, scuola, magazzino
// della frutta, centrale termica, asilo abbandonato, cantiere fermo. Tutto in Blender (blender/citta/edifici.py); chi li
// mette è world/city/small.ts. Pezzi di facciata: origine sul muro, davanti +x (fuori dal muro).

const model = (id: string, name: string, cat: AssetDef['cat'], variants?: string[]): AssetDef => ({
  id,
  name,
  cat,
  variants,
  build: (k) => k.model(id),
});

export const ARREDO_EDIFICI = defineAssets([
  // origine in basso al centro della luce. scuola, tenda, cartone 1,8 × 1,9; fabbrica 2,4 × 1,9; cultura 1,8 × 3,6 ad
  // arco; assi 1,7 × 1,8. Al massimo 60 triangoli: ce ne sono file intere
  model('finestra-telaio', 'Finestra a telaio degli edifici', 'palazzo', [
    'scuola',
    'tenda',
    'cartone',
    'fabbrica',
    'fabbrica-rotta',
    'cultura',
    'assi',
    'assi-storte',
  ]),
  // dal piano della scalinata (0,48) all'architrave (6,8); l'urto lo mette small.ts
  model('colonna-cultura', 'Colonna della casa della cultura', 'palazzo', ['sana', 'scrostata']),
  model('frontone-cultura', 'Frontone della casa della cultura, con la lira', 'palazzo'),
  model('scalinata-cultura', 'Scalinata della casa della cultura', 'palazzo'),
  model('portone-cultura', 'Porte a vetri della casa della cultura', 'palazzo'),
  model('locandine', 'Bacheca con le locandine', 'palazzo'),
  model('ingresso-scuola', 'Ingresso della scuola con la pensilina', 'palazzo'),
  // si posa sul tetto, a filo della facciata
  model('attico-scuola', 'Coronamento della scuola: orologio fermo e bandiera', 'palazzo'),
  // il torrino è 3 × 3,6 con la porta verso +x; il lucernario è lungo 4 lungo x
  model('sfiato-tetto', 'Roba dei tetti (camino, fungo, torrino, lucernario)', 'palazzo', [
    'camino',
    'fungo',
    'torrino',
    'lucernario',
  ]),
  model('scritta-tetto', 'Scritta di lamiera sul tetto', 'palazzo', ['univermag', 'bar', 'posta']),
  model('porta-edificio', 'Porte e portoni degli edifici', 'palazzo', [
    'scorrevole',
    'officina',
    'servizio',
    'legno',
    'sprangata',
  ]),
  // tre metri lungo z, sporge 1,85; origine all'attacco alto
  model('tettoia-lamiera', 'Tettoia di lamiera ondulata', 'palazzo', ['dritta', 'piegata']),
  model('condizionatore', 'Condizionatore a cassetta sulla staffa', 'palazzo'),
  {
    ...model('tenda-negozio', 'Tenda a righe del negozio', 'palazzo'),
    slots: { tela: [0.62, 0.24, 0.18] },
  },
  // tre metri; la cima arriva sul tetto coi corrimano
  model('scala-pioli', 'Scala a pioli sul muro', 'palazzo', ['tratto', 'gabbia', 'cima']),
  // alta 22; l'urto della canna lo mette small.ts, il condotto dei fumi va al muro verso +x
  model('ciminiera', 'Ciminiera di mattoni della centrale', 'palazzo'),
  model('mucchio-carbone', 'Mucchio di carbone con la pala', 'strada'),
  model('murale-asilo', 'Murale dell’asilo, scrostato', 'palazzo'),
  model('tetto-sfondato', 'Tetto sfondato dell’asilo', 'palazzo'),
  model('ferri-cantiere', 'Ferri d’attesa (sul pilastro, dal solaio)', 'palazzo', [
    'pilastro',
    'solaio',
  ]),
  model('cassero-pilastro', 'Tavole attorno al pilastro', 'palazzo'),
  model('betoniera', 'Betoniera ferma', 'strada'),
  model('pila-cantiere', 'Pile del cantiere (blocchi, cemento, tavole)', 'strada', [
    'blocchi',
    'cemento',
    'tavole',
  ]),
  // 5,4 lungo z
  model('muro-grezzo', 'Muro di mattoni cominciato', 'palazzo'),
]);
