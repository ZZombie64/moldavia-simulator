import { defineAssets } from '../../kit';

// La scala col pozzo e la scala passante (docs/design.md, «Tipi di scala»), in Blender: blender/scale/interne.py.
// Nelle coordinate del vano scala (x da -1,4 a 1,4, z 0 a metà palazzo, il pianerottolo verso +z): si posano senza
// girarle, un pezzo per piano (world/city/stairwell.ts).

export const SCALE_INTERNE = defineAssets([
  {
    // rampe: da un piano a quello di sopra, tre rampe attorno al vuoto largo 0,9 (x da -0,45 a 0,45, z da 1 a 4,1);
    // affaccio: la ringhiera del pianerottolo sul vuoto; cima: quella dell'ultimo piano; fondo: il pavimento in fondo
    id: 'scala-pozzo',
    name: 'Scala col pozzo: tre rampe attorno alla tromba, ringhiera di ferro battuto',
    cat: 'palazzo',
    variants: ['rampe', 'affaccio', 'cima', 'fondo'],
    build: (k) => k.model('scala-pozzo'),
  },
  {
    // rampa: sale dritta da z 3,9 a z -1,5 nella metà di sinistra; terra: la stessa col muro e il ripostiglio sotto;
    // ringhiera: il parapetto del corridoio accanto; cima: quello dell'ultimo piano
    id: 'scala-passante',
    name: 'Scala passante: una rampa lunga e dritta, col corridoio accanto',
    cat: 'palazzo',
    variants: ['rampa', 'terra', 'ringhiera', 'cima'],
    build: (k) => k.model('scala-passante'),
  },
  {
    // origine a terra sul filo del muro, fuori è +x; larga 1,1
    id: 'uscita-retro',
    name: 'Porta di ferro sul retro, con la pensilina e i bidoni',
    cat: 'palazzo',
    variants: ['aperta', 'chiusa'],
    build: (k) => k.model('uscita-retro'),
  },
  // la casa dei portuali di Navi (blender/scale/portuali.py): la scala di legno, un pezzo per piano come le altre
  {
    id: 'scala-portuali',
    name: 'Scala di legno dei portuali, con le corde da barca per corrimano',
    cat: 'palazzo',
    variants: ['rampe', 'piano', 'cima', 'terra'],
    build: (k) => k.model('scala-portuali'),
  },
  {
    // origine sul filo del muro, al pavimento del piano, fuori è +x; largo 1,4, alto 2,1. chiuso: da lontano
    id: 'portellone-carico',
    name: 'Portellone di carico, con la sbarra',
    cat: 'palazzo',
    variants: ['aperto', 'chiuso'],
    build: (k) => k.model('portellone-carico'),
  },
  {
    // testa all'ultimo piano, fune a quelli in mezzo, gancio al primo
    id: 'paranco',
    name: 'Paranco dei portuali: trave, carrucola e corda',
    cat: 'palazzo',
    variants: ['testa', 'fune', 'gancio'],
    build: (k) => k.model('paranco'),
  },
  {
    id: 'portale-portuali',
    name: 'Portale di pietra dei portuali, con le ancore e la lampada da barca',
    cat: 'palazzo',
    build: (k) => k.model('portale-portuali'),
  },
]);
