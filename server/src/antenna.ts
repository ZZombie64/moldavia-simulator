import { randomBytes } from 'node:crypto';
import {
  ANTENNA_MAX,
  RADIO_TAPE,
  isLang,
  antennaHash,
  startsWhole,
  tvTime,
  type AntennaHello,
  type AntennaLink,
  type AntennaNews,
} from '@game/shared';
import type { Room } from './room.js';

// L'antenna (shared/src/antenna.ts): uno trasmette la sua scheda del browser, il server passa tutto a chi guarda da dentro
// Discord. Ha connessioni sue, così le immagini non fanno la coda davanti ai messaggi del gioco. Non si tiene niente: i
// pezzi passano e basta.

/** quello che serve di una connessione, con Node e con Cloudflare */
export interface AntennaSocket {
  send(data: string | Uint8Array): void;
  close(code?: number, reason?: string): void;
}

interface Watcher {
  ws: AntennaSocket;
  sent: number;
  /** quanti ne ha già ricevuti: lo dice lui */
  got: number;
  /** aspetta un'immagine intera per (ri)cominciare */
  waiting: boolean;
}

interface Antenna {
  room: Room;
  token: string;
  /** le pagine aperte nel browser, e quella che sta trasmettendo */
  pages: Set<AntennaSocket>;
  sender: AntennaSocket | null;
  watchers: Set<Watcher>;
  timer?: ReturnType<typeof setInterval>;
  /** quello detto l'ultima volta, senza il tempo che passa */
  said: string;
  /** byte arrivati in questo secondo */
  bytes: number;
}

/** messaggi in viaggio verso uno con la linea lenta (circa 4 secondi): oltre, si salta alla prossima immagine intera */
const BEHIND = 40;
/** più di così al secondo non è una scheda del browser */
const MAX_RATE = 1024 * 1024;
/** i codici di chiusura che la pagina dell'antenna conosce */
const GONE = 4404;
const REPLACED = 4000;

const antennas = new Map<Room, Antenna>();

function antennaOf(room: Room) {
  let a = antennas.get(room);
  if (!a) {
    const token = randomBytes(16).toString('hex');
    a = { room, token, pages: new Set(), sender: null, watchers: new Set(), said: '', bytes: 0 };
    antennas.set(room, a);
  }
  return a;
}

/** cosa si trasmette: la canzone se c'è qualcuno in macchina ad ascoltarla, se no il televisore */
function onAir({ car, garage }: Room): AntennaNews['what'] {
  const { tv } = garage.state;
  const song = car.radio === RADIO_TAPE && !car.tape?.file ? car.tape : undefined;
  if (song && (!tv || car.seats.some(Boolean))) return { on: 'tape', id: song.id, t: song.t };
  if (!tv) return null;
  return {
    on: 'tv',
    id: tv.id,
    t: tvTime(tv, Date.now()),
    stop: tv.stop !== undefined || undefined,
  };
}

function tell(a: Antenna, always = true) {
  const what = onAir(a.room);
  const news: AntennaNews = { what, live: !!a.sender, watchers: a.watchers.size };
  const short = JSON.stringify({ ...news, what: what && [what.on, what.id, what.stop] });
  if (!always && short === a.said) return;
  a.said = short;
  const text = JSON.stringify(news);
  for (const p of a.pages) p.send(text);
  for (const w of a.watchers) w.ws.send(text);
}

/** il giro: un quarto di secondo, così un video nuovo si vede subito; le notizie intere una volta al secondo */
function wake(a: Antenna) {
  let turn = 0;
  a.timer ??= setInterval(() => {
    turn = (turn + 1) % 4;
    if (!turn) a.bytes = 0;
    tell(a, !turn);
  }, 250);
}
function rest(a: Antenna) {
  if (a.pages.size || a.watchers.size) return;
  clearInterval(a.timer);
  a.timer = undefined;
}

/** la pagina dell'antenna per chi è in partita. origin: dove sta il gioco nel browser, fuori da Discord */
export function antennaLink(
  rooms: Map<string, Room>,
  key: string,
  origin: string,
  lang: string,
): AntennaLink | null {
  const room = [...rooms.values()].find((r) => r.userOfKey(key));
  if (!room) return null;
  const a = antennaOf(room);
  const hash = antennaHash(a.token, isLang(lang) ? lang : 'it');
  return { url: `${origin}/antenna.html${hash}`, live: !!a.sender };
}

/** la stanza si è svuotata */
export function dropAntenna(room: Room) {
  const a = antennas.get(room);
  if (!a) return;
  antennas.delete(room);
  clearInterval(a.timer);
  for (const p of a.pages) p.close(GONE, 'room closed');
  for (const w of a.watchers) w.ws.close(GONE, 'room closed');
}

/** Una connessione dell'antenna: il primo messaggio dice chi è. */
export function handleAntenna(ws: AntennaSocket, rooms: Map<string, Room>) {
  let a: Antenna | undefined;
  let watcher: Watcher | undefined;

  const hello = (text: string) => {
    let m: Partial<{ send: unknown; watch: unknown }> | null = null;
    try {
      m = JSON.parse(text) as Partial<Record<keyof (AntennaHello & object), unknown>>;
    } catch {
      // non è un saluto: si chiude qui sotto
    }
    if (typeof m?.send === 'string') {
      a = [...antennas.values()].find((x) => x.token === m.send);
      if (!a) return ws.close(GONE, 'no such room');
      a.pages.add(ws);
    } else {
      const key = m?.watch;
      const room =
        typeof key === 'string' && [...rooms.values()].find((r) => r.userOfKey(key) !== null);
      if (!room) return ws.close(GONE, 'no such player');
      a = antennaOf(room);
      watcher = { ws, sent: 0, got: 0, waiting: true };
      a.watchers.add(watcher);
    }
    wake(a);
    tell(a);
  };

  /** la pagina comincia (o smette) di trasmettere: vale l'ultima che accende */
  const onAirNow = (on: boolean) => {
    if (!a || on === (a.sender === ws)) return;
    const old = a.sender;
    if (on) old?.close(REPLACED, 'replaced');
    else if (old !== ws) return;
    a.sender = on ? ws : null;
    for (const w of a.watchers) w.waiting = true;
    tell(a);
  };

  return {
    text(data: string) {
      if (data.length > 200) return;
      if (!a) return hello(data);
      if (!watcher) return onAirNow(data === '1');
      const n = Number(data);
      if (Number.isInteger(n) && n > watcher.got && n <= watcher.sent) watcher.got = n;
    },
    binary(data: Uint8Array) {
      if (!a || a.sender !== ws || data.length > ANTENNA_MAX) return;
      a.bytes += data.length;
      if (a.bytes > MAX_RATE) return;
      const whole = startsWhole(data);
      for (const w of a.watchers) {
        const behind = w.sent - w.got;
        if (behind > BEHIND) w.waiting = true;
        // chi era rimasto indietro riparte solo quando ha quasi smaltito la coda
        if (w.waiting && (!whole || behind > BEHIND / 4)) continue;
        w.waiting = false;
        w.sent++;
        w.ws.send(data);
      }
    },
    close() {
      if (!a) return;
      if (watcher) a.watchers.delete(watcher);
      a.pages.delete(ws);
      if (a.sender === ws) a.sender = null;
      if (antennas.get(a.room) !== a) return;
      tell(a);
      rest(a);
    },
  };
}
