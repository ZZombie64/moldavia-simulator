import { hashSeed } from './rng';
import { tl } from './lang';

// Gli achievement della banda (lavoro 9 di docs/mappa/davide.md): uno sblocca, sbloccano tutti. Li conta e li decide
// il server (server/src/room.ts), li salva nella banda (GangState.trophies) e li annuncia a tutti con { t: 'trophy' };
// il client fa il cartellino (client/src/ui/trophies.ts) e la bacheca nel garage. I nomi scelti da Phil sono in
// inglese e restano uguali nelle due lingue; quelli col nome [proposta] o [aperto] sono da far vedere a Phil.

export type TrophyId =
  | 'tvNonna'
  | 'nonnoFucile'
  | 'dogMan'
  | 'shoes'
  | 'nonnaVolo'
  | 'sputnik'
  | 'vestiti'
  | 'pirata'
  | 'unoScappa'
  | 'soldi1'
  | 'soldi2'
  | 'soldi3'
  | 'acquario'
  | 'primoColpo'
  | 'pieno'
  | 'nessunoVisto'
  | 'mixtape'
  | 'termosifone'
  | 'cliente'
  | 'cookies'
  | 'phone'
  | 'homerun'
  | 'homerunRaro';

/** quando è arrivato (ms) e chi l'ha preso (nome) */
export interface TrophyGot {
  at: number;
  by: string;
}

/** le cose da contare «in tutto» (fra le notti), nella banda */
export interface TrophyTally {
  dogs?: number;
  runs?: number;
  sold?: number;
}

/**
 * L'icona: 8 righe da 8 caratteri, ogni lettera un colore di ICON_COLORS, '.' vuoto. Disegnate qui, a quadretti
 * come le scritte dello Sputnik: niente preso da altri giochi.
 */
export const ICON_COLORS: Record<string, string> = {
  k: '#1b1410',
  w: '#f2ead8',
  g: '#8a8a82',
  r: '#c0302a',
  o: '#e08a2a',
  y: '#f0c93a',
  b: '#3a63b8',
  c: '#7fc8e8',
  n: '#7a4a26',
  v: '#3f8a3a',
  p: '#e8a0b0',
  s: '#e8c09a',
  m: '#5a5a5a',
};

interface TrophyDef {
  /** il nome (uguale in tutte le lingue, se l'ha scelto Phil in inglese) */
  name: string;
  /** come si prende */
  desc: string;
  icon: string[];
  /** non si può ancora prendere (manca qualcosa nel gioco) */
  soon?: boolean;
}

