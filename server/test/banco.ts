// Il banco di prova del server: stanze vere, giocatori finti, orologio finto (una notte intera passa in un attimo).
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import {
  APRON,
  ITEMS,
  ROLES,
  rollApartment,
  type ClientMessage,
  type GangState,
  type ServerMessage,
  type Vec3,
  type WorldState,
} from '@game/shared';
import { setGangStore } from '../src/gangs.js';
import { handleConnection, rooms } from '../src/game.js';
import type { Choice } from '../../client/src/net/net.js';

process.env.ALLOW_MOCK_AUTH = 'true';
mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1_000_000_000 });

/** quello che c'è scritto su disco, com'è adesso */
let disk = '{}';
export const onDisk = () => JSON.parse(disk) as Record<string, GangState>;
/** il salvataggio su cui gioca (o ha giocato) quella stanza */
export const saved = (room: string) =>
  Object.values(onDisk()).find((g) => g.save?.room === room) ?? onDisk()[room]!;
/** la banda di una stanza aperta, da cambiare al volo */
export const live = (room: string) => rooms.get(room)!.gang;

/** fa passare il tempo, un giro del server alla volta */
export function pass(seconds: number) {
  for (let t = 0; t < seconds * 1000; t += 50) mock.timers.tick(50);
}
/** fa passare il tempo finché non succede qualcosa (al massimo `max` secondi) */
export function until(done: () => boolean, max: number) {
  for (let t = 0; t < max * 20 && !done(); t++) mock.timers.tick(50);
  return done();
}

type Of<K extends ServerMessage['t']> = Extract<ServerMessage, { t: K }>;

/** chi è collegato: a fine prova si stacca, se no le stanze vecchie girano sotto a quelle nuove */
const online: Player[] = [];
export const closeAll = () => online.splice(0).forEach((p) => p.hangUp());

export class Player {
  readonly got: ServerMessage[] = [];
  private link!: ReturnType<typeof handleConnection>;
  private constructor(readonly id: string) {}

  static async join(id: string, room: string, resume?: string, how?: Choice) {
    const p = Player.link(id);
    p.say({ t: 'join', room, gang: room, mockUser: { id, name: id }, resume, ...how });
    // l'ingresso aspetta l'autenticazione
    for (let i = 0; i < 9; i++) await Promise.resolve();
    return p;
  }
  /** alla porta: guarda le partite, senza entrare */
  static async look(id: string, room: string) {
    const p = Player.link(id);
    p.say({ t: 'games', room, gang: room, mockUser: { id, name: id } });
    for (let i = 0; i < 9; i++) await Promise.resolve();
    return p;
  }
  private static link(id: string) {
    const p = new Player(id);
    const ws = {
      readyState: 1,
      OPEN: 1,
      send: (d: string) => void p.got.push(JSON.parse(d) as ServerMessage),
      close() {
        this.readyState = 3;
      },
    };
    p.link = handleConnection(ws);
    return p;
  }

  say(msg: ClientMessage) {
    this.link.message(JSON.stringify(msg));
  }
  raw(text: string) {
    this.link.message(text);
  }
  hangUp() {
    this.link.close();
  }
  go(pos: readonly number[], crouch = false) {
    this.say({ t: 'move', pos: [...pos] as Vec3, yaw: 0, carry: null, crouch });
  }
  all<K extends ServerMessage['t']>(t: K) {
    return this.got.filter((m) => m.t === t) as Of<K>[];
  }
  last<K extends ServerMessage['t']>(t: K) {
    return this.all(t).at(-1);
  }
  get lobby() {
    return (this.last('lobby') ?? this.last('welcome'))!.lobby;
  }
  get key() {
    return this.last('welcome')!.key;
  }
  get world(): WorldState {
    return (this.last('world') ?? this.last('welcome'))!.world;
  }
}

/** una stanza nuova, con la sua banda già scritta su disco (una di quelle vecchie: chi apre se la porta sul profilo) */
export async function band(room: string, names: string[], gang: Partial<GangState> = {}) {
  disk = JSON.stringify({ [room]: { money: 0, nights: 0, upgrades: [], gear: {}, ...gang } });
  setGangStore({ read: () => disk, write: (json) => void (disk = json), broken() {} });
  const all: Player[] = [];
  for (const n of names) all.push(await Player.join(n, room));
  online.push(...all);
  return all;
}

/** tutti scelgono un ruolo, sono pronti, e il primo dà il via */
export function start(all: Player[]) {
  all.forEach((p, i) => {
    p.say({ t: 'role', role: ROLES[i]! });
    p.say({ t: 'ready', ready: true });
  });
  all[0]!.say({ t: 'start' });
  assert.equal(all[0]!.lobby.phase, 'night');
}
/** la roba che si prende senza attrezzi, casa per casa */
export function* loot(seed: number) {
  for (let b = 0; b < 12; b++)
    for (let f = 1; f < 5; f++)
      for (const side of ['L', 'R']) {
        const apt = `a${b}-${f}-${side}`;
        for (const it of rollApartment(seed, apt).items)
          if (!it.secret && it.drawer === undefined && !it.carried && it.kind !== 'termosifone')
            yield { apt, id: it.id, value: ITEMS[it.kind].value, kind: it.kind };
      }
}

/** porta la macchina davanti all'officina di Ponchutov e scende; resta lì accanto */
export function toMechanic(p: Player) {
  const [x, , z] = p.last('snapshot')!.car.pos;
  p.go([x + 1.5, 0, z]);
  p.say({ t: 'seat', seat: 0 });
  p.go(APRON);
  p.say({
    t: 'car',
    pos: [APRON[0], 0.6, APRON[2]],
    rot: [0, 1, 0, 0],
    vel: [0, 0, 0],
    throttle: 0,
    steer: 0,
    horn: false,
    hand: false,
  });
  p.say({ t: 'seat', seat: null });
}
