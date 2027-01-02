// Contratto di rete condiviso fra client e server.
import type { GarageAction, GarageState } from './garage';
import type { Ball, TableShot, TableState, TableWin } from './billiards';
import type { OfficeAction, OfficeState } from './office';
import type { PlaceAct } from './places';
import type { GroceryId, MarketToolId, Pantry } from './market';
import type { CarParts, OwnedGetaway } from './carParts';
import type { OwnedVan } from './van';
import type { Quota, QuotaNews } from './quota';
import type { FilippVisit, Wish } from './wish';
import type { Gear, ToolId, Weapon } from './gear';
import type { GarageLevel, LuxuryId } from './garage';
import type { FreshenerId } from './fresheners';
import type { ExtraId } from './extras';
import type {
  GuardNet,
  HeistAct,
  HeistPhoto,
  HeistPrep,
  HeistResult,
  HeistRole,
  HeistSetup,
  HeistState,
} from './heist';
import type { BankGate, GuardKind } from './heistPlan';
import type { GANG_MOTO_ID } from './mechanic';
import type { JobRide } from './heistJobs';
import type { BOAT_ID, Heard } from './harbour';
import { ITEMS, type ItemKind, type ResidentKind, type SecretKind, type TrapKind } from './items';
import { tl, type Txt } from './lang';

import type { TrophyGot, TrophyId, TrophyTally } from './trophies';
import type { ElevatorState } from './elevator';
import type { DevAct } from './dev';
export * from './bridge';
export * from './blocks';
export * from './shifts';
export * from './heist';
export * from './extras';
export * from './heistPlan';
export * from './heistEscape';
export * from './heistJobs';
export * from './lang';
export * from './angles';
export * from './rng';
export * from './items';
export * from './gear';
export * from './wedding';
export * from './garage';
export * from './locks';
export * from './billiards';
export * from './van';
export * from './vanArt';
export * from './office';
export * from './places';
export * from './harbour';
export * from './annexes';
export * from './market';
export * from './clothesShop';
export * from './armsDealer';
export * from './mechanic';
export * from './trunk';
export * from './depot';
export * from './wish';
export * from './quota';
export * from './carParts';
export * from './trophies';
export * from './fresheners';
export * from './elevator';
export * from './dev';
export * from './antenna';

export const TICK_RATE = 20; // snapshot al secondo inviati dal server
export const WS_PATH = '/api/ws';
export const MAX_PLAYERS = 5;
export const CITY_SEED = 1996;

/** Una notte: dalle 01:00 alle 06:00 sull'orologio della videocamera, in poco meno di 9 minuti veri. */
export const NIGHT_REAL_MS = 8.75 * 60 * 1000;
export const NIGHT_START_HOUR = 1;
export const NIGHT_HOURS = 5;
/** Il garage della banda, in coordinate del mondo (deve combaciare con client/src/world/city/city.ts). */
export const BASE_ZONE = { x0: -100, x1: -91, z0: 18, z1: 30 };
/** la parte in più del garage grande: solo dentro, davanti c'è il cortile di tutti */
const BASE_EAST = BASE_ZONE.x1 + 11;
export const inBase = (p: Vec3) =>
  p[0] > BASE_ZONE.x0 - 0.5 &&
  p[2] > BASE_ZONE.z0 - 0.5 &&
  p[1] < 2.5 &&
  (p[0] < BASE_ZONE.x1 + 0.5
    ? p[2] < BASE_ZONE.z1 + 1.5
    : p[0] < BASE_EAST && p[2] < BASE_ZONE.z1 - 0.1);

/**
 * La macchina della banda: posti (0 = chi guida; nel furgone sono cinque, seatsIn in carParts.ts) e dove la si trova: sul
 * ponte del garage, muso fuori.
 */
export const CAR_SEATS = 4;
export const CAR_HOME: { pos: Vec3; rot: [number, number, number, number] } = {
  // LIFT.x, LIFT.z in garage.ts; l'altezza è quella della macchina ferma sulla pedana
  pos: [-95.5, 0.67, 22.4],
  rot: [0, -Math.SQRT1_2, 0, Math.SQRT1_2],
};

/** la roba pesante che sul portapacchi del motorino, o nel sidecar, ci sta: tutta, tranne il motocoltivatore */
export const fitsMoped = (kind: ItemKind) => !!ITEMS[kind].hands && kind !== 'motocoltivatore';

/** Il motorino di Fred: parcheggiato fuori dalla saracinesca del garage, muso verso est. */
export const MOPED_HOME: { pos: Vec3; yaw: number } = { pos: [-91.6, 0, 31.6], yaw: 0 };

/**
 * La moto col sidecar di una villetta (docs/design.md, «Le villette», colpo 3): c'è solo certe notti (sidecarVilla in
 * items.ts). La guida chiunque, la muove il client di chi ci sta sopra (vehicles/sidecar.ts); il server tiene chi
 * la guida e l'ultima posizione. Senza pos è ancora nel cortile, dove la mette il client.
 */
export interface SidecarState {
  apt: string;
  pos?: Vec3;
  /** verso del muso, come rotation.y di three */
  yaw?: number;
  speed: number;
  throttle: number;
  steer: number;
  /** la moto: quanto è alzata la ruota del sidecar (rad) */
  tilt?: number;
  rider: string | null;
  /** l'auto della fuga rubata coi fili tagliati: niente antifurto */
  hush?: boolean;
  /** il furgone rotto di Navi (van.ts): attaccato alla macchina */
  tow?: boolean;
  /** chi c'è a bordo oltre a chi guida: sulla barca del porto, o nel sidecar della moto (uno solo) */
  crew?: string[];
}

/**
 * Il motorino di Fred [deciso da Phil]: lo guida solo chi ha il ruolo Fred, un posto solo. Lo muove il client di
 * chi ci sta sopra (vehicles/moped.ts); il server tiene chi lo guida e l'ultima posizione.
 */
export interface MopedState {
  pos: Vec3;
  /** verso del muso: avanti = (cos yaw, 0, −sin yaw), come rotation.y di three */
  yaw: number;
  /** piega in curva (rad, + a destra) e beccheggio (rad, + muso su: impennata) */
  lean: number;
  pitch: number;
  /** m/s, per il rumore e le ruote degli altri */
  speed: number;
  throttle: number;
  steer: number;
  horn: boolean;
  /** per terra: caduto di lato (Fred lo rialza risalendo) */
  fallen?: boolean;
  rider: string | null;
}

/** Stato della macchina: lo decide il client di chi guida, il server tiene i posti. */
export interface CarState {
  pos: Vec3;
  /** quaternione x, y, z, w */
  rot: [number, number, number, number];
  vel: Vec3;
  /** chi è seduto dove (id giocatore o null); 0 = guida */
  seats: (string | null)[];
  /** per il rumore del motore e lo sterzo degli altri */
  throttle: number;
  steer: number;
  horn: boolean;
  /** freno a mano tirato (la leva fra i sedili si alza anche per chi è seduto dietro) */
  hand?: boolean;
  /** fari spenti da chi guida (L): di notte si va al buio */
  dark?: boolean;
  /** finestrini, uno per posto: 0 chiuso, 1 tutto giù (si abbassano con la manovella) */
  windows: number[];
  /** radio: 0 spenta, 1..RADIO_STATIONS la stazione, RADIO_TAPE la cassetta */
  radio: number;
  /** la canzone messa da uno della banda: id del video di YouTube, o del file caricato (allora file è il
   * titolo), e da quanti secondi suona, per stare tutti a tempo (negativo: sta per partire) */
  tape?: { id: string; t: number; file?: string };
  /** coperchio del baule aperto */
  trunk: boolean;
  /** lunghezza delle 4 sospensioni (da chi guida), per vederle lavorare anche da fuori */
  susp?: number[];
  /** cambio manuale: -1 retromarcia, 0 folle, 1–4; e giri del motore (leva, contagiri, suono) */
  gear?: number;
  rpm?: number;
  /** solo l'auto della fuga: sospensioni -1 basse, 1 alte (niente: normali); restano come le lascia chi guida */
  ride?: number;
}

