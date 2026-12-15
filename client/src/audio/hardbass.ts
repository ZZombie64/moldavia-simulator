// «Semințe pe asfalt»: la canzone della terza stazione, hardbass moldavo composto per il gioco. Cassa dritta a
// 150 battute, basso che rimbalza in levare, synth stridulo che ripete il suo giro, e ogni tanto la banda che grida
// (senza parole: solo «hei!» e «oi!»). Niente file e niente campioni di altre canzoni: tamburi e voce si calcolano
// qui una volta sola, il resto sono oscillatori. Chi la suona (createRadio in sfx.ts) chiama play() a ogni sedicesimo.
import { mulberry32 } from '@game/shared';

/** durata di un sedicesimo: 150 battute al minuto */
export const HARDBASS_BEAT = 60 / 150 / 4;

/** la fondamentale di ogni battuta, in semitoni sopra il la: la minore, fa, do, sol */
const PROGRESSION = [0, -4, 3, -2];

interface Section {
  kick: boolean;
  /** basso in levare, che rimbalza */
  bass: boolean;
  /** basso lungo, una nota per battuta (negli stacchi, quando non rimbalza) */
  drone: boolean;
  /** il giro del synth stridulo: quale frase, o niente */
  lead: 'a' | 'b' | null;
  /** grida della banda */
  shout: boolean;
  /** il rumore che sale prima che torni la cassa */
  rise: boolean;
  hats: 'closed' | 'full';
  clap: boolean;
}

/** il giro del synth, una battuta: semitoni sopra la fondamentale (. tace) */
const LEADS: Record<'a' | 'b', string[]> = {
  a: '0 . 0 12 . 0 10 . 0 . 0 12 . 15 14 12'.split(' '),
  b: '0 . 0 12 . 0 10 . 7 . 7 8 . 7 5 3'.split(' '),
};

const S = (o: Partial<Section>): Section => ({
  kick: true,
  bass: true,
  drone: false,
  lead: null,
  shout: false,
  rise: false,
  hats: 'full',
  clap: true,
  ...o,
});
export const SECTIONS: Record<string, Section> = {
  // la cassa da sola col charleston, poi il basso
  intro: S({ bass: false, hats: 'closed', clap: false }),
  build: S({ hats: 'closed' }),
  drop: S({ lead: 'a' }),
  drop2: S({ lead: 'b', shout: true }),
  // lo stacco: prima senza cassa col synth da solo, poi il rumore che sale e riporta tutto
  calm: S({ kick: false, bass: false, drone: true, lead: 'b', hats: 'closed', clap: false }),
  break: S({
    kick: false,
    bass: false,
    drone: true,
    lead: 'a',
    hats: 'closed',
    clap: false,
    rise: true,
  }),
  outro: S({ lead: null, hats: 'closed' }),
};
/** sedici sezioni da 6,4 secondi: un minuto e 42 */
export const FORM =
  'intro build drop drop2 drop drop2 calm break drop drop2 drop drop2 build drop2 outro outro'.split(
    ' ',
  );
/** una sezione: quattro battute da sedici sedicesimi */
const SECTION_STEPS = 64;
/** sedicesimi in un giro intero */
export const HARDBASS_STEPS = FORM.length * SECTION_STEPS;

// ---- gli strumenti, calcolati alla prima accensione
interface Kit {
  kick: AudioBuffer;
  clap: AudioBuffer;
  hat: AudioBuffer;
  open: AudioBuffer;
  rise: AudioBuffer;
  /** voce gridata: «hei» e «oi» */
  hey: AudioBuffer;
  oy: AudioBuffer;
}
let kit: Kit | null = null;

