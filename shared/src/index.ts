// Contratto di rete condiviso fra client e server.
import type { ItemKind } from './items';

export * from './rng';
export * from './items';

export const TICK_RATE = 20; // snapshot al secondo inviati dal server
export const WS_PATH = '/api/ws';
export const MAX_PLAYERS = 5;
export const CITY_SEED = 1996;

/** Una notte: dalle 01:00 alle 05:00 sull'orologio della videocamera, in circa 7 minuti veri. */
export const NIGHT_REAL_MS = 7 * 60 * 1000;
export const NIGHT_START_HOUR = 1;
export const NIGHT_HOURS = 4;
/** Il garage della banda, in coordinate del mondo (deve combaciare con client/src/world/city.ts). */
export const BASE_ZONE = { x0: -100, x1: -91, z0: 18, z1: 30 };
export const inBase = (p: Vec3) =>
  p[0] > BASE_ZONE.x0 - 0.5 &&
  p[0] < BASE_ZONE.x1 + 0.5 &&
  p[2] > BASE_ZONE.z0 - 0.5 &&
  p[2] < BASE_ZONE.z1 + 1.5 &&
  p[1] < 2.5;

/** La macchina della banda: posti (0 = chi guida) e dove la si trova la prima volta, davanti al garage. */
export const CAR_SEATS = 4;
export const CAR_HOME: { pos: Vec3; rot: [number, number, number, number] } = {
  pos: [-93, 0.6, 36],
  rot: [0, 0, 0, 1],
};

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
}

/** Allarme del vicinato (0-100): sopra SHOUT qualcuno si sveglia, sopra CALL chiama la milizia. */
export const ALARM_SHOUT = 30;
export const ALARM_CALL = 60;
export const ALARM_DECAY = 1.2; // al secondo
/** Secondi fra la chiamata e l'arrivo della milizia */
export const MILITIA_DELAY = 20;
/** Cauzione per ogni arrestato, pagata all'alba con la cassa della banda */
export const BAIL = 120;

/** Quota del ricettatore: quanto paga rispetto al valore del bottino. */
export const FENCE_CUT = 0.6;

