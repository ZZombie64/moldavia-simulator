// «They Killed Gramma Over Her Television»: la canzone della quinta stazione, composta per il gioco. Rock malinconico da fine anni
// Ottanta: batteria elettronica, basso in ottavi davanti a tutto, chitarra pulita col chorus, un filo di synth.
// Niente file: gli strumenti sono campioni calcolati qui una volta sola (corde pizzicate e tamburi), e ogni colpo è
// una sorgente e un volume. Chi la suona (createRadio in sfx.ts) chiama play() a ogni ottavo.
import { mulberry32 } from '@game/shared';

/** durata di un ottavo: 132 battute al minuto */
export const BALLAD_BEAT = 60 / 132 / 2;

type Chord = 'Gm' | 'Cm' | 'Dm' | 'D' | 'Eb' | 'F' | 'Bb';
/** le note degli accordi, in semitoni sopra il sol */
export const CHORDS: Record<Chord, readonly [number, number, number]> = {
  Gm: [0, 3, 7],
  Cm: [5, 8, 12],
  Dm: [7, 10, 14],
  D: [7, 11, 14],
  Eb: [8, 12, 15],
  F: [10, 14, 17],
  Bb: [3, 7, 10],
};

interface Section {
  /** un accordo per battuta (4/4) */
  chords: Chord[];
  /** la melodia: semitoni sopra il sol, un valore per ottavo (- tiene, . tace) */
  mel: string;
  /** chi suona la melodia: chitarra bassa (al posto della voce), chitarra alta, synth; ogni nome è uno strato */
  lead: ('low' | 'high' | 'synth')[];
  drums: 'hat' | 'full' | 'half';
  /** da quale battuta entra l'arpeggio */
  arp: number;
  bass: 'run' | 'hold';
  /** quanto si sente il tappeto di synth */
  pad: number;
}

/** la frase della chitarra, quattro battute: apre, fa da ponte e chiude */
const HOOK = '7 - - 3 7 8 7 -  3 - - - 0 3 - .  5 - - 3 5 8 - 7  2 - - - -2 2 - .';
const REST = '. . . . . . . .';

const VERSE: Section = {
  chords: ['Gm', 'Dm', 'Cm', 'Gm', 'Eb', 'Bb', 'Cm', 'Dm'],
  mel: `. . 0 0 3 - 2 0    2 - - -2 -5 - . .   . . 0 0 5 - 3 2   3 - - 2 0 - . .
        . . 3 3 8 - 7 5    7 - - 5 3 - . .    . . 5 5 8 - 7 5   7 - 5 - 2 - . .`,
  lead: ['low'],
  drums: 'full',
  arp: 4,
  bass: 'run',
  pad: 0.6,
};
const CHORUS: Section = {
  chords: ['Eb', 'Bb', 'F', 'Gm', 'Eb', 'Cm', 'Dm', 'Gm'],
  mel: `15 - 15 - 14 12 - 10   10 - - - . 7 10 12   14 - 14 - 12 10 - 12   12 - - - - - . .
        15 - 15 - 17 15 - 14   12 - - - . 12 14 15  14 - - 15 14 - 10 -    12 - - - - - - .`,
  lead: ['high', 'synth'],
  drums: 'full',
  arp: 0,
  bass: 'run',
  pad: 1,
};

