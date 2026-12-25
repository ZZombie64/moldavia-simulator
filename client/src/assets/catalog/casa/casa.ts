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
    build(k) {
      // origine a terra sul muro, davanti (+x) la stanza; i tubi ai due capi del termosifone (lungo 0,85)
      const PIPE: [number, number, number] = [0.85, 0.82, 0.74];
      for (const [z, y] of [
        [-0.47, 0.62],
        [0.47, 0.14],
      ] as const) {
        k.cyl(0.05, y, z, 0.016, 0.1, PIPE, { rot: [0, 0, Math.PI / 2] });
        k.cyl(0.1, y, z, 0.024, 0.03, [0.6, 0.55, 0.4], { rot: [0, 0, Math.PI / 2] }); // raccordo
        k.cyl(0.03, y / 2, z, 0.014, y, PIPE); // giù fino al pavimento, lungo il muro
      }
      k.cyl(0.1, 0.62, -0.47, 0.035, 0.012, [0.7, 0.12, 0.1], { rot: [0, 0, 0] }); // il volantino rosso
      for (const z of [-0.3, 0.3]) k.box(0.02, 0.66, z, 0.04, 0.03, 0.04, [0.4, 0.4, 0.42]); // staffe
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
    build(k) {
      const w = k.c.legno!;
      k.block(-0.15, 0.15, 0, 1.9, -0.25, 0.25, w, { solid: true });
      k.blob(0.0, 1.95, 0, 0.15, 0.1, 0.25, w);
      k.post(0.155, 1.55, 0, 0.15, 0.01, C.enamel, { rot: [0, 0, Math.PI / 2] });
      k.block(0.15, 0.16, 0.4, 1.3, -0.15, 0.15, C.glass, { layer: 'glow' });
      k.blob(0.17, 0.65, 0, 0.01, 0.08, 0.08, [0.85, 0.66, 0.2]);
      k.block(0.165, 0.17, 0.7, 1.3, -0.006, 0.006, [0.85, 0.66, 0.2]);
    },
  },
  {
    id: 'pianta',
    name: 'Pianta in vaso',
    cat: 'soggiorno',
    build(k) {
      k.post(0, 0, 0, 0.15, 0.32, [0.6, 0.3, 0.2]);
      k.post(0, 0.28, 0, 0.18, 0.06, [0.6, 0.3, 0.2]);
      k.post(0, 0.3, 0, 0.16, 0.05, [0.3, 0.2, 0.12]);
      k.post(0, 0.3, 0, 0.02, 0.6, [0.35, 0.25, 0.15]);
      for (let i = 0; i < 7; i++) {
        const a = k.rnd() * Math.PI * 2;
        k.blob(
          Math.cos(a) * 0.18,
          0.7 + k.rnd() * 0.45,
          Math.sin(a) * 0.18,
          0.16,
          0.08,
          0.1,
          [0.18, 0.38, 0.18],
          {
            rot: [0, a, 0.4],
          },
        );
      }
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
    build(k) {
      k.post(0, 0, 0, 0.15, 0.55, [0.75, 0.2, 0.15]);
      k.blob(0, 0.55, 0, 0.15, 0.08, 0.15, [0.75, 0.2, 0.15]);
      k.post(0, 0.6, 0, 0.03, 0.08, C.chrome);
    },
  },
  {
    id: 'tavolo-cucina',
    name: 'Tavolo di cucina',
    cat: 'cucina',
    slots: { piano: [0.75, 0.72, 0.6] },
    build(k) {
      k.block(-0.5, 0.5, 0.73, 0.77, -0.45, 0.45, k.c.piano!, { solid: true });
      for (const x of [-0.45, 0.45])
        for (const z of [-0.4, 0.4])
          k.block(x - 0.03, x + 0.03, 0, 0.73, z - 0.03, z + 0.03, C.metal);
      // tovaglia cerata a quadretti
      for (let i = 0; i < 4; i++)
        k.block(-0.4 + i * 0.2, -0.32 + i * 0.2, 0.77, 0.775, -0.4, 0.4, [0.7, 0.25, 0.2], {
          layer: 'decal',
        });
      k.anchor('piano', 0, 0.77, 0);
    },
  },
  {
    id: 'sgabello',
    name: 'Sgabello',
    cat: 'cucina',
    slots: { seduta: [0.6, 0.2, 0.15] },
    build(k) {
      k.post(0, 0.4, 0, 0.17, 0.05, k.c.seduta!);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        k.cyl(Math.cos(a) * 0.1, 0.2, Math.sin(a) * 0.1, 0.015, 0.42, C.metal, {
          rot: [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25],
        });
      }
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
    build(k) {
      k.post(0, 0, 0, 0.03, 1.8, k.c.legno!);
      k.post(0, 0, 0, 0.18, 0.04, k.c.legno!);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        k.cyl(Math.cos(a) * 0.08, 1.7, Math.sin(a) * 0.08, 0.012, 0.18, k.c.legno!, {
          rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9],
        });
      }
      k.blob(0.05, 1.4, 0, 0.15, 0.4, 0.2, k.c.cappotto!);
      k.blob(-0.05, 1.82, 0.05, 0.12, 0.06, 0.12, [0.25, 0.22, 0.2]);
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
    build(k) {
      k.block(-0.4, 0.3, 0.35, 0.65, -0.25, 0.25, k.c.stoffa!);
      k.blob(-0.35, 0.7, 0, 0.18, 0.2, 0.26, k.c.stoffa!);
      for (const x of [-0.3, 0.25])
        for (const z of [-0.25, 0.25])
          k.cyl(x, 0.12, z, 0.12, 0.03, C.black, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.45, 0.8, 0, 0.015, 0.5, C.chrome, { rot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.24, 0.24])
        k.cyl(0.38, 0.6, z, 0.015, 0.45, C.chrome, { rot: [0, 0, -0.5] });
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
    build(k) {
      const H = k.variant === 'alta' ? 1.95 : 1.05;
      const cols: RGB[] = [
        [0.62, 0.48, 0.3],
        [0.78, 0.74, 0.64],
        [0.42, 0.28, 0.2],
        [0.5, 0.55, 0.5],
        [0.66, 0.3, 0.22],
      ];
      // il collisore è un blocco solo: si vede e si passa come se fosse un muretto
      k.block(-0.24, 0.24, 0, H, -0.54, 0.54, [0.4, 0.32, 0.24], { solid: true });
      for (const z of [-0.27, 0.27]) {
        let y = 0;
        while (y < H) {
          const h = Math.min(H - y, 0.16 + k.rnd() * 0.24);
          const c = cols[Math.floor(k.rnd() * cols.length)]!;
          const j = (k.rnd() - 0.5) * 0.06;
          k.box(j, y + h / 2, z, 0.52, h - 0.02, 0.53, c);
          if (h > 0.25) k.box(j, y + h / 2, z, 0.54, 0.05, 0.1, [0.85, 0.78, 0.6]); // nastro
          y += h;
        }
      }
    },
  },
]);
