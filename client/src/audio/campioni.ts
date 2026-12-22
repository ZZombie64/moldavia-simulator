// Il lettore degli effetti sonori: campioni registrati (suoni/effetti.mp3, tutti in fila) con più varianti per suono,
// pescate senza ripetere l'ultima. Li genera suoni/genera.py: lì stanno la forma e il volume di ognuno.
// Da dove arrivano (distanza, panorama, eco) lo decide sfx.ts.
import url from './suoni/effetti.mp3?url';
import index from './suoni/effetti.json';

export type Sound = keyof typeof index;
/** dove comincia (s), quanto dura (s), volume */
const INDEX = index as unknown as Record<Sound, [number, number, number][]>;

let ctx: AudioContext | null = null;
let buffer: AudioBuffer | null = null;
/** di quanto il lettore del browser ha spostato il file: lo dice il colpo messo all'inizio */
let shift = 0;
const last = new Map<Sound, number>();

export function loadSamples(c: AudioContext) {
  if (ctx) return;
  ctx = c;
  void fetch(url)
    .then((r) => r.arrayBuffer())
    .then((a) => c.decodeAudioData(a))
    .then((b) => {
      const d = b.getChannelData(0);
      const end = Math.min(d.length, Math.round(b.sampleRate * 0.25));
      let i = 0;
      while (i < end && Math.abs(d[i]!) < 0.4) i++;
      shift = i < end ? i / b.sampleRate : 0.05;
      buffer = b;
    })
    .catch(() => console.warn('effetti sonori non caricati'));
}

export interface Play {
  /** quando, sull'orologio dell'audio (di norma adesso) */
  at?: number;
  gain?: number;
  /** altezza e velocità; di norma cambia di un soffio ogni volta */
  rate?: number;
  /** gira in tondo per tanti secondi (solo per gli anelli: argano, fusa) */
  loop?: number;
}

/** quante volte ha suonato ognuno (per le prove) */
const played: Partial<Record<Sound, number>> = {};

/** Suona un campione in dest. Finché il file non è arrivato, silenzio. */
export function play(name: Sound, dest: AudioNode | null, o: Play = {}) {
  if (!ctx || !buffer || !dest) return;
  played[name] = (played[name] ?? 0) + 1;
  const takes = INDEX[name];
  let k = Math.floor(Math.random() * takes.length);
  if (takes.length > 1 && k === last.get(name)) k = (k + 1) % takes.length;
  last.set(name, k);
  const [start, dur, level] = takes[k]!;
  const t = Math.max(o.at ?? 0, ctx.currentTime);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = (o.rate ?? 1) * (0.97 + Math.random() * 0.06);
  const g = ctx.createGain();
  const v = level * (o.gain ?? 1);
  src.connect(g).connect(dest);
  if (!o.loop) {
    g.gain.value = v;
    src.start(t, shift + start, dur);
    return;
  }
  src.loop = true;
  src.loopStart = shift + start;
  src.loopEnd = shift + start + dur;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.12);
  g.gain.setValueAtTime(v, t + Math.max(0.12, o.loop - 0.15));
  g.gain.linearRampToValueAtTime(0, t + Math.max(0.27, o.loop));
  src.start(t, shift + start);
  src.stop(t + Math.max(0.27, o.loop) + 0.05);
}

/** per le prove */
export const samplesDebug = () => ({ ready: !!buffer, shift, played });
