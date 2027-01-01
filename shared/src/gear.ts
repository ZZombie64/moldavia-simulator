import { nightSeed, type SecretKind, type TrapKind } from './items';
import type { GangState, Outfit, Role } from './index';
import type { GarageLevel } from './garage';
import type { Lock } from './locks';
import type { TrophyId } from './trophies';
import { tl } from './lang';

// La progressione: il grado della banda (quanto ha rubato in tutto) e la roba di ognuno, comprata
// all'armadio del garage coi soldi della cassa comune. Prezzi e gradi: [proposta].

/** gradi della banda: si sale col totale rubato, non coi soldi in cassa */
export const RANKS = [
  tl({ name: 'Ladruncoli', at: 0 }, { name: 'Petty thieves' }, { name: 'Raterillos' }),
  tl({ name: 'Topi d’appartamento', at: 500 }, { name: 'Flat rats' }, { name: 'Ratas de piso' }),
  tl(
    { name: 'Banda di quartiere', at: 1800 },
    { name: 'Neighbourhood gang' },
    { name: 'Banda de barrio' },
  ),
  tl({ name: 'Pezzi da novanta', at: 4500 }, { name: 'Big shots' }, { name: 'Peces gordos' }),
  tl(
    { name: 'Leggende di Ciocana', at: 10000 },
    { name: 'Legends of Ciocana' },
    { name: 'Leyendas de Ciocana' },
  ),
  // gli ultimi due, per chi ha già fatto qualche colpo in banca (Phil, 25 dicembre): ci si arriva piano
  tl(
    { name: 'Terrore di Chișinău', at: 25000 },
    { name: 'Terror of Chișinău' },
    { name: 'Terror de Chișinău' },
  ),
  tl(
    { name: 'Padroni della Moldavia', at: 60000 },
    { name: 'Kings of Moldova' },
    { name: 'Amos de Moldavia' },
  ),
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
    { name: 'Alicates', desc: 'Desarmas hilos, corriente, cepos y minas' },
  ),
  piede: tl(
    {
      name: 'Piede di porco',
      desc: 'Forzi i bauli; porte blindate più in fretta',
      price: 110,
      rank: 0,
    },
    { name: 'Crowbar', desc: 'Force chests open; armoured doors go faster' },
    { name: 'Palanca', desc: 'Fuerzas baúles; puertas blindadas más rápido' },
  ),
  chiave: tl(
    { name: 'Chiave a tubo', desc: 'Smonti i tubi di rame', price: 90, rank: 0 },
    { name: 'Pipe wrench', desc: 'Strip copper pipes' },
    { name: 'Llave de tubo', desc: 'Desmontas las tuberías de cobre' },
  ),
  salame: tl(
    { name: 'Salame', desc: 'I cani smettono di odiarti, quasi subito', price: 60, rank: 0 },
    { name: 'Salami', desc: 'Dogs stop hating you, almost at once' },
    { name: 'Salchichón', desc: 'Los perros dejan de odiarte casi al momento' },
  ),
  scotch: tl(
    {
      name: 'Scotch da pacchi',
      desc: 'Leghi chi è a terra o con le mani in alto',
      price: 80,
      rank: 0,
    },
    { name: 'Packing tape', desc: 'Tie up whoever is on the floor or has their hands up' },
    { name: 'Cinta de embalar', desc: 'Atas a quien esté en el suelo o con las manos en alto' },
  ),
  tagliavetro: tl(
    { name: 'Tagliavetro', desc: 'Apri le vetrine in silenzio', price: 225, rank: 1 },
    { name: 'Glass cutter', desc: 'Open display cabinets quietly' },
    { name: 'Cortavidrios', desc: 'Abres las vitrinas en silencio' },
  ),
  stetoscopio: tl(
    { name: 'Stetoscopio', desc: 'Apri le casseforti', price: 525, rank: 2 },
    { name: 'Stethoscope', desc: 'Open safes' },
    { name: 'Estetoscopio', desc: 'Abres las cajas fuertes' },
  ),
};
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[];

/**
 * Quante volte si adopera un attrezzo prima che si rompa (o finisca) [deciso da Phil, 25 dicembre: tutti tranne le
 * pinze; numeri: proposta]. Conta solo il lavoro finito, e solo se l'attrezzo è servito.
 */
export const TOOL_USES: Partial<Record<ToolId, number>> = {
  piede: 12,
  chiave: 10,
  salame: 3,
  scotch: 6,
  tagliavetro: 8,
  stetoscopio: 8,
};
/** quanti usi restano; null se non si consuma */
export const usesLeft = (g: Pick<Gear, 'wear'>, t: ToolId) =>
  TOOL_USES[t] === undefined ? null : Math.max(0, TOOL_USES[t] - (g.wear?.[t] ?? 0));
