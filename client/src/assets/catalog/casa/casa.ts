import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// Mobili e oggetti di casa: soggiorno, cucina, camera, bagno, ingresso e scale.
// Davanti = +x, schiena (quella contro il muro) verso -x, larghezza lungo z.

const FABRIC: RGB = [0.45, 0.2, 0.18];

export const CASA = defineAssets([
  {
    id: 'attacchi-termosifone',
    name: 'Attacchi del termosifone: i due tubi che escono dal muro, con le valvole (restano quando lo rubano)',
    cat: 'soggiorno',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('attacchi-termosifone');
    },
  },
  // ---------------- soggiorno ----------------
  {
    id: 'parete-attrezzata',
    name: 'Parete attrezzata',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('parete-attrezzata');
      k.collider(-0.025, 1.45, -1.15, 0.45, 1.3, 0.9);
      k.collider(-0.025, 1.45, 1.15, 0.45, 1.3, 0.9);
      k.collider(0, 0.4, 0, 0.5, 0.8, 3.2);
      k.anchor('ripiano', 0, 0.86, 0);
      k.anchor('vetrina', 0, 1.51, -0.3);
    },
  },
  {
    id: 'divano',
    name: 'Divano',
    cat: 'soggiorno',
    slots: { stoffa: FABRIC, copri: C.linen },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('divano');
      k.collider(0, 0.225, 0, 0.8, 0.45, 2.4);
      k.anchor('seduta', 0.1, 0.47, 0.5);
    },
  },
  {
    id: 'poltrona',
    name: 'Poltrona',
    cat: 'soggiorno',
    slots: { stoffa: FABRIC },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('poltrona');
      k.collider(0, 0.21, 0, 0.8, 0.42, 0.8);
    },
  },
  {
    id: 'tavolino',
    name: 'Tavolino col centrino',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('tavolino');
      k.collider(0, 0.44, 0, 0.7, 0.04, 1.3);
      k.anchor('piano', 0, 0.47, 0);
    },
  },
  {
    id: 'mobile-tv',
    name: 'Mobiletto della TV',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // in Blender (blender/mobile-tv/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('mobile-tv'),
  },
  {
    id: 'tappeto',
    name: 'Tappeto',
    cat: 'soggiorno',
    slots: { a: [0.55, 0.12, 0.1], b: [0.12, 0.1, 0.25], c: [0.8, 0.65, 0.3] },
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('tappeto');
    },
  },
  {
    id: 'tappeto-parete',
    name: 'Tappeto da parete',
    cat: 'soggiorno',
    slots: { a: [0.55, 0.12, 0.1], b: [0.12, 0.1, 0.25], c: [0.8, 0.65, 0.3] },
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('tappeto-parete');
    },
  },
  {
    id: 'lampadario',
    name: 'Lampadario di finto ottone, senza un paralume',
    cat: 'soggiorno',
    variants: ['spento', 'acceso'],
    // fatto in Blender (blender/casa/ingresso.py); origine al soffitto: pende verso il basso
    build(k) {
      k.model('lampadario');
      if (k.variant === 'acceso') k.light(0, -0.7, 0, C.bulb, 1.0, 5);
    },
  },
  {
    id: 'lampada-stelo',
    name: 'Lampada a stelo',
    cat: 'soggiorno',
    slots: { paralume: [0.85, 0.75, 0.5] },
    variants: ['spenta', 'accesa'],
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('lampada-stelo');
      if (k.variant === 'accesa') k.light(0, 1.4, 0, C.bulb, 0.8, 4);
    },
  },
  {
    id: 'tavolo-pranzo',
    name: 'Tavolo da pranzo',
    cat: 'soggiorno',
    slots: { legno: C.wood, tovaglia: [0.9, 0.88, 0.8] },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('tavolo-pranzo');
      k.collider(0, 0.74, 0, 1, 0.04, 1.6);
      k.anchor('piano', 0, 0.77, 0);
    },
  },
  {
    id: 'sedia',
    name: 'Sedia',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('sedia');
    },
  },
  {
    id: 'pianoforte',
    name: 'Pianoforte verticale',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('pianoforte');
      k.collider(-0.125, 0.625, 0, 0.35, 1.25, 1.5);
      k.anchor('sopra', -0.12, 1.25, -0.2);
    },
  },
  {
    id: 'orologio-pendolo',
    name: 'Orologio a pendolo',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('orologio-pendolo');
      k.collider(0, 0.95, 0, 0.3, 1.9, 0.5);
    },
  },
  {
    id: 'pianta',
    name: 'Pianta in vaso',
    cat: 'soggiorno',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      // quattordici numeri a caso, come quando le foglie si facevano qui: la casa intorno non cambia
      const r = Array.from({ length: 14 }, () => k.rnd());
      k.model('pianta', r[0]! < 0.6 ? 'a' : 'b');
    },
  },
  {
    id: 'libreria',
    name: 'Libreria',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/salotto.py): quattro modi di riempirla, a caso
    build(k) {
      // tira a caso quante volte serviva ai libri di una volta: così il resto della casa resta dov'era
      let how = 0;
      for (let s = 0; s < 4; s++)
        for (let z = -0.4; z < 0.36;) {
          z += 0.04 + k.rnd() * 0.04;
          k.rnd();
          how = k.rnd();
        }
      k.model('libreria', 'abcd'[Math.floor(how * 4)]!);
      k.collider(0, 0.95, 0, 0.3, 1.9, 0.9);
    },
  },

  // ---------------- cucina ----------------
  {
    id: 'frigo',
    name: 'Frigo bombato',
    cat: 'cucina',
    // fatto in Blender (blender/frigo/)
    build: (k) => k.model('frigo'),
  },
  {
    id: 'fornello',
    name: 'Fornello a gas',
    cat: 'cucina',
    // fatto in Blender (blender/fornello/)
    build: (k) => k.model('fornello'),
  },
  {
    id: 'bombola',
    name: 'Bombola del gas',
    cat: 'cucina',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('bombola');
    },
  },
  {
    id: 'tavolo-cucina',
    name: 'Tavolo di cucina',
    cat: 'cucina',
    slots: { piano: [0.75, 0.72, 0.6] },
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('tavolo-cucina');
      k.collider(0, 0.75, 0, 1, 0.04, 0.9);
      k.anchor('piano', 0, 0.77, 0);
    },
  },
  {
    id: 'sgabello',
    name: 'Sgabello',
    cat: 'cucina',
    slots: { seduta: [0.6, 0.2, 0.15] },
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('sgabello');
    },
  },
  {
    id: 'barattolo',
    name: 'Barattolo di conserva',
    cat: 'cucina',
    slots: { dentro: [0.75, 0.25, 0.15] },
    build(k) {
      k.post(0, 0, 0, 0.06, 0.15, k.c.dentro!);
      k.post(0, 0.15, 0, 0.062, 0.03, [0.7, 0.62, 0.3]);
      k.box(0.06, 0.08, 0, 0.005, 0.05, 0.05, C.linen, { layer: 'decal' });
    },
  },
  {
    id: 'lavello',
    name: 'Lavello',
    cat: 'cucina',
    // fatto in Blender (blender/lavello/)
    build: (k) => k.model('lavello'),
  },
  {
    id: 'pensile',
    name: 'Pensile',
    cat: 'cucina',
    // in Blender (blender/casa/mobili.py); origine a terra sotto il centro, appeso a 1.5 m. Si fruga: "aperto"
    // è com'è dopo, con le ante spalancate (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('pensile'),
  },
  {
    id: 'lampada-soffitto',
    name: 'Lampadina che pende dal soffitto',
    cat: 'cucina',
    variants: ['accesa', 'spenta'],
    // fatto in Blender (blender/casa/ingresso.py); origine al soffitto
    build(k) {
      k.model('lampada-soffitto');
      if (k.variant === 'accesa') k.light(0, -0.3, 0, C.bulb, 1.0, 5);
    },
  },
  {
    id: 'bollitore',
    name: 'Bollitore',
    cat: 'cucina',
    build(k) {
      k.blob(0, 0.1, 0, 0.1, 0.1, 0.1, [0.25, 0.4, 0.6]);
      k.post(0, 0.18, 0, 0.04, 0.04, [0.25, 0.4, 0.6]);
      k.cyl(0.11, 0.12, 0, 0.015, 0.12, [0.25, 0.4, 0.6], { rot: [0, 0, -0.9] });
      k.torus(-0.02, 0.22, 0, 0.06, C.black);
    },
  },

  // ---------------- camera ----------------
  {
    id: 'letto',
    name: 'Letto matrimoniale',
    cat: 'camera',
    // chi ci dorme è una persona vera sotto la sua coperta (npc/residents.ts, asset `coperta`)
    slots: { legno: C.wood, coperta: FABRIC },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('letto');
      k.collider(0, 0.225, 0, 2, 0.45, 2.2);
    },
  },
  {
    id: 'letto-singolo',
    name: 'Letto singolo',
    cat: 'camera',
    slots: { legno: C.wood, coperta: [0.3, 0.32, 0.5] },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('letto-singolo');
      k.collider(0, 0.21, 0, 2, 0.42, 0.9);
    },
  },
  {
    id: 'comodino',
    name: 'Comodino con abat-jour',
    cat: 'camera',
    slots: { legno: C.wood, paralume: [0.85, 0.75, 0.5] },
    // in Blender (blender/comodino/); si fruga: "-aperto" ha il cassetto fuori e l'anta aperta
    variants: ['spento', 'acceso', 'spento-aperto', 'acceso-aperto'],
    build(k) {
      k.model('comodino');
      if (k.variant.startsWith('acceso')) k.light(-0.13, 0.8, -0.17, C.bulb, 0.6, 3);
    },
  },
  {
    id: 'armadio',
    name: 'Armadio a due ante',
    cat: 'camera',
    slots: { legno: C.wood },
    // fatto in Blender (blender/armadio/)
    build: (k) => k.model('armadio'),
  },
  {
    id: 'cassettiera',
    name: 'Cassettiera con specchio',
    cat: 'camera',
    slots: { legno: C.wood },
    // in Blender (blender/cassettiera/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('cassettiera'),
  },
  {
    id: 'macchina-cucire',
    name: 'Macchina da cucire a pedale',
    cat: 'camera',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('macchina-cucire');
      k.collider(0, 0.725, 0, 0.55, 0.05, 1);
      k.anchor('piano', 0, 0.75, -0.15);
    },
  },
  {
    id: 'scrivania',
    name: 'Scrivania',
    cat: 'camera',
    slots: { legno: C.lightWood },
    // in Blender (blender/scrivania/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('scrivania'),
  },
  {
    id: 'valigia',
    name: 'Valigia',
    cat: 'camera',
    slots: { pelle: [0.4, 0.3, 0.2] },
    // in Blender (blender/valigia/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('valigia'),
  },

  // ---------------- bagno ----------------
  {
    id: 'vasca',
    name: 'Vasca da bagno',
    cat: 'bagno',
    // fatto in Blender (blender/vasca/)
    build: (k) => k.model('vasca'),
  },
  {
    id: 'lavandino',
    name: 'Lavandino',
    cat: 'bagno',
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('lavandino');
    },
  },
  {
    id: 'water',
    name: 'Water con cassetta alta',
    cat: 'bagno',
    // fatto in Blender (blender/water/)
    build: (k) => k.model('water'),
  },
  {
    id: 'lavatrice',
    name: 'Lavatrice a bidone',
    cat: 'bagno',
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('lavatrice');
    },
  },
  {
    id: 'scaldabagno',
    name: 'Scaldabagno',
    cat: 'bagno',
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('scaldabagno');
    },
  },

  // ---------------- ingresso e scale ----------------
  {
    id: 'attaccapanni',
    name: 'Attaccapanni col cappotto',
    cat: 'ingresso',
    slots: { legno: C.wood, cappotto: FABRIC },
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('attaccapanni');
    },
  },
  {
    id: 'scarpiera',
    name: 'Scarpiera con le ciabatte',
    cat: 'ingresso',
    slots: { legno: C.lightWood },
    // in Blender (blender/scarpiera/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('scarpiera'),
  },
  {
    id: 'cassette-posta',
    name: 'Cassette della posta',
    cat: 'ingresso',
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('cassette-posta');
    },
  },
  {
    id: 'contatori',
    name: 'Contatori della luce',
    cat: 'ingresso',
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('contatori');
    },
  },
  {
    id: 'passeggino',
    name: 'Passeggino',
    cat: 'ingresso',
    slots: { stoffa: [0.3, 0.4, 0.6] },
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('passeggino');
    },
  },
  {
    id: 'porta-interna',
    name: 'Porta interna chiusa (il bagno), appoggiata al muro: origine a terra al centro, verso +x',
    cat: 'ingresso',
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('porta-interna');
    },
  },
  {
    id: 'pila-roba',
    name: 'Pila di roba dell’accumulatore: giornali, scatole, valigie (alta copre in piedi, bassa accucciati)',
    cat: 'soggiorno',
    variants: ['alta', 'bassa'],
    // fatto in Blender (blender/casa/casa3.py); due pile per altezza
    build(k) {
      // gli stessi numeri a caso di quando i pezzi si facevano qui: la casa intorno non cambia
      const H = k.variant === 'alta' ? 1.95 : 1.05;
      let v = 0;
      for (let i = 0; i < 2; i++)
        for (let y = 0; y < H;) {
          y += Math.min(H - y, 0.16 + k.rnd() * 0.24);
          v += k.rnd() + k.rnd();
        }
      k.model('pila-roba', `${k.variant}-${Math.floor(v * 100) % 2 ? 'a' : 'b'}`);
      k.collider(0, H / 2, 0, 0.48, H, 1.08);
    },
  },
]);
