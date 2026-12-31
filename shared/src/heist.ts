import type { Txt } from './lang';
import { L, T } from './lang';
import type { Outfit, Role, Vec3 } from './index';
import type { SetupWay } from './heistJobs';
import { hashSeed, mulberry32 } from './rng';
import {
  bankSees,
  type BankPlan,
  BANK_OUT,
  BANK_Y,
  bankPlan,
  bankWorld,
  doorOf,
  doorsOf,
  roomAt,
  ROOM_NAME,
  type BankGate,
  type DoorId,
  type DrillDoor,
  type GuardKind,
  type P3,
} from './heistPlan';
import { VEST_HP, type HeistExtras } from './extras';
import { BRIDGE_HEAD, CHASE_POINTS, SPARE_SPOTS, type HeistChase } from './heistEscape';

// Il colpo alla banca di Navi (docs/colpo-banca.md). Qui c'è tutto quello che server e client devono vedere uguale:
// le piante dell'interno (sotto la mappa), le porte, i posti delle cose, la vista attraverso i muri, le strade fra le
// stanze, i ruoli, lo stato e gli obiettivi. Le guardie le muove il server (server/src/heist.ts).
// Coordinate della banca: x e z dal centro, y dal pavimento; la porta di strada è a +z. Yaw dei modelli: davanti +x.

// ------------------------------------------------------------ ruoli

export const HEIST_ROLES = ['autista', 'hacker', 'scassinatore', 'armato', 'forte'] as const;
export type HeistRole = (typeof HEIST_ROLES)[number];
export const HEIST_ROLE_INFO: Record<HeistRole, { name: Txt; does: Txt }> = {
  autista: {
    name: T(() => L('Autista', 'Driver', 'Conductor')),
    does: T(() =>
      L(
        'Entra con gli altri. Se guida lui, l’auto va più forte e tiene meglio.',
        'Goes in with the others. When they drive, the car is faster and holds better.',
        'Entra con los demás. Si conduce él, el coche corre más y agarra mejor.',
      ),
    ),
  },
  hacker: {
    name: T(() => L('Hacker', 'Hacker', 'Hacker')),
    does: T(() =>
      L(
        'Spegne telecamere e allarme in un attimo, e ricava il codice del caveau.',
        'Kills cameras and alarm in a moment, and works out the vault code.',
        'Apaga cámaras y alarma en un momento, y saca el código de la cámara acorazada.',
      ),
    ),
  },
  scassinatore: {
    name: T(() => L('Scassinatore', 'Lockpicker', 'Cerrajero')),
    does: T(() =>
      L(
        'Apre le serrature in silenzio, e col trapano ci mette la metà.',
        'Opens locks quietly, and drills in half the time.',
        'Abre las cerraduras en silencio, y con el taladro tarda la mitad.',
      ),
    ),
  },
  armato: {
    name: T(() => L('Armato', 'Gunman', 'Pistolero')),
    does: T(() =>
      L(
        'La mitraglietta e più vita: serve quando va male.',
        'The submachine gun and more health: for when it goes wrong.',
        'El subfusil y más vida: para cuando las cosas van mal.',
      ),
    ),
  },
  forte: {
    name: T(() => L('Forte', 'Muscle', 'Forzudo')),
    does: T(() =>
      L(
        'Sfonda porte e cancelli, porta più oro e il samovar senza rallentare.',
        'Breaks doors and gates, carries more gold and the samovar without slowing down.',
        'Revienta puertas y rejas, y carga más oro y el samovar sin ir más lento.',
      ),
    ),
  },
};

// ------------------------------------------------------------ i setup

export const HEIST_SETUPS = [
  'van',
  'auto',
  'trapano',
  'recon',
  'silenziatori',
  'mirini',
  'sacchi',
  'moto',
] as const;
export type HeistSetup = (typeof HEIST_SETUPS)[number];
/** i lavori sulle armi: li fa il tornitore, e se ne porta uno solo alla volta (Phil, 26 dicembre) */
export const GUN_WORK = ['silenziatori', 'mirini'] as const;
export type GunWork = (typeof GUN_WORK)[number];
/** coi mirini le armi della banda fanno il 20% di danno in più (Phil, 26 dicembre) */
export const OPTICS_DMG = 1.2;
/** senza questi il colpo non parte */
export const HEIST_NEEDS: HeistSetup[] = ['van', 'auto', 'trapano'];
/** i posti dell'auto (CAR_SEATS sta in index.ts, che importa questo file) */
export const CAR_SEATS_HEIST = 4;
/** in cinque in auto non ci si sta: serve anche la moto col sidecar (Phil, 24 dicembre) */
export const heistNeeds = (crew: number): HeistSetup[] =>
  crew > CAR_SEATS_HEIST ? [...HEIST_NEEDS, 'moto'] : HEIST_NEEDS;
/** quanti carichi stanno nella barchetta [proposta] */
export const MOTO_LOADS = 6;

/** quello che la banda ha preparato (GangState.heist) */
export interface HeistPrep {
  /** la banca di adesso: cambia dopo un colpo riuscito */
  seed: number;
  done: HeistSetup[];
  /** cose fotografate di giorno (PHOTOS) */
  photos: HeistPhoto[];
  /** i pezzi dati al tornitore: la notte (GangState.nights) in cui li ha avuti */
  parts?: number;
  /** quale dei due lavori si chiede al tornitore: si sceglie sulla lavagna (gunWork in heistJobs.ts) */
  order?: GunWork;
  /** i setup presi per la strada comoda, che nel colpo si paga (heistJobs.ts) */
  how?: SetupWay[];
  wins: number;
  /** il samovar d'oro è in garage */
  samovar?: boolean;
  /** un colpo è riuscito con la moto già preparata: Ponchutov ne vende una (mechanic.ts) */
  moto?: boolean;
  /** le spese facoltative già pagate per il prossimo colpo: si usano una volta (extras.ts) */
  extras?: HeistExtras;
}
export const freshPrep = (seed: number): HeistPrep => ({ seed, done: [], photos: [], wins: 0 });

export const HEIST_PHOTOS = ['telecamere', 'guardie', 'quadro', 'caveau', 'retro'] as const;
export type HeistPhoto = (typeof HEIST_PHOTOS)[number];
export const PHOTO_NAME: Record<HeistPhoto, Txt> = {
  telecamere: T(() => L('una telecamera', 'a camera', 'una cámara')),
  guardie: T(() => L('una guardia', 'a guard', 'un guardia')),
  quadro: T(() => L('il quadro dell’allarme', 'the alarm panel', 'el cuadro de la alarma')),
  caveau: T(() => L('la porta del caveau', 'the vault door', 'la puerta de la cámara acorazada')),
  retro: T(() => L('l’uscita sul retro', 'the back exit', 'la salida trasera')),
};

/** dove cercarla, sulla lista del sopralluogo */
export const PHOTO_TIP: Record<HeistPhoto, Txt> = {
  telecamere: T(() =>
    L('in alto, negli angoli', 'high up, in the corners', 'en alto, en las esquinas'),
  ),
  guardie: T(() =>
    L(
      'qualcuna gira anche nell’atrio',
      'some of them walk the lobby too',
      'alguno ronda también por el vestíbulo',
    ),
  ),
  quadro: T(() =>
    L(
      'una cassetta a muro, dove il pubblico non va',
      'a box on a wall, in the staff area',
      'una caja en la pared, donde no entra el público',
    ),
  ),
  caveau: T(() =>
    L(
      'in fondo: oltre il cancello e l’anticamera',
      'at the far end: past the gate and antechamber',
      'al fondo: más allá de la reja y la antecámara',
    ),
  ),
  retro: T(() =>
    L(
      'anche da fuori, dietro la banca',
      'from outside too, behind the bank',
      'también desde fuera, detrás del banco',
    ),
  ),
};

