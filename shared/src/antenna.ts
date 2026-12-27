import type { Lang } from './lang';

// L'antenna: come arriva YouTube a chi gioca dentro Discord, dove YouTube è bloccato. Uno della banda apre la pagina
// dell'antenna nel browser (client/antenna.html): lì gira il riproduttore ufficiale, e il browser condivide quella scheda
// col gioco. Il server passa immagini e suono agli altri (server/src/antenna.ts) senza toccarli né tenerli.

export const ANTENNA_PATH = '/api/antenna';
/** un messaggio dell'antenna, al massimo */
export const ANTENNA_MAX = 512 * 1024;

/** dove si vede: sul televisore del garage o nell'autoradio */
export type AirOn = 'tv' | 'tape';

/** Quello che il server dice a tutti, una volta al secondo e a ogni cambio. */
export interface AntennaNews {
  /** cosa va adesso, e a che secondo; stop: in pausa */
  what: { on: AirOn; id: string; t: number; stop?: boolean } | null;
  /** c'è un'antenna accesa */
  live: boolean;
  /** quanti guardano: se non c'è nessuno l'antenna non trasmette */
  watchers: number;
}

/** Il primo messaggio di chi si collega: l'antenna col suo codice, chi guarda con la chiave del suo posto. */
export type AntennaHello = { send: string } | { watch: string };

/** La risposta a chi chiede la pagina dell'antenna. */
export interface AntennaLink {
  url: string;
  live: boolean;
}

/** il codice sta dopo il #: non arriva a nessun server e non finisce nei registri */
export const antennaHash = (token: string, lang: Lang) => `#${token}.${lang}`;

/** Un pezzo d'immagine o di suono. at: millisecondi, l'orologio di chi trasmette. */
export interface AirPacket {
  kind: 'audio' | 'video' | 'key';
  at: number;
  data: Uint8Array;
}
const KINDS = ['audio', 'video', 'key'] as const;
const HEAD = 2;
const PACKET_HEAD = 13;

// Un messaggio: [comincia con un'immagine intera, dove va] e poi i pezzi, ognuno [tipo, lunghezza, momento, dati].
export function packAir(on: AirOn, packets: readonly AirPacket[]): Uint8Array<ArrayBuffer> {
  const size = packets.reduce((n, p) => n + PACKET_HEAD + p.data.length, HEAD);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  out[0] = packets[0]?.kind === 'key' ? 1 : 0;
  out[1] = on === 'tape' ? 1 : 0;
  let at = HEAD;
  for (const p of packets) {
    out[at] = KINDS.indexOf(p.kind);
    view.setUint32(at + 1, p.data.length);
    view.setFloat64(at + 5, p.at);
    out.set(p.data, at + PACKET_HEAD);
    at += PACKET_HEAD + p.data.length;
  }
  return out;
}

/** da qui si può cominciare a guardare: il messaggio si apre con un'immagine intera */
export const startsWhole = (msg: Uint8Array) => msg[0] === 1;

export function unpackAir(msg: Uint8Array): { on: AirOn; packets: AirPacket[] } {
  const view = new DataView(msg.buffer, msg.byteOffset, msg.byteLength);
  const packets: AirPacket[] = [];
  let at = HEAD;
  while (at + PACKET_HEAD <= msg.length) {
    const kind = KINDS[msg[at]!];
    const end = at + PACKET_HEAD + view.getUint32(at + 1);
    if (!kind || end > msg.length) break; // rovinato: il resto si butta
    packets.push({ kind, at: view.getFloat64(at + 5), data: msg.subarray(at + PACKET_HEAD, end) });
    at = end;
  }
  return { on: msg[1] === 1 ? 'tape' : 'tv', packets };
}
