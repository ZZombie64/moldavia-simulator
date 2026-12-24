import { nightSeed, type SecretKind, type TrapKind } from './items';
import type { GangState, Outfit, Role } from './index';
import { tl } from './lang';

// La progressione: il grado della banda (quanto ha rubato in tutto) e la roba di ognuno, comprata
// all'armadio del garage coi soldi della cassa comune. Prezzi e gradi: [proposta].

/** gradi della banda: si sale col totale rubato, non coi soldi in cassa */
export const RANKS = [
  tl({ name: 'Ladruncoli', at: 0 }, { name: 'Petty thieves' }),
  tl({ name: 'Topi d’appartamento', at: 500 }, { name: 'Flat rats' }),
  tl({ name: 'Banda di quartiere', at: 1800 }, { name: 'Neighbourhood gang' }),
  tl({ name: 'Pezzi da novanta', at: 4500 }, { name: 'Big shots' }),
  tl({ name: 'Leggende di Ciocana', at: 10000 }, { name: 'Legends of Ciocana' }),
] as const;
export function rankOf(gang: { earned?: number }) {
  const e = gang.earned ?? 0;
  let r = 0;
  while (r + 1 < RANKS.length && e >= RANKS[r + 1]!.at) r++;
  return r;
}

/** Il seme della prossima notte della banda (lo stesso per server, mappa e soffiate): grado e case coi sigilli. */
export const gangSeed = (citySeed: number, gang: Pick<GangState, 'nights' | 'earned' | 'sealed'>) =>
  nightSeed(citySeed, gang.nights, rankOf(gang), Object.keys(gang.sealed ?? {}).length);

// ---- attrezzi ----

export type ToolId =
  'pinze' | 'piede' | 'chiave' | 'salame' | 'scotch' | 'tagliavetro' | 'stetoscopio';
export const TOOLS: Record<ToolId, { name: string; desc: string; price: number; rank: number }> = {
  pinze: tl(
    { name: 'Pinze', desc: 'Disarmi fili, corrente, tagliole e mine', price: 75, rank: 0 },
    { name: 'Pliers', desc: 'Disarm wires, live current, bear traps and mines' },
  ),
  piede: tl(
    {
      name: 'Piede di porco',
      desc: 'Forzi i bauli; porte blindate più in fretta',
      price: 110,
      rank: 0,
    },
    { name: 'Crowbar', desc: 'Force chests open; armoured doors go faster' },
  ),
  chiave: tl(
    { name: 'Chiave a tubo', desc: 'Smonti i tubi di rame', price: 90, rank: 0 },
    { name: 'Pipe wrench', desc: 'Strip copper pipes' },
  ),
  salame: tl(
    { name: 'Salame', desc: 'I cani smettono di odiarti, quasi subito', price: 60, rank: 0 },
    { name: 'Salami', desc: 'Dogs stop hating you, almost at once' },
  ),
  scotch: tl(
    {
      name: 'Scotch da pacchi',
      desc: 'Leghi chi è a terra o con le mani in alto',
      price: 80,
      rank: 0,
    },
    { name: 'Packing tape', desc: 'Tie up whoever is on the floor or has their hands up' },
  ),
  tagliavetro: tl(
    { name: 'Tagliavetro', desc: 'Apri le vetrine in silenzio', price: 225, rank: 1 },
    { name: 'Glass cutter', desc: 'Open display cabinets quietly' },
  ),
  stetoscopio: tl(
    { name: 'Stetoscopio', desc: 'Apri le casseforti', price: 525, rank: 2 },
    { name: 'Stethoscope', desc: 'Open safes' },
  ),
};
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];

// ---- roba di ognuno ----

export interface Gear {
  /** livelli comprati, vedi GEAR_LEVELS */
  borse: number;
  cintura: number;
  suole: number;
  /** doppietta a canne mozze (la usa solo l'Armato) */
  fucile: boolean;
  /** l'arma scelta all'armadio per la notte (fra quelle che ha); senza, la pistola a piombini */
  arma?: Weapon;
  /** armi comprate da Prigozhin (i piombini ce li hanno tutti) */
  armi?: Weapon[];
  /** potenziamenti del ruolo comprati da Prigozhin (BOOSTS) */
  boosts?: BoostId[];
  tools: ToolId[];
  /** attrezzi portati alla cintura stanotte (pochi posti) */
  equip: ToolId[];
  /** vestiti comprati, "pezzo:indice" */
  clothes: string[];
}
export const NO_GEAR: Gear = {
  borse: 0,
  cintura: 0,
  suole: 0,
  fucile: false,
  tools: [],
  equip: [],
  clothes: [],
};
export const gearOf = (gang: { gear?: GangState['gear'] }, id: string): Gear => ({
  ...NO_GEAR,
  ...gang.gear?.[id],
});

