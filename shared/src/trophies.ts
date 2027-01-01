import { CAR_KINDS, CAR_PARTS, carPartsOf } from './carParts';
import { LUXURY_IDS, garageOf } from './garage';
import { rankOf } from './gear';
import type { GangState } from './index';
import { L, T, tl, type Txt } from './lang';
import { hashSeed } from './rng';

// Gli achievement della banda (lavoro 9 di docs/mappa/davide.md): uno sblocca, sbloccano tutti. Li conta e li decide
// il server (server/src/room.ts), li salva nella banda (GangState.trophies) e li annuncia a tutti con { t: 'trophy' };
// il client fa il cartellino (client/src/ui/trophies.ts) e la bacheca nel garage. Certi sbloccano roba nei negozi (locks.ts). I nomi scelti da Phil sono in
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
  | 'pelliccia'
  | 'cliente'
  | 'cookies'
  | 'phone'
  | 'homerun'
  | 'homerunRaro'
  // la banca di Navi
  | 'colpo'
  | 'colpoMuto'
  | 'nessunoIndietro'
  | 'samovar'
  | 'colpo5'
  // la strada fatta
  | 'officina'
  | 'capannone'
  | 'furgone'
  | 'salotto'
  | 'bolide'
  | 'biliardo'
  | 'leggende'
  | 'padroni'
  | 'notti'
  | 'armadio'
  | 'cartone';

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
  group: TrophyGroup;
  medal: Medal;
  /** si prende da solo quando la banda arriva a tanto; la bacheca fa vedere a che punto è */
  goal?: Goal;
}

/** i capitoli della bacheca */
export type TrophyGroup = 'notte' | 'banca' | 'strada' | 'gente' | 'spese';
export const TROPHY_GROUPS: Record<TrophyGroup, Txt> = {
  notte: T(() => L('Le notti', 'The nights', 'Las noches')),
  banca: T(() => L('La banca di Navi', 'The bank in Navi', 'El banco de Navi')),
  strada: T(() => L('La strada fatta', 'Coming up in the world', 'El camino recorrido')),
  gente: T(() => L('La gente (e i cani)', 'People (and dogs)', 'La gente (y los perros)')),
  spese: T(() => L('Le spese', 'Shopping', 'Las compras')),
};
/** quanto è difficile */
export type Medal = 'bronzo' | 'argento' | 'oro';
interface Goal {
  now(gang: GangState): number;
  need: number;
}
const goal = (need: number, now: Goal['now']): Goal => ({ need, now });