export const SECTIONS: Record<string, Section> = {
  // il basso da solo col charleston, poi la chitarra con la sua frase
  intro: {
    chords: ['Gm', 'Eb', 'Cm', 'Dm', 'Gm', 'Eb', 'Cm', 'Dm'],
    mel: `${REST} ${REST} ${REST} ${REST} ${HOOK}`,
    lead: ['high'],
    drums: 'hat',
    arp: 4,
    bass: 'run',
    pad: 0.4,
  },
  verse: VERSE,
  // la seconda volta c'è subito tutto, col synth sotto la melodia
  verse2: { ...VERSE, lead: ['low', 'synth'], arp: 0, pad: 0.8 },
  // stessa strofa, l'ultima frase sale e porta al ritornello
  lift: {
    ...VERSE,
    mel: `. . 0 0 3 - 2 0    2 - - -2 -5 - . .   . . 0 0 5 - 3 2   3 - - 2 0 - . .
          . . 3 3 8 - 7 5    7 - - 5 3 - . .    . . 5 7 8 - 10 8  10 - - 10 14 - - -`,
    arp: 0,
    pad: 0.8,
  },
  chorus: CHORUS,
  bridge: {
    chords: ['Gm', 'Eb', 'Cm', 'Dm', 'Gm', 'Eb', 'Cm', 'Dm'],
    mel: `${HOOK} ${HOOK}`,
    lead: ['high'],
    drums: 'full',
    arp: 0,
    bass: 'run',
    pad: 0.6,
  },
  // lo stacco: basso lungo, batteria a metà, il synth da solo; il fa diesis alla fine tira verso casa
  break: {
    chords: ['Cm', 'Cm', 'Eb', 'Eb', 'F', 'F', 'D', 'D'],
    mel: `12 - - - - - - -   10 - - - 8 - - -   8 - - - - - - -    3 - - - - - 3 -
          5 - - - - - 7 -    10 - - - 12 - - -  14 - - - - - - -   11 - - - 14 - - .`,
    lead: ['synth'],
    drums: 'half',
    arp: 0,
    bass: 'hold',
    pad: 1.2,
  },
  // il finale: la frase dell'inizio, e l'ultima battuta si ferma sul sol
  outro: {
    chords: ['Gm', 'Eb', 'Cm', 'Dm', 'Gm', 'Eb', 'Cm', 'Gm'],
    mel: `${HOOK} 7 - - 3 7 8 7 -  3 - - - 0 3 - .  5 - - 3 5 3 - 2  0 - - - - - - .`,
    lead: ['high', 'low'],
    drums: 'full',
    arp: 0,
    bass: 'run',
    pad: 0.8,
  },
};
export const FORM = 'intro verse lift chorus bridge verse2 lift chorus break chorus outro'.split(
  ' ',
);
/** ottavi in un giro intero */
export const BALLAD_STEPS = FORM.length * 64;

/** la fondamentale di ogni battuta, e la nota della scala appena sotto e appena sopra (per i passi del basso) */
const ROOTS = FORM.flatMap((f) => SECTIONS[f]!.chords.map((c) => CHORDS[c][0]));
const SCALE = [-2, 0, 2, 3, 5, 7, 8, 10, 12];
const below = (n: number) => SCALE[SCALE.indexOf(n) - 1]!;
const above = (n: number) => SCALE[SCALE.indexOf(n) + 1]!;

/** per ottavo: la nota che parte (o null) e quanti ottavi dura */
export const parseMel = (mel: string) => {
  const t = mel.trim().split(/\s+/);
  return t.map((v, i) => {
    if (v === '-' || v === '.') return null;
    let len = 1;
    while (t[i + len] === '-') len++;
    return { semi: Number(v), len };
  });
};
const melodies = new Map(Object.entries(SECTIONS).map(([k, s]) => [k, parseMel(s.mel)]));

// ---- gli strumenti, calcolati alla prima accensione
interface Sample {
  buf: AudioBuffer;
  /** la sua altezza vera; 0 per i tamburi */
  hz: number;
}
type Kit = Record<'bass' | 'guitar' | 'high' | 'kick' | 'snare' | 'hat' | 'open', Sample>;
let kit: Kit | null = null;

