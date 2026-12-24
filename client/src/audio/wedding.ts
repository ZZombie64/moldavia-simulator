import slowUrl from './musica/hora-miresii-lenta.mp3?url';
import danceUrl from './musica/hora-miresii-ballo.mp3?url';
import { speaker } from './sfx';

// La banda della festa di nozze (game/party.ts): «Hora miresii», la hora della sposa, melodia popolare suonata da una
// fanfara di paese (la fa suoni/nozze.py). Lenta mentre si mangia, al doppio quando parte il ballo. Sta sull'orologio
// della festa: tutti sentono la stessa nota, e le mani battono a tempo.

/** quanto dura una battuta del ballo (s); la hora lenta ne tiene una ogni due */
export const BAND_BAR = 1.6;
/** fin dove si sente (m) */
const RANGE = 55;
const LEVEL = 0.55;

export function createWeddingBand() {
  const tracks = new Map<string, { el: HTMLAudioElement; out: ReturnType<typeof speaker> }>();
  let checkAt = 0;
  const track = (url: string) => {
    let tr = tracks.get(url);
    if (!tr) {
      const el = new Audio(url);
      const out = speaker(el, 'music');
      if (!out) return null; // l'audio parte col primo clic
      el.volume = LEVEL;
      tracks.set(url, (tr = { el, out }));
    }
    return tr;
  };
  const stop = () => {
    for (const { el } of tracks.values()) if (!el.paused) el.pause();
  };
  return {
    /** dist: quanto è lontano chi ascolta; since: da quanto va questo pezzo (s); dance: il ballo, o la hora lenta */
    update(pos: [number, number, number], dist: number, since: number, dance: boolean) {
      if (dist > RANGE) return stop();
      const url = dance ? danceUrl : slowUrl;
      const tr = track(url);
      if (!tr) return;
      for (const [u, other] of tracks) if (u !== url && !other.el.paused) other.el.pause();
      tr.out!.set(pos, RANGE, 1);
      const { el } = tr;
      const now = performance.now();
      if ((now < checkAt && !el.paused) || el.error || !el.duration) return;
      checkAt = now + 1000;
      if (since > el.duration - 0.1) return;
      if (Math.abs(el.currentTime - since) > 0.25) el.currentTime = since;
      if (el.paused) void el.play().catch(() => {});
    },
    stop,
    dispose() {
      stop();
      for (const { el } of tracks.values()) el.removeAttribute('src');
      tracks.clear();
    },
    /** per le prove */
    debug: () =>
      [...tracks].map(([u, { el }]) => [u.split('/').pop(), el.paused, +el.currentTime.toFixed(2)]),
  };
}