/** capitolo, medaglia, e il traguardo per quelli che si contano; gli altri li dà il server quando succede la cosa */
const HOW: Record<TrophyId, [TrophyGroup, Medal, Goal?]> = {
  primoColpo: ['notte', 'bronzo'],
  soldi1: ['notte', 'bronzo'],
  soldi2: ['notte', 'argento'],
  soldi3: ['notte', 'oro'],
  nessunoVisto: ['notte', 'argento'],
  unoScappa: ['notte', 'argento'],
  tvNonna: ['notte', 'bronzo'],
  phone: ['notte', 'bronzo'],
  termosifone: ['notte', 'bronzo'],
  pelliccia: ['notte', 'bronzo'],
  acquario: ['notte', 'bronzo'],
  colpo: ['banca', 'argento', goal(1, (g) => g.heist?.wins ?? 0)],
  nessunoIndietro: ['banca', 'argento'],
  samovar: ['banca', 'argento', goal(1, (g) => (g.heist?.samovar ? 1 : 0))],
  colpoMuto: ['banca', 'oro'],
  colpo5: ['banca', 'oro', goal(5, (g) => g.heist?.wins ?? 0)],
  officina: ['strada', 'bronzo', goal(2, garageOf)],
  capannone: ['strada', 'oro', goal(3, garageOf)],
  furgone: ['strada', 'argento', goal(1, (g) => (g.van?.fixed ? 1 : 0))],
  bolide: [
    'strada',
    'argento',
    goal(
      1,
      (g) =>
        CAR_PARTS.filter((p) => p.slot === 'motore' && p.level === 3 && ownsPart(g, p.id)).length,
    ),
  ],
  biliardo: ['strada', 'bronzo'],
  cartone: ['strada', 'bronzo'],
  salotto: ['strada', 'oro', goal(LUXURY_IDS.length, (g) => g.luxury?.length ?? 0)],
  notti: ['strada', 'argento', goal(25, (g) => g.nights)],
  leggende: ['strada', 'argento', goal(4, rankOf)],
  padroni: ['strada', 'oro', goal(6, rankOf)],
  pieno: ['gente', 'bronzo'],
  mixtape: ['gente', 'bronzo'],
  nonnoFucile: ['gente', 'argento'],
  nonnaVolo: ['gente', 'bronzo'],
  dogMan: ['gente', 'bronzo', goal(10, (g) => g.tally?.dogs ?? 0)],
  pirata: ['gente', 'argento', goal(10, (g) => g.tally?.runs ?? 0)],
  homerun: ['gente', 'argento'],
  homerunRaro: ['gente', 'oro'],
  vestiti: ['spese', 'bronzo'],
  shoes: ['spese', 'bronzo'],
  sputnik: ['spese', 'bronzo'],
  cookies: ['spese', 'bronzo'],
  armadio: [
    'spese',
    'argento',
    goal(15, (g) => Math.max(0, ...Object.values(g.gear ?? {}).map((o) => o.clothes.length))),
  ],
  cliente: ['spese', 'argento', goal(50, (g) => g.tally?.sold ?? 0)],
};
const ownsPart = (g: GangState, id: string) =>
  CAR_KINDS.some((kind) => carPartsOf(g, kind).owned.includes(id));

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
  pelliccia: [
    '..oooo..',
    '.noyyon.',
    'nnnoonnn',
    'nnnnknnn',
    'nnnnnnnn',
    'oonnknoo',
    '..nnnn..',
    '..nnnn..',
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
  colpo: [
    '...yy...',
    '..yyyy..',
    '.wwwwww.',
    '.w.ww.w.',
    '.w.ww.w.',
    '.w.ww.w.',
    'wwwwwwww',
    'gggggggg',
  ],
  colpoMuto: [
    '..kkkk..',
    '.kssssk.',
    '.sksks..',
    '.ssss.s.',
    '.ssrsss.',
    '..sss.s.',
    '......s.',
    '......s.',
  ],
  nessunoIndietro: [
    '.s..s..s',
    'sssssss.',
    '.b..v..r',
    'bbbvvvrr',
    '.b..v..r',
    '.b..v..r',
    'b.bv.vr.',
    'b.bv.vr.',
  ],
  samovar: [
    '...yy...',
    '..yyyy..',
    '.yyyyyy.',
    'yyywwyyy',
    '.yyyyyyo',
    '.yyyyyo.',
    '..yyyy..',
    '.nnnnnn.',
  ],
  colpo5: [
    '.wwwwww.',
    'wwbbbbww',
    'wbbwwbbw',
    'wbwbbbbw',
    'wbbwwbbw',
    'wbbbbwbw',
    'wwwwwwww',
    '.r.rr.r.',
  ],
  officina: [
    '...gg...',
    '..gggg..',
    '.gggggg.',
    'gggggggg',
    'gmmmmmmg',
    'gmwwwwmg',
    'gmmmmmmg',
    'gmmmmmmg',
  ],
  capannone: [
    'ggg.ggg.',
    'gggggggg',
    'gggggggg',
    'gmmggmmg',
    'gmmggmmg',
    'gmmggmmg',
    'gmmggmmg',
    'yyyyyyyy',
  ],
  furgone: [
    '........',
    'wwwwww..',
    'wwwwwcc.',
    'wwwwwccw',
    'wrrrwwww',
    'wwwwwwww',
    '.kk..kk.',
    '.kk..kk.',
  ],
  salotto: [
    '........',
    '..rrrr..',
    '.rrrrrr.',
    '.rrrrrr.',
    'rrrrrrrr',
    'rorrrror',
    'rrrrrrrr',
    '.n....n.',
  ],
  bolide: [
    '.g.g.g..',
    'ggggggg.',
    'gmmmmmgg',
    'rrrrrrrg',
    'rmrmrmrg',
    'rrrrrrrg',
    '.ggggg..',
    '..g.g...',
  ],
  biliardo: [
    '..kkkk..',
    '.kkkkkk.',
    'kkkwwkkk',
    'kkwkkwkk',
    'kkkwwkkk',
    'kkwkkwkk',
    '.kkwwkk.',
    '..kkkk..',
  ],
  leggende: [
    '...yy...',
    '...yy...',
    'yyyyyyyy',
    '.yyyyyy.',
    '..yyyy..',
    '.yy..yy.',
    '.y....y.',
    '........',
  ],
  padroni: [
    '........',
    'y..yy..y',
    'yy.yy.yy',
    'yyyyyyyy',
    'yryybyyr',
    'yyyyyyyy',
    'yyyyyyyy',
    '........',
  ],
  notti: [
    '...www..',
    '..ww....',
    '.ww...y.',
    '.ww.....',
    '.ww..y..',
    '.www....',
    '..wwwww.',
    '...www..',
  ],
  armadio: [
    'nnnnnnnn',
    'nggggggn',
    'nrnbnvnn',
    'nrrbbvvn',
    'nrrbbvvn',
    'nrnbnvnn',
    'nnnnnnnn',
    'n......n',
  ],
  cartone: [
    '..g..g..',
    '...gg...',
    'nnnnnnnn',
    'nccoocnn',
    'ncooocny',
    'nvvvvvnn',
    'nnnnnnnn',
    '.n....n.',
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
    primoColpo: it('Si comincia', 'La prima notte che si porta a casa qualcosa'),
    pieno: it('Pieno come un uovo', 'Neanche un posto libero sul mezzo della banda'),
    nessunoVisto: it(
      'Nessuno ha visto niente',
      'Chiudi una notte con almeno 500 lei senza che l’allarme arrivi a metà',
    ),
    mixtape: it('Mixtape di quartiere', 'Metti una cassetta vostra nell’autoradio'),
    termosifone: it('Termosifone in spalla', 'Stacca un termosifone dal muro e portalo via'),
    // [nome: proposta]
    pelliccia: it(
      'Grandma, It’s Cold Outside',
      'Porta in garage la pelliccia della nonna e vendila allo Zio Tolea',
    ),
    cliente: it('Cliente affezionato', 'Vendi 50 oggetti allo Zio Tolea (in tutto)'),
    cookies: it('Gimme some damn cookies', 'Compra i biscotti allo Sputnik'),
    phone: it('Pick up the phone baby', 'Ruba un telefonino a mattone'),
    homerun: it('Homerun', 'Lancia un bambino da un balcone e fallo atterrare ad almeno 50 m'),
    homerunRaro: it('Homerun raro', 'Lo stesso, con un bambino raro di una culla'),
    colpo: it('Withdrawal Without a Card', 'Porta a termine il colpo alla banca di Navi'),
    colpoMuto: it('Silent Withdrawal', 'Fai il colpo in banca senza far scattare l’allarme'),
    nessunoIndietro: it(
      'No Comrade Left Behind',
      'Fai il colpo in banca almeno in tre, e tornate tutti',
    ),
    samovar: it('Tea Is Served', 'Porta in garage il samovar d’oro della banca'),
    colpo5: it('Preferred Customer', 'Cinque colpi in banca riusciti'),
    officina: it('Room to Breathe', 'Allargate il garage: l’officina'),
    capannone: it('Moving Up in the World', 'Buttate giù il muro: il capannone'),
    furgone: it('Dead Van Walking', 'Rimettete in strada il furgone rotto di Navi'),
    salotto: it('Home Sweet Garage', 'Comprate tutti gli abbellimenti del garage'),
    bolide: it('It Was Stock, Officer', 'Montate il motore più grosso che c’è'),
    biliardo: it('Eight in the Pocket', 'Vinci una partita a biliardo contro qualcuno'),
    leggende: it('Legends of Ciocana', 'Arrivate al grado «Leggende di Ciocana»'),
    padroni: it('Kings of Moldova', 'Arrivate all’ultimo grado'),
    notti: it('Night Shift', 'Venticinque notti di lavoro'),
    armadio: it('Walk-in Wardrobe', 'Uno di voi ha comprato 15 vestiti'),
    cartone: it(
      'Saturday Morning',
      'Guarda un minuto del cartone, seduto davanti al televisore del garage',
    ),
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
    primoColpo: it('Off We Go', 'The first night you bring something home'),
    pieno: it('Packed Like Sardines', 'Not a single free seat in the gang’s ride'),
    nessunoVisto: it(
      'Nobody Saw a Thing',
      'End a night with at least 500 lei and the alarm never past half',
    ),
    mixtape: it('Neighbourhood Mixtape', 'Put one of your own tapes in the car radio'),
    termosifone: it('Radiator on the Shoulder', 'Unbolt a radiator from the wall and take it'),
    pelliccia: it(
      'Grandma, It’s Cold Outside',
      'Bring granny’s fur coat to the garage and sell it to Uncle Tolea',
    ),
    cliente: it('Loyal Customer', 'Sell 50 items to Uncle Tolea (in total)'),
    cookies: it('Gimme some damn cookies', 'Buy the biscuits at the Sputnik'),
    phone: it('Pick up the phone baby', 'Steal a brick phone'),
    homerun: it('Homerun', 'Throw a baby off a balcony and land it at least 50 m away'),
    homerunRaro: it('Rare Homerun', 'The same, with a rare baby from a cot'),
    colpo: it('Withdrawal Without a Card', 'Pull off the bank heist in Navi'),
    colpoMuto: it('Silent Withdrawal', 'Pull off the bank heist without raising the alarm'),
    nessunoIndietro: it(
      'No Comrade Left Behind',
      'Pull off the heist with at least three, and all come back',
    ),
    samovar: it('Tea Is Served', 'Bring the bank’s golden samovar to the garage'),
    colpo5: it('Preferred Customer', 'Five successful bank heists'),
    officina: it('Room to Breathe', 'Make the garage bigger: the workshop'),
    capannone: it('Moving Up in the World', 'Knock the wall down: the warehouse'),
    furgone: it('Dead Van Walking', 'Get the broken van from Navi back on the road'),
    salotto: it('Home Sweet Garage', 'Buy every decoration for the garage'),
    bolide: it('It Was Stock, Officer', 'Fit the biggest engine there is'),
    biliardo: it('Eight in the Pocket', 'Win a game of billiards against someone'),
    leggende: it('Legends of Ciocana', 'Reach the rank “Legends of Ciocana”'),
    padroni: it('Kings of Moldova', 'Reach the last rank'),
    notti: it('Night Shift', 'Twenty-five nights at work'),
    armadio: it('Walk-in Wardrobe', 'One of you has bought 15 pieces of clothing'),
    cartone: it(
      'Saturday Morning',
      'Watch a minute of the cartoon, sitting in front of the garage TV',
    ),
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
    primoColpo: it('Empezamos', 'La primera noche que se lleva algo a casa'),
    pieno: it('Como sardinas en lata', 'Ni una plaza libre en el vehículo de la banda'),
    nessunoVisto: it(
      'Nadie ha visto nada',
      'Acaba una noche con al menos 500 lei y la alarma siempre por debajo de la mitad',
    ),
    mixtape: it('Mixtape de barrio', 'Pon una cinta vuestra en la radio del coche'),
    termosifone: it('Radiador al hombro', 'Arranca un radiador de la pared y llévatelo'),
    pelliccia: it(
      'Grandma, It’s Cold Outside',
      'Lleva al garaje el abrigo de piel de la abuela y véndeselo al tío Tolea',
    ),
    cliente: it('Cliente fiel', 'Vende 50 objetos al tío Tolea (en total)'),
    cookies: it('Gimme some damn cookies', 'Compra las galletas en el Sputnik'),
    phone: it('Pick up the phone baby', 'Roba un móvil ladrillo'),
    homerun: it('Homerun', 'Lanza a un bebé por un balcón y que caiga al menos a 50 m'),
    homerunRaro: it('Homerun raro', 'Lo mismo, con un bebé raro de una cuna'),
    colpo: it('Withdrawal Without a Card', 'Lleva a cabo el golpe al banco de Navi'),
    colpoMuto: it('Silent Withdrawal', 'Da el golpe al banco sin que salte la alarma'),
    nessunoIndietro: it(
      'No Comrade Left Behind',
      'Dad el golpe al menos entre tres, y volved todos',
    ),
    samovar: it('Tea Is Served', 'Lleva al garaje el samovar de oro del banco'),
    colpo5: it('Preferred Customer', 'Cinco golpes al banco conseguidos'),
    officina: it('Room to Breathe', 'Ampliad el garaje: el taller'),
    capannone: it('Moving Up in the World', 'Tirad el muro: la nave'),
    furgone: it('Dead Van Walking', 'Volved a poner en marcha la furgoneta rota de Navi'),
    salotto: it('Home Sweet Garage', 'Comprad todos los adornos del garaje'),
    bolide: it('It Was Stock, Officer', 'Montad el motor más grande que haya'),
    biliardo: it('Eight in the Pocket', 'Gana una partida de billar contra alguien'),
    leggende: it('Legends of Ciocana', 'Llegad al rango «Leyendas de Ciocana»'),
    padroni: it('Kings of Moldova', 'Llegad al último rango'),
    notti: it('Night Shift', 'Veinticinco noches de trabajo'),
    armadio: it('Walk-in Wardrobe', 'Uno de vosotros ha comprado 15 prendas'),
    cartone: it(
      'Saturday Morning',
      'Mira un minuto de los dibujos, en el sofá o el sillón frente a la tele del garaje',
    ),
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
      group: HOW[id][0],
      medal: HOW[id][1],
      goal: HOW[id][2],
    };
  return out;
})();

/** in che ordine stanno in bacheca, a capitoli (e quale bit sono nel modello) */
export const TROPHY_IDS = Object.keys(HOW) as TrophyId[];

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
