import { type Client, lower, send, isVec, RES_SHOT_ALARM, TRAP_LOUD } from './room/kit.js';
import {
  type Phase,
  type GangState,
  type NightSummary,
  type WorldState,
  type CarState,
  CAR_HOME,
  CAR_SEATS,
  type NpcState,
  OFFICE_APT,
  GETAWAY_CAR,
  TICK_RATE,
  gangSeed,
  CITY_SEED,
  partyVilla,
  type PlayerState,
  MAX_PLAYERS,
  T,
  L,
  HEIST_ROLES,
  AWAY_MS,
  type Role,
  ROLES,
  sidecarVilla,
  type Vec3,
  type ServerMessage,
  type OfficeAction,
  SHOT_ECHO_MS,
  inBase,
  type LobbyState,
  NIGHT_REAL_MS,
  type Txt,
  inBank,
  ALARM_DECAY,
  ALARM_DEAF,
  WAKE_DECAY,
  WAKE_STIR,
  ALARM_SHOUT,
  ALARM_CALL,
} from '@game/shared';
import { Garage } from './garage.js';
import { Office } from './office.js';
import { Market } from './market.js';
import { HeistRun } from './heist.js';
import { loadGang, saveGangs } from './gangs.js';
import { type GameSocket as WebSocket } from './socket.js';
import { randomUUID } from 'node:crypto';
import { mopedHome } from './room/bikes.js';
import { Driving } from './room/driving.js';
import { Bikes } from './room/bikes.js';
import { Elevator } from './room/elevator.js';
import { Loot } from './room/loot.js';
import { Homes } from './room/homes.js';
import { Alarm } from './room/alarm.js';
import { Residents } from './room/residents.js';
import { Quarter } from './room/quarter.js';
import { Bodies } from './room/bodies.js';
import { Guns } from './room/guns.js';
import { BankJob } from './room/job.js';
import { Shops } from './room/shops.js';
import { Trophies } from './room/trophies.js';
import { Dawn } from './room/dawn.js';

const CRY_NOISE = 2.4;
const CRY_WAKE = 1.2;
/**
 * Una stanza per istanza dell'Activity (discordSdk.instanceId), legata alla banda del server Discord.
 * Fase "lobby": ruoli (unici), pronti, acquisti; l'host avvia la notte.
 * Fase "night": il server tiene porte aperte e posizione del bottino; all'alba vende e torna alla lobby.
 */
/** quanti agenti in giro al massimo, coi rinforzi e quelli stesi */
const NPCS_MAX = 40;

export class Room {
  readonly driving = new Driving(this);
  readonly bikes = new Bikes(this);
  readonly elevator = new Elevator(this);
  readonly loot = new Loot(this);
  readonly homes = new Homes(this);
  readonly alarm = new Alarm(this);
  readonly residents = new Residents(this);
  readonly quarter = new Quarter(this);
  readonly bodies = new Bodies(this);
  readonly guns = new Guns(this);
  readonly job = new BankJob(this);
  readonly shops = new Shops(this);
  readonly trophies = new Trophies(this);
  readonly dawn = new Dawn(this);
  clients = new Map<string, Client>();
  private timer: NodeJS.Timeout;
  phase: Phase = 'lobby';
  hostId: string | null = null;
  gang: GangState;
  private nightStart = 0;
  private dayStart = Date.now();
  lastNight: NightSummary | null = null;
  world: WorldState;
  /** id giocatore -> nome, per il resoconto anche di chi è uscito */
  names = new Map<string, string>();
  /** la macchina della banda: la muove chi guida, qui solo i posti e l'ultima posizione */
  car: CarState = {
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
  /** ponte, saracinesca, luce e radio: le regole stanno in garage.ts */
  readonly garage: Garage;
  /** l'ufficio NAVI di giorno: allarme, telefonate, guardie (office.ts) */
  readonly office: Office;
  /** il minimarket Sputnik: le regole stanno in market.ts */
  readonly market: Market;
  /** il colpo in banca di stanotte; di giorno, la stessa banca aperta ai clienti (heist.ts) */
  heist: HeistRun | null = null;
  npcs: NpcState[] = [];
  private lastTick = Date.now();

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
    this.job.openBank();
    this.timer = setInterval(() => this.tick(), 1000 / TICK_RATE);
  }

