import { defineAssets } from '../../kit';

// Navi, i confini della città (Davide, 18 dicembre): quello che chiude i bordi dove finiscono le strade, così chi
// gioca non sale sulle colline intorno. Posti di blocco della milizia, barriere, recinzioni, container e macerie.
// Davanti +x, origine a terra al centro del pezzo (dove no, lo dice il pezzo).
// Rifatti in Blender il 26 dicembre (blender/navi/bordi.py): qui restano i nomi e le scatole d'urto.

export const CONFINI = defineAssets([
  {
    // il cavalletto della milizia: due assi lunghe 2.4 lungo z, quella di sopra a strisce bianche e rosse, su due
    // gambe a cavalletto per lato
    id: 'transenna-milizia',
    name: 'Transenna della milizia a strisce bianche e rosse',
    cat: 'strada',
    build(k) {
      k.model('transenna-milizia');
      k.collider(0, 0.55, 0, 0.5, 1.1, 2.4);
    },
  },
  {
    // la barriera di cemento tipo jersey, lunga 3 lungo z: piede largo 0.6, fianchi che salgono stretti fino a 0.25
    // in cima. Spigoli sbeccati e una striscia bianca e rossa quasi andata via
    id: 'new-jersey',
    name: 'Barriera di cemento tipo jersey, 3 m',
    cat: 'strada',
    build(k) {
      k.model('new-jersey');
      k.collider(0, 0.425, 0, 0.6, 0.85, 3);
    },
  },
  {
    // la sbarra del posto di blocco, abbassata: il palo col contrappeso a z=0, la sbarra a strisce lunga 6.5 verso
    // +z a un metro da terra, il cavalletto d'appoggio in fondo
    id: 'sbarra-blocco',
    name: 'Sbarra del posto di blocco, abbassata',
    cat: 'strada',
    build(k) {
      k.model('sbarra-blocco');
      k.collider(0, 0.6, -0.2, 0.6, 1.2, 1.1);
      k.collider(0, 0.55, 3.25, 0.3, 1.1, 6.5);
    },
  },
  {
    // il casotto del posto di blocco, 2.4 × 2.4, grigio-azzurro: finestre su tre lati, la porta su -x, il tetto
    // piatto che sporge e il lampeggiante blu (spento) sopra
    id: 'garitta-milizia',
    name: 'Garitta della milizia al posto di blocco',
    cat: 'strada',
    build(k) {
      k.model('garitta-milizia');
      k.collider(0, 1.3, 0, 2.4, 2.6, 2.4);
    },
  },
  {
    // un pezzo di recinzione di rete lungo 4 (da z=-2 a z=+2), alta 2.4: un palo di cemento a z=-2 (quello dopo
    // lo mette il pezzo dopo), la rete a fili e tre fili spinati in cima sul braccio piegato verso +x
    id: 'recinzione-rete',
    name: 'Recinzione di rete col filo spinato, 4 m',
    cat: 'strada',
    variants: ['intera', 'bucata'],
    build(k) {
      k.model('recinzione-rete');
      k.collider(0, 1.3, 0, 0.2, 2.6, 4);
    },
  },
  {
    // il container da nave, 6.1 × 2.44 × 2.6: lamiera ondulata a costole sui fianchi, le porte su +x con le
    // sbarre di chiusura e le maniglie
    id: 'container',
    name: 'Container da nave',
    cat: 'strada',
    variants: ['rosso', 'blu', 'verde', 'ruggine'],
    build(k) {
      k.model('container');
      k.collider(0, 1.3, 0, 6.1, 2.6, 2.44);
    },
  },
  {
    // il cartello rotondo dell'alt, rosso col bordo bianco e STOP a lettere bianche, su un palo alto 2.2. Guarda +x
    id: 'cartello-alt',
    name: 'Cartello dell\u2019alt, STOP',
    cat: 'strada',
    build(k) {
      k.model('cartello-alt');
      k.collider(-0.06, 1.1, 0, 0.15, 2.2, 0.15);
    },
  },
  {
    // il mucchio di terra e macerie del cantiere, ~5 × 4, alto 1.6: terra a blob, pezzi di cemento rotto e il
    // tondino che spunta
    id: 'cumulo-macerie',
    name: 'Cumulo di terra e macerie di cantiere',
    cat: 'strada',
    build(k) {
      k.model('cumulo-macerie');
      // in mezzo alto 1.6, ai lati più basso
      k.collider(0, 0.8, 0, 2.8, 1.6, 2.6);
      k.collider(0, 0.4, 0, 4.6, 0.8, 3.6);
      k.collider(0, 0.2, 0, 5, 0.4, 4);
    },
  },
]);