// ------------------------------------------------------------ lo stato

/** la vita di tutti, tranne l'armato (era 100; Phil, 25 dicembre) */
export const HEIST_HP = 120;
export const HEIST_HP_ARMATO = 150;
/** la vita piena di uno: conta il ruolo e il giubbotto pagato, se ce l'ha; i vestiti no (Phil, 25 dicembre) */
export const heistHp = (m: Pick<HeistMan, 'role' | 'vest'>) =>
  (m.role === 'armato' ? HEIST_HP_ARMATO : HEIST_HP) + (m.vest ? VEST_HP : 0);
/** al riparo la vita risale fin qui */
export const HEIST_REGEN_TO = 50;
/** quanto si resta a terra prima di essere fuori, e quanto ci mette un compagno a rialzarti */
export const HEIST_DOWN_MS = 30000;
/** colpi silenziati a testa */
export const SILENT_SHOTS = 8;
/** quante manciate di lingotti ci sono in ogni pila, quante se ne portano, quanto valgono */
/** due carichi per pila a testa: da soli si porta via poco, in tanti c'è più oro (deciso da Phil il 24/12/2026) */
export const pileLoads = (crew: number) => 2 * Math.max(1, crew);
export const loadsOf = (role: HeistRole | undefined) => (role === 'forte' ? 5 : 3);
/** 200 lei (Phil, 25 dicembre; prima 300): un colpo in cinque paga una cosa grossa, non mezzo negozio */
export const LOAD_VALUE = 200;
/** i carichi del caveau che toccano a ognuno: le quattro pile divise per quanti siete */
export const LOADS_EACH = 4 * pileLoads(1);
/**
 * Quanto si paga di quello che è arrivato in garage: la parte di chi è tornato, non di chi è partito. Se no in due
 * rimasti di cinque, un viaggio dopo l'altro, si prendevano i soldi di tutti (Phil, 25 dicembre)
 */
export function heistPay(loads: number, bonus: number, home: number) {
  const gold = Math.min(loads, home * LOADS_EACH);
  // anche nelle cassette di sicurezza ce n'è uno a testa
  const extra = Math.min(bonus, home);
  return { loads: gold, bonus: extra, unpaid: loads - gold + (bonus - extra) };
}
/**
 * le cassette di sicurezza: quanti carichi ci sono in ognuna; in tutto uno a testa, alcune sono vuote. È un extra (Phil, 24
 * dicembre): non occupa il borsone e non toglie niente al caveau, si aggiunge alla paga se il colpo riesce
 */
export function boxLoads(seed: number, crew: number, n: number): number[] {
  const rnd = mulberry32(hashSeed(seed, 'cassette'));
  const out = Array<number>(n).fill(0);
  for (let i = 0; i < crew; i++) out[Math.floor(rnd() * n)]!++;
  return out;
}
/** quanti che siate */
export const SAMOVAR_VALUE = 2000;
/** da quando scatta l'allarme a quando arriva la prima squadra; senza la sirena, più tardi */
export const WAVE_FIRST_MS = 25000;
export const WAVE_FIRST_QUIET_MS = 75000;
/**
 * un'ondata: l'arrivo, l'assalto sempre più lungo, la ritirata, e la calma. Le pause sono giusto il fiato per ricaricare e
 * curarsi (Phil, 25 dicembre; prima 12, 20 e 28 s): al riparo la vita comincia a risalire dopo sei secondi
 */
export const WAVE_ARRIVE_MS = 5000;
export const waveHoldMs = (n: number) => Math.min(150000, 90000 + 20000 * n);
export const WAVE_RETREAT_MS = 7000;
export const WAVE_CALM_MS = 7000;
/**
 * quanti ne arrivano in tutto con l'ondata n (da 0), e quanti possono stare dentro insieme: conta quanti siete. Devono
 * sommergervi (Phil, 25 dicembre; prima 2 + 3 a testa, e 3 + 2 a testa insieme)
 */
export const waveSize = (n: number, crew: number) =>
  Math.min(8 + 6 * crew + n * (2 + 2 * crew), 14 + 12 * crew);
export const foesMax = (crew: number) => 4 + 3 * crew;
/**
 * quanto fa male ogni loro colpo, in strada durante la fuga e dentro la banca (lì sono tanti, quindi ognuno meno). Uguale in
 * quanti si è, come la loro vita: in più persone ne arrivano di più, e basta [deciso da Phil, 25 dicembre; prima vita e
 * danno crescevano con la banda]. Valgono i numeri di chi gioca da solo
 */
export const FOE_DMG = 0.8;
export const BANK_DMG = 0.5;
/** quanto passa fra una spinta e l'altra: a ogni spinta entrano più squadre insieme, ognuna da un lato suo */
export const pushMs = (crew: number) => Math.max(4500, 9000 - 900 * crew);
export const PUSH_SIDES = 3;
/** la grata trema, il muro sputa polvere: tanto prima che entrino */
export const BREACH_WARN_MS = 2300;
/** giù per la corda, dalla grata al pavimento; e quanto passa fra il calcio alla porta e il primo che entra */
export const ROPE_MS = 1150;
export const KICK_MS = 350;
/** il lacrimogeno: quanto è largo (m), quanto dura, quanto fa male al secondo */
export const GAS = { r: 2.4, ms: 8000, dmg: 6 };
/** il guardiano alza il ponte: quanto ci mette ad arrivare in cima */
export const BRIDGE_RISE_MS = 26000;