function makeKit(c: BaseAudioContext): Kit {
  const sr = c.sampleRate;
  // seme fisso: il suono è lo stesso per tutti
  const rnd = mulberry32(1996);
  const white = () => rnd() * 2 - 1;
  const sample = (secs: number, hz: number, fill: (d: Float32Array) => void): Sample => {
    const buf = c.createBuffer(1, Math.floor(sr * secs), sr);
    const d = buf.getChannelData(0);
    fill(d);
    let top = 0;
    for (const v of d) top = Math.max(top, Math.abs(v));
    for (let i = 0; i < d.length; i++) d[i]! /= top;
    return { buf, hz };
  };
  /** corda pizzicata: un soffio di rumore che gira in un anello e a ogni giro perde acuti */
  const string = (hz: number, secs: number, ring: number, soft: number) => {
    const n = Math.round(sr / hz - 0.5);
    const real = sr / (n + 0.5); // la media di due campioni vale mezzo campione di ritardo
    const keep = Math.exp(-1 / (real * ring));
    return sample(secs, real, (d) => {
      const pluck = new Float32Array(n);
      let lp = 0;
      for (let pass = 0; pass < 2; pass++)
        for (let i = 0; i < n; i++)
          pluck[i] = lp = lp * soft + (pass ? pluck[i]! : white()) * (1 - soft);
      // pizzicata a un quinto della corda
      const at = Math.round(n / 5);
      for (let i = 0; i < n; i++) d[i] = pluck[i]! - pluck[(i + n - at) % n]!;
      for (let i = n; i < d.length; i++) d[i] = ((d[i - n]! + (d[i - n - 1] ?? 0)) / 2) * keep;
      // la coda sfuma: una nota lunga non finisce con uno scatto
      const tail = Math.floor(sr * 0.2);
      for (let i = 0; i < tail; i++) d[d.length - 1 - i]! *= i / tail;
    });
  };
  const drum = (secs: number, f: (t: number) => number) =>
    sample(secs, 0, (d) => {
      for (let i = 0; i < d.length; i++) d[i] = f(i / sr);
    });
  let prev = 0;
  /** rumore senza bassi */
  const bright = () => {
    const w = white();
    const v = w - prev * 0.75;
    prev = w;
    return v;
  };
  return {
    bass: string(110, 1.9, 0.9, 0.75),
    guitar: string(196, 2, 0.7, 0.3),
    high: string(784, 1.8, 1.6, 0.45),
    // cassa secca: scende da 220 a 60 Hz, col colpetto del pedale (l'altoparlante taglia i bassi veri)
    kick: drum(0.16, (t) => {
      const ph = 2 * Math.PI * (60 * t + (160 / 45) * (1 - Math.exp(-45 * t)));
      return Math.sin(ph) * Math.exp(-t * 22) + white() * 0.25 * Math.exp(-t * 400);
    }),
    // rullante elettronico: pelle, sabbia, e un riverbero corto chiuso di colpo
    snare: drum(0.3, (t) => {
      const skin =
        Math.sin(2 * Math.PI * (196 * t + 2 * (1 - Math.exp(-60 * t)))) * Math.exp(-t * 28);
      const room = t > 0.012 ? 0.16 * Math.min(1, (0.3 - t) / 0.06) : 0;
      return skin * 0.8 + bright() * (0.75 * Math.exp(-t * 26) + room);
    }),
    hat: drum(0.07, (t) => white() * Math.exp(-t * 60)),
    open: drum(0.2, (t) => white() * Math.exp(-t * 16) * Math.min(1, (0.2 - t) / 0.02)),
  };
}

