import type { RGB } from '../../../render/clay';
import { defineAssets, type AssetDef } from '../../kit';

// Le villette (docs/design.md, «Le villette»; docs/persone-nuove.md, «Le villette: modelli per i tre colpi»), in
// Blender: le case in blender/villette/case.py, le cantine in cantine.py, la roba in casa.py e arredi.py, il cortile in blender/villette/cortile.py, la
// festa in blender/villette/festa.py, le persone in blender/persona/gente_villette.py. Solo i modelli: nel gioco le
// villette le monta Davide. Origine a terra, davanti +x; persone e animali guardano -z.

/** i colori delle persone delle villette (slot di persone.py) */
const PEOPLE: Record<string, Record<string, RGB>> = {
  // canottiera bianca, pantaloni della tuta blu
  'padre-villetta': {
    pelle: [0.86, 0.64, 0.52],
    maglia: [0.9, 0.89, 0.84],
    sotto: [0.2, 0.24, 0.42],
    capelli: [0.2, 0.15, 0.1],
  },
  // vestito marrone sotto il grembiule a fiori, fazzoletto verde
  'madre-villetta': {
    pelle: [0.88, 0.68, 0.58],
    maglia: [0.45, 0.32, 0.26],
    sotto: [0.4, 0.28, 0.24],
    capelli: [0.3, 0.2, 0.12],
    fazzoletto: [0.25, 0.45, 0.3],
  },
  // giubbotto di finta pelle nera, jeans
  'figlio-grande': {
    pelle: [0.85, 0.65, 0.54],
    maglia: [0.12, 0.11, 0.11],
    sotto: [0.25, 0.32, 0.48],
    capelli: [0.18, 0.13, 0.09],
  },
  sposa: {
    pelle: [0.9, 0.72, 0.62],
    maglia: [0.96, 0.95, 0.92],
    sotto: [0.96, 0.95, 0.92],
    capelli: [0.35, 0.22, 0.12],
  },
  sposo: {
    pelle: [0.86, 0.66, 0.55],
    maglia: [0.12, 0.12, 0.16],
    sotto: [0.12, 0.12, 0.16],
    capelli: [0.15, 0.11, 0.08],
  },
  padrino: {
    pelle: [0.84, 0.62, 0.52],
    maglia: [0.3, 0.3, 0.32],
    sotto: [0.28, 0.28, 0.3],
    capelli: [0.6, 0.58, 0.56],
  },
  madrina: {
    pelle: [0.88, 0.68, 0.58],
    maglia: [0.52, 0.18, 0.3],
    sotto: [0.2, 0.18, 0.22],
    capelli: [0.3, 0.18, 0.1],
  },
};

/** i colori di una casa: intonaco, tetto, legno (imposte, trafori, colonne) e la fascia dipinta alle pareti */
const HOUSE: Record<string, RGB> = {
  muro: [0.86, 0.8, 0.62],
  tetto: [0.5, 0.26, 0.18],
  legno: [0.24, 0.44, 0.62],
  dentro: [0.42, 0.56, 0.5],
};
const thing = (id: string, name: string, cat: AssetDef['cat'], variants?: string[]): AssetDef => ({
  id,
  name,
  cat,
  variants,
  build: (k) => k.model(id),
});
const house = (id: string, name: string): AssetDef => ({
  ...thing(id, name, 'cortile'),
  slots: HOUSE,
});
const cellar = (id: string, name: string) => thing(id, name, 'cortile');

/** gli invitati: uno per variante, vestiti a festa */
const GUESTS: Record<string, Record<string, RGB>> = {
  uomo: {
    pelle: [0.86, 0.66, 0.55],
    maglia: [0.35, 0.3, 0.24],
    sotto: [0.22, 0.2, 0.18],
    capelli: [0.2, 0.14, 0.1],
  },
  donna: {
    pelle: [0.9, 0.7, 0.6],
    maglia: [0.25, 0.45, 0.55],
    sotto: [0.2, 0.3, 0.42],
    capelli: [0.55, 0.35, 0.18],
  },
  vecchio: {
    pelle: [0.82, 0.62, 0.52],
    maglia: [0.28, 0.3, 0.26],
    sotto: [0.25, 0.25, 0.24],
    capelli: [0.8, 0.8, 0.78],
  },
};

