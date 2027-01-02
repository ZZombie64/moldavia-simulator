import { randomUUID } from 'node:crypto';
import {
  ACT_KINDS,
  L,
  T,
  WEAPONS,
  WORK_KINDS,
  SAVE_SLOTS,
  SECRET_KINDS,
  type ClientMessage,
  type Held,
  type PlayerState,
  type Txt,
} from '@game/shared';
import { env } from './env.js';
import { DiscordBusy, exchangeCode, fetchUser, instanceGang, type DiscordUser } from './discord.js';
import { Room } from './room.js';
import { isVec, send } from './room/kit.js';
import type { GameSocket } from './socket.js';
import { adopt, deleteSave, gangCount, hold, inUse, openSave, release, savesOf } from './gangs.js';
import { dropAntenna } from './antenna.js';
import { dropTapes } from './tapes.js';

// Il server senza il trasporto: stanze, ingresso, messaggi. index.ts (Node) e worker.ts (Cloudflare) ci
// attaccano le loro connessioni e le loro rotte HTTP.

export const rooms = new Map<string, Room>();

export const health = () => ({ ok: true, rooms: rooms.size, gangs: gangCount() });

/** POST /api/token: il codice di Discord diventa un access token (il secret resta sul server) */
export async function token(body: unknown): Promise<{ status: number; json: unknown }> {
  const code = (body as { code?: unknown } | null)?.code;
  if (typeof code !== 'string') return { status: 400, json: { error: 'missing code' } };
  try {
    return { status: 200, json: { access_token: await exchangeCode(code) } };
  } catch (err) {
    console.error(err);
    return { status: 502, json: { error: 'token exchange failed' } };
  }
}

async function authenticate(
  msg: Extract<ClientMessage, { t: 'join' | 'games' }>,
): Promise<DiscordUser> {
  if (msg.accessToken) return fetchUser(msg.accessToken);
  if (env.allowMockAuth && msg.mockUser) return msg.mockUser;
  throw new Error('not authenticated');
}

/** chi torna con la chiave del suo posto è già stato riconosciuto: a Discord non si richiede niente */
function returning(msg: Extract<ClientMessage, { t: 'join' }>): DiscordUser | null {
  const id = typeof msg.resume === 'string' && rooms.get(msg.room)?.userOfKey(msg.resume);
  return id ? { id, name: '' } : null;
}

/** il server Discord di una stanza nuova (serve per le bande di prima: gangs.ts): per chi gioca su Discord la dice Discord, non il client */
async function gangFor(msg: Extract<ClientMessage, { t: 'join' | 'games' }>): Promise<string> {
  const said = String(msg.gang || msg.room).slice(0, 64);
  const real = msg.accessToken ? await instanceGang(callOf(String(msg.room))) : undefined;
  if (real === null)
    throw Object.assign(new Error('unknown activity instance'), {
      txt: T(() =>
        L(
          'Discord non riconosce questa partita: chiudi l’attività e riaprila',
          'Discord doesn’t recognise this game: close the activity and open it again',
          'Discord no reconoce esta partida: cierra la actividad y vuelve a abrirla',
        ),
      ),
    });
  return real ?? said;
}

/** In una chiamata ci possono essere più partite: quelle ospitate dalla porta si chiamano «chiamata~numero» */
const callOf = (room: string) => room.split('~')[0]!;
const gamesOf = (call: string) => [...rooms.values()].filter((r) => callOf(r.id) === call);

const no = (it: string, en: string, es: string) =>
  Object.assign(new Error(en), { txt: T(() => L(it, en, es)) });

/** La partita chiesta: quella di prima se si rientra, quella scelta alla porta, o una nuova sul proprio salvataggio. */
async function findRoom(msg: Extract<ClientMessage, { t: 'join' }>, userId: string): Promise<Room> {
  const call = callOf(String(msg.room));
  if (msg.game !== undefined) {
    const room = rooms.get(msg.game);
    if (room && callOf(room.id) === call) return room;
    throw no('Quella partita è finita', 'That game is over', 'Esa partida ha terminado');
  }
  if (msg.host !== undefined) {
    const { host } = msg;
    if (!Number.isInteger(host) || host < 1 || host > SAVE_SLOTS) throw new Error('no such save');
    await gangFor(msg);
    const key = `${userId}/${host}`;
    if (inUse(key))
      throw no(
        'Quel salvataggio è aperto in un’altra partita.',
        'That save is open in another game.',
        'Esa partida guardada está abierta en otra partida.',
      );
    return createRoom(`${call}~${randomUUID().slice(0, 8)}`, key);
  }
  const gang = rooms.has(msg.room) ? '' : await gangFor(msg);
  return (
    rooms.get(msg.room) ??
    createRoom(msg.room, openSave(userId, msg.room, gang, typeof msg.resume === 'string'))
  );
}