/**
 * Le armi che hai (Phil, 16 dicembre): la pistola a piombini sempre, gratis; quelle comprate da Prigozhin restano
 * tue e si sceglie all'armadio quale portare. Contano anche quelle comprate prima (fucile, o arma dei giorni in cui
 * l'arma comprata sostituiva l'altra).
 */
export function weaponsOf(g: Gear): Weapon[] {
  const has = (w: Weapon) => g.armi?.includes(w) || g.arma === w;
  return (['piombini', 'pistola', 'fucile'] as const).filter(
    (w) => w === 'piombini' || has(w) || (w === 'fucile' && g.fucile),
  );
}
/** l'arma che l'Armato si porta stanotte: una sola, quella scelta all'armadio; di base la pistola a piombini */
export const weaponOf = (g: Gear): Weapon =>
  g.arma && weaponsOf(g).includes(g.arma) ? g.arma : 'piombini';

/** posti alla cintura */
export const toolSlots = (g: Gear) => 2 + g.cintura;

interface Level {
  name: string;
  desc: string;
  price: number;
  rank: number;
}
export type GearLine = 'borse' | 'cintura' | 'suole';
export const GEAR_LEVELS: Record<GearLine, Level[]> = {
  borse: [
    tl(
      { name: 'Sacco di plastica', desc: 'La prima borsa, oltre alle tasche', price: 100, rank: 0 },
      { name: 'Plastic bag', desc: 'Your first bag, on top of your pockets' },
    ),
    tl(
      { name: 'Borsone a quadri', desc: 'Enorme, al posto del sacco', price: 400, rank: 1 },
      { name: 'Checked holdall', desc: 'Huge, replaces the plastic bag' },
    ),
    tl(
      { name: 'Secondo sacchetto', desc: 'In più, nell’altra mano', price: 750, rank: 2 },
      { name: 'Second bag', desc: 'Extra, in the other hand' },
    ),
    tl(
      {
        name: 'Carrello della spesa',
        desc: 'In più. Cigola, ma tiene tutto',
        price: 1400,
        rank: 3,
      },
      { name: 'Shopping trolley', desc: 'Extra. It squeaks, but it holds everything' },
    ),
  ],
  cintura: [
    tl(
      { name: 'Marsupio', desc: 'Un attrezzo in più (3)', price: 160, rank: 0 },
      { name: 'Bum bag', desc: 'One more tool (3)' },
    ),
    tl(
      { name: 'Cintura da idraulico', desc: 'Un altro ancora (4)', price: 560, rank: 2 },
      { name: 'Plumber’s belt', desc: 'Yet another one (4)' },
    ),
  ],
  suole: [
    tl(
      { name: 'Suole di gomma', desc: 'Passi più silenziosi', price: 190, rank: 0 },
      { name: 'Rubber soles', desc: 'Quieter steps' },
    ),
    tl(
      { name: 'Suole di feltro', desc: 'Ancora più silenziosi', price: 475, rank: 1 },
      { name: 'Felt soles', desc: 'Even quieter' },
    ),
    tl(
      { name: 'Pantofole della nonna', desc: 'Come un gatto', price: 1000, rank: 3 },
      { name: 'Granny’s slippers', desc: 'Like a cat' },
    ),
  ],
};
export const SHOTGUN = tl(
  {
    name: 'Doppietta a canne mozze',
    desc: 'Solo per l’Armato: 6 cartucce, chi la prende vola',
    price: 900,
    rank: 1,
  },
  {
    name: 'Sawn-off shotgun',
    desc: 'Gunman only: 6 shells, whoever gets hit goes flying',
  },
);

/**
 * La rivoltella (id 'pistola') si vende da Prigozhin (Davide, 16 dicembre). Arma ce n'è una sola: quella che compri
 * prende il posto di quella che hai (all'inizio la pistola a piombini, gratis).
 */
export const PISTOL = tl(
  {
    name: 'Rivoltella',
    desc: 'Solo per l’Armato: 5 colpi a notte, ed è vera',
    price: 250,
    rank: 0,
  },
  {
    name: 'Revolver',
    desc: 'Gunman only: 5 rounds a night, and it’s real',
  },
);

