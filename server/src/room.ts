import type { WebSocket } from 'ws';
import {
  ALARM_CALL,
  ALARM_DECAY,
  ALARM_SHOUT,
  BAIL,
  CAR_HOME,
  CAR_SEATS,
  CITY_SEED,
  FENCE_CUT,
  ITEMS,
  MAX_PLAYERS,
  NIGHT_REAL_MS,
  ROLES,
  TICK_RATE,
  UPGRADES,
  upgradeLevel,
  inBase,
  itemKindOf,
  type CarState,
  type GangState,
  type ItemKind,
  type ItemState,
  type LobbyState,
  type NightSummary,
  type NpcState,
  type Phase,
  type PlayerState,
  type Role,
  type ServerMessage,
  type UpgradeId,
  type Vec3,
  type WorldState,
} from '@game/shared';
import { loadGang, saveGangs } from './gangs.js';

interface Client {
  ws: WebSocket;
  state: PlayerState;
  ready: boolean;
}

/**
 * Una stanza per istanza dell'Activity (discordSdk.instanceId), legata alla banda del server Discord.
 * Fase "lobby": ruoli (unici), pronti, acquisti; l'host avvia la notte.
 * Fase "night": il server tiene porte aperte e posizione del bottino; all'alba vende e torna alla lobby.
 */
