import { defineAssets } from '../../kit';

// La scala crollata (docs/design.md, «Tipi di scala»; docs/persone-nuove.md punto 8), in Blender:
// blender/scale/crollata.py. Solo i modelli: nel gioco la scala la monta Phil. Misure della scala di oggi
// (world/city/stairwell.ts): rampa larga 1,4, 8 gradini da 17,5 cm su 3 m.

export const SCALA_CROLLATA = defineAssets([
  {
    // origine a terra all'attacco della rampa, al centro della larghezza; sale verso +x fino al pianerottolo di
    // mezzo (x 3, y 1,4); corrimano sul lato +z. Urti: tre gradoni di macerie da 25 cm (macerie1…3) e la rampa
    // appesa liscia (rampa). Punto corrimano: dove si appende il cartello-pericolo
    id: 'rampa-crollata',
    name: 'Rampa crollata: gradini appesi coi ferri, sotto il mucchio di macerie',
    cat: 'palazzo',
    build: (k) => k.model('rampa-crollata'),
  },
  {
    // larga quanto il vano (2,8 in z), alta 2,8, spessa 0,8; davanti +x. «intera»: un urto che chiude tutto;
    // «sfondata»: aperta in mezzo per 1 m (urti ai lati e sopra il buco, da 2,1 in su), la roba per terra davanti
    id: 'barricata-rottami',
    name: 'Barricata di rottami: armadio, rete, assi, copertoni, filo spinato',
    cat: 'palazzo',
    variants: ['intera', 'sfondata'],
    build: (k) => k.model('barricata-rottami'),
  },
  {
    // origine sul corrimano, dove pende col fil di ferro; la scritta guarda +x
    id: 'cartello-pericolo',
    name: 'Cartello scritto a mano: «ПРОХОДА НЕТ / Nu este trecere»',
    cat: 'palazzo',
    build: (k) => k.model('cartello-pericolo'),
  },
]);