/** la pistola a piombini (Davide, 16 dicembre): l'arma di base dell'Armato, gratis; si ricompra da Prigozhin */
/**
 * I potenziamenti del ruolo, da Prigozhin (deciso da Phil, 16 dicembre): le abilità di base del Forte e dello
 * Scassinatore sono peggiori, e coi potenziamenti tornano buone; l'Armato (le armi si comprano a parte, i colpi si
 * ricaricano da soli ogni notte) può far sparare e ricaricare più in fretta quelle che ha. Fred ha il motore
 * da corsa per il motorino (22 dicembre), l'Autista non ne ha. Si comprano una volta e restano.
 */
export const BOOST_IDS = [
  'steroidi',
  'steroidi2',
  'kitScasso',
  'kitScasso2',
  'grilletto',
  'silenziatore',
  'motore70',
] as const;
export type BoostId = (typeof BOOST_IDS)[number];
export const BOOSTS: Record<
  BoostId,
  {
    role: Role;
    name: string;
    desc: string;
    price: number;
    rank: number;
    /** il secondo livello si compra solo dopo il primo (Phil, 16 dicembre) */
    needs?: BoostId;
  }
> = {
  steroidi: tl(
    {
      role: 'forte' as Role,
      name: 'Steroidi',
      desc: 'Solo per il Forte: dopo un lancio riprende fiato in 30 secondi invece di 40',
      price: 300,
      rank: 0,
    },
    {
      name: 'Steroids',
      desc: 'Muscle only: after a throw he gets his breath back in 30 seconds instead of 40',
    },
  ),
  steroidi2: tl(
    {
      role: 'forte' as Role,
      name: 'Steroidi da cavallo',
      desc: 'Solo per il Forte, dopo gli steroidi: riprende fiato in 15 secondi',
      price: 700,
      rank: 0,
      needs: 'steroidi' as BoostId,
    },
    {
      name: 'Horse steroids',
      desc: 'Muscle only, after the steroids: he gets his breath back in 15 seconds',
    },
  ),
  kitScasso: tl(
    {
      role: 'scassinatore' as Role,
      name: 'Attrezzi da scasso dell’esercito',
      desc: 'Solo per lo Scassinatore: serrature, cassetti e trappole veloci e silenziosi come una volta',
      price: 300,
      rank: 0,
    },
    {
      name: 'Army breaking-in kit',
      desc: 'Lockpicker only: locks, drawers and traps as fast and quiet as they used to be',
    },
  ),
  kitScasso2: tl(
    {
      role: 'scassinatore' as Role,
      name: 'Grimaldelli dei servizi segreti',
      desc: 'Solo per lo Scassinatore, dopo gli attrezzi dell’esercito: serrature, cassetti e trappole ancora più veloci e quasi muti',
      price: 700,
      rank: 0,
      needs: 'kitScasso' as BoostId,
    },
    {
      name: 'Secret-service picks',
      desc: 'Lockpicker only, after the army kit: locks, drawers and traps even faster and almost silent',
    },
  ),
  grilletto: tl(
    {
      role: 'armato' as Role,
      name: 'Grilletto limato',
      desc: 'Solo per l’Armato: tutte le sue armi sparano e si ricaricano in metà tempo',
      price: 300,
      rank: 0,
    },
    {
      name: 'Filed trigger',
      desc: 'Gunman only: all his weapons fire and reload in half the time',
    },
  ),
  silenziatore: tl(
    {
      role: 'armato' as Role,
      name: 'Silenziatore fatto in casa',
      desc: 'Solo per l’Armato, dopo il grilletto limato: tutte le sue armi fanno il 20% di rumore in meno',
      price: 500,
      rank: 0,
      needs: 'grilletto' as BoostId,
    },
    {
      name: 'Homemade silencer',
      desc: 'Gunman only, after the filed trigger: all his weapons make 20% less noise',
    },
  ),
  motore70: tl(
    {
      role: 'fred' as Role,
      name: 'Motore 70cc da corsa',
      desc: 'Solo per Fred: motore «Galossi» e marmitta a espansione per il motorino. Va un po’ più forte, con SHIFT e il gas impenna, con SHIFT e il freno fa gli stoppini. Il libretto dice ancora 50',
      price: 600,
      rank: 0,
    },
    {
      name: '70cc racing engine',
      desc: 'Fred only: “Galossi” engine and expansion exhaust for the scooter. A bit faster, SHIFT and throttle for wheelies, SHIFT and brake for stoppies. The papers still say 50',
    },
  ),
};
/** il rumore delle armi dell'Armato: -20% col silenziatore fatto in casa (Phil, 16 dicembre) */
export const gunLoud = (g: Gear) => (hasBoost(g, 'silenziatore') ? 0.8 : 1);
/** quanto aspetta l'Armato fra un colpo e l'altro, e per ricaricare: metà col grilletto limato */
/** quanto si sentono i passi con le suole comprate */
export const soleNoise = (level: number) => [1, 0.6, 0.4, 0.25][level] ?? 1;
export const gunPace = (g: Gear) => (hasBoost(g, 'grilletto') ? 0.5 : 1);
export const hasBoost = (g: Gear, id: BoostId) => !!g.boosts?.includes(id);
/** dopo un lancio il Forte riprende fiato: 40 s (Phil, 16 dicembre; prima 60), 30 con gli steroidi, 15 con quelli da cavallo (ms) */
export const liftRestMs = (g: Gear) =>
  hasBoost(g, 'steroidi2') ? 15000 : hasBoost(g, 'steroidi') ? 30000 : 40000;