/** marce avanti: quante ne ha il cambio più lungo (l'auto della fuga; berlina e furgone quattro, kinds.ts) */
export const CAR_GEARS = 5;

export const RADIO_STATIONS = 9;
/** la musica dell'assalto in banca: la prende solo chi ha già portato a casa un colpo (Phil, 27 dicembre) */
export const RADIO_LOUD = RADIO_STATIONS;
/** la «cassetta»: un file audio o un video di YouTube scelto da chi sta davanti */
export const RADIO_TAPE = RADIO_STATIONS + 1;
/** i nomi sul quadro: 0 spenta, poi le stazioni, poi la cassetta */
export const RADIO_NAMES = tl(
  [
    'spenta',
    'Estrada',
    'Folclor',
    // hardbass moldavo, composto per il gioco (fino al 15 dicembre era «Vorbe», uno che parlava).
    // Dalla 2 alla 5 sono file nuovi, rifatti il 27 dicembre (suoni/radio)
    '«Semințe pe asfalt»',
    '«Hora de la Botanica»',
    // il titolo è in inglese anche in italiano (deciso da Phil, 15 dicembre)
    '«They Killed Gramma Over Her Television»',
    // un file vero (client/src/audio/musica), scelto da Davide il 15 dicembre
    '«Gruppa Krovi» 8-bit',
    // un file vero (client/src/audio/musica/chisinau-96.mp3), messo da XVII il 16 dicembre
    "«Chișinău 96'»",
    '«Sârba de la gară»',
    '«Toți la podea»',
    'cassetta',
  ],
  { 0: 'off', [RADIO_TAPE]: 'tape' },
  { 0: 'apagada', [RADIO_TAPE]: 'cinta' },
);
/** cosa si può ascoltare: won = un colpo in banca riuscito, tape = c'è una cassetta */
export interface RadioHas {
  won: boolean;
  tape?: boolean;
}
export const radioHas = (station: unknown, has: RadioHas): station is number =>
  Number.isInteger(station) &&
  (station as number) >= 0 &&
  (station === RADIO_TAPE
    ? !!has.tape
    : (station as number) <= RADIO_STATIONS && (station !== RADIO_LOUD || has.won));
/** la stazione dopo, saltando quelle che non si hanno; dopo l'ultima si spegne */
export function nextStation(now: number, has: RadioHas) {
  let next = now;
  do next = (next + 1) % (RADIO_TAPE + 1);
  while (!radioHas(next, has));
  return next;
}
/** quanto può pesare un file audio */
export const TAPE_MAX_MB = 20;
/** id del video da un link di YouTube (watch, youtu.be, shorts, embed) o dall'id nudo; null se non è valido */
export function youtubeId(text: string): string | null {
  const s = text.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m =
    /^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i.exec(
      s,
    );
  return m ? m[1]! : null;
}

/** Allarme di un palazzo (0-100): sopra SHOUT qualcuno si sveglia, sopra CALL va al telefono. */
export const ALARM_SHOUT = 30;
export const ALARM_CALL = 60;
/**
 * Chi va al telefono ci mette `ms`. Se intanto il palazzo sente meno di `quiet` mette giù e la barra torna a `calm`; la
 * seconda volta ha il sonno più leggero (`again`). Un palazzo chiama al massimo `each` volte a notte, in tutto `night`, e
 * fra una chiamata e l'altra passano `gap` ms. Chi se lo ricorda dalla notte prima sente `hot` volte di più
 */
export const NEIGHBOUR = {
  ms: 8000,
  quiet: 4,
  again: 1.5,
  calm: 36,
  each: 2,
  night: 4,
  gap: 20_000,
  hot: 1.25,
};
/** quanto sono svegli in un palazzo: la barra, dov'è stato l'ultimo rumore, e chi è al telefono (ms che mancano) */
export interface BlockAlarm {
  b: number;
  n: number;
  at: Vec3;
  phone?: number;
}
/**
 * Dopo uno sparo, per questi ms il resto del baccano (l'eco, chi si sveglia, chi è colpito) non conta: ogni
 * colpo alza la barra solo del suo (WEAPONS.alarm). Con la barra bassa un colpo da solo non chiama nessuno.
 */
export const SHOT_ECHO_MS = 3000;
export const ALARM_DECAY = 0.5; // al secondo
/** rumore (per ogni mezzo secondo) che i vicini non sentono: i passi normali, il motore al minimo */
export const ALARM_DEAF = 0.3;
/**
 * Di chi è la colpa (Phil, 16 dicembre): quando uno allerta i vicini, a tutti esce scritto chi è stato e cosa ha
 * fatto. Le cause del rumore le manda chi lo fa (col messaggio noise), trappole e spari li conta il server.
 */
export const NOISE_CAUSES = [
  'rumore',
  'passi',
  'porta',
  'scasso',
  'termosifone',
  'cassetti',
  'telefono',
  'acquario',
  'sparo',
  'roba',
  'caduta',
  'lancio',
  'macchina',
  'motorino',
  'barca',
  'antifurto',
  'clacson',
  'incidente',
  'botte',
  'disarmo',
  'scotch',
  'tagliola',
  'cane',
  'ascensore',
  'barricata',
] as const;
export type NoiseCause = (typeof NOISE_CAUSES)[number];
export const isNoiseCause = (v: unknown): v is NoiseCause =>
  (NOISE_CAUSES as readonly unknown[]).includes(v);
/** cosa si scrive: una causa di rumore, una trappola, un abitante svegliato, la milizia chiamata */
export type BlameWhat = NoiseCause | TrapKind | 'sveglia' | 'milizia' | 'festa';
/** quanta barra dell'allarme ci vuole perché si scriva (sommata per giocatore e causa, che cala di BLAME_FADE al
 * secondo), e ogni quanto al massimo la stessa scritta per lo stesso giocatore */
export const BLAME_MIN = 5;
export const BLAME_FADE = 0.5;
export const BLAME_GAP_MS = 12000;

/** Secondi fra la chiamata e l'arrivo della milizia */
export const MILITIA_DELAY = 20;
/** Cauzione per ogni arrestato, pagata all'alba con la cassa della banda */
export const BAIL = 120;

/** Chi salta su una mina: il funerale (la cassa paga quel che può, la banda non si scioglie per questo) */
export const FUNERAL = 100;

/** Chi muore in casa sua: per quante notti la milizia lascia i sigilli alla porta */
export const SEAL_NIGHTS = 3;
/** Chi viene lanciato dal Forte resta stordito per tanto (ms); solo giù da un balcone, da più di LETHAL_FALL (m), muore */
export const STUN_MS = 20000;
export const LETHAL_FALL = 3.2;
/** un cane (di casa o randagio) lanciato dal Forte che si ferma a più di tanti metri (in piano) da dove è partito muore */
export const DOG_LETHAL_THROW = 15;

/** Quota del ricettatore: quanto paga rispetto al valore del bottino. */
export const FENCE_CUT = 0.7;

