import { type Client, lower, send, isVec, RES_SHOT_ALARM } from './room/kit.js';
import {
  type Phase,
  type GameInfo,
  type GangState,
  type NightSummary,
  type WorldState,
  type CarState,
  CAR_HOME,
  CAR_SEATS,
  CAR_SINK,
  carKind,
  type CarKind,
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
  inBase,
  CARTOON,
  garageOf,
  type LobbyState,
  NIGHT_REAL_MS,
  type Txt,
  inBank,
  newTable,
} from '@game/shared';
import { Garage, fitSeats } from './garage.js';
import { Office } from './office.js';
import { Market } from './market.js';
import { HeistRun } from './heist.js';
import { hold, loadGang, ownerOf, release, resetGang, saveGangs } from './gangs.js';
import { Saves } from './room/saves.js';
import { type GameSocket as WebSocket } from './socket.js';
import { randomUUID } from 'node:crypto';
import { mopedHome } from './room/bikes.js';
import { Driving } from './room/driving.js';
import { Van } from './room/van.js';
import { Bikes } from './room/bikes.js';
import { Elevator } from './room/elevator.js';
import { Loot } from './room/loot.js';
import { Homes } from './room/homes.js';
import { Alarm } from './room/alarm.js';
import { Residents } from './room/residents.js';
import { Harbour } from './room/harbour.js';
import { Quarter } from './room/quarter.js';
import { Bodies } from './room/bodies.js';
import { Guns } from './room/guns.js';
import { BankJob } from './room/job.js';
import { Shops } from './room/shops.js';
import { Trophies } from './room/trophies.js';
import { Dawn } from './room/dawn.js';
import { Trunk } from './room/trunk.js';
import { Depot } from './room/depot.js';
import { Quota } from './room/quota.js';
import { Visit } from './room/visit.js';
import { Dev } from './room/dev.js';

/** quanti agenti in giro al massimo, coi rinforzi e quelli stesi */
const NPCS_MAX = 40;

/**
 * Una stanza per istanza dell'Activity (discordSdk.instanceId), legata alla banda del server Discord.
 * Fase "lobby": ruoli (unici), pronti, acquisti; l'host avvia la notte.
 * Fase "night": il server tiene porte aperte e posizione del bottino; all'alba vende e torna alla lobby.
 * Qui ci sono chi è collegato, le fasi e il giro del server; le regole stanno nei pezzi di room/, uno per argomento.
 */