/**
 * lo Scassinatore senza gli attrezzi dell'esercito: un po' più lento e rumoroso di prima (1 = come gli altri).
 * Coi suoi attrezzi: serrature ×0,45, cassetti 0,9 s, trappole ×0,7, rumore della porta 1,2 (i numeri di prima).
 */
export const picker = (g: Gear) =>
  hasBoost(g, 'kitScasso2')
    ? { lock: 0.3, drawer: 0.6, disarm: 0.5, noise: 0.6 }
    : hasBoost(g, 'kitScasso')
      ? { lock: 0.45, drawer: 0.9, disarm: 0.7, noise: 1.2 }
      : { lock: 0.65, drawer: 1.1, disarm: 0.85, noise: 2.2 };

export const BB_GUN = tl(
  {
    name: 'Pistola a piombini',
    desc: 'Ce l’hai sempre: 4 colpi, uccide solo i cani, le persone urlano. Chi ti vede sparare capisce che è finta',
    price: 100,
    rank: 0,
  },
  {
    name: 'BB pistol',
    desc: 'Always yours: 4 rounds, kills only dogs, people just scream. Whoever sees you shoot knows it’s fake',
  },
);

// ---- vestiti ----

type Choice = {
  name: string;
  color?: [number, number, number];
  price: number;
  /** giacca: la forma (pezzo Giacca_<forma> del pupazzo, «nessuna» = senza giacca); maglietta: la stampa */
  shape?: 'tuta' | 'pelle' | 'bomber' | 'cappotto' | 'navi' | 'nessuna' | 'bundita' | 'abito';
  print?: 'stella' | 'scritta' | 'righe' | 'ricamo' | 'cravatta';
  /** pantaloni: cosa c'è sopra (Pantaloni_<sopra>); scarpe: il pezzo al posto di quelle da ginnastica (Scarpe_<sopra>) */
  piece?: 'righe' | 'gessato' | 'punta' | 'stivali';
};
/**
 * cosa c'è nell'armadio; prezzo 0 = ce l'hai già. La giacca 0 è del colore del ruolo. Gli indici non si
 * spostano (le cose comprate sono «pezzo:indice»): le cose nuove vanno in fondo. Prezzi nuovi: [deciso da Phil]
 */
