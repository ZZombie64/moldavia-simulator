import { randomUUID } from 'node:crypto';
import type { GameSocket as WebSocket } from './socket.js';
import { env } from './env.js';
import {
  CHASE_PHASES,
  inDoorway,
  isStreetMan,
  type ChasePhase,
  soleNoise,
  heistNeeds,
  HEIST_MOTO,
  MOTO_HOME,
  HEIST_ROLES,
  LOAD_VALUE,
  SAMOVAR_VALUE,
  freshPrep,
  inBank,
  ALARM_CALL,
  BACKUP,
  streetCars,
  AWAY_MS,
  BRIDGE_PRICE,
  BRIDGE_RANK,
  NAVI_SHORE_X,
  TOW_PRICE,
  ELEVATOR_FLOORS,
  ELEVATOR_FLOOR_H,
  elevatorDuration,
  type ElevatorState,
  BLAME_FADE,
  BLAME_GAP_MS,
  BLAME_MIN,
  isNoiseCause,
  type BlameWhat,
  type ResidentKind,
  type NoiseCause,
  babyLook,
  isRareLook,
  MONEY_STEPS,
  TROPHIES,
  type TrophyId,
  type TrophyTally,
  ALARM_DEAF,
  ALARM_DECAY,
  SHOT_ECHO_MS,
  ALARM_SHOUT,
  BAIL,
  CAR_GEARS,
  CAR_HOME,
  GETAWAY_CAR,
  MOPED_HOME,
  fitsMoped,
  type MopedState,
  type SidecarState,
  CAR_SEATS,
  RADIO_STATIONS,
  CITY_SEED,
  FENCE_CUT,
  LETHAL_FALL,
  DOG_LETHAL_THROW,
  liftRestMs,
  hasBoost,
  gunLoud,
  BOOSTS,
  ROLE_INFO,
  type BoostId,
  weaponOf,
  weaponsOf,
  SEAL_NIGHTS,
  STUN_MS,
  bodyKey,
  bodyOfKey,
  ITEMS,
  MAX_PLAYERS,
  NIGHT_REAL_MS,
  ROLES,
  TICK_RATE,
  UPGRADES,
  upgradeLevel,
  inBase,
  itemKindOf,
  HEIST_PHOTOS,
  JOB_ITEMS,
  PLANS_ITEM,
  SAMOVAR_ITEM,
  SILENCERS_PRICE,
  jobItemsTonight,
  type SetupWay,
  SUNK_LOOT,
  heistCarHome,
  silencersReady,
  TURNER,
  type HeistSetup,
  isOutfit,
  canUnbolt,
  fullOutfit,
  NO_OUTFIT,
  itemOf,
  gangSeed,
  rankOf,
  RANKS,
  FUNERAL,
  RADIO_TAPE,
  gearOf,
  isMarketTool,
  nearClerk,
  nearDealer,
  isDealerStock,
  DEALER_NAME,
  CLERK_NAME,
  offerOf,
  withOffer,
  toolSlots,
  ownsCloth,
  canOpen,
  canDisarm,
  WEAPONS,
  type Weapon,
  type ToolId,
  type SecretKind,
  type ResidentState,
  type ShotHit,
  type Outfit,
  buildingOf,
  trapKey,
  rollApartment,
  APT_ID,
  OFFICE_APT,
  RESIDENT_KEY,
  residentRoll,
  shedGuard,
  sidecarVilla,
  GUARD_AIM_MS,
  residentKeys,
  aptOfKey,
  isVilla,
  partyVilla,
  villaAway,
  RESIDENT_SENSE,
  WAKE_RATE,
  WAKE_DECAY,
  REUSABLE_TRAPS,
  WAKE_STIR,
  type ResidentLevel,
  type TrapKind,
  type CarState,
  type BodyState,
  type HeistAct,
  type HeistPrep,
  type HeistRole,
  type GangState,
  type GarageAction,
  type ItemKind,
  type ItemState,
  type LobbyState,
  type NightSummary,
  type NpcState,
  type Phase,
  type PlayerState,
  type Role,
  type ServerMessage,
  type Txt,
  type UpgradeId,
  type Vec3,
  type WorldState,
  L,
  T,
  COLLAPSED_STAIRS,
  inOffice,
  type OfficeAction,
  canPlace,
  annexVilla,
  comboKey,
  hasAnnexDoor,
  hasCombo,
  isPlace,
  type PlaceAct,
} from '@game/shared';
import { Garage } from './garage.js';
import { HeistRun } from './heist.js';
import { HeistJobs } from './jobs.js';
import { Office } from './office.js';
import { Market } from './market.js';
import { loadGang, resetGang, saveGangs } from './gangs.js';

/** quanto piange un bambino della culla (ms), quanto rumore fa (al secondo, come i giocatori) e quanto sveglia */
const CRY_MS = 12000;
const CRY_NOISE = 2.4;
const CRY_WAKE = 1.2;

interface Client {
  ws: WebSocket;
  state: PlayerState;
  ready: boolean;
  /** segreto fra lui e il server, per le richieste HTTP */
  key: string;
  /** gli è caduta la linea: se non torna entro AWAY_MS esce davvero */
  away?: ReturnType<typeof setTimeout>;
}

/**
 * Una stanza per istanza dell'Activity (discordSdk.instanceId), legata alla banda del server Discord.
 * Fase "lobby": ruoli (unici), pronti, acquisti; l'host avvia la notte.
 * Fase "night": il server tiene porte aperte e posizione del bottino; all'alba vende e torna alla lobby.
 */
/** quanti agenti in giro al massimo, coi rinforzi e quelli stesi */
const NPCS_MAX = 40;
/** chi «tiene» la roba affondata: nessun giocatore, così sparisce per tutti e all'alba è persa */
const LAKE = 'lago';

/** un punto più in basso di `by` metri */
const lower = (p: Vec3, by: number): Vec3 => [p[0], p[1] - by, p[2]];

export class Room {
  private clients = new Map<string, Client>();
  private timer: NodeJS.Timeout;
  private phase: Phase = 'lobby';
  private hostId: string | null = null;
  private gang: GangState;
  private nightStart = 0;
  private dayStart = Date.now();
  private lastNight: NightSummary | null = null;
  /** nel colpo in cinque: chi ha guidato la moto per ultimo */
  private motoBy: string | null = null;
  private world: WorldState;
  private stashedBy: { kind: ItemKind; by: string }[] = [];
  /** la roba finita in fondo al lago, e chi la portava (per il resoconto dell'alba) */
  private sunk = new Map<string, string>();
  /** chi ha toccato per ultimo ogni oggetto (per il resoconto dell'alba) */
  private lastHolder = new Map<string, string>();
  /** id giocatore -> nome, per il resoconto anche di chi è uscito */
  private names = new Map<string, string>();
  /** l'allarme più alto di stanotte (per «Nessuno ha visto niente») */
  private alarmPeak = 0;
  /** da dove è partito un bambino lanciato dal Forte (per Homerun) */
  private kidFrom = new Map<string, Vec3>();
  /** da dove è partito un cane lanciato dal Forte: oltre DOG_LETHAL_THROW metri muore */
  private dogFrom = new Map<string, Vec3>();
  /** l'abitante armato: quando ha cominciato a prendere la mira, e quanti colpi ha già sparato stanotte */
  private aimStart = new Map<string, number>();
  private resShots = new Map<string, number>();
  // rischio: allarme del vicinato, chiamate alla milizia, agenti (simulati dal capo)
  private alarm = 0;
  /** fino a quando il rumore che arriva è l'eco di uno sparo (vedi raise) */
  private shotUntil = 0;
  /** di chi è la colpa: barra dell'allarme alzata per giocatore e causa (cala col tempo), e l'ultima scritta */
  private blames = new Map<string, { n: number; at: number; last: number }>();
  /** quanto ognuno ha alzato la barra di recente (cala come lei): chi ne ha di più ha fatto chiamare la milizia */
  private guilt = new Map<string, { n: number; at: number }>();
  private lastNoise: Vec3 = [0, 0, 0];
  /** la macchina della banda: la muove chi guida, qui solo i posti e l'ultima posizione */
  private car: CarState = {
    pos: [...CAR_HOME.pos],
    rot: [...CAR_HOME.rot],
    vel: [0, 0, 0],
    seats: Array<string | null>(CAR_SEATS).fill(null),
    throttle: 0,
    steer: 0,
    horn: false,
    windows: [0, 0, 0, 0],
    radio: 0,
    trunk: false,
  };
  /** il motorino di Fred: lo muove chi ci sta sopra, qui solo chi è e l'ultima posizione */
  private moped: MopedState = Room.mopedHome();
  /** la moto col sidecar di stanotte, se c'è (sidecarVilla) */
  private sidecar: SidecarState | null = null;
  /** chi è appena caduto dal motorino: per qualche secondo manda ancora dove striscia */
  private mopedSlider: string | null = null;
  private mopedSlideUntil = 0;
  private static mopedHome(): MopedState {
    return {
      pos: [...MOPED_HOME.pos],
      yaw: MOPED_HOME.yaw,
      lean: 0,
      pitch: 0,
      speed: 0,
      throttle: 0,
      steer: 0,
      horn: false,
      rider: null,
    };
  }
  /** ponte, saracinesca, luce e radio: le regole stanno in garage.ts */
  private readonly garage: Garage;
  /** l'ufficio NAVI di giorno: allarme, telefonate, guardie (office.ts) */
  private readonly office: Office;
  /** il minimarket Sputnik: le regole stanno in market.ts */
  private readonly market: Market;
  /** il colpo in banca di stanotte; di giorno, la stessa banca aperta ai clienti (heist.ts) */
  private heist: HeistRun | null = null;
  private heistRoles: Record<string, HeistRole> = {};
  /** il furgone delle armi e l'auto della fuga da rubare stanotte (jobs.ts) */
  private jobs: HeistJobs | null = null;
  private jobsAt = 0;
  /** da quando sono tutti in garage col bottino */
  private heistHome = 0;
  private lastShout = 0;
  private lastCall = 0;
  private calls = 0;
  /** quante di quelle erano rinforzi, quante in questo inseguimento, e quando c'è stato l'ultimo e si inseguiva */
  private backups = 0;
  private chase = { sent: 0, at: 0, seen: 0 };
  private npcs: NpcState[] = [];
  private lastTick = Date.now();
  /** sonno perso da ogni abitante (1 = sveglio), solo per gli appartamenti disturbati */
  private wake = new Map<string, number>();
  /** villette: chi si sveglierà perché lo chiama un altro della famiglia, e quando (ms) */
  private chain = new Map<string, number>();
  /** la festa finita in rissa: quando il miliziano invitato si decide a chiamare i colleghi (ms, 0 = no) */
  private partyCall = 0;
  /** le portinaie che hanno alzato la cornetta stanotte (palazzo → quando arriva la chiamata, 0 = già fatta) */
  private porters = new Map<number, { at: number; pos: Vec3; by: string }>();
  /** i nonni dei capanni svegli stanotte: a chi mirano, da quando, quanti colpi */
  private guards = new Map<string, { target: string; start: number; shots: number }>();
  /** stanotte quanti pezzi per tipo sono già andati al ricettatore */
  private soldTonight: Partial<Record<ItemKind, number>> = {};
  /** quando scade lo stato di ogni abitante sveglio (ms), e cosa faceva prima di alzare le mani */
  private rUntil = new Map<string, { until: number; prev?: ResidentState }>();
  /** colpi sparati stanotte, "giocatore:arma" */
  private shots = new Map<string, number>();
  /** gli abitanti che hanno visto sparare la pistola a piombini: sanno che è finta e non alzano più le mani */
  private fakeGun = new Set<string>();
  /** i bambini delle culle fatti addormentare coi piombini: per stanotte non piangono più */
  private naps = new Set<string>();
  /** i bambini delle culle che piangono: fino a quando, dove, di che casa, e chi li ha svegliati */
  private cries = new Map<
    string,
    { until: number; pos: Vec3; apt: string; by: string; acc: number }
  >();
  /** quando si rialza chi è steso (ms): cani, passanti, randagi (gli abitanti stanno in rUntil) */
  private bUntil = new Map<string, number>();
  /** chi ha steso o lanciato ognuno: dice lui dove si è fermato */
  private authors = new Map<string, string>();
  /** da quando ognuno tiene sollevato qualcuno (ms) */
  private liftAt = new Map<string, number>();
  /** da quando suona la cassetta (ms) */
  private tapeAt = 0;
  /** ultima asse o coccio calpestato da ognuno (ms) */
  private stepped = new Map<string, number>();

  constructor(
    readonly id: string,
    gangKey: string,
    private onEmpty: () => void,
  ) {
    this.gang = loadGang(gangKey);
    this.office = new Office({
      isDay: () => this.phase === 'lobby',
      isNight: () => this.phase === 'night',
      // la roba dell'ufficio si prende come quella di una casa aperta (pick guarda world.openDoors)
      unlocked: (by) => {
        if (!this.world.openDoors.includes(OFFICE_APT)) this.world.openDoors.push(OFFICE_APT);
        this.broadcast({ t: 'door', door: OFFICE_APT, by });
      },
      people: () =>
        [...this.clients.values()]
          .filter((c) => !c.away && !c.state.arrested)
          .map((c) => ({ id: c.state.id, pos: c.state.pos })),
      broadcast: (msg) => this.broadcast(msg),
      out: (id, why, fine) => this.officeOut(id, why, fine),
    });
    if (this.gang.getaway?.on) this.car.pos = lower(CAR_HOME.pos, GETAWAY_CAR.sink);
    this.garage = new Garage({
      car: this.car,
      gang: this.gang,
      isDay: () => this.phase === 'lobby',
      people: () => [...this.clients.values()].map((c) => c.state.pos),
      toast: (text) => this.toast(text),
      gangChanged: () => {
        saveGangs();
        this.broadcastLobby();
      },
    });
    this.market = new Market({
      gang: this.gang,
      isDay: () => this.phase === 'lobby',
      toast: (text) => this.toast(text),
      gangChanged: () => {
        saveGangs();
        this.broadcastLobby();
      },
      ate: (id, what) =>
        this.broadcast({ t: 'ate', id, what, pos: this.clients.get(id)?.state.pos ?? [0, 0, 0] }),
    });
    this.world = this.freshWorld();
    this.openBank();
    this.timer = setInterval(() => this.tick(), 1000 / TICK_RATE);
  }

  // ---- il colpo in banca ----

  /** quello che la banda ha preparato (la banca c'è sempre, anche prima di sbloccare il colpo) */
  private get prep(): HeistPrep {
    return (this.gang.heist ??= freshPrep(1 + Math.floor(Math.random() * 1e6)));
  }
  private newRun(day: boolean) {
    return new HeistRun(
      {
        people: () =>
          [...this.clients.values()].map((c) => ({
            id: c.state.id,
            pos: c.state.pos,
            crouch: !!c.state.crouch,
            torch: !!c.state.torch,
            hush: soleNoise(gearOf(this.gang, c.state.id).suole),
            out: !!c.away || c.state.arrested || !!c.state.hidden,
          })),
        broadcast: (msg) => {
          if (msg.t === 'heistPhoto') {
            saveGangs();
            this.broadcastLobby();
          }
          this.broadcast(msg);
        },
        dead: (id) => this.takeOut(id, 'banca', true),
        police: (pos) => this.broadcast({ t: 'call', pos, id: `m${this.calls++}` }),
        car: () => this.car.pos,
        escort: (id) => this.broadcast({ t: 'heistOut', id }),
        trunk: () => this.car.trunk,
        moto: () => this.sidecar,
        sunk: () => this.setItem(SAMOVAR_ITEM, { at: 'world', pos: [...SUNK_LOOT] }, ''),
        street: {
          npcs: () => this.npcs,
          car: () => this.car,
          moto: () => (this.heist?.state.moto === undefined ? null : this.sidecar),
          unseat: () => {
            for (const id of this.car.seats) if (id) this.unseat(id);
          },
          swap: (pos, rot) =>
            Object.assign(this.car, { pos, rot, vel: [0, 0, 0], throttle: 0, trunk: false }),
          samovar: (pos) => this.setItem(SAMOVAR_ITEM, { at: 'world', pos }, ''),
          shutter: (open) => {
            // mai addosso a chi ci sta sotto
            const under =
              inDoorway(this.car.pos, 2.1) ||
              [...this.clients.values()].some((c) => inDoorway(c.state.pos, 0.5));
            if (open || !under) this.garage.state.open = open;
          },
        },
      },
      this.prep,
      day ? {} : this.heistRoles,
      day,
    );
  }
  private openBank() {
    this.heist = this.newRun(true);
  }

  heistAct(userId: string, act: HeistAct) {
    const c = this.clients.get(userId);
    if (!c || !act || typeof act !== 'object') return;
    if (act.a === 'role') {
      if (this.phase !== 'lobby') return;
      if (act.role === null) delete this.heistRoles[userId];
      else {
        if (!HEIST_ROLES.includes(act.role)) return;
        if (Object.entries(this.heistRoles).some(([id, r]) => r === act.role && id !== userId))
          return;
        this.heistRoles[userId] = act.role;
      }
      return this.broadcastLobby();
    }
    if (act.a === 'start') return this.startHeist(userId);
    if (act.a === 'parts' || act.a === 'pickup' || act.a === 'pay') return this.turner(userId, act);
    this.heist?.act(userId, c.state.pos, act);
  }

  /** un setup è fatto: si salva subito, e lo sanno tutti */
  private setupDone(what: HeistSetup, by: string, way?: SetupWay) {
    if (this.prep.done.includes(what)) return;
    if (way) (this.prep.how ??= []).push(way);
    // le piante del municipio dicono tutto quello che si poteva fotografare
    if (what === 'recon') this.prep.photos = [...HEIST_PHOTOS];
    this.prep.done.push(what);
    saveGangs();
    this.broadcast({ t: 'heistSetup', what, by });
    this.broadcastLobby();
  }