export class Room {
  readonly driving = new Driving(this);
  readonly bikes = new Bikes(this);
  readonly van = new Van(this);
  readonly elevator = new Elevator(this);
  readonly loot = new Loot(this);
  readonly homes = new Homes(this);
  readonly alarm = new Alarm(this);
  readonly residents = new Residents(this);
  readonly quarter = new Quarter(this);
  readonly harbour = new Harbour(this);
  readonly bodies = new Bodies(this);
  readonly guns = new Guns(this);
  readonly job = new BankJob(this);
  readonly shops = new Shops(this);
  readonly trophies = new Trophies(this);
  readonly dawn = new Dawn(this);
  readonly trunk = new Trunk(this);
  readonly depot = new Depot(this);
  readonly quota = new Quota(this);
  readonly visit = new Visit(this);
  readonly dev = new Dev(this);
  readonly saves = new Saves(this);
  clients = new Map<string, Client>();
  private timer: NodeJS.Timeout;
  phase: Phase = 'lobby';
  hostId: string | null = null;
  gang: GangState;
  nightStart = 0;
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
    /** il salvataggio su cui si gioca: di chi ha aperto la partita (gangs.ts) */
    public saveKey: string,
    private onEmpty: () => void,
  ) {
    this.gang = loadGang(saveKey);
    // la banda cambia, se il capo carica un altro salvataggio: chi la usa la chiede ogni volta
    const now = () => this.gang;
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
    this.car.pos = lower(CAR_HOME.pos, CAR_SINK[this.vehicle]);
    fitSeats(this.car, this.vehicle);
    this.garage = new Garage({
      car: this.car,
      get gang() {
        return now();
      },
      isDay: () => this.phase === 'lobby',
      people: () => [...this.clients.values()].map((c) => c.state.pos),
      loaded: () => this.trunk.items().length > 0,
      toast: (text) => this.toast(text),
      gangChanged: () => {
        saveGangs();
        if (this.phase === 'lobby') this.bikes.checkOwn();
        this.broadcastLobby();
      },
      table: {
        get gang() {
          return now();
        },
        who: (id) => this.clients.get(id)?.state,
        tell: (m) => this.broadcast(m),
        won: (id) => this.trophies.give('biliardo', id),
      },
    });
    this.market = new Market({
      get gang() {
        return now();
      },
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
    this.van.reset();
    this.bikes.resetOwn();
    this.job.openBank();
    this.timer = setInterval(() => this.tick(), 1000 / TICK_RATE);
  }

  /** il mezzo su cui si sale adesso: quello scelto in officina, o nel colpo l'auto rubata */
  get vehicle(): CarKind {
    return this.phase === 'night' && this.heist ? 'fuga' : carKind(this.gang);
  }

  private freshWorld(): WorldState {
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
    this.ownerBack(user.id, user.name);
    if (this.phase === 'night' && this.heist && !this.heist.state.men[user.id]) {
      // a missione cominciata si prende il ruolo del colpo che manca
      const taken = Object.values(this.heist.state.men).map((m) => m.role);
      this.heist.join(user.id, HEIST_ROLES.find((r) => !taken.includes(r)) ?? 'armato');
    }
    send(ws, {
      t: 'welcome',
      selfId: user.id,
      key,
      room: this.id,
      lobby: this.lobby(),
      world: this.world,
    });
    // l'ascensore del palazzo 19: dov'è adesso, per chi arriva
    send(ws, { t: 'elevator', elevator: this.elevator.now() });
    send(ws, this.garage.billiards.news);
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
    this.ownerBack(id, name);
    send(ws, {
      t: 'welcome',
      selfId: id,
      key: c.key,
      room: this.id,
      lobby: this.lobby(),
      world: this.world,
    });
    send(ws, { t: 'elevator', elevator: this.elevator.now() });
    send(ws, this.garage.billiards.news);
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
    this.offRides(userId);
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

  /** è entrato quello del salvataggio: è lui il capo, anche se nel frattempo comandava un altro */
  private ownerBack(id: string, name: string) {
    if (id !== ownerOf(this.saveKey).owner) return;
    this.hostId = id;
    this.gang.save = { at: Date.now(), room: this.id, name };
    saveGangs();
  }

  /** nessuno è riuscito a entrare: la stanza appena aperta si chiude */
  closeIfEmpty() {
    if (this.clients.size) return;
    clearInterval(this.timer);
    this.onEmpty();
  }

  /** quello del salvataggio non c'è (o gli è caduta la linea): il suo nome */
  private get missingOwner() {
    const { owner } = ownerOf(this.saveKey);
    const c = this.clients.get(owner);
    return c && !c.away ? undefined : (this.gang.save?.name ?? '?');
  }

  /** la prossima notte si fa con lui (Phil, 31 dicembre): intanto si aspetta in garage, o si esce */
  waitsForOwner(userId: string) {
    const name = this.missingOwner;
    if (name === undefined) return false;
    this.refuse(this.clients.get(userId)!, () =>
      L(
        `La partita è di ${name}: per la prossima notte si aspetta che rientri.`,
        `This is ${name}’s game: the next night waits until they’re back.`,
        `La partida es de ${name}: para la próxima noche hay que esperar a que vuelva.`,
      ),
    );
    return true;
  }

  /** come si vede dalla porta (game.ts) */
  info(): GameInfo {
    const { owner } = ownerOf(this.saveKey);
    return {
      id: this.id,
      owner: { id: owner, name: this.gang.save?.name ?? this.names.get(owner) ?? '?' },
      players: [...this.clients.values()].map(({ state: { id, name } }) => ({ id, name })),
      phase: this.phase,
      nights: this.gang.nights,
    };
  }

  /** il capo ha caricato un altro dei suoi salvataggi: si riparte da lì, di giorno, tutti quanti */
  load(key: string) {
    release(this.saveKey);
    hold(key);
    this.saveKey = key;
    this.gang = loadGang(key);
    const { owner } = ownerOf(key);
    this.ownerBack(owner, this.names.get(owner) ?? '');
    this.lastNight = null;
    for (const [id, c] of this.clients) {
      c.ready = false;
      c.state.outfit = this.gang.outfits?.[id];
    }
    this.garage.state.deco = {};
    this.garage.state.tv = undefined;
    this.garage.billiards.table = newTable();
    this.broadcast(this.garage.billiards.news);
    this.world = this.freshWorld();
    this.broadcast({ t: 'world', world: this.world });
    this.backToDay();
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
    this.offRides(userId);
    this.loot.dropAll(userId, c.state.pos);
  }

  /** giù da qualunque mezzo */
  private offRides(userId: string) {
    this.driving.unseat(userId);
    this.bikes.offMoped(userId);
    this.bikes.offSidecar(userId);
  }

  private depart(userId: string) {
    if (!this.clients.has(userId)) return;
    this.letGo(userId);
    const { state } = this.clients.get(userId)!;
    const mine = ownerOf(this.saveKey).owner === userId;
    // l'ultimo se ne va di notte e il padrone non c'è: la notte finisce qui, e quello che è in base è suo
    if (
      this.clients.size === 1 &&
      !mine &&
      !state.arrested &&
      this.phase === 'night' &&
      !this.heist
    )
      this.dawn.finish();
    this.clients.delete(userId);
    delete this.job.roles[userId];
    if (this.clients.size === 0) {
      clearInterval(this.timer);
      this.onEmpty();
      return;
    }
    if (this.hostId === userId) this.newHost();
    if (mine) {
      const boss = this.names.get(this.hostId ?? '') ?? '';
      this.toast(
        T(() =>
          L(
            `${state.name} è uscito: comanda ${boss}. Finita la notte si salva tutto da lui, e per la prossima lo si aspetta.`,
            `${state.name} has left: ${boss} is in charge. When the night ends it’s all saved for them, and the next one waits for them.`,
            `${state.name} ha salido: manda ${boss}. Al acabar la noche todo se guarda en su partida, y para la próxima se le espera.`,
          ),
        ),
      );
    }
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
      return this.refuse(c, () => L('Ruolo già preso', 'Role already taken', 'Papel ya ocupado'));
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
    if (userId !== this.hostId || this.phase !== 'lobby' || this.waitsForOwner(userId)) return;
    const all = [...this.clients.values()];
    const ok = all.every((c) => c.state.role && (c.ready || c.state.id === userId));
    if (!ok)
      return this.refuse(this.clients.get(userId)!, () =>
        L(
          'Tutti devono scegliere un ruolo ed essere pronti',
          'Everyone has to pick a role and be ready',
          'Todos tienen que elegir un papel y estar listos',
        ),
      );
    if (this.quota.leave()) this.beginNight();
  }

  /** comincia una notte normale, e lo sanno tutti */
  beginNight() {
    this.startNight();
    this.broadcast({ t: 'world', world: this.world });
    this.broadcastLobby();
  }

  /** la notte comincia: tutto azzerato */
  startNight() {
    this.heist = null;
    this.phase = 'night';
    this.nightStart = Date.now();
    this.office.reset();
    this.emptyCar();
    for (const part of [
      this.residents,
      this.quarter,
      this.harbour,
      this.bodies,
      this.loot,
      this.guns,
      this.alarm,
    ])
      part.reset();
    this.world = this.freshWorld();
    const sc = sidecarVilla(this.world.lootSeed);
    this.bikes.sidecar = sc ? { apt: sc, speed: 0, throttle: 0, steer: 0, rider: null } : null;
    this.van.reset();
    this.bikes.resetOwn();
    this.job.setups = this.job.newSetups();
    this.job.setupsAt = this.nightStart;
    for (const c of this.clients.values()) c.ready = false;
    this.freshPlayers();
    this.npcs = [];
  }

  /** la banda si scioglie: si perde tutto, anche i vestiti addosso (gangs.ts) */
  disband() {
    resetGang(this.gang);
    for (const c of this.clients.values()) c.state.outfit = undefined;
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
    fitSeats(this.car, this.vehicle);
    this.bikes.moped.rider = null;
    Object.assign(this.bikes.moped, { speed: 0, throttle: 0, steer: 0, horn: false });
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
      this.alarm.gunshot(c.state.pos, RES_SHOT_ALARM);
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
    this.offRides(id);
    // la refurtiva cade a terra dove l'hanno preso
    this.loot.dropAll(id, c.state.pos);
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
      return this.refuse(c, () =>
        L(
          `Manca qualcuno alla base: ${out.map((o) => o.state.name).join(', ')}`,
          `Someone is missing from the base: ${out.map((o) => o.state.name).join(', ')}`,
          `Falta alguien en la base: ${out.map((o) => o.state.name).join(', ')}`,
        ),
      );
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
    this.visit.begin();
    this.emptyCar();
    this.car.pos = lower(CAR_HOME.pos, CAR_SINK[this.vehicle]);
    this.loot.clearRides();
    this.car.rot = [...CAR_HOME.rot];
    this.bikes.moped = mopedHome();
    this.van.reset();
    this.bikes.resetOwn();
    // all'alba si esce tutti (cauzione pagata) e si ricomincia dal garage
    this.freshPlayers();
    this.broadcastLobby();
  }

  /** tutti in piedi, a mani vuote e fuori di cella */
  private freshPlayers() {
    for (const [id, c] of this.clients) {
      // quello preso in prestito alla festa di nozze torna indietro
      c.state.outfit = this.gang.outfits?.[id];
      c.state.carry = null;
      c.state.lift = undefined;
      c.state.held = undefined;
      c.state.arrested = c.state.dead = c.state.down = false;
    }
  }

  /** il primo ruolo che nessuno ha preso */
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
      save: ownerOf(this.saveKey),
      waiting: this.phase === 'lobby' ? this.missingOwner : undefined,
      // nel colpo il tempo è fermo, in piena notte
      nightElapsed:
        this.phase !== 'night'
          ? 0
          : this.heist
            ? NIGHT_REAL_MS * 0.35
            : Date.now() - this.nightStart,
      dayElapsed: this.phase === 'lobby' ? Date.now() - this.dayStart : 0,
      lastNight: this.lastNight,
      filipp: this.phase === 'lobby' ? this.visit.state : undefined,
      heistRoles: this.job.roles,
    };
  }

  /** chi gioca, se è notte e non è stato preso: solo lui può fare qualcosa in giro */
  free(userId: string) {
    const c = this.clients.get(userId);
    return c && !c.state.arrested && this.phase === 'night' ? c : undefined;
  }

  /** di no, a uno solo: il perché esce a schermo nella sua lingua */
  refuse(c: Client, why: () => string) {
    send(c.ws, { t: 'error', message: T(why) });
  }

  toast(text: Txt) {
    this.broadcast({ t: 'toast', text });
  }

  broadcast(msg: ServerMessage) {
    const data = JSON.stringify(msg);
    for (const c of this.clients.values()) if (c.ws.readyState === c.ws.OPEN) c.ws.send(data);
  }

  broadcastLobby() {
    this.trophies.check();
    this.broadcast({ t: 'lobby', lobby: this.lobby() });
  }

  /** seduti davanti al televisore col cartone acceso: dopo un po' è un achievement */
  private watchCartoon(dt: number) {
    if (this.gang.trophies?.cartone) return;
    const { tv, deco } = this.garage.state;
    const on = garageOf(this.gang) === 3 && this.gang.luxury?.includes('tv') && !tv;
    const who =
      on && (deco.tv ?? 0) === CARTOON.channel
        ? [...this.clients].find(([, c]) => c.state.sit !== undefined && inBase(c.state.pos))
        : undefined;
    this.watched = who ? this.watched + dt : 0;
    if (who && this.watched >= CARTOON.seconds) this.trophies.give('cartone', who[0]);
  }
  private watched = 0;

  private tick() {
    const now = Date.now();
    const dt = (now - this.lastTick) / 1000;
    this.lastTick = now;
    if (this.car.tape) this.car.tape.t = (now - this.driving.tapeAt) / 1000;
    this.garage.tick(dt);
    this.watchCartoon(dt);
    this.van.tick();
    this.office.tick(now);
    if (this.phase !== 'night') {
      // di giorno si gira insieme: servono solo le posizioni. La banca si muove solo se c'è qualcuno dentro
      const bank = [...this.clients.values()].some((c) => inBank(c.state.pos));
      if (bank) this.heist?.tick(now);
      return this.snapshot(now, { npcs: [], bank: bank ? this.heist?.net : undefined });
    }
    if (this.heist) {
      this.job.tick(now);
      // può essere appena finito
      if (!this.heist || this.world.heist !== this.heist.state) return;
      return this.snapshot(now, { sidecar: this.bikes.sidecar, bank: this.heist.net });
    }
    if (now - this.nightStart >= NIGHT_REAL_MS) return this.dawn.finish();
    this.alarm.decay(dt);
    this.residents.tickModes(now);
    this.quarter.tickCries(now, dt);
    this.bodies.tick(now);
    this.residents.tickSleep(now, dt);
    this.homes.tick(now);
    this.quarter.tickCalls(now);
    this.alarm.shout(now);
    this.job.tickSetups(now);
    this.alarm.backup(now);
    this.alarm.callPolice(now);
    this.snapshot(now, {
      alarm: Math.round(this.alarm.level),
      sidecar: this.bikes.sidecar,
      boat: this.harbour.boat,
      ...(this.job.setups?.rides.length ? { rides: this.job.setups.rides } : {}),
    });
  }

  /** com'è adesso la partita, a tutti: quello che c'è sempre, più il resto di questo momento */
  private snapshot(now: number, more: Partial<Extract<ServerMessage, { t: 'snapshot' }>>) {
    this.broadcast({
      t: 'snapshot',
      players: [...this.clients.values()].map((c) => c.state),
      npcs: this.npcs,
      alarm: 0,
      car: this.car,
      moped: this.bikes.moped,
      van: this.van.state,
      moto: this.bikes.own,
      garage: this.garage.state,
      office: this.office.state,
      now,
      ...more,
    });
  }
}