  private freshWorld(): WorldState {
    this.residents.wake.clear();
    this.residents.chain.clear();
    this.quarter.partyCall = 0;
    this.loot.sunk.clear();
    this.quarter.porters.clear();
    this.quarter.guards.clear();
    this.guns.shots.clear();
    this.residents.fakeGun.clear();
    this.quarter.naps.clear();
    this.quarter.cries.clear();
    this.residents.rUntil.clear();
    this.bodies.bUntil.clear();
    this.bodies.authors.clear();
    this.bodies.liftAt.clear();
    this.loot.soldTonight = {};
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
    send(ws, { t: 'elevator', elevator: this.elevator.now() });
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
    send(ws, { t: 'elevator', elevator: this.elevator.now() });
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
    this.bodies.dropLift(userId);
    this.driving.unseat(userId);
    this.bikes.offMoped(userId);
    this.bikes.offSidecar(userId);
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
    this.bodies.dropLift(userId);
    if (this.phase === 'night') this.heist?.leave(userId);
    this.driving.unseat(userId);
    this.bikes.offMoped(userId);
    this.bikes.offSidecar(userId);
    for (const [id, s] of Object.entries(this.world.items)) {
      if (s.at === 'held' && s.by === userId)
        this.loot.set(id, { at: 'world', pos: c.state.pos }, userId);
    }
  }

  private depart(userId: string) {
    if (!this.clients.has(userId)) return;
    this.letGo(userId);
    this.clients.delete(userId);
    delete this.job.roles[userId];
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
    if (role !== 'fred') this.bikes.offMoped(userId);
    c.ready = false;
    this.broadcastLobby();
  }

  setReady(userId: string, ready: boolean) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby' || (ready && !c.state.role)) return;
    c.ready = ready;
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
  startNight() {
    const all = [...this.clients.values()];
    this.heist = null;
    this.phase = 'night';
    this.nightStart = Date.now();
    this.office.reset();
    this.emptyCar();
    this.world = this.freshWorld();
    const sc = sidecarVilla(this.world.lootSeed);
    this.bikes.sidecar = sc ? { apt: sc, speed: 0, throttle: 0, steer: 0, rider: null } : null;
    this.job.setups = this.job.newSetups();
    this.job.setupsAt = this.nightStart;
    this.loot.stashedBy = [];
    this.loot.lastHolder.clear();
    for (const c of all) {
      c.ready = false;
      c.state.carry = null;
      c.state.lift = undefined;
      c.state.held = undefined;
      c.state.arrested = c.state.dead = c.state.down = false;
    }
    this.alarm.level = 0;
    this.alarm.peak = 0;
    this.alarm.blames.clear();
    this.alarm.guilt.clear();
    this.bodies.kidFrom.clear();
    this.bodies.dogFrom.clear();
    this.residents.aimStart.clear();
    this.residents.resShots.clear();
    this.alarm.shotUntil = 0;
    this.alarm.calls = 0;
    this.alarm.backups = 0;
    this.alarm.chase = { sent: 0, at: 0, seen: 0 };
    this.npcs = [];
    this.alarm.lastCall = this.alarm.lastShout = 0;
  }

  setNpcs(userId: string, npcs: NpcState[]) {
    if (userId !== this.hostId || this.phase !== 'night' || !Array.isArray(npcs)) return;
    // nella fuga dalla banca le volanti sono di più, e chi è steso resta lì
    this.npcs = npcs.slice(0, NPCS_MAX);
  }

  userOfKey(key: string) {
    for (const [id, c] of this.clients) if (c.key === key) return id;
    return null;
  }