  /** il tornitore di Navi: un termosifone oggi, i silenziatori un'altra notte */
  private turner(
    userId: string,
    act: { a: 'parts'; item: string } | { a: 'pickup' } | { a: 'pay' },
  ) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'night' || this.heist || c.state.arrested || c.state.down) return;
    const [x, z] = TURNER.pos;
    if (Math.hypot(c.state.pos[0] - x, c.state.pos[2] - z) > 5) return;
    const p = this.prep;
    if (act.a === 'pickup') {
      if (silencersReady(p, this.gang.nights)) this.setupDone('silenziatori', userId);
      return;
    }
    if (p.done.includes('silenziatori') || p.parts !== undefined) return;
    if (act.a === 'pay') {
      if (this.gang.money < SILENCERS_PRICE) return;
      this.gang.money -= SILENCERS_PRICE;
      return this.setupDone('silenziatori', userId);
    }
    const s = this.world.items[act.item];
    if (s?.at !== 'held' || s.by !== userId) return;
    if (itemKindOf(this.world.lootSeed, act.item) !== 'termosifone') return;
    p.parts = this.gang.nights;
    saveGangs();
    this.setItem(act.item, { at: 'stash' }, userId);
    this.broadcast({ t: 'heistSetup', what: 'pezzi', by: userId });
    this.broadcastLobby();
  }

  private newJobs() {
    if (rankOf(this.gang) < BRIDGE_RANK) return null;
    return new HeistJobs(
      {
        people: () =>
          [...this.clients.values()].map((c) => ({
            id: c.state.id,
            pos: c.state.pos,
            out: !!c.away || c.state.arrested,
          })),
        blocks: () => [this.car.pos, this.moped.pos],
        done: (what, by) => this.setupDone(what, by),
        police: (pos) => this.broadcast({ t: 'call', pos, id: `m${this.calls++}` }),
        cutter: (id) => gearOf(this.gang, id).equip.includes('pinze'),
        wail: (by) => {
          this.alarm = Math.min(100, this.alarm + 30);
          this.blame(by, 'antifurto', 30);
        },
      },
      this.world.lootSeed,
      this.prep,
    );
  }

  private startHeist(userId: string) {
    if (userId !== this.hostId || this.phase !== 'lobby') return;
    const c = this.clients.get(userId)!;
    const no = (it: string, en: string, es: string) =>
      send(c.ws, { t: 'error', message: T(() => L(it, en, es)) });
    if (rankOf(this.gang) < BRIDGE_RANK)
      return no(
        'Il colpo non è ancora sbloccato',
        'The heist isn’t unlocked yet',
        'El golpe aún no está desbloqueado',
      );
    const missing = heistNeeds(this.clients.size).filter((s) => !this.prep.done.includes(s));
    if (missing.length === 1 && missing[0] === 'moto')
      return no(
        'In cinque in auto non ci state: prima rubate la moto col sidecar',
        'Five won’t fit in the car: steal the sidecar motorbike first',
        'Cinco no cabéis en el coche: antes robad la moto con sidecar',
      );
    if (missing.length)
      return no(
        'Mancano dei setup: guardate la lavagna del colpo',
        'Some setups are missing: check the heist board',
        'Faltan preparativos: mirad la pizarra del golpe',
      );
    const all = [...this.clients.values()];
    if (!all.every((o) => this.heistRoles[o.state.id]))
      return no(
        'Tutti devono scegliere un ruolo per il colpo',
        'Everyone has to pick a heist role',
        'Todos tienen que elegir un papel para el golpe',
      );
    // nel resto del gioco ognuno ha il suo ruolo di sempre: chi non l'ha scelto ne prende uno libero
    for (const o of all) o.state.role ??= this.freeRole();
    this.startNight();
    // al posto della berlina c'è l'auto rubata, che sta un filo più bassa
    if (!this.gang.getaway?.on) this.car.pos = lower(this.car.pos, GETAWAY_CAR.sink);
    this.heist = this.newRun(false);
    this.heistHome = 0;
    // in cinque: la moto aspetta fuori dal garage
    this.sidecar =
      this.heist.state.moto === undefined
        ? null
        : {
            apt: HEIST_MOTO,
            pos: [...MOTO_HOME.pos],
            yaw: MOTO_HOME.yaw,
            speed: 0,
            throttle: 0,
            steer: 0,
            rider: null,
          };
    this.motoBy = null;
    this.jobs = null;
    this.world.openDoors = [];
    this.world.heist = this.heist.state;
    this.broadcast({ t: 'world', world: this.world });
    this.broadcastLobby();
  }

  /** un giro del colpo: niente orologio, vicini né allarme del quartiere */
  private heistTick(now: number) {
    const h = this.heist!;
    h.tick(now);
    const alive = [...this.clients.values()].filter((c) => !c.state.arrested);
    const men = h.state.men;
    const inCar = h.state.car > 0 || h.state.samovar === 'auto';
    // la moto con l'oro si aspetta finché chi la guidava è ancora in gioco
    const onMoto = !!h.state.moto && alive.some((c) => c.state.id === this.motoBy);
    const loot =
      inCar || !!h.state.moto || this.samovarHome() || alive.some((c) => men[c.state.id]?.bag);
    const home =
      loot &&
      // l'auto con l'oro deve essere tornata anche lei
      (!inCar || heistCarHome(this.car.pos)) &&
      (!onMoto || this.motoHome()) &&
      alive.length > 0 &&
      // con le volanti addosso non è ancora finita
      !h.escape.locked &&
      alive.every((c) => inBase(c.state.pos) && !men[c.state.id]?.down);
    if (!home) this.heistHome = 0;
    else if (!this.heistHome) this.heistHome = now;
    else if (now - this.heistHome > 2500) this.finishHeist(true);
  }

  /** la moto del quinto è tornata davanti al garage, o dentro */
  private motoHome() {
    return !!this.sidecar?.pos && heistCarHome(this.sidecar.pos);
  }

  /** il samovar è in garage: posato dentro, o in braccio a chi c'è */
  private samovarHome() {
    const s = this.world.items[SAMOVAR_ITEM];
    if (s?.at === 'world') return inBase(s.pos);
    const by = s?.at === 'held' ? this.clients.get(s.by) : null;
    return s?.at === 'stash' || (!!by && inBase(by.state.pos));
  }

  /** com'è andata: i soldi, e cosa si perde per la prossima volta */
  private finishHeist(won: boolean) {
    const h = this.heist!.state;
    const alive = [...this.clients.values()].filter((c) => !c.state.arrested);
    const mine = alive.map((c) => h.men[c.state.id]).filter((m) => !!m);
    const samovar = won && (h.samovar === 'auto' || this.samovarHome());
    const loads = won
      ? h.car + (this.motoHome() ? (h.moto ?? 0) : 0) + mine.reduce((s, m) => s + m.bag, 0)
      : 0;
    const ok = won && (loads > 0 || samovar);
    // le cassette sono un di più: senza oro del caveau né samovar il colpo non è riuscito e non si pagano
    const bonus = ok ? h.bonus : 0;
    const earned = (loads + bonus) * LOAD_VALUE + (samovar ? SAMOVAR_VALUE : 0);
    const out = [...this.clients.values()].filter((c) => c.state.arrested);
    const dead = out.filter((c) => c.state.dead).map((c) => c.state.name);
    const arrested = out.filter((c) => !c.state.dead).map((c) => c.state.name);
    const bail = Math.min(this.gang.money + earned, arrested.length * BAIL);
    const rankWas = rankOf(this.gang);
    this.gang.earned = (this.gang.earned ?? 0) + earned;
    this.gang.money += earned - bail;
    this.gang.nights++;
    const p = this.prep;
    if (ok) {
      // la roba usata non c'è più, trapano compreso: per il prossimo si ricomincia, e la banca riapre cambiata
      p.done = [];
      p.photos = [];
      p.seed = 1 + Math.floor(Math.random() * 1e6);
      p.wins++;
      if (samovar) p.samovar = true;
      delete p.parts;
      delete p.how;
    } else if (h.inside) {
      // andata male: armi, auto e trapano sono rimasti là, il resto resta
      p.done = p.done.filter((s) => !heistNeeds(h.crew).includes(s));
      delete p.how;
    }
    saveGangs();
    this.lastNight = {
      at: Date.now(),
      night: this.gang.nights,
      stashed: [],
      lost: [],
      earned,
      arrested,
      dead,
      funerals: 0,
      promoted: rankOf(this.gang) > rankWas ? rankOf(this.gang) : undefined,
      bail,
      allOut: !won,
      gameOver: false,
      heist: { won: ok, loads, bonus, samovar, loud: !!h.loud, crew: h.crew },
    };
    this.backToDay();
  }

  private freshWorld(): WorldState {
    this.wake.clear();
    this.chain.clear();
    this.partyCall = 0;
    this.sunk.clear();
    this.porters.clear();
    this.guards.clear();
    this.shots.clear();
    this.fakeGun.clear();
    this.naps.clear();
    this.cries.clear();
    this.rUntil.clear();
    this.bUntil.clear();
    this.authors.clear();
    this.liftAt.clear();
    this.soldTonight = {};
    const hot = Object.entries(this.gang.hot ?? {})
      .filter(([, n]) => n > 0)
      .map(([b]) => Number(b));
    const lootSeed = gangSeed(CITY_SEED, this.gang);
    const party = partyVilla(lootSeed);
    return {
      lootSeed,
      // alla festa la porta di casa è aperta: gli invitati vanno e vengono
      openDoors: party ? [party] : [],
      items: {},
      stashValue: 0,
      residents: {},
      rmode: {},
      bodies: {},
      phones: [],
      tanks: [],
      disarmed: [],
      opened: [],
      sprung: [],
      hot,
    };
  }

  join(ws: WebSocket, user: { id: string; name: string }, resume?: string): PlayerState {
    const previous = this.clients.get(user.id);
    if (previous && resume === previous.key) return this.comeBack(ws, previous);
    if (!previous && this.clients.size >= MAX_PLAYERS)
      throw Object.assign(new Error(`La banda è al completo (${MAX_PLAYERS})`), {
        txt: T(() =>
          L(
            `La banda è al completo (${MAX_PLAYERS})`,
            `The gang is full (${MAX_PLAYERS})`,
            `La banda está al completo (${MAX_PLAYERS})`,
          ),
        ),
      });
    // stesso utente da due schede: la vecchia connessione viene chiusa, ruolo conservato
    if (previous?.ws.readyState === previous?.ws.OPEN) previous?.ws.close(4000, 'replaced');
    // la pagina nuova non ha più in mano niente: quello che portava cade a terra, come quando si esce
    if (previous) this.letGo(user.id);
    const role = previous?.state.role ?? (this.phase === 'night' ? this.freeRole() : null);
    const state: PlayerState = previous?.state ?? {
      id: user.id,
      name: user.name,
      role,
      pos: [0, -100, 0],
      yaw: 0,
      carry: null,
      arrested: false,
    };
    state.role = role;
    state.outfit = this.gang.outfits?.[user.id];
    const key = randomUUID();
    this.clients.set(user.id, { ws, state, ready: previous?.ready ?? false, key });
    this.names.set(user.id, user.name);
    this.hostId ??= user.id;
    if (this.phase === 'night' && this.heist && !this.heist.state.men[user.id]) {
      // a missione cominciata si prende il ruolo del colpo che manca
      const taken = Object.values(this.heist.state.men).map((m) => m.role);
      this.heist.join(user.id, HEIST_ROLES.find((r) => !taken.includes(r)) ?? 'armato');
    }
    send(ws, { t: 'welcome', selfId: user.id, key, lobby: this.lobby(), world: this.world });
    // l'ascensore del palazzo 19: dov'è adesso, per chi arriva
    send(ws, { t: 'elevator', elevator: this.elevatorNow() });
    this.broadcastLobby();
    return state;
  }

  /** la linea è tornata in tempo: stesso posto, stessa roba; il suo gioco si riallinea da solo (net.ts) */
  private comeBack(ws: WebSocket, c: Client): PlayerState {
    const was = c.away;
    clearTimeout(c.away);
    c.away = undefined;
    // la vecchia connessione può essere morta senza che il server lo sappia ancora
    if (c.ws.readyState === c.ws.OPEN) c.ws.close(4000, 'replaced');
    c.ws = ws;
    const { id, name } = c.state;
    send(ws, { t: 'welcome', selfId: id, key: c.key, lobby: this.lobby(), world: this.world });
    send(ws, { t: 'elevator', elevator: this.elevatorNow() });
    if (was)
      this.toast(T(() => L(`${name} è rientrato.`, `${name} is back.`, `${name} ha vuelto.`)));
    this.broadcastLobby();
    return c.state;
  }

  /** la connessione si è chiusa: di notte si aspetta un po', può essere solo la linea */
  leave(userId: string, ws: WebSocket) {
    const c = this.clients.get(userId);
    if (c?.ws !== ws || c.away) return;
    if (this.phase !== 'night') return this.depart(userId);
    c.away = setTimeout(() => this.depart(userId), AWAY_MS);
    // chi guida lascia il volante, chi porta un compagno lo posa
    this.dropLift(userId);
    this.unseat(userId);
    this.offMoped(userId);
    this.offSidecar(userId);
    if (this.hostId === userId) this.newHost();
    const { name } = c.state;
    this.toast(
      T(() =>
        L(
          `${name} ha perso la connessione: gli teniamo il posto per un minuto.`,
          `${name} lost connection: we’ll keep their place for a minute.`,
          `${name} ha perdido la conexión: le guardamos el sitio un minuto.`,
        ),
      ),
    );
    this.broadcastLobby();
  }

  /** il capo è uscito: tocca a un altro, meglio se ha la linea */
  private newHost() {
    const all = [...this.clients];
    this.hostId = (all.find(([, c]) => !c.away) ?? all[0])?.[0] ?? null;
  }

  /** non porta più niente e non sta più da nessuna parte: quello che aveva cade dov'era */
  private letGo(userId: string) {
    const c = this.clients.get(userId)!;
    clearTimeout(c.away);
    this.dropLift(userId);
    if (this.phase === 'night') this.heist?.leave(userId);
    this.unseat(userId);
    this.offMoped(userId);
    this.offSidecar(userId);
    for (const [id, s] of Object.entries(this.world.items)) {
      if (s.at === 'held' && s.by === userId)
        this.setItem(id, { at: 'world', pos: c.state.pos }, userId);
    }
  }

  private depart(userId: string) {
    if (!this.clients.has(userId)) return;
    this.letGo(userId);
    this.clients.delete(userId);
    delete this.heistRoles[userId];
    if (this.clients.size === 0) {
      clearInterval(this.timer);
      this.onEmpty();
      return;
    }
    if (this.hostId === userId) this.newHost();
    this.endIfAllOut();
    this.broadcastLobby();
  }

  // ---- lobby ----

  setRole(userId: string, role: Role | null) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby') return;
    // un ruolo che non esiste (client vecchio o messaggio inventato) rompe la lobby di tutti
    if (role !== null && !(ROLES as readonly string[]).includes(role)) return;
    if (role && [...this.clients.values()].some((o) => o !== c && o.state.role === role)) {
      return send(c.ws, {
        t: 'error',
        message: T(() => L('Ruolo già preso', 'Role already taken', 'Papel ya ocupado')),
      });
    }
    c.state.role = role;
    if (role !== 'fred') this.offMoped(userId);
    c.ready = false;
    this.broadcastLobby();
  }

  setReady(userId: string, ready: boolean) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby' || (ready && !c.state.role)) return;
    c.ready = ready;
    this.broadcastLobby();
  }

  /** il ponte di Navi (shared/src/bridge.ts): si paga di giorno, vale per la notte che viene */
  payBridge(userId: string) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby') return;
    const no = this.gang.bridge
      ? T(() =>
          L(
            'Già pagato: stanotte il ponte è giù',
            'Already paid: the bridge is down tonight',
            'Ya está pagado: esta noche el puente está bajado',
          ),
        )
      : rankOf(this.gang) < BRIDGE_RANK
        ? T(() =>
            L(
              `Il guardiano parla solo coi «${RANKS[BRIDGE_RANK].name}»`,
              `The bridge keeper only talks to “${RANKS[BRIDGE_RANK].name}”`,
              `El guarda solo habla con «${RANKS[BRIDGE_RANK].name}»`,
            ),
          )
        : this.gang.money < BRIDGE_PRICE
          ? T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'))
          : null;
    if (no) return send(c.ws, { t: 'error', message: no });
    this.gang.money -= BRIDGE_PRICE;
    this.gang.bridge = true;
    saveGangs();
    this.toast(
      T(() =>
        L(
          `${c.state.name} ha pagato il guardiano: stanotte il ponte di Navi è giù fino alle 4:30`,
          `${c.state.name} paid the keeper: tonight the Navi bridge is down until 4:30`,
          `${c.state.name} ha pagado al guarda: esta noche el puente de Navi está bajado hasta las 4:30`,
        ),
      ),
    );
    this.broadcastLobby();
  }

  /** a nuoto nel lago: quello che aveva in mano e nelle borse va a fondo, non lo ripesca nessuno */
  sink(userId: string, items: unknown) {
    if (this.phase !== 'night' || !Array.isArray(items)) return;
    for (const item of items) {
      if (typeof item !== 'string') continue;
      const s = this.world.items[item];
      if (s?.at !== 'held' || s.by !== userId) continue;
      this.sunk.set(item, userId);
      this.world.items[item] = { at: 'held', by: LAKE };
      this.broadcast({ t: 'item', item, state: { at: 'held', by: LAKE }, by: LAKE });
    }
  }

  buy(userId: string, upgrade: UpgradeId) {
    const c = this.clients.get(userId);
    const def = UPGRADES[upgrade];
    if (!c || !def || this.phase !== 'lobby') return;
    const level = upgradeLevel(this.gang, upgrade);
    const price = def.prices[level];
    if (price === undefined)
      return send(c.ws, {
        t: 'error',
        message: T(() => L('Già al massimo', 'Already maxed out', 'Ya está al máximo')),
      });
    if (this.gang.money < price)
      return send(c.ws, {
        t: 'error',
        message: T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero')),
      });
    this.gang.money -= price;
    this.gang.upgrades.push(upgrade);
    saveGangs();
    this.toast(
      T(() =>
        L(
          `${c.state.name} ha comprato: ${def.name} (livello ${level + 1})`,
          `${c.state.name} bought: ${def.name} (level ${level + 1})`,
          `${c.state.name} ha comprado: ${def.name} (nivel ${level + 1})`,
        ),
      ),
    );
    this.broadcastLobby();
  }

  /** all'armadio: compra per sé, coi soldi di tutti */
  buyGear(userId: string, id: string) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby' || typeof id !== 'string') return;
    const gear = gearOf(this.gang, userId);
    const o = offerOf(gear, id);
    const no = (message: Txt) => send(c.ws, { t: 'error', message });
    // il salame lo vende Filipp allo Sputnik, non l'armadio
    if (isMarketTool(id.split(':')[1]) && !o?.owned)
      return no(
        T(() =>
          L(
            'Questo si compra allo Sputnik',
            'You buy this at the Sputnik',
            'Esto se compra en el Sputnik',
          ),
        ),
      );
    // i vestiti li vende Franciscu, al bancone del negozio di vestiti (deciso da Phil, 15 dicembre)
    if (id.startsWith('vest:') && !o?.owned && !nearClerk(c.state.pos))
      return no(
        T(() =>
          L(
            `I vestiti si comprano da ${CLERK_NAME}, al negozio di vestiti sul viale`,
            `Clothes are sold by ${CLERK_NAME}, at the clothes shop on the avenue`,
            `La ropa la vende ${CLERK_NAME}, en la tienda de ropa de la avenida`,
          ),
        ),
      );
    // le armi le vende il venditore d'armi (DEALER_NAME), nel garage aperto del palazzo 12, non l'armadio (Davide, 16 dicembre)
    if (isDealerStock(id) && !o?.owned && !nearDealer(c.state.pos))
      return no(
        T(() =>
          L(
            `Le armi si comprano da ${DEALER_NAME}, nel garage aperto del palazzo 12`,
            `Weapons are sold by ${DEALER_NAME}, in the open garage of block 12`,
            `Las armas las vende ${DEALER_NAME}, en el garaje abierto del bloque 12`,
          ),
        ),
      );
    // i potenziamenti sono del loro ruolo (Phil, 16 dicembre); le armi, come sempre, dell'Armato
    const boost = id.startsWith('boost:') ? BOOSTS[id.slice(6) as BoostId] : null;
    if (boost && c.state.role !== boost.role)
      return no(
        T(() =>
          L(
            `Questo è solo per il ruolo ${ROLE_INFO[boost.role].name}`,
            `Only for the ${ROLE_INFO[boost.role].name} role`,
            `Esto es solo para el papel ${ROLE_INFO[boost.role].name}`,
          ),
        ),
      );
    // il secondo livello dopo il primo
    if (boost?.needs && !hasBoost(gear, boost.needs))
      return no(
        T(() =>
          L(
            `Prima ci vuole: ${BOOSTS[boost.needs!].name}`,
            `First you need: ${BOOSTS[boost.needs!].name}`,
            `Antes hace falta: ${BOOSTS[boost.needs!].name}`,
          ),
        ),
      );
    if (isDealerStock(id) && !boost && c.state.role !== 'armato')
      return no(
        T(() =>
          L(
            'Le armi le compra solo l’Armato',
            'Only the Gunman buys weapons',
            'Las armas solo las compra el Pistolero',
          ),
        ),
      );
    if (!o || o.owned) return no(T(() => L('Ce l’hai già', 'You already have it', 'Ya lo tienes')));
    if (rankOf(this.gang) < o.rank)
      return no(
        T(() =>
          L(
            `Serve il grado «${RANKS[o.rank]!.name}»`,
            `You need the rank “${RANKS[o.rank]!.name}”`,
            `Hace falta el rango «${RANKS[o.rank]!.name}»`,
          ),
        ),
      );
    if (this.gang.money < o.price)
      return no(T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero')));
    this.gang.money -= o.price;
    (this.gang.gear ??= {})[userId] = withOffer(gear, id);
    saveGangs();
    if (id.startsWith('vest:')) {
      this.trophy('vestiti', userId);
      if (id.startsWith('vest:shoes:')) this.trophy('shoes', userId);
    }
    // il nome si rilegge nelle due lingue (o è già una copia, fatta prima dell'acquisto)
    this.toast(
      T(() =>
        L(
          `${c.state.name} ha comprato: ${offerOf(gear, id)!.name}`,
          `${c.state.name} bought: ${offerOf(gear, id)!.name}`,
          `${c.state.name} ha comprado: ${offerOf(gear, id)!.name}`,
        ),
      ),
    );
    this.broadcastLobby();
  }

  /** l'Armato si porta un'arma sola: si sceglie di giorno */
  arm(userId: string, weapon: Weapon) {
    if (!this.clients.has(userId) || this.phase !== 'lobby' || !Object.hasOwn(WEAPONS, weapon))
      return;
    const gear = gearOf(this.gang, userId);
    // se ne porta una sola, a scelta fra quelle che ha (Phil, 16 dicembre)
    if (!weaponsOf(gear).includes(weapon)) return;
    (this.gang.gear ??= {})[userId] = { ...gear, arma: weapon };
    saveGangs();
    this.broadcastLobby();
  }

  /** quali attrezzi si porta alla cintura stanotte */
  equip(userId: string, tools: ToolId[]) {
    if (!this.clients.has(userId) || this.phase !== 'lobby' || !Array.isArray(tools)) return;
    const gear = gearOf(this.gang, userId);
    const list = [...new Set(tools)]
      .filter((t) => gear.tools.includes(t))
      .slice(0, toolSlots(gear));
    (this.gang.gear ??= {})[userId] = { ...gear, equip: list };
    saveGangs();
    this.broadcastLobby();
  }

  start(userId: string) {
    if (userId !== this.hostId || this.phase !== 'lobby') return;
    const all = [...this.clients.values()];
    const ok = all.every((c) => c.state.role && (c.ready || c.state.id === userId));
    if (!ok)
      return send(this.clients.get(userId)!.ws, {
        t: 'error',
        message: T(() =>
          L(
            'Tutti devono scegliere un ruolo ed essere pronti',
            'Everyone has to pick a role and be ready',
            'Todos tienen que elegir un papel y estar listos',
          ),
        ),
      });
    this.startNight();
    this.broadcast({ t: 'world', world: this.world });
    this.broadcastLobby();
  }

  /** la notte comincia: tutto azzerato */
  private startNight() {
    const all = [...this.clients.values()];
    this.heist = null;
    this.phase = 'night';
    this.nightStart = Date.now();
    this.office.reset();
    this.emptyCar();
    this.world = this.freshWorld();
    const sc = sidecarVilla(this.world.lootSeed);
    this.sidecar = sc ? { apt: sc, speed: 0, throttle: 0, steer: 0, rider: null } : null;
    this.jobs = this.newJobs();
    this.jobsAt = this.nightStart;
    this.stashedBy = [];
    this.lastHolder.clear();
    for (const c of all) {
      c.ready = false;
      c.state.carry = null;
      c.state.lift = undefined;
      c.state.held = undefined;
      c.state.arrested = c.state.dead = c.state.down = false;
    }
    this.alarm = 0;
    this.alarmPeak = 0;
    this.blames.clear();
    this.guilt.clear();
    this.kidFrom.clear();
    this.dogFrom.clear();
    this.aimStart.clear();
    this.resShots.clear();
    this.shotUntil = 0;
    this.calls = 0;
    this.backups = 0;
    this.chase = { sent: 0, at: 0, seen: 0 };
    this.npcs = [];
    this.lastCall = this.lastShout = 0;
  }

  // ---- notte ----

  openDoor(userId: string, door: string, quiet = false) {
    if (this.heist) return;
    if (this.phase !== 'night' || !APT_ID.test(door)) return;
    // quiet: entrato in una villetta dalla finestrella (la porta di casa resta chiusa)
    quiet = quiet === true && isVilla(door);
    const shut = (this.world.shut ??= []);
    if (this.world.openDoors.includes(door)) {
      // la porta chiusa di una villetta in cui si è già entrati: ora la si apre da dentro
      if (quiet || !shut.includes(door)) return;
      shut.splice(shut.indexOf(door), 1);
      this.broadcast({ t: 'door', door, by: userId });
      return;
    }
    if (this.gang.sealed?.[door]) return;
    // solo due villette aperte per notte: nelle altre la famiglia è via, tutto sbarrato
    if (villaAway(this.world.lootSeed, door)) return;
    this.world.openDoors.push(door);
    if (quiet) shut.push(door);
    this.broadcast({ t: 'door', door, by: userId, ...(quiet ? { quiet } : {}) });
  }

  pick(userId: string, item: string) {
    const it = itemOf(this.world.lootSeed, item);
    if (this.phase !== 'night' || !it) return;
    const s = this.world.items[item];
    const apt = item.split(':')[0]!;
    // l'arma dell'abitante: finché ce l'ha in mano, no
    if (!s && it.carried) return;
    // la roba dei setup c'è solo quando serve, e solo se stanotte c'è (shared/src/heistJobs.ts)
    const job = Object.hasOwn(JOB_ITEMS, item) ? JOB_ITEMS[item] : undefined;
    if (job && (!this.jobs || this.prep.done.includes(job.what))) return;
    if (job && !jobItemsTonight(this.world.lootSeed).some((j) => j.id === item)) return;
    // le piante sono chiuse in municipio
    if (item === PLANS_ITEM && !this.world.openDoors.includes('municipio')) return;
    // il samovar d'oro: solo nel colpo, e solo a teca rotta
    if (item === SAMOVAR_ITEM && !this.world.heist?.glass) return;
    // chiuso in cassaforte (o nel baule, o ancora attaccato al muro): prima bisogna aprire
    if (!s && it.secret && !this.world.opened.includes(`${apt}:${it.secret}`)) return;
    // dentro un cassetto: prima qualcuno deve aver frugato in un mobile di quella casa (quale mobile lo sa il
    // client, che sa com'è arredata)
    if (!s && it.drawer !== undefined && !this.world.opened.some((k) => k.startsWith(`${apt}:m`)))
      return;
    // il termosifone ancora attaccato al muro: si stacca solo con la chiave a tubo (o da autista)
    const who = this.clients.get(userId);
    if (
      !s &&
      it.kind === 'termosifone' &&
      (!who || !canUnbolt(who.state.role ?? null, gearOf(this.gang, userId)))
    )
      return;
    // si prende solo ciò che è a terra, nel baule aperto (da vicino), o ancora al suo posto in un
    // appartamento aperto
    const c = this.clients.get(userId);
    const fromTrunk = s?.at === 'trunk' && this.car.trunk && !!c && this.nearCar(c.state.pos);
    // la roba del cortile delle villette (yard) si prende anche con la casa chiusa
    // slegato dal motorino: da vicino, e solo da fermo
    const fromMoped = s?.at === 'moped' && !this.moped.rider && !!c && this.nearMoped(c.state.pos);
    if (
      s
        ? s.at !== 'world' && !fromTrunk && !fromMoped
        : !this.world.openDoors.includes(apt) && !it.yard
    )
      return;
    this.setItem(item, { at: 'held', by: userId }, userId);
    if (it.kind === 'televisore' && rollApartment(this.world.lootSeed, apt).resident === 'nonna')
      this.trophy('tvNonna', userId);
    if (it.kind === 'cellulare') this.trophy('phone', userId);
    if (it.kind === 'termosifone') this.trophy('termosifone', userId);
  }

  drop(userId: string, item: string, pos: Vec3) {
    const s = this.world.items[item];
    if (this.phase !== 'night' || s?.at !== 'held' || s.by !== userId || !isVec(pos)) return;
    this.setItem(item, { at: 'world', pos }, userId);
  }

  stash(userId: string, items: string[]) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'night' || !inBase(c.state.pos)) return;
    let n = 0;
    for (const item of items) {
      const s = this.world.items[item];
      if (s?.at !== 'held' || s.by !== userId) continue;
      this.stashItem(item, userId);
      n++;
    }
    if (n) this.broadcast({ t: 'stashValue', value: this.world.stashValue });
  }

  /**
   * Alza l'allarme dei vicini. Nei secondi dopo uno sparo il resto del baccano non conta (SHOT_ECHO_MS):
   * il colpo l'ha già alzato di tanto per conto suo.
   */
  private raise(amount: number) {
    if (Date.now() < this.shotUntil) return 0;
    this.alarm = Math.min(100, this.alarm + amount);
    return amount;
  }

  /**
   * Di chi è la colpa: by ha alzato la barra dei vicini di amount facendo what. Si somma per giocatore e causa;
   * quando arriva a BLAME_MIN esce scritto a tutti (non più di una volta ogni BLAME_GAP_MS per la stessa cosa).
   */
  private blame(by: string, what: BlameWhat, amount: number, who?: ResidentKind) {
    if (!by || this.phase !== 'night' || !(amount > 0) || !this.clients.has(by)) return;
    const now = Date.now();
    const fade = (x: { n: number; at: number }) =>
      Math.max(0, x.n - ((now - x.at) / 1000) * BLAME_FADE);
    const g = this.guilt.get(by);
    this.guilt.set(by, { n: (g ? fade(g) : 0) + amount, at: now });
    const key = `${by}|${what}`;
    const b = this.blames.get(key) ?? { n: 0, at: now, last: 0 };
    b.n = fade(b) + amount;
    b.at = now;
    if (b.n >= BLAME_MIN && now - b.last >= BLAME_GAP_MS) {
      b.last = now;
      b.n = 0;
      this.broadcast({ t: 'blame', by, what, ...(who ? { who } : {}) });
    }
    this.blames.set(key, b);
  }

  /** chi ha alzato di più la barra di recente (per dire di chi è la colpa della milizia) */
  /** una volante insegue un mezzo: per radio ne arrivano altre, una ogni tanto (nel colpo ci pensa fuga.ts) */
  private backup(now: number) {
    if (this.heist) return;
    const c = this.chase;
    const riding = (id: string) =>
      this.car.seats.includes(id) || this.moped.rider === id || this.sidecar?.rider === id;
    const on = this.npcs.filter((n) => n.seat === 0 && n.mode === 'chase' && !n.lost);
    const lead = on.find((n) => n.prey && riding(n.prey));
    if (!lead) {
      if (now - c.seen > BACKUP.calm) c.sent = 0;
      // il primo rinforzo non arriva insieme alla prima volante
      c.at = Math.max(c.at, now + BACKUP.every / 2);
      return;
    }
    c.seen = now;
    if (now < c.at || c.sent >= BACKUP.most || on.length >= streetCars(this.clients.size)) return;
    c.at = now + BACKUP.every;
    c.sent++;
    this.backups++;
    const pos = this.clients.get(lead.prey!)?.state.pos ?? lead.pos;
    this.broadcast({ t: 'call', pos, id: `m${this.calls++}`, backup: true });
  }
  private guiltiest() {
    const now = Date.now();
    let best = '';
    let most = 0;
    for (const [id, g] of this.guilt) {
      const n = g.n - ((now - g.at) / 1000) * BLAME_FADE;
      if (n > most && this.clients.has(id)) [best, most] = [id, n];
    }
    return best;
  }

  noise(userId: string, pos: Vec3, amount: number, why?: NoiseCause) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !(amount > 0) || !isVec(pos)) return;
    // nel colpo in banca l'allarme è quello della banca (heist.ts): il quartiere dorme
    if (this.heist) return;
    if (amount <= ALARM_DEAF) return;
    const up = this.raise(Math.min(amount - ALARM_DEAF, 30));
    this.blame(userId, isNoiseCause(why) ? why : 'rumore', up);
    this.lastNoise = pos;
  }

  // ---- armadio e pistola ----

  /** vestiti nuovi: si cambiano nel garage, di giorno; restano nei dati della banda */
  outfit(userId: string, o: Outfit) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby' || !isOutfit(o)) return;
    const full = fullOutfit(o);
    // solo roba comprata (quella che ha già addosso resta sua)
    const gear = gearOf(this.gang, userId);
    if ((Object.keys(NO_OUTFIT) as (keyof Outfit)[]).some((k) => !ownsCloth(gear, k, full[k])))
      return;
    const clean: Outfit = {
      hat: full.hat,
      jacket: full.jacket,
      pants: full.pants,
      shoes: full.shoes,
      extra: full.extra,
      shirt: full.shirt,
      neck: full.neck,
      hands: full.hands,
    };
    c.state.outfit = clean;
    (this.gang.outfits ??= {})[userId] = clean;
    saveGangs();
    this.broadcastLobby();
  }

  /** l'Armato spara: botto che sveglia mezzo quartiere; i colpi sono contati, arma per arma */
  /** nel colpo spara chiunque, con le 9mm */
  private heistShot(
    userId: string,
    weapon: Weapon,
    from: Vec3,
    to: Vec3,
    hits: ShotHit[],
    wantQuiet: boolean,
  ) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || !isVec(from) || !isVec(to) || !Array.isArray(hits)) return;
    const auto = weapon === 'mitra9';
    if (weapon !== 'pistola9' && !(auto && this.heist!.state.men[userId]?.role === 'armato'))
      return;
    const res = this.heist!.shot(userId, from, to, hits, auto, wantQuiet);
    if (!res) return;
    const cops = hits
      .slice(0, 1)
      .filter((h) => h?.who === 'cop' && typeof h.id === 'string')
      .filter(
        (h) =>
          h.who === 'cop' && (!isStreetMan(h.id) || this.heist!.escape.shot(h.id, auto ? 26 : 36)),
      )
      // una gomma non sanguina: con l'id cambiato i client non la cercano fra i corpi
      .map((h) => (h.who === 'cop' && h.id.includes('#') ? { ...h, id: `${h.id}!` } : h));
    this.broadcast({
      t: 'shot',
      weapon,
      from,
      to,
      by: userId,
      hits: [...res.good, ...cops],
      quiet: res.quiet,
    });
  }

  shot(
    userId: string,
    weapon: Weapon,
    from: Vec3,
    to: Vec3,
    hits: ShotHit[],
    saw?: unknown,
    quiet = false,
  ) {
    const c = this.clients.get(userId);
    if (this.phase === 'night' && this.heist)
      return this.heistShot(userId, weapon, from, to, hits, quiet);
    // di giorno si spara solo dentro l'ufficio NAVI (Davide, 19 dicembre)
    const day = this.phase === 'lobby' && !!c && inOffice(c.state.pos);
    if (!c || c.state.arrested || (this.phase !== 'night' && !day) || c.state.role !== 'armato')
      return;
    if (!isVec(from) || !isVec(to) || !Object.hasOwn(WEAPONS, weapon) || !Array.isArray(hits))
      return;
    if (weapon !== weaponOf(gearOf(this.gang, userId))) return;
    const w = WEAPONS[weapon];
    const key = `${userId}:${weapon}`;
    const n = this.shots.get(key) ?? 0;
    if (n >= w.ammo) return;
    this.shots.set(key, n + 1);
    if (!day && weapon !== 'piombini') this.jobs?.shot(from);
    if (day) {
      // nell'ufficio: niente vicini né allarme del quartiere, solo chi è lì dentro
      const good = this.office.shot(
        hits.slice(0, weapon === 'fucile' ? 6 : 1),
        weapon === 'piombini',
      );
      this.broadcast({ t: 'shot', weapon, from, to, by: userId, hits: good });
      return;
    }
    // col silenziatore fatto in casa di Prigozhin, il 20% in meno (Phil, 16 dicembre)
    const loud = w.alarm * gunLoud(gearOf(this.gang, userId));
    this.alarm = Math.min(100, this.alarm + loud);
    // i piombini fanno solo «pof»: niente eco dello sparo e niente «X ha sparato» (Davide, 16 dicembre)
    if (weapon !== 'piombini') {
      this.shotUntil = Date.now() + SHOT_ECHO_MS;
      this.lastNoise = from;
      this.blame(userId, 'sparo', Math.max(BLAME_MIN, loud));
    }
    // chi spara dice chi ha preso (abitanti e cani non hanno corpi), qui si controlla che regga
    // a piombini si può colpire anche il bambino ancora nella culla (lo fa addormentare)
    const cut = hits.slice(0, weapon === 'fucile' ? 6 : 1);
    // dentro l'ufficio NAVI (o colpendo chi c'è dentro): le guardie lo sentono, chi è colpito va giù
    const office =
      inOffice(c.state.pos) || cut.some((h) => h?.who === 'office')
        ? this.office.shot(
            cut.filter((h) => h?.who === 'office'),
            weapon === 'piombini',
          )
        : [];
    const good = [
      ...cut.filter(
        (h) =>
          this.validHit(h, userId) ||
          (weapon === 'piombini' && h?.who === 'lyingKid' && this.inCrib(h.key)),
      ),
      ...office,
    ];
    this.broadcast({ t: 'shot', weapon, from, to, by: userId, hits: good });
    if (weapon === 'piombini') return this.bbShot(userId, good, saw);
    for (const h of good) {
      // i bambini non muoiono: spariscono nel fumo rosso su ogni schermo (lo fa il client col messaggio shot)
      // un bambino a terra colpito: sparisce anche lui, e resta via (chi arriva dopo non lo vede)
      if (h.who === 'lyingKid') {
        this.setBody(h.key, { ...this.world.bodies[h.key], gone: true }, userId);
        continue;
      }
      if (h.who === 'player' || h.who === 'cop' || h.who === 'kid' || h.who === 'office') continue;
      // un colpo d'arma uccide: abitanti, cani, passanti, randagi. Da solo non chiama la milizia
      const key =
        h.who === 'resident'
          ? bodyKey('casa', h.apt)
          : h.who === 'dog'
            ? bodyKey('cane', h.apt)
            : h.who === 'guest'
              ? bodyKey('invitato', h.i)
              : h.who === 'porter'
                ? bodyKey('portinaia', h.bi)
                : bodyKey(h.who === 'walker' ? 'passante' : 'randagio', (h as { i: number }).i);
      this.authors.set(key, userId);
      // la portinaia a terra non finisce il numero: la milizia non arriva (se l'ha già chiamata, è già chiamata), e non
      // richiama più (porter guarda il suo corpo)
      const dialing = h.who === 'porter' ? this.porters.get(h.bi) : undefined;
      if (dialing) dialing.at = 0;
      // un invitato colpito: alla festa scoppia il finimondo
      if (h.who === 'guest') this.partyCaos(userId, to);
      if (
        h.who === 'resident' &&
        weapon === 'fucile' &&
        residentRoll(this.world.lootSeed, h.apt)?.kind === 'nonno'
      )
        this.trophy('nonnoFucile', userId);
      if (h.who === 'dog' || h.who === 'stray') this.tallyUp('dogs', 10, 'dogMan', userId);
      this.kill(key, userId);
    }
  }

  /**
   * La pistola a piombini (Davide, 16 dicembre): uccide solo i cani. Le persone colpite urlano (lo fa il client col
   * messaggio shot) e non si fanno niente. I bambini (anche nella culla) vanno giù, smettono di piangere e si
   * riaddormentano fino a domani (Davide, 16 dicembre). Chi è colpito o ti ha visto sparare capisce che è
   * finta: non alza più le mani e fa come se non fossi armato (va al telefono, ti insegue…).
   */
  private bbShot(userId: string, hits: ShotHit[], saw: unknown) {
    const c = this.clients.get(userId)!;
    const fake = new Set<string>();
    if (Array.isArray(saw))
      for (const apt of saw.slice(0, 20))
        if (typeof apt === 'string' && RESIDENT_KEY.test(apt)) fake.add(apt);
    for (const h of hits) {
      if (h.who === 'resident') fake.add(h.apt);
      // un bambino (della culla o già fuori): ragdoll, smette di piangere e si riaddormenta. Non si fa niente
      if (h.who === 'lyingKid') {
        this.naps.add(h.key);
        this.cries.delete(h.key);
        this.broadcast({ t: 'cry', key: h.key, secs: 0 });
        this.authors.set(h.key, userId);
        if (!this.world.bodies[h.key]) this.setBody(h.key, {}, userId);
        continue;
      }
      // un invitato impallinato urla: alla festa scoppia il finimondo lo stesso
      if (h.who === 'guest') this.partyCaos(userId, c.state.pos);
      if (h.who !== 'dog' && h.who !== 'stray') continue;
      const key =
        h.who === 'dog' ? bodyKey('cane', h.apt) : bodyKey('randagio', (h as { i: number }).i);
      this.authors.set(key, userId);
      this.tallyUp('dogs', 10, 'dogMan', userId);
      this.kill(key, userId);
    }
    for (const apt of fake) {
      const resident = residentRoll(this.world.lootSeed, apt);
      const now = this.world.rmode[apt];
      if (!resident || (now && ['legato', 'in-braccio', 'morto', 'a-terra'].includes(now.mode)))
        continue;
      this.fakeGun.add(apt);
      // si sveglia, abbassa le mani e fa come con chi non è armato
      if ((this.world.residents[apt] ?? 0) < 2) this.setResident(apt, 2, userId, c.state.pos);
      if (now?.mode === 'mani-su') this.setMode(apt, null, userId);
      this.spot(userId, apt, c.state.pos);
    }
  }

  /** un bambino ancora nella sua culla, che nessuno ha in braccio */
  private inCrib(key: unknown) {
    if (typeof key !== 'string') return false;
    const m = /^neonato:(.+)\.\d{1,2}$/.exec(key);
    return (
      !!m &&
      APT_ID.test(m[1]!) &&
      !this.world.bodies[key] &&
      ![...this.clients.values()].some((c) => c.state.lift?.body === key)
    );
  }

  private validHit(h: ShotHit, by: string) {
    if (!h || typeof h !== 'object') return false;
    switch (h.who) {
      case 'resident':
        return (
          RESIDENT_KEY.test(h.apt) &&
          !!residentRoll(this.world.lootSeed, h.apt) &&
          this.world.rmode[h.apt]?.mode !== 'morto'
        );
      case 'dog':
        return (
          APT_ID.test(h.apt) &&
          rollApartment(this.world.lootSeed, h.apt).traps.includes('cane') &&
          !this.world.bodies[bodyKey('cane', h.apt)]?.dead
        );
      case 'kid':
        return Number.isInteger(h.i) && h.i >= 0 && h.i < 200;
      case 'lyingKid': {
        // a terra e non in braccio a qualcuno
        const b =
          typeof h.key === 'string' && /^(bimbo|neonato):/.test(h.key) && this.world.bodies[h.key];
        return (
          !!b && !b.gone && ![...this.clients.values()].some((c) => c.state.lift?.body === h.key)
        );
      }
      case 'guest':
        // alla festa di nozze, se stanotte c'è
        return (
          Number.isInteger(h.i) &&
          h.i >= 0 &&
          h.i < PARTY_GUESTS &&
          !!partyVilla(this.world.lootSeed) &&
          !this.world.bodies[bodyKey('invitato', h.i)]?.dead
        );
      case 'porter':
        // la scala con la portinaia la sa solo la pianta del client: qui basta che sia un palazzo e lei ancora viva
        return (
          Number.isInteger(h.bi) &&
          h.bi >= 0 &&
          h.bi < 200 &&
          !this.world.bodies[bodyKey('portinaia', h.bi)]?.dead
        );
      case 'walker':
      case 'stray':
        return (
          Number.isInteger(h.i) &&
          h.i >= 0 &&
          h.i < 200 &&
          !this.world.bodies[bodyKey(h.who === 'walker' ? 'passante' : 'randagio', h.i)]?.dead
        );
      case 'player':
        return h.id !== by && !!this.clients.get(h.id) && !this.clients.get(h.id)!.state.arrested;
      case 'cop':
        return this.npcs.some((n) => n.id === h.id && !n.out);
      default:
        return false;
    }
  }

  // ---- corpi: chi muore, chi viene sollevato e lanciato dal Forte ----

  /**
   * Un bambino già fuori (lanciato, posato, a terra) finito sotto la macchina, o lanciato a più di 5 m che ha
   * sbattuto contro qualcosa: sparisce nel fumo rosso per tutti, come quelli investiti per strada (Davide, 16
   * dicembre). Lo dice chi guida, o chi l'ha lanciato (con dove: vale anche per l'Homerun).
   */
  kidMist(userId: string, key: unknown, pos?: unknown) {
    if (!this.clients.has(userId) || typeof key !== 'string' || !/^(bimbo|neonato):/.test(key))
      return;
    const b = this.world.bodies[key];
    if (!b || b.gone) return;
    if ([...this.clients.values()].some((c) => c.state.lift?.body === key)) return;
    if (this.car.seats[0] !== userId && this.authors.get(key) !== userId) return;
    if (this.authors.get(key) === userId && isVec(pos)) this.kidHomerun(key, pos, userId);
    this.authors.delete(key);
    this.kidFrom.delete(key);
    this.setBody(key, { ...b, gone: true }, userId);
  }

  private setBody(key: string, state: BodyState | null, by: string) {
    if (state) this.world.bodies[key] = state;
    else delete this.world.bodies[key];
    this.broadcast({ t: 'body', body: key, state, by });
  }

  private kill(key: string, by: string) {
    const { kind, id } = bodyOfKey(key);
    this.bUntil.delete(key);
    if (kind === 'casa') {
      if (this.world.rmode[id]?.mode === 'morto') return;
      this.setMode(id, { mode: 'morto' }, by, 1e9);
      this.wake.delete(id);
      this.toast(
        T(() =>
          L(
            `In quella casa c’è scappato il morto: da domani la milizia ci mette i sigilli, per ${SEAL_NIGHTS} notti.`,
            `Someone died in that flat: from tomorrow the police seal it off, for ${SEAL_NIGHTS} nights.`,
            `En esa casa ha habido un muerto: desde mañana la milicia la precinta durante ${SEAL_NIGHTS} noches.`,
          ),
        ),
      );
    }
    if (kind === 'cane') {
      // non abbaia più
      const dog = trapKey(id, rollApartment(this.world.lootSeed, id).traps.indexOf('cane'));
      if (!this.world.sprung.includes(dog)) this.world.sprung.push(dog);
    }
    this.setBody(key, { ...this.world.bodies[key], dead: true }, by);
  }

  /** il Forte riprende fiato fino a */
  private tiredUntil = new Map<string, number>();

  /**
   * il Forte tira su qualcuno: un abitante, un cane, un passante, o chi è già a terra.
   * Un bambino lo prende in braccio chiunque, anche di giorno (Phil, 16-12-2026)
   */
  lift(userId: string, key: string) {
    const c = this.clients.get(userId);
    if (!c || typeof key !== 'string') return;
    const kid = ['bimbo', 'neonato'].includes(bodyOfKey(key).kind);
    if (!kid && (this.phase !== 'night' || c.state.role !== 'forte')) return;
    // sparito nel fumo rosso: non c'è più niente da prendere
    if (this.world.bodies[key]?.gone) return;
    if (c.state.arrested || c.state.down || c.state.lift || this.car.seats.includes(userId)) return;
    // mezzo secondo di tolleranza: il conto lo tiene anche il client
    if (Date.now() < (this.tiredUntil.get(userId) ?? 0) - 500) return;
    if ([...this.clients.values()].some((o) => o.state.lift?.body === key)) return;
    const busy = Object.entries(this.world.items).some(
      ([i, s]) =>
        s.at === 'held' && s.by === userId && ITEMS[itemKindOf(this.world.lootSeed, i)!].hands,
    );
    if (busy) return;
    const { kind, id } = bodyOfKey(key);
    switch (kind) {
      case 'casa': {
        const now = this.world.rmode[id]?.mode;
        if (!RESIDENT_KEY.test(id) || now === 'legato' || !residentRoll(this.world.lootSeed, id))
          return;
        if (now === 'morto') break;
        this.setMode(id, { mode: 'in-braccio', target: userId }, userId, 1e9);
        // adesso è sveglio di sicuro (ma con una mano sulla bocca)
        this.world.residents[id] = 2;
        this.broadcast({ t: 'resident', apt: id, level: 2, by: userId });
        break;
      }
      case 'cane':
        if (!APT_ID.test(id) || !rollApartment(this.world.lootSeed, id).traps.includes('cane'))
          return;
        break;
      case 'passante':
      case 'randagio':
      case 'bimbo':
        if (!/^\d{1,3}$/.test(id)) return;
        break;
      case 'neonato': {
        // un bambino di una culla: «<casa>.<n>»
        const m = /^(.+)\.(\d{1,2})$/.exec(id);
        if (!m || !APT_ID.test(m[1]!)) return;
        break;
      }
      case 'milite':
        if (!this.npcs.some((n) => n.id === id && n.mode === 'down')) return;
        break;
      case 'compagno': {
        const o = this.clients.get(id);
        if (!o || id === userId || o.state.arrested || !o.state.down) return;
        break;
      }
      default:
        return;
    }
    if (
      kind !== 'casa' &&
      kind !== 'milite' &&
      kind !== 'compagno' &&
      !this.world.bodies[key]?.dead
    ) {
      // i bambini restano giù fino alla notte dopo (freshWorld): niente sveglia
      if (!kid) this.bUntil.set(key, Infinity);
      this.setBody(key, {}, userId);
    }
    this.liftAt.set(userId, Date.now());
    c.state.lift = { body: key, pos: c.state.pos };
  }

  /** lo lancia (o lo posa: vel piccola) */
  hurl(userId: string, pos: Vec3, vel: Vec3) {
    const c = this.clients.get(userId);
    const key = c?.state.lift?.body;
    if (!c || !key || !isVec(pos) || !isVec(vel)) return;
    // un bambino lo lancia solo il Forte: gli altri lo posano e basta
    // un bambino lo lancia solo il Forte (e vola al doppio): gli altri lo posano e basta
    const kid = /^(bimbo|neonato):/.test(key);
    const still = kid && c.state.role !== 'forte';
    if (kid && !still && Math.hypot(...vel) > 5) this.kidFrom.set(key, pos);
    else this.kidFrom.delete(key);
    // un cane lanciato (non posato): da dove parte, per vedere in landed quanto è volato
    if (/^(cane|randagio):/.test(key) && Math.hypot(...vel) > 5) this.dogFrom.set(key, pos);
    else this.dogFrom.delete(key);
    const k = still ? 0 : Math.min(1, (kid ? 48 : 24) / Math.max(0.01, Math.hypot(...vel)));
    c.state.lift = undefined;
    this.tiredUntil.set(userId, Date.now() + liftRestMs(gearOf(this.gang, userId)));
    this.authors.set(key, userId);
    this.broadcast({
      t: 'hurl',
      body: key,
      pos,
      vel: [vel[0] * k, vel[1] * k, vel[2] * k],
      by: userId,
    });
    const { kind, id } = bodyOfKey(key);
    if (kind === 'casa' && this.world.rmode[id]?.mode === 'in-braccio')
      this.setMode(id, { mode: 'a-terra', at: pos }, userId, STUN_MS + 5000);
    if (this.bUntil.has(key)) this.bUntil.set(key, Date.now() + STUN_MS + 5000);
  }

  /** chi porta qualcuno esce, viene preso o cade: lo lascia lì */
  private dropLift(userId: string) {
    const lift = this.clients.get(userId)?.state.lift;
    if (lift) this.hurl(userId, lift.pos, [0, 0, 0]);
    for (const c of this.clients.values())
      if (c.state.lift?.body === bodyKey('compagno', userId)) c.state.lift = undefined;
  }

  /** si è fermato. fall: quanto è caduto giù da un balcone (0 se no): da troppo in alto muore, sennò resta stordito STUN_MS da adesso */
  /** Homerun: un bambino dal balcone (almeno 3 m più in alto) ad almeno 50 m in orizzontale */
  private kidHomerun(key: string, pos: Vec3, userId: string) {
    const { kind, id } = bodyOfKey(key);
    const from = this.kidFrom.get(key);
    this.kidFrom.delete(key);
    if (from && from[1] - pos[1] >= 3 && Math.hypot(pos[0] - from[0], pos[2] - from[2]) >= 50) {
      this.trophy('homerun', userId);
      if (kind === 'neonato' && isRareLook(babyLook(id, this.world.lootSeed)))
        this.trophy('homerunRaro', userId);
    }
  }

  landed(userId: string, key: string, pos: Vec3, fall: number) {
    if (
      typeof key !== 'string' ||
      (this.phase !== 'night' && !key.startsWith('bimbo:')) ||
      this.authors.get(key) !== userId ||
      !isVec(pos)
    )
      return;
    this.authors.delete(key);
    const { kind, id } = bodyOfKey(key);
    // un bambino non muore mai: da qualunque altezza resta solo stordito
    if (kind === 'bimbo' || kind === 'neonato') {
      fall = 0;
      this.kidHomerun(key, pos, userId);
    }
    // un compagno non muore: si rialza dove l'ha visto finire chi l'ha lanciato
    if (kind === 'compagno')
      return this.broadcast({ t: 'body', body: key, state: { pos }, by: userId });
    // un cane lanciato lontano muore anche in piano
    const from = this.dogFrom.get(key);
    this.dogFrom.delete(key);
    const far = !!from && Math.hypot(pos[0] - from[0], pos[2] - from[2]) > DOG_LETHAL_THROW;
    const lethal = fall > LETHAL_FALL || far;
    if (kind === 'milite') {
      if (lethal) this.broadcast({ t: 'body', body: key, state: { dead: true, pos }, by: userId });
      return;
    }
    const was = this.world.bodies[key];
    if (lethal && !was?.dead) {
      if (kind === 'casa' && residentRoll(this.world.lootSeed, id)?.kind === 'nonna')
        this.trophy('nonnaVolo', userId);
      this.kill(key, userId);
    }
    // gli abitanti si possono essere rialzati nel frattempo
    const lying =
      kind !== 'casa' || ['a-terra', 'morto'].includes(this.world.rmode[id]?.mode ?? '');
    if (!lying || (kind !== 'casa' && !this.world.bodies[key])) return;
    this.setBody(key, { ...this.world.bodies[key], pos }, userId);
    if (this.world.bodies[key]!.dead) return;
    if (kind === 'casa') this.rUntil.get(id)!.until = Date.now() + STUN_MS;
    else if (this.bUntil.has(key)) this.bUntil.set(key, Date.now() + STUN_MS);
  }

  // ---- achievement della banda (shared/src/trophies.ts): uno sblocca, sbloccano tutti ----

  /** la banda prende un achievement (se non ce l'ha già): salvato e annunciato a tutti */
  private trophy(id: TrophyId, userId: string) {
    if (TROPHIES[id].soon || this.gang.trophies?.[id]) return;
    const by = this.names.get(userId) ?? this.clients.get(userId)?.state.name ?? '';
    (this.gang.trophies ??= {})[id] = { at: Date.now(), by };
    saveGangs();
    this.broadcast({ t: 'trophy', id, by });
    this.broadcastLobby();
  }

  /** conta una cosa «in tutto» (fra le notti) e dà l'achievement quando arriva a quanto serve */
  private tallyUp(what: keyof TrophyTally, need: number, id: TrophyId, userId: string, n = 1) {
    const t = (this.gang.tally ??= {});
    t[what] = (t[what] ?? 0) + n;
    if (t[what]! >= need) this.trophy(id, userId);
    else saveGangs();
  }

  /** un passante sotto la macchina: lo dice chi guida, lo vedono tutti uguale */
  walker(userId: string, i: number, push: Vec3, stray = false) {
    if (this.car.seats[0] !== userId || !Number.isInteger(i) || i < 0 || i > 200 || !isVec(push))
      return;
    if (!stray) this.tallyUp('runs', 10, 'pirata', userId);
    this.broadcast({ t: 'walker', i, push, by: userId, ...(stray ? { stray } : {}) });
  }

  /**
   * troppo rumore vicino a un bambino della culla (lo dice chi fa rumore): piange CRY_MS per tutti, e intanto fa
   * rumore anche lui (tick): l'allarme sale e chi dorme in quella casa si sveglia
   */
  cry(userId: string, key: string, pos: Vec3) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !isVec(pos)) return;
    const m = /^neonato:(.+)\.\d{1,2}$/.exec(key);
    if (!m || !APT_ID.test(m[1]!) || this.world.bodies[key]?.gone) return;
    // addormentato coi piombini: dorme fino a domani
    if (this.naps.has(key)) return;
    if ((this.cries.get(key)?.until ?? 0) > Date.now()) return;
    this.cries.set(key, { until: Date.now() + CRY_MS, pos, apt: m[1]!, by: userId, acc: 0 });
    this.broadcast({ t: 'cry', key, secs: CRY_MS / 1000 });
  }

  /** un bambino preso dalla macchina: sparisce nel fumo rosso, lo dice chi guida */
  kid(userId: string, i: number) {
    if (this.car.seats[0] !== userId || !Number.isInteger(i) || i < 0 || i > 200) return;
    this.broadcast({ t: 'kid', i, by: userId });
  }

  /** un abitante in piedi ha intravisto qualcosa: lascia quel che fa e va a guardare lì */
  suspect(userId: string, apt: string, at: Vec3) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !RESIDENT_KEY.test(apt) || !isVec(at))
      return;
    if (this.atParty(apt)) return;
    const who = residentRoll(this.world.lootSeed, apt);
    const now = this.world.rmode[apt];
    const awake = !!who?.awake;
    if (!who || (now ? now.mode !== 'controlla' : !awake)) return;
    this.setMode(apt, { mode: 'controlla', at }, userId, RES_SEARCH_MS);
  }

  /** un abitante sveglio vede un giocatore: si arrabbia, a seconda di chi è */
  spot(userId: string, apt: string, at: Vec3) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !RESIDENT_KEY.test(apt) || !isVec(at))
      return;
    if (this.atParty(apt)) return;
    const roll = residentRoll(this.world.lootSeed, apt);
    const who = roll?.kind;
    const awake = !!roll?.awake;
    const lv = this.world.residents[apt] ?? 0;
    const now = this.world.rmode[apt];
    if (!who || (lv === 0 && !awake)) return;
    if (
      now &&
      ['a-terra', 'scappa', 'mani-su', 'legato', 'telefona', 'in-braccio', 'morto'].includes(
        now.mode,
      )
    )
      return;
    if (lv < 2) this.setResident(apt, 2, userId, at);
    // armato: non chiama nessuno e non rincorre, ti punta e spara
    if (roll?.armed) {
      if (now?.mode === 'mira') return;
      return this.aimAt(apt, userId, at);
    }
    if (who === 'nonna' || who === 'madre') {
      // la nonna (e la madre, nelle villette) non insegue: va al telefono; se non la fermi, arriva la milizia
      return this.phone(apt, userId, at);
    }
    if (who === 'ubriaco' && now?.mode !== 'insegue' && Math.random() < 0.35) {
      // «Vasea, sei tu?» e torna a dormire
      this.setMode(apt, null, userId);
      this.wake.set(apt, 0);
      this.setResident(apt, 0, userId, at);
      return;
    }
    this.setMode(apt, { mode: 'insegue', target: userId, at }, userId, RES_CHASE_MS);
  }

  /** gli puntano la pistola: mani in alto finché la vede (poi torna a fare quel che faceva) */
  aim(userId: string, apt: string) {
    const c = this.clients.get(userId);
    if (
      !c ||
      c.state.arrested ||
      this.phase !== 'night' ||
      c.state.role !== 'armato' ||
      !RESIDENT_KEY.test(apt)
    )
      return;
    // ha visto che la pistola è a piombini: non ci casca più
    if (this.fakeGun.has(apt)) return;
    const roll = residentRoll(this.world.lootSeed, apt);
    const awake = !!roll?.awake;
    const now = this.world.rmode[apt];
    // chi dorme non vede la pistola; chi gira per casa sì
    if (
      !roll ||
      (!now && !awake) ||
      (now && ['a-terra', 'scappa', 'legato', 'in-braccio', 'morto'].includes(now.mode))
    )
      return;
    // chi ha un'arma in mano non alza le mani: ti punta anche lui (deciso da Phil, 16 dicembre); se gli è già caduta,
    // si arrende come tutti
    if (roll.armed && !this.world.items[this.gunOf(apt) ?? '']) {
      if ((this.world.residents[apt] ?? 0) < 2) this.setResident(apt, 2, userId, c.state.pos);
      if (now?.mode !== 'mira') this.aimAt(apt, userId, c.state.pos);
      return;
    }
    if (now?.mode === 'mani-su') {
      if (now.target === userId) this.rUntil.get(apt)!.until = Date.now() + RES_HANDS_MS;
      return;
    }
    this.setMode(apt, { mode: 'mani-su', target: userId, at: c.state.pos }, userId, RES_HANDS_MS);
    this.rUntil.get(apt)!.prev = now;
  }

  // ---- l'abitante armato (rollApartment: armed) ----

  /** ti punta e prende la mira: fra RES_AIM_MS spara (lo dice chi è mirato, con resShot) */
  private aimAt(apt: string, target: string, at?: Vec3) {
    if (this.world.items[this.gunOf(apt) ?? '']) return; // gli è già caduta
    this.setMode(apt, { mode: 'mira', target, at }, target, RES_AIM_MS + RES_AIM_GRACE_MS);
  }

  private gunOf(apt: string) {
    // apt è la chiave dell'abitante: nelle villette l'arma ce l'ha solo il padre
    if (!residentRoll(this.world.lootSeed, apt)?.armed) return null;
    return (
      rollApartment(this.world.lootSeed, aptOfKey(apt)).items.find((it) => it.carried)?.id ?? null
    );
  }

  private dropGun(apt: string, at?: Vec3) {
    const gun = RESIDENT_KEY.test(apt) ? this.gunOf(apt) : null;
    if (!gun || this.world.items[gun]) return;
    const body = this.world.bodies[bodyKey('casa', apt)]?.pos;
    const pos = at ?? body ?? this.lastNoise;
    this.setItem(gun, { at: 'world', pos: [pos[0], pos[1] + 0.05, pos[2]] }, '');
  }

  /** solo in sviluppo (night.debug.escape.jump): la fuga da una fase qualsiasi, con un po' d'oro già in auto */
  private jumpChase(to: ChasePhase, pos: Vec3) {
    if (!env.allowMockAuth || !this.heist) return;
    const { state } = this.heist;
    this.heist.alarm('sparo');
    state.inside = true;
    if (!state.open.includes('caveau')) state.open.push('caveau');
    state.car ||= 6;
    this.heist.escape.jump(to, pos);
  }

  /**
   * lo sparo dell'abitante armato: lo dice chi era mirato (preso o no, da quello che vede: muri, mobili, armadio).
   * Qui si controlla che fosse davvero lui il bersaglio e che la mira sia durata abbastanza
   */
  resShot(userId: string, apt: string, hit: boolean) {
    const c = this.clients.get(userId);
    // nel colpo, per strada: qui apt è il milite che ha sparato (fuga.ts)
    if (this.phase === 'night' && this.heist) {
      if (!c || c.state.arrested) return;
      const to = CHASE_PHASES.find((p) => apt === `salta:${p}`);
      if (to) return this.jumpChase(to, c.state.pos);
      return this.heist.escape.answer(userId, apt, hit);
    }
    const st = RESIDENT_KEY.test(apt) ? this.world.rmode[apt] : undefined;
    if (!c || this.phase !== 'night' || st?.mode !== 'mira' || st.target !== userId) return;
    const gun = residentRoll(this.world.lootSeed, apt)?.armed;
    if (!gun || this.world.items[this.gunOf(apt) ?? '']) return;
    if (Date.now() < (this.aimStart.get(apt) ?? 0) + RES_AIM_MS - 400) return;
    const shots = (this.resShots.get(apt) ?? 0) + 1;
    this.resShots.set(apt, shots);
    const ok = hit && !c.state.arrested;
    this.broadcast({ t: 'resShot', apt, target: userId, hit: ok });
    // fa rumore come uno sparo della banda: sale l'allarme e la milizia sa dove venire
    this.alarm = Math.min(100, this.alarm + RES_SHOT_ALARM);
    this.shotUntil = Date.now() + SHOT_ECHO_MS;
    this.lastNoise = c.state.pos;
    if (ok) this.takeOut(userId, `abitante:${apt}`, true);
    // un altro colpo, se ce n'è e se non ha preso nessuno; se no va a cercare
    if (!ok && shots < RES_SHOTS && !c.state.arrested) this.aimAt(apt, userId, c.state.pos);
    else this.setMode(apt, { mode: 'controlla', at: c.state.pos }, '', RES_SEARCH_MS);
  }

  /** va al telefono di casa; se è spaccato urla una volta e si rintana */
  private phone(apt: string, by: string, at?: Vec3) {
    // il telefono è della casa (nelle villette uno solo, nel corridoio)
    if (this.world.phones.includes(aptOfKey(apt))) {
      this.raise(18);
      if (at) this.broadcast({ t: 'shout', pos: at });
      return this.setMode(apt, { mode: 'scappa' }, by, 1e9);
    }
    this.setMode(apt, { mode: 'telefona', target: by || undefined, at }, by, RES_PHONE_MS);
  }

  /** chi può fare qualcosa in questo appartamento: libero, di notte, e lì dentro davvero */
  private insider(userId: string, apt: string) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || c.state.down || this.phase !== 'night' || !RESIDENT_KEY.test(apt))
      return null;
    return this.world.openDoors.includes(aptOfKey(apt)) ? c : null;
  }

  /** spacca il telefono: chi stava chiamando resta con la cornetta in mano */
  smash(userId: string, apt: string) {
    if (!this.insider(userId, apt) || this.world.phones.includes(apt)) return;
    this.world.phones.push(apt);
    this.broadcast({ t: 'phone', apt, by: userId });
    const now = this.world.rmode[apt];
    if (now?.mode === 'telefona') this.phone(apt, userId, now.at);
  }

  /** l'acquario spaccato: non rende niente, fa solo rumore (quello lo manda chi l'ha spaccato) */
  tank(userId: string, apt: string) {
    if (!this.insider(userId, apt) || this.world.tanks.includes(apt)) return;
    this.world.tanks.push(apt);
    this.broadcast({ t: 'tank', apt, by: userId });
    this.trophy('acquario', userId);
  }

  /** lo scotch: chi è a terra o ha le mani in alto resta legato per tutta la notte */
  tie(userId: string, apt: string) {
    const mode = this.world.rmode[apt]?.mode;
    if (!this.insider(userId, apt) || (mode !== 'a-terra' && mode !== 'mani-su')) return;
    if (!gearOf(this.gang, userId).equip.includes('scotch')) return;
    this.setMode(apt, { mode: 'legato' }, userId, 1e9);
  }

  /** una botta da dietro, in silenzio, mentre un compagno gli tiene puntata l'arma */
  ko(userId: string, apt: string) {
    const now = this.world.rmode[apt];
    if (!this.insider(userId, apt) || now?.mode !== 'mani-su' || now.target === userId) return;
    this.setMode(
      apt,
      { mode: 'a-terra', at: this.clients.get(userId)!.state.pos },
      userId,
      RES_KO_MS,
    );
  }

  private setMode(apt: string, state: ResidentState | null, by: string, ms = 0) {
    if (state?.mode === 'mira') this.aimStart.set(apt, Date.now());
    // steso, preso in braccio o morto: l'arma gli cade lì (si può rubare)
    if (state && ['a-terra', 'morto', 'in-braccio'].includes(state.mode))
      this.dropGun(apt, state.at);
    if (!state || !['a-terra', 'morto', 'in-braccio'].includes(state.mode))
      delete this.world.bodies[bodyKey('casa', apt)];
    if (state) {
      this.world.rmode[apt] = state;
      this.rUntil.set(apt, { until: Date.now() + ms });
    } else {
      delete this.world.rmode[apt];
      this.rUntil.delete(apt);
    }
    this.broadcast({ t: 'rmode', apt, state, by });
  }

  /** quando scade lo stato di un abitante, cosa fa dopo */
  private modeTimeout(apt: string, now: number) {
    const st = this.world.rmode[apt]!;
    const t = this.rUntil.get(apt)!;
    switch (st.mode) {
      case 'controlla':
        // non ha trovato niente: torna a letto e si riaddormenta piano piano
        this.setMode(apt, null, '');
        this.wake.set(apt, WAKE_STIR * 0.4);
        if (this.world.residents[apt] === 2) this.setResident(apt, 1, '', this.lastNoise);
        return;
      case 'insegue':
        // ti ha perso di vista: va a vedere dove ti ha visto l'ultima volta
        return this.setMode(apt, { mode: 'controlla', at: st.at }, '', RES_SEARCH_MS);
      case 'telefona':
        // ha fatto in tempo: arriva la milizia
        this.alarm = 100;
        this.lastNoise = st.at ?? this.lastNoise;
        this.lastCall = 0;
        return this.setMode(apt, { mode: 'controlla', at: st.at }, '', RES_SEARCH_MS);
      case 'mani-su':
        // abbassata l'arma: il nonno e l'ubriaco che vi rincorrevano ricominciano, gli altri telefonano
        if (t.prev?.mode === 'mira' && t.prev.target) return this.aimAt(apt, t.prev.target, st.at);
        return t.prev?.mode === 'insegue'
          ? this.setMode(apt, t.prev, '', RES_CHASE_MS)
          : this.phone(apt, st.target ?? '', st.at);
      case 'mira':
        // chi era mirato non ha detto niente (uscito, chiuso, caduto la linea): va a vedere dove l'ha visto
        return this.setMode(apt, { mode: 'controlla', at: st.at }, '', RES_SEARCH_MS);
      case 'a-terra':
        // si rialza e va a telefonare: o lo legate, o spaccate il telefono, o gli puntate l'arma
        return this.phone(apt, '', st.at ?? this.lastNoise);
      default:
        t.until = now + 1e9;
    }
  }

  // ---- abitanti e trappole ----

  /** rumore arrivato all'abitante di un appartamento: perde il sonno, si gira, si sveglia */
  /** la famiglia della festa è fuori, fra gli invitati (client/src/game/party.ts): in casa non c'è nessuno */
  private atParty(key: string) {
    return aptOfKey(key) === partyVilla(this.world.lootSeed);
  }

  /**
   * Alla festa di nozze qualcuno ha visto un ladro (o uno vestito male per la seconda volta): rissa. L'allarme sale
   * un po' subito (le grida); la milizia la chiama dopo PARTY_CALL_MS il miliziano invitato, che ha bevuto
   */
  /**
   * La portinaia sveglia ha visto userId (lo decide il suo client, come gli abitanti che vedono): alza la cornetta, e
   * dopo PORTER_PHONE_MS la milizia è chiamata. Una volta sola per palazzo a notte
   */
  porter(userId: string, bi: number) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !Number.isInteger(bi)) return;
    if (this.porters.has(bi) || this.world.bodies[bodyKey('portinaia', bi)]) return;
    this.porters.set(bi, { at: Date.now() + PORTER_PHONE_MS, pos: c.state.pos, by: userId });
    this.lastNoise = c.state.pos;
    this.broadcast({ t: 'porter', bi, by: userId });
  }

  /** la barricata della scala crollata: la sfonda solo il Forte, una volta per notte */
  barricade(userId: string, bi: number) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || c.state.role !== 'forte') return;
    if (COLLAPSED_STAIRS[bi] === undefined || this.world.barricades?.includes(bi)) return;
    (this.world.barricades ??= []).push(bi);
    this.lastNoise = c.state.pos;
    this.broadcast({ t: 'barricade', bi, by: userId });
  }

  /** il lucchetto del cancello di una villetta: una volta tagliato resta aperto fino alla notte dopo */
  gate(userId: string, apt: string) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || typeof apt !== 'string') return;
    if (!/^a\d+-0-V$/.test(apt) || this.world.gates?.includes(apt)) return;
    (this.world.gates ??= []).push(apt);
    this.broadcast({ t: 'gate', apt, by: userId });
  }

  /** i fari della macchina in faccia alla villetta: il padre si sveglia (e chiama gli altri). Solo chi guida */
  headlights(userId: string, apt: string) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || typeof apt !== 'string') return;
    if (!isVilla(apt) || !APT_ID.test(apt) || this.atParty(apt)) return;
    if (this.car.seats[0] !== userId || this.car.dark) return;
    if (!residentRoll(this.world.lootSeed, apt) || this.world.residents[apt] === 2) return;
    if (['a-terra', 'morto', 'in-braccio', 'legato'].includes(this.world.rmode[apt]?.mode ?? ''))
      return;
    this.setResident(apt, 2, userId, this.car.pos);
  }

  /** il nonno di guardia nel capanno: sveglio una volta per notte; col fucile mira a chi l'ha svegliato */
  guard(userId: string, apt: string) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || typeof apt !== 'string') return;
    const g = shedGuard(this.world.lootSeed, apt);
    if (!g || this.guards.has(apt)) return;
    this.guards.set(apt, { target: g.armed ? userId : '', start: Date.now(), shots: 0 });
    this.broadcast({ t: 'guard', apt, by: userId, aim: g.armed ? userId : undefined });
    // grida «ladri!»: la casa si sveglia (il padre per primo, gli altri lo seguono a catena)
    if (residentRoll(this.world.lootSeed, apt)) this.setResident(apt, 2, userId, c.state.pos, true);
    this.raise(15);
    this.blame(userId, 'sveglia', BLAME_MIN, 'nonno');
    this.lastNoise = c.state.pos;
    this.lastShout = Date.now();
    this.broadcast({ t: 'shout', pos: c.state.pos });
  }

  /** il nonno del capanno ha sparato: lo dice chi era mirato, dopo il tempo della mira */
  guardShot(userId: string, apt: string, hit: boolean) {
    const c = this.clients.get(userId);
    const s = this.guards.get(apt);
    if (!c || !s || this.phase !== 'night' || s.target !== userId) return;
    if (Date.now() < s.start + GUARD_AIM_MS - 400) return;
    s.shots++;
    const ok = !!hit && !c.state.arrested;
    this.broadcast({ t: 'guardShot', apt, target: userId, hit: ok });
    this.alarm = Math.min(100, this.alarm + RES_SHOT_ALARM);
    this.shotUntil = Date.now() + SHOT_ECHO_MS;
    this.lastNoise = c.state.pos;
    if (ok) this.takeOut(userId, `abitante:${apt}`, true);
    // un altro colpo, se ha mancato; poi ricarica e resta sulla porta del capanno a gridare
    if (!ok && s.shots < GUARD_SHOTS && !c.state.arrested) {
      s.start = Date.now();
      this.broadcast({ t: 'guard', apt, by: userId, aim: userId });
    } else s.target = '';
  }

  partyCaos(userId: string, at: Vec3) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !isVec(at)) return;
    if (!partyVilla(this.world.lootSeed) || this.world.partyCaos) return;
    this.world.partyCaos = userId;
    this.broadcast({ t: 'partyCaos', by: userId, at });
    this.lastNoise = at;
    this.blame(userId, 'festa', Math.max(BLAME_MIN, this.raise(PARTY_RAISE)));
    this.partyCall = Date.now() + PARTY_CALL_MS;
  }

  disturb(userId: string, apt: string, amount: number) {
    const c = this.clients.get(userId);
    if (
      !c ||
      c.state.arrested ||
      this.phase !== 'night' ||
      !RESIDENT_KEY.test(apt) ||
      !(amount > 0) ||
      this.atParty(apt)
    )
      return;
    const who = residentRoll(this.world.lootSeed, apt)?.kind;
    if (
      !who ||
      this.world.residents[apt] === 2 ||
      ['a-terra', 'morto', 'in-braccio'].includes(this.world.rmode[apt]?.mode ?? '')
    )
      return;
    const hot = this.world.hot.includes(buildingOf(apt)) ? 1.6 : 1;
    const w =
      (this.wake.get(apt) ?? 0) + Math.min(amount, 10) * WAKE_RATE * RESIDENT_SENSE[who] * hot;
    this.wake.set(apt, w);
    this.setResident(
      apt,
      w >= 1 ? 2 : w >= WAKE_STIR ? 1 : (this.world.residents[apt] ?? 0),
      userId,
      c.state.pos,
    );
  }

  private setResident(apt: string, level: ResidentLevel, by: string, pos: Vec3, chained = false) {
    const was = this.world.residents[apt] ?? 0;
    if (level === was) return;
    this.chain.delete(apt);
    if (level) this.world.residents[apt] = level;
    else delete this.world.residents[apt];
    this.broadcast({ t: 'resident', apt, level, by });
    // si gira o si sveglia per un rumore: si alza con la luce e va a vedere
    if (level > was && !this.world.rmode[apt])
      this.setMode(apt, { mode: 'controlla', at: pos }, by, RES_SEARCH_MS);
    if (level !== 2) return;
    // villette: chi si sveglia chiama gli altri per nome, che si alzano uno dopo l'altro
    if (isVilla(aptOfKey(apt))) {
      let n = 0;
      for (const k of residentKeys(this.world.lootSeed, aptOfKey(apt)))
        if (
          k !== apt &&
          this.world.residents[k] !== 2 &&
          !this.chain.has(k) &&
          !['a-terra', 'morto', 'in-braccio', 'legato'].includes(this.world.rmode[k]?.mode ?? '')
        )
          this.chain.set(k, Date.now() + CHAIN_MS + CHAIN_STEP_MS * n++);
    }
    // chi si sveglia perché lo chiamano non grida di nuovo: il grido l'ha già fatto chi l'ha svegliato
    if (chained) return;
    // sveglio: la nonna urla dalla finestra e qualcuno chiama la milizia, il nonno e l'ubriaco gridano
    const who = residentRoll(this.world.lootSeed, apt)?.kind;
    this.raise(who === 'nonna' ? 32 : who === 'madre' ? 25 : who === 'ubriaco' ? 20 : 15);
    // chi l'ha svegliato: si scrive sempre
    if (who) this.blame(by, 'sveglia', BLAME_MIN, who);
    this.lastNoise = pos;
    this.lastShout = Date.now();
    this.broadcast({ t: 'shout', pos });
  }

  trap(userId: string, apt: string, n: number) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !APT_ID.test(apt)) return;
    const trap = rollApartment(this.world.lootSeed, apt).traps[n];
    const key = trapKey(apt, n);
    if (!trap || this.world.disarmed.includes(key)) return;
    if (REUSABLE_TRAPS.includes(trap)) {
      const now = Date.now();
      if (now - (this.stepped.get(userId) ?? 0) < 500) return;
      this.stepped.set(userId, now);
    } else {
      if (this.world.sprung.includes(key)) return;
      this.world.sprung.push(key);
    }
    this.broadcast({ t: 'trap', apt, n, trap, by: userId });
    // in punta di piedi i cocci scricchiolano la metà
    const loud = TRAP_LOUD[trap] * (trap === 'vetri' && c.state.crouch ? 0.5 : 1);
    this.alarm = Math.min(100, this.alarm + loud);
    this.lastNoise = c.state.pos;
    this.blame(userId, trap, Math.max(BLAME_MIN, loud));
    // chi dorme lì sente tutto
    this.disturb(userId, apt, loud);
    // la mina: chi ci ha messo il piede non torna a casa
    if (trap === 'mina') this.takeOut(userId, '', true);
  }

  /** qualcuno ha finito di disarmare una trappola */
  disarm(userId: string, apt: string, n: number) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !APT_ID.test(apt)) return;
    const trap = rollApartment(this.world.lootSeed, apt).traps[n];
    if (!trap || !canDisarm(c.state.role, gearOf(this.gang, userId), trap)) return;
    const key = trapKey(apt, n);
    // una già scattata non si disarma, tranne il cane che abbaia: col salame smette
    if (this.world.disarmed.includes(key) || (trap !== 'cane' && this.world.sprung.includes(key)))
      return;
    if (trap === 'cane' && this.world.bodies[bodyKey('cane', apt)]) return;
    this.world.disarmed.push(key);
    this.broadcast({ t: 'disarmed', apt, n, trap, by: userId });
  }

  /** un posto chiuso aperto con l'attrezzo (o l'abilità) giusto */
  unlock(userId: string, apt: string, secret: SecretKind) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !APT_ID.test(apt)) return;
    if (!this.world.openDoors.includes(apt)) return;
    if (!rollApartment(this.world.lootSeed, apt).secrets.includes(secret)) return;
    const combo = secret === 'cassaforte' && this.world.opened.includes(comboKey(apt));
    if (!combo && !canOpen(c.state.role, gearOf(this.gang, userId), secret)) return;
    const key = `${apt}:${secret}`;
    if (this.world.opened.includes(key)) return;
    this.world.opened.push(key);
    this.broadcast({ t: 'opened', apt, secret, by: userId });
  }

  /** un mobile frugato (cassetti, ante): lo fa chiunque, a mano */
  rummage(userId: string, apt: string, n: number) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !APT_ID.test(apt)) return;
    if (!this.world.openDoors.includes(apt) || n < 0 || n > 63) return;
    const key = `${apt}:m${n}`;
    if (this.world.opened.includes(key)) return;
    this.world.opened.push(key);
    this.broadcast({ t: 'rummaged', apt, n, by: userId });
  }

  setNpcs(userId: string, npcs: NpcState[]) {
    if (userId !== this.hostId || this.phase !== 'night' || !Array.isArray(npcs)) return;
    // nella fuga dalla banca le volanti sono di più, e chi è steso resta lì
    this.npcs = npcs.slice(0, NPCS_MAX);
  }

  // ---- macchina ----

  /** salire (posto libero, vicino alla macchina) o scendere (null) */
  seat(userId: string, seat: number | null) {
    const c = this.clients.get(userId);
    if (!c) return;
    if (seat === null) return this.unseat(userId);
    if (!Number.isInteger(seat) || seat < 0 || seat >= CAR_SEATS || c.state.arrested) return;
    if (this.phase === 'night' && this.heist?.state.chase?.car === 0)
      return send(c.ws, {
        t: 'error',
        message: T(() =>
          L(
            'Quest’auto è andata: cercate quella di riserva',
            'This car is done for: find the spare',
            'Este coche está para el desguace: buscad el de reserva',
          ),
        ),
      });
    if (this.garage.carRaised)
      return send(c.ws, {
        t: 'error',
        message: T(() =>
          L(
            'È sul ponte: prima va abbassata',
            'It’s on the lift: lower it first',
            'Está en el elevador: antes hay que bajarlo',
          ),
        ),
      });
    if (this.car.seats[seat])
      return send(c.ws, {
        t: 'error',
        message: T(() => L('Quel posto è preso', 'That seat is taken', 'Ese sitio está ocupado')),
      });
    const [x, , z] = this.car.pos;
    if (Math.hypot(c.state.pos[0] - x, c.state.pos[2] - z) > 5) return;
    this.unseat(userId);
    this.offMoped(userId);
    this.offSidecar(userId);
    this.car.seats[seat] = userId;
    if (this.car.seats.filter(Boolean).length >= CAR_SEATS) this.trophy('pieno', userId);
  }

  /** chi guida manda dove sta la macchina */
  driveCar(
    userId: string,
    m: Pick<
      CarState,
      | 'pos'
      | 'rot'
      | 'vel'
      | 'throttle'
      | 'steer'
      | 'horn'
      | 'hand'
      | 'dark'
      | 'susp'
      | 'gear'
      | 'rpm'
      | 'ride'
    >,
  ) {
    if (this.car.seats[0] !== userId) return;
    const nums = [...m.pos, ...m.rot, ...m.vel, m.throttle, m.steer];
    if (nums.length !== 12 || !nums.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return;
    this.car.susp =
      Array.isArray(m.susp) &&
      m.susp.length === 4 &&
      m.susp.every((n) => typeof n === 'number' && Number.isFinite(n))
        ? m.susp.map((n) => Math.max(0, Math.min(1, n)))
        : undefined;
    Object.assign(this.car, {
      pos: m.pos,
      rot: m.rot,
      vel: m.vel,
      throttle: m.throttle,
      steer: m.steer,
      horn: !!m.horn,
      hand: !!m.hand,
      dark: m.dark ? true : undefined,
      gear: Number.isInteger(m.gear) && m.gear! >= -1 && m.gear! <= CAR_GEARS ? m.gear : undefined,
      rpm:
        typeof m.rpm === 'number' && Number.isFinite(m.rpm)
          ? Math.max(0, Math.min(9000, m.rpm))
          : undefined,
      ride: m.ride === 1 || m.ride === -1 ? m.ride : undefined,
    });
  }

  /** l'ascensore del palazzo 19 (shared/src/elevator.ts): l'ultimo viaggio e quando è partito (ms) */
  private elevator = { from: 0, to: 0, at: 0 };
  private elevatorNow(): ElevatorState {
    const e = this.elevator;
    return { from: e.from, to: e.to, t: (Date.now() - e.at) / 1000 };
  }

  /** chiamato da un pianerottolo o mandato da dentro: parte solo se è fermo; se è già lì riapre le porte */
  callElevator(userId: string, floor: number, items?: unknown) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested) return;
    if (!Number.isInteger(floor) || floor < 0 || floor >= ELEVATOR_FLOORS) return;
    const now = this.elevatorNow();
    if (now.t < elevatorDuration(now.from, now.to)) return;
    const from = this.elevator.to;
    this.elevator = { from, to: floor, at: Date.now() };
    this.broadcast({ t: 'elevator', elevator: this.elevatorNow(), by: userId });
    // la roba posata in cabina parte con lei (prima non la portava: restava al piano, sospesa nel vano). Quale
    // sia lo dice chi chiama; qui si controlla che sia per terra a quel piano. I client la disegnano in cabina
    // finché arriva (world/elevator.ts)
    if (floor === from || !Array.isArray(items)) return;
    const dy = (floor - from) * ELEVATOR_FLOOR_H;
    for (const id of items.slice(0, 40)) {
      const s = typeof id === 'string' ? this.world.items[id] : undefined;
      if (s?.at !== 'world' || Math.abs(s.pos[1] - from * ELEVATOR_FLOOR_H) > 1.2) continue;
      this.setItem(id as string, { at: 'world', pos: [s.pos[0], s.pos[1] + dy, s.pos[2]] }, userId);
    }
  }

  /** finestrino del proprio posto, radio dai posti davanti, baule da fuori vicino alla macchina */
  carCtl(userId: string, m: { window?: number; radio?: number; trunk?: boolean; tape?: string }) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested) return;
    const seat = this.car.seats.indexOf(userId);
    if (seat >= 0 && typeof m.window === 'number' && Number.isFinite(m.window))
      this.car.windows[seat] = Math.max(0, Math.min(1, m.window));
    if (
      (seat === 0 || seat === 1) &&
      Number.isInteger(m.radio) &&
      m.radio! >= 0 &&
      m.radio! <= (this.car.tape ? RADIO_TAPE : RADIO_STATIONS)
    ) {
      this.car.radio = m.radio!;
    }
    // una canzone da YouTube: qui passa solo l'id del video, mai il link
    if ((seat === 0 || seat === 1) && typeof m.tape === 'string' && /^[\w-]{11}$/.test(m.tape)) {
      this.car.tape = { id: m.tape, t: 0 };
      this.tapeAt = Date.now();
      this.car.radio = RADIO_TAPE;
      this.toast(
        T(() =>
          L(
            `${c.state.name} ha messo su una canzone`,
            `${c.state.name} put on a song`,
            `${c.state.name} ha puesto una canción`,
          ),
        ),
      );
      this.trophy('mixtape', userId);
    }
    if (
      typeof m.trunk === 'boolean' &&
      seat < 0 &&
      !this.garage.carRaised &&
      this.nearCar(c.state.pos)
    )
      this.car.trunk = m.trunk;
  }

  userOfKey(key: string) {
    for (const [id, c] of this.clients) if (c.key === key) return id;
    return null;
  }

  canPlayTape(userId: string) {
    const c = this.clients.get(userId);
    const seat = this.car.seats.indexOf(userId);
    return !!c && !c.state.arrested && (seat === 0 || seat === 1);
  }

  /** una canzone da file, già caricata: parte fra un attimo, il tempo che tutti la scarichino */
  playFile(userId: string, id: string, name: string) {
    if (!this.canPlayTape(userId)) return false;
    this.car.tape = { id, t: -2.5, file: name };
    this.tapeAt = Date.now() + 2500;
    this.car.radio = RADIO_TAPE;
    const who = this.clients.get(userId)!.state.name;
    this.trophy('mixtape', userId);
    const title = () =>
      name === 'senza titolo' ? L('senza titolo', 'untitled', 'sin título') : name;
    this.toast(
      T(() =>
        L(
          `${who} ha messo su «${title()}»`,
          `${who} put on “${title()}”`,
          `${who} ha puesto «${title()}»`,
        ),
      ),
    );
    return true;
  }

  /** roba mollata dentro il baule aperto: viaggia con la macchina */
  stow(userId: string, item: string, pos: Vec3, rot: [number, number, number, number]) {
    const s = this.world.items[item];
    const c = this.clients.get(userId);
    if (this.phase !== 'night' || !c || s?.at !== 'held' || s.by !== userId) return;
    if (!this.car.trunk || !this.nearCar(c.state.pos)) return;
    const nums = [...pos, ...rot];
    if (nums.length !== 7 || !nums.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return;
    // dentro il vano del baule (sistema della macchina: x avanti, origine a terra)
    const [x, y, z] = pos;
    if (x < -2.4 || x > -1.0 || y < 0 || y > 1.4 || Math.abs(z) > 1) return;
    this.setItem(item, { at: 'trunk', pos, rot }, userId);
  }

  /** qualcuno compra allo Sputnik */
  marketBuy(userId: string, id: unknown) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested) return;
    const money = this.gang.money;
    const no = this.market.buy(c.state, id);
    if (no) send(c.ws, { t: 'error', message: no });
    else if (this.gang.money < money) {
      this.trophy('sputnik', userId);
      if (id === 'biscotti') this.trophy('cookies', userId);
    }
  }

  /** mangia o beve un pezzo della sua spesa, di giorno o di notte */
  marketEat(userId: string, id: unknown) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested) return;
    const no = this.market.eat(userId, id);
    if (no) send(c.ws, { t: 'error', message: no });
  }

  /** qualcuno tocca qualcosa nel garage */
  garageDo(userId: string, action: GarageAction) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || !action) return;
    // la saracinesca non si apre con la milizia alle calcagna
    if (this.phase === 'night' && action.do === 'shutter' && this.heist?.escape.locked)
      return send(c.ws, {
        t: 'error',
        message: T(() =>
          L(
            'Con le volanti addosso no: prima seminatele',
            'Not with the police on you: lose them first',
            'Con las patrullas encima no: antes despistadlas',
          ),
        ),
      });
    const no = this.garage.act(c.state, action);
    if (no) send(c.ws, { t: 'error', message: no });
  }

  // ---- motorino di Fred ----

  /** sale solo chi ha il ruolo Fred, da vicino, se non è già in macchina o a terra */
  rideMoped(userId: string, on: boolean) {
    const c = this.clients.get(userId);
    if (!c) return;
    if (!on) return this.offMoped(userId);
    if (c.state.role !== 'fred')
      return send(c.ws, {
        t: 'error',
        message: T(() =>
          L(
            'È il motorino di Fred: lo guida solo lui',
            'It’s Fred’s scooter: only he rides it',
            'Es el ciclomotor de Fred: solo lo lleva él',
          ),
        ),
      });
    if (this.moped.rider || c.state.arrested || c.state.down || this.car.seats.includes(userId))
      return;
    const [x, , z] = this.moped.pos;
    if (Math.hypot(c.state.pos[0] - x, c.state.pos[2] - z) > 3.5) return;
    this.moped.rider = userId;
    // se era per terra, Fred lo tira su
    Object.assign(this.moped, { fallen: false, lean: 0, pitch: 0 });
  }

  private nearMoped(p: Vec3) {
    const [x, , z] = this.moped.pos;
    return Math.hypot(p[0] - x, p[2] - z) < 3.5;
  }

  /** l'oggetto legato sul portapacchi, se c'è */
  private tied() {
    return Object.keys(this.world.items).find((id) => this.world.items[id]!.at === 'moped');
  }

  /** chiunque può legare la roba pesante sul motorino, da fermo e in piedi: una cosa sola */
  tieMoped(userId: string, item: string) {
    const c = this.clients.get(userId);
    const s = this.world.items[item];
    if (this.phase !== 'night' || !c || s?.at !== 'held' || s.by !== userId) return;
    const kind = itemKindOf(this.world.lootSeed, item);
    if (!kind || !fitsMoped(kind) || this.tied()) return;
    if (this.moped.rider || this.moped.fallen || !this.nearMoped(c.state.pos)) return;
    this.setItem(item, { at: 'moped' }, userId);
  }

  /** chi è sopra manda dove sta il motorino */
  driveMoped(userId: string, m: Omit<MopedState, 'rider'>) {
    // chi guida, o chi è appena caduto finché il motorino striscia
    const sliding =
      this.moped.rider === null && this.mopedSlider === userId && Date.now() < this.mopedSlideUntil;
    if (this.moped.rider !== userId && !sliding) return;
    const nums = [
      ...(Array.isArray(m.pos) ? m.pos : []),
      m.yaw,
      m.lean,
      m.pitch,
      m.speed,
      m.throttle,
      m.steer,
    ];
    if (nums.length !== 9 || !nums.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return;
    const clamp = (n: number, a: number) => Math.max(-a, Math.min(a, n));
    Object.assign(this.moped, {
      pos: m.pos,
      yaw: m.yaw,
      lean: clamp(m.lean, 1.2),
      pitch: clamp(m.pitch, 1.4),
      speed: clamp(m.speed, 60),
      throttle: clamp(m.throttle, 1),
      steer: clamp(m.steer, 1),
      horn: !!m.horn,
      fallen: !!m.fallen,
    });
    // caduto: gli elastici saltano e la roba resta sull'asfalto
    const load = this.moped.fallen ? this.tied() : undefined;
    if (load) {
      const [x, y, z] = m.pos;
      const behind: Vec3 = [x - Math.cos(m.yaw) * 1.1, y + 0.05, z + Math.sin(m.yaw) * 1.1];
      this.setItem(load, { at: 'world', pos: behind }, userId);
    }
  }

  /** sulla moto col sidecar: chiunque, di notte, vicino, se non è già su un altro mezzo */
  rideSidecar(userId: string, on: boolean, which?: string) {
    const c = this.clients.get(userId);
    const s = this.sidecar;
    if (!on) return this.offSidecar(userId);
    if (which) {
      if (this.phase !== 'night' || !c || c.state.arrested || c.state.down) return;
      if (this.car.seats.includes(userId) || this.moped.rider === userId) return;
      if (this.sidecar?.rider === userId) return;
      return this.jobs?.ride(userId, c.state.pos, which);
    }
    if (!c || !s || this.jobs?.riders.includes(userId)) return;
    if (this.phase !== 'night' || s.rider || c.state.arrested || c.state.down) return;
    if (this.car.seats.includes(userId) || this.moped.rider === userId) return;
    if (s.pos && Math.hypot(c.state.pos[0] - s.pos[0], c.state.pos[2] - s.pos[2]) > 3.5) return;
    s.rider = userId;
    this.motoBy = userId;
  }

  /** chi la guida manda dove sta la moto col sidecar */
  driveSidecar(
    userId: string,
    m: { pos: Vec3; yaw: number; speed: number; throttle: number; steer: number },
  ) {
    const s = this.sidecar;
    if (!isVec(m.pos)) return;
    const nums = [m.yaw, m.speed, m.throttle, m.steer];
    if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return;
    if (this.jobs?.drive(userId, m)) return;
    if (!s || s.rider !== userId) return;
    const clamp = (n: number, a: number) => Math.max(-a, Math.min(a, n));
    Object.assign(s, {
      pos: m.pos,
      yaw: m.yaw,
      speed: clamp(m.speed, 40),
      throttle: clamp(m.throttle, 1),
      steer: clamp(m.steer, 1),
    });
  }

  private offSidecar(userId: string) {
    this.jobs?.off(userId);
    if (this.sidecar?.rider !== userId) return;
    Object.assign(this.sidecar, { rider: null, speed: 0, throttle: 0, steer: 0 });
  }

  private offMoped(userId: string) {
    if (this.moped.rider !== userId) return;
    this.moped.rider = null;
    this.mopedSlider = userId;
    this.mopedSlideUntil = Date.now() + 6000;
    // la piega resta: se è caduto, sta per terra di lato
    Object.assign(this.moped, { throttle: 0, steer: 0, horn: false });
  }

  private nearCar(p: Vec3) {
    const [x, , z] = this.car.pos;
    return Math.hypot(p[0] - x, p[2] - z) < 5;
  }

  private unseat(userId: string) {
    const i = this.car.seats.indexOf(userId);
    if (i < 0) return;
    this.car.seats[i] = null;
    if (i === 0) Object.assign(this.car, { vel: [0, 0, 0], throttle: 0, horn: false });
  }

  /** a ogni cambio di fase si riparte tutti dal garage: la macchina si svuota (all'alba torna anche a casa) */
  private emptyCar() {
    this.garage.reset();
    this.car.seats.fill(null);
    this.moped.rider = null;
    Object.assign(this.moped, { speed: 0, throttle: 0, steer: 0, horn: false });
    this.car.windows = [0, 0, 0, 0];
    this.car.radio = 0;
    this.car.trunk = false;
    // le sospensioni idrauliche tornano ad altezza normale
    if (this.car.ride) this.car.pos = lower(this.car.pos, GETAWAY_CAR.ride[this.car.ride + 1]!);
    this.car.ride = undefined;
    Object.assign(this.car, { vel: [0, 0, 0], throttle: 0, horn: false });
  }

  /** un giocatore è caduto: lo vedono gli altri (solo estetica, il server non controlla) */
  fall(userId: string, pos: Vec3, yaw: number, push: Vec3) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || !isVec(pos) || !isVec(push)) return;
    const msg: ServerMessage = { t: 'fall', id: userId, pos, yaw: Number(yaw) || 0, push };
    for (const [id, o] of this.clients) if (id !== userId) send(o.ws, msg);
  }

  /** colpo con la roba lanciata: al giocatore colpito, o al capo se è un agente */
  whack(userId: string, target: string, push: Vec3) {
    if (!isVec(push) || typeof target !== 'string') return;
    if (!this.clients.has(userId)) return;
    const to = this.clients.get(target) ?? this.clients.get(this.hostId ?? '');
    if (to) send(to.ws, { t: 'whack', target, push });
  }

  /** nell'ufficio NAVI, di giorno: la guardia mi vede, punto l'arma a un impiegato, la guardia mi ha sparato */
  officeAct(userId: string, act: OfficeAction) {
    if (this.phase === 'night' && this.heist) return;
    const c = this.clients.get(userId);
    if (c) this.office.act(userId, c.state.pos, act);
  }

  /** municipio, chiesa e mercato di Navi: la porta o la cassaforte scassinata, da lì davanti (shared/src/places.ts) */
  place(userId: string, place: string, act: PlaceAct) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || this.heist) return;
    if (typeof place !== 'string') return;
    const seed = this.world.lootSeed;
    // le rimesse delle villette, e il calendario del funzionario (shared/src/annexes.ts)
    if (act === 'porta' && hasAnnexDoor(place)) {
      if (villaAway(seed, annexVilla(place)!) || this.world.openDoors.includes(place)) return;
      this.world.openDoors.push(place);
      this.broadcast({ t: 'door', door: place, by: userId });
      return;
    }
    if (act === 'combinazione') {
      if (!hasCombo(place) || !this.world.openDoors.includes(place)) return;
      if (this.world.opened.includes(comboKey(place))) return;
      this.world.opened.push(comboKey(place));
      this.broadcast({ t: 'opened', apt: place, secret: 'combinazione', by: userId });
      return;
    }
    if (!isPlace(place) || !canPlace(place, act, c.state.pos)) return;
    const open = this.world.openDoors.includes(place);
    if (act === 'porta') {
      if (open) return;
      this.world.openDoors.push(place);
      this.broadcast({ t: 'door', door: place, by: userId });
      return;
    }
    if (act !== 'cassa' || !open) return;
    if (!canOpen(c.state.role, gearOf(this.gang, userId), 'cassaforte')) return;
    const key = `${place}:cassaforte`;
    if (this.world.opened.includes(key)) return;
    this.world.opened.push(key);
    this.broadcast({ t: 'opened', apt: place, secret: 'cassaforte', by: userId });
  }

  /** di giorno, nell'ufficio: preso dalla milizia o colpito da una guardia. Niente cella: alla base, e la banda paga */
  private officeOut(id: string, why: 'preso' | 'sparato', fine: number) {
    const c = this.clients.get(id);
    if (!c) return;
    // di notte una guardia ti ha sparato: come l'abitante armato, sei fuori per stanotte e lo sparo si sente
    if (this.phase === 'night') {
      this.alarm = Math.min(100, this.alarm + RES_SHOT_ALARM);
      this.shotUntil = Date.now() + SHOT_ECHO_MS;
      this.lastNoise = c.state.pos;
      this.takeOut(id, 'guardia:navi', true);
      return;
    }
    const paid = Math.min(fine, Math.max(0, this.gang.money));
    this.gang.money -= paid;
    this.broadcast({ t: 'officeOut', id, why, fine: paid });
    this.toast(
      T(() =>
        why === 'preso'
          ? L(
              `${c.state.name}: preso dalla milizia all'ufficio NAVI. ${paid ? `Multa e avvocato: ${paid} L.` : 'La cassa è vuota: niente avvocato, solo botte.'}`,
              `${c.state.name}: caught by the police at the NAVI office. ${paid ? `Fine and lawyer: ${paid} L.` : 'The cash box is empty: no lawyer, just a beating.'}`,
              `La milicia ha pillado a ${c.state.name} en la oficina NAVI. ${paid ? `Multa y abogado: ${paid} L.` : 'La caja está vacía: nada de abogado, solo palos.'}`,
            )
          : L(
              `${c.state.name}: colpito da una guardia dell'ufficio NAVI. ${paid ? `L'ospedale costa ${paid} L.` : 'La cassa è vuota: ricucito alla buona.'}`,
              `${c.state.name}: shot by a NAVI office guard. ${paid ? `The hospital costs ${paid} L.` : 'The cash box is empty: patched up on the cheap.'}`,
              `Un guardia de la oficina NAVI ha disparado a ${c.state.name}. ${paid ? `El hospital cuesta ${paid} L.` : 'La caja está vacía: un remiendo y a correr.'}`,
            ),
      ),
    );
    saveGangs();
    this.broadcastLobby();
  }

  arrest(userId: string, id: string, by: string) {
    if (userId !== this.hostId || this.phase !== 'night') return;
    this.takeOut(id, by, false);
  }

  /** fuori gioco fino all'alba: preso dalla milizia, o morto su una mina */
  private takeOut(id: string, by: string, dead: boolean) {
    const c = this.clients.get(id);
    // a chi è caduta la linea non si fa niente finché non torna
    if (!c || c.away || c.state.arrested) return;
    this.dropLift(id);
    if (this.phase === 'night') this.heist?.lost(id);
    c.state.arrested = true;
    c.state.dead = dead;
    c.state.carry = null;
    c.state.held = undefined;
    this.unseat(id);
    this.offMoped(id);
    this.offSidecar(id);
    // la refurtiva cade a terra dove l'hanno preso
    for (const [item, s] of Object.entries(this.world.items))
      if (s.at === 'held' && s.by === id) this.setItem(item, { at: 'world', pos: c.state.pos }, id);
    this.broadcast({ t: 'arrested', id, pos: c.state.pos, by, dead });
    this.toast(
      T(() =>
        dead && by === 'banca'
          ? L(
              `${c.state.name} non ce l’ha fatta.`,
              `${c.state.name} didn’t make it.`,
              `${c.state.name} no lo ha conseguido.`,
            )
          : dead && by.startsWith('guardia:')
            ? L(
                `${c.state.name}: sparato da una guardia dell'ufficio NAVI.`,
                `${c.state.name}: shot by a NAVI office guard.`,
                `Un guardia de la oficina NAVI ha matado a ${c.state.name}.`,
              )
            : dead && by.startsWith('abitante:')
              ? L(
                  `${c.state.name}: sparato da chi abitava lì.`,
                  `${c.state.name}: shot by whoever lived there.`,
                  `A ${c.state.name} le ha disparado quien vivía ahí.`,
                )
              : dead
                ? L(
                    `${c.state.name} è saltato in aria.`,
                    `${c.state.name} got blown up.`,
                    `${c.state.name} ha volado por los aires.`,
                  )
                : L(
                    `${c.state.name}: preso dalla milizia!`,
                    `${c.state.name}: caught by the police!`,
                    `¡La milicia ha pillado a ${c.state.name}!`,
                  ),
      ),
    );
    // qualche secondo per vedere com'è finito l'ultimo, poi tutti dentro
    this.endIfAllOut();
  }

  private endIfAllOut() {
    setTimeout(() => {
      const all = [...this.clients.values()];
      if (this.phase === 'night' && all.length && all.every((o) => o.state.arrested))
        this.finishNight(true);
    }, 5000);
  }

  endNight(userId: string) {
    if (this.phase !== 'night') return;
    // il capo, oppure un compagno libero se il capo è stato arrestato
    const hostJailed = this.clients.get(this.hostId ?? '')?.state.arrested ?? true;
    const me = this.clients.get(userId);
    if (userId !== this.hostId && !(hostJailed && me && !me.state.arrested)) return;
    const out = [...this.clients.values()].filter((c) => !c.state.arrested && !inBase(c.state.pos));
    if (out.length) {
      const c = this.clients.get(userId)!;
      return send(c.ws, {
        t: 'error',
        message: T(() =>
          L(
            `Manca qualcuno alla base: ${out.map((o) => o.state.name).join(', ')}`,
            `Someone is missing from the base: ${out.map((o) => o.state.name).join(', ')}`,
            `Falta alguien en la base: ${out.map((o) => o.state.name).join(', ')}`,
          ),
        ),
      });
    }
    this.finishNight();
  }

  private stashItem(item: string, by: string) {
    const kind = itemKindOf(this.world.lootSeed, item)!;
    // la roba dei setup non si vende, e il samovar si conta a parte (finishHeist)
    if (kind === 'samovarOro') return this.setItem(item, { at: 'stash' }, by);
    const job = Object.hasOwn(JOB_ITEMS, item) ? JOB_ITEMS[item] : undefined;
    if (job) {
      this.setItem(item, { at: 'stash' }, by);
      return this.setupDone(job.what, by, job.way);
    }
    // il ricettatore si stufa: ogni pezzo dello stesso tipo (stanotte e nelle notti appena passate) vale meno
    const seen = (this.gang.market?.[kind] ?? 0) + (this.soldTonight[kind] ?? 0);
    this.world.stashValue += Math.round(ITEMS[kind].value / (1 + 0.2 * seen));
    this.soldTonight[kind] = (this.soldTonight[kind] ?? 0) + 1;
    this.stashedBy.push({ kind, by: this.names.get(by) ?? by });
    this.setItem(item, { at: 'stash' }, by);
  }

  /** gli achievement che si decidono all'alba: soldi, chi scappa, l'allarme, quanto si è venduto */
  private nightTrophies(earned: number, arrested: number) {
    const by = [...this.clients.keys()][0] ?? '';
    // chi ha portato a casa (il primo che ha depositato), se no chiunque
    const first = this.stashedBy[0]?.by;
    const who = [...this.clients].find(([, c]) => c.state.name === first)?.[0] ?? by;
    if (earned > 0) this.trophy('primoColpo', who);
    for (const [id, need] of MONEY_STEPS) if (earned >= need) this.trophy(id, who);
    if (earned >= 500 && this.alarmPeak < 50) this.trophy('nessunoVisto', who);
    const free = [...this.clients].filter(([, c]) => !c.state.arrested);
    if (free.length === 1 && arrested >= 1) this.trophy('unoScappa', free[0]![0]);
    if (this.stashedBy.length) this.tallyUp('sold', 50, 'cliente', who, this.stashedBy.length);
  }

  /** All'alba: si vende ciò che è nella base, si perde ciò che è rimasto fuori. */
  private finishNight(allOut = false) {
    if (this.heist && this.phase === 'night') return this.finishHeist(false);
    const lost: NightSummary['lost'] = [];
    for (const [item, s] of Object.entries(this.world.items)) {
      // la roba trascinata dentro la base e lasciata a terra conta come depositata
      if (s.at === 'world' && !allOut && inBase(s.pos)) {
        this.stashItem(item, this.lastHolder.get(item) ?? '');
        continue;
      }
      // nel baule della macchina parcheggiata alla base: si vende anche quello
      if (s.at === 'trunk' && !allOut && inBase(this.car.pos)) {
        this.stashItem(item, this.lastHolder.get(item) ?? '');
        continue;
      }
      // legato sul motorino riportato al garage (dentro, o al suo posto lì davanti)
      if (s.at === 'moped') {
        const [x, , z] = this.moped.pos;
        const home = Math.hypot(x - MOPED_HOME.pos[0], z - MOPED_HOME.pos[2]) < 8;
        if (!allOut && (home || inBase(this.moped.pos)))
          this.stashItem(item, this.lastHolder.get(item) ?? '');
        continue;
      }
      if (s.at !== 'held') continue;
      const c = this.clients.get(s.by);
      if (c && inBase(c.state.pos)) this.stashItem(item, s.by);
      else
        lost.push({
          kind: itemKindOf(this.world.lootSeed, item)!,
          by: this.names.get(this.sunk.get(item) ?? s.by) ?? s.by,
        });
    }
    // la moto col sidecar guidata fino alla base: si vende come la roba grossa
    const sc = this.sidecar;
    if (sc?.pos && !allOut && inBase(sc.pos)) {
      const seen = (this.gang.market?.motoSidecar ?? 0) + (this.soldTonight.motoSidecar ?? 0);
      this.world.stashValue += Math.round(ITEMS.motoSidecar.value / (1 + 0.2 * seen));
      this.soldTonight.motoSidecar = (this.soldTonight.motoSidecar ?? 0) + 1;
      this.stashedBy.push({ kind: 'motoSidecar', by: this.names.get(sc.rider ?? '') ?? '' });
    }
    this.sidecar = null;
    this.jobs = null;
    // banda arrestata al completo: la milizia sequestra anche la base
    const earned = allOut ? 0 : Math.round(this.world.stashValue * FENCE_CUT);
    const out = [...this.clients.values()].filter((c) => c.state.arrested);
    const dead = out.filter((c) => c.state.dead).map((c) => c.state.name);
    const arrested = out.filter((c) => !c.state.dead).map((c) => c.state.name);
    // game over (si perde tutto) solo se sono stati presi TUTTI e la cassa non copre la cauzione; se no si paga
    // quello che c'è e si va avanti
    const purse = this.gang.money + earned;
    const gameOver = allOut && arrested.length * BAIL > purse;
    const bail = Math.min(purse, arrested.length * BAIL);
    const night = this.gang.nights + 1;
    // i funerali li paga la cassa finché ce n'è: non sciolgono la banda
    const funerals = Math.min(purse - bail, dead.length * FUNERAL);
    // la macchina rimasta di là dal lago: lo Zio Tolea la riporta, per quello che c'è in cassa
    const tow =
      !gameOver && this.car.pos[0] > NAVI_SHORE_X
        ? Math.min(purse - bail - funerals, TOW_PRICE)
        : undefined;
    const total = purse - bail - funerals - (tow ?? 0);
    const rankWas = rankOf(this.gang);
    if (gameOver) {
      // nessuno paga la cauzione: la banda si scioglie e si ricomincia da zero
      // con la banda se ne vanno anche gli achievement e i conti per prenderli (deciso da Phil, 15 dicembre)
      resetGang(this.gang);
      for (const c of this.clients.values()) c.state.outfit = undefined;
    } else {
      this.gang.earned = (this.gang.earned ?? 0) + earned;
      this.gang.money = total;
      delete this.gang.bridge;
      this.gang.nights = night;
      // i palazzi rapinati restano in allarme per due notti; il ricettatore dimentica a metà ogni notte
      const hot: Record<string, number> = {};
      for (const [b, n] of Object.entries(this.gang.hot ?? {})) if (n > 1) hot[b] = n - 1;
      for (const d of this.world.openDoors) if (APT_ID.test(d)) hot[buildingOf(d)] = 2;
      this.gang.hot = hot;
      // i sigilli: prima cala chi c'era, poi si aggiungono le case coi morti di stanotte (tre notti piene)
      const sealed: Record<string, number> = {};
      for (const [a, n] of Object.entries(this.gang.sealed ?? {})) if (n > 1) sealed[a] = n - 1;
      for (const [a, m] of Object.entries(this.world.rmode))
        if (m.mode === 'morto') sealed[aptOfKey(a)] = SEAL_NIGHTS;
      this.gang.sealed = sealed;
      const market: Partial<Record<ItemKind, number>> = {};
      for (const [k, n] of Object.entries(this.gang.market ?? {}) as [ItemKind, number][])
        if (n / 2 >= 0.5) market[k] = n / 2;
      for (const [k, n] of Object.entries(this.soldTonight) as [ItemKind, number][])
        market[k] = (market[k] ?? 0) + n;
      this.gang.market = market;
    }
    if (!gameOver) this.nightTrophies(earned, arrested.length);
    saveGangs();
    this.lastNight = {
      at: Date.now(),
      night,
      stashed: this.stashedBy,
      lost,
      earned,
      arrested,
      dead,
      funerals: gameOver ? 0 : funerals,
      promoted: !gameOver && rankOf(this.gang) > rankWas ? rankOf(this.gang) : undefined,
      bail: gameOver ? 0 : bail,
      tow,
      allOut,
      gameOver,
    };
    this.backToDay();
  }

  /** è giorno: tutti fuori di cella, la macchina e il motorino a casa */
  private backToDay() {
    this.npcs = [];
    this.phase = 'lobby';
    this.heistRoles = {};
    this.openBank();
    this.office.reset();
    this.dayStart = Date.now();
    this.emptyCar();
    this.car.pos = lower(CAR_HOME.pos, this.gang.getaway?.on ? GETAWAY_CAR.sink : 0);
    this.car.rot = [...CAR_HOME.rot];
    this.moped = Room.mopedHome();
    // all'alba si esce tutti (cauzione pagata) e si ricomincia dal garage
    for (const c of this.clients.values()) {
      c.state.carry = null;
      c.state.lift = undefined;
      c.state.held = undefined;
      c.state.arrested = c.state.dead = c.state.down = false;
    }
    this.broadcastLobby();
  }

  private setItem(item: string, state: ItemState, by: string) {
    this.world.items[item] = state;
    if (state.at === 'held') this.lastHolder.set(item, state.by);
    this.broadcast({ t: 'item', item, state, by });
    if (item === SAMOVAR_ITEM)
      this.heist?.samovarAt(state.at, state.at === 'world' && inBase(state.pos));
  }

  private freeRole(): Role | null {
    const taken = new Set([...this.clients.values()].map((c) => c.state.role));
    return ROLES.find((r) => !taken.has(r)) ?? null;
  }

  private lobby(): LobbyState {
    return {
      phase: this.phase,
      hostId: this.hostId,
      seed: CITY_SEED,
      players: [...this.clients.values()].map((c) => ({
        id: c.state.id,
        name: c.state.name,
        role: c.state.role,
        ready: c.ready,
      })),
      gang: this.gang,
      // nel colpo il tempo è fermo, in piena notte
      nightElapsed:
        this.phase !== 'night'
          ? 0
          : this.heist
            ? NIGHT_REAL_MS * 0.35
            : Date.now() - this.nightStart,
      dayElapsed: this.phase === 'lobby' ? Date.now() - this.dayStart : 0,
      lastNight: this.lastNight,
      heistRoles: this.heistRoles,
    };
  }

  private toast(text: Txt) {
    this.broadcast({ t: 'toast', text });
  }

  private broadcast(msg: ServerMessage) {
    const data = JSON.stringify(msg);
    for (const c of this.clients.values()) if (c.ws.readyState === c.ws.OPEN) c.ws.send(data);
  }

  private broadcastLobby() {
    this.broadcast({ t: 'lobby', lobby: this.lobby() });
  }

  private tick() {
    const now = Date.now();
    const dt = (now - this.lastTick) / 1000;
    this.lastTick = now;
    if (this.car.tape) this.car.tape.t = (now - this.tapeAt) / 1000;
    this.garage.tick(dt);
    this.office.tick(now);
    if (this.phase !== 'night') {
      // di giorno la banca si muove solo se c'è qualcuno dentro
      const bank = [...this.clients.values()].some((c) => inBank(c.state.pos));
      if (bank) this.heist?.tick(now);
      // di giorno si gira insieme: servono solo le posizioni
      this.broadcast({
        t: 'snapshot',
        players: [...this.clients.values()].map((c) => c.state),
        npcs: [],
        alarm: 0,
        car: this.car,
        moped: this.moped,
        garage: this.garage.state,
        office: this.office.state,
        bank: bank ? this.heist?.net : undefined,
        now,
      });
      return;
    }
    if (this.heist) {
      this.heistTick(now);
      // può essere appena finito
      if (!this.heist || this.world.heist !== this.heist.state) return;
      this.broadcast({
        t: 'snapshot',
        players: [...this.clients.values()].map((c) => c.state),
        npcs: this.npcs,
        alarm: 0,
        car: this.car,
        moped: this.moped,
        sidecar: this.sidecar,
        garage: this.garage.state,
        office: this.office.state,
        bank: this.heist.net,
        now,
      });
      return;
    }
    if (now - this.nightStart >= NIGHT_REAL_MS) return this.finishNight();
    this.alarm = Math.max(0, this.alarm - ALARM_DECAY * dt);
    if (this.phase === 'night') this.alarmPeak = Math.max(this.alarmPeak, this.alarm);
    // chi si era girato nel letto, se torna il silenzio, si riaddormenta
    for (const [apt, t] of this.rUntil) if (now >= t.until) this.modeTimeout(apt, now);
    // i bambini che piangono fanno rumore, ogni mezzo secondo come i giocatori
    for (const [key, k] of this.cries) {
      if (now >= k.until || this.world.bodies[key]?.gone) {
        this.cries.delete(key);
        continue;
      }
      k.acc += dt;
      if (k.acc < 0.5) continue;
      k.acc -= 0.5;
      if (CRY_NOISE / 2 > ALARM_DEAF) this.raise(CRY_NOISE / 2 - ALARM_DEAF);
      this.lastNoise = k.pos;
      if (this.clients.has(k.by)) this.disturb(k.by, k.apt, CRY_WAKE / 2);
    }
    for (const [key, until] of this.bUntil)
      if (now >= until) {
        // si rialza; il cane, offeso, ricomincia ad abbaiare
        this.bUntil.delete(key);
        const at = this.world.bodies[key]?.pos;
        this.setBody(key, null, '');
        if (key.startsWith('cane:')) {
          this.raise(TRAP_LOUD.cane * 0.5);
          if (at) this.lastNoise = at;
        }
      }
    // un compagno non si tiene in braccio per sempre
    for (const c of this.clients.values())
      if (
        c.state.lift?.body.startsWith('compagno:') &&
        now - (this.liftAt.get(c.state.id) ?? now) > 12000
      )
        this.dropLift(c.state.id);
    // villette: quelli chiamati dagli altri si svegliano
    for (const [k, at] of this.chain)
      if (now >= at) {
        this.chain.delete(k);
        if (['a-terra', 'morto', 'in-braccio', 'legato'].includes(this.world.rmode[k]?.mode ?? ''))
          continue;
        this.wake.set(k, 1);
        this.setResident(k, 2, '', this.lastNoise, true);
      }
    for (const [apt, w] of this.wake) {
      if (this.world.residents[apt] === 2) continue;
      if (this.world.rmode[apt]) continue; // in giro per casa: non si riaddormenta finché non torna a letto
      const n = Math.max(0, w - WAKE_DECAY * dt);
      this.wake.set(apt, n);
      if (this.world.residents[apt] === 1 && n < WAKE_STIR * 0.5)
        this.setResident(apt, 0, '', this.lastNoise);
    }
    // la portinaia ha finito di comporre il numero
    for (const p of this.porters.values()) {
      if (!p.at || now < p.at) continue;
      p.at = 0;
      if (this.calls - this.backups >= 3) continue;
      this.lastCall = now;
      this.broadcast({ t: 'call', pos: p.pos, id: `m${this.calls++}` });
      if (this.clients.has(p.by)) this.broadcast({ t: 'blame', by: p.by, what: 'milizia' });
    }
    // il miliziano della festa, finalmente, chiama i colleghi
    if (this.partyCall && now >= this.partyCall) {
      this.partyCall = 0;
      if (this.calls - this.backups < 3) {
        this.lastCall = now;
        this.broadcast({ t: 'call', pos: this.lastNoise, id: `m${this.calls++}` });
        const by = this.world.partyCaos;
        if (by && this.clients.has(by)) this.broadcast({ t: 'blame', by, what: 'milizia' });
      }
    }
    if (this.alarm >= ALARM_SHOUT && now - this.lastShout > 12000) {
      this.lastShout = now;
      this.broadcast({ t: 'shout', pos: this.lastNoise });
    }
    if (this.jobs) {
      this.jobs.tick(now, Math.min(0.5, (now - this.jobsAt) / 1000));
      this.jobsAt = now;
    }
    this.backup(now);
    if (this.alarm >= ALARM_CALL && now - this.lastCall > 60000 && this.calls - this.backups < 3) {
      this.lastCall = now;
      this.alarm -= 25;
      this.broadcast({ t: 'call', pos: this.lastNoise, id: `m${this.calls++}` });
      const guilty = this.guiltiest();
      if (guilty) this.broadcast({ t: 'blame', by: guilty, what: 'milizia' });
    }
    this.broadcast({
      t: 'snapshot',
      players: [...this.clients.values()].map((c) => c.state),
      npcs: this.npcs,
      alarm: Math.round(this.alarm),
      car: this.car,
      moped: this.moped,
      sidecar: this.sidecar,
      ...(this.jobs?.rides.length ? { rides: this.jobs.rides } : {}),
      garage: this.garage.state,
      office: this.office.state,
      now,
    });
  }
}