export const ROLES = ['autista', 'scassinatore', 'armato', 'forte', 'fred'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_INFO: Record<Role, { name: string; bonus: string }> = {
  autista: { name: 'Autista', bonus: 'Corre più veloce, guida meglio (quando avremo i mezzi)' },
  scassinatore: { name: 'Scassinatore', bonus: 'Serrature più rapide e silenziose' },
  armato: { name: 'Armato', bonus: 'Fionda: spegne lampioni, spaventa testimoni' },
  forte: { name: 'Forte', bonus: 'Porta roba grossa senza rallentare, sfonda le porte' },
  fred: { name: 'Fred', bonus: 'Scarso in tutto. Ma nessuno sospetta di Fred' },
};

/**
 * Acquisti della banda, a livelli: restano fra una notte e l'altra. Il livello è quante volte
 * l'upgrade compare in `GangState.upgrades` (così i salvataggi vecchi restano validi).
 */
export const UPGRADES = {
  borsone: {
    name: 'Borsone a quadri',
    levels: [
      'Borsa enorme al posto del sacchetto',
      'Più un secondo sacchetto',
      'Più un carrello della spesa',
    ],
    prices: [300, 550, 900],
  },
  grimaldelli: {
    name: 'Grimaldelli',
    levels: ['Scassinate il 20% più in fretta', 'Il 35% più in fretta', 'La metà del tempo'],
    prices: [350, 650, 1100],
  },
  scarpe: {
    name: 'Scarpe da ginnastica',
    levels: ['Passi più silenziosi', 'Ancora più silenziosi', 'Come gatti'],
    prices: [250, 450, 800],
  },
  pile: {
    name: 'Pile e torce',
    levels: ['Torcia più forte', 'Più forte e più larga', 'Torcia da miliziano'],
    prices: [120, 260, 500],
  },
  radio: {
    name: 'Radio sulla frequenza della milizia',
    levels: ['La milizia ci mette 10 s in più', '20 s in più e la vedi sulla mappa', '30 s in più'],
    prices: [400, 700, 1000],
  },
  soffiate: {
    name: 'Soffiate dal portinaio',
    levels: [
      'Tre case ricche segnate sulla mappa',
      'Cinque case, con cosa c’è dentro',
      'Otto case',
    ],
    prices: [200, 500, 900],
  },
} as const;
export type UpgradeId = keyof typeof UPGRADES;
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

/** Ciò che la banda si porta dietro di notte in notte. */
export interface GangState {
  money: number;
  nights: number;
  upgrades: UpgradeId[];
}

export interface NightSummary {
  night: number;
  stashed: { kind: ItemKind; by: string }[];
  lost: { kind: ItemKind; by: string }[];
  earned: number;
  arrested: string[];
  /** cauzioni pagate */
  bail: number;
  /** tutta la banda arrestata */
  gameOver: boolean;
  /** cauzione non pagabile: progressione azzerata */
  reset: boolean;
}

export interface LobbyState {
  phase: Phase;
  hostId: string | null;
  seed: number;
  players: LobbyPlayer[];
  gang: GangState;
  /** ms di notte già trascorsi (solo in fase night), per l'orologio */
  nightElapsed: number;
  /** ms passati dall'inizio del giorno (fase lobby) */
  dayElapsed: number;
  lastNight: NightSummary | null;
}

/** Dove si trova un oggetto. Assente dalla mappa = ancora al suo posto nell'appartamento. */
export type ItemState = { at: 'world'; pos: Vec3 } | { at: 'held'; by: string } | { at: 'stash' };

export interface WorldState {
  /** seed del bottino di questa notte (cambia ogni notte) */
  lootSeed: number;
  openDoors: string[];
  items: Record<string, ItemState>;
  stashValue: number;
}

export interface PlayerState {
  id: string;
  name: string;
  role: Role | null;
  pos: Vec3;
  yaw: number;
  /** oggetto grosso portato in mano, visibile agli altri */
  carry: ItemKind | null;
  arrested: boolean;
}

/** Un agente della milizia, simulato dal client del capo. */
export interface NpcState {
  id: string;
  pos: Vec3;
  yaw: number;
  /** down: a terra (investito o colpito), si rialza da solo */
  mode: 'arrive' | 'search' | 'chase' | 'leave' | 'down';
  /** è al volante della sua macchina (inseguimento): dove sta la macchina */
  car?: { pos: Vec3; yaw: number };
}

export type ClientMessage =
  | {
      t: 'join';
      room: string;
      /** banda persistente: il server Discord (guild) o la stanza in modalità mock */
      gang: string;
      accessToken?: string;
      mockUser?: { id: string; name: string };
    }
  | { t: 'role'; role: Role | null }
  | { t: 'ready'; ready: boolean }
  | { t: 'start' }
  | { t: 'buy'; upgrade: UpgradeId }
  | { t: 'move'; pos: Vec3; yaw: number; carry: ItemKind | null }
  | { t: 'open'; door: string }
  | { t: 'pick'; item: string }
  | { t: 'drop'; item: string; pos: Vec3 }
  | { t: 'stash'; items: string[] }
  | { t: 'endNight' }
  /** rumore fatto dal giocatore (somma dell'ultimo mezzo secondo) */
  | { t: 'noise'; pos: Vec3; amount: number }
  /** solo dal capo: stato degli agenti e arresti */
  | { t: 'npcs'; npcs: NpcState[] }
  | { t: 'arrest'; id: string; by: string }
  /** sono caduto (investito, colpito): gli altri vedono il ragdoll */
  | { t: 'fall'; pos: Vec3; yaw: number; push: Vec3 }
  /** ho colpito qualcuno (giocatore o agente) con la roba lanciata o trascinata */
  | { t: 'whack'; target: string; push: Vec3 }
  /** salire in macchina (posto) o scendere (null) */
  | { t: 'seat'; seat: number | null }
  /** solo da chi guida: dove sta la macchina */
  | {
      t: 'car';
      pos: Vec3;
      rot: [number, number, number, number];
      vel: Vec3;
      throttle: number;
      steer: number;
      horn: boolean;
    };

export type ServerMessage =
  | { t: 'welcome'; selfId: string; lobby: LobbyState; world: WorldState }
  | { t: 'lobby'; lobby: LobbyState }
  | { t: 'world'; world: WorldState }
  | { t: 'door'; door: string; by: string }
  | { t: 'item'; item: string; state: ItemState | null; by: string }
  /** un altro giocatore è caduto: ragdoll al suo posto per qualche secondo */
  | { t: 'fall'; id: string; pos: Vec3; yaw: number; push: Vec3 }
  /** qualcuno ti ha colpito (a te giocatore, o all'agente target se sei il capo) */
  | { t: 'whack'; target: string; push: Vec3 }
  | { t: 'stashValue'; value: number }
  | { t: 'snapshot'; players: PlayerState[]; npcs: NpcState[]; alarm: number; car: CarState }
  /** un vicino si è svegliato e urla */
  | { t: 'shout'; pos: Vec3 }
  /** qualcuno ha chiamato la milizia: arriva fra MILITIA_DELAY secondi */
  | { t: 'call'; pos: Vec3; id: string }
  | { t: 'arrested'; id: string; pos: Vec3; by: string }
  | { t: 'toast'; text: string }
  | { t: 'error'; message: string };
