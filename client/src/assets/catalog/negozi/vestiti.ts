import { defineAssets, type Kit } from '../../kit';
import type { RGB } from '../../../render/clay';

// Il negozio di vestiti sul viale, «Видишь туфли — видишь деньги» («vedi le scarpe, vedi i soldi»): un ex alimentari
// sovietico riconvertito nel 1996 con quattro soldi (Phil, 24 dicembre: «troppo fancy, la Moldavia non è ricca»).
// Intonaco che si scrosta, insegna di lamiera dipinta a mano, una vetrina crepata col nastro; dentro tubi dell'acqua
// al posto degli stender, assi e mattoni, borsoni della merce turca e Franciscu dietro due banchi di scuola.
// Tutto in Blender, script in blender/negozio-vestiti/ (negozio_vestiti.py il guscio, moda.py i mobili e la roba,
// insegna.py insegna e logo). Il codice sceglie solo i colori delle stoffe.

/** i colori dei vestiti appesi e piegati */
const CLOTH: RGB[] = [
  [0.1, 0.09, 0.09],
  [0.34, 0.22, 0.14],
  [0.28, 0.31, 0.2],
  [0.17, 0.21, 0.36],
  [0.55, 0.15, 0.13],
  [0.74, 0.72, 0.65],
  [0.55, 0.45, 0.31],
  [0.36, 0.2, 0.36],
  [0.34, 0.47, 0.55],
  [0.36, 0.36, 0.36],
];
const pickCloth = (k: Kit) => CLOTH[Math.floor(k.rnd() * CLOTH.length)]!;
/** stoffe a caso: colore_<slot>0, 1, 2… */
const dye = (k: Kit, slot: string, n: number) => {
  for (let i = 0; i < n; i++) k.c[slot + i] = pickCloth(k);
};

export const VESTITI = defineAssets([
  {
    id: 'negozio-vestiti',
    name: 'Il negozio di vestiti, ex alimentari: guscio (fuori), dentro, porta e neon di giorno (aperto) e di notte (chiuso), il tubo che sfarfalla (guasto)',
    cat: 'mercato',
    variants: ['fuori', 'dentro', 'aperto', 'chiuso', 'guasto'],
    // origine al centro della pianta (CLOTHES_SHOP in shared), facciata verso −z; lo monta world/city/clothesShop.ts
    build: (k) => k.model('negozio-vestiti'),
  },
  {
    id: 'insegna-vestiti',
    name: 'Insegna del negozio di vestiti: tre lamiere dipinte a mano, «ВИДИШЬ ТУФЛИ / ВИДИШЬ ДЕНЬГИ» e il logo',
    cat: 'mercato',
    // in Blender (script insegna.py): origine al centro del bordo basso, legata al telaio di ferro del guscio; davanti
    // (+x) la strada. Larga 8,4, alta 1,25. Le due righe sono CLOTHES_SIGN (shared)
    build: (k) => k.model('insegna-vestiti'),
  },
  {
    id: 'logo-vestiti',
    name: 'Logo del negozio di vestiti dipinto sul fondo di una botte, sopra il banco',
    cat: 'mercato',
    // in Blender (script insegna.py): origine al centro, sul muro; davanti +x
    build: (k) => k.model('logo-vestiti'),
  },
  {
    id: 'vetrata-vestiti',
    name: 'Vetrata del negozio di vestiti: ferro arrugginito e grata, un vetro crepato col nastro o uno sostituito col compensato (4,4 × 2,2 m)',
    cat: 'mercato',
    variants: ['crepa', 'toppa'],
    // origine al centro del davanzale, nel muro; davanti (+x) la strada. Il vetro non si disegna: cotto nella città è
    // nero e nasconderebbe i manichini. La chiude il collisore
    build: (k) => k.model('vetrata-vestiti'),
  },
  {
    id: 'stender-vestiti',
    name: 'Stender di tubi dell’acqua coi capi appesi al fil di ferro: cappotti, giacche, vestiti (lunghe), camicie, magliette, tute (corte)',
    cat: 'mercato',
    variants: ['lunghe', 'corte'],
    // lungo z, 1,6 m; sei stoffe a caso
    build(k) {
      dye(k, 'v', 6);
      k.model('stender-vestiti');
    },
  },
  {
    id: 'manichino',
    name: 'Manichini spaiati: senza testa e senza un braccio, busto da sarta, faccia a pennarello, testa di un altro (colori con rnd)',
    cat: 'mercato',
    variants: ['completo', 'vestito', 'tuta', 'pelle'],
    // davanti +x, su un pezzo di tavola
    build(k) {
      k.c.giacca = pickCloth(k);
      k.c.pantaloni = pickCloth(k);
      k.model('manichino');
    },
  },
  {
    id: 'scaffale-scarpe',
    name: 'Scaffale di assi e mattoni con le scarpe, qualcuna spaiata (uomo, donna)',
    cat: 'mercato',
    variants: ['uomo', 'donna'],
    // origine al centro del fondo, contro il muro; davanti +x. Largo 1,8, alto 1,95; cinque pelli a caso
    build(k) {
      dye(k, 's', 5);
      if (k.rnd() < 0.8) k.c.s0 = CLOTH[0]!;
      k.model('scaffale-scarpe');
    },
  },
  {
    id: 'specchio-negozio',
    name: 'Specchio di un armadio sfasciato, macchiato e crepato, su due mattoni',
    cat: 'mercato',
    // davanti +x, appoggiato al muro
    build: (k) => k.model('specchio-negozio'),
  },
  {
    id: 'banco-vestiti',
    name: 'Banco del negozio di vestiti: due banchi di scuola sui mattoni, tela cerata, pallottoliere e maglie piegate',
    cat: 'mercato',
    // davanti (+x) i clienti, dietro (−x) il commesso; lungo z, 2,4 m
    build(k) {
      dye(k, 'm', 4);
      k.model('banco-vestiti');
    },
  },
  {
    id: 'franciscu-conturv',
    name: 'Franciscu Conturv, il commesso del negozio di vestiti',
    cat: 'persone',
    front: '-z',
    // in Blender (blender/franciscu-conturv/, script blender/persona/persone.py): in piedi, davanti −z, origine
    // ai piedi, misure delle persone del quartiere. Giovane e magro, capelli castani lisci fino alle spalle con la
    // riga in mezzo, occhiali tondi scuri, felpa blu col cappuccio e la tasca davanti, jeans
    build(k) {
      Object.assign(k.c, {
        pelle: [0.92, 0.76, 0.66],
        maglia: [0.2, 0.3, 0.55],
        sotto: [0.18, 0.2, 0.28],
        capelli: [0.36, 0.23, 0.13],
      });
      k.model('franciscu-conturv');
    },
  },
]);
