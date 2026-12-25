import { BABY_COMMON_LOOKS, BABY_RARE_LOOKS } from '@game/shared';
import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit } from '../../kit';

// I mobili che rendono ogni casa diversa dall'altra: li sparge world/apartments/furnish.ts lungo i muri, dove c'è
// posto. Davanti = +x, schiena al muro verso -x, larghezza lungo z. Le cose appese stanno in appesi.ts.
// Pochi pezzi per modello: sono cotti in decine di appartamenti.

const dim = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];

/** i vestitini (quelli dei tre bambini che c'erano prima nella culla) e i capelli dei bambini della culla */
const BABY_DRESS: RGB[] = [
  [0.75, 0.25, 0.3],
  [0.3, 0.45, 0.7],
  [0.9, 0.85, 0.6],
];
/** castani (come prima), biondi, e quasi pelato (un ciuffo solo) */
const BABY_HAIR: (RGB | null)[] = [[0.35, 0.2, 0.1], [0.85, 0.7, 0.35], null];
/** quanti bambini diversi di solito (vestitino × capelli): items/cribs.ts ne sceglie uno per culla */
export const BABY_COMMON = BABY_DRESS.length * BABY_HAIR.length;
/**
 * dopo quelli di solito, il bambino nero coi capelli neri cortissimi (uno per vestitino): raro, come lo era nella
 * Chișinău del 1996 (richiesta di Davide); quanto raro lo decide items/cribs.ts
 */
export const BABY_RARE = BABY_DRESS.length;
export const BABY_LOOKS = BABY_COMMON + BABY_RARE;
// devono essere quante ne sceglie babyLook in shared (BABY_COMMON_LOOKS e BABY_RARE_LOOKS in trophies.ts)
if (BABY_COMMON !== BABY_COMMON_LOOKS || BABY_RARE !== BABY_RARE_LOOKS)
  console.warn(
    'bambini delle culle: arredi.ts e shared/src/trophies.ts non contano gli stessi aspetti',
  );
const DARK_SKIN: RGB = [0.32, 0.19, 0.12];
/** perni del bambino della culla a terra (characters/ragdoll.ts), dai piedi: corpo e testa */
export const BABY_PIVOTS: Record<string, [number, number, number]> = {
  busto: [0, 0.1, 0],
  testa: [0, 0.25, 0],
};
/**
 * Un bambino della culla, coi piedi a y0 (davanti = +x): lo stesso nella culla e fuori (asset `neonato`).
 * look: quale dei BABY_LOOKS (vestitino e capelli); limp: corpo e testa con le etichette del ragdoll
 */
const babyDoll = (k: Kit, look: number, y0: number, z: number, limp = false) => {
  const b = limp ? { tag: 'busto' } : undefined;
  const t = limp ? { tag: 'testa' } : undefined;
  const n = ((look % BABY_LOOKS) + BABY_LOOKS) % BABY_LOOKS;
  const dark = n >= BABY_COMMON;
  k.blob(0, y0 + 0.1, z, 0.07, 0.1, 0.07, BABY_DRESS[n % BABY_DRESS.length]!, b);
  k.blob(0, y0 + 0.25, z, 0.065, 0.065, 0.065, dark ? DARK_SKIN : C.skin, t);
  if (dark) {
    // capelli neri cortissimi: una calotta appena sopra la testa
    k.blob(-0.008, y0 + 0.282, z, 0.064, 0.042, 0.066, [0.05, 0.04, 0.04], t);
    // il bianco degli occhi, se no i puntini neri sulla pelle scura non si vedono
    for (const s of [-1, 1])
      k.blob(0.055, y0 + 0.255, z + s * 0.025, 0.01, 0.016, 0.013, C.white, t);
  } else {
    const hair = BABY_HAIR[Math.floor(n / BABY_DRESS.length)]!;
    if (hair) k.blob(-0.01, y0 + 0.28, z, 0.07, 0.05, 0.07, hair, t);
    else k.blob(0.01, y0 + 0.32, z, 0.02, 0.025, 0.02, [0.55, 0.4, 0.25], t);
  }
  for (const s of [-1, 1]) k.blob(0.06, y0 + 0.255, z + s * 0.025, 0.01, 0.014, 0.01, C.black, t);
};