/** rimetterlo a nuovo costa la parte consumata del prezzo (a 5 lei per volta); 0 se è già nuovo */
export const refillPrice = (g: Pick<Gear, 'wear'>, t: ToolId) => {
  const left = usesLeft(g, t);
  return left === null ? 0 : Math.ceil((TOOLS[t].price * (1 - left / TOOL_USES[t]!)) / 5) * 5;
};
/** la roba dopo averlo adoperato una volta: all'ultimo uso l'attrezzo non c'è più */
export function withUse(g: Gear, t: ToolId): Gear {
  const left = usesLeft(g, t);
  if (left === null) return g;
  const { [t]: used = 0, ...others } = g.wear ?? {};
  if (left > 1) return { ...g, wear: { ...others, [t]: used + 1 } };
  return {
    ...g,
    wear: others,
    tools: g.tools.filter((x) => x !== t),
    equip: g.equip.filter((x) => x !== t),
  };
}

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
  /** quante volte ha già adoperato ogni attrezzo che ha (TOOL_USES); se manca, è nuovo */
  wear?: Partial<Record<ToolId, number>>;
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

interface Level extends Lock {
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
      { name: 'Bolsa de plástico', desc: 'La primera bolsa, además de los bolsillos' },
    ),
    tl(
      { name: 'Borsone a quadri', desc: 'Enorme, al posto del sacco', price: 400, rank: 1 },
      { name: 'Checked holdall', desc: 'Huge, replaces the plastic bag' },
      { name: 'Bolsón de cuadros', desc: 'Enorme, en lugar de la bolsa de plástico' },
    ),
    tl(
      {
        name: 'Secondo sacchetto',
        desc: 'In più, nell’altra mano',
        price: 750,
        garage: 2 as GarageLevel,
        rank: 2,
      },
      { name: 'Second bag', desc: 'Extra, in the other hand' },
      { name: 'Segunda bolsa', desc: 'Una más, en la otra mano' },
    ),
    tl(
      {
        name: 'Carrello della spesa',
        desc: 'In più. Cigola, ma tiene tutto',
        price: 1400,
        garage: 3 as GarageLevel,
        rank: 3,
      },
      { name: 'Shopping trolley', desc: 'Extra. It squeaks, but it holds everything' },
      { name: 'Carrito de la compra', desc: 'Uno más. Chirría, pero cabe todo' },
    ),
  ],
  cintura: [
    tl(
      { name: 'Marsupio', desc: 'Un attrezzo in più (3)', price: 160, rank: 0 },
      { name: 'Bum bag', desc: 'One more tool (3)' },
      { name: 'Riñonera', desc: 'Una herramienta más (3)' },
    ),
    tl(
      {
        name: 'Cintura da idraulico',
        desc: 'Un altro ancora (4)',
        price: 560,
        garage: 2 as GarageLevel,
        rank: 2,
      },
      { name: 'Plumber’s belt', desc: 'Yet another one (4)' },
      { name: 'Cinturón de fontanero', desc: 'Otra más todavía (4)' },
    ),
  ],
  suole: [
    tl(
      { name: 'Suole di gomma', desc: 'Passi più silenziosi', price: 190, rank: 0 },
      { name: 'Rubber soles', desc: 'Quieter steps' },
      { name: 'Suelas de goma', desc: 'Pasos más silenciosos' },
    ),
    tl(
      {
        name: 'Suole di feltro',
        desc: 'Ancora più silenziosi',
        price: 475,
        garage: 2 as GarageLevel,
        rank: 1,
      },
      { name: 'Felt soles', desc: 'Even quieter' },
      { name: 'Suelas de fieltro', desc: 'Aún más silenciosos' },
    ),
    tl(
      {
        name: 'Pantofole della nonna',
        desc: 'Come un gatto',
        price: 1000,
        garage: 3 as GarageLevel,
        rank: 3,
      },
      { name: 'Granny’s slippers', desc: 'Like a cat' },
      { name: 'Zapatillas de la abuela', desc: 'Como un gato' },
    ),
  ],
};
export const SHOTGUN = tl(
  {
    name: 'Doppietta a canne mozze',
    desc: 'Solo per l’Armato: 6 cartucce, chi la prende vola',
    price: 900,
    garage: 2 as GarageLevel,
    rank: 1,
  },
  {
    name: 'Sawn-off shotgun',
    desc: 'Gunman only: 6 shells, whoever gets hit goes flying',
  },
  {
    name: 'Escopeta recortada',
    desc: 'Solo para el Pistolero: 6 cartuchos, a quien le da sale volando',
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
  { name: 'Revólver', desc: 'Solo para el Pistolero: 5 balas por noche, y es de verdad' },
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
    garage?: GarageLevel;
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
      desc: 'Muscle only: after a throw you get your breath back in 30 seconds instead of 40',
    },
    {
      name: 'Esteroides',
      desc: 'Solo para el Forzudo: tras un lanzamiento recuperas el aliento en 30 segundos en vez de 40',
    },
  ),
  steroidi2: tl(
    {
      role: 'forte' as Role,
      name: 'Steroidi da cavallo',
      desc: 'Solo per il Forte, dopo gli steroidi: riprende fiato in 15 secondi',
      price: 700,
      garage: 2 as GarageLevel,
      rank: 0,
      needs: 'steroidi' as BoostId,
    },
    {
      name: 'Horse steroids',
      desc: 'Muscle only, after the steroids: you get your breath back in 15 seconds',
    },
    {
      name: 'Esteroides para caballos',
      desc: 'Solo para el Forzudo, después de los esteroides: recuperas el aliento en 15 segundos',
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
    {
      name: 'Herramientas del ejército',
      desc: 'Solo para el Cerrajero: cerraduras, cajones y trampas tan rápido y tan en silencio como antes',
    },
  ),
  kitScasso2: tl(
    {
      role: 'scassinatore' as Role,
      name: 'Grimaldelli dei servizi segreti',
      desc: 'Solo per lo Scassinatore, dopo gli attrezzi dell’esercito: serrature, cassetti e trappole ancora più veloci e quasi muti',
      price: 700,
      garage: 2 as GarageLevel,
      rank: 0,
      needs: 'kitScasso' as BoostId,
    },
    {
      name: 'Secret-service picks',
      desc: 'Lockpicker only, after the army kit: locks, drawers and traps even faster and almost silent',
    },
    {
      name: 'Ganzúas del servicio secreto',
      desc: 'Solo para el Cerrajero, después de las herramientas del ejército: cerraduras, cajones y trampas aún más rápido y casi sin ruido',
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
      desc: 'Gunman only: all your weapons fire and reload in half the time',
    },
    {
      name: 'Gatillo limado',
      desc: 'Solo para el Pistolero: todas tus armas disparan y se recargan en la mitad de tiempo',
    },
  ),
  silenziatore: tl(
    {
      role: 'armato' as Role,
      name: 'Silenziatore fatto in casa',
      desc: 'Solo per l’Armato, dopo il grilletto limato: tutte le sue armi fanno il 20% di rumore in meno',
      price: 500,
      garage: 2 as GarageLevel,
      rank: 0,
      needs: 'grilletto' as BoostId,
    },
    {
      name: 'Homemade silencer',
      desc: 'Gunman only, after the filed trigger: all your weapons make 20% less noise',
    },
    {
      name: 'Silenciador casero',
      desc: 'Solo para el Pistolero, después del gatillo limado: todas tus armas hacen un 20% menos de ruido',
    },
  ),
  motore70: tl(
    {
      role: 'fred' as Role,
      name: 'Motore 70cc da corsa',
      desc: 'Solo per Fred: motore «Galossi» e marmitta a espansione per il motorino. Va un po’ più forte, con SHIFT e il gas impenna, con SHIFT e il freno fa gli stoppini. Il libretto dice ancora 50',
      price: 600,
      garage: 2 as GarageLevel,
      rank: 0,
    },
    {
      name: '70cc racing engine',
      desc: 'Fred only: “Galossi” engine and expansion exhaust for the scooter. A bit faster, SHIFT and throttle for wheelies, SHIFT and brake for stoppies. The papers still say 50',
    },
    {
      name: 'Motor 70cc de carreras',
      desc: 'Solo para Fred: motor «Galossi» y escape de expansión para el ciclomotor. Corre un poco más, SHIFT y gas para el caballito, SHIFT y freno para el invertido. Los papeles siguen diciendo 50',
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
  {
    name: 'Pistola de perdigones',
    desc: 'La tienes siempre: 4 tiros, solo mata perros, la gente grita. Quien te ve disparar sabe que es de mentira',
  },
);

// ---- vestiti ----

type Choice = Lock & {
  name: string;
  /** cosa fa, se fa qualcosa */
  desc?: string;
  color?: [number, number, number];
  price: number;
  /** giacca: la forma (pezzo Giacca_<forma> del pupazzo, «nessuna» = senza giacca); maglietta: la stampa */
  shape?:
    | 'tuta'
    | 'pelle'
    | 'bomber'
    | 'cappotto'
    | 'navi'
    | 'nessuna'
    | 'bundita'
    | 'abito'
    | 'montone'
    | 'chiodo'
    | 'drago'
    | 'pelliccia'
    | 'nonna'
    | 'tattica';
  print?: 'stella' | 'scritta' | 'righe' | 'ricamo' | 'cravatta' | 'palla8' | 'baseball' | 'toppa';
  /** pantaloni: cosa c'è sopra (Pantaloni_<sopra>); scarpe: il pezzo al posto di quelle da ginnastica (Scarpe_<sopra>) */
  piece?: 'righe' | 'gessato' | 'tattici' | 'punta' | 'stivali' | 'anfibi' | 'theshoes';
};
/**
 * cosa c'è nell'armadio; prezzo 0 = ce l'hai già. La giacca 0 è del colore del ruolo. Gli indici non si
 * spostano (le cose comprate sono «pezzo:indice»): le cose nuove vanno in fondo. Prezzi nuovi: [deciso da Phil]
 */
export const OUTFIT: Record<keyof Outfit, Choice[]> = {
  hat: [
    tl({ name: 'Berretto di lana', price: 0 }, { name: 'Wool beanie' }, { name: 'Gorro de lana' }),
    tl({ name: 'Coppola', price: 60 }, { name: 'Flat cap' }, { name: 'Gorra plana' }),
    tl(
      { name: 'Colbacco', price: 140, garage: 2 as GarageLevel },
      { name: 'Fur hat' },
      { name: 'Gorro de piel' },
    ),
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }, { name: 'Nada' }),
    tl(
      { name: 'Cappellino con la visiera', price: 50 },
      { name: 'Baseball cap' },
      { name: 'Gorra de visera' },
    ),
    tl(
      { name: 'Cappello di feltro', price: 180, garage: 2 as GarageLevel },
      { name: 'Felt hat' },
      { name: 'Sombrero de fieltro' },
    ),
    tl(
      { name: 'Bandana a pois', price: 40 },
      { name: 'Polka-dot bandana' },
      { name: 'Pañuelo de lunares' },
    ),
    tl({ name: 'Basco', price: 70 }, { name: 'Beret' }, { name: 'Boina' }),
    tl(
      { name: 'Cappello da pescatore', price: 50 },
      { name: 'Bucket hat' },
      { name: 'Gorro de pescador' },
    ),
    tl(
      { name: 'Bandana moldava', price: 60 },
      { name: 'Moldovan flag bandana' },
      { name: 'Pañuelo moldavo' },
    ),
    // da qui, in ogni pezzo, i due capi delle nozze (Phil, 22 dicembre); prezzi [proposta]
    tl(
      { name: 'Cușma di agnello', price: 160 },
      { name: 'Lambskin cușma' },
      { name: 'Cușma de cordero' },
    ),
    tl(
      { name: 'Cappello di paglia', price: 60 },
      { name: 'Straw hat' },
      { name: 'Sombrero de paja' },
    ),
    // la tenuta tattica, un pezzo per posto (Phil, 25 dicembre): si vende dopo il primo colpo riuscito; prezzi [proposta]
    tl(
      {
        name: 'Elmetto tattico',
        price: 900,
        trophy: 'colpo' as TrophyId,
      },
      { name: 'Tactical helmet' },
      { name: 'Casco táctico' },
    ),
    // i cappelli degli achievement che non sbloccavano niente (Phil, 26 dicembre); quali e i prezzi: [proposta]
    tl(
      {
        name: 'Cuffia da aviatore',
        price: 250,
        trophy: 'nonnaVolo' as TrophyId,
      },
      { name: 'Aviator cap' },
      { name: 'Gorro de aviador' },
    ),
    tl(
      {
        name: 'Berretto da notte',
        price: 200,
        trophy: 'notti' as TrophyId,
      },
      { name: 'Nightcap' },
      { name: 'Gorro de dormir' },
    ),
    tl(
      {
        name: 'Samovar d’oro in testa',
        price: 1000,
        trophy: 'samovar' as TrophyId,
      },
      { name: 'Golden samovar hat' },
      { name: 'Samovar de oro en la cabeza' },
    ),
    // l'antenna del televisore della nonna (Phil, 28 dicembre: «un paio di vestiti basati su achievement»); quale e il prezzo: [proposta]
    tl(
      {
        name: 'Antenna della tv in testa',
        price: 180,
        trophy: 'tvNonna' as TrophyId,
      },
      { name: 'TV antenna hat' },
      { name: 'Antena de la tele en la cabeza' },
    ),
    // il cappello dei muratori, di tutti da subito con la maglietta con la toppa (Phil, 31 dicembre); quali: [proposta]
    tl(
      { name: 'Cappello di giornale', price: 0 },
      { name: 'Newspaper hat' },
      { name: 'Gorro de periódico' },
    ),
    // due moldavi (Phil, 1 gennaio) [quali e prezzi: proposta]
    tl(
      { name: 'Cappello della festa', price: 90 },
      { name: 'Village feast hat' },
      { name: 'Sombrero de fiesta' },
    ),
    tl(
      { name: 'Fazzoletto della nonna', price: 50 },
      { name: 'Granny’s headscarf' },
      { name: 'Pañuelo de la abuela' },
    ),
  ],
  jacket: [
    tl(
      { name: 'Colore del ruolo', price: 0 },
      { name: 'Role colour' },
      { name: 'Color del papel' },
    ),
    tl(
      { name: 'Bianca', color: [0.85, 0.85, 0.82], price: 50 },
      { name: 'White' },
      { name: 'Blanca' },
    ),
    tl({ name: 'Nera', color: [0.1, 0.1, 0.12], price: 50 }, { name: 'Black' }, { name: 'Negra' }),
    tl(
      { name: 'Viola', color: [0.35, 0.15, 0.45], price: 90 },
      { name: 'Purple' },
      { name: 'Morada' },
    ),
    tl(
      { name: 'Azzurra', color: [0.3, 0.55, 0.75], price: 50 },
      { name: 'Light blue' },
      { name: 'Celeste' },
    ),
    tl(
      { name: 'Verde acido', color: [0.45, 0.65, 0.15], price: 90 },
      { name: 'Acid green' },
      { name: 'Verde ácido' },
    ),
    tl(
      {
        name: 'Giacca di pelle nera',
        color: [0.09, 0.08, 0.08],
        price: 320,
        garage: 2 as GarageLevel,
        shape: 'pelle',
      },
      { name: 'Black leather jacket' },
      { name: 'Chaqueta de cuero negra' },
    ),
    tl(
      {
        name: 'Giacca di pelle marrone',
        color: [0.36, 0.2, 0.11],
        price: 320,
        garage: 2 as GarageLevel,
        shape: 'pelle',
      },
      { name: 'Brown leather jacket' },
      { name: 'Chaqueta de cuero marrón' },
    ),
    tl(
      { name: 'Bomber verde', color: [0.26, 0.31, 0.18], price: 220, shape: 'bomber' },
      { name: 'Green bomber' },
      { name: 'Bomber verde' },
    ),
    tl(
      {
        name: 'Bomber nero',
        color: [0.11, 0.11, 0.13],
        price: 220,
        garage: 2 as GarageLevel,
        shape: 'bomber',
      },
      { name: 'Black bomber' },
      { name: 'Bomber negra' },
    ),
    tl(
      {
        name: 'Cappotto lungo grigio',
        color: [0.36, 0.36, 0.38],
        price: 380,
        garage: 3 as GarageLevel,
        shape: 'cappotto',
      },
      { name: 'Long grey coat' },
      { name: 'Abrigo largo gris' },
    ),
    tl(
      {
        name: 'Cappotto color cammello',
        color: [0.62, 0.48, 0.3],
        price: 420,
        garage: 3 as GarageLevel,
        shape: 'cappotto',
      },
      { name: 'Camel coat' },
      { name: 'Abrigo color camello' },
    ),
    tl(
      {
        name: 'Giacca NAVI MOLDAVIA',
        color: [0.08, 0.12, 0.35],
        price: 1500,
        trophy: 'colpo' as TrophyId,
        shape: 'navi',
      },
      { name: 'NAVI MOLDAVIA jacket' },
      { name: 'Chaqueta NAVI MOLDAVIA' },
    ),
    tl(
      { name: 'Senza giacca', price: 0, shape: 'nessuna' },
      { name: 'No jacket' },
      { name: 'Sin chaqueta' },
    ),
    tl(
      { name: 'Bundiță ricamata', color: [0.88, 0.81, 0.66], price: 280, shape: 'bundita' },
      { name: 'Embroidered bundiță' },
      { name: 'Bundiță bordada' },
    ),
    tl(
      {
        name: 'Giacca dell’abito buono',
        color: [0.13, 0.15, 0.27],
        price: 450,
        garage: 2 as GarageLevel,
        shape: 'abito',
      },
      { name: 'Best suit jacket' },
      { name: 'Chaqueta del traje bueno' },
    ),
    // le giacche di chi ha fatto strada (Phil, 25 dicembre): ognuna vuole un achievement; quali e i prezzi: [proposta]
    tl(
      {
        name: 'Montone da aviatore',
        color: [0.4, 0.23, 0.12],
        price: 900,
        trophy: 'leggende' as TrophyId,
        shape: 'montone',
      },
      { name: 'Sheepskin flying jacket' },
      { name: 'Zamarra de aviador' },
    ),
    tl(
      {
        name: 'Chiodo con le borchie',
        color: [0.08, 0.075, 0.08],
        price: 800,
        trophy: 'pirata' as TrophyId,
        shape: 'chiodo',
      },
      { name: 'Studded biker jacket' },
      { name: 'Chupa con tachuelas' },
    ),
    tl(
      {
        name: 'Completo bianco da boss',
        color: [0.88, 0.86, 0.79],
        price: 1200,
        trophy: 'soldi3' as TrophyId,
        shape: 'abito',
      },
      { name: 'White boss suit' },
      { name: 'Traje blanco de jefe' },
    ),
    tl(
      {
        name: 'Velluto bordeaux da biliardo',
        color: [0.34, 0.06, 0.1],
        price: 800,
        trophy: 'biliardo' as TrophyId,
        shape: 'abito',
      },
      { name: 'Burgundy velvet billiards jacket' },
      { name: 'Terciopelo burdeos de billar' },
    ),
    tl(
      {
        name: 'Bomber dorato',
        color: [0.78, 0.57, 0.16],
        price: 1000,
        trophy: 'soldi2' as TrophyId,
        shape: 'bomber',
      },
      { name: 'Gold bomber' },
      { name: 'Bomber dorada' },
    ),
    tl(
      {
        name: 'Bomber di seta col drago',
        color: [0.3, 0.05, 0.08],
        price: 2200,
        trophy: 'bolide' as TrophyId,
        shape: 'drago',
      },
      { name: 'Silk dragon bomber' },
      { name: 'Bomber de seda con dragón' },
    ),
    tl(
      {
        name: 'Cappotto di pelle lungo',
        color: [0.07, 0.065, 0.07],
        price: 1800,
        trophy: 'colpoMuto' as TrophyId,
        shape: 'cappotto',
      },
      { name: 'Long leather coat' },
      { name: 'Abrigo largo de cuero' },
    ),
    tl(
      {
        name: 'Pelliccia lunga',
        color: [0.36, 0.25, 0.17],
        price: 3500,
        trophy: 'padroni' as TrophyId,
        shape: 'pelliccia',
      },
      { name: 'Long fur coat' },
      { name: 'Abrigo largo de pieles' },
    ),
    tl(
      {
        name: 'Corpetto tattico',
        color: [0.17, 0.18, 0.15],
        price: 2500,
        trophy: 'colpo' as TrophyId,
        shape: 'tattica',
      },
      { name: 'Tactical plate carrier' },
      { name: 'Chaleco táctico' },
    ),
    // quella che si ruba nelle case: venduta una, si compra (Phil, 1 gennaio) [prezzo: proposta]
    tl(
      {
        name: 'Pelliccia della nonna',
        color: [0.27, 0.155, 0.085],
        price: 600,
        trophy: 'pelliccia' as TrophyId,
        shape: 'nonna',
      },
      { name: 'Granny’s fur coat' },
      { name: 'Abrigo de piel de la abuela' },
    ),
  ],
  pants: [
    { name: 'Jeans', color: [0.22, 0.3, 0.48], price: 0 },
    tl(
      { name: 'Pantaloni della tuta', color: [0.13, 0.13, 0.16], price: 30 },
      { name: 'Tracksuit bottoms' },
      { name: 'Pantalón de chándal' },
    ),
    tl(
      { name: 'Velluto marrone', color: [0.42, 0.3, 0.18], price: 45 },
      { name: 'Brown corduroy' },
      { name: 'Pana marrón' },
    ),
    tl(
      { name: 'Jeans chiari', color: [0.5, 0.6, 0.75], price: 40 },
      { name: 'Light jeans' },
      { name: 'Vaqueros claros' },
    ),
    tl(
      { name: 'Tuta a tre righe', color: [0.1, 0.2, 0.5], price: 70, piece: 'righe' },
      { name: 'Three-stripe tracksuit bottoms' },
      { name: 'Chándal de tres rayas' },
    ),
    tl(
      {
        name: 'Gessato con la piega',
        color: [0.15, 0.15, 0.2],
        price: 140,
        garage: 2 as GarageLevel,
        piece: 'gessato',
      },
      { name: 'Pinstripe suit trousers' },
      { name: 'Raya diplomática con pliegue' },
    ),
    tl(
      {
        name: 'Pantaloni tattici con ginocchiere',
        color: [0.16, 0.17, 0.14],
        price: 500,
        piece: 'tattici',
        trophy: 'colpo' as TrophyId,
      },
      { name: 'Tactical trousers with knee pads' },
      { name: 'Pantalón táctico con rodilleras' },
    ),
  ],
  shoes: [
    tl(
      { name: 'Da ginnastica bianche', color: [0.86, 0.84, 0.78], price: 0 },
      { name: 'White trainers' },
      { name: 'Deportivas blancas' },
    ),
    tl(
      { name: 'Nere', color: [0.12, 0.11, 0.1], price: 40 },
      { name: 'Black' },
      { name: 'Negros' },
    ),
    tl({ name: 'Rosse', color: [0.7, 0.15, 0.12], price: 70 }, { name: 'Red' }, { name: 'Rojos' }),
    tl(
      {
        name: 'A punta, di vernice',
        color: [0.07, 0.065, 0.075],
        price: 180,
        garage: 2 as GarageLevel,
        piece: 'punta',
      },
      { name: 'Pointed patent shoes' },
      { name: 'De charol, en punta' },
    ),
    tl(
      { name: 'Stivali di cuoio', color: [0.3, 0.17, 0.09], price: 150, piece: 'stivali' },
      { name: 'Leather boots' },
      { name: 'Botas de cuero' },
    ),
    tl(
      {
        name: 'Anfibi',
        color: [0.07, 0.07, 0.07],
        price: 400,
        piece: 'anfibi',
        trophy: 'colpo' as TrophyId,
      },
      { name: 'Combat boots' },
      { name: 'Botas militares' },
    ),
    // il nome è lo stesso in tutte le lingue (Phil, 31 dicembre)
    {
      name: 'The shoes',
      color: [0.17, 0.175, 0.115],
      price: 200,
      piece: 'theshoes',
      trophy: 'shoes' as TrophyId,
    },
  ],
  extra: [
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }, { name: 'Nada' }),
    tl({ name: 'Baffoni', price: 40 }, { name: 'Big moustache' }, { name: 'Bigotazo' }),
    tl({ name: 'Occhiali da sole', price: 80 }, { name: 'Sunglasses' }, { name: 'Gafas de sol' }),
    tl(
      { name: 'Catena d’oro', price: 250, garage: 2 as GarageLevel },
      { name: 'Gold chain' },
      { name: 'Cadena de oro' },
    ),
    tl({ name: 'Sigaretta', price: 20 }, { name: 'Cigarette' }, { name: 'Cigarrillo' }),
    tl(
      { name: 'Occhiali tondi', price: 60 },
      { name: 'Round glasses' },
      { name: 'Gafas redondas' },
    ),
    tl(
      { name: 'Occhiali a goccia dorati', price: 150, garage: 2 as GarageLevel },
      { name: 'Gold aviators' },
      { name: 'Gafas de aviador doradas' },
    ),
    tl(
      { name: 'Garofano all’occhiello', price: 30 },
      { name: 'Buttonhole carnation' },
      { name: 'Clavel en el ojal' },
    ),
    tl(
      { name: 'Barbone da pope', price: 60 },
      { name: 'Priest’s beard' },
      { name: 'Barba de pope' },
    ),
    tl(
      {
        name: 'Passamontagna',
        price: 300,
        trophy: 'colpo' as TrophyId,
      },
      { name: 'Balaclava' },
      { name: 'Pasamontañas' },
    ),
  ],
  // la maglietta sotto la giacca, al posto della canottiera
  shirt: [
    tl(
      { name: 'Canottiera a righe', price: 0 },
      { name: 'Striped vest' },
      { name: 'Camiseta de tirantes a rayas' },
    ),
    tl(
      { name: 'Maglietta bianca', color: [0.9, 0.9, 0.88], price: 30 },
      { name: 'White T-shirt' },
      { name: 'Camiseta blanca' },
    ),
    tl(
      { name: 'Maglietta nera', color: [0.12, 0.12, 0.13], price: 30 },
      { name: 'Black T-shirt' },
      { name: 'Camiseta negra' },
    ),
    tl(
      { name: 'Maglietta rossa', color: [0.7, 0.13, 0.12], price: 40 },
      { name: 'Red T-shirt' },
      { name: 'Camiseta roja' },
    ),
    tl(
      { name: 'Bianca con la stella', color: [0.9, 0.9, 0.88], price: 70, print: 'stella' },
      { name: 'White, with a star' },
      { name: 'Blanca con la estrella' },
    ),
    tl(
      { name: 'Rossa con la stella', color: [0.7, 0.13, 0.12], price: 70, print: 'stella' },
      { name: 'Red, with a star' },
      { name: 'Roja con la estrella' },
    ),
    tl(
      { name: 'Bianca «CHISINAU 96»', color: [0.9, 0.9, 0.88], price: 90, print: 'scritta' },
      { name: 'White “CHISINAU 96”' },
      { name: 'Blanca «CHISINAU 96»' },
    ),
    tl(
      { name: 'A righe da marinaio', color: [0.9, 0.9, 0.88], price: 60, print: 'righe' },
      { name: 'Sailor stripes' },
      { name: 'A rayas, de marinero' },
    ),
    tl(
      { name: 'Camicia ricamata', color: [0.94, 0.92, 0.86], price: 120, print: 'ricamo' },
      { name: 'Embroidered shirt' },
      { name: 'Camisa bordada' },
    ),
    tl(
      { name: 'Camicia con la cravatta', color: [0.9, 0.9, 0.88], price: 90, print: 'cravatta' },
      { name: 'Shirt and tie' },
      { name: 'Camisa con corbata' },
    ),
    // la palla 8 di chi ha vinto a biliardo (Phil, 26 dicembre); prezzo [proposta]
    tl(
      {
        name: 'Maglietta della palla 8',
        color: [0.9, 0.9, 0.88],
        print: 'palla8',
        price: 150,
        trophy: 'biliardo' as TrophyId,
      },
      { name: '8-ball T-shirt' },
      { name: 'Camiseta de la bola 8' },
    ),
    // la casacca di chi ha fatto homerun: 50 come i metri (Phil, 28 dicembre); quale e il prezzo: [proposta]
    tl(
      {
        name: 'Casacca da baseball n. 50',
        color: [0.86, 0.84, 0.76],
        print: 'baseball',
        price: 220,
        trophy: 'homerun' as TrophyId,
      },
      { name: 'No. 50 baseball jersey' },
      { name: 'Camiseta de béisbol n.º 50' },
    ),
    // di tutti da subito, col cappello di giornale (Phil, 31 dicembre); quale: [proposta]
    tl(
      { name: 'Da lavoro, con la toppa', color: [0.45, 0.47, 0.4], price: 0, print: 'toppa' },
      { name: 'Work T-shirt with a patch' },
      { name: 'De trabajo, con parche' },
    ),
  ],
  neck: [
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }, { name: 'Nada' }),
    tl(
      { name: 'Cuffie del walkman', price: 90 },
      { name: 'Walkman headphones' },
      { name: 'Auriculares del walkman' },
    ),
    tl(
      { name: 'Sciarpa a righe', price: 50 },
      { name: 'Striped scarf' },
      { name: 'Bufanda a rayas' },
    ),
    tl(
      { name: 'Borsello a tracolla', price: 120, garage: 2 as GarageLevel },
      { name: 'Shoulder pouch' },
      { name: 'Bandolera' },
    ),
    tl(
      { name: 'Prosop dei testimoni', price: 60 },
      { name: 'Best man’s prosop' },
      { name: 'Prosop de los testigos' },
    ),
    tl(
      { name: 'Collana di covrigi', price: 40 },
      { name: 'Covrigi necklace' },
      { name: 'Collar de covrigi' },
    ),
    tl(
      {
        name: 'Radio con auricolare',
        price: 350,
        trophy: 'colpo' as TrophyId,
      },
      { name: 'Radio with earpiece' },
      { name: 'Radio con auricular' },
    ),
  ],
  hands: [
    tl({ name: 'Niente', price: 0 }, { name: 'Nothing' }, { name: 'Nada' }),
    tl(
      { name: 'Orologio d’oro', price: 300, garage: 3 as GarageLevel },
      { name: 'Gold watch' },
      { name: 'Reloj de oro' },
    ),
    tl(
      { name: 'Anelli d’oro', price: 200, garage: 2 as GarageLevel },
      { name: 'Gold rings' },
      { name: 'Anillos de oro' },
    ),
    tl(
      { name: 'Guanti di pelle', price: 70 },
      { name: 'Leather gloves' },
      { name: 'Guantes de piel' },
    ),
    tl(
      { name: 'Orologio e anelli', price: 450, garage: 3 as GarageLevel },
      { name: 'Watch and rings' },
      { name: 'Reloj y anillos' },
    ),
    tl(
      { name: 'Bracciale d’oro', price: 350, garage: 3 as GarageLevel },
      { name: 'Gold bracelet' },
      { name: 'Pulsera de oro' },
    ),
    tl(
      { name: 'Manopole di lana', price: 50 },
      { name: 'Woollen gloves' },
      { name: 'Guantes de lana' },
    ),
    tl(
      {
        name: 'Guanti tattici',
        price: 250,
        trophy: 'colpo' as TrophyId,
      },
      { name: 'Tactical gloves' },
      { name: 'Guantes tácticos' },
    ),
  ],
};
/** l'elmetto fra i cappelli */
export const HELMET = 12;
/** l'antenna della tv: in macchina uscirebbe dal tetto, da seduti si toglie */
export const ANTENNA = 16;
/** a testa scoperta */
export const NO_HAT = 3;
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
  /** ce l'ha già ma è consumato: si paga per rimetterlo a nuovo */
  refill?: boolean;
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
    return { ...b, owned: hasBoost(g, a as BoostId) };
  }
  if (kind === 'tool') {
    const t = TOOL_IDS.includes(a as ToolId) ? TOOLS[a as ToolId] : null;
    if (!t || !g.tools.includes(a as ToolId)) return t && { ...t, owned: false };
    const price = refillPrice(g, a as ToolId);
    return price ? { ...t, price, owned: false, refill: true } : { ...t, owned: true };
  }
  if (kind === 'vest' && a && Object.hasOwn(OUTFIT, a)) {
    const part = a as keyof Outfit;
    const c = OUTFIT[part][Number(b)];
    return c
      ? {
          rank: 0,
          ...c,
          desc: c.desc ?? '',
          owned: ownsCloth(g, part, Number(b)),
        }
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
    const { [t]: _, ...wear } = g.wear ?? {};
    if (g.tools.includes(t)) return { ...g, wear };
    // se c'è posto va subito alla cintura
    const equip = g.equip.length < toolSlots(g) ? [...g.equip, t] : g.equip;
    return { ...g, wear, tools: [...g.tools, t], equip };
  }
  return { ...g, clothes: [...g.clothes, `${a}:${b}`] };
}

/** serve a qualcosa raccoglierlo? No, se ce l'ha già nuovo: resta lì per un altro */
export const wantsTool = (g: Gear, t: ToolId) => !g.tools.includes(t) || !!g.wear?.[t];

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
    { name: 'Caja fuerte', verb: 'abre la caja fuerte' },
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
    { name: 'Baúl con candado', verb: 'fuerza el baúl' },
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
    { name: 'Vitrina cerrada', verb: 'abre la vitrina' },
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
    { name: 'Tuberías de cobre', verb: 'desmonta las tuberías' },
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
  // il secchio si tira giù, le biglie si raccolgono, al campanello si stacca il filo, la gabbia si copre
  secchio: 'mani',
  biglie: 'mani',
  campanello: 'mani',
  pappagallo: 'mani',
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
    { name: 'Revólver' },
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
    { name: 'Recortada' },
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
    { name: 'Pistola de perdigones' },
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
    { name: 'Pistola 9 mm' },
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
    { name: 'Subfusil 9 mm' },
  ),
};