/** i musicisti: camicia ricamata bianca, pantaloni neri, coppola grigia */
const MUSICIAN: Record<string, RGB> = {
  pelle: [0.82, 0.6, 0.48],
  maglia: [0.93, 0.92, 0.88],
  sotto: [0.1, 0.1, 0.11],
  capelli: [0.12, 0.1, 0.08],
};

const person = (id: string, name: string): AssetDef => ({
  id,
  name,
  cat: 'persone',
  front: '-z',
  slots: PEOPLE[id],
  build: (k) => k.model(id),
});

export const VILLETTE = defineAssets([
  // ------------------------------------------------------------ la casa e la roba di dentro (casa.py)
  // le tre case (blender/villette/case.py): stessa impronta 10 (z) × 8 (x), stesse finestre e stesso buco della botola.
  // Il pavimento è a 0,6, la soffitta a 3,3. La porta (pezzo porta) la disegna il gioco. La cantina è a parte
  {
    // la veranda a vetri; in fondo al corridoio la scala a due rampe per la soffitta delle cianfrusaglie
    id: 'casetta',
    name: 'Casetta delle villette con la veranda a vetri, la scala e la soffitta',
    cat: 'cortile',
    slots: HOUSE,
    build: (k) => k.model('casetta'),
  },
  {
    // il tetto alto di lamiera: nella stanza dietro a +z la scala di legno; di sopra il pianerottolo con l'abbaino sul
    // retro, la camera dei genitori e quella dei figli; la grondaia sull'angolo
    id: 'casa-soffitta',
    name: 'Casa delle villette con la soffitta abitata, l’abbaino e la scala',
    cat: 'cortile',
    slots: HOUSE,
    build: (k) => k.model('casa-soffitta'),
  },
  {
    // tetto a quattro falde e portico di legno su tutto il davanti; dietro la cucina grande e la camera
    id: 'casa-portico',
    name: 'Casa di paese col portico di legno (la prispa)',
    cat: 'cortile',
    slots: HOUSE,
    build: (k) => k.model('casa-portico'),
  },
  // le quattro che mancavano (blender/villette/nuove.py): fuori diverse, dentro le stanze delle tre qui sopra
  house('casa-funzionario', 'Casa del funzionario: mattoni rossi, colonne, balcone di cemento'),
  house('casa-vignaiolo', 'Casa del vignaiolo: calce bianca, tetto di canne, la pergola'),
  house('casa-meccanico', 'Casa del meccanico: mattoni silicati, tetto di eternit'),
  house('casa-cantiere', 'Casa da finire: sopra il primo piano grezzo coi ferri'),
  // attorno alle case nuove (blender/villette/annessi.py). Le rimesse: origine in mezzo alla porta, il dentro verso −x
  thing('garage-villa', 'Garage del funzionario', 'cortile'),
  thing('beci', 'Cantina del vignaiolo sotto il dosso di terra (beci)', 'cortile'),
  // l'officina di Ponchutov (blender/ponchutov/): la monta world/city/ponchutov.ts
  thing(
    'officina-ponchutov',
    'Officina di Ponchutov: ponte, fossa, banco, insegna a mano',
    'cortile',
  ),
  {
    ...thing(
      'auto-schiantata',
      'Berlina finita nel muro dell’officina, col tè sul cofano',
      'cortile',
    ),
    slots: { carrozzeria: [0.62, 0.66, 0.6] },
  },
  thing('lamiere-fuga', 'Lamiere saldate sui fianchi dell’auto della fuga', 'garage'),
  thing('anta-annesso', 'Porte delle rimesse (garage: origine in alto)', 'cortile', [
    'garage',
    'beci',
  ]),
  thing('muro-cinta', 'Muro di cinta coi cocci di vetro, 2 m', 'cortile'),
  thing('cancello-ferro', 'Cancello di ferro del funzionario', 'cortile', ['chiuso', 'aperto']),
  thing('ponteggio', 'Ponteggio di tubi con la scala, a due piani', 'cortile'),
  thing('scala-appoggiata', 'Scala di legno appoggiata a un muro alto 2,4', 'cortile'),
  thing('gazebo', 'Gazebo di legno col tavolo', 'cortile'),
  // le cantine (cantine.py), da mettere sotto una delle case: stessa origine
  cellar('cantina-terra', 'Cantina di pietra e terra battuta'),
  cellar('cantina-volta', 'Cantina del vino, con la volta di mattoni e le nicchie'),
  cellar('cantina-distilleria', 'Cantina a due stanze, per la distilleria'),
  // la roba nuova (arredi.py): dietro (-x) al muro quella che ci si appoggia
  thing('botte', 'Botte di vino sulla sella', 'cucina', ['grande', 'piccola']),
  thing('torchio', 'Torchio per l’uva', 'cucina'),
  thing('alambicco', 'Alambicco di rame per la samogon, col fornello e il barile', 'cucina'),
  thing('portabottiglie', 'Scaffale delle bottiglie di vino', 'cucina'),
  thing('trecce-appese', 'Trecce di granturco, aglio e peperoni appese', 'cucina'),
  thing('dote', 'La dote: la cassa coi tappeti piegati e i cuscini', 'camera'),
  thing('telaio', 'Telaio per i tappeti, con la panca', 'soggiorno'),
  {
    ...thing('tappeto-corsia', 'Passatoia tessuta a mano', 'ingresso'),
    slots: { tappeto: [0.5, 0.14, 0.13] },
  },
  {
    ...thing('latrina', 'Latrina di assi col cuore', 'cortile'),
    slots: { legno: [0.3, 0.46, 0.4] },
  },
  thing('catasta-legna', 'Catasta di legna sotto la tettoia, col ceppo', 'cortile'),
  thing('aiuola-fiori', 'Aiuola coi fiori, bordata di mattoni', 'cortile'),
  thing('forno-cortile', 'Forno di terra cruda del cortile', 'cortile'),
  thing('bidone-pioggia', 'Bidone dell’acqua piovana, con l’annaffiatoio', 'cortile'),
  {
    // 2,6 (z) × 1,8 (x), alta 1,85: legno, vetri e plastica, qualche pannello manca; dentro i pomodori
    id: 'serra',
    name: 'Serra dell’orto, di vetri vecchi e plastica',
    cat: 'cortile',
    build: (k) => k.model('serra'),
  },
  {
    // il coperchio è il pezzo botola, perno sul lato -x; origine al centro del buco, a filo del pavimento
    id: 'botola',
    name: 'Botola della cantina, di assi con l’anello',
    cat: 'cucina',
    variants: ['chiusa', 'aperta'],
    build: (k) => k.model('botola'),
  },
  {
    // 0,75 × 0,42, a filo dell'erba, col pozzetto davanti (+x); il pezzo anta gira in su (perno in alto).
    // Punto passaggio: dove si striscia dentro
    id: 'finestrella-cantina',
    name: 'Finestrella della cantina con la grata e il vetro sporco',
    cat: 'cortile',
    variants: ['chiusa', 'aperta'],
    build: (k) => k.model('finestrella-cantina'),
  },
  {
    // il cassetto della cenere è il pezzo cassetto (si tira verso +x); «aperta»: il cassetto fuori, i soldi nella
    // cenere. Luce fuoco nello sportello. Punto cassetto
    id: 'stufa-mattoni',
    name: 'Stufa di mattoni imbiancata, col cassetto della cenere',
    cat: 'soggiorno',
    variants: ['chiusa', 'aperta'],
    build: (k) => k.model('stufa-mattoni'),
  },
  {
    // sul tavolino col centrino; luce schermo: il programma, il fruscio (dopo l'una) o spento
    id: 'televisore-villetta',
    name: 'Televisore a tubo del nonno, sul tavolino',
    cat: 'soggiorno',
    variants: ['programma', 'fruscio', 'spento'],
    build: (k) => k.model('televisore-villetta'),
  },
  {
    // con le sponde; punto bambino (dove dorme)
    id: 'lettino',
    name: 'Lettino dei bambini con le sponde e l’orsetto',
    cat: 'camera',
    build: (k) => k.model('lettino'),
  },
  {
    id: 'damigiana',
    name: 'Damigiana nella paglia intrecciata',
    cat: 'cucina',
    variants: ['piena', 'vuota'],
    build: (k) => k.model('damigiana'),
  },
  {
    id: 'scaffale-cantina',
    name: 'Scaffale della cantina: conserve, salami appesi, cipolle',
    cat: 'cucina',
    build: (k) => k.model('scaffale-cantina'),
  },
  // ------------------------------------------------------------ il cortile (cortile.py)
  {
    // 2 m lungo z, alto 1,3: le assi verso +x (la strada); «rotto»: un'asse caduta e una storta
    id: 'steccato-villetta',
    name: 'Steccato di assi delle villette',
    cat: 'cortile',
    variants: ['dritto', 'rotto'],
    slots: { steccato: [0.42, 0.55, 0.45] },
    build: (k) => k.model('steccato-villetta'),
  },
  {
    // largo 3,2 (z ±1,6): pezzi anta_s (perno a z -1,55) e anta_d (perno a z 1,55), si aprono verso -x.
    // Punto lucchetto: la catena col lucchetto (pinze o Scassinatore)
    id: 'cancello-villetta',
    name: 'Cancello carraio di lamiera col sole, catena e lucchetto',
    cat: 'cortile',
    variants: ['chiuso', 'aperto'],
    slots: { cancello: [0.25, 0.45, 0.38] },
    build: (k) => k.model('cancello-villetta'),
  },
  {
    // 3 (z) × 2,4 (x), la porta davanti (pezzo porta, perno a z -0,45). Dentro la branda del nonno di guardia
    // (punto branda), gli attrezzi, i sacchi. Punto porta
    id: 'capanno',
    name: 'Capanno degli attrezzi con la branda del nonno',
    cat: 'cortile',
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('capanno'),
  },
  {
    // la casetta sulle zampe a -x, il recinto di rete fino a x 1,6 (z ±1,3); porticina = pezzo porta (perno a
    // z 0,9). Punti galline (in mezzo al recinto) e porta
    id: 'pollaio',
    name: 'Pollaio con la casetta sulle zampe e il recinto di rete',
    cat: 'cortile',
    build: (k) => k.model('pollaio'),
  },
  {
    // pezzo testa (perno sul collo, per beccare)
    id: 'gallina',
    name: 'Gallina',
    cat: 'persone',
    front: '-z',
    variants: ['bianca', 'rossa', 'nera'],
    build: (k) => k.model('gallina'),
  },
  {
    // punto catena: il paletto; il cane gira attorno lì, catena lunga 2,5. Punto dentro
    id: 'cuccia',
    name: 'Cuccia di assi con la ciotola e la catena',
    cat: 'cortile',
    build: (k) => k.model('cuccia'),
  },
  {
    // pezzi testa, coda, zampa-as/ad/ps/pd come il cane randagio; punto collare (dove si attacca la catena)
    id: 'cane-cortile',
    name: 'Cane da guardia col collare (varianti: fermo, abbaia)',
    cat: 'persone',
    front: '-z',
    variants: ['fermo', 'abbaia'],
    slots: { pelo: [0.55, 0.42, 0.28] },
    build: (k) => k.model('cane-cortile'),
  },
  {
    // motore davanti (+x), stegole dietro (-x): punto stegole, dove si spinge
    id: 'motocoltivatore',
    name: 'Motocoltivatore a due ruote',
    cat: 'veicoli',
    slots: { motore: [0.62, 0.16, 0.12] },
    build: (k) => k.model('motocoltivatore'),
  },
  {
    // il sidecar a destra (+z). Punti sella, sidecar, manubrio
    id: 'moto-sidecar',
    name: 'Vecchia moto col sidecar',
    cat: 'veicoli',
    slots: { moto: [0.28, 0.34, 0.24] },
    build: (k) => k.model('moto-sidecar'),
  },
  // ------------------------------------------------------------ la festa (festa.py)
  {
    // 10 (x) × 6 (z), lati aperti; luce lampadine. Punto centro (dove si balla in cerchio)
    id: 'tendone',
    name: 'Tendone della festa con le lampadine',
    cat: 'cortile',
    variants: ['accese', 'spente'],
    slots: { telo: [0.92, 0.9, 0.84] },
    build: (k) => k.model('tendone'),
  },
  {
    // 4 m lungo x, con le panche; punti posto1…posto8 (sulle panche)
    id: 'tavolata',
    name: 'Tavolata del matrimonio, apparecchiata (o finita)',
    cat: 'cortile',
    variants: ['apparecchiata', 'finita'],
    build: (k) => k.model('tavolata'),
  },
  {
    // origine dove si tiene in mano; davanti +x. Punto presa
    id: 'strumenti-banda',
    name: 'Strumenti della banda: fisarmonica, tromba, tamburo',
    cat: 'cortile',
    variants: ['fisarmonica', 'tromba', 'tamburo'],
    build: (k) => k.model('strumenti-banda'),
  },
  {
    // le buste del regalo sotto il nastro; punto presa
    id: 'cuscino-regalo',
    name: 'Cuscino ricamato con le buste del regalo',
    cat: 'bottino',
    variants: ['pieno', 'vuoto'],
    build: (k) => k.model('cuscino-regalo'),
  },
  {
    id: 'maiale-arrosto',
    name: 'Maiale arrosto sul vassoio, con la mela in bocca',
    cat: 'cucina',
    build: (k) => k.model('maiale-arrosto'),
  },
  // ------------------------------------------------------------ le case dei portuali di Navi (blender/turni/turni.py)
  {
    // origine sul muro, all'altezza del filo; davanti +x
    id: 'tuta-stesa',
    name: 'Tuta della fabbrica stesa ad asciugare',
    cat: 'palazzo',
    build: (k) => k.model('tuta-stesa'),
  },
  {
    // accanto alla porta: gli scarponi se chi ci abita è in casa, le ciabatte se è al lavoro
    id: 'scarpe-porta',
    name: 'Scarpe sullo zerbino (varianti: scarponi, ciabatte)',
    cat: 'palazzo',
    variants: ['scarponi', 'ciabatte'],
    build: (k) => k.model('scarpe-porta'),
  },
  {
    id: 'cassa-vino',
    name: 'Cassa di vino della festa, col nastro',
    cat: 'bottino',
    build: (k) => k.model('cassa-vino'),
  },
  // ------------------------------------------------------------ le persone (gente_villette.py)
  // persone come le altre: gamba-s/d, braccio-s/d, davanti -z
  person('padre-villetta', 'Padre della villetta, in canottiera'),
  person('madre-villetta', 'Madre della villetta, col fazzoletto e il grembiule'),
  person('figlio-grande', 'Il figlio grande che torna dal bar'),
  person('sposa', 'La sposa: vestito bianco, velo, mazzo di fiori'),
  person('sposo', 'Lo sposo: vestito scuro, cravatta, fiore all’occhiello'),
  person('padrino', 'Il padrino, col prosop ricamato di traverso'),
  person('madrina', 'La madrina, col prosop ricamato di traverso'),
  {
    id: 'invitato',
    name: 'Invitato alla festa (uomo, donna, vecchio)',
    cat: 'persone',
    front: '-z',
    variants: ['uomo', 'donna', 'vecchio'],
    build(k) {
      for (const [slot, c] of Object.entries(GUESTS[k.variant] ?? GUESTS.uomo!)) k.c[slot] ??= c;
      k.model('invitato');
    },
  },
  {
    // lo strumento è attaccato al busto, davanti al petto
    id: 'musicista',
    name: 'Musicista della banda: gilet nero, coppola (fisarmonica, tromba, tamburo)',
    cat: 'persone',
    front: '-z',
    variants: ['fisarmonica', 'tromba', 'tamburo'],
    slots: MUSICIAN,
    build: (k) => k.model('musicista'),
  },
]);
