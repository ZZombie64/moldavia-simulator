import { randomBytes } from 'node:crypto';
import express, { type Express } from 'express';
import { L, T, TAPE_MAX_MB } from '@game/shared';

import type { Room } from './room.js';

const FRONT_ONLY = T(() =>
  L(
    'La cassetta la mette chi sta davanti.',
    'Only the people in the front seats can put on a tape.',
  ),
);

// Le cassette da file: chi sta davanti carica una canzone, il server la tiene in memoria e gli altri la
// scaricano da qui. Passa dallo stesso indirizzo del gioco, quindi suona anche dentro Discord. Niente
// su disco: restano le ultime due di ogni stanza, e spariscono quando la stanza si svuota.

interface Tape {
  room: Room;
  type: string;
  body: Buffer;
}
const tapes = new Map<string, Tape>();

/** il tipo lo dicono i primi byte, non il nome: passa solo audio vero */
function audioType(b: Buffer): string | null {
  const tag = (at: number, s: string) => b.toString('latin1', at, at + s.length) === s;
  if (b.length < 1024) return null;
  if (tag(0, 'ID3')) return 'audio/mpeg';
  if (tag(0, 'OggS')) return 'audio/ogg';
  if (tag(0, 'fLaC')) return 'audio/flac';
  if (tag(0, 'RIFF') && tag(8, 'WAVE')) return 'audio/wav';
  if (tag(4, 'ftyp')) return 'audio/mp4';
  if (b[0] === 0xff && (b[1]! & 0xf6) === 0xf0) return 'audio/aac';
  if (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0) return 'audio/mpeg';
  return null;
}

export function dropTapes(room: Room, keep = 0) {
  const mine = [...tapes].filter(([, t]) => t.room === room);
  for (const [id] of mine.slice(0, mine.length - keep)) tapes.delete(id);
}

export function mountTapes(app: Express, rooms: Map<string, Room>) {
  const body = express.raw({ type: () => true, limit: TAPE_MAX_MB * 1024 * 1024 });
  app.post('/api/tape', (req, res) => {
    // la chiave arriva col benvenuto: carica solo chi è in partita, e solo dai posti davanti
    const key = req.get('x-key') ?? '';
    const room = [...rooms.values()].find((r) => r.userOfKey(key));
    const user = room?.userOfKey(key);
    if (!room || !user || !room.canPlayTape(user)) {
      // il resto del file si butta via man mano: chiudendo subito, il browser non leggerebbe la risposta
      req.on('end', () => res.status(403).json({ error: FRONT_ONLY }));
      return void req.resume();
    }
    // solo dopo il controllo si accettano i megabyte
    body(req, res, (err?: unknown) => {
      if (err)
        return void res.status(413).json({
          error: T(() =>
            L(
              `Troppo grande: al massimo ${TAPE_MAX_MB} MB.`,
              `Too big: ${TAPE_MAX_MB} MB at most.`,
            ),
          ),
        });
      const type = Buffer.isBuffer(req.body) ? audioType(req.body) : null;
      if (!type)
        return void res.status(415).json({
          error: T(() =>
            L(
              'Non sembra una canzone: prova con un MP3.',
              'That doesn’t look like a song: try an MP3.',
            ),
          ),
        });
      let name = 'senza titolo';
      try {
        name =
          decodeURIComponent(req.get('x-name') ?? '')
            .replace(/\.\w{1,5}$/, '')
            .trim()
            .slice(0, 60) || name;
      } catch {
        // nome storto: resta senza titolo
      }
      const id = randomBytes(16).toString('hex');
      // sceso, arrestato o uscito mentre caricava
      if (!room.playFile(user, id, name)) return void res.status(403).json({ error: FRONT_ONLY });
      tapes.set(id, { room, type, body: req.body as Buffer });
      dropTapes(room, 2);
      res.json({ ok: true });
    });
  });
  app.get('/api/tape/:id', (req, res) => {
    const t = tapes.get(req.params.id);
    if (!t) return void res.status(404).end();
    res.set({
      'Content-Type': t.type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600',
    });
    res.end(t.body);
  });
}