export const ARREDI = defineAssets([
  // ---------------- soggiorno ----------------
  {
    id: 'credenza',
    name: 'Credenza intagliata coi piatti in mostra',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    // in Blender (blender/credenza/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('credenza'),
  },
  {
    id: 'stufa-ceramica',
    name: 'Stufa di maiolica fino al soffitto',
    cat: 'soggiorno',
    slots: { a: [0.86, 0.83, 0.74], b: [0.22, 0.4, 0.55] },
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('stufa-ceramica');
      k.collider(0, 1.105, 0, 0.54, 1.89, 0.76);
    },
  },
  {
    id: 'radiogrammofono',
    name: 'Radiogrammofono a gambe alte, col disco su',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/salotto.py)
    build(k) {
      k.model('radiogrammofono');
      k.collider(0, 0.57, 0, 0.4, 0.46, 1);
      k.anchor('piano', 0, 0.81, 0.28);
    },
  },
  {
    id: 'secretaire',
    name: 'Secrétaire con la ribalta aperta e le bollette',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // in Blender (blender/secretaire/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('secretaire'),
  },
  {
    id: 'dondolo',
    name: 'Sedia a dondolo con la coperta',
    cat: 'soggiorno',
    slots: { legno: C.darkWood, coperta: [0.55, 0.22, 0.2] },
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('dondolo');
      k.collider(0, 0.385, 0, 0.48, 0.05, 0.52);
    },
  },
  {
    id: 'acquario',
    name: 'Acquario sul mobiletto, acceso (variante: spaccato)',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // si spacca con una botta o uno sparo (items/aquariums.ts)
    variants: ['intero', 'rotto'],
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('acquario');
      k.collider(0, 0.325, 0, 0.36, 0.65, 0.84);
      if (k.variant === 'intero') k.light(0.3, 0.9, 0, [0.3, 0.75, 0.85], 0.45, 2.6);
    },
  },
  {
    id: 'tavolo-tondo',
    name: 'Tavolo tondo con la tovaglia lunga e i fiori di plastica',
    cat: 'soggiorno',
    slots: { tovaglia: [0.62, 0.16, 0.16] },
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('tavolo-tondo');
      k.collider(0, 0.35, 0, 0.62, 0.7, 0.62);
      k.anchor('piano', 0.1, 0.71, -0.1);
    },
  },
  {
    id: 'ventilatore',
    name: 'Ventilatore a piantana',
    cat: 'soggiorno',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('ventilatore');
    },
  },
  {
    id: 'vaso-grande',
    name: 'Vaso di terracotta con le canne secche',
    cat: 'soggiorno',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('vaso-grande');
    },
  },

  // ---------------- cucina ----------------
  {
    id: 'damigiane',
    name: 'Damigiane di vino di casa nella paglia',
    cat: 'cucina',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('damigiane');
      k.collider(0, 0.28, 0, 0.36, 0.56, 0.74);
    },
  },
  {
    id: 'dispensa',
    name: 'Scaffale delle conserve per l’inverno',
    cat: 'cucina',
    slots: { legno: C.lightWood },
    // fatto in Blender (blender/casa/casa3.py); tre modi di riempirla
    build(k) {
      // gli stessi numeri a caso di quando i pezzi si facevano qui: la casa intorno non cambia
      let v = 0;
      for (let i = 0; i < 20; i++) if (k.rnd() >= 0.18) v += k.rnd();
      k.model('dispensa', 'abc'[Math.floor(v * 100) % 3]);
      k.collider(0, 0.88, 0, 0.32, 1.75, 1);
    },
  },
  {
    id: 'cassetta-patate',
    name: 'Cassette di patate e cipolle',
    cat: 'cucina',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('cassetta-patate');
      k.collider(0, 0.26, 0, 0.36, 0.52, 0.54);
    },
  },
  {
    id: 'cucina-economica',
    name: 'Cucina economica a legna col bricco',
    cat: 'cucina',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('cucina-economica');
      k.collider(0, 0.45, 0, 0.56, 0.7, 0.84);
    },
  },

  // ---------------- camera ----------------
  {
    id: 'toeletta',
    name: 'Toeletta con lo specchio a tre ante',
    cat: 'camera',
    slots: { legno: C.wood },
    // in Blender (blender/toeletta/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('toeletta'),
  },
  {
    id: 'cassapanca',
    name: 'Cassapanca dipinta coi tulipani e i cuscini',
    cat: 'camera',
    slots: { legno: [0.3, 0.42, 0.36], cuscino: [0.6, 0.25, 0.2] },
    // in Blender (blender/cassapanca/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('cassapanca'),
  },
  {
    id: 'paravento',
    name: 'Paravento dipinto',
    cat: 'camera',
    slots: { tela: [0.72, 0.62, 0.42] },
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('paravento');
      k.collider(0, 0.85, 0, 0.18, 1.7, 1.26);
    },
  },
  {
    id: 'stendino',
    name: 'Stendino coi panni',
    cat: 'camera',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('stendino');
      k.collider(0, 0.45, 0, 0.4, 0.9, 1);
    },
  },
  {
    id: 'asse-stiro',
    name: 'Asse da stiro col ferro',
    cat: 'camera',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('asse-stiro');
      k.collider(0, 0.43, 0, 0.3, 0.86, 1);
    },
  },
  {
    id: 'culla',
    name: "Culla col bambino che ti fissa (n: com'è il bambino, -1 vuota)",
    cat: 'camera',
    slots: { legno: C.lightWood },
    build(k) {
      const w = k.c.legno!;
      for (const z of [-0.45, 0.45]) {
        k.block(-0.26, 0.26, 0.3, 0.9, z - 0.02, z + 0.02, w);
        k.box(0, 0.05, z, 0.6, 0.05, 0.05, dim(w, 0.8));
        for (const x of [-0.22, 0.22])
          k.block(x - 0.02, x + 0.02, 0.05, 0.3, z - 0.02, z + 0.02, w);
      }
      for (const x of [-0.25, 0.25]) {
        for (const y of [0.36, 0.78]) k.block(x - 0.015, x + 0.015, y, y + 0.04, -0.45, 0.45, w);
        for (let i = 0; i < 6; i++)
          k.block(x - 0.01, x + 0.01, 0.4, 0.78, -0.36 + i * 0.145, -0.34 + i * 0.145, w);
      }
      k.block(-0.23, 0.23, 0.36, 0.48, -0.43, 0.43, [0.85, 0.75, 0.8]);
      // k.n: com'è il bambino (BABY_LOOKS, lo sceglie items/cribs.ts per ogni culla); -1: preso, la culla è vuota
      if (k.n >= 0) babyDoll(k, k.n, 0.46, 0);
      k.collider(0, 0.45, 0, 0.5, 0.9, 0.9);
    },
  },
  {
    id: 'neonato',
    name: 'Bambino della culla, fuori dalla culla',
    cat: 'camera',
    build(k) {
      // k.n: com'è (BABY_LOOKS, come nella sua culla); a pezzi per il ragdoll
      babyDoll(k, k.n, 0, 0, true);
      for (const [name, at] of Object.entries(BABY_PIVOTS)) k.anchor(name, ...at);
    },
  },
  {
    id: 'sedia-vestiti',
    name: 'La sedia dove finiscono i vestiti',
    cat: 'camera',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('sedia-vestiti');
      k.collider(0, 0.35, 0, 0.4, 0.7, 0.4);
    },
  },
  {
    id: 'mappamondo',
    name: 'Mappamondo vecchio, coi confini sbagliati',
    cat: 'camera',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('mappamondo');
      k.collider(0, 0.5, 0, 0.36, 1, 0.36);
    },
  },

  // ---------------- ingresso ----------------
  {
    id: 'scatoloni',
    name: 'Scatoloni del trasloco mai aperti',
    cat: 'ingresso',
    // fatto in Blender (blender/casa/casa3.py)
    build(k) {
      k.model('scatoloni', k.rnd() < 0.5 ? 'a' : 'b');
      k.collider(0, 0.35, 0.05, 0.42, 0.7, 0.5);
    },
  },
  {
    id: 'portaombrelli',
    name: 'Portaombrelli di latta',
    cat: 'ingresso',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('portaombrelli');
    },
  },

  // ---------------- nuovi, in Blender (blender/casa/mobili.py) ----------------
  {
    id: 'panca-cucina',
    name: 'Panca della cucina col cassone e i cuscini cuciti a mano',
    cat: 'cucina',
    slots: { legno: C.lightWood, stoffa: [0.6, 0.3, 0.25] },
    build: (k) => k.model('panca-cucina'),
  },
  {
    id: 'scaffale-conserve',
    name: 'Scaffale delle conserve per l’inverno',
    cat: 'cucina',
    build: (k) => k.model('scaffale-conserve'),
  },
  {
    id: 'tavolino-telefono',
    name: 'Tavolino del telefono col sedile imbottito',
    cat: 'ingresso',
    slots: { legno: C.lightWood, stoffa: [0.55, 0.15, 0.12] },
    build: (k) => k.model('tavolino-telefono'),
  },
  {
    id: 'cesto-panni',
    name: 'Cesto di vimini coi panni da lavare',
    cat: 'bagno',
    slots: { coperta: [0.75, 0.75, 0.72] },
    build: (k) => k.model('cesto-panni'),
  },
  {
    id: 'etajere',
    name: 'Etagère coi libri, la matrioska e il cavallino di porcellana',
    cat: 'soggiorno',
    slots: { legno: C.lightWood },
    build: (k) => k.model('etajere'),
  },
  // i dieci mobili nuovi della lista di fred, in Blender (blender/casa/mobili2.py). Quelli con «chiuso» e
  // «aperto» si frugano (items/drawers.ts)
  {
    id: 'divano-letto',
    name: 'Divano letto con i braccioli di legno',
    cat: 'soggiorno',
    slots: { legno: C.lightWood, stoffa: [0.62, 0.14, 0.12] },
    build: (k) => k.model('divano-letto'),
  },
  {
    id: 'letto-castello',
    name: 'Letto a castello dei bambini',
    cat: 'camera',
    slots: { legno: C.lightWood, coperta: [0.2, 0.32, 0.55] },
    build: (k) => k.model('letto-castello'),
  },
  {
    id: 'scrivania-bambino',
    name: 'Scrivania del bambino coi libri di scuola',
    cat: 'camera',
    variants: ['chiuso', 'aperto'],
    slots: { legno: C.lightWood },
    build: (k) => k.model('scrivania-bambino'),
  },
  {
    id: 'specchiera-ingresso',
    name: 'Specchiera dell’ingresso coi cassetti',
    cat: 'ingresso',
    variants: ['chiuso', 'aperto'],
    slots: { legno: C.lightWood },
    build: (k) => k.model('specchiera-ingresso'),
  },
  {
    id: 'mobile-bar',
    name: 'Mobile bar con lo sportello a ribalta',
    cat: 'soggiorno',
    variants: ['chiuso', 'aperto'],
    slots: { legno: C.darkWood },
    build: (k) => k.model('mobile-bar'),
  },
  {
    id: 'congelatore',
    name: 'Congelatore a pozzo',
    cat: 'cucina',
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('congelatore'),
  },
  {
    id: 'box-bambino',
    name: 'Box di legno del bambino coi giocattoli',
    cat: 'camera',
    slots: { legno: C.lightWood, coperta: [0.5, 0.65, 0.75] },
    build: (k) => k.model('box-bambino'),
  },
  {
    id: 'banco-sgabuzzino',
    name: 'Banco dello sgabuzzino col pannello degli attrezzi',
    cat: 'ingresso',
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('banco-sgabuzzino'),
  },
  {
    id: 'scaffale-attrezzi',
    name: 'Scaffale di ferro dello sgabuzzino',
    cat: 'ingresso',
    build: (k) => k.model('scaffale-attrezzi'),
  },
  {
    id: 'base-cucina',
    name: 'Mobile basso della cucina con la tela cerata',
    cat: 'cucina',
    variants: ['chiuso', 'aperto'],
    slots: { tovaglia: [0.8, 0.2, 0.18] },
    build: (k) => k.model('base-cucina'),
  },
]);