export const OUTFIT: Record<keyof Outfit, Choice[]> = {
  hat: [
    tl({ name: 'Berretto di lana', price: 0 }, { name: 'Wool beanie' }),
    tl({ name: 'Coppola', price: 60 }, { name: 'Flat cap' }),
    tl({ name: 'Colbacco', price: 140 }, { name: 'Fur hat' }),
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }),
    tl({ name: 'Cappellino con la visiera', price: 50 }, { name: 'Baseball cap' }),
    tl({ name: 'Cappello di feltro', price: 180 }, { name: 'Felt hat' }),
    tl({ name: 'Bandana a pois', price: 40 }, { name: 'Polka-dot bandana' }),
    tl({ name: 'Basco', price: 70 }, { name: 'Beret' }),
    tl({ name: 'Cappello da pescatore', price: 50 }, { name: 'Bucket hat' }),
    tl({ name: 'Bandana moldava', price: 60 }, { name: 'Moldovan flag bandana' }),
    // da qui, in ogni pezzo, i due capi delle nozze (Phil, 22 dicembre); prezzi [proposta]
    tl({ name: 'Cușma di agnello', price: 160 }, { name: 'Lambskin cușma' }),
    tl({ name: 'Cappello di paglia', price: 60 }, { name: 'Straw hat' }),
  ],
  jacket: [
    tl({ name: 'Colore del ruolo', price: 0 }, { name: 'Role colour' }),
    tl({ name: 'Bianca', color: [0.85, 0.85, 0.82], price: 50 }, { name: 'White' }),
    tl({ name: 'Nera', color: [0.1, 0.1, 0.12], price: 50 }, { name: 'Black' }),
    tl({ name: 'Viola', color: [0.35, 0.15, 0.45], price: 90 }, { name: 'Purple' }),
    tl({ name: 'Azzurra', color: [0.3, 0.55, 0.75], price: 50 }, { name: 'Light blue' }),
    tl({ name: 'Verde acido', color: [0.45, 0.65, 0.15], price: 90 }, { name: 'Acid green' }),
    tl(
      { name: 'Giacca di pelle nera', color: [0.09, 0.08, 0.08], price: 320, shape: 'pelle' },
      { name: 'Black leather jacket' },
    ),
    tl(
      { name: 'Giacca di pelle marrone', color: [0.36, 0.2, 0.11], price: 320, shape: 'pelle' },
      { name: 'Brown leather jacket' },
    ),
    tl(
      { name: 'Bomber verde', color: [0.26, 0.31, 0.18], price: 220, shape: 'bomber' },
      { name: 'Green bomber' },
    ),
    tl(
      { name: 'Bomber nero', color: [0.11, 0.11, 0.13], price: 220, shape: 'bomber' },
      { name: 'Black bomber' },
    ),
    tl(
      { name: 'Cappotto lungo grigio', color: [0.36, 0.36, 0.38], price: 380, shape: 'cappotto' },
      { name: 'Long grey coat' },
    ),
    tl(
      { name: 'Cappotto color cammello', color: [0.62, 0.48, 0.3], price: 420, shape: 'cappotto' },
      { name: 'Camel coat' },
    ),
    tl(
      { name: 'Giacca NAVI MOLDAVIA', color: [0.08, 0.12, 0.35], price: 1500, shape: 'navi' },
      { name: 'NAVI MOLDAVIA jacket' },
    ),
    tl({ name: 'Senza giacca', price: 0, shape: 'nessuna' }, { name: 'No jacket' }),
    tl(
      { name: 'Bundiță ricamata', color: [0.88, 0.81, 0.66], price: 280, shape: 'bundita' },
      { name: 'Embroidered bundiță' },
    ),
    tl(
      { name: 'Giacca dell’abito buono', color: [0.13, 0.15, 0.27], price: 450, shape: 'abito' },
      { name: 'Best suit jacket' },
    ),
  ],
  pants: [
    { name: 'Jeans', color: [0.22, 0.3, 0.48], price: 0 },
    tl(
      { name: 'Pantaloni della tuta', color: [0.13, 0.13, 0.16], price: 30 },
      { name: 'Tracksuit bottoms' },
    ),
    tl(
      { name: 'Velluto marrone', color: [0.42, 0.3, 0.18], price: 45 },
      { name: 'Brown corduroy' },
    ),
    tl({ name: 'Jeans chiari', color: [0.5, 0.6, 0.75], price: 40 }, { name: 'Light jeans' }),
    tl(
      { name: 'Tuta a tre righe', color: [0.1, 0.2, 0.5], price: 70, piece: 'righe' },
      { name: 'Three-stripe tracksuit bottoms' },
    ),
    tl(
      { name: 'Gessato con la piega', color: [0.15, 0.15, 0.2], price: 140, piece: 'gessato' },
      { name: 'Pinstripe suit trousers' },
    ),
  ],
  shoes: [
    tl(
      { name: 'Da ginnastica bianche', color: [0.86, 0.84, 0.78], price: 0 },
      { name: 'White trainers' },
    ),
    tl({ name: 'Nere', color: [0.12, 0.11, 0.1], price: 40 }, { name: 'Black' }),
    tl({ name: 'Rosse', color: [0.7, 0.15, 0.12], price: 70 }, { name: 'Red' }),
    tl(
      { name: 'A punta, di vernice', color: [0.07, 0.065, 0.075], price: 180, piece: 'punta' },
      { name: 'Pointed patent shoes' },
    ),
    tl(
      { name: 'Stivali di cuoio', color: [0.3, 0.17, 0.09], price: 150, piece: 'stivali' },
      { name: 'Leather boots' },
    ),
  ],
  extra: [
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }),
    tl({ name: 'Baffoni', price: 40 }, { name: 'Big moustache' }),
    tl({ name: 'Occhiali da sole', price: 80 }, { name: 'Sunglasses' }),
    tl({ name: 'Catena d’oro', price: 250 }, { name: 'Gold chain' }),
    tl({ name: 'Sigaretta', price: 20 }, { name: 'Cigarette' }),
    tl({ name: 'Occhiali tondi', price: 60 }, { name: 'Round glasses' }),
    tl({ name: 'Occhiali a goccia dorati', price: 150 }, { name: 'Gold aviators' }),
    tl({ name: 'Garofano all’occhiello', price: 30 }, { name: 'Buttonhole carnation' }),
    tl({ name: 'Barbone da pope', price: 60 }, { name: 'Priest’s beard' }),
  ],
  // la maglietta sotto la giacca, al posto della canottiera
  shirt: [
    tl({ name: 'Canottiera a righe', price: 0 }, { name: 'Striped vest' }),
    tl({ name: 'Maglietta bianca', color: [0.9, 0.9, 0.88], price: 30 }, { name: 'White T-shirt' }),
    tl({ name: 'Maglietta nera', color: [0.12, 0.12, 0.13], price: 30 }, { name: 'Black T-shirt' }),
    tl({ name: 'Maglietta rossa', color: [0.7, 0.13, 0.12], price: 40 }, { name: 'Red T-shirt' }),
    tl(
      { name: 'Bianca con la stella', color: [0.9, 0.9, 0.88], price: 70, print: 'stella' },
      { name: 'White, with a star' },
    ),
    tl(
      { name: 'Rossa con la stella', color: [0.7, 0.13, 0.12], price: 70, print: 'stella' },
      { name: 'Red, with a star' },
    ),
    tl(
      { name: 'Bianca «CHISINAU 96»', color: [0.9, 0.9, 0.88], price: 90, print: 'scritta' },
      { name: 'White «CHISINAU 96»' },
    ),
    tl(
      { name: 'A righe da marinaio', color: [0.9, 0.9, 0.88], price: 60, print: 'righe' },
      { name: 'Sailor stripes' },
    ),
    tl(
      { name: 'Camicia ricamata', color: [0.94, 0.92, 0.86], price: 120, print: 'ricamo' },
      { name: 'Embroidered shirt' },
    ),
    tl(
      { name: 'Camicia con la cravatta', color: [0.9, 0.9, 0.88], price: 90, print: 'cravatta' },
      { name: 'Shirt and tie' },
    ),
  ],
  neck: [
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }),
    tl({ name: 'Cuffie del walkman', price: 90 }, { name: 'Walkman headphones' }),
    tl({ name: 'Sciarpa a righe', price: 50 }, { name: 'Striped scarf' }),
    tl({ name: 'Borsello a tracolla', price: 120 }, { name: 'Shoulder pouch' }),
    tl({ name: 'Prosop dei testimoni', price: 60 }, { name: 'Best man’s prosop' }),
    tl({ name: 'Collana di covrigi', price: 40 }, { name: 'Covrigi necklace' }),
  ],
  hands: [
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }),
    tl({ name: 'Orologio d’oro', price: 300 }, { name: 'Gold watch' }),
    tl({ name: 'Anelli d’oro', price: 200 }, { name: 'Gold rings' }),
    tl({ name: 'Guanti di pelle', price: 70 }, { name: 'Leather gloves' }),
    tl({ name: 'Orologio e anelli', price: 450 }, { name: 'Watch and rings' }),
    tl({ name: 'Bracciale d’oro', price: 350 }, { name: 'Gold bracelet' }),
    tl({ name: 'Manopole di lana', price: 50 }, { name: 'Woollen gloves' }),
  ],
};
/** i pezzi aggiunti dopo: nei dati vecchi mancano, e valgono 0 */
const OPTIONAL = { shirt: 1, neck: 1, hands: 1 };
export const isOutfit = (o: unknown): o is Outfit =>
  !!o &&
  typeof o === 'object' &&
  (Object.keys(OUTFIT) as (keyof Outfit)[]).every((k) => {
    const v = (o as Record<string, unknown>)[k] ?? (k in OPTIONAL ? 0 : undefined);
    return Number.isInteger(v) && (v as number) >= 0 && (v as number) < OUTFIT[k].length;
  });
