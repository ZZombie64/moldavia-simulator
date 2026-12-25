import type { RGB } from '../../../render/clay';
import { defineAssets, type Kit } from '../../kit';

// L'ufficio NAVI a Navi (world/navi/ufficio.ts; Davide, 19 dicembre): la sede di una squadra di videogiocatori,
// tre piani di scrivanie coi computer del 1996 (monitor a tubo, torri beige), la sala break, gli uffici. Sporco e in
// disordine. Mobili e computer rifatti in Blender il 26 dicembre (blender/navi/ufficio.py). Il logo e i manifesti sono nostri: niente marchi, colori o caratteri di squadre o giochi veri.

const BEIGE: RGB = [0.7, 0.65, 0.52];
/** la plastica dei computer, più o meno ingiallita */
const OLD_PLASTIC: RGB[] = [BEIGE, [0.66, 0.58, 0.42], [0.72, 0.69, 0.6]];
/** cosa c'è sugli schermi */
const SCREENS = ['desktop', 'prompt', 'programma', 'desktop'] as const;

/** la scatola d'urto dai limiti: i modelli non ce l'hanno, resta quella di quando i pezzi erano in codice */
const solid = (k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  k.collider((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);

/** gli impiegati: pelle olivastra, capelli neri, vestiti da ufficio */
const STAFF_SKIN: RGB[] = [
  [0.55, 0.36, 0.24],
  [0.5, 0.32, 0.21],
  [0.6, 0.41, 0.28],
];
const STAFF_SHIRT: RGB[] = [
  [0.62, 0.75, 0.88],
  [0.88, 0.88, 0.84],
  [0.45, 0.47, 0.5],
  [0.15, 0.2, 0.38],
  [0.25, 0.45, 0.3],
  [0.55, 0.2, 0.25],
  [0.95, 0.9, 0.75],
];
const STAFF_TROUSERS: RGB[] = [
  [0.12, 0.12, 0.14],
  [0.22, 0.28, 0.45],
  [0.35, 0.3, 0.24],
  [0.3, 0.31, 0.33],
];
const HAIR_BLACK: RGB = [0.05, 0.045, 0.045];
/** la divisa delle guardie */
const GUARD_BLUE: RGB = [0.12, 0.15, 0.26];
const GUARD_TROUSERS: RGB = [0.08, 0.08, 0.1];

/** i colori di un impiegato (npc/office.ts li passa uguali seduto, in piedi e a terra) */
export function staffColors(rnd: () => number): Record<string, RGB> {
  const pick = (l: RGB[]) => l[Math.floor(rnd() * l.length)]!;
  return {
    pelle: pick(STAFF_SKIN),
    capelli: HAIR_BLACK,
    maglia: pick(STAFF_SHIRT),
    sotto: pick(STAFF_TROUSERS),
  };
}
/** i colori di una guardia */
export function guardColors(rnd: () => number): Record<string, RGB> {
  return {
    pelle: STAFF_SKIN[Math.floor(rnd() * STAFF_SKIN.length)]!,
    capelli: HAIR_BLACK,
    maglia: GUARD_BLUE,
    sotto: GUARD_TROUSERS,
  };
}

export const UFFICIO = defineAssets([
  {
    // l'impiegato con le cuffie e il microfono: la persona del quartiere (uomo) coi colori suoi, i baffi in tanti, la
    // cuffia sopra la testa. Guarda −z come le persone; n = altezza del sedile, o −1 in piedi (npc/office.ts lo fa
    // alzare, scappare, telefonare). I colori si possono passare (pelle, capelli, maglia, sotto): uguali seduto e in piedi
    id: 'impiegato-navi',
    name: "Impiegato dell'ufficio NAVI con le cuffie (seduto o in piedi)",
    cat: 'persone',
    front: '-z',
    n: 0.5,
    build(k) {
      // prima i baffi, così in ogni posa (stesso generatore) è sempre lui
      const baffi = k.rnd() < 0.75;
      k.c.pelle ??= k.pick(STAFF_SKIN);
      k.c.capelli ??= HAIR_BLACK;
      k.c.maglia ??= k.pick(STAFF_SHIRT);
      k.c.sotto ??= k.pick(STAFF_TROUSERS);
      k.model('impiegato-navi', baffi ? 'baffi' : 'sbarbato');
    },
  },
  {
    // la guardia dell'ufficio: la persona del quartiere (uomo) in divisa blu scuro, il berretto con la visiera, il
    // distintivo, il cinturone con la fondina. In piedi, guarda −z. La pistola in mano la mette npc/office.ts
    id: 'guardia-navi',
    name: "Guardia dell'ufficio NAVI in divisa, col berretto",
    cat: 'persone',
    front: '-z',
    build(k) {
      Object.assign(k.c, { capelli: HAIR_BLACK, maglia: GUARD_BLUE, sotto: GUARD_TROUSERS });
      k.c.pelle ??= k.pick(STAFF_SKIN);
      k.model('guardia-navi');
    },
  },
  {
    // il bancone della reception: il pannello davanti blu scuro con la riga arancio e l'ancora, il ripiano alto per
    // chi arriva, la scrivania bassa dietro col monitor a tubo, il telefono, il campanello, il registro.
    // Davanti (chi arriva) +x, lungo z; origine a terra al centro
    id: 'bancone-reception',
    name: 'Bancone della reception col telefono, il monitor e il campanello',
    cat: 'soggiorno',
    slots: { plastica: BEIGE },
    build(k) {
      const L = 1.9;
      k.model('bancone-reception');
      solid(k, 0.3, 0.4, 0, 1.08, -L, L);
      for (const z of [-L, L]) solid(k, -0.45, 0.4, 0, 1.08, z - 0.05, z + 0.05);
    },
  },
  {
    // il telefono da scrivania del 1996: beige coi tasti, la cornetta sopra, il filo a ricciolo. Davanti +x
    id: 'telefono-scrivania',
    name: 'Telefono da scrivania beige coi tasti',
    cat: 'soggiorno',
    slots: { plastica: BEIGE },
    build(k) {
      k.model('telefono-scrivania');
    },
  },
  {
    // un'anta della porta a vetri dell'ingresso: il telaio di metallo scuro, il vetro, il maniglione, l'adesivo
    // arancio con l'ancora. Larga 0,9 lungo z dal cardine (z 0) in là; npc/office.ts la apre di giorno e la chiude
    // (sbarrata) di notte. Origine a terra sul cardine
    id: 'porta-vetri',
    name: "Anta della porta a vetri dell'ingresso",
    cat: 'ingresso',
    build(k) {
      k.model('porta-vetri');
    },
  },
  {
    // l'insegna sulla facciata: la tabella blu scuro col bordo arancio, a sinistra l'ancora (Navi è la città del
    // porto), a destra NAVI a lettere chiare accese. Guarda +x, larga lungo z; origine al centro del bordo basso,
    // sul muro
    id: 'insegna-ufficio-navi',
    name: "Insegna dell'ufficio NAVI: l'ancora e le lettere accese",
    cat: 'strada',
    build(k) {
      k.model('insegna-ufficio-navi');
      k.light(0.8, 1.2, 0, [0.6, 0.7, 1], 0.8, 6);
    },
  },
  {
    // il computer del 1996: la torre beige ingiallita, il cassetto del dischetto, il lettore di CD, il tasto turbo
    // con la lucina verde. Davanti +x; origine a terra (o sul piano) al centro
    id: 'pc-anni90',
    name: 'Computer degli anni 90: torre beige col dischetto e il CD',
    cat: 'soggiorno',
    slots: { plastica: BEIGE },
    build(k) {
      k.c.plastica = k.pick(OLD_PLASTIC);
      k.model('pc-anni90');
      solid(k, -0.4, 0.02, 0, 0.42, -0.09, 0.09);
    },
  },
  {
    // la postazione del 1996: scrivania di laminato grigio, il monitor a tubo beige col desktop acceso, tastiera
    // beige, il mouse a pallina col filo, la torre accanto, posacenere, tazza, foglietti gialli attaccati al monitor.
    // Chi siede sta a +x e guarda −x; origine a terra al centro del bordo di chi siede
    id: 'postazione-computer',
    name: 'Postazione degli anni 90: monitor a tubo, tastiera beige, la torre accanto',
    cat: 'soggiorno',
    slots: { plastica: BEIGE },
    build(k) {
      k.c.plastica = k.pick(OLD_PLASTIC);
      // la torre sta da una parte o dall'altra del monitor, e con lei la sua scatola d'urto
      const left = k.rnd() < 0.5;
      const z = left ? 0.62 : -0.62;
      k.model('postazione-computer', `${k.pick(SCREENS)}-${left ? 'a' : 'b'}`);
      solid(k, -0.8, 0, 0.705, 0.74, -0.8, 0.8);
      solid(k, -0.7, -0.28, 0.74, 1.16, z - 0.09, z + 0.09);
      k.collider(-0.4, 0.5, 0, 0.8, 1, 1.6);
    },
  },
  {
    // la sedia da ufficio del 1996: stoffa blu o grigia, schienale medio tondo, braccioli neri, cinque razze con le
    // rotelle. Guarda +x (chi siede guarda +x); origine a terra al centro
    id: 'sedia-ufficio',
    name: 'Sedia da ufficio di stoffa con le rotelle',
    cat: 'soggiorno',
    slots: { stoffa: [0.2, 0.25, 0.4] },
    build(k) {
      k.model('sedia-ufficio', k.rnd() < 0.3 ? 'rotta' : 'buona');
      solid(k, -0.24, 0.24, 0.47, 0.54, -0.24, 0.24);
    },
  },
  {
    // manifesto attaccato al muro con lo scotch, ispirato agli sparatutto tattici (tutto inventato da noi). Guarda
    // +x, origine al centro del manifesto sul muro
    id: 'manifesto-tattico',
    name: 'Manifesto da sparatutto tattico (mirino, bomba, squadra, pianta, classifica)',
    cat: 'soggiorno',
    variants: ['mirino', 'bomba', 'squadra', 'pianta', 'classifica'],
    build(k) {
      k.model('manifesto-tattico', k.variant || 'mirino');
    },
  },
  {
    // la scrivania dell'amministrazione: legno chiaro, il monitor beige col tubo, pile di fogli, il telefono, i
    // raccoglitori, la tazza. Chi siede sta a +x; origine a terra al centro del bordo di chi siede
    id: 'scrivania-ufficio',
    name: "Scrivania dell'ufficio col monitor a tubo, fogli e telefono",
    cat: 'soggiorno',
    slots: { plastica: BEIGE },
    build(k) {
      k.c.plastica = k.pick(OLD_PLASTIC);
      k.model('scrivania-ufficio', k.pick(['a', 'b']));
      solid(k, -0.8, 0, 0.71, 0.75, -0.7, 0.7);
      solid(k, -0.78, -0.02, 0, 0.71, 0.25, 0.68);
    },
  },
  {
    // lo schedario di metallo grigio a quattro cassetti, un cassetto mezzo aperto, fogli che spuntano. Davanti +x,
    // origine a terra
    id: 'schedario',
    name: 'Schedario di metallo a quattro cassetti',
    cat: 'soggiorno',
    build(k) {
      k.model('schedario', k.pick(['chiuso', 'chiuso', 'aperto', 'basso']));
      solid(k, -0.6, 0, 0, 1.32, -0.23, 0.23);
    },
  },
  {
    // il distributore di bibite e merendine: il frontale acceso, le file di lattine dietro il vetro. Davanti +x,
    // origine a terra
    id: 'distributore-bibite',
    name: 'Distributore di bibite col frontale acceso',
    cat: 'cucina',
    build(k) {
      k.model('distributore-bibite');
      solid(k, -0.8, 0, 0, 1.85, -0.45, 0.45);
      k.light(0.5, 1.2, -0.1, [0.85, 0.9, 1], 0.5, 3);
    },
  },
  {
    // il bancone della sala break: mobile basso col lavello pieno di tazze, la macchinetta del caffè, il
    // microonde, il bollitore. Davanti +x, largo 2,4 lungo z; origine a terra al centro, contro il muro
    id: 'bancone-break',
    name: 'Bancone della sala break: lavello, macchinetta del caffè, microonde',
    cat: 'cucina',
    build(k) {
      k.model('bancone-break');
      solid(k, -0.6, 0, 0, 0.9, -1.2, 1.2);
    },
  },
  {
    // i cartoni della pizza: in pila storta o uno aperto con gli avanzi. Origine a terra al centro
    id: 'cartoni-pizza',
    name: 'Cartoni della pizza (pila, aperto)',
    cat: 'cucina',
    variants: ['pila', 'aperto'],
    build(k) {
      k.model('cartoni-pizza', k.variant === 'aperto' ? 'aperto' : k.pick(['pila', 'pila-b']));
    },
  },
  {
    // la roba per terra: lattine schiacciate, fogli, un sacchetto. n = raggio in metri; origine a terra al centro
    id: 'lattine-sparse',
    name: 'Lattine e cartacce sparse per terra',
    cat: 'cucina',
    n: 0.8,
    build(k) {
      // un modello per grandezza: 0.7, 1 o 1.3 m
      const r = k.n || 0.8;
      k.model('lattine-sparse', r < 0.85 ? '7' : r < 1.15 ? '10' : '13');
    },
  },
  {
    // il groviglio di cavi e prese multiple per terra fra le postazioni. Lungo lungo z (n metri); origine a terra
    id: 'groviglio-cavi',
    name: 'Groviglio di cavi e ciabatte per terra',
    cat: 'soggiorno',
    n: 2,
    build(k) {
      const L = Math.max(1, Math.round(k.n || 2));
      if (L <= 2) return k.model('groviglio-cavi', L === 1 ? 'corto' : k.pick(['a', 'b']));
      // pezzi da due metri in fila (i cavi escono dove entrano), e uno corto se avanza
      for (let z = 0; z < L; z += 2) {
        const n = Math.min(2, L - z);
        k.include('groviglio-cavi', 0, 0, z + n / 2 - L / 2, 0, { n });
      }
    },
  },
  {
    // l'armadio dei server: nero, lo sportello a rete, file di lucine verdi e arancio. Davanti +x, origine a terra
    id: 'armadio-server',
    name: 'Armadio dei server con le lucine',
    cat: 'soggiorno',
    build(k) {
      k.model('armadio-server', k.pick(['a', 'b']));
      solid(k, -0.8, 0, 0, 1.9, -0.3, 0.3);
    },
  },
  {
    // la lavagna bianca con le rotelle, la tattica scarabocchiata col pennarello: frecce, cerchi, il posto A e B.
    // Davanti +x, larga 1,6 lungo z; origine a terra al centro
    id: 'lavagna-tattica',
    name: 'Lavagna bianca con la tattica scarabocchiata',
    cat: 'soggiorno',
    build(k) {
      k.model('lavagna-tattica', k.pick(['a', 'b']));
      solid(k, -0.02, 0.02, 0.9, 1.9, -0.8, 0.8);
    },
  },
  {
    // la mensola con le coppe dei tornei, un po' impolverate. Davanti +x, larga 1,4; origine sul muro, all'altezza
    // della mensola
    id: 'mensola-coppe',
    name: 'Mensola con le coppe dei tornei',
    cat: 'soggiorno',
    build(k) {
      k.model('mensola-coppe', k.pick(['a', 'b']));
    },
  },
]);
