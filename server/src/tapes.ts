import { randomBytes } from 'node:crypto';
import { L, T, TAPE_MAX_MB } from '@game/shared';

import type { Room } from './room.js';

export const FRONT_ONLY = T(() =>
  L(
    'La cassetta la mette chi sta davanti.',
    'Only the people in the front seats can put on a tape.',
    'La cinta la pone quien va delante.',
  ),
);

// Le cassette da file: chi sta davanti carica una canzone, il server la tiene in memoria e gli altri la
// scaricano da qui. Passa dallo stesso indirizzo del gioco, quindi suona anche dentro Discord. Niente
// su disco: restano le ultime due di ogni stanza, e spariscono quando la stanza si svuota. Qui c'è solo la
// logica: le rotte HTTP le fanno tapesExpress.ts (Node) e worker.ts (Cloudflare).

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

export const TOO_BIG = T(() =>
  L(
    `Troppo grande: al massimo ${TAPE_MAX_MB} MB.`,
    `Too big: ${TAPE_MAX_MB} MB at most.`,
    `Demasiado grande: ${TAPE_MAX_MB} MB como mucho.`,
  ),
);

/** chi carica, dalla chiave che arriva col benvenuto: solo chi è in partita, e solo dai posti davanti */
export function tapeSender(rooms: Map<string, Room>, key: string) {
  const room = [...rooms.values()].find((r) => r.userOfKey(key));
  const user = room?.userOfKey(key);
  return room && user && room.driving.canPlayTape(user) ? { room, user } : null;
}

/** la canzone arrivata intera: si controlla che sia audio, si dà il nome e si mette nell'autoradio */
export function addTape(
  room: Room,
  user: string,
  body: Buffer,
  rawName: string,
): { status: number; json: unknown } {
  const type = audioType(body);
  if (!type)
    return {
      status: 415,
      json: {
        error: T(() =>
          L(
            'Non sembra una canzone: prova con un MP3.',
            'That doesn’t look like a song: try an MP3.',
            'No parece una canción: prueba con un MP3.',
          ),
        ),
      },
    };
  let name = 'senza titolo';
  try {
    name =
      decodeURIComponent(rawName)
        .replace(/\.\w{1,5}$/, '')
        .trim()
        .slice(0, 60) || name;
  } catch {
    // nome storto: resta senza titolo
  }
  const id = randomBytes(16).toString('hex');
  // sceso, arrestato o uscito mentre caricava
  if (!room.driving.playFile(user, id, name)) return { status: 403, json: { error: FRONT_ONLY } };
  tapes.set(id, { room, type, body });
  dropTapes(room, 2);
  return { status: 200, json: { ok: true } };
}

export const getTape = (id: string) => tapes.get(id);
