import type { RGB } from '../../../render/clay';
import { defineAssets, type AssetDef } from '../../kit';

// L'arredo di Navi (Phil, 22 dicembre): la piazza, il lungolago, il porto, i cortili dei blocchi e i giardini delle case
// basse. Tutto in Blender (blender/navi/arredo.py); dove sta lo decide world/navi/arredo.ts. Davanti +x, origine a terra.

const GLOBE: RGB = [1, 0.82, 0.5];

const model = (id: string, name: string, cat: AssetDef['cat'], variants?: string[]): AssetDef => ({
  id,
  name,
  cat,
  variants,
  build: (k) => k.model(id),
});

export const ARREDO_NAVI = defineAssets([
  model('monumento-operaio', 'Monumento all’operaio del vino, col grappolo alzato', 'strada'),
  model('fontana-navi', 'Fontana della piazza, a due coppe', 'strada'),
  {
    id: 'lampione-piazza',
    name: 'Lampione di ghisa a tre globi',
    cat: 'strada',
    build(k) {
      k.model('lampione-piazza');
      k.light(0, 3.6, 0, GLOBE, 2, 14);
    },
  },
  {
    id: 'chiosco-botte',
    name: 'Chiosco del vino dentro una botte',
    cat: 'strada',
    build(k) {
      k.model('chiosco-botte');
      k.light(2.1, 2.1, 0, GLOBE, 1.2, 7);
    },
  },
  model('tavolino-ombrellone', 'Tavolino con l’ombrellone e tre sgabelli', 'strada'),
  // lunga 4 lungo z, larga 1,6
  model('aiuola-rose', 'Aiuola di rose col bordo di cemento', 'strada'),
  model('fioriera-cemento', 'Fioriera di cemento a coppa', 'strada'),
  // tre metri lungo z, col pilastro al capo -z
  model('balaustra', 'Balaustra del lungolago', 'strada'),
  // origine alla bocca, alta un metro
  model('campana-bronzo', 'Campana di bronzo (campanile e scuola di Navi)', 'strada'),
  model('stele-navi', 'Stele all’ingresso di Navi', 'strada'),
  // il braccio verso +x, il gancio a 15,5; ci si passa sotto
  model('gru-porto', 'Gru a portale del porto', 'strada'),
  model('merce-porto', 'Merce sulla banchina (varianti: casse, botti, sacchi, bancali)', 'strada', [
    'casse',
    'botti',
    'sacchi',
    'bancali',
  ]),
  model('reti-stese', 'Reti da pesca stese ad asciugare', 'strada'),
  // lo scivolo verso -x
  model('razzo-giochi', 'Razzo dei giardinetti con lo scivolo', 'cortile'),
  model('giostra-girevole', 'Giostra girevole dei giardinetti', 'cortile'),
  model('biciclette', 'Rastrelliera con le biciclette degli operai', 'cortile'),
  model('bacheca-manifesti', 'Bacheca coi manifesti', 'strada'),
  {
    // due metri lungo z; il cancelletto è aperto verso -x (il giardino)
    ...model('staccionata-bassa', 'Staccionata bassa dei giardini', 'cortile', [
      'dritta',
      'cancelletto',
    ]),
    slots: { vernice: [0.85, 0.84, 0.78] },
  },
  {
    ...model('pullmino-fabbrica', 'Pullmino del combinat', 'veicoli'),
    build(k) {
      k.model('pullmino-fabbrica');
      k.model('sotto-mezzi', 'pullmino');
    },
  },
]);
