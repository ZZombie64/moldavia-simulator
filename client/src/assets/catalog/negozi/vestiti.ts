import { defineAssets, type Kit } from '../../kit';
import type { RGB } from '../../../render/clay';

// Il negozio di vestiti sul viale, «Видишь туфли — видишь деньги» («vedi le scarpe, vedi i soldi»): una botteguccia
// che si dà arie, intonaco color crema con le lesene, tende a righe, l'insegna nera con le lettere d'oro. Dentro noce,
// velluto rosso, stender coi vestiti appesi, scarpe in fila, camerini, la scarpa d'oro e il bancone di Franciscu.
// Tutto fatto in Blender: guscio, mobili, vestiti e scarpe in blender/negozio-vestiti/ (negozio_vestiti.py, moda.py),
// insegna e logo in blender/insegna-vestiti/. Il codice sceglie solo i colori delle stoffe.

/** i colori dei vestiti appesi e piegati */
const CLOTH: RGB[] = [
  [0.09, 0.08, 0.08],
  [0.36, 0.2, 0.11],
  [0.26, 0.31, 0.18],
  [0.15, 0.2, 0.45],
  [0.7, 0.13, 0.12],
  [0.9, 0.9, 0.88],
  [0.62, 0.48, 0.3],
  [0.35, 0.15, 0.45],
  [0.3, 0.55, 0.75],
  [0.36, 0.36, 0.38],
];
const pickCloth = (k: Kit) => CLOTH[Math.floor(k.rnd() * CLOTH.length)]!;
/** stoffe a caso: colore_<slot>0, 1, 2… */
const dye = (k: Kit, slot: string, n: number) => {
  for (let i = 0; i < n; i++) k.c[slot + i] = pickCloth(k);
};

export const VESTITI = defineAssets([
  {
    id: 'negozio-vestiti',
    name: 'Il negozio di vestiti: guscio (fuori), dentro, porta e luci di giorno (aperto) e di notte (chiuso)',
    cat: 'mercato',
    variants: ['fuori', 'dentro', 'aperto', 'chiuso'],
    // origine al centro della pianta (CLOTHES_SHOP in shared), facciata verso −z; lo monta world/city/clothesShop.ts
    build: (k) => k.model('negozio-vestiti'),
  },
  {
    id: 'insegna-vestiti',
    name: 'Insegna del negozio di vestiti: tabella nera, «ВИДИШЬ ТУФЛИ / ВИДИШЬ ДЕНЬГИ» in oro e il logo',
    cat: 'mercato',
    // in Blender (blender/insegna-vestiti/, script negozio_vestiti.py): origine al centro del bordo basso,
    // appoggiata al muro; davanti (+x) la strada. Larga 8,4, alta 1,25. Le righe d'oro sono CLOTHES_SIGN (shared)
    build: (k) => k.model('insegna-vestiti'),
  },
  {
    id: 'logo-vestiti',
    name: 'Logo del negozio di vestiti, da appendere in vetrina o sopra il bancone',
    cat: 'mercato',
    // in Blender (blender/logo-vestiti/): origine al centro, sul muro; davanti +x
    build: (k) => k.model('logo-vestiti'),
  },
  {
    id: 'vetrata-vestiti',
    name: 'Vetrata larga del negozio di vestiti, col telaio nero e ottone (4,4 × 2,2 m)',
    cat: 'mercato',
    // origine al centro del davanzale, nel muro; davanti (+x) la strada. Al posto del vetro ci sono i riflessi: il
    // vetro cotto nella città è nero e nasconderebbe i manichini. La chiude il collisore
    build: (k) => k.model('vetrata-vestiti'),
  },
  {
    id: 'stender-vestiti',
    name: 'Stender con undici capi appesi: cappotti, giacche, vestiti (lunghe), camicie, magliette, tute (corte)',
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
    name: 'Manichino da vetrina: completo, vestito da donna, tuta, giacca di pelle (colori con rnd)',
    cat: 'mercato',
    variants: ['completo', 'vestito', 'tuta', 'pelle'],
    // davanti +x, sul piedistallo tondo
    build(k) {
      k.c.giacca = pickCloth(k);
      k.c.pantaloni = pickCloth(k);
      k.model('manichino');
    },
  },
  {
    id: 'scaffale-scarpe',
    name: 'Scaffale a muro di noce con venti paia di scarpe (uomo, donna)',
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
    name: 'Specchio alto ad arco, con la cornice dorata',
    cat: 'mercato',
    // davanti +x, appoggiato al muro
    build: (k) => k.model('specchio-negozio'),
  },
  {
    id: 'banco-vestiti',
    name: 'Bancone di noce e marmo con la vetrinetta, il registratore e le maglie piegate',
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