export interface HeistMan {
  role: HeistRole;
  hp: number;
  /** ha il giubbotto (extras.ts) */
  vest?: boolean;
  /** a terra: fino a quando può essere rialzato (ora del server) */
  down?: number;
  /** si è già rialzato da solo una volta */
  self?: boolean;
  /** manciate di lingotti nel borsone */
  bag: number;
  /** ha il trapano in spalla */
  tool?: boolean;
  /** colpi silenziati che restano */
  quiet: number;
  /** sacchi per cadaveri che restano */
  sacks: number;
  /** la guardia nel sacco che ha in spalla */
  body?: string;
}
export interface HeistState {
  seed: number;
  men: Record<string, HeistMan>;
  /** porte aperte (DoorId) */
  open: string[];
  /** 0: silenzioso; se no quando è scattato l'allarme (ora del server) */
  loud: number;
  why?: HeistWhy;
  /** qualcuno è entrato almeno una volta */
  inside: boolean;
  /** telecamere spente tutte (dalla stanza delle guardie) o rotte, per numero */
  camsOff: boolean;
  camsBroken: number[];
  /** lastre degli sportelli rotte dagli spari, per numero (paneHit) */
  panes: number[];
  /** spente da chi non è Hacker: a quest'ora ripartono */
  camsBack?: number;
  /** il quadro dell'allarme è staccato */
  alarmOff: boolean;
  keys: boolean;
  /** la tessera del cancello */
  card: boolean;
  /** i mezzi biglietti trovati (indici di BankPlan.note); tutti e due fanno il codice */
  notes: number[];
  code: boolean;
  /** battuto il codice: metà dei perni del caveau è rientrata, e il trapano ci mette molto meno */
  bolts: boolean;
  /** quanti eravate alla partenza: quanto oro c'è, quanto vale il samovar, quanti ne arrivano */
  crew: number;
  /** i cercapersone che suonano: fino a quando si può rispondere; e quante risposte si sono già date */
  pagers: Record<string, number>;
  answered: number;
  /** 0–3: quanto sono sul chi vive tutti quanti */
  wary: number;
  /** le leve dei raggi: fino a quando resta giù ognuna (0: su); giù tutte e due, i raggi si spengono per sempre */
  levers: number[];
  beamsOff: boolean;
  /** cassette di sicurezza già aperte, e i carichi trovati dentro: fuori dal borsone, pagati alla fine */
  boxes: number[];
  bonus: number;
  /** il basista ha detto quali hanno l'oro dentro */
  tip?: boolean;
  /** pagata la riserva buona: se l'auto è andata ce n'è un'altra uguale */
  spare?: boolean;
  /** Ponchutov ha saldato le lamiere: l'auto prende meno danni (non la berlina di riserva) */
  plates?: boolean;
  /** porte aperte ma riaccostate: non ci si vede attraverso */
  shut: string[];
  /** l'imprevisto in corso, e fino a quando */
  event?: { what: HeistEvent; until: number };
  /** il trapano: nel baule all'inizio, poi in spalla a qualcuno, a terra, o montato davanti a una porta */
  tool: 'auto' | 'preso' | 'terra' | DrillDoor;
  /** il trapano al lavoro: su quale porta, secondi che mancano, inceppato */
  drill?: { door: DrillDoor; left: number; total: number; jam: boolean };
  /** grate e muri da cui sono già entrati: da quando (ora del server), 0 se è ancora tutto chiuso */
  breaches: number[];
  /** l'assalto: che ondata è, quanti ne restano da stendere, quando arriva la prossima (ora del server) */
  wave: { n: number; left: number; next: number; phase: WavePhase; until: number };
  /** la fuga con l'allarme (shared/src/heistEscape.ts): c'è da quando qualcuno è fuori */
  chase?: HeistChase;
  /** manciate rimaste in ogni pila */
  piles: number[];
  glass: boolean;
  /** è roba pesante come le altre (SAMOVAR_ITEM): qui solo dove sta */
  samovar: 'teca' | 'preso' | 'auto' | 'terra' | 'casa';
  /** oro già nell'auto */
  car: number;
  /** in cinque: l'oro nella barchetta della moto; se manca, la moto non c'è */
  moto?: number;
  /** la moto è passata su una striscia chiodata */
  motoFlat?: boolean;
  /** oro lasciato a terra da chi è caduto */
  drops: { pos: P3; n: number; tool?: boolean }[];
  /** scatole di munizioni e medicazioni che restano nel baule dell'auto */
  stock: { ammo: number; medkits: number };
  /** le medicazioni in banca: il numero di ognuna, una volta per ogni uso che le resta (MEDKIT_USES) */
  medkits: number[];
  /** guardie stese (o morte), dove sono finite */
  fallen: Record<string, Fallen>;
  /** il ponte: da quando sale (0 = giù) */
  bridge: number;
  silencers: boolean;
  /** i mirini sulle armi della banda */
  optics: boolean;
  photos: HeistPhoto[];
}
export interface Fallen {
  at: P3;
  yaw: number;
  /** nel sacco: si vede lo stesso, ma si può spostare */
  sack?: boolean;
  /** chi ce l'ha in spalla */
  by?: string;
  /** chiuso in un cassone (indice): non lo trova nessuno */
  hid?: number;
}
export const HEIST_EVENTS = ['telefono', 'ronda', 'buio'] as const;
export type HeistEvent = (typeof HEIST_EVENTS)[number];
export type HeistWhy =
  | 'guardia'
  | 'telecamera'
  | 'sparo'
  | 'corpo'
  | 'sacco'
  | 'fili'
  | 'teca'
  | 'centrale'
  | 'rotta'
  | 'trapano'
  | 'raggi';
export const WHY_LINE: Record<HeistWhy, Txt> = {
  guardia: T(() =>
    L('Una guardia ha dato l’allarme', 'A guard raised the alarm', 'Un guardia ha dado la alarma'),
  ),
  telecamera: T(() =>
    L('Vi ha visti una telecamera', 'A camera saw you', 'Os ha visto una cámara'),
  ),
  sparo: T(() => L('Hanno sentito lo sparo', 'They heard the shot', 'Han oído el disparo')),
  corpo: T(() =>
    L(
      'Hanno trovato una guardia a terra',
      'They found a guard on the floor',
      'Han encontrado a un guardia en el suelo',
    ),
  ),
  sacco: T(() =>
    L(
      'Hanno trovato un sacco con dentro una guardia',
      'They found a body bag',
      'Han encontrado una bolsa con un guardia dentro',
    ),
  ),
  centrale: T(() =>
    L(
      'La centrale non ha avuto risposta al cercapersone',
      'Control got no answer on the pager',
      'La central no ha recibido respuesta por el busca',
    ),
  ),
  rotta: T(() =>
    L(
      'Due telecamere rotte sono troppe',
      'Two broken cameras were one too many',
      'Dos cámaras rotas son demasiadas',
    ),
  ),
  trapano: T(() =>
    L(
      'Hanno visto il trapano o la porta aperta',
      'They saw the drill or the open door',
      'Han visto el taladro o la puerta abierta',
    ),
  ),
  raggi: T(() => L('Avete toccato un raggio', 'You touched a beam', 'Habéis tocado un rayo')),
  fili: T(() => L('Filo sbagliato', 'Wrong wire', 'Cable equivocado')),
  teca: T(() =>
    L(
      'La teca del samovar aveva il suo allarme',
      'The samovar case had its own alarm',
      'La vitrina del samovar tenía su propia alarma',
    ),
  ),
};

/** fin dove si sentono i passi nella banca (m), da accovacciati niente; attraverso un muro molto meno */
export const STEP_RUN = 9;
export const STEP_WALK = 2.6;
export const WHISTLE = { reach: 11, ms: 5000 };

/** il cercapersone: suona poco dopo la caduta, si ha tanto per rispondere, e la centrale ci crede tre volte (Phil, 25 dicembre) */
export const PAGER = { after: 2200, ms: 13000, max: 3 };
/** le telecamere: fin dove vedono, mezzo angolo, quanto ci mettono a riconoscere una persona e un corpo (s) [erano 10 m,
 * 1,1 e 1,6; Phil, 25 dicembre] */
export const CAM = { range: 5.5, cos: Math.cos((30 * Math.PI) / 180), notice: 3.5, body: 4 };
/** dopo quanto ripartono, se non le ha spente l'Hacker */
export const CAMS_BACK_MS = 150000;
/** quanto resta giù una leva dei raggi in attesa dell'altra */
export const LEVER_MS = 45000;
/** di quanto è girata la telecamera i a quest'ora (uguale per tutti) */
export const camSwing = (ms: number, i: number) => Math.sin(ms / 2600 + i * 1.7) * 0.75;
/** i raggi si spengono un attimo per volta, uno dopo l'altro: chi ha pazienza passa */
export const beamOn = (ms: number, i: number) => (ms + i * 1300) % 3900 > 1500;
export const BEAM_Y = [0.45, 0.95, 1.45];