function makeKit(c: BaseAudioContext): Kit {
  const sr = c.sampleRate;
  // seme fisso: il suono è lo stesso per tutti
  const rnd = mulberry32(150);
  const white = () => rnd() * 2 - 1;
  const make = (secs: number, f: (t: number) => number) => {
    const buf = c.createBuffer(1, Math.floor(sr * secs), sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = f(i / sr);
    let top = 0;
    for (const v of d) top = Math.max(top, Math.abs(v));
    for (let i = 0; i < d.length; i++) d[i]! /= top;
    return buf;
  };
  /** grido senza parole: una voce rauca che scende, passata per due formanti, con l'«h» davanti */
  const shout = (f1: number, f2: number, to1: number, to2: number) => {
    // risonatori a due poli, uno per formante, aggiornati campione per campione
    const res = () => ({ y1: 0, y2: 0 });
    const a = res(),
      b = res();
    const step = (r: { y1: number; y2: number }, x: number, f: number, bw: number) => {
      const rr = Math.exp((-Math.PI * bw) / sr);
      const y = x + 2 * rr * Math.cos((2 * Math.PI * f) / sr) * r.y1 - rr * rr * r.y2;
      r.y2 = r.y1;
      r.y1 = y;
      return y * (1 - rr);
    };
    let ph = 0;
    return make(0.34, (t) => {
      const k = Math.min(1, t / 0.3);
      const pitch = 210 - 60 * k;
      ph += pitch / sr;
      // corde vocali tirate: un'onda a dente di sega con un po' di aria
      const src = (ph % 1) * 2 - 1 + white() * 0.25;
      const h = t < 0.04 ? white() * (1 - t / 0.04) : 0;
      const env = Math.min(1, t / 0.02) * Math.min(1, (0.34 - t) / 0.08);
      const x = src * env + h * 0.6;
      const v = step(a, x, f1 + (to1 - f1) * k, 90) + 0.7 * step(b, x, f2 + (to2 - f2) * k, 120);
      return Math.tanh(v * 3);
    });
  };
  return {
    // cassa dura: scende da 260 a 50 Hz, tagliata secca e saturata, col clic davanti
    kick: make(0.22, (t) => {
      const ph = 2 * Math.PI * (50 * t + (210 / 30) * (1 - Math.exp(-30 * t)));
      const body = Math.sin(ph) * Math.exp(-t * 14);
      return Math.tanh(body * 3.5) + white() * 0.4 * Math.exp(-t * 600);
    }),
    // battimani: tre schiocchi ravvicinati e una coda di rumore
    clap: make(0.22, (t) => {
      const burst = [0, 0.011, 0.022].reduce(
        (s, at) => s + (t >= at ? Math.exp(-(t - at) * 220) : 0),
        0,
      );
      return white() * (burst * 0.8 + 0.35 * Math.exp(-t * 18));
    }),
    hat: make(0.05, (t) => white() * Math.exp(-t * 90)),
    open: make(0.18, (t) => white() * Math.exp(-t * 18) * Math.min(1, (0.18 - t) / 0.03)),
    // il rumore che sale per quattro battute, sempre più forte
    rise: make(
      HARDBASS_BEAT * SECTION_STEPS,
      (t) => white() * (t / (HARDBASS_BEAT * SECTION_STEPS)) ** 2,
    ),
    hey: shout(530, 1850, 600, 2000),
    oy: shout(520, 880, 450, 1900),
  };
}

/** Un'esecuzione attaccata a una radio. stop() zittisce e scollega tutto. */
export function createHardbass(c: BaseAudioContext, dest: AudioNode) {
  if (kit?.kick.sampleRate !== c.sampleRate) kit = makeKit(c);
  const k = kit!;
  const bus = c.createGain();
  // alla pari con le altre stazioni (misurato col filtro dell'altoparlante, vedi il diario)
  bus.gain.value = 0.3;
  bus.connect(dest);
  // il synth stridulo: due denti di sega stonati, un filtro stretto che apre e chiude
  const screech = c.createBiquadFilter();
  screech.type = 'bandpass';
  screech.frequency.value = 1800;
  screech.Q.value = 2.5;
  const wobble = c.createOscillator();
  wobble.frequency.value = 150 / 60 / 2; // apre e chiude ogni due battiti
  const depth = c.createGain();
  depth.gain.value = 900;
  wobble.connect(depth).connect(screech.frequency);
  wobble.start();
  screech.connect(bus);
  const live = new Set<AudioScheduledSourceNode>();

  const run = (s: AudioScheduledSourceNode, g: GainNode, t: number, end: number) => {
    live.add(s);
    s.onended = () => {
      live.delete(s);
      s.disconnect();
      g.disconnect();
    };
    s.start(t);
    s.stop(end);
  };
  const hit = (buf: AudioBuffer, t: number, gain: number, rate = 1) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(g).connect(bus);
    run(src, g, t, t + buf.duration / rate);
  };
  const osc = (
    t: number,
    f: number,
    dur: number,
    gain: number,
    type: OscillatorType,
    to: AudioNode,
    detune = 0,
    slide = 0,
  ) => {
    const o = c.createOscillator();
    o.type = type;
    o.detune.value = detune;
    // il basso entra scivolando da sotto: è il suo «rimbalzo»
    o.frequency.setValueAtTime(f * (1 - slide), t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.setValueAtTime(gain, t + dur * 0.6);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g).connect(to);
    run(o, g, t, t + dur + 0.01);
  };
  /** semitoni sopra il la */
  const hz = (base: number, semi: number) => base * 2 ** (semi / 12);

  return {
    /** suona il sedicesimo numero step (0..HARDBASS_STEPS) al tempo t */
    play(step: number, t: number) {
      const name = FORM[Math.floor(step / SECTION_STEPS)]!;
      const s = SECTIONS[name]!;
      const at = step % SECTION_STEPS;
      const bar = at >> 4;
      const i = at % 16;
      const beat = HARDBASS_BEAT;
      const root = PROGRESSION[bar]!;
      /** l'ultima battuta prima di una sezione: la cassa si ferma, si respira */
      const gap = bar === 3 && i >= 12 && s.kick && name !== 'outro';

      // ---- batteria
      if (s.kick && i % 4 === 0 && !gap) hit(k.kick, t, 1);
      if (s.clap && (i === 4 || i === 12)) hit(k.clap, t, 0.5);
      if (i % 4 === 2) hit(k.open, t, s.hats === 'full' ? 0.35 : 0.22);
      else if (i % 2 === 1) hit(k.hat, t, 0.18);
      if (s.rise && at === 0) hit(k.rise, t, 0.35);

      // ---- basso in levare: tra un colpo di cassa e l'altro, sulla fondamentale (sta sopra i 110 Hz,
      // se no l'altoparlante della portiera non lo fa sentire)
      if (s.bass && i % 4 === 2 && !gap) {
        const f = hz(110, root);
        osc(t, f, beat * 1.7, 0.32, 'sawtooth', bus, 0, 0.12);
        osc(t, f * 2, beat * 1.7, 0.12, 'square', bus, 7, 0.12);
      }

      if (s.drone && i === 0) {
        const f = hz(110, root);
        osc(t, f, beat * 15.5, 0.3, 'sawtooth', bus);
        osc(t, f * 1.5, beat * 15.5, 0.12, 'square', bus, 5);
      }

      // ---- il giro del synth, un'ottava sopra il la di mezzo
      if (s.lead) {
        const n = LEADS[s.lead][i]!;
        if (n !== '.') {
          const f = hz(440, root + Number(n));
          osc(t, f, beat * 0.9, 0.26, 'sawtooth', screech, -14);
          osc(t, f, beat * 0.9, 0.26, 'sawtooth', screech, 14);
        }
      }

      // ---- la banda che grida: «hei!» sui battiti in levare della seconda e della quarta battuta,
      // e tre «oi!» di fila alla fine della sezione
      if (s.shout) {
        if ((bar === 1 || bar === 3) && i === 8) hit(k.hey, t, 0.4);
        if (bar === 3 && (i === 0 || i === 2 || i === 4)) hit(k.oy, t, 0.36, i === 4 ? 0.9 : 1);
      }
    },
    stop() {
      const t = c.currentTime;
      bus.gain.setTargetAtTime(0, t, 0.01);
      for (const s of live) s.stop(t + 0.06);
      wobble.stop(t + 0.06);
      wobble.onended = () => {
        for (const n of [bus, screech, wobble, depth]) n.disconnect();
      };
    },
    /** note vive o già programmate (per le prove) */
    get voices() {
      return live.size;
    },
  };
}