export const ownsCloth = (g: Gear, part: keyof Outfit, i: number) =>
  OUTFIT[part][i]?.price === 0 || g.clothes.includes(`${part}:${i}`);

// ---- comprare ----

export interface Offer extends Level {
  owned: boolean;
}
/**
 * Cosa si può comprare all'armadio, per nome: 'borse' | 'cintura' | 'suole' (il livello dopo),
 * 'fucile' | 'pistola' (da Prigozhin), 'tool:<attrezzo>', 'vest:<pezzo>:<indice>'. null se non esiste.
 */
export function offerOf(g: Gear, id: string): Offer | null {
  const [kind, a, b] = id.split(':');
  if (kind === 'borse' || kind === 'cintura' || kind === 'suole') {
    const list = GEAR_LEVELS[kind];
    const next = list[g[kind]];
    return next ? { ...next, owned: false } : { ...list[list.length - 1]!, owned: true };
  }
  // le armi comprate restano tue (Phil, 16 dicembre)
  if (kind === 'fucile') return { ...SHOTGUN, owned: weaponsOf(g).includes('fucile') };
  if (kind === 'pistola') return { ...PISTOL, owned: weaponsOf(g).includes('pistola') };
  if (kind === 'piombini') return { ...BB_GUN, owned: true };
  if (kind === 'boost' && (BOOST_IDS as readonly string[]).includes(a!)) {
    const b = BOOSTS[a as BoostId];
    return {
      name: b.name,
      desc: b.desc,
      price: b.price,
      rank: b.rank,
      owned: hasBoost(g, a as BoostId),
    };
  }
  if (kind === 'tool') {
    const t = TOOL_IDS.includes(a as ToolId) ? TOOLS[a as ToolId] : null;
    return t && { ...t, owned: g.tools.includes(a as ToolId) };
  }
  if (kind === 'vest' && a && Object.hasOwn(OUTFIT, a)) {
    const part = a as keyof Outfit;
    const c = OUTFIT[part][Number(b)];
    return c
      ? { name: c.name, desc: '', price: c.price, rank: 0, owned: ownsCloth(g, part, Number(b)) }
      : null;
  }
  return null;
}
/** la roba dopo l'acquisto (l'offerta va già controllata) */
export function withOffer(g: Gear, id: string): Gear {
  const [kind, a, b] = id.split(':');
  if (kind === 'borse' || kind === 'cintura' || kind === 'suole')
    return { ...g, [kind]: g[kind] + 1 };
  // l'arma comprata si aggiunge alle altre; quale portare si sceglie all'armadio (si parte coi piombini)
  if (kind === 'fucile' || kind === 'pistola' || kind === 'piombini') {
    const armi: Weapon[] = weaponsOf(g).filter((w) => w !== 'piombini');
    return { ...g, armi: armi.includes(kind) || kind === 'piombini' ? armi : [...armi, kind] };
  }
  if (kind === 'boost') return { ...g, boosts: [...(g.boosts ?? []), a as BoostId] };
  if (kind === 'tool') {
    const t = a as ToolId;
    // se c'è posto va subito alla cintura
    const equip = g.equip.length < toolSlots(g) ? [...g.equip, t] : g.equip;
    return { ...g, tools: [...g.tools, t], equip };
  }
  return { ...g, clothes: [...g.clothes, `${a}:${b}`] };
}