/** Un'esecuzione attaccata a una radio. stop() zittisce e scollega tutto. */
export function createBallad(c: BaseAudioContext, dest: AudioNode) {
  if (kit?.kick.buf.sampleRate !== c.sampleRate) kit = makeKit(c);
  const k = kit!;
  const bus = c.createGain();
  // alla pari con le altre stazioni, e senza picchiare sul saturatore dell'altoparlante
  bus.gain.value = 0.42;
  bus.connect(dest);
  // chorus delle chitarre: la stessa corda in ritardo di un soffio, che va e viene
  const clean = c.createGain();
  const late = c.createDelay(0.05);
  late.delayTime.value = 0.014;
  const wet = c.createGain();
  wet.gain.value = 0.7;
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.9;
  const sway = c.createGain();
  sway.gain.value = 0.0022;
  lfo.connect(sway).connect(late.delayTime);
  clean.connect(bus);
  clean.connect(late).connect(wet).connect(bus);
  lfo.start();
  // il synth passa tutto da un filtro solo
  const warm = c.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 1300;
  warm.connect(bus);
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
  const hit = (s: Sample, t: number, gain: number, to: AudioNode = bus, f = 0, dur = 0) => {
    const src = c.createBufferSource();
    src.buffer = s.buf;
    if (f) src.playbackRate.value = f / s.hz;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    const end = t + (dur || s.buf.duration);
    // la mano ferma la corda
    if (dur) g.gain.setTargetAtTime(0, end, 0.015);
    src.connect(g).connect(to);
    run(src, g, t, end + (dur ? 0.08 : 0));
  };
  const synth = (
    t: number,
    f: number,
    dur: number,
    gain: number,
    type: OscillatorType,
    rise: number,
  ) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + rise);
    g.gain.setValueAtTime(gain, t + dur - 0.02);
    g.gain.linearRampToValueAtTime(0, t + dur + 0.1);
    o.connect(g).connect(warm);
    run(o, g, t, t + dur + 0.11);
  };
  /** semitoni sopra il sol sotto il do centrale */
  const hz = (semi: number) => 196 * 2 ** (semi / 12);

  return {
    /** suona l'ottavo numero step (0..BALLAD_STEPS) al tempo t */
    play(step: number, t: number) {
      const name = FORM[Math.floor(step / 64)]!;
      const s = SECTIONS[name]!;
      const at = step % 64;
      const bar = at >> 3;
      const i = at % 8;
      const beat = BALLAD_BEAT;
      const chord = CHORDS[s.chords[bar]!];
      /** l'ultima battuta della canzone: un colpo solo, e si lascia suonare */
      const end = name === 'outro' && bar === 7;

      // ---- batteria
      if (end) {
        if (i === 0) {
          hit(k.kick, t, 0.65);
          hit(k.open, t, 0.24);
        }
      } else {
        const fill = bar === 7 && s.drums !== 'hat';
        if (s.drums === 'full') {
          if (i === 0 || i === 4 || (i === 5 && bar % 2 === 1)) hit(k.kick, t, 0.65);
          if (i === 2 || i === 6 || (fill && i === 7)) hit(k.snare, t, 1);
        } else if (s.drums === 'half') {
          if (i === 0) hit(k.kick, t, 0.65);
          if (i === 4 || (fill && i > 4)) hit(k.snare, t, 1);
        } else if (i === 0 && bar > 3) hit(k.kick, t, 0.6);
        if (s.drums !== 'half' || i % 2 === 0)
          hit(bar % 4 === 3 && i === 7 ? k.open : k.hat, t, i % 2 ? 0.3 : 0.45);
      }

      // ---- basso: ottavi sulla fondamentale, un salto a metà, e l'ultimo ottavo è un passo verso l'accordo dopo.
      // Sta alto sul manico, dal sol al fa: più giù l'altoparlante della macchina non lo fa sentire
      const root = chord[0];
      const low = (semi: number, dur: number) => hit(k.bass, t, 0.35, bus, hz(semi - 12), dur);
      if (end || s.bass === 'hold') {
        if (i === 0) low(root, beat * (end ? 7 : 5.6));
        else if (!end && i === 6) low(root - 5, beat * 1.8);
      } else {
        const jump = root > 5 ? -5 : 12;
        const back = root > 5 ? 0 : 7;
        const next = ROOTS[(Math.floor(step / 8) + 1) % ROOTS.length]!;
        const walk = next > root ? below(next) : next < root ? above(next) : root + back;
        low(i < 4 ? root : i < 6 ? root + jump : i < 7 ? root + back : walk, beat * 0.92);
      }

      // ---- arpeggio della chitarra, dal re sotto al sol sopra
      if (bar >= s.arp && !end) {
        const notes = [-12, 0, 12]
          .flatMap((o) => chord.map((n) => n + o))
          .filter((n) => n >= 2 && n < 16)
          .sort((a, b) => a - b);
        const n = notes[[0, 2, 1, 3, 2, 3, 1, 2][i]! % notes.length]!;
        hit(k.guitar, t, 0.16, clean, hz(n), beat * 2.6);
      }

      // ---- tappeto, un accordo per battuta
      if (i === 0)
        for (const n of chord)
          synth(t, hz(n > 11 ? n - 12 : n), beat * 8, 0.03 * s.pad, 'sawtooth', 0.12);

      // ---- melodia
      const m = melodies.get(name)![at];
      if (!m) return;
      const dur = m.len * beat * 0.97;
      for (const who of s.lead) {
        if (who === 'low') hit(k.guitar, t, 0.5, clean, hz(m.semi), dur);
        if (who === 'high') hit(k.high, t, 0.5, clean, hz(m.semi + 12), dur);
        if (who === 'synth') synth(t, hz(m.semi), dur, 0.08, 'square', 0.02);
      }
    },
    stop() {
      const t = c.currentTime;
      bus.gain.setTargetAtTime(0, t, 0.01);
      for (const s of live) s.stop(t + 0.06);
      lfo.stop(t + 0.06);
      lfo.onended = () => {
        for (const n of [bus, clean, late, wet, sway, warm, lfo]) n.disconnect();
      };
    },
    /** note vive o già programmate (per le prove) */
    get voices() {
      return live.size;
    },
  };
}