const ICONS: Record<TrophyId, string[]> = {
  tvNonna: [
    '.gggggg.',
    '.gccccg.',
    '.gccccg.',
    '.gccccg.',
    '.gggggg.',
    '..g..g..',
    '.pp..ss.',
    '.ppp.ss.',
  ],
  nonnoFucile: [
    '........',
    'nnnnmmmm',
    'nn...mmm',
    'n.......',
    '........',
    '..www...',
    '.wsssw..',
    '..sss...',
  ],
  dogMan: [
    '........',
    'n.....n.',
    'nn...nn.',
    '.nnnnn..',
    '.nknkn..',
    '.nnnnn..',
    '..nrn...',
    '...r....',
  ],
  shoes: [
    '........',
    '........',
    '..kk....',
    '..kk....',
    '..kkkk..',
    '.kkkkkk.',
    '.kkkkkkk',
    '........',
  ],
  nonnaVolo: [
    '....ww..',
    '...wwww.',
    '.ppsss..',
    'pppp....',
    '.pppp...',
    '..p.p...',
    '........',
    'mmmmmmmm',
  ],
  sputnik: [
    '...yy...',
    '..yyyy..',
    '..yyyy..',
    '...yy...',
    '.y....y.',
    'y......y',
    '........',
    '........',
  ],
  vestiti: [
    '.rr..rr.',
    'rrrrrrrr',
    'rrrrrrrr',
    '.rrrrrr.',
    '.rrrrrr.',
    '.rrrrrr.',
    '.rrrrrr.',
    '.rrrrrr.',
  ],
  pirata: [
    '........',
    '...rrr..',
    '..rrrrr.',
    '.rrrrrrr',
    'rrcrrcrr',
    'rrrrrrrr',
    '.k....k.',
    '........',
  ],
  unoScappa: [
    '.....s..',
    '....bbb.',
    '...b.b..',
    '.....b..',
    '....b.b.',
    '...b...b',
    'm.m.....',
    'mmm.....',
  ],
  soldi1: [
    '........',
    '........',
    '........',
    '..vvvv..',
    '.vvvvvv.',
    '.vvwwvv.',
    '.vvvvvv.',
    '..vvvv..',
  ],
  soldi2: [
    '........',
    '..vvvv..',
    '.vvwwvv.',
    '.vvvvvv.',
    '.vvvvvv.',
    '.vvwwvv.',
    '.vvvvvv.',
    '..vvvv..',
  ],
  soldi3: [
    '.yyyyyy.',
    'yyykkyyy',
    'yykyykyy',
    'yyykyyyy',
    'yyyykyyy',
    'yykyykyy',
    'yyykkyyy',
    '.yyyyyy.',
  ],
  acquario: [
    'cccccccc',
    'c.c...cc',
    'cc.oo.cc',
    'c.oooo.c',
    'cc.oo.cc',
    'c.c....c',
    'c...c..c',
    'nnnnnnnn',
  ],
  primoColpo: [
    '...nn...',
    '..n..n..',
    '..n..n..',
    '.nnnnnn.',
    '.nyyyyn.',
    '.nyyyyn.',
    '.nnnnnn.',
    '........',
  ],
  pieno: [
    '........',
    '..bbbb..',
    '.bccccb.',
    'bbbbbbbb',
    'bbbbbbbb',
    '.kk..kk.',
    '.kk..kk.',
    '........',
  ],
  nessunoVisto: [
    '........',
    '........',
    '.kkkkkk.',
    'kwwkkwwk',
    'kwkkkkwk',
    '.kkkkkk.',
    '........',
    '........',
  ],
  mixtape: [
    'kkkkkkkk',
    'kwwwwwwk',
    'kwkwwkwk',
    'kwwwwwwk',
    'kkmmmmkk',
    'kkkkkkkk',
    '........',
    '........',
  ],
  termosifone: [
    '........',
    'w.w.w.w.',
    'wwwwwww.',
    'wwwwwww.',
    'wwwwwww.',
    'wwwwwww.',
    'w.w.w.w.',
    '........',
  ],
  cliente: [
    '..kkkk..',
    '.kssssk.',
    '.ksksk..',
    '.kssss..',
    '..knnk..',
    '.nnnnnn.',
    'nnyynnnn',
    'nnnnnnnn',
  ],
  phone: [
    '.....k..',
    '.....k..',
    '..kkkk..',
    '..kvvk..',
    '..kkkk..',
    '..kgmk..',
    '..kmgk..',
    '..kkkk..',
  ],
  cookies: [
    '..nnnn..',
    '.nnknnn.',
    'nnnnnkn.',
    'nknnnnnn',
    'nnnnknnn',
    '.nnnnnn.',
    '..nnnn..',
    '........',
  ],
  homerun: [
    '......nn',
    '.....nn.',
    '....nn..',
    '...nn...',
    '..nn....',
    '.nn.....',
    'w.......',
    '........',
  ],
  homerunRaro: [
    '...y....',
    '..yyy...',
    'yyyyyyy.',
    '.yyyyy..',
    '..yyy...',
    '.yy.yy..',
    'yy...yy.',
    '........',
  ],
};

