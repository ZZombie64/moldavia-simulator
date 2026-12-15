import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, type RawData, type WebSocket } from 'ws';
import {
  SECRET_KINDS,
  WS_PATH,
  type ClientMessage,
  type Held,
  type PlayerState,
  type Txt,
} from '@game/shared';
import { env } from './env.js';
import { exchangeCode, fetchUser, type DiscordUser } from './discord.js';
import { Room, isVec, send } from './room.js';
import { dropTapes, mountTapes } from './tapes.js';

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

app.post('/api/token', async (req, res) => {
  const code = (req.body as { code?: unknown }).code;
  if (typeof code !== 'string') return void res.status(400).json({ error: 'missing code' });
  try {
    res.json({ access_token: await exchangeCode(code) });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'token exchange failed' });
  }
});

const rooms = new Map<string, Room>();
mountTapes(app, rooms);

// In produzione il server serve anche il client buildato: un solo URL da mappare.
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
// Il gioco pesa 3 MB: compresso una volta sola e tenuto in memoria, dal tunnel arriva in un terzo del tempo.
const zipped = new Map<string, Buffer>();
app.get(/^\/assets\/[\w-]+\.(js|css)$/, (req, res, next) => {
  const file = clientDist + req.path;
  if (!req.acceptsEncodings('gzip') || !existsSync(file)) return next();
  let body = zipped.get(file);
  if (!body) zipped.set(file, (body = gzipSync(readFileSync(file))));
  // il nome contiene l'impronta del contenuto: il browser può tenerselo per sempre
  res.set({
    'Content-Encoding': 'gzip',
    'Cache-Control': 'public, max-age=31536000, immutable',
    Vary: 'Accept-Encoding',
  });
  res.type(req.path.endsWith('.js') ? 'js' : 'css').send(body);
});
if (existsSync(clientDist)) app.use(express.static(clientDist));

const server = createServer(app);
const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

server.on('upgrade', (req, socket, head) => {
  if (new URL(req.url ?? '', 'http://x').pathname !== WS_PATH) return void socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => handleConnection(ws));
});

async function authenticate(msg: Extract<ClientMessage, { t: 'join' }>): Promise<DiscordUser> {
  if (msg.accessToken) return fetchUser(msg.accessToken);
  if (env.allowMockAuth && msg.mockUser) return msg.mockUser;
  throw new Error('not authenticated');
}

function handleConnection(ws: WebSocket) {
  let room: Room | undefined;
  let self: PlayerState | undefined;
  let joining = false;

  const onMessage = async (raw: RawData) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString()) as ClientMessage;
    } catch {
      return;
    }

    if (msg.t === 'join' && !joining) {
      joining = true;
      try {
        const user = await authenticate(msg);
        if (ws.readyState !== ws.OPEN) return; // chiuso mentre verificavamo il token
        room =
          rooms.get(msg.room) ?? createRoom(msg.room, String(msg.gang || msg.room).slice(0, 64));
        self = room.join(ws, user);
      } catch (err) {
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
      case 'ready':
        return room.setReady(self.id, msg.ready);
      case 'start':
        return room.start(self.id);
      case 'buy':
        return room.buy(self.id, msg.upgrade);
      case 'gear':
        return room.buyGear(self.id, msg.buy);
      case 'grocery':
        return room.marketBuy(self.id, msg.buy);
      case 'arm':
        return room.arm(self.id, msg.weapon);
      case 'equip':
        return room.equip(self.id, msg.tools);
      case 'open':
        return room.openDoor(self.id, msg.door);
      case 'pick':
        return room.pick(self.id, msg.item);
      case 'drop':
        return room.drop(self.id, msg.item, msg.pos);
      case 'stash':
        return room.stash(self.id, msg.items);
      case 'endNight':
        return room.endNight(self.id);
      case 'noise':
        return room.noise(self.id, msg.pos, msg.amount);
      case 'outfit':
        return room.outfit(self.id, msg.outfit);
      case 'shot':
        return room.shot(self.id, msg.weapon, msg.from, msg.to, msg.hits);
      case 'spot':
        return room.spot(self.id, msg.apt, msg.at);
      case 'suspect':
        return room.suspect(self.id, msg.apt, msg.at);
      case 'aim':
        return room.aim(self.id, msg.apt);
      case 'disturb':
        return typeof msg.apt === 'string' && typeof msg.amount === 'number'
          ? room.disturb(self.id, msg.apt, msg.amount)
          : undefined;
      case 'trap':
        return typeof msg.apt === 'string' && Number.isInteger(msg.n)
          ? room.trap(self.id, msg.apt, msg.n)
          : undefined;
      case 'disarm':
        return typeof msg.apt === 'string' && Number.isInteger(msg.n)
          ? room.disarm(self.id, msg.apt, msg.n)
          : undefined;
      case 'smash':
        return typeof msg.apt === 'string' ? room.smash(self.id, msg.apt) : undefined;
      case 'tie':
        return typeof msg.apt === 'string' ? room.tie(self.id, msg.apt) : undefined;
      case 'ko':
        return typeof msg.apt === 'string' ? room.ko(self.id, msg.apt) : undefined;
      case 'unlock':
        return typeof msg.apt === 'string' && SECRET_KINDS.includes(msg.secret)
          ? room.unlock(self.id, msg.apt, msg.secret)
          : undefined;
      case 'rummage':
        return typeof msg.apt === 'string' && Number.isInteger(msg.n)
          ? room.rummage(self.id, msg.apt, msg.n)
          : undefined;
      case 'walker':
        return room.walker(self.id, msg.i, msg.push);
      case 'npcs':
        return room.setNpcs(self.id, msg.npcs);
      case 'arrest':
        return room.arrest(self.id, msg.id, msg.by);
      case 'fall':
        return room.fall(self.id, msg.pos, msg.yaw, msg.push);
      case 'whack':
        return room.whack(self.id, msg.target, msg.push);
      case 'seat':
        return room.seat(self.id, msg.seat);
      case 'car':
        return room.driveCar(self.id, msg);
      case 'carCtl':
        return room.carCtl(self.id, msg);
      case 'garage':
        return room.garageDo(self.id, msg.action);
      case 'lift':
        return room.lift(self.id, msg.body);
      case 'hurl':
        return room.hurl(self.id, msg.pos, msg.vel);
      case 'landed':
        return room.landed(self.id, msg.body, msg.pos, msg.fall);
      case 'stow':
        return room.stow(self.id, msg.item, msg.pos, msg.rot);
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
        if (self.lift && isVec(msg.lift)) self.lift.pos = msg.lift;
        self.weapon = msg.weapon === 'pistola' || msg.weapon === 'fucile' ? msg.weapon : undefined;
    }
  };
  // un messaggio storto (client vecchio, o inventato) si butta: non deve far cadere la partita di tutti
  ws.on('message', (raw) => {
    onMessage(raw).catch((err: unknown) => console.error('messaggio scartato:', err));
  });

  ws.on('close', () => {
    if (room && self) room.leave(self.id, ws);
  });
}

function createRoom(id: string, gang: string) {
  const room = new Room(id, gang, () => {
    rooms.delete(id);
    dropTapes(room);
  });
  rooms.set(id, room);
  return room;
}

server.listen(env.port, () => {
  console.log(`server su http://localhost:${env.port}`);
  if (!env.clientId || !env.clientSecret) {
    console.warn(
      'VITE_DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET mancanti: funziona solo la modalità mock',
    );
  }
});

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
