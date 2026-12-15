import express, { type Express } from 'express';
import { TAPE_MAX_MB } from '@game/shared';
import type { Room } from './room.js';
import { FRONT_ONLY, TOO_BIG, addTape, getTape, tapeSender } from './tapes.js';

// Le rotte delle cassette con Express (server Node). Su Cloudflare le stesse rotte stanno in worker.ts.
export function mountTapes(app: Express, rooms: Map<string, Room>) {
  const body = express.raw({ type: () => true, limit: TAPE_MAX_MB * 1024 * 1024 });
  app.post('/api/tape', (req, res) => {
    const from = tapeSender(rooms, req.get('x-key') ?? '');
    if (!from) {
      // il resto del file si butta via man mano: chiudendo subito, il browser non leggerebbe la risposta
      req.on('end', () => res.status(403).json({ error: FRONT_ONLY }));
      return void req.resume();
    }
    // solo dopo il controllo si accettano i megabyte
    body(req, res, (err?: unknown) => {
      if (err) return void res.status(413).json({ error: TOO_BIG });
      const file = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const r = addTape(from.room, from.user, file, req.get('x-name') ?? '');
      res.status(r.status).json(r.json);
    });
  });
  app.get('/api/tape/:id', (req, res) => {
    const t = getTape(req.params.id);
    if (!t) return void res.status(404).end();
    res.set({
      'Content-Type': t.type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600',
    });
    res.end(t.body);
  });
}
