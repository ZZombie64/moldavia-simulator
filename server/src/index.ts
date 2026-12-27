import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { ANTENNA_MAX, ANTENNA_PATH, WS_PATH } from '@game/shared';
import { antennaLink, handleAntenna } from './antenna.js';
import { env } from './env.js';
import { handleConnection, health, rooms, token } from './game.js';
import { setGangStore } from './gangs.js';
import { gangFile } from './gangsFile.js';
import { mountTapes } from './tapesExpress.js';

// Il server con Node: in locale (npm run dev) e con npm run live. Su Discord gira su Cloudflare: worker.ts.

// Il .env sta nella root del monorepo (lo legge anche Vite).
try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
} catch {
  // nessun .env: si usano le variabili d'ambiente del sistema
}
setGangStore(gangFile());

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json(health());
});

app.post('/api/token', async (req, res) => {
  const r = await token(req.body);
  res.status(r.status).json(r.json);
});

mountTapes(app, rooms);

app.get(ANTENNA_PATH, (req, res) => {
  const proto = req.get('x-forwarded-proto')?.split(',')[0] ?? req.protocol;
  const origin = `${proto}://${req.get('host')}`;
  const link = antennaLink(rooms, req.get('x-key') ?? '', origin, req.get('x-lang') ?? '');
  if (!link) return void res.status(403).end();
  res.set('Cache-Control', 'no-store').json(link);
});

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
const antennaWss = new WebSocketServer({ noServer: true, maxPayload: ANTENNA_MAX });

server.on('upgrade', (req, socket, head) => {
  const path = new URL(req.url ?? '', 'http://x').pathname;
  if (path === ANTENNA_PATH)
    return antennaWss.handleUpgrade(req, socket, head, (ws) => {
      const c = handleAntenna(ws, rooms);
      ws.on('message', (raw, binary) =>
        binary ? c.binary(raw as Buffer) : c.text(raw.toString()),
      );
      ws.on('close', () => c.close());
      ws.on('error', () => ws.close());
    });
  if (path !== WS_PATH) return void socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    const c = handleConnection(ws);
    ws.on('message', (raw) => c.message(raw.toString()));
    ws.on('close', () => c.close());
  });
});

server.listen(env.port, () => {
  console.log(`server su http://localhost:${env.port}`);
  if (!env.clientId || !env.clientSecret) {
    console.warn(
      'VITE_DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET mancanti: funziona solo la modalità mock',
    );
  }
});