/** Discord ha problemi: si può riprovare (il client lo fa da solo, se stava rientrando) */
const TRY_LATER = 4002;

/** Una connessione nuova: chi la tiene aperta (Node o Cloudflare) passa i messaggi e la chiusura. */
export function handleConnection(ws: GameSocket) {
  let room: Room | undefined;
  let self: PlayerState | undefined;
  let joining = false;
  /** chi guarda dalla porta, e in che chiamata */
  let door: { userId: string; call: string } | undefined;

  /** alla porta: le partite aperte e i propri salvataggi; non si è ancora in nessuna */
  const atDoor = async (msg: Extract<ClientMessage, { t: 'games' }>) => {
    if (!door) {
      if (joining) return;
      joining = true;
      const { id } = await authenticate(msg);
      adopt(id, await gangFor(msg));
      door = { userId: id, call: callOf(String(msg.room)) };
      joining = false;
    }
    const { userId, call } = door;
    const { drop } = msg;
    if (Number.isInteger(drop) && drop! >= 1 && drop! <= SAVE_SLOTS && !inUse(`${userId}/${drop}`))
      deleteSave(`${userId}/${drop}`);
    const slots = Array.from({ length: SAVE_SLOTS }, (_, i) => i + 1);
    send(ws, {
      t: 'games',
      games: gamesOf(call).map((r) => r.info()),
      saves: savesOf(userId),
      busy: slots.filter((n) => inUse(`${userId}/${n}`)),
    });
  };

  const onMessage = async (raw: string) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      return;
    }

    if ((msg.t === 'join' && !joining) || msg.t === 'games') {
      try {
        if (msg.t === 'games') return void (await atDoor(msg));
        joining = true;
        const user = returning(msg) ?? (await authenticate(msg));
        const found = await findRoom(msg, user.id);
        if (ws.readyState !== ws.OPEN) return found.closeIfEmpty(); // chiuso mentre chiedevamo a Discord
        room = found;
        self = room.join(ws, user, typeof msg.resume === 'string' ? msg.resume : undefined);
      } catch (err) {
        if (err instanceof DiscordBusy) {
          console.error(err.message);
          if (msg.t === 'games' || !msg.resume)
            send(ws, {
              t: 'error',
              message: T(() =>
                L(
                  'Discord non risponde: riprova fra poco',
                  'Discord isn’t answering: try again shortly',
                  'Discord no responde: inténtalo en un momento',
                ),
              ),
            });
          return ws.close(TRY_LATER, 'discord busy');
        }
        // gli errori per chi gioca hanno il testo nelle due lingue (txt); gli altri restano com'erano
        send(ws, { t: 'error', message: (err as { txt?: Txt }).txt ?? (err as Error).message });
        ws.close(4001, 'join refused');
      }
      return;
    }
    if (!room || !self) return;
    switch (msg.t) {
      case 'role':
        return room.setRole(self.id, msg.role);
      case 'save':
        return room.saves.act(self.id, msg.act, msg.slot);
      case 'ready':
        return room.setReady(self.id, msg.ready);
      case 'start':
        return room.start(self.id);
      case 'buy':
        return room.shops.buy(self.id, msg.upgrade);
      case 'bridge':
        return room.shops.payBridge(self.id);
      case 'quota':
        return room.quota.pay(self.id, msg.amount);
      case 'shiftTip':
        return room.shops.shiftTip(self.id);
      case 'filippSeen':
        return room.visit.saw(self.id);
      case 'extra':
        return room.shops.extra(self.id, msg.buy);
      case 'sink':
        return room.loot.sink(self.id, msg.items);
      case 'gear':
        return room.shops.buyGear(self.id, msg.buy);
      case 'grocery':
        return room.shops.marketBuy(self.id, msg.buy);
      case 'eat':
        return room.shops.marketEat(self.id, msg.what);
      case 'arm':
        return room.shops.arm(self.id, msg.weapon);
      case 'equip':
        return room.shops.equip(self.id, msg.tools);
      case 'open':
        return room.homes.openDoor(self.id, msg.door, msg.quiet === true);
      case 'close':
        return room.homes.closeDoor(self.id, msg.door);
      case 'rientro':
        return room.residents.comesHome(self.id, msg.apt, msg.at);
      case 'partyCaos':
        return room.quarter.partyCaos(self.id, msg.at, msg.panic === true);
      case 'partySeen':
        return room.quarter.partySeen(self.id);
      case 'partyCheck':
        return room.quarter.partyCheck(self.id, msg.at, msg.me === true);
      case 'partyDress':
        return room.quarter.partyDress(self.id);
      case 'porter':
        return room.quarter.porter(self.id, msg.bi);
      case 'heard':
        return room.harbour.heard(self.id, msg.bi);
      case 'boatLoad':
        return room.harbour.load(self.id, msg.item);
      case 'heist':
        return room.job.act(self.id, msg.act);
      case 'office':
        return room.officeAct(self.id, msg.act);
      case 'place':
        return room.homes.place(self.id, msg.place, msg.act);
      case 'barricade':
        return room.homes.barricade(self.id, msg.bi);
      case 'gate':
        return room.homes.gate(self.id, msg.apt);
      case 'headlights':
        return room.residents.headlights(self.id, msg.apt);
      case 'guard':
        return room.quarter.guard(self.id, msg.apt);
      case 'guardShot':
        return room.quarter.guardShot(self.id, msg.apt, msg.hit);
      case 'pick':
        return room.loot.pick(self.id, msg.item);
      case 'drop':
        return room.loot.drop(self.id, msg.item, msg.pos);
      case 'stash':
        return room.loot.stash(self.id, msg.items);
      case 'depotSell':
        return room.depot.sell(self.id, msg.item);
      case 'endNight':
        return room.endNight(self.id);
      case 'dev':
        return room.dev.act(self.id, msg.pass, msg.act);
      case 'noise':
        return room.alarm.noise(self.id, msg.pos, msg.amount, msg.why);
      case 'outfit':
        return room.shops.outfit(self.id, msg.outfit);
      case 'shot':
        return room.guns.shot(
          self.id,
          msg.weapon,
          msg.from,
          msg.to,
          msg.hits,
          msg.saw,
          msg.quiet === true,
        );
      case 'spot':
        return room.residents.spot(self.id, msg.apt, msg.at);
      case 'suspect':
        return room.residents.suspect(self.id, msg.apt, msg.at);
      case 'aim':
        return room.residents.aim(self.id, msg.apt);
      case 'resShot':
        return typeof msg.apt === 'string'
          ? room.residents.resShot(self.id, msg.apt, !!msg.hit)
          : undefined;
      case 'disturb':
        return typeof msg.apt === 'string' && typeof msg.amount === 'number'
          ? room.residents.disturb(self.id, msg.apt, msg.amount)
          : undefined;
      case 'trap':
        return typeof msg.apt === 'string' && Number.isInteger(msg.n)
          ? room.homes.trap(self.id, msg.apt, msg.n)
          : undefined;
      case 'disarm':
        return typeof msg.apt === 'string' && Number.isInteger(msg.n)
          ? room.homes.disarm(self.id, msg.apt, msg.n)
          : undefined;
      case 'smash':
        return typeof msg.apt === 'string' ? room.homes.smash(self.id, msg.apt) : undefined;
      case 'tank':
        return typeof msg.apt === 'string' ? room.homes.tank(self.id, msg.apt) : undefined;
      case 'tie':
        return typeof msg.apt === 'string' ? room.residents.tie(self.id, msg.apt) : undefined;
      case 'ko':
        return typeof msg.apt === 'string' ? room.residents.ko(self.id, msg.apt) : undefined;
      case 'unlock':
        return typeof msg.apt === 'string' && SECRET_KINDS.includes(msg.secret)
          ? room.homes.unlock(self.id, msg.apt, msg.secret)
          : undefined;
      case 'rummage':
        return typeof msg.apt === 'string' && Number.isInteger(msg.n)
          ? room.homes.rummage(self.id, msg.apt, msg.n)
          : undefined;
      case 'walker':
        return room.driving.walker(self.id, msg.i, msg.push, msg.stray === true);
      case 'kid':
        return room.driving.kid(self.id, msg.i);
      case 'kidMist':
        return room.bodies.kidMist(self.id, msg.body, msg.pos);
      case 'cry':
        return typeof msg.key === 'string'
          ? room.quarter.cry(self.id, msg.key, msg.pos)
          : undefined;
      case 'npcs':
        return room.setNpcs(self.id, msg.npcs);
      case 'arrest':
        return room.arrest(self.id, msg.id, msg.by);
      case 'fall':
        return room.fall(self.id, msg.pos, msg.yaw, msg.push);
      case 'whack':
        return room.whack(self.id, msg.target, msg.push);
      case 'seat':
        return room.driving.seat(self.id, msg.seat);
      case 'car':
        return room.driving.drive(self.id, msg);
      case 'mopedRide':
        return room.bikes.rideMoped(self.id, msg.on === true);
      case 'mopedTie':
        return room.bikes.tieMoped(self.id, msg.item);
      case 'moped':
        return room.bikes.driveMoped(self.id, msg);
      case 'sidecarRide':
        return room.bikes.rideSidecar(self.id, msg.on === true, msg.which);
      case 'van':
        return msg.act === 'hook' ? room.van.hook(self.id) : undefined;
      case 'trunk':
        return msg.act === 'load' ? room.trunk.load(self.id, msg.item) : room.trunk.unload(self.id);
      case 'sidecar':
        return room.bikes.driveSidecar(self.id, msg);
      case 'sidecarLoad':
        return room.bikes.loadSidecar(self.id, msg.item, msg.apt);
      case 'carCtl':
        return room.driving.controls(self.id, msg);
      case 'elevator':
        return room.elevator.call(self.id, msg.floor, msg.items);
      case 'garage':
        return room.shops.garage(self.id, msg.action);
      case 'gesture':
        if (!self.arrested && ACT_KINDS.includes(msg.act))
          room.broadcast({ t: 'gesture', act: msg.act, by: self.id });
        return;
      case 'lift':
        return room.bodies.lift(self.id, msg.body);
      case 'hurl':
        return room.bodies.hurl(self.id, msg.pos, msg.vel);
      case 'landed':
        return room.bodies.landed(self.id, msg.body, msg.pos, msg.fall);
      case 'stow':
        return room.trunk.stow(self.id, msg.item);
      case 'move':
        // TODO: per ora il movimento è deciso dal client; validarlo lato server
        if (self.arrested || !isVec(msg.pos) || !Number.isFinite(msg.yaw)) return;
        self.pos = msg.pos;
        self.yaw = msg.yaw;
        self.carry = msg.carry;
        self.held = isHeld(msg.held) ? msg.held : undefined;
        self.crouch = msg.crouch === true;
        self.torch = msg.torch === true;
        self.hidden = msg.hidden === true;
        self.down = msg.down === true;
        self.smoke = msg.smoke === true;
        self.work = WORK_KINDS.find((w) => w === msg.work);
        self.sit = [0, 1, 2].find((i) => i === msg.sit);
        if (self.lift && isVec(msg.lift)) self.lift.pos = msg.lift;
        self.weapon =
          typeof msg.weapon === 'string' && Object.hasOwn(WEAPONS, msg.weapon)
            ? msg.weapon
            : undefined;
        self.pitch =
          self.weapon && Number.isFinite(msg.pitch)
            ? Math.max(-1.5, Math.min(1.5, msg.pitch!))
            : undefined;
        self.reload = (self.weapon && msg.reload === true) || undefined;
    }
  };
  return {
    // un messaggio storto (client vecchio, o inventato) si butta: non deve far cadere la partita di tutti
    message(raw: string) {
      onMessage(raw).catch((err: unknown) => console.error('messaggio scartato:', err));
    },
    close() {
      if (room && self) room.leave(self.id, ws);
    },
  };
}

function createRoom(id: string, saveKey: string) {
  hold(saveKey);
  const room = new Room(id, saveKey, () => {
    rooms.delete(id);
    release(room.saveKey);
    dropTapes(room);
    dropAntenna(room);
  });
  rooms.set(id, room);
  return room;
}

/** la roba trascinata arriva dal client: solo numeri veri */
function isHeld(h: unknown): h is Held {
  if (!h || typeof h !== 'object') return false;
  const { pos, rot } = h as Held;
  const nums = (a: unknown, n: number) =>
    Array.isArray(a) &&
    a.length === n &&
    a.every((x) => typeof x === 'number' && Number.isFinite(x));
  return nums(pos, 3) && nums(rot, 4);
}
