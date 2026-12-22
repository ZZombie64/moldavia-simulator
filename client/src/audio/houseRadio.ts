import url from './musica/nikada-neces-biti-zena.m4a?url';
import { listenerPos, speaker } from './sfx';

// La radio sovietica delle case (Phil, 22 dicembre): va da sola, sempre con la stessa canzone («Никада нећеш бити
// жена», il file l'ha dato Phil), finché qualcuno non la prende. Dal pianerottolo si sente ovattata: è così che si
// capisce in che casa sta. Suona solo la più vicina, a tempo per tutti sull'orologio del server.

/** fin dove si sente (m): dalle scale, un paio di piani sopra e sotto */
const RANGE = 16;
/** quanto è forte il file: come le stazioni dell'autoradio che suonano un file */
const LEVEL = 0.6;

export interface HouseRadioAt {
  pos: { x: number; y: number; z: number };
  /** quanto arriva netta: 1 nella stessa casa, meno con la porta aperta, solo i bassi con la porta chiusa */
  open: number;
}

export function createHouseRadio() {
  let el: HTMLAudioElement | null = null;
  let out: ReturnType<typeof speaker> = null;
  let checkAt = 0;

  return {
    update(radios: Iterable<HouseRadioAt>, serverNow: () => number) {
      const l = listenerPos();
      let near: HouseRadioAt | null = null;
      let dist = RANGE;
      for (const r of radios) {
        const d = Math.hypot(r.pos.x - l.x, r.pos.y - l.y, r.pos.z - l.z);
        if (d < dist) [near, dist] = [r, d];
      }
      if (!near) {
        if (el && !el.paused) el.pause();
        return;
      }
      if (!el) {
        const a = new Audio(url);
        out = speaker(a);
        if (!out) return; // l'audio parte col primo clic
        el = a;
        el.loop = true;
        el.volume = LEVEL;
      }
      out!.set([near.pos.x, near.pos.y, near.pos.z], RANGE, near.open);
      const now = performance.now();
      if (now < checkAt || el.error || !el.duration) return;
      checkAt = now + 1000;
      const len = el.duration;
      const want = (serverNow() / 1000) % len;
      const off = Math.abs(el.currentTime - want);
      if (off > 0.4 && len - off > 0.4) el.currentTime = want;
      if (el.paused) void el.play().catch(() => {});
    },
    dispose() {
      el?.pause();
      el?.removeAttribute('src');
      el = null;
      out = null;
    },
    /** per le prove */
    debug: () => ({
      playing: !!el && !el.paused,
      t: el?.currentTime,
      len: el?.duration,
      err: el?.error?.message,
    }),
  };
}
