import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, type WebSocket } from 'ws';
import { WS_PATH, type ClientMessage, type PlayerState } from '@game/shared';
import { env } from './env.js';
import { exchangeCode, fetchUser, type DiscordUser } from './discord.js';
import { Room, send } from './room.js';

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

// In produzione il server serve anche il client buildato: un solo URL da mappare.
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (existsSync(clientDist)) app.use(express.static(clientDist));

const server = createServer(app);
const wss = new WebSocketServer({ noServer: true });
const rooms = new Map<string, Room>();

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

  ws.on('message', async (raw) => {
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
        send(ws, { t: 'error', message: (err as Error).message });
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
      case 'move':
        // TODO: per ora il movimento è deciso dal client; validarlo lato server
        if (self.arrested) return;
        self.pos = msg.pos;
        self.yaw = msg.yaw;
        self.carry = msg.carry;
    }
  });

  ws.on('close', () => {
    if (room && self) room.leave(self.id, ws);
  });
}

function createRoom(id: string, gang: string) {
  const room = new Room(id, gang, () => rooms.delete(id));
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