// ---- chi può fare cosa ----

export const SECRETS: Record<
  SecretKind,
  { name: string; tool: ToolId; role: Role; verb: string; time: number; noise: number }
> = {
  cassaforte: tl(
    {
      name: 'Cassaforte',
      tool: 'stetoscopio',
      role: 'scassinatore',
      verb: 'apri la cassaforte',
      time: 8,
      noise: 0.5,
    },
    { name: 'Safe', verb: 'open the safe' },
  ),
  baule: tl(
    {
      name: 'Baule col lucchetto',
      tool: 'piede',
      role: 'forte',
      verb: 'forza il baule',
      time: 3,
      noise: 3.5,
    },
    { name: 'Padlocked chest', verb: 'force the chest' },
  ),
  vetrina: tl(
    {
      name: 'Vetrina chiusa',
      tool: 'tagliavetro',
      role: 'fred',
      verb: 'apri la vetrina',
      time: 4,
      noise: 0.6,
    },
    { name: 'Locked display cabinet', verb: 'open the cabinet' },
  ),
  tubi: tl(
    {
      name: 'Tubi di rame',
      tool: 'chiave',
      role: 'autista',
      verb: 'smonta i tubi',
      time: 5,
      noise: 1.8,
    },
    { name: 'Copper pipes', verb: 'strip the pipes' },
  ),
};
/**
 * I termosifoni di ghisa (bottino `termosifone`) si staccano dal muro come i tubi di rame: con la chiave a
 * tubo alla cintura o da autista, tenendo E qualche secondo, con un po' di rumore [deciso da Phil; tempi: proposta]
 */