/** la telecamera i vede questo punto adesso? */
export function camSees(
  plan: BankPlan,
  h: Pick<HeistState, 'open' | 'shut'>,
  i: number,
  ms: number,
  p: { x: number; z: number },
  headY: number,
) {
  const s = plan.telecamere[i];
  if (!s) return false;
  const yaw = s.yaw + camSwing(ms, i);
  const dx = p.x - s.x,
    dz = p.z - s.z;
  const far = Math.hypot(dx, dz) || 1;
  if (far > CAM.range || (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / far < CAM.cos) return false;
  // l'occhio è appena dentro la stanza, non nel muro
  const eye = { x: s.x + Math.cos(s.yaw) * 0.45, z: s.z - Math.sin(s.yaw) * 0.45 };
  return bankSees(plan, seenThrough(h), eye, p, headY);
}
/** porte attraverso cui si vede: aperte e non riaccostate */
export const seenThrough = (h: Pick<HeistState, 'open' | 'shut'>) =>
  h.open.filter((d) => !h.shut.includes(d));
/** porte che si possono riaccostare dietro di sé */
export const SHUT_DOORS: DoorId[] = ['banco', 'blindata'];

/** a che punto è un'ondata: si preparano fuori, entrano, premono forte, si ritirano */
export type WavePhase = 'calma' | 'arrivo' | 'assalto' | 'ritirata';

/** una guardia nello snapshot: nome, che tipo è, dove sta (coordinate della banca), cosa fa */
export type GuardMode =
  | 'giro'
  | 'controlla'
  | 'sospetta'
  | 'chiama'
  | 'spara'
  | 'corre'
  | 'fermo'
  /** giù dietro un riparo, fra una raffica e l'altra */
  | 'coperto'
  /** mette le mani sul trapano */
  | 'sabota'
  /** qualcuno la tiene ferma da dietro */
  | 'preso'
  /** cambia il caricatore, tira il lacrimogeno, dà un ordine ai compagni */
  | 'ricarica'
  | 'lancia'
  | 'ordina'
  /** avanza piano: dietro lo scudo, o il tank che marcia */
  | 'avanza'
  /** barcolla: scudo appena spaccato, o tank a cui è saltata la visiera */
  | 'stordito'
  /** il tank fa girare le canne prima di sparare: è l'avviso */
  | 'scalda'
  /** se ne va: la ritirata */
  | 'scappa'
  /** sta entrando: di corsa da una porta o da un muro saltato, o giù per la corda da una grata */
  | 'entra'
  | 'cala';
export interface GuardNet {
  k: string;
  kind: GuardKind;
  x: number;
  z: number;
  yaw: number;
  mode: GuardMode;
  /** 0–1: quanto ha capito di chi vede; se chiama, a che punto è la chiamata */
  n?: number;
  /** la visiera del tank: quanto regge ancora (0–1) */
  visor?: number;
  /** quanto regge ancora lo scudo (0–1); senza scudo, o spaccato, non c'è */
  shield?: number;
  /** il tank: la visiera è saltata, in testa adesso fa male */
  bare?: boolean;
}

/** quello che un giocatore chiede; il server controlla che sia lì e che si possa */
export type HeistAct =
  | { a: 'role'; role: HeistRole | null }
  | { a: 'start' }
  | { a: 'open'; d: DoorId; how: 'chiave' | 'scasso' | 'forza' | 'codice' }
  | { a: 'cams' }
  | { a: 'alarm' }
  | { a: 'keys' }
  | { a: 'code' }
  | { a: 'drill' }
  | { a: 'gold'; i: number }
  | { a: 'glass' }
  /** il trapano: preso dal baule, o smontato dalla porta già aperta */
  | { a: 'tool' }
  | { a: 'load'; on?: 'moto' }
  /** dal baule aperto: munizioni o una medicazione */
  | { a: 'stock'; what: 'ammo' | 'medkits' }
  | { a: 'drop'; i: number }
  | { a: 'medkit'; i: number }
  | { a: 'revive'; id: string }
  | { a: 'self' }
  | { a: 'ko'; k: string }
  /** la sto tenendo ferma da dietro (si ripete finché si tiene premuto) */
  | { a: 'hold'; k: string }
  /** un fischio piano: la guardia più vicina viene a vedere */
  | { a: 'whistle' }
  /** risponde al cercapersone di una guardia stesa */
  | { a: 'pager'; k: string; at?: Vec3 }
  /** il sacco in spalla, a terra, o nel cassone i */
  | { a: 'carry'; k: string }
  | { a: 'lay'; i?: number }
  | { a: 'card' }
  | { a: 'lever'; i: number }
  | { a: 'box'; i: number }
  | { a: 'shut'; d: DoorId }
  | { a: 'phone' }
  /** una guardia stesa finisce in un sacco: si vede ancora, ma si può portare via */
  | { a: 'sack'; k: string; at?: Vec3 }
  | { a: 'aim'; k: string }
  | { a: 'cam'; i: number }
  | { a: 'beam' }
  | { a: 'break'; i: number }
  | { a: 'bridge' }
  | { a: 'photo'; what: HeistPhoto }
  /** nelle notti normali, al tornitore: gli do il termosifone, ritiro il lavoro */
  | { a: 'parts'; item: string }
  | { a: 'pickup' }
  /** o il lavoro fatto subito, pagandolo */
  | { a: 'pay' }
  /** di giorno, sulla lavagna: quale lavoro sulle armi si chiede al tornitore */
  | { a: 'order'; what: GunWork };

/** quanto ci vuole (s) a fare una cosa tenendo premuto, col ruolo o senza */
export function heistTime(
  what:
    | 'scasso'
    | 'forza'
    | 'chiave'
    | 'codice'
    | 'cams'
    | 'alarm'
    | 'hack'
    | 'drill'
    | 'gold'
    | 'glass'
    | 'revive'
    | 'ko'
    | 'sack'
    | 'medkit'
    | 'bridge'
    | 'pager'
    | 'box'
    | 'lever',
  role: HeistRole | undefined,
) {
  const mine = (r: HeistRole, a: number, b: number) => (role === r ? a : b);
  switch (what) {
    case 'scasso':
      return mine('scassinatore', 4, 14);
    case 'forza':
      return mine('forte', 1.8, 9);
    case 'chiave':
      return 1;
    case 'codice':
      return 4;
    case 'cams':
      return mine('hacker', 2.5, 8);
    case 'alarm':
      return mine('hacker', 4, 13);
    case 'hack':
      return mine('hacker', 22, 60);
    case 'drill':
      return mine('scassinatore', 3, 5);
    case 'gold':
      return mine('forte', 1.6, 2.4);
    case 'glass':
      return 1.2;
    case 'revive':
      return 4;
    case 'sack':
      return mine('forte', 1.8, 3.2);
    case 'ko':
      return mine('forte', 0.9, 1.7);
    case 'pager':
      return mine('hacker', 2.2, 3.2);
    case 'box':
      return mine('scassinatore', 4, 11);
    case 'lever':
      return 1.2;
    case 'medkit':
      return 2;
    case 'bridge':
      return 6;
  }
}
/** secondi di trapano, e quanti pezzi di lavoro fra un inceppamento e l'altro */
export const drillSeconds = (role: HeistRole | undefined, door: DrillDoor, bolts = false) =>
  (role === 'scassinatore' ? 45 : 85) *
  (door === 'blindata' ? 0.8 : 1) *
  (door === 'caveau' && bolts ? 0.4 : 1);
export const drillJamEvery = (role: HeistRole | undefined) => (role === 'scassinatore' ? 30 : 18);

/** quanto si cammina piano con quello che si ha addosso */
export function heistPace(m: HeistMan | undefined) {
  if (!m) return 1;
  const strong = m.role === 'forte';
  const load = m.tool || m.body ? (strong ? 0.08 : 0.24) : 0;
  return Math.max(0.5, 1 - m.bag * (strong ? 0.03 : 0.07) - load);
}

// ------------------------------------------------------------ gli obiettivi a schermo

export interface HeistGoal {
  id: string;
  text: Txt;
  done: boolean;
  optional?: boolean;
  /** chi lo fa meglio */
  best?: HeistRole;
  /** dove andare, nel mondo */
  at?: P3[];
}
export interface HeistMission {
  title: Txt;
  goals: HeistGoal[];
}
/** gli obiettivi della fuga in loud, fase per fase; null: per ora valgono quelli del colpo */
function chaseMission(
  h: HeistState,
  me: { base: P3; across: boolean; car: P3; carHome: boolean; moto?: P3; motoHome?: boolean },
): HeistMission | null {
  const c = h.chase;
  if (!h.loud || !c) return null;
  const goals: HeistGoal[] = [];
  const on = (p: { x: number; z: number }): P3 => [p.x, Number.NaN, p.z];
  const goal = (id: string, text: () => string, at?: P3[], more: Partial<HeistGoal> = {}) =>
    goals.push({ id, text: T(text), done: false, at, ...more });
  const loose = h.drops.filter((d) => d.n && d.pos[1] > BANK_Y + 10);
  const bags = Object.values(h.men).some((m) => m.bag > 0);
  const loot =
    h.car > 0 ||
    !!h.moto ||
    h.samovar === 'auto' ||
    h.samovar === 'preso' ||
    bags ||
    !!loose.length;
  // senza ancora niente in mano, dalla piazza si torna dentro
  if (c.phase === 'piazza' && !loot) return null;
  if (c.spare !== undefined)
    goal(
      'riserva',
      () =>
        L(
          'L’auto è andata: a piedi fino a quella di riserva',
          'The car is done for: run to the spare one',
          'El coche está para el desguace: a pie hasta el de reserva',
        ),
      [on(SPARE_SPOTS[c.spare]!)],
      { best: 'autista' },
    );
  if (loose.length)
    goal(
      'riva',
      () =>
        L(
          'Raccogliete il bottino rimasto a terra',
          'Pick up the loot on the ground',
          'Recoged el botín que ha quedado en el suelo',
        ),
      loose.map((d) => d.pos),
      { best: 'forte' },
    );
  if (c.phase === 'piazza') {
    goal(
      'fuga',
      () =>
        L(
          'Caricate l’auto e via: sparano da dietro le volanti',
          'Load the car and go: they’re shooting from behind the police cars',
          'Cargad el coche y vámonos: disparan desde detrás de las patrullas',
        ),
      [me.car, ...(me.moto ? [me.moto] : [])],
      { best: 'autista' },
    );
    if (Object.values(c.men).some((m) => m.hp > 0))
      goal(
        'militi',
        () =>
          L(
            'Stendete i militi in piazza',
            'Take out the officers in the square',
            'Tumbad a los milicianos de la plaza',
          ),
        undefined,
        { optional: true, best: 'armato' },
      );
    return {
      title: T(() => L('FUORI, SOTTO IL FUOCO', 'OUT, UNDER FIRE', 'FUERA, BAJO EL FUEGO')),
      goals,
    };
  }
  const full = h.car > 0 || h.samovar === 'auto';
  if (me.across) {
    if (c.phase === 'quartiere')
      goal('semina', () =>
        L(
          'Seminate le volanti: finché vi vedono, il garage resta chiuso',
          'Lose the police cars: while they see you, the garage stays shut',
          'Despistad a las patrullas: mientras os vean, el garaje sigue cerrado',
        ),
      );
    else if (c.phase !== 'seminati')
      goal('semina', () =>
        L(
          'Qualcuno è ancora a Navi: aspettatelo',
          'Someone is still in Navi: wait for them',
          'Alguien sigue en Navi: esperadle',
        ),
      );
    else
      goal(
        'garage',
        () =>
          full && !me.carHome
            ? L(
                'Via libera: portate l’auto davanti al garage',
                'All clear: bring the car to the front of the garage',
                'Vía libre: llevad el coche delante del garaje',
              )
            : L('Tutti dentro il garage', 'Everyone inside the garage', 'Todos dentro del garaje'),
        [me.base, ...(full && !me.carHome ? [me.car] : [])],
      );
    if (c.phase === 'seminati' && h.moto && me.moto && !me.motoHome)
      goal(
        'moto',
        () =>
          L(
            'Nella moto c’è l’oro: anche lei davanti al garage',
            'There’s gold in the motorbike: bring it to the garage too',
            'En la moto va oro: también ella delante del garaje',
          ),
        [me.moto],
      );
    return {
      title:
        c.phase === 'seminati'
          ? T(() => L('PORTATE L’ORO A CASA', 'BRING THE GOLD HOME', 'LLEVAD EL ORO A CASA'))
          : T(() => L('SEMINATELI', 'LOSE THEM', 'DESPISTADLOS')),
      goals,
    };
  }
  if (c.phase === 'caccia') {
    goal('blocco', () =>
      L(
        'Il ponte è bloccato: girate per Navi finché Prigozhin fa spostare il blocco',
        'The bridge is blocked: keep driving around Navi until Prigozhin gets it moved',
        'El puente está cortado: dad vueltas por Navi hasta que Prigozhin haga quitar el bloqueo',
      ),
    );
    if (c.points.length < CHASE_POINTS.length)
      goal(
        'punti',
        () =>
          L(
            `Passate dai punti segnati: il blocco si apre prima (${c.points.length} di ${CHASE_POINTS.length})`,
            `Drive through the marked spots: the block opens sooner (${c.points.length} of ${CHASE_POINTS.length})`,
            `Pasad por los puntos marcados: el bloqueo se abre antes (${c.points.length} de ${CHASE_POINTS.length})`,
          ),
        CHASE_POINTS.flatMap((p, i) => (c.points.includes(i) ? [] : [on(p)])),
        { optional: true, best: 'autista' },
      );
    return { title: T(() => L('LA CACCIA', 'THE CHASE', 'LA PERSECUCIÓN')), goals };
  }
  // ponte (o la fase è già avanti, e qualcuno è rimasto di là)
  goal(
    'ponte',
    () =>
      h.bridge
        ? L(
            'Il ponte si alza: saltatelo con l’auto, oppure riabbassatelo dalla garitta',
            'The bridge is rising: jump it with the car, or lower it from the guard hut',
            'El puente se levanta: saltadlo con el coche, o volved a bajarlo desde la garita',
          )
        : L(
            'Il blocco è aperto: al ponte, adesso!',
            'The block is open: to the bridge, now!',
            'El bloqueo está abierto: ¡al puente, ya!',
          ),
    [on(BRIDGE_HEAD)],
    { best: 'autista' },
  );
  return { title: T(() => L('AL PONTE!', 'TO THE BRIDGE!', '¡AL PUENTE!')), goals };
}

/** il garage: dove si torna (BASE_ZONE sta in index.ts, qui serve solo il segnale) */
export function heistMission(
  h: HeistState,
  me: {
    inside: boolean;
    base: P3;
    /** già di qua dal lago, dalla parte del quartiere */
    across: boolean;
    /** l'auto: dov'è, e se è davanti al garage o dentro */
    car: P3;
    carHome: boolean;
    /** in cinque: la moto col sidecar */
    moto?: P3;
    motoHome?: boolean;
  },
): HeistMission {
  const plan = bankPlan(h.seed);
  const up = (p: { x: number; y?: number; z: number }, dy = 0): P3 => {
    const w = bankWorld(p);
    return [w[0], w[1] + dy, w[2]];
  };
  const lift = (p: P3, dy: number): P3 => [p[0], p[1] + dy, p[2]];
  // col basista contano solo quelle con l'oro
  const gold = boxLoads(h.seed, h.crew, plan.cassette.length);
  const boxes = plan.cassette.map((_, i) => i).filter((i) => !h.tip || gold[i]);
  const opened = boxes.filter((i) => h.boxes.includes(i)).length;
  const boxesGoal = (): HeistGoal => ({
    id: 'cassette',
    text: T(() =>
      h.tip
        ? L(
            `Il basista dice che l’oro è solo in queste cassette (${opened} di ${boxes.length})`,
            `The inside man says the gold is only in these boxes (${opened} of ${boxes.length})`,
            `El de dentro dice que el oro está solo en estas cajas (${opened} de ${boxes.length})`,
          )
        : L(
            `Forzate le cassette di sicurezza (${h.boxes.length} di ${plan.cassette.length}): in alcune c’è oro in più`,
            `Force the safe deposit boxes (${h.boxes.length} of ${plan.cassette.length}): some hold extra gold`,
            `Forzad las cajas de seguridad (${h.boxes.length} de ${plan.cassette.length}): en algunas hay más oro`,
          ),
    ),
    done: opened === boxes.length,
    optional: true,
    best: 'scassinatore',
    at: boxes.flatMap((i) => (h.boxes.includes(i) ? [] : [up(plan.cassette[i]!)])),
  });
  const doorAt = (id: DoorId) => up({ ...doorOf(plan, id), y: 1.3 });
  const gates = doorsOf(plan, 'cancello').map((d) => up({ ...d, y: 1.3 }));
  const out = (g: BankGate): P3 => [BANK_OUT[g].x, Number.NaN, BANK_OUT[g].z];
  const men = Object.values(h.men);
  const alive = men.filter((m) => m.hp > 0 || m.down);
  const has = (r: HeistRole) => alive.some((m) => m.role === r);
  const vault = h.open.includes('caveau');
  const armored = h.open.includes('blindata');
  const taken = h.car + (h.moto ?? 0) + men.reduce((s, m) => s + m.bag, 0);
  const lying = h.piles.reduce((s, n) => s + n, 0) + h.drops.reduce((s, d) => s + d.n, 0);
  // quello che vi pagano ancora: la parte di chi è rimasto (heistPay)
  const left = Math.min(lying, Math.max(0, alive.length * LOADS_EACH - taken));
  if (!h.inside)
    return {
      title: T(() => L('ANDATE ALLA BANCA DI NAVI', 'GO TO THE NAVI BANK', 'ID AL BANCO DE NAVI')),
      goals: [
        {
          id: 'viaggio',
          text: T(() =>
            h.moto !== undefined
              ? L(
                  'Quattro in auto e uno sulla moto: oltre il ponte, stanotte è giù',
                  'Four in the car and one on the bike: across the bridge, it’s down tonight',
                  'Cuatro en el coche y uno en la moto: al otro lado del puente, esta noche está bajado',
                )
              : L(
                  'Tutti in auto: oltre il ponte, stanotte è giù',
                  'Everyone in the car: across the bridge, it’s down tonight',
                  'Todos al coche: al otro lado del puente, esta noche está bajado',
                ),
          ),
          done: false,
          best: 'autista',
          at: [out('strada')],
        },
        {
          id: 'entra',
          text: T(() =>
            L(
              'Entrate dalla porta davanti, oppure da quella sul retro',
              'Go in through the front door, or through the back one',
              'Entrad por la puerta principal, o por la de atrás',
            ),
          ),
          done: false,
          best: 'scassinatore',
          at: [out('retro')],
        },
      ],
    };
  // la fuga con l'allarme: per strada comanda lei (heistEscape.ts)
  const run = me.inside ? null : chaseMission(h, me);
  if (run) return run;
  const goals: HeistGoal[] = [];
  if (!h.loud) {
    const ringing = Object.keys(h.pagers);
    if (ringing.length)
      goals.push({
        id: 'cercapersone',
        text: T(() =>
          h.answered < PAGER.max
            ? L(
                `Suona un cercapersone: rispondete! (risposta ${h.answered + 1} di ${PAGER.max})`,
                `A pager is ringing: answer it! (answer ${h.answered + 1} of ${PAGER.max})`,
                `Suena un busca: ¡contestad! (respuesta ${h.answered + 1} de ${PAGER.max})`,
              )
            : L(
                'La centrale non ci crede più: sta per partire l’allarme',
                'Control won’t buy it again: the alarm is coming',
                'La central ya no se lo cree: está a punto de saltar la alarma',
              ),
        ),
        done: false,
        best: h.answered < PAGER.max ? 'hacker' : undefined,
        at: ringing.flatMap((k) => (h.fallen[k] ? [lift(h.fallen[k].at, 0.6)] : [])),
      });
    if (h.event?.what === 'telefono')
      goals.push({
        id: 'telefono',
        text: T(() =>
          L(
            'Squilla un telefono: alzatelo, o verrà qualcuno',
            'A phone is ringing: pick it up, or someone will come',
            'Suena un teléfono: cogedlo, o vendrá alguien',
          ),
        ),
        done: false,
        at: [up(plan.telefono, 0.2)],
      });
  }
  const gate = h.open.includes('cancello');
  if (!vault) {
    if (!h.loud) {
      goals.push({
        id: 'telecamere',
        text: T(() =>
          L(
            'Spegnete le telecamere dalla sala monitor',
            'Switch off the cameras from the monitor room',
            'Apagad las cámaras desde la sala de monitores',
          ),
        ),
        done: h.camsOff,
        optional: true,
        best: 'hacker',
        at: [up(plan.monitor, 0.6)],
      });
      goals.push({
        id: 'allarme',
        text: T(() =>
          h.photos.includes('quadro')
            ? L(
                'Staccate il quadro dell’allarme',
                'Disconnect the alarm panel',
                'Desconectad el cuadro de la alarma',
              )
            : L(
                `Trovate e staccate il quadro dell’allarme: ${ROOM_NAME[roomAt(plan, plan.quadro.x, plan.quadro.z)!.id].it}`,
                `Find and disconnect the alarm panel: ${ROOM_NAME[roomAt(plan, plan.quadro.x, plan.quadro.z)!.id].en}`,
                `Encontrad y desconectad el cuadro de la alarma: ${ROOM_NAME[roomAt(plan, plan.quadro.x, plan.quadro.z)!.id].es}`,
              ),
        ),
        done: h.alarmOff,
        optional: true,
        best: 'hacker',
        at: h.photos.includes('quadro') ? [up(plan.quadro)] : undefined,
      });
    }
    if (!gate)
      goals.push({
        id: 'cancello',
        text: T(() =>
          h.card
            ? L(
                'Aprite il cancello a sbarre con la tessera',
                'Open the barred gate with the card',
                'Abrid la reja con la tarjeta',
              )
            : L(
                'Aprite il cancello: la tessera è addosso al capoguardia o in direzione, o si scassina',
                'Open the gate: the head guard has the card, or the manager’s office; or pick it',
                'Abrid la reja: la tarjeta la lleva el jefe de guardias o está en dirección, o se fuerza',
              ),
        ),
        done: false,
        best: h.card ? undefined : 'scassinatore',
        at: h.card ? gates : [...gates, up(plan.tessera, 0.1)],
      });
    if (armored && !h.beamsOff && !h.loud) {
      const down = h.levers.filter((t) => t > 0).length;
      goals.push({
        id: 'raggi',
        text: T(() =>
          down
            ? L(
                'Una leva è giù: tirate l’altra prima che risalga',
                'One lever is down: pull the other before it springs back',
                'Una palanca está bajada: tirad de la otra antes de que suba',
              )
            : L(
                'Spegnete i raggi: due leve entro 45 secondi. O passate quando si spengono',
                'Kill the beams: two levers within 45 seconds. Or slip through when they blink off',
                'Apagad los rayos: dos palancas en 45 segundos. O pasad cuando se apagan',
              ),
        ),
        done: false,
        optional: true,
        at: plan.leve.flatMap((s, i) => (h.levers[i] ? [] : [up(s)])),
      });
    }
    const door: DrillDoor = armored ? 'caveau' : 'blindata';
    const name = () =>
      door === 'caveau'
        ? L('sul caveau', 'on the vault', 'en la cámara acorazada')
        : L('sulla porta corazzata', 'on the armoured door', 'en la puerta acorazada');
    // il trapano: prima bisogna averlo. Finché c'è il cancello non se ne parla: un passo alla volta
    const drilling = gate || !!h.drill || h.tool !== 'auto';
    if (drilling && !h.drill && h.tool !== 'preso')
      goals.push({
        id: 'attrezzo',
        text: T(() =>
          h.tool === 'auto'
            ? L(
                'Prendete il trapano dal baule dell’auto',
                'Take the drill out of the car’s boot',
                'Coged el taladro del maletero del coche',
              )
            : h.tool === 'terra'
              ? L(
                  'Raccogliete il trapano da terra',
                  'Pick the drill up off the floor',
                  'Recoged el taladro del suelo',
                )
              : L(
                  'Smontate il trapano: serve per il caveau',
                  'Take the drill down: you need it for the vault',
                  'Desmontad el taladro: hace falta para la cámara acorazada',
                ),
        ),
        done: false,
        best: 'forte',
        at:
          h.tool === 'auto'
            ? [me.inside ? doorAt('strada') : me.car]
            : h.tool === 'terra'
              ? h.drops.filter((d) => d.tool).map((d) => d.pos)
              : [up(plan.trapani[h.tool as DrillDoor], 1.1)],
      });
    if (drilling)
      goals.push({
        id: 'blindata',
        text: T(() =>
          h.drill
            ? h.drill.jam
              ? L(
                  'Il trapano si è fermato: fatelo ripartire',
                  'The drill has stopped: get it going again',
                  'El taladro se ha parado: ponedlo en marcha otra vez',
                )
              : L(
                  `Difendete il trapano ${name()}: ${Math.ceil(h.drill.left)} s`,
                  `Protect the drill ${name()}: ${Math.ceil(h.drill.left)} s`,
                  `Defended el taladro ${name()}: ${Math.ceil(h.drill.left)} s`,
                )
            : L(
                `Montate il trapano ${name()} (${armored ? 2 : 1} di 2)`,
                `Set up the drill ${name()} (${armored ? 2 : 1} of 2)`,
                `Montad el taladro ${name()} (${armored ? 2 : 1} de 2)`,
              ),
        ),
        done: false,
        best: 'scassinatore',
        at: [up(plan.trapani[door], 1.1)],
      });
    // il codice accorcia il secondo giro di trapano, finché nessuno ha dato l'allarme
    if (!h.loud && !h.bolts && (gate || h.notes.length))
      goals.push({
        id: 'codice',
        text: T(() =>
          h.code
            ? L(
                'Battete il codice al caveau: il trapano ci mette meno di metà',
                'Type the code at the vault: the drill takes less than half the time',
                'Teclead el código en la cámara acorazada: el taladro tarda menos de la mitad',
              )
            : has('hacker')
              ? L(
                  `Il codice del caveau: due mezzi biglietti (${h.notes.length} di 2), oppure l’Hacker dal tastierino`,
                  `The vault code: two half notes (${h.notes.length} of 2), or the Hacker at the keypad`,
                  `El código de la cámara acorazada: dos medias notas (${h.notes.length} de 2), o el Hacker desde el teclado`,
                )
              : L(
                  `Trovate i due mezzi biglietti col codice del caveau (${h.notes.length} di 2)`,
                  `Find the two half notes with the vault code (${h.notes.length} of 2)`,
                  `Encontrad las dos medias notas con el código de la cámara acorazada (${h.notes.length} de 2)`,
                ),
        ),
        done: false,
        optional: true,
        best: 'hacker',
        at: h.code
          ? [up(plan.tastierino)]
          : plan.note.flatMap((s, i) => (h.notes.includes(i) ? [] : [up(s)])),
      });
    if (gate) goals.push(boxesGoal());
    return {
      title: h.loud
        ? T(() =>
            L(
              'VI HANNO SCOPERTI: ARRIVATE AL CAVEAU',
              'THEY FOUND YOU: REACH THE VAULT',
              'OS HAN DESCUBIERTO: LLEGAD A LA CÁMARA ACORAZADA',
            ),
          )
        : !gate
          ? T(() => L('SUPERATE IL CANCELLO', 'GET PAST THE GATE', 'PASAD LA REJA'))
          : T(() => L('ARRIVATE AL CAVEAU', 'REACH THE VAULT', 'LLEGAD A LA CÁMARA ACORAZADA')),
      goals,
    };
  }
  // caduto fuori dalla banca (o ripescato dal lago)
  const shore = h.drops.filter((d) => d.n && d.pos[1] > BANK_Y + 10);
  if (shore.length && !me.inside)
    goals.push({
      id: 'riva',
      text: T(() =>
        L(
          'Raccogliete il bottino rimasto a terra',
          'Pick up the loot on the ground',
          'Recoged el botín que ha quedado en el suelo',
        ),
      ),
      done: false,
      best: 'forte',
      at: shore.map((d) => d.pos),
    });
  // di qua dal ponte resta solo da portare tutto a casa
  if (
    me.across &&
    !me.inside &&
    (taken > 0 || h.samovar === 'auto' || h.samovar === 'preso' || h.drops.some((d) => d.n))
  ) {
    const full = h.car > 0 || h.samovar === 'auto';
    goals.push({
      id: 'garage',
      text: T(() =>
        full && !me.carHome
          ? L(
              'L’oro è nell’auto: portatela davanti al garage',
              'The gold is in the car: bring it to the front of the garage',
              'El oro está en el coche: llevadlo delante del garaje',
            )
          : L('Tutti dentro il garage', 'Everyone inside the garage', 'Todos dentro del garaje'),
      ),
      done: false,
      best: full && !me.carHome ? 'autista' : undefined,
      at: [me.base, ...(full && !me.carHome ? [me.car] : [])],
    });
    if (h.moto && me.moto && !me.motoHome)
      goals.push({
        id: 'moto',
        text: T(() =>
          L(
            'Nella moto c’è l’oro: anche lei davanti al garage',
            'There’s gold in the motorbike: bring it to the garage too',
            'En la moto va oro: también ella delante del garaje',
          ),
        ),
        done: false,
        at: [me.moto],
      });
    return {
      title: T(() => L('PORTATE L’ORO A CASA', 'BRING THE GOLD HOME', 'LLEVAD EL ORO A CASA')),
      goals,
    };
  }
  goals.push({
    id: 'oro',
    text: T(() =>
      left
        ? L(
            `Riempite i borsoni d’oro (${taken} presi, ne restano ${left})`,
            `Fill your bags with gold (${taken} taken, ${left} left)`,
            `Llenad las bolsas de oro (${taken} cogidas, quedan ${left})`,
          )
        : lying
          ? L(
              `La vostra parte è presa: vi pagano ${LOADS_EACH} carichi a testa`,
              `You’ve got your share: they pay for ${LOADS_EACH} loads each`,
              `Ya tenéis vuestra parte: os pagan ${LOADS_EACH} cargas por cabeza`,
            )
          : L('L’oro è tutto vostro', 'All the gold is yours', 'Todo el oro es vuestro'),
    ),
    done: left === 0,
    best: 'forte',
    at: left ? h.piles.flatMap((n, i) => (n ? [up(plan.piles[i]!, 0.6)] : [])) : [],
  });
  goals.push({
    id: 'samovar',
    text: T(() =>
      h.samovar === 'teca'
        ? h.alarmOff || h.loud
          ? L('Il samovar d’oro', 'The golden samovar', 'El samovar de oro')
          : L(
              'Il samovar d’oro (la teca ha l’allarme: prima staccate il quadro)',
              'The golden samovar (the case is alarmed: disconnect the panel first)',
              'El samovar de oro (la vitrina tiene alarma: desconectad antes el cuadro)',
            )
        : h.samovar === 'auto' || h.samovar === 'casa'
          ? L(
              'Il samovar d’oro è al sicuro',
              'The golden samovar is safe',
              'El samovar de oro está a salvo',
            )
          : L(
              'Trascinate il samovar fino al baule dell’auto',
              'Drag the samovar to the boot of the car',
              'Arrastrad el samovar hasta el maletero del coche',
            ),
    ),
    done: h.samovar === 'auto' || h.samovar === 'casa',
    optional: true,
    best: 'forte',
    at:
      h.samovar === 'teca'
        ? [up(plan.teca, 1.3)]
        : h.samovar === 'preso' && !me.inside
          ? [me.car]
          : undefined,
  });
  goals.push(boxesGoal());
  if (taken > 0 || h.samovar === 'preso' || h.samovar === 'auto') {
    goals.push({
      id: 'fuga',
      text: T(() =>
        h.loud
          ? h.bridge
            ? L(
                'Il ponte si alza: saltatelo con l’auto, oppure riabbassatelo dalla garitta',
                'The bridge is rising: jump it with the car, or lower it from the guard hut',
                'El puente se levanta: saltadlo con el coche, o volved a bajarlo desde la garita',
              )
            : L(
                'Fuori, in auto, e via da Navi: la milizia vi sta dietro',
                'Out, into the car, away from Navi: the police are after you',
                'Fuera, al coche y lejos de Navi: la milicia os pisa los talones',
              )
          : L(
              'Uscite e tornate al garage con calma: nessuno sa niente',
              'Leave and drive back to the garage calmly: nobody knows a thing',
              'Salid y volved al garaje con calma: nadie sabe nada',
            ),
      ),
      done: false,
      best: 'autista',
      at: me.inside ? [doorAt('strada'), doorAt('retro')] : [me.base],
    });
  }
  return {
    title: h.loud
      ? T(() => L('PRENDETE L’ORO E SCAPPATE', 'GRAB THE GOLD AND RUN', 'COGED EL ORO Y HUID'))
      : T(() => L('PRENDETE L’ORO E USCITE', 'TAKE THE GOLD AND LEAVE', 'COGED EL ORO Y SALID')),
    goals,
  };
}

/** quante volte si usa ogni medicazione della banca (Phil, 25 dicembre) */
export const MEDKIT_USES = 2;

/** fatto il sopralluogo si sa dove sono le medicazioni (quelle rimaste) e le munizioni (Phil, 24 dicembre) */
export function heistSupplies(h: HeistState): { what: 'medkit' | 'ammo'; at: P3 }[] {
  if (HEIST_PHOTOS.some((p) => !h.photos.includes(p))) return [];
  const plan = bankPlan(h.seed);
  return [
    ...[...new Set(h.medkits)].map((i) => ({
      what: 'medkit' as const,
      at: bankWorld(plan.medicazioni[i]!),
    })),
    { what: 'ammo' as const, at: bankWorld(plan.munizioni) },
  ];
}

/** fotografata una telecamera, nel colpo si vede sempre dove sono quelle accese, anche attraverso i muri (Phil, 25 dicembre) */
export function heistCams(h: HeistState): P3[] {
  if (!h.photos.includes('telecamere') || h.loud || h.camsOff) return [];
  return bankPlan(h.seed).telecamere.flatMap((s, i) =>
    h.camsBroken.includes(i) ? [] : [bankWorld(s)],
  );
}

/** la banca all'inizio: del colpo, o di un giorno qualsiasi coi clienti */
export function freshHeist(prep: HeistPrep, day: boolean, crew = 1): HeistState {
  const plan = bankPlan(prep.seed);
  return {
    seed: prep.seed,
    men: {},
    // di giorno ci lavorano: di là dagli sportelli è tutto aperto, tranne il caveau
    open: day ? ['strada', 'banco', 'cancello', 'blindata'] : [],
    loud: 0,
    inside: false,
    camsOff: false,
    camsBroken: [],
    panes: [],
    alarmOff: false,
    keys: false,
    card: false,
    notes: [],
    pagers: {},
    answered: 0,
    wary: 0,
    levers: plan.leve.map(() => 0),
    beamsOff: day,
    boxes: [],
    bonus: 0,
    ...(prep.extras?.basista ? { tip: true } : {}),
    ...(prep.extras?.riserva ? { spare: true } : {}),
    ...(prep.extras?.lamiere ? { plates: true } : {}),
    shut: [],
    code: false,
    bolts: false,
    crew,
    tool: 'auto',
    wave: { n: 0, left: 0, next: 0, phase: 'calma', until: 0 },
    breaches: plan.breaches.map(() => 0),
    piles: plan.piles.map(() => pileLoads(crew)),
    glass: false,
    samovar: 'teca',
    car: 0,
    ...(!day && crew > CAR_SEATS_HEIST ? { moto: 0 } : {}),
    drops: [],
    // dalla cassa dei contrabbandieri escono metà delle munizioni di scorta
    stock: {
      ammo: (2 + 2 * crew) / (prep.how?.includes('cassa') ? 2 : 1),
      medkits: 1 + Math.ceil(crew / 2),
    },
    medkits: plan.medicazioni.flatMap((_, i) => Array<number>(MEDKIT_USES).fill(i)),
    fallen: {},
    bridge: 0,
    silencers: prep.done.includes('silenziatori'),
    optics: prep.done.includes('mirini'),
    photos: [...prep.photos],
  };
}

/** com'è andata: sul foglio dell'alba (NightSummary.heist) */
export interface HeistResult {
  won: boolean;
  loads: number;
  /** carichi trovati nelle cassette di sicurezza */
  bonus: number;
  /** portati a casa ma non pagati: era la parte di chi non è tornato */
  unpaid?: number;
  samovar: boolean;
  loud: boolean;
  /** quanti erano: da qui quanto valeva il samovar */
  crew: number;
  /** chi c'era e com'era vestito, per la scena finale (client/src/game/finale.ts): il giorno dopo ruoli e vestiti cambiano */
  team?: HeistMate[];
}
export interface HeistMate {
  id: string;
  name: string;
  role: Role | null;
  job?: HeistRole;
  outfit?: Outfit;
  /** non è tornato con gli altri */
  out?: 'preso' | 'morto';
}
