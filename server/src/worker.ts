import { DurableObject } from 'cloudflare:workers';
import { Buffer } from 'node:buffer';
import { ANTENNA_PATH, TAPE_MAX_MB, WS_PATH } from '@game/shared';
import { antennaLink, handleAntenna, type AntennaSocket } from './antenna.js';
import { handleConnection, health, rooms, token } from './game.js';
import { setGangStore } from './gangs.js';
import type { GameSocket } from './socket.js';
import { FRONT_ONLY, TOO_BIG, addTape, getTape, tapeSender } from './tapes.js';

// Il server su Cloudflare (docs/cloudflare.md). I file del gioco (client/dist) li serve Cloudflare da solo;
// tutto quello che sta sotto /api va a un unico Durable Object, «main», che fa quello che faceva il
// processo Node: tiene le stanze in memoria e i salvataggi delle bande nel suo spazio.

interface Env {
  GAME: CfObjectNamespace;
  ASSETS: CfFetcher;
  /** solo per il primo avvio: i salvataggi portati da un altro server (wrangler deploy --var) */
  GANGS_SEED?: string;
}

const MAX_MESSAGE = 64 * 1024; // come maxPayload del server Node

export class GameServer extends DurableObject<Env> {
  constructor(ctx: CfObjectState, env: Env) {
    super(ctx, env);
    const kv = ctx.storage.kv;
    // il seme si scrive subito: le pubblicazioni dopo (dall'azione) non ce l'hanno più
    if (env.GANGS_SEED && kv.get('gangs') === undefined) kv.put('gangs', env.GANGS_SEED);
    setGangStore({
      read: () => kv.get<string>('gangs') ?? null,
      write: (json) => kv.put('gangs', json),
      broken() {
        const old = kv.get<string>('gangs');
        if (old) kv.put(`gangs.rotto.${Date.now()}`, old);
      },
    });
  }

  async fetch(req: Request): Promise<Response> {
    const path = new URL(req.url).pathname;
    if (path === WS_PATH) return this.connect(req);
    if (path === ANTENNA_PATH) return this.antenna(req);
    if (path === '/api/health') return Response.json(health());
    if (path === '/api/token' && req.method === 'POST') {
      const r = await token(await req.json().catch(() => null));
      return Response.json(r.json, { status: r.status });
    }
    if (path === '/api/tape' && req.method === 'POST') return this.upload(req);
    const tape = /^\/api\/tape\/(\w+)$/.exec(path);
    if (tape && req.method === 'GET') {
      const t = getTape(tape[1]!);
      if (!t) return new Response(null, { status: 404 });
      // il Buffer così com'è, senza copiarlo: un oggetto solo tiene tutte le stanze in 128 MB
      return new Response(t.body as unknown as BodyInit, {
        headers: {
          'Content-Type': t.type,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, max-age=3600',
        },
      });
    }
    return new Response('not found', { status: 404 });
  }

  private connect(req: Request) {
    if (req.headers.get('Upgrade') !== 'websocket')
      return new Response('websocket only', { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.accept();
    // lo stesso oggetto per tutta la connessione: la stanza riconosce chi esce confrontandolo
    const sock: GameSocket = {
      get readyState() {
        return server.readyState;
      },
      OPEN: 1,
      send: (data) => server.send(data),
      close: (code, reason) => server.close(code, reason),
    };
    const c = handleConnection(sock);
    server.addEventListener('message', (e) => {
      if (typeof e.data === 'string' && e.data.length <= MAX_MESSAGE) c.message(e.data);
    });
    server.addEventListener('close', () => c.close());
    server.addEventListener('error', () => c.close());
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  /** l'antenna (antenna.ts): con un WebSocket le immagini, se no l'indirizzo della sua pagina */
  private antenna(req: Request) {
    if (req.headers.get('Upgrade') !== 'websocket') {
      const { origin } = new URL(req.url);
      const key = req.headers.get('x-key') ?? '';
      const link = antennaLink(rooms, key, origin, req.headers.get('x-lang') ?? '');
      if (!link) return new Response(null, { status: 403 });
      return Response.json(link, { headers: { 'Cache-Control': 'no-store' } });
    }
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    server.binaryType = 'arraybuffer';
    server.accept();
    const ws: AntennaSocket = {
      send(data) {
        if (server.readyState === 1) server.send(data);
      },
      close: (code, reason) => server.close(code, reason),
    };
    const c = handleAntenna(ws, rooms);
    server.addEventListener('message', ({ data }) => {
      if (typeof data === 'string') c.text(data);
      else c.binary(new Uint8Array(data));
    });
    server.addEventListener('close', () => c.close());
    server.addEventListener('error', () => c.close());
    return new Response(null, { status: 101, webSocket: client } as ResponseInit);
  }

  private async upload(req: Request) {
    const from = tapeSender(rooms, req.headers.get('x-key') ?? '');
    if (!from) return Response.json({ error: FRONT_ONLY }, { status: 403 });
    const max = TAPE_MAX_MB * 1024 * 1024;
    if (Number(req.headers.get('content-length') ?? 0) > max)
      return Response.json({ error: TOO_BIG }, { status: 413 });
    const body = Buffer.from(await req.arrayBuffer());
    if (body.length > max) return Response.json({ error: TOO_BIG }, { status: 413 });
    const r = addTape(from.room, from.user, body, req.headers.get('x-name') ?? '');
    return Response.json(r.json, { status: r.status });
  }
}

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    if (new URL(req.url).pathname.startsWith('/api/'))
      return env.GAME.get(env.GAME.idFromName('main')).fetch(req);
    return env.ASSETS.fetch(req);
  },
};