export const RADIATOR = {
  tool: 'chiave' as ToolId,
  role: 'autista' as Role,
  time: 3.5,
  noise: 1.6,
};
export const canUnbolt = (role: Role | null, g: Gear) =>
  role === RADIATOR.role || g.equip.includes(RADIATOR.tool);
export const canOpen = (role: Role | null, g: Gear, s: SecretKind) =>
  role === SECRETS[s].role || g.equip.includes(SECRETS[s].tool);

/** come si leva di mezzo una trappola: a mani nude, con un attrezzo, o per niente */
export const DISARM: Partial<Record<TrapKind, ToolId | 'mani'>> = {
  bottiglie: 'mani',
  barattoli: 'pinze',
  topi: 'pinze',
  corrente: 'pinze',
  tagliola: 'pinze',
  mina: 'pinze',
  cane: 'salame',
};
export function canDisarm(role: Role | null, g: Gear, t: TrapKind) {
  const need = DISARM[t];
  if (!need) return false;
  if (need === 'mani' || g.equip.includes(need)) return true;
  // lo Scassinatore le disarma tutte a mani nude; i cani vogliono bene a Fred
  return t === 'cane' ? role === 'fred' : role === 'scassinatore';
}

// ---- armi ----

export type Weapon = 'pistola' | 'fucile' | 'piombini' | HeistWeapon;
/** le 9mm del colpo in banca (heist.ts): fuori dalla missione non esistono */
export type HeistWeapon = 'pistola9' | 'mitra9';
export const isHeistWeapon = (w: unknown): w is HeistWeapon => w === 'pistola9' || w === 'mitra9';
/** alarm: quanto sale la barra dei vicini a ogni colpo (a ALARM_CALL, 60, chiamano) */
export const WEAPONS: Record<
  Weapon,
  {
    name: string;
    ammo: number;
    clip: number;
    reload: number;
    range: number;
    alarm: number;
    push: number;
    spread: number;
  }
> = {
  pistola: tl(
    {
      name: 'Rivoltella',
      ammo: 5,
      clip: 5,
      reload: 0,
      range: 40,
      alarm: 26,
      push: 6,
      spread: 0,
    },
    { name: 'Revolver' },
  ),
  // due canne, poi si ricarica; i pallini si aprono: da vicino prende tutto, da lontano niente
  fucile: tl(
    {
      name: 'Canne mozze',
      ammo: 6,
      clip: 2,
      reload: 1.7,
      range: 16,
      alarm: 42,
      push: 13,
      spread: 0.13,
    },
    { name: 'Sawn-off' },
  ),
  // la pistola a piombini (Davide, 16 dicembre): fa «pof», uccide solo i cani; le persone urlano e basta
  piombini: tl(
    {
      name: 'Pistola a piombini',
      ammo: 4,
      clip: 4,
      reload: 0,
      range: 22,
      alarm: 6, // un po' più rumorosa (Phil, 16 dicembre; prima 0,9): 4 colpi di fila non fanno ancora gridare
      push: 1.5,
      spread: 0,
    },
    { name: 'BB pistol' },
  ),
  // il colpo in banca: 9mm per tutti, la mitraglietta all'Armato. ammo è tutto quello che si ha addosso
  // (Phil, 24 dicembre: 120 e 250; prima 90 e 210)
  pistola9: tl(
    {
      name: 'Pistola 9mm',
      ammo: 120,
      clip: 15,
      reload: 1.5,
      range: 45,
      alarm: 0,
      push: 5,
      spread: 0,
    },
    { name: '9mm pistol' },
  ),
  mitra9: tl(
    {
      name: 'Mitraglietta 9mm',
      ammo: 250,
      clip: 30,
      reload: 2,
      range: 40,
      alarm: 0,
      push: 4,
      spread: 0.004,
    },
    { name: '9mm submachine gun' },
  ),
};