export const ROLES = ['autista', 'scassinatore', 'armato', 'forte', 'fred'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_INFO: Record<Role, { name: string; bonus: string }> = {
  autista: tl(
    {
      name: 'Autista',
      bonus:
        'Al volante il cambio è automatico e la macchina va più forte; corre più veloce; smonta i tubi di rame a mani nude',
    },
    {
      name: 'Driver',
      bonus:
        'Automatic gearbox at the wheel and the car goes faster; runs faster; strips copper pipes bare-handed',
    },
    {
      name: 'Conductor',
      bonus:
        'Al volante el cambio es automático y el coche corre más; corre más rápido a pie; desmonta las tuberías de cobre sin herramientas',
    },
  ),
  scassinatore: tl(
    {
      name: 'Scassinatore',
      bonus:
        'Serrature più rapide; fiuta e disarma le trappole; apre le casseforti. Da Prigozhin gli attrezzi dell’esercito lo fanno ancora più veloce',
    },
    {
      name: 'Lockpicker',
      bonus:
        'Faster locks; sniffs out and disarms traps; opens safes. Prigozhin’s army kit speeds things up even more',
    },
    {
      name: 'Cerrajero',
      bonus:
        'Cerraduras más rápidas; huele y desarma las trampas; abre las cajas fuertes. Las herramientas del ejército de Prigozhin aceleran aún más el trabajo',
    },
  ),
  armato: tl(
    {
      name: 'Armato',
      bonus:
        'Pistola a piombini (Q, poi clic), 4 colpi a notte; da Prigozhin rivoltella, doppietta, grilletto limato e silenziatore, e all’armadio scegli cosa portare',
    },
    {
      name: 'Gunman',
      bonus:
        'BB pistol (Q, then click), 4 shots a night; Prigozhin sells a revolver, a sawn-off, a filed trigger and a silencer, and you pick what to carry at the wardrobe',
    },
    {
      name: 'Pistolero',
      bonus:
        'Pistola de perdigones (Q y luego clic), 4 tiros por noche; Prigozhin vende revólver, recortada, gatillo limado y silenciador, y en el armario eliges qué llevar',
    },
  ),
  forte: tl(
    {
      name: 'Forte',
      bonus:
        'Porta roba grossa senza rallentare, sfonda porte e bauli; con R solleva la gente (e i cani) e la lancia, poi riprende fiato per 40 secondi (meno con gli steroidi di Prigozhin)',
    },
    {
      name: 'Muscle',
      bonus:
        'Carries big stuff without slowing down, breaks doors and chests; R lifts people (and dogs) and throws them, then needs 40 seconds to recover (less on Prigozhin’s steroids)',
    },
    {
      name: 'Forzudo',
      bonus:
        'Lleva cosas grandes sin ir más lento, revienta puertas y baúles; con R levanta a la gente (y a los perros) y la lanza, y luego recupera el aliento durante 40 segundos (menos con los esteroides de Prigozhin)',
    },
  ),
  fred: tl(
    {
      name: 'Fred',
      bonus: 'Scarso in tutto. Ma i cani lo adorano e sa dove sta la chiave della vetrina',
    },
    {
      bonus: 'Bad at everything. But dogs love him and he knows where the display cabinet key is',
    },
    { bonus: 'Malo en todo. Pero los perros lo adoran y sabe dónde está la llave de la vitrina' },
  ),
};

/**
 * Acquisti per tutta la banda (dallo Zio Tolea), a livelli; la roba di ognuno sta in gear.ts. Restano fra una notte e l'altra. Il livello è quante volte
 * l'upgrade compare in `GangState.upgrades` (così i salvataggi vecchi restano validi).
 */
export const UPGRADES = {
  grimaldelli: tl(
    {
      name: 'Grimaldelli',
      levels: ['Scassinate il 20% più in fretta', 'Il 35% più in fretta', 'La metà del tempo'],
      prices: [440, 810, 1400],
    },
    { name: 'Lockpicks', levels: ['Pick locks 20% faster', '35% faster', 'Half the time'] },
    {
      name: 'Ganzúas',
      levels: ['Forzáis cerraduras un 20% más rápido', 'Un 35% más rápido', 'La mitad de tiempo'],
    },
  ),
  pile: tl(
    {
      name: 'Pile e torce',
      levels: ['Torcia più forte', 'Più forte e più larga', 'Torcia da miliziano'],
      prices: [150, 325, 625],
    },
    {
      name: 'Batteries and torches',
      levels: ['Brighter torch', 'Brighter and wider', 'Police-issue torch'],
    },
    {
      name: 'Pilas y linternas',
      levels: ['Linterna más potente', 'Más potente y más ancha', 'Linterna de miliciano'],
    },
  ),
  radio: tl(
    {
      name: 'Radio sulla frequenza della milizia',
      levels: [
        'La milizia ci mette 10 s in più',
        '20 s in più e la vedi sulla mappa',
        '30 s in più',
      ],
      prices: [500, 875, 1250],
    },
    {
      name: 'Radio on the police frequency',
      levels: [
        'The police take 10 s longer',
        '20 s longer, and you see them on the map',
        '30 s longer',
      ],
    },
    {
      name: 'Radio en la frecuencia de la milicia',
      levels: ['La milicia tarda 10 s más', '20 s más, y la ves en el mapa', '30 s más'],
    },
  ),
  soffiate: tl(
    {
      name: 'Soffiate dal portinaio',
      levels: [
        'Tre case ricche segnate sulla mappa',
        'Cinque case, con cosa c’è dentro',
        'Otto case',
      ],
      prices: [250, 625, 1100],
    },
    {
      name: 'Tips from the caretaker',
      levels: [
        'Three rich flats marked on the map',
        'Five flats, with what’s inside',
        'Eight flats',
      ],
    },
    {
      name: 'Chivatazos del portero',
      levels: [
        'Tres casas ricas marcadas en el mapa',
        'Cinco casas, con lo que hay dentro',
        'Ocho casas',
      ],
    },
  ),
} as const;
export type UpgradeId = keyof typeof UPGRADES;
/** il primo livello di ogni potenziamento si vende nel box, il secondo dall'officina, il terzo dal capannone (locks.ts) */
export const upgradeGarage = (level: number) => Math.min(3, level + 1) as GarageLevel;
/** Livello comprato (0 = niente). */
export const upgradeLevel = (gang: { upgrades: readonly string[] }, id: UpgradeId) =>
  gang.upgrades.filter((u) => u === id).length;

/** Il giorno in tempo reale: dalle 9:00 al tramonto delle 21:00, poi resta sera finché si esce. */
export const DAY_REAL_MS = 8 * 60 * 1000;
export const DAY_START_HOUR = 9;
export const DAY_HOURS = 12;

export type Vec3 = [number, number, number];
/** 'lobby' è il giorno: si gira, ci si organizza nel garage, si compra. */
export type Phase = 'lobby' | 'night';

export interface LobbyPlayer {
  id: string;
  name: string;
  role: Role | null;
  ready: boolean;
}

/** di notte, a chi cade la linea il server tiene posto, borsa e ruolo per questo tempo (ms) [proposta] */
export const AWAY_MS = 60_000;

/** Ciò che la banda si porta dietro di notte in notte. */
/** quanti salvataggi ha ognuno sul suo profilo */
export const SAVE_SLOTS = 3;

/** Un salvataggio nella lista del capo (client/src/ui/savesScreen.ts) */
export interface SaveInfo {
  slot: number;
  nights: number;
  money: number;
  /** indice in RANKS */
  rank: number;
  garage: GarageLevel;
  /** l'ultima volta che è stato aperto (ms) */
  at: number;
}
export type SaveAct = 'list' | 'load' | 'delete';

/** Una partita aperta, vista dalla porta (client/src/ui/doorScreen.ts) */
export interface GameInfo {
  id: string;
  /** di chi è il salvataggio */
  owner: { id: string; name: string };
  players: { id: string; name: string }[];
  phase: Phase;
  nights: number;
}

export interface GangState {
  /** l'ultima volta che è stato aperto: quando, in che stanza, e come si chiama di chi è (server/src/gangs.ts) */
  save?: { at: number; room: string; name: string };
  /** solo nelle bande vecchie, dei server Discord: chi se n'è già portata via una copia */
  taken?: string[];
  money: number;
  nights: number;
  upgrades: UpgradeId[];
  /** palazzi rapinati: notti di allarme che restano (numero del palazzo -> notti) */
  hot?: Record<string, number>;
  /** quanta roba per tipo ha visto il ricettatore di recente (cala a metà ogni notte) */
  market?: Partial<Record<ItemKind, number>>;
  /** come si veste ognuno (id del giocatore), scelto nell'armadio del garage */
  outfits?: Record<string, Outfit>;
  /** appartamenti coi sigilli della milizia (ci è morto qualcuno): notti che restano */
  sealed?: Record<string, number>;
  /** totale rubato da sempre: decide il grado (rankOf) */
  earned?: number;
  /** borse, attrezzi, armi e vestiti comprati da ognuno */
  gear?: Record<string, Gear>;
  /** vernice della macchina: indice in CAR_PAINTS (0 o niente: scassata) */
  carPaint?: number;
  /** quale dei tre garage (garage.ts); niente: l'officina, per le bande di prima */
  garage?: GarageLevel;
  /** la roba pesante nella stash del garage (depot.ts), per nome */
  depot?: string[];
  /** la cosa che cerca Filipp (wish.ts) */
  wish?: Wish;
  /** a che notte della banda ha scritto l'ultima volta */
  wishAt?: number;
  /** il lusso comprato per il capannone */
  luxury?: LuxuryId[];
  /** il furgone (van.ts); niente: è ancora rotto a Navi */
  van?: OwnedVan;
  /** la spesa fatta allo Sputnik da ognuno (id del giocatore) */
  pantry?: Record<string, Pantry>;
  /** false: il materasso è stato tolto dal tetto (niente: c'è) */
  carMattress?: boolean;
  /** il profumino appeso allo specchietto, su tutti i mezzi (niente: l'alberello) */
  freshener?: FreshenerId;
  /** pezzi della macchina comprati e montati (niente: tutto di serie) */
  carParts?: CarParts;
  /** l'auto della fuga comprata dopo un colpo in banca (niente: non ce l'ha) */
  getaway?: OwnedGetaway;
  /** la moto col sidecar comprata da Ponchutov (mechanic.ts) */
  moto?: boolean;
  /** gli achievement presi dalla banda (shared/src/trophies.ts): quando e chi */
  trophies?: Partial<Record<TrophyId, TrophyGot>>;
  /** quello che conta per gli achievement «in tutto» */
  tally?: TrophyTally;
  /** pagato lo Zio Tolea: la prossima notte (o questa) il ponte di Navi è giù (bridge.ts) */
  bridge?: boolean;
  /** pagata la soffiata sui turni di Navi, per la stessa notte del ponte (shifts.ts) */
  shiftTip?: boolean;
  /** pagata la pattuglia: la prossima notte (o questa) la milizia ci mette di più (extras.ts) */
  bribe?: boolean;
  /** il colpo alla banca di Navi: i setup fatti (heist.ts) */
  heist?: HeistPrep;
  /** la quota della settimana (quota.ts); niente: la prima settimana non è ancora cominciata */
  quota?: Quota;
}

/** chi ha preso un colpo (lo decide chi spara, da quello che vede) */
export type ShotHit =
  | { who: 'resident' | 'dog'; apt: string }
  /** un passante, o un cane randagio, per numero */
  | { who: 'walker' | 'stray'; i: number }
  /** un bambino, per numero (npc/life.ts, kids): non si fa male, sparisce nel fumo rosso */
  | { who: 'kid'; i: number }
  /** un bambino già a terra (lanciato: corpo bimbo o neonato), per chiave: sparisce anche lui nel fumo rosso */
  | { who: 'lyingKid'; key: string }
  | { who: 'player' | 'cop'; id: string }
  /** alla festa di nozze: un invitato (sposi, padrini, banda, famiglia), per numero (client/src/game/party.ts) */
  | { who: 'guest'; i: number }
  /** la portinaia nella guardiola, per palazzo (numero interno; client/src/game/porters.ts) */
  | { who: 'porter'; bi: number }
  /** nell'ufficio NAVI, di giorno: un impiegato («w3») o una guardia («g1») (shared/src/office.ts) */
  | { who: 'office'; k: string }
  /** nella banca, durante il colpo: una guardia o un milite (shared/src/heist.ts); head: preso in testa */
  | { who: 'banca'; k: string; head?: true };

/** Vestiti scelti nell'armadio: un indice per pezzo in OUTFIT. */
export interface Outfit {
  hat: number;
  jacket: number;
  pants: number;
  shoes: number;
  extra: number;
  /** maglietta sotto la giacca (0 = la canottiera a righe) */
  shirt: number;
  /** al collo e alle mani */
  neck: number;
  hands: number;
}
export const NO_OUTFIT: Outfit = {
  hat: 0,
  jacket: 0,
  pants: 0,
  shoes: 0,
  extra: 0,
  shirt: 0,
  neck: 0,
  hands: 0,
};
/** i vestiti di qualcuno, coi pezzi aggiunti dopo (shirt, neck, hands) a 0 se nei dati vecchi mancano */
export const fullOutfit = (o?: Partial<Outfit> | null): Outfit => ({ ...NO_OUTFIT, ...o });
export interface NightSummary {
  /** quando è finita (ms): la distingue dalle altre anche se la banda riparte dalla notte 1 */
  at: number;
  night: number;
  stashed: { kind: ItemKind; by: string; value: number }[];
  lost: { kind: ItemKind; by: string }[];
  /** la roba pesante finita nella stash invece che dallo Zio Tolea (depot.ts) */
  kept?: { kind: ItemKind; by: string; value: number }[];
  /** quanto valeva la roba per lo Zio Tolea, prima che si tenesse la sua parte (FENCE_CUT); nel colpo non c'è */
  worth?: number;
  earned: number;
  arrested: string[];
  /** saltati su una mina, e quanto sono costati i funerali */
  dead: string[];
  funerals: number;
  /** grado nuovo raggiunto stanotte (indice in RANKS) */
  promoted?: number;
  /** cauzioni pagate */
  bail: number;
  /** la macchina era rimasta a Navi: quanto è costato farla riportare (bridge.ts) */
  tow?: number;
  /** nessuno è rimasto in piedi: tutti arrestati o saltati in aria */
  allOut: boolean;
  /** presi tutti e cauzione non pagabile, o la seconda quota mancata: progressione azzerata */
  gameOver: boolean;
  /** a che punto è la quota della settimana */
  quota?: QuotaNews;
  /** stamattina Filipp ha scritto che cerca una cosa (wish.ts) */
  wish?: ItemKind;
  /** era il colpo in banca: com'è andata */
  heist?: HeistResult;
}

export interface LobbyState {
  phase: Phase;
  hostId: string | null;
  seed: number;
  players: LobbyPlayer[];
  gang: GangState;
  /** di chi è il salvataggio su cui si gioca, e quale dei suoi */
  save: { owner: string; slot: number };
  /** è giorno e quello del salvataggio non c'è: il suo nome. Senza di lui non si esce */
  waiting?: string;
  /** ms di notte già trascorsi (solo in fase night), per l'orologio */
  nightElapsed: number;
  /** ms passati dall'inizio del giorno (fase lobby) */
  dayElapsed: number;
  lastNight: NightSummary | null;
  /** Filipp è venuto a portare il biglietto (wish.ts) */
  filipp?: FilippVisit;
  /** ruoli scelti alla lavagna del colpo, per giocatore */
  heistRoles?: Record<string, HeistRole>;
}

/** Dove si trova un oggetto. Assente dalla mappa = ancora al suo posto nell'appartamento. */
export type ItemState =
  | { at: 'world'; pos: Vec3 }
  | { at: 'held'; by: string }
  | { at: 'stash' }
  /** nel baule della macchina, o nel vano del furgone (trunk.ts): dove sta di preciso lo decide chi lo disegna */
  | { at: 'trunk' }
  /** legato sul portapacchi del motorino di Fred: un oggetto pesante alla volta */
  | { at: 'moped' }
  /** sulla barca a motore rubata al porto (harbour.ts), nell'ordine in cui è stato caricato */
  | { at: 'barca'; n: number }
  /** legato nel sidecar di una moto, quella con questo `apt` (SidecarState): uno alla volta, e nessuno seduto */
  | { at: 'sidecar'; apt: string };

export interface WorldState {
  /** seed del bottino di questa notte (cambia ogni notte) */
  lootSeed: number;
  openDoors: string[];
  /**
   * case «aperte» (la roba si prende) con la porta chiusa: villette in cui si è entrati dalla finestrella della cantina,
   * o porte accostate dopo averle aperte
   */
  shut?: string[];
  /** porte chiuse ma non a chiave: accostate da voi, o da chi è rientrato senza dare la mandata. Si aprono senza scasso */
  unlocked?: string[];
  /** chi stanotte ha saltato l'orario perché disturbato (chiavi di abitante, shifts.ts): resta in casa, sveglio */
  offShift?: string[];
  /**
   * alla festa di nozze di stanotte (partyVilla in items.ts) adesso c'è la rissa: chi l'ha fatta scoppiare. Finché dura
   * la musica tace e il rumore conta; se il ladro sparisce si calmano (partyCalm)
   */
  partyCaos?: string;
  /** chi gli invitati hanno visto rubare: inseguono solo loro, e anche dopo li riconoscono */
  partyWanted?: string[];
  /** qualcuno ha sparato: scappano tutti, nessuno insegue più, e la festa è finita fino a domani */
  partyPanic?: boolean;
  /** barricate delle scale crollate già sfondate dal Forte (numero interno del palazzo, COLLAPSED_STAIRS) */
  barricades?: number[];
  /** villette col lucchetto del cancello tagliato (id dell'appartamento, villaId) */
  gates?: string[];
  items: Record<string, ItemState>;
  stashValue: number;
  /** abitanti non più nel sonno profondo: 1 si gira nel letto, 2 sveglio (in piedi) */
  residents: Record<string, ResidentLevel>;
  /** trappole già scattate, "aptId:numero" (vedi trapKey) */
  sprung: string[];
  /** palazzi ancora in allarme per i furti delle notti prima (numero del palazzo) */
  hot: number[];
  /** cosa sta facendo chi è sveglio (assente = a letto) */
  rmode: Record<string, ResidentState>;
  /** trappole disarmate, "aptId:numero" */
  disarmed: string[];
  /** posti chiusi già aperti, "aptId:tipo"; mobili frugati, "aptId:mN" (N: il mobile nella casa) */
  opened: string[];
  /** chi è steso (o morto) e dove è finito: vedi bodyKey. Gli abitanti storditi stanno in rmode */
  bodies: Record<string, BodyState>;
  /** appartamenti col telefono spaccato: da lì non chiama più nessuno */
  phones: string[];
  /** appartamenti con l'acquario spaccato (uno per casa al massimo) */
  tanks: string[];
  /** i rumori sentiti da chi fa il giro sulle navi del porto (harbour.ts), per numero */
  heard?: Record<number, Heard[]>;
  /** al porto suona la sirena: da che secondo della notte */
  siren?: number;
  /** stanotte non è una notte normale: è il colpo in banca (heist.ts) */
  heist?: HeistState;
}

/**
 * Chi può finire a terra ed essere sollevato dal Forte, per nome: «casa:a1-2-L» l'abitante, «cane:a1-2-L» il
 * suo cane, «passante:3», «randagio:1», «milite:m0-1», «compagno:<id>».
 */
export type BodyKind =
  | 'casa'
  | 'cane'
  | 'passante'
  | 'randagio'
  | 'milite'
  | 'compagno'
  | 'bimbo'
  | 'neonato'
  // alla festa di nozze, per numero
  | 'invitato'
  // la portinaia della scala, per palazzo (numero interno)
  | 'portinaia';
export const bodyKey = (kind: BodyKind, id: string | number) => `${kind}:${id}`;
export const bodyOfKey = (key: string) => {
  const cut = key.indexOf(':');
  return { kind: key.slice(0, cut) as BodyKind, id: key.slice(cut + 1) };
};
/** il corpo di chi è stato colpito da uno sparo: null per chi non ne lascia uno (giocatori, agenti, bambini…) */
export function bodyOfHit(h: ShotHit): string | null {
  switch (h.who) {
    case 'resident':
      return bodyKey('casa', h.apt);
    case 'dog':
      return bodyKey('cane', h.apt);
    case 'guest':
      return bodyKey('invitato', h.i);
    case 'porter':
      return bodyKey('portinaia', h.bi);
    case 'walker':
      return bodyKey('passante', h.i);
    case 'stray':
      return bodyKey('randagio', h.i);
    default:
      return null;
  }
}
export interface BodyState {
  dead?: boolean;
  /** un bambino a terra colpito: sparito nel fumo rosso, fino al giorno o alla notte dopo */
  gone?: boolean;
  /** dove si è fermato (lo dice il client di chi l'ha steso) */
  pos?: Vec3;
}

/** per quanti secondi suona il campanello dello zerbino, se nessuno gli stacca il filo [proposta] */
export const TRAP_RING = 24;
/** la trappola numero n dell'appartamento (l'ordine è quello di rollApartment().traps) */
export const trapKey = (apt: string, n: number) => `${apt}:${n}`;

/**
 * Cosa fa un abitante sveglio, deciso dal server (uguale per tutti); i client lo animano.
 * - controlla: si alza con la luce e va a vedere da dove veniva il rumore (at)
 * - insegue: ti ha visto (target); il nonno con la scopa, l'ubriaco tira la bottiglia
 * - telefona: chiama la milizia dal telefono di casa (la nonna se ti vede; chiunque, quando si
 *   rialza dopo che l'avete steso). Lo fermano una pistola puntata, lo scotch, o il telefono spaccato
 * - mani-su: gli punti la pistola: fermo, zitto; un compagno può stenderlo da dietro
 * - a-terra: steso per un po'
 * - in-braccio: il Forte (target) l'ha sollevato
 * - morto: per un colpo d'arma, o caduto dal balcone; stanotte non c'è più niente da fare
 * - legato: con lo scotch, per tutta la notte
 * - scappa: senza telefono si rintana in un angolo e non fa più niente
 */
export type ResidentMode =
  | 'controlla'
  | 'insegue'
  | 'telefona'
  | 'mani-su'
  | 'a-terra'
  | 'legato'
  | 'scappa'
  | 'in-braccio'
  | 'morto'
  /** l'abitante armato ti punta (target) e prende la mira: poi spara (resShot) */
  | 'mira';
export interface ResidentState {
  mode: ResidentMode;
  at?: Vec3;
  target?: string;
}

/** 0 dorme, 1 si gira nel letto (si accende la luce), 2 sveglio: si alza */
export type ResidentLevel = 0 | 1 | 2;
/** sonno che si perde al secondo per unità di rumore (vedi design: camminare piano accanto al letto
 * sveglia in ~25 s, correre in ~3 s, accovacciati mai) */
export const WAKE_RATE = 0.08;
export const WAKE_DECAY = 0.02;
export const WAKE_STIR = 0.35;

/** i gesti brevi delle mani, e quello che si fa tenendo E (client/src/characters/gestures.ts) */
export const ACT_KINDS = ['take', 'push', 'press', 'hit', 'eat', 'throw', 'drop'] as const;
export type Act = (typeof ACT_KINDS)[number];
export const WORK_KINDS = ['grab', 'heave', 'pick', 'feed'] as const;
export type Work = (typeof WORK_KINDS)[number];

export interface PlayerState {
  id: string;
  name: string;
  role: Role | null;
  pos: Vec3;
  yaw: number;
  /** oggetto grosso portato in mano, visibile agli altri */
  carry: ItemKind | null;
  /** dove sta la roba trascinata (corpo fisico di chi la tiene), per vederla oscillare */
  held?: Held;
  /** vestiti scelti nell'armadio */
  outfit?: Outfit;
  /** fuori gioco per stanotte: arrestato, o morto (dead) */
  arrested: boolean;
  dead?: boolean;
  /** a terra (ragdoll): pos è dove sta il suo busto */
  down?: boolean;
  /** arma in mano; nel colpo in banca anche quanto punta in su (rad), e se sta ricaricando */
  weapon?: Weapon;
  pitch?: number;
  reload?: boolean;
  /** accovacciato e torcia accesa: la milizia ci vede meno o di più */
  crouch?: boolean;
  torch?: boolean;
  /** chiuso in un armadio: non lo vede nessuno */
  hidden?: boolean;
  /** ha una sigaretta accesa in bocca */
  smoke?: boolean;
  /** sta tenendo premuto E: che lavoro fanno le mani */
  work?: Work;
  /** seduto sul divano o in poltrona nel garage: che posto (world/garage/layout.ts, couchSeats) */
  sit?: number;
  /** il Forte: chi tiene sollevato, e dov'è il suo busto */
  lift?: { body: string; pos: Vec3 };
}

/** posizione e rotazione (quaternione) della roba trascinata */
export interface Held {
  pos: Vec3;
  rot: [number, number, number, number];
}

/** Un agente della milizia, simulato dal client del capo. */
export interface NpcState {
  id: string;
  pos: Vec3;
  yaw: number;
  /** down: a terra (investito o colpito), si rialza da solo (se non è out) */
  mode: 'arrive' | 'search' | 'chase' | 'leave' | 'down';
  /** la spinta che l'ha steso (solo se down): il ragdoll parte uguale per tutti */
  push?: Vec3;
  /** impallinato per bene: stanotte non si rialza */
  out?: boolean;
  /** la macchina dell'equipaggio (ferma o in corsa), finché è nel quartiere */
  car?: { pos: Vec3; yaw: number };
  /** è in macchina: 0 al volante, 1 di fianco */
  seat?: 0 | 1;
  /** insegue in macchina, ma vi ha persi di vista */
  lost?: true;
  /** la barra dell'arresto in macchina (0..1), su chi guida la volante: la decide il capo */
  bar?: number;
  /** chi sta inseguendo (id del giocatore): così ognuno sa se ce l'hanno con lui */
  prey?: string;
  /** ha intravisto qualcuno, ma non sa ancora chi è: quanto manca a riconoscerlo (0..1) */
  doubt?: { id: string; n: number };
  /** dove vi ha visti l'ultima volta (x, z), finché vi cerca lì attorno */
  spot?: [number, number];
}

export type ClientMessage =
  | {
      t: 'join';
      room: string;
      /** banda persistente: il server Discord (guild) o la stanza in modalità mock */
      gang: string;
      accessToken?: string;
      mockUser?: { id: string; name: string };
      /** la chiave di prima (welcome), se era caduta la linea: il posto è ancora suo */
      resume?: string;
      /** scelto alla porta: la partita in cui entrare (GameInfo.id) */
      game?: string;
      /** scelto alla porta: si ospita, su questo dei propri salvataggi */
      host?: number;
    }
  /** alla porta, prima di entrare: che partite ci sono e che salvataggi ho. Dopo la prima volta si richiede senza dati */
  | {
      t: 'games';
      room?: string;
      gang?: string;
      accessToken?: string;
      mockUser?: { id: string; name: string };
      /** butta via uno dei propri salvataggi */
      drop?: number;
    }
  | { t: 'role'; role: Role | null }
  /** i salvataggi del capo: vederli, caricarne uno (di giorno), buttarlo via */
  | { t: 'save'; act: SaveAct; slot?: number }
  | { t: 'ready'; ready: boolean }
  | { t: 'start' }
  | { t: 'buy'; upgrade: UpgradeId }
  /** dallo Zio Tolea, di giorno: il ponte di Navi giù per la notte (bridge.ts) */
  | { t: 'bridge' }
  /** si versa una parte della quota della settimana, allo Zio Tolea (quota.ts) */
  | { t: 'quota'; amount: number }
  /** la soffiata sui turni di Navi, dallo Zio Tolea (shifts.ts) */
  | { t: 'shiftTip' }
  /** ho finito di vedere Filipp che porta il biglietto (wish.ts) */
  | { t: 'filippSeen' }
  /** una spesa facoltativa (extras.ts); di notte, «lamiere» da Ponchutov: il samovar che ho in mano, e le salda gratis */
  | { t: 'extra'; buy: ExtraId }
  /** a nuoto nel lago: la roba che avevo in mano e nelle borse è andata a fondo */
  | { t: 'sink'; items: string[] }
  /** all'armadio: compra per sé (vedi offerOf) */
  | { t: 'gear'; buy: string }
  /** allo Sputnik, di giorno: compra per sé, coi soldi della banda */
  | { t: 'grocery'; buy: GroceryId | MarketToolId }
  /** allo Sputnik, di giorno: vende la roba della stash che ha in mano (depot.ts) */
  | { t: 'depotSell'; item: string }
  /** mangia o beve un pezzo della propria spesa (tasti 1–5) */
  | { t: 'eat'; what: GroceryId }
  /** attrezzi da portare alla cintura */
  | { t: 'equip'; tools: ToolId[] }
  /** di giorno, l'Armato: quale arma si porta stanotte (una sola) */
  | { t: 'arm'; weapon: Weapon }
  | {
      t: 'move';
      pos: Vec3;
      yaw: number;
      carry: ItemKind | null;
      held?: Held;
      crouch?: boolean;
      torch?: boolean;
      hidden?: boolean;
      down?: boolean;
      weapon?: Weapon;
      pitch?: number;
      reload?: boolean;
      smoke?: boolean;
      work?: Work;
      sit?: number;
      /** dov'è il busto di chi tengo sollevato */
      lift?: Vec3;
    }
  /** ho fatto un gesto con le mani: lo devono vedere anche gli altri */
  | { t: 'gesture'; act: Act }
  /** il Forte solleva qualcuno, e poi lo lancia (vel piccola: lo posa) */
  | { t: 'lift'; body: string }
  | { t: 'hurl'; pos: Vec3; vel: Vec3 }
  /** chi ho steso si è fermato: dove, e da quanti metri è caduto */
  | { t: 'landed'; body: string; pos: Vec3; fall: number }
  /** quiet: entrato in una villetta dalla finestrella, la porta di casa resta chiusa */
  | { t: 'open'; door: string; quiet?: boolean }
  /** accosta la porta di una casa già aperta (Navi e villette) */
  | { t: 'close'; door: string }
  /** chi abita lì è appena rientrato (shifts.ts): lo dice chi lo vede arrivare, il server decide una volta sola */
  | { t: 'rientro'; apt: string; at: Vec3 }
  /** alla festa di nozze mi hanno visto fare qualcosa di strano (o vestito male due volte): rissa */
  /** alla festa: mi hanno visto rubare (o ho sparato, `panic`) */
  | { t: 'partyCaos'; at: Vec3; panic?: boolean }
  /** nella rissa: mi stanno ancora vedendo (una volta al secondo) */
  | { t: 'partySeen' }
  /** qualcuno deve venire a vedere: un rumore forte in casa, o me vestito male (`me`) */
  | { t: 'partyCheck'; at: Vec3; me?: boolean }
  /** giacca e scarpe in prestito dallo stender della festa */
  | { t: 'partyDress' }
  /** la portinaia sveglia del palazzo bi mi ha visto (game/porters.ts) */
  | { t: 'porter'; bi: number }
  /** chi fa il giro della nave ha sentito il mio rumore (harbour.ts) */
  | { t: 'heard'; bi: number }
  /** la roba pesante che ho in mano, sulla barca rubata */
  | { t: 'boatLoad'; item: string }
  /** la roba pesante che ho in mano, nel sidecar di quella moto (il suo `apt`) */
  | { t: 'sidecarLoad'; item: string; apt: string }
  /** nell'ufficio NAVI, di giorno: una guardia mi vede, punto l'arma a un impiegato, una guardia mi ha sparato */
  | { t: 'office'; act: OfficeAction }
  /** municipio, chiesa e mercato di Navi, di notte: la porta o la cassaforte scassinata (places.ts) */
  | { t: 'place'; place: string; act: PlaceAct }
  /** il colpo in banca: ruoli, porte, allarme, trapano, oro (heist.ts) */
  | { t: 'heist'; act: HeistAct }
  /** il Forte ha finito di sfondare la barricata della scala crollata */
  | { t: 'barricade'; bi: number }
  /** tagliato il lucchetto del cancello della villetta */
  | { t: 'gate'; apt: string }
  /** guido coi fari accesi puntati sulle finestre della villetta apt: il padre si sveglia */
  | { t: 'headlights'; apt: string }
  /** ho svegliato il nonno che dorme nel capanno della villetta apt (game/shedGuards.ts) */
  | { t: 'guard'; apt: string }
  /** il nonno del capanno col fucile mi ha sparato: mi ha preso? (lo dice chi era mirato) */
  | { t: 'guardShot'; apt: string; hit: boolean }
  | { t: 'pick'; item: string }
  | { t: 'drop'; item: string; pos: Vec3 }
  | { t: 'stash'; items: string[] }
  | { t: 'endNight' }
  /** un aiuto della dev hour (dev.ts): il server controlla la password */
  | { t: 'dev'; pass: string; act: DevAct }
  /** rumore fatto dal giocatore (somma dell'ultimo mezzo secondo) */
  | { t: 'noise'; pos: Vec3; amount: number; why?: NoiseCause }
  /** quanto rumore è arrivato all'abitante di un appartamento (già pesato da muri e distanza),
   * più la torcia puntata in faccia */
  | { t: 'disturb'; apt: string; amount: number }
  /** ho fatto scattare una trappola */
  | { t: 'trap'; apt: string; n: number }
  /** ho finito di disarmarne una */
  | { t: 'disarm'; apt: string; n: number }
  /** telefono dell'ingresso spaccato */
  | { t: 'smash'; apt: string }
  /** acquario spaccato, con una botta o con uno sparo */
  | { t: 'tank'; apt: string }
  /** legato con lo scotch chi è a terra o con le mani in alto */
  | { t: 'tie'; apt: string }
  /** steso da dietro chi ha le mani in alto (mentre glielo tiene puntato un altro) */
  | { t: 'ko'; apt: string }
  /** ho aperto un posto chiuso (cassaforte, baule…) */
  | { t: 'unlock'; apt: string; secret: SecretKind }
  /** ho frugato nel mobile numero n dell'appartamento (cassetti, ante: chiunque, a mano) */
  | { t: 'rummage'; apt: string; n: number }
  /** un passante investito dalla macchina (lo decide chi guida) */
  /** chi guida ha investito un passante (o un randagio: stray) */
  | { t: 'walker'; i: number; push: Vec3; stray?: boolean }
  /** un bambino preso dalla macchina: sparisce nel fumo rosso (lo decide chi guida) */
  | { t: 'kid'; i: number }
  /** troppo rumore vicino a un bambino della culla (chiave neonato:…): si mette a piangere */
  | { t: 'cry'; key: string; pos: Vec3 }
  /**
   * un bambino è finito sotto la macchina (lo dice chi guida), o lanciato a più di 5 m ha sbattuto contro qualcosa
   * (lo dice chi l'ha lanciato, con dove)
   */
  | { t: 'kidMist'; body: string; pos?: Vec3 }
  /** solo dal capo: stato degli agenti e arresti */
  | { t: 'npcs'; npcs: NpcState[] }
  | { t: 'arrest'; id: string; by: string }
  /** sono caduto (investito, colpito): gli altri vedono il ragdoll */
  | { t: 'fall'; pos: Vec3; yaw: number; push: Vec3 }
  /** ho colpito qualcuno (giocatore o agente) con la roba lanciata o trascinata */
  | { t: 'whack'; target: string; push: Vec3 }
  /** salire in macchina (posto) o scendere (null) */
  | { t: 'seat'; seat: number | null }
  /** Fred sale sul suo motorino (true) o scende (false) */
  | { t: 'mopedRide'; on: boolean }
  /** lega sul portapacchi del motorino la roba pesante che si ha in mano */
  | { t: 'mopedTie'; item: string }
  /** salgo sulla (o scendo dalla) moto col sidecar */
  | { t: 'sidecarRide'; on: boolean; which?: JobRide | typeof GANG_MOTO_ID | typeof BOAT_ID }
  /** il furgone: legare o slegare quello rotto; in quello della banda, caricare o tirare giù l'ultima cosa */
  | { t: 'van'; act: 'hook' }
  | { t: 'trunk'; act: 'unload' }
  | { t: 'trunk'; act: 'load'; item: string }
  /** solo da chi la guida: dove sta la moto col sidecar */
  | {
      t: 'sidecar';
      pos: Vec3;
      yaw: number;
      speed: number;
      throttle: number;
      steer: number;
      tilt?: number;
    }
  /** solo da chi guida il motorino: dove sta e come va */
  | ({ t: 'moped' } & Omit<MopedState, 'rider'>)
  /** solo da chi guida: dove sta la macchina */
  | {
      t: 'car';
      pos: Vec3;
      rot: [number, number, number, number];
      vel: Vec3;
      throttle: number;
      steer: number;
      horn: boolean;
      hand?: boolean;
      dark?: boolean;
      susp?: number[];
      gear?: number;
      rpm?: number;
      ride?: number;
    }
  /** comandi dentro e attorno alla macchina: il proprio finestrino (0–1), la radio (dai posti
   * davanti; tape: id del video di YouTube da far partire), il baule (da fuori, vicino) */
  | { t: 'carCtl'; window?: number; radio?: number; trunk?: boolean; tape?: string }
  /** ponte, vernice, saracinesca, luce e radio del garage */
  | { t: 'garage'; action: GarageAction }
  /** l'ascensore del palazzo 19: chiamato da un pianerottolo, o il piano scelto da dentro (0 = piano terra) */
  /** items: la roba posata in cabina, che parte con lei (la sceglie chi chiama, il server controlla il piano) */
  | { t: 'elevator'; floor: number; items?: string[] }
  /** vestiti nuovi dall'armadio del garage (solo di giorno) */
  | { t: 'outfit'; outfit: Outfit }
  /** colpo dell'Armato: da dove a dove (per il lampo, il botto) e chi ha preso */
  | {
      t: 'shot';
      weapon: Weapon;
      from: Vec3;
      to: Vec3;
      hits: ShotHit[];
      /** pistola a piombini: gli abitanti che hanno visto sparare (capiscono che è finta) */
      saw?: string[];
      /** nel colpo: col silenziatore */
      quiet?: boolean;
    }
  /** un abitante in piedi mi ha intravisto: viene a controllare lì */
  | { t: 'suspect'; apt: string; at: Vec3 }
  /** un abitante sveglio mi vede (lo manda chi è visto, ogni tanto finché lo vede) */
  | { t: 'spot'; apt: string; at: Vec3 }
  /** gli sto puntando la pistola addosso */
  | { t: 'aim'; apt: string }
  /** l'abitante armato che mi mirava ha sparato: mi ha preso? (lo dice chi era mirato) */
  | { t: 'resShot'; apt: string; hit: boolean }
  /** roba mollata nel baule aperto: dove si è fermata, rispetto alla macchina */
  | { t: 'stow'; item: string };

export type ServerMessage =
  /** key: serve a caricare le cassette via HTTP (server/src/tapes.ts) */
  /** alla porta: le partite aperte in questa chiamata, i salvataggi di chi guarda e quali sono già aperti */
  | { t: 'games'; games: GameInfo[]; saves: SaveInfo[]; busy: number[] }
  /** room: la partita in cui si è entrati, da ridire se cade la linea */
  | {
      t: 'welcome';
      selfId: string;
      key: string;
      room: string;
      lobby: LobbyState;
      world: WorldState;
    }
  | { t: 'lobby'; lobby: LobbyState }
  /** al capo: i suoi salvataggi */
  | { t: 'saves'; saves: SaveInfo[] }
  | { t: 'world'; world: WorldState }
  | { t: 'door'; door: string; by: string; quiet?: boolean }
  | { t: 'shut'; door: string; by: string }
  /** chi è rientrato non ha dato la mandata: quella porta si apre senza scasso */
  | { t: 'unlocked'; door: string }
  | { t: 'partyCaos'; by: string; at: Vec3; panic?: boolean }
  /** la rissa è finita: tornano a tavola */
  | { t: 'partyCalm' }
  /** un invitato va a vedere lì; `by`: segue questo giocatore, per accompagnarlo fuori */
  | { t: 'partyCheck'; at: Vec3; by?: string }
  /** l'ascensore del palazzo 19 parte (o riapre le porte): lift.t sono i secondi già passati; by chi l'ha chiamato */
  | { t: 'elevator'; elevator: ElevatorState; by?: string }
  | { t: 'item'; item: string; state: ItemState | null; by: string }
  /** un altro giocatore è caduto: ragdoll al suo posto per qualche secondo */
  | { t: 'fall'; id: string; pos: Vec3; yaw: number; push: Vec3 }
  /** qualcuno ti ha colpito (a te giocatore, o all'agente target se sei il capo) */
  | { t: 'whack'; target: string; push: Vec3 }
  | { t: 'stashValue'; value: number }
  | {
      t: 'snapshot';
      players: PlayerState[];
      npcs: NpcState[];
      /** i palazzi dove qualcuno ha sentito qualcosa (server/src/room/alarm.ts) */
      alarm: BlockAlarm[];
      car: CarState;
      moped: MopedState;
      /** la moto col sidecar di stanotte (se c'è) */
      sidecar?: SidecarState | null;
      /** il furgone delle armi e l'auto della fuga da rubare (heistJobs.ts), con apt 'van' o 'auto' */
      rides?: SidecarState[];
      /** il furgone rotto, finché non è da Ponchutov (van.ts) */
      van?: SidecarState | null;
      /** la moto della banda, se l'ha comprata (mechanic.ts) */
      moto?: SidecarState | null;
      /** la barca a motore del porto, di notte (harbour.ts) */
      boat?: SidecarState | null;
      garage: GarageState;
      /** l'ufficio NAVI, di giorno (shared/src/office.ts) */
      office?: OfficeState;
      /** le guardie della banca: nel colpo, o di giorno quando c'è qualcuno dentro */
      bank?: GuardNet[];
      /** orologio del server (ms): la vita del quartiere va a tempo per tutti */
      now: number;
    }
  /** il colpo in banca: lo stato intero, quando cambia (di giorno: la banca aperta ai clienti) */
  | { t: 'heist'; heist: HeistState }
  | { t: 'heistDoor'; d: string; how: string; by: string }
  /** una guardia della banca ha sparato a target */
  | { t: 'heistShot'; k: string; target: string; hit: boolean }
  /** un colpo di chi gioca si è fermato sullo scudo o sulla corazza; broke: scudo spaccato, o visiera saltata */
  | {
      t: 'heistBlock';
      k: string;
      what: 'scudo' | 'corazza';
      left: number;
      broke: boolean;
      by: string;
    }
  /** è arrivata un'altra squadra, da quella porta */
  | { t: 'heistWave'; n: number; gate: BankGate; first: boolean; kinds?: GuardKind[] }
  /** fra un attimo (all'ora at del server) entrano da quella grata o da quel muro (BankPlan.breaches) */
  | { t: 'heistBreach'; n: number; i: number; at: number; first: boolean; kinds: GuardKind[] }
  /** una guardia ha tirato un lacrimogeno (coordinate della banca) */
  | { t: 'heistGas'; k: string; x: number; z: number }
  /** qualcuno ha fischiato, nella banca */
  | { t: 'heistWhistle'; pos: Vec3; by: string }
  | { t: 'heistPhoto'; what: HeistPhoto; by: string }
  /** di giorno: la guardia ti accompagna fuori dalla banca */
  | { t: 'heistOut'; id: string }
  /** un setup del colpo è fatto (o il tornitore ha avuto i pezzi) */
  | { t: 'heistSetup'; what: HeistSetup | 'pezzi'; by: string }
  /** nell'ufficio NAVI una guardia ha sparato a target */
  | { t: 'officeShot'; g: number; target: string; hit: boolean }
  /** di giorno, nell'ufficio: preso dalla milizia o colpito da una guardia. Si risveglia alla base, la banda paga */
  | { t: 'officeOut'; id: string; why: 'preso' | 'sparato'; fine: number }
  /** un vicino si è svegliato e urla */
  | { t: 'shout'; pos: Vec3 }
  /** by ha allertato i vicini facendo what (who: chi ha svegliato) */
  | { t: 'blame'; by: string; what: BlameWhat; who?: ResidentKind }
  /** l'abitante di un appartamento cambia stato (si gira, si sveglia, si riaddormenta) */
  | { t: 'resident'; apt: string; level: ResidentLevel; by: string }
  | { t: 'trap'; apt: string; n: number; trap: TrapKind; by: string }
  /** `by` ha fatto un gesto; radio: ha toccato l'autoradio, dal suo posto */
  | { t: 'gesture'; act: Act | 'radio'; by: string }
  | {
      t: 'shot';
      weapon: Weapon;
      from: Vec3;
      to: Vec3;
      by: string;
      hits: ShotHit[];
      quiet?: boolean;
    }
  | { t: 'disarmed'; apt: string; n: number; trap: TrapKind; by: string }
  | { t: 'phone'; apt: string; by: string }
  /** solo a chi l'ha adoperato: un attrezzo si è consumato di un uso (0 = si è rotto o è finito) */
  | { t: 'worn'; tool: ToolId; left: number }
  /** solo a chi l'ha preso: un attrezzo trovato in una casa è suo; `belt`: c'era posto alla cintura */
  | { t: 'foundTool'; tool: ToolId; belt: boolean }
  | { t: 'opened'; apt: string; secret: SecretKind | 'combinazione'; by: string }
  | { t: 'rummaged'; apt: string; n: number; by: string }
  | { t: 'tank'; apt: string; by: string }
  /** il biliardo com'è adesso; con shot, il tiro che l'ha portato lì, e da dove partivano le palle */
  | { t: 'table'; table: TableState; shot?: TableShot; from?: Ball[]; won?: TableWin }
  /** la stecca di chi sta mirando (by): verso dove, e quanto l'ha tirata indietro (0–1) */
  | { t: 'cue'; by: string; dx: number; dz: number; pull: number }
  /** un passante va a terra */
  | { t: 'walker'; i: number; push: Vec3; by: string; stray?: boolean }
  /** un bambino sparito nel fumo rosso (investito) */
  | { t: 'kid'; i: number; by: string }
  /** un bambino della culla piange, per secs secondi (e intanto fa rumore: lo conta il server) */
  | { t: 'cry'; key: string; secs: number }
  /** la banda ha preso un achievement (by: il nome di chi l'ha fatto) */
  | { t: 'trophy'; id: TrophyId; by: string }
  | { t: 'rmode'; apt: string; state: ResidentState | null; by: string }
  /** l'abitante armato ha sparato a target (preso o no) */
  | { t: 'resShot'; apt: string; target: string; hit: boolean }
  /** qualcuno è steso, morto, o si rialza (null) */
  | { t: 'body'; body: string; state: BodyState | null; by: string }
  /** il Forte (by) l'ha lanciato: da dove, e quanto forte */
  | { t: 'hurl'; body: string; pos: Vec3; vel: Vec3; by: string }
  /** qualcuno ha chiamato la milizia: arriva fra MILITIA_DELAY secondi */
  | { t: 'call'; pos: Vec3; id: string; backup?: true }
  /** la portinaia del palazzo bi ha visto by: alza la cornetta (la milizia arriva dopo PORTER_PHONE_MS) */
  | { t: 'porter'; bi: number; by: string }
  | { t: 'heard'; bi: number; noise: Heard }
  /** la sirena del porto: a che secondo della notte */
  | { t: 'siren'; at: number }
  /** la barricata della scala crollata del palazzo bi è sfondata, da `by` */
  | { t: 'barricade'; bi: number; by: string }
  /** il cancello della villetta apt è aperto, da `by` */
  | { t: 'gate'; apt: string; by: string }
  /** il nonno del capanno è sveglio (l'ha svegliato by); col fucile prende la mira su `aim` */
  | { t: 'guard'; apt: string; by: string; aim?: string }
  /** il nonno del capanno ha sparato a target */
  | { t: 'guardShot'; apt: string; target: string; hit: boolean }
  /** fuori gioco per stanotte: preso dalla milizia, o saltato su una mina (dead) */
  | { t: 'arrested'; id: string; pos: Vec3; by: string; dead?: boolean }
  /** id ha consumato un pezzo della sua spesa (lì dov'è, pos): il suo client ne applica l'effetto */
  | { t: 'ate'; id: string; what: GroceryId; pos: Vec3 }
  /** dev: chi lo riceve si ritrova lì, a terra, sceso da qualunque mezzo (server/src/room/dev.ts) */
  | { t: 'devTp'; x: number; z: number; yaw: number }
  | { t: 'toast'; text: Txt | string }
  | { t: 'error'; message: Txt | string };