export class Room {
  private clients = new Map<string, Client>();
  private timer: NodeJS.Timeout;
  private phase: Phase = 'lobby';
  private hostId: string | null = null;
  private gang: GangState;
  private nightStart = 0;
  private dayStart = Date.now();
  private lastNight: NightSummary | null = null;
  private world: WorldState;
  private stashedBy: { kind: ItemKind; by: string }[] = [];
  /** chi ha toccato per ultimo ogni oggetto (per il resoconto dell'alba) */
  private lastHolder = new Map<string, string>();
  /** id giocatore -> nome, per il resoconto anche di chi è uscito */
  private names = new Map<string, string>();
  // rischio: allarme del vicinato, chiamate alla milizia, agenti (simulati dal capo)
  private alarm = 0;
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
  };
  private lastShout = 0;
  private lastCall = 0;
  private calls = 0;
  private npcs: NpcState[] = [];
  private lastTick = Date.now();

  constructor(
    readonly id: string,
    gangKey: string,
    private onEmpty: () => void,
  ) {
    this.gang = loadGang(gangKey);
    this.world = this.freshWorld();
    this.timer = setInterval(() => this.tick(), 1000 / TICK_RATE);
  }

  private freshWorld(): WorldState {
    return { lootSeed: CITY_SEED * 31 + this.gang.nights, openDoors: [], items: {}, stashValue: 0 };
  }

  join(ws: WebSocket, user: { id: string; name: string }): PlayerState {
    const previous = this.clients.get(user.id);
    if (!previous && this.clients.size >= MAX_PLAYERS)
      throw new Error(`La banda è al completo (${MAX_PLAYERS})`);
    // stesso utente da due schede: la vecchia connessione viene chiusa, ruolo conservato
    previous?.ws.close(4000, 'replaced');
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
    this.clients.set(user.id, { ws, state, ready: previous?.ready ?? false });
    this.names.set(user.id, user.name);
    this.hostId ??= user.id;
    send(ws, { t: 'welcome', selfId: user.id, lobby: this.lobby(), world: this.world });
    this.broadcastLobby();
    return state;
  }

  leave(userId: string, ws: WebSocket) {
    const c = this.clients.get(userId);
    if (c?.ws !== ws) return;
    this.clients.delete(userId);
    this.unseat(userId);
    // chi esce lascia cadere ciò che porta dov'era
    for (const [id, s] of Object.entries(this.world.items)) {
      if (s.at === 'held' && s.by === userId)
        this.setItem(id, { at: 'world', pos: c.state.pos }, userId);
    }
    if (this.clients.size === 0) {
      clearInterval(this.timer);
      this.onEmpty();
      return;
    }
    if (this.hostId === userId) this.hostId = this.clients.keys().next().value ?? null;
    this.broadcastLobby();
  }

  // ---- lobby ----

  setRole(userId: string, role: Role | null) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby') return;
    if (role && [...this.clients.values()].some((o) => o !== c && o.state.role === role)) {
      return send(c.ws, { t: 'error', message: 'Ruolo già preso' });
    }
    c.state.role = role;
    c.ready = false;
    this.broadcastLobby();
  }

  setReady(userId: string, ready: boolean) {
    const c = this.clients.get(userId);
    if (!c || this.phase !== 'lobby' || (ready && !c.state.role)) return;
    c.ready = ready;
    this.broadcastLobby();
  }

  buy(userId: string, upgrade: UpgradeId) {
    const c = this.clients.get(userId);
    const def = UPGRADES[upgrade];
    if (!c || !def || this.phase !== 'lobby') return;
    const level = upgradeLevel(this.gang, upgrade);
    const price = def.prices[level];
    if (price === undefined) return send(c.ws, { t: 'error', message: 'Già al massimo' });
    if (this.gang.money < price) return send(c.ws, { t: 'error', message: 'Non bastano i soldi' });
    this.gang.money -= price;
    this.gang.upgrades.push(upgrade);
    saveGangs();
    this.toast(`${c.state.name} ha comprato: ${def.name} (livello ${level + 1})`);
    this.broadcastLobby();
  }

  start(userId: string) {
    if (userId !== this.hostId || this.phase !== 'lobby') return;
    const all = [...this.clients.values()];
    const ok = all.every((c) => c.state.role && (c.ready || c.state.id === userId));
    if (!ok)
      return send(this.clients.get(userId)!.ws, {
        t: 'error',
        message: 'Tutti devono scegliere un ruolo ed essere pronti',
      });
    this.phase = 'night';
    this.nightStart = Date.now();
    this.emptyCar();
    this.world = this.freshWorld();
    this.stashedBy = [];
    this.lastHolder.clear();
    for (const c of all) {
      c.ready = false;
      c.state.carry = null;
      c.state.arrested = false;
    }
    this.alarm = 0;
    this.calls = 0;
    this.npcs = [];
    this.lastCall = this.lastShout = 0;
    this.broadcast({ t: 'world', world: this.world });
    this.broadcastLobby();
  }

  // ---- notte ----

  openDoor(userId: string, door: string) {
    if (this.phase !== 'night' || !/^a\d+-\d+-[LR]$/.test(door)) return;
    if (this.world.openDoors.includes(door)) return;
    this.world.openDoors.push(door);
    this.broadcast({ t: 'door', door, by: userId });
  }

  pick(userId: string, item: string) {
    if (this.phase !== 'night' || !itemKindOf(this.world.lootSeed, item)) return;
    const s = this.world.items[item];
    const apt = item.split(':')[0]!;
    // si prende solo ciò che è a terra, o ancora al suo posto in un appartamento aperto
    if (s ? s.at !== 'world' : !this.world.openDoors.includes(apt)) return;
    this.setItem(item, { at: 'held', by: userId }, userId);
  }

  drop(userId: string, item: string, pos: Vec3) {
    const s = this.world.items[item];
    if (this.phase !== 'night' || s?.at !== 'held' || s.by !== userId) return;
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

  noise(userId: string, pos: Vec3, amount: number) {
    const c = this.clients.get(userId);
    if (!c || c.state.arrested || this.phase !== 'night' || !(amount > 0)) return;
    this.alarm = Math.min(100, this.alarm + Math.min(amount, 30));
    this.lastNoise = pos;
  }

  setNpcs(userId: string, npcs: NpcState[]) {
    if (userId !== this.hostId || this.phase !== 'night' || !Array.isArray(npcs)) return;
    this.npcs = npcs.slice(0, 6);
  }

  // ---- macchina ----

  /** salire (posto libero, vicino alla macchina) o scendere (null) */
  seat(userId: string, seat: number | null) {
    const c = this.clients.get(userId);
    if (!c) return;
    if (seat === null) return this.unseat(userId);
    if (!Number.isInteger(seat) || seat < 0 || seat >= CAR_SEATS || c.state.arrested) return;
    if (this.car.seats[seat]) return send(c.ws, { t: 'error', message: 'Quel posto è preso' });
    const [x, , z] = this.car.pos;
    if (Math.hypot(c.state.pos[0] - x, c.state.pos[2] - z) > 5) return;
    this.unseat(userId);
    this.car.seats[seat] = userId;
  }

  /** chi guida manda dove sta la macchina */
  driveCar(
    userId: string,
    m: Pick<CarState, 'pos' | 'rot' | 'vel' | 'throttle' | 'steer' | 'horn'>,
  ) {
    if (this.car.seats[0] !== userId) return;
    const nums = [...m.pos, ...m.rot, ...m.vel, m.throttle, m.steer];
    if (nums.length !== 12 || !nums.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return;
    Object.assign(this.car, {
      pos: m.pos,
      rot: m.rot,
      vel: m.vel,
      throttle: m.throttle,
      steer: m.steer,
      horn: !!m.horn,
    });
  }

  private unseat(userId: string) {
    const i = this.car.seats.indexOf(userId);
    if (i < 0) return;
    this.car.seats[i] = null;
    if (i === 0) Object.assign(this.car, { vel: [0, 0, 0], throttle: 0, horn: false });
  }

  /** a ogni cambio di fase si riparte tutti dal garage: la macchina resta dov'è, vuota */
  private emptyCar() {
    this.car.seats.fill(null);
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

  arrest(userId: string, id: string, by: string) {
    if (userId !== this.hostId || this.phase !== 'night') return;
    const c = this.clients.get(id);
    if (!c || c.state.arrested) return;
    c.state.arrested = true;
    c.state.carry = null;
    this.unseat(id);
    // la refurtiva cade a terra dove l'hanno preso
    for (const [item, s] of Object.entries(this.world.items))
      if (s.at === 'held' && s.by === id) this.setItem(item, { at: 'world', pos: c.state.pos }, id);
    this.broadcast({ t: 'arrested', id, pos: c.state.pos, by });
    this.toast(`${c.state.name} è stato arrestato!`);
    if ([...this.clients.values()].every((o) => o.state.arrested)) this.finishNight(true);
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
        message: `Manca qualcuno alla base: ${out.map((o) => o.state.name).join(', ')}`,
      });
    }
    this.finishNight();
  }

  private stashItem(item: string, by: string) {
    const kind = itemKindOf(this.world.lootSeed, item)!;
    this.world.stashValue += ITEMS[kind].value;
    this.stashedBy.push({ kind, by: this.names.get(by) ?? by });
    this.setItem(item, { at: 'stash' }, by);
  }

  /** All'alba: si vende ciò che è nella base, si perde ciò che è rimasto fuori. */
  private finishNight(gameOver = false) {
    const lost: NightSummary['lost'] = [];
    for (const [item, s] of Object.entries(this.world.items)) {
      // la roba trascinata dentro la base e lasciata a terra conta come depositata
      if (s.at === 'world' && !gameOver && inBase(s.pos)) {
        this.stashItem(item, this.lastHolder.get(item) ?? '');
        continue;
      }
      if (s.at !== 'held') continue;
      const c = this.clients.get(s.by);
      if (c && inBase(c.state.pos)) this.stashItem(item, s.by);
      else
        lost.push({
          kind: itemKindOf(this.world.lootSeed, item)!,
          by: this.names.get(s.by) ?? s.by,
        });
    }
    // banda arrestata al completo: la milizia sequestra anche la base
    const earned = gameOver ? 0 : Math.round(this.world.stashValue * FENCE_CUT);
    const arrested = [...this.clients.values()]
      .filter((c) => c.state.arrested)
      .map((c) => c.state.name);
    const bail = arrested.length * BAIL;
    const night = this.gang.nights + 1;
    const total = this.gang.money + earned - bail;
    const reset = total < 0;
    if (reset) {
      // nessuno paga la cauzione: la banda si scioglie e si ricomincia da zero
      this.gang.money = 0;
      this.gang.nights = 0;
      this.gang.upgrades = [];
    } else {
      this.gang.money = total;
      this.gang.nights = night;
    }
    saveGangs();
    this.lastNight = {
      night,
      stashed: this.stashedBy,
      lost,
      earned,
      arrested,
      bail: reset ? 0 : bail,
      gameOver,
      reset,
    };
    this.npcs = [];
    this.phase = 'lobby';
    this.dayStart = Date.now();
    this.emptyCar();
    // all'alba si esce tutti (cauzione pagata) e si ricomincia dal garage
    for (const c of this.clients.values()) {
      c.state.carry = null;
      c.state.arrested = false;
    }
    this.broadcastLobby();
  }

  private setItem(item: string, state: ItemState, by: string) {
    this.world.items[item] = state;
    if (state.at === 'held') this.lastHolder.set(item, state.by);
    this.broadcast({ t: 'item', item, state, by });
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
      nightElapsed: this.phase === 'night' ? Date.now() - this.nightStart : 0,
      dayElapsed: this.phase === 'lobby' ? Date.now() - this.dayStart : 0,
      lastNight: this.lastNight,
    };
  }

  private toast(text: string) {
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
    if (this.phase !== 'night') {
      // di giorno si gira insieme: servono solo le posizioni
      this.broadcast({
        t: 'snapshot',
        players: [...this.clients.values()].map((c) => c.state),
        npcs: [],
        alarm: 0,
        car: this.car,
      });
      return;
    }
    if (now - this.nightStart >= NIGHT_REAL_MS) return this.finishNight();
    this.alarm = Math.max(0, this.alarm - ALARM_DECAY * dt);
    if (this.alarm >= ALARM_SHOUT && now - this.lastShout > 12000) {
      this.lastShout = now;
      this.broadcast({ t: 'shout', pos: this.lastNoise });
    }
    if (this.alarm >= ALARM_CALL && now - this.lastCall > 60000 && this.calls < 3) {
      this.lastCall = now;
      this.alarm -= 25;
      this.broadcast({ t: 'call', pos: this.lastNoise, id: `m${this.calls++}` });
    }
    this.broadcast({
      t: 'snapshot',
      players: [...this.clients.values()].map((c) => c.state),
      npcs: this.npcs,
      alarm: Math.round(this.alarm),
      car: this.car,
    });
  }
}

const isVec = (v: unknown): v is Vec3 => Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

export function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}