export const TROPHIES: Record<TrophyId, TrophyDef> = (() => {
  const it = (name: string, desc: string) => ({ name, desc });
  const it_: Record<TrophyId, { name: string; desc: string }> = {
    tvNonna: it(
      'Grandma I need to sell your television',
      'Ruba il televisore in una casa dove abita la nonna',
    ),
    nonnoFucile: it('Grandpa will be back in 30 seconds', 'Uccidi il nonno con la doppietta'),
    dogMan: it('What happen to dog man?', 'Spara a 10 cani, randagi o da guardia (in tutto)'),
    shoes: it('See the shoes, now see the money', 'Compra un paio di scarpe al negozio di vestiti'),
    nonnaVolo: it('Granny Airlines', 'Il Forte lancia la nonna da un balcone'),
    sputnik: it('One Small Step for Shopping', 'Compra qualcosa allo Sputnik'),
    vestiti: it('Dressed by Franciscu', 'Compra un vestito qualsiasi da Franciscu'),
    pirata: it('Road Hog', 'Investi 10 persone (in tutto)'),
    unoScappa: it(
      'Every Man for Himself',
      'Chiudi una notte con uno solo che scappa e almeno un altro arrestato',
    ),
    soldi1: it('Pocket Money', 'Porta a casa 1000 lei in una notte'),
    soldi2: it('Payday', 'Porta a casa 5000 lei in una notte'),
    soldi3: it('Moldovan Dream', 'Porta a casa 10000 lei in una notte'),
    acquario: it('Something Fishy', 'Spacca un acquario in una casa'),
    primoColpo: it('Primo colpo', 'La prima notte che si porta a casa qualcosa'),
    pieno: it('Pieno come un uovo', 'Tutti e quattro i posti della berlina pieni'),
    nessunoVisto: it(
      'Nessuno ha visto niente',
      'Chiudi una notte con almeno 500 lei senza che l’allarme arrivi a metà',
    ),
    mixtape: it('Mixtape di quartiere', 'Metti una cassetta vostra nell’autoradio'),
    termosifone: it('Termosifone in spalla', 'Stacca un termosifone dal muro e portalo via'),
    cliente: it('Cliente affezionato', 'Vendi 50 oggetti allo Zio Tolea (in tutto)'),
    cookies: it('Gimme some damn cookies', 'Compra i biscotti allo Sputnik'),
    phone: it('Pick up the phone baby', 'Ruba un telefonino a mattone'),
    homerun: it('Homerun', 'Lancia un bambino da un balcone e fallo atterrare ad almeno 50 m'),
    homerunRaro: it('Homerun raro', 'Lo stesso, con un bambino raro di una culla'),
  };
  const en: Record<TrophyId, { name: string; desc: string }> = {
    tvNonna: it(
      'Grandma I need to sell your television',
      'Steal the TV from a flat where a granny lives',
    ),
    nonnoFucile: it('Grandpa will be back in 30 seconds', 'Kill the grandpa with the shotgun'),
    dogMan: it('What happen to dog man?', 'Shoot 10 dogs, strays or guard dogs (in total)'),
    shoes: it('See the shoes, now see the money', 'Buy a pair of shoes at the clothes shop'),
    nonnaVolo: it('Granny Airlines', 'The Muscle throws the granny off a balcony'),
    sputnik: it('One Small Step for Shopping', 'Buy something at the Sputnik'),
    vestiti: it('Dressed by Franciscu', 'Buy any piece of clothing from Franciscu'),
    pirata: it('Road Hog', 'Run over 10 people (in total)'),
    unoScappa: it(
      'Every Man for Himself',
      'End a night with only one getting away and at least one arrested',
    ),
    soldi1: it('Pocket Money', 'Bring home 1000 lei in one night'),
    soldi2: it('Payday', 'Bring home 5000 lei in one night'),
    soldi3: it('Moldovan Dream', 'Bring home 10000 lei in one night'),
    acquario: it('Something Fishy', 'Smash an aquarium in a flat'),
    primoColpo: it('First Job', 'The first night you bring something home'),
    pieno: it('Packed Like Sardines', 'All four seats of the saloon taken'),
    nessunoVisto: it(
      'Nobody Saw a Thing',
      'End a night with at least 500 lei and the alarm never past half',
    ),
    mixtape: it('Neighbourhood Mixtape', 'Put one of your own tapes in the car radio'),
    termosifone: it('Radiator on the Shoulder', 'Unbolt a radiator from the wall and take it'),
    cliente: it('Loyal Customer', 'Sell 50 items to Uncle Tolea (in total)'),
    cookies: it('Gimme some damn cookies', 'Buy the biscuits at the Sputnik'),
    phone: it('Pick up the phone baby', 'Steal a brick phone'),
    homerun: it('Homerun', 'Throw a baby off a balcony and land it at least 50 m away'),
    homerunRaro: it('Rare Homerun', 'The same, with a rare baby from a cot'),
  };
  const es: typeof en = {
    tvNonna: it(
      'Grandma I need to sell your television',
      'Roba el televisor en una casa donde viva la abuela',
    ),
    nonnoFucile: it('Grandpa will be back in 30 seconds', 'Mata al abuelo con la escopeta'),
    dogMan: it(
      'What happen to dog man?',
      'Dispara a 10 perros, callejeros o guardianes (en total)',
    ),
    shoes: it('See the shoes, now see the money', 'Compra un par de zapatos en la tienda de ropa'),
    nonnaVolo: it('Granny Airlines', 'El Forzudo lanza a la abuela por un balcón'),
    sputnik: it('One Small Step for Shopping', 'Compra algo en el Sputnik'),
    vestiti: it('Dressed by Franciscu', 'Compra cualquier prenda a Franciscu'),
    pirata: it('Road Hog', 'Atropella a 10 personas (en total)'),
    unoScappa: it(
      'Every Man for Himself',
      'Acaba una noche con una sola persona a salvo y al menos otra detenida',
    ),
    soldi1: it('Pocket Money', 'Lleva a casa 1000 lei en una noche'),
    soldi2: it('Payday', 'Lleva a casa 5000 lei en una noche'),
    soldi3: it('Moldovan Dream', 'Lleva a casa 10000 lei en una noche'),
    acquario: it('Something Fishy', 'Rompe un acuario en una casa'),
    primoColpo: it('Primer golpe', 'La primera noche que se lleva algo a casa'),
    pieno: it('Como sardinas en lata', 'Las cuatro plazas de la berlina ocupadas'),
    nessunoVisto: it(
      'Nadie ha visto nada',
      'Acaba una noche con al menos 500 lei y la alarma siempre por debajo de la mitad',
    ),
    mixtape: it('Mixtape de barrio', 'Pon una cinta vuestra en la radio del coche'),
    termosifone: it('Radiador al hombro', 'Arranca un radiador de la pared y llévatelo'),
    cliente: it('Cliente fiel', 'Vende 50 objetos al tío Tolea (en total)'),
    cookies: it('Gimme some damn cookies', 'Compra las galletas en el Sputnik'),
    phone: it('Pick up the phone baby', 'Roba un móvil ladrillo'),
    homerun: it('Homerun', 'Lanza a un bebé por un balcón y que caiga al menos a 50 m'),
    homerunRaro: it('Homerun raro', 'Lo mismo, con un bebé raro de una cuna'),
  };
  const txt = tl(it_, en, es);
  const out = {} as Record<TrophyId, TrophyDef>;
  for (const id of Object.keys(ICONS) as TrophyId[])
    out[id] = {
      get name() {
        return txt[id].name;
      },
      get desc() {
        return txt[id].desc;
      },
      icon: ICONS[id],
    };
  return out;
})();