  /** a ogni cambio di fase si riparte tutti dal garage: la macchina si svuota (all'alba torna anche a casa) */
  private emptyCar() {
    this.garage.reset();
    this.car.seats.fill(null);
    this.bikes.moped.rider = null;
    Object.assign(this.bikes.moped, { speed: 0, throttle: 0, steer: 0, horn: false });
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

  /** di giorno, nell'ufficio: preso dalla milizia o colpito da una guardia. Niente cella: alla base, e la banda paga */
  private officeOut(id: string, why: 'preso' | 'sparato', fine: number) {
    const c = this.clients.get(id);
    if (!c) return;
    // di notte una guardia ti ha sparato: come l'abitante armato, sei fuori per stanotte e lo sparo si sente
    if (this.phase === 'night') {
      this.alarm.level = Math.min(100, this.alarm.level + RES_SHOT_ALARM);
      this.alarm.shotUntil = Date.now() + SHOT_ECHO_MS;
      this.alarm.lastNoise = c.state.pos;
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
  takeOut(id: string, by: string, dead: boolean) {
    const c = this.clients.get(id);
    // a chi è caduta la linea non si fa niente finché non torna
    if (!c || c.away || c.state.arrested) return;
    this.bodies.dropLift(id);
    if (this.phase === 'night') this.heist?.lost(id);
    c.state.arrested = true;
    c.state.dead = dead;
    c.state.carry = null;
    c.state.held = undefined;
    this.driving.unseat(id);
    this.bikes.offMoped(id);
    this.bikes.offSidecar(id);
    // la refurtiva cade a terra dove l'hanno preso
    for (const [item, s] of Object.entries(this.world.items))
      if (s.at === 'held' && s.by === id)
        this.loot.set(item, { at: 'world', pos: c.state.pos }, id);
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
        this.dawn.finish(true);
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
    this.dawn.finish();
  }

  /** è giorno: tutti fuori di cella, la macchina e il motorino a casa */
  backToDay() {
    this.npcs = [];
    this.phase = 'lobby';
    this.job.roles = {};
    this.job.openBank();
    this.office.reset();
    this.dayStart = Date.now();
    this.emptyCar();
    this.car.pos = lower(CAR_HOME.pos, this.gang.getaway?.on ? GETAWAY_CAR.sink : 0);
    this.car.rot = [...CAR_HOME.rot];
    this.bikes.moped = mopedHome();
    // all'alba si esce tutti (cauzione pagata) e si ricomincia dal garage
    for (const c of this.clients.values()) {
      c.state.carry = null;
      c.state.lift = undefined;
      c.state.held = undefined;
      c.state.arrested = c.state.dead = c.state.down = false;
    }
    this.broadcastLobby();
  }

  freeRole(): Role | null {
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
      heistRoles: this.job.roles,
    };
  }

  toast(text: Txt) {
    this.broadcast({ t: 'toast', text });
  }

  broadcast(msg: ServerMessage) {
    const data = JSON.stringify(msg);
    for (const c of this.clients.values()) if (c.ws.readyState === c.ws.OPEN) c.ws.send(data);
  }

  broadcastLobby() {
    this.broadcast({ t: 'lobby', lobby: this.lobby() });
  }

  private tick() {
    const now = Date.now();
    const dt = (now - this.lastTick) / 1000;
    this.lastTick = now;
    if (this.car.tape) this.car.tape.t = (now - this.driving.tapeAt) / 1000;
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
        moped: this.bikes.moped,
        garage: this.garage.state,
        office: this.office.state,
        bank: bank ? this.heist?.net : undefined,
        now,
      });
      return;
    }
    if (this.heist) {
      this.job.tick(now);
      // può essere appena finito
      if (!this.heist || this.world.heist !== this.heist.state) return;
      this.broadcast({
        t: 'snapshot',
        players: [...this.clients.values()].map((c) => c.state),
        npcs: this.npcs,
        alarm: 0,
        car: this.car,
        moped: this.bikes.moped,
        sidecar: this.bikes.sidecar,
        garage: this.garage.state,
        office: this.office.state,
        bank: this.heist.net,
        now,
      });
      return;
    }
    if (now - this.nightStart >= NIGHT_REAL_MS) return this.dawn.finish();
    this.alarm.level = Math.max(0, this.alarm.level - ALARM_DECAY * dt);
    if (this.phase === 'night') this.alarm.peak = Math.max(this.alarm.peak, this.alarm.level);
    // chi si era girato nel letto, se torna il silenzio, si riaddormenta
    for (const [apt, t] of this.residents.rUntil)
      if (now >= t.until) this.residents.modeTimeout(apt, now);
    // i bambini che piangono fanno rumore, ogni mezzo secondo come i giocatori
    for (const [key, k] of this.quarter.cries) {
      if (now >= k.until || this.world.bodies[key]?.gone) {
        this.quarter.cries.delete(key);
        continue;
      }
      k.acc += dt;
      if (k.acc < 0.5) continue;
      k.acc -= 0.5;
      if (CRY_NOISE / 2 > ALARM_DEAF) this.alarm.raise(CRY_NOISE / 2 - ALARM_DEAF);
      this.alarm.lastNoise = k.pos;
      if (this.clients.has(k.by)) this.residents.disturb(k.by, k.apt, CRY_WAKE / 2);
    }
    for (const [key, until] of this.bodies.bUntil)
      if (now >= until) {
        // si rialza; il cane, offeso, ricomincia ad abbaiare
        this.bodies.bUntil.delete(key);
        const at = this.world.bodies[key]?.pos;
        this.bodies.set(key, null, '');
        if (key.startsWith('cane:')) {
          this.alarm.raise(TRAP_LOUD.cane * 0.5);
          if (at) this.alarm.lastNoise = at;
        }
      }
    // un compagno non si tiene in braccio per sempre
    for (const c of this.clients.values())
      if (
        c.state.lift?.body.startsWith('compagno:') &&
        now - (this.bodies.liftAt.get(c.state.id) ?? now) > 12000
      )
        this.bodies.dropLift(c.state.id);
    // villette: quelli chiamati dagli altri si svegliano
    for (const [k, at] of this.residents.chain)
      if (now >= at) {
        this.residents.chain.delete(k);
        if (['a-terra', 'morto', 'in-braccio', 'legato'].includes(this.world.rmode[k]?.mode ?? ''))
          continue;
        this.residents.wake.set(k, 1);
        this.residents.setLevel(k, 2, '', this.alarm.lastNoise, true);
      }
    for (const [apt, w] of this.residents.wake) {
      if (this.world.residents[apt] === 2) continue;
      if (this.world.rmode[apt]) continue; // in giro per casa: non si riaddormenta finché non torna a letto
      const n = Math.max(0, w - WAKE_DECAY * dt);
      this.residents.wake.set(apt, n);
      if (this.world.residents[apt] === 1 && n < WAKE_STIR * 0.5)
        this.residents.setLevel(apt, 0, '', this.alarm.lastNoise);
    }
    // la portinaia ha finito di comporre il numero
    for (const p of this.quarter.porters.values()) {
      if (!p.at || now < p.at) continue;
      p.at = 0;
      if (this.alarm.calls - this.alarm.backups >= 3) continue;
      this.alarm.lastCall = now;
      this.broadcast({ t: 'call', pos: p.pos, id: `m${this.alarm.calls++}` });
      if (this.clients.has(p.by)) this.broadcast({ t: 'blame', by: p.by, what: 'milizia' });
    }
    // il miliziano della festa, finalmente, chiama i colleghi
    if (this.quarter.partyCall && now >= this.quarter.partyCall) {
      this.quarter.partyCall = 0;
      if (this.alarm.calls - this.alarm.backups < 3) {
        this.alarm.lastCall = now;
        this.broadcast({ t: 'call', pos: this.alarm.lastNoise, id: `m${this.alarm.calls++}` });
        const by = this.world.partyCaos;
        if (by && this.clients.has(by)) this.broadcast({ t: 'blame', by, what: 'milizia' });
      }
    }
    if (this.alarm.level >= ALARM_SHOUT && now - this.alarm.lastShout > 12000) {
      this.alarm.lastShout = now;
      this.broadcast({ t: 'shout', pos: this.alarm.lastNoise });
    }
    if (this.job.setups) {
      this.job.setups.tick(now, Math.min(0.5, (now - this.job.setupsAt) / 1000));
      this.job.setupsAt = now;
    }
    this.alarm.backup(now);
    if (
      this.alarm.level >= ALARM_CALL &&
      now - this.alarm.lastCall > 60000 &&
      this.alarm.calls - this.alarm.backups < 3
    ) {
      this.alarm.lastCall = now;
      this.alarm.level -= 25;
      this.broadcast({ t: 'call', pos: this.alarm.lastNoise, id: `m${this.alarm.calls++}` });
      const guilty = this.alarm.guiltiest();
      if (guilty) this.broadcast({ t: 'blame', by: guilty, what: 'milizia' });
    }
    this.broadcast({
      t: 'snapshot',
      players: [...this.clients.values()].map((c) => c.state),
      npcs: this.npcs,
      alarm: Math.round(this.alarm.level),
      car: this.car,
      moped: this.bikes.moped,
      sidecar: this.bikes.sidecar,
      ...(this.job.setups?.rides.length ? { rides: this.job.setups.rides } : {}),
      garage: this.garage.state,
      office: this.office.state,
      now,
    });
  }
}