/** nelle villette chi si sveglia sveglia gli altri: dopo quanto (ms), e quanto dopo l'uno dall'altro [proposta] */
const CHAIN_MS = 3000;
const CHAIN_STEP_MS = 1500;
/** la rissa alla festa: quanto sale subito l'allarme, e dopo quanto chiama il miliziano invitato [proposta] */
const PARTY_RAISE = 20;
/** quanti invitati ci sono alla festa, al massimo (client/src/game/party.ts) */
const PARTY_GUESTS = 40;
/** quanto ci mette la portinaia a fare il numero della milizia [proposta] */
const PORTER_PHONE_MS = 9000;
const PARTY_CALL_MS = 45000;
// quanto durano gli stati degli abitanti (ms) [proposta]
const RES_SEARCH_MS = 20000;
const RES_CHASE_MS = 7000;
/**
 * l'abitante armato: quanto prende la mira prima di sparare (ms; il client conta lo stesso, ARMED_AIM_S in
 * npc/residents.ts), quanto aspetta in più la risposta di chi è mirato, quanti colpi spara prima di andare a cercare
 */
const RES_AIM_MS = 1600;
/** il nonno del capanno: quanti colpi ha la doppietta [proposta] */
const GUARD_SHOTS = 2;
const RES_AIM_GRACE_MS = 1500;
const RES_SHOTS = 3;
/** quanto alza l'allarme il suo sparo (come la pistola della banda, poco meno) */
const RES_SHOT_ALARM = 30;
const RES_PHONE_MS = 16000;
const RES_HANDS_MS = 2500;
/** steso con una botta in testa: dorme un po' di più */
const RES_KO_MS = 45000;
/** quanto alza la barra dei vicini ogni trappola (chiamano a ALARM_CALL, 60) [proposta] */
const TRAP_LOUD: Record<TrapKind, number> = {
  bottiglie: 24,
  barattoli: 28,
  parquet: 6,
  topi: 14,
  cane: 26,
  vetri: 10,
  corrente: 14,
  tagliola: 20,
  mina: 60,
};

export const isVec = (v: unknown): v is Vec3 =>
  Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

export function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}