/** in che ordine stanno in bacheca (e quale bit sono nel modello) */
export const TROPHY_IDS = Object.keys(ICONS) as TrophyId[];
export const isTrophy = (id: unknown): id is TrophyId =>
  typeof id === 'string' && Object.hasOwn(ICONS, id);

/** i soldi in una notte: i tre gradini */
export const MONEY_STEPS: [TrophyId, number][] = [
  ['soldi1', 1000],
  ['soldi2', 5000],
  ['soldi3', 10000],
];

// ---- i bambini delle culle: quale aspetto, uguale per tutti (anche per il server, che ne riconosce i rari) ----

/** gli aspetti di tutti i giorni e quelli rari (devono essere quanti ne disegna babyDoll in arredi.ts) */
export const BABY_COMMON_LOOKS = 9;
export const BABY_RARE_LOOKS = 3;
/**
 * su quante culle, più o meno, ce n'è una col bambino raro. Le culle in città sono poche (6) e sempre le stesse: per
 * questo il bambino si ritira ogni notte, e quello raro c'è più o meno una notte su 8
 */
const RARE_ONE_IN = 50;
/** com'è il bambino di una culla: dal suo nome («<casa>.<n>») e dal seme della notte */
export function babyLook(name: string, seed = 0) {
  const h = hashSeed(seed, name);
  return h % RARE_ONE_IN === 0
    ? BABY_COMMON_LOOKS + (Math.floor(h / RARE_ONE_IN) % BABY_RARE_LOOKS)
    : Math.floor(h / RARE_ONE_IN) % BABY_COMMON_LOOKS;
}
/** raro: qualunque aspetto della fascia rara, quale che sia (se ne aggiungeranno altri) */
export const isRareLook = (look: number) => look >= BABY_COMMON_LOOKS;
