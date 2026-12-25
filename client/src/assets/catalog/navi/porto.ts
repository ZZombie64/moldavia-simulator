import { defineAssets } from '../../kit';

// Navi, la città sul lago (docs/design.md, «Navi»): i pezzi fatti in codice che mancavano per montarla nel gioco
// (Davide, 18 dicembre). Le navi, il molo, il ponte levatoio e le barche sono di fred (catalog/citta/navi.ts); qui
// la campata fissa del ponte sul lago, la banchina di pietra del porto, la bitta e il cartello all'ingresso.
// Rifatti in Blender il 26 dicembre (blender/navi/bordi.py): qui restano i nomi e le scatole d'urto.
// Davanti +x, origine a terra (la campata e la banchina: a filo della strada).

/**
 * lunghezza di una campata fissa e mezza larghezza del ponte: largo quanto il viale che ci arriva (17, coi
 * marciapiedi). L'asfalto e il marciapiede stretto come sul levatoio di fred allargato a 17, che sta alle due teste
 */
export const SPAN = 23.5;
export const SPAN_HALF = 8.5;
const LANE_HALF = 7.75;
/** lunghezza di un pezzo di banchina */
export const QUAY_PIECE = 10;

export const PORTO = defineAssets([
  {
    // la campata di cemento lunga SPAN verso +x, larga 17: asfalto, marciapiedi, ringhiera di ferro; in fondo la
    // pila che scende nel lago con la traversa. Origine a filo della strada, all'attacco
    id: 'ponte-campata',
    name: 'Campata di cemento del ponte sul lago, con la pila',
    cat: 'strada',
    build(k) {
      k.model('ponte-campata');
      const L = SPAN,
        W = SPAN_HALF;
      // il muro di ringhiera copre tutto il marciapiede stretto, come sul levatoio: chi striscia il bordo passa
      // dall'uno all'altro senza sbattere
      for (const s of [-1, 1])
        k.collider(L / 2, 0.6, (s * (LANE_HALF + W)) / 2, L, 1.2, W - LANE_HALF);
      k.collider(L / 2, -0.35, 0, L, 0.7, 2 * W);
    },
  },
  {
    // la banchina del porto: il muro di pietra lungo QUAY_PIECE (lungo z), la faccia verso +x che scende per tre
    // metri nell'acqua, il bordo di pietre squadrate in cima. Origine sul bordo, a filo del molo
    id: 'banchina',
    name: 'Banchina di pietra del porto, un pezzo da 10 m',
    cat: 'strada',
    build(k) {
      // uno su tre ha la scaletta di ferro. Il generatore è quello del porto: si pesca otto volte come quando le
      // pietre del bordo si tiravano a sorte qui, se no cambia tutto quello che viene dopo
      const ladder = k.rnd() < 0.3;
      for (let i = 1; i < 8; i++) k.rnd();
      k.model('banchina', ladder ? 'scala' : '');
      k.collider(-0.6, -1.6, 0, 1.2, 3.2, QUAY_PIECE);
    },
  },
  {
    // la bitta di ghisa dove si legano le cime
    id: 'bitta',
    name: 'Bitta di ghisa del molo',
    cat: 'strada',
    build(k) {
      k.model('bitta');
      k.collider(0, 0.25, 0, 0.4, 0.5, 0.4);
    },
  },
  {
    // il cartello all'ingresso della città, blu col bordo bianco e il nome a lettere chiare, su due pali. Il
    // cartello guarda +x, largo lungo z
    id: 'cartello-navi',
    name: 'Cartello col nome della città, NAVI',
    cat: 'strada',
    build(k) {
      k.model('cartello-navi');
      k.collider(0, 1.2, 0, 0.2, 2.4, 2.52);
    },
  },
]);
