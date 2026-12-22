// Suoni sintetizzati con WebAudio: niente file, tutto generato (rumore filtrato, oscillatori).
// Grilli d'estate, passi, grimaldello, porte, sacchetti, il bip della videocamera.

import { BALLAD_BEAT, BALLAD_STEPS, createBallad } from './ballad';
import { HARDBASS_BEAT, HARDBASS_STEPS, createHardbass } from './hardbass';
import krovi from './musica/gruppa-krovi-8bit.mp3?url';
import chisinau96 from './musica/chisinau-96.mp3?url';

let ctx: AudioContext | null = null;
let master: GainNode;
let noiseBuf: AudioBuffer;
const listener = { x: 0, y: 0, z: 0, yaw: 0 };
/** 1 = pieno giorno, 0 = notte: decide grilli o uccelli e quanto traffico si sente */
let daylight = 0;
let humGain: GainNode | null = null;
/** volume generale scelto nelle impostazioni (0-1); il mix pieno è MIX */
let volume = 1;
const MIX = 0.6;
/** il piede di adesso (i passi si alternano) */
let foot = 1;
/** quando chi gioca ha comprato qualcosa, e i soldi della banda di prima */
let purchaseAt = 0;
let lastMoney: number | null = null;

export function setDaylight(d: number) {
  daylight = d;
  if (humGain) humGain.gain.value = 0.04 + d * 0.07;
}

/** Va chiamato dopo un gesto dell'utente (clic): i browser non suonano prima. */
export function initAudio() {
  if (ctx) {
    void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = MIX * volume;
  // i botti superano il volume pieno: un compressore li schiaccia invece di farli gracchiare
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -10;
  limit.knee.value = 8;
  limit.ratio.value = 9;
  limit.attack.value = 0.002;
  limit.release.value = 0.22;
  master.connect(limit).connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  makeRooms(ctx);
  startAmbience();
}

/** il volume generale (impostazioni): vale per tutti i suoni, le stazioni e la cassetta da file */
export function setVolume(v: number) {
  volume = v;
  if (ctx) master.gain.setTargetAtTime(MIX * v, ctx.currentTime, 0.05);
}
/** per chi suona fuori dal mixer (YouTube) */
export const getVolume = () => volume;

/** dove sono le orecchie */
export const listenerPos = () => listener;

export function setListener(x: number, y: number, z: number, yaw: number) {
  Object.assign(listener, { x, y, z, yaw });
}

/** Uscita con volume e panorama in base alla distanza da chi ascolta (null = suono "addosso"). */
function out(pos?: [number, number, number] | null, range = 25): AudioNode | null {
  if (!ctx) return null;
  if (!pos) return master;
  const dx = pos[0] - listener.x,
    dz = pos[2] - listener.z,
    dy = pos[1] - listener.y;
  const dist = Math.hypot(dx, dy, dz);
  if (dist > range) return null;
  const g = ctx.createGain();
  g.gain.value = Math.pow(1 - dist / range, 2);
  const p = ctx.createStereoPanner();
  // destra della camera: (cos yaw, -sin yaw) con avanti = (-sin yaw, -cos yaw)
  const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
  p.pan.value = Math.max(-1, Math.min(1, right / Math.max(dist, 1)));
  g.connect(p).connect(master);
  return g;
}

function noise(
  dest: AudioNode,
  t0: number,
  dur: number,
  freq: number,
  q: number,
  gain: number,
  type: BiquadFilterType = 'bandpass',
) {
  const c = ctx!;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.01, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t0, Math.random() * 1.5, dur + 0.05);
}

/** la banda della festa: quanto dura una battuta (s), la melodia (8 crome per battuta, 0 = pausa) e il basso */
export const BAND_BAR = 1.6;
const N = {
  D: 293.7,
  E: 329.6,
  F: 349.2,
  G: 392,
  A: 440,
  Bb: 466.2,
  Cs: 554.4,
  D5: 587.3,
  E5: 659.3,
};
const BAND_TUNE: number[][] = [
  [N.D, N.E, N.F, N.G, N.A, N.A, N.A, 0],
  [N.Bb, N.A, N.G, N.F, N.E, N.F, N.E, N.D],
  [N.Cs, N.D, N.E, N.F, N.G, N.F, N.E, N.D],
  [N.Cs, N.E, N.A, N.Cs, N.D5, 0, N.D5, 0],
  [N.D5, N.E5, N.D5, N.Cs, N.Bb, N.A, N.G, N.F],
  [N.E, N.F, N.G, N.A, N.Bb, N.A, N.G, N.F],
  [N.E, N.D, N.Cs, N.E, N.A, N.G, N.F, N.E],
  [N.D, 0, N.A, 0, N.D, N.D, N.D, 0],
];
const BAND_BASS = [73.4, 73.4, 110, 110, 98, 98, 110, 73.4];

function tone(
  dest: AudioNode,
  t0: number,
  dur: number,
  f0: number,
  f1: number,
  gain: number,
  type: OscillatorType = 'sine',
) {
  const c = ctx!;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** l'eco: una stanza piccola piena di mobili, e la strada fra i palazzi che rimanda il botto */
let rooms: { inside: ConvolverNode; outside: ConvolverNode };
function makeRooms(c: AudioContext) {
  const make = (secs: number, decay: number, dull: number, slaps: [number, number][]) => {
    const n = Math.floor(c.sampleRate * secs);
    const buf = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / c.sampleRate;
        // la coda perde gli acuti mano a mano
        const k = Math.min(0.95, dull + t * 0.35);
        lp = lp * k + (Math.random() * 2 - 1) * (1 - k);
        d[i] = lp * Math.exp(-t * decay);
      }
      // i rimbalzi secchi sulle facciate
      for (const [at, g] of slaps) {
        const i0 = Math.floor((at + ch * 0.011) * c.sampleRate);
        for (let i = 0; i < 900 && i0 + i < n; i++)
          d[i0 + i]! += (Math.random() * 2 - 1) * g * Math.exp(-i / 260);
      }
    }
    const conv = c.createConvolver();
    conv.buffer = buf;
    conv.connect(master);
    return conv;
  };
  rooms = {
    inside: make(0.7, 9, 0.35, [
      [0.012, 0.5],
      [0.021, 0.4],
      [0.034, 0.3],
    ]),
    outside: make(2.8, 2.1, 0.72, [
      [0.17, 0.35],
      [0.33, 0.26],
      [0.52, 0.18],
      [0.86, 0.1],
    ]),
  };
}
const curves = new Map<number, Float32Array<ArrayBuffer>>();
/** distorsione morbida: è quello che fa sembrare forte un botto anche a volume basso */
const curve = (drive: number) => {
  let c = curves.get(drive);
  if (!c) {
    c = new Float32Array(1025);
    for (let i = 0; i <= 1024; i++) c[i] = Math.tanh((i / 512 - 1) * drive);
    curves.set(drive, c);
  }
  return c;
};

/**
 * Uscita di uno sparo: distorsione, poi la distanza (acuti che si perdono, ritardo del suono) e l'eco
 * del posto in cui si spara. Restituisce dove collegare gli strati e quando farli partire.
 */
function blastBus(
  pos: [number, number, number] | null | undefined,
  range: number,
  indoor: boolean,
  drive: number,
) {
  const d = out(pos, range);
  if (!d) return null;
  const c = ctx!;
  const dist = pos ? Math.hypot(pos[0] - listener.x, pos[1] - listener.y, pos[2] - listener.z) : 0;
  const bus = c.createGain();
  const shape = c.createWaveShaper();
  shape.curve = curve(drive);
  const far = c.createBiquadFilter();
  far.type = 'lowpass';
  far.frequency.value = Math.max(500, 17000 * Math.exp(-dist / 34));
  bus.connect(shape).connect(far);
  const dry = c.createGain();
  dry.gain.value = 1 / (1 + dist / 45);
  far.connect(dry).connect(d);
  const send = c.createGain();
  send.gain.value = indoor ? 0.75 : 0.5 + Math.min(0.5, dist / 80);
  // l'eco passa dalla stessa distanza del colpo: si spegne con lei
  const wet = c.createGain();
  wet.gain.value = pos ? Math.pow(1 - dist / range, 1.5) : 1;
  far
    .connect(send)
    .connect(wet)
    .connect(indoor ? rooms.inside : rooms.outside);
  if (indoor) {
    // un po' esce dalle finestre
    const leak = c.createGain();
    leak.gain.value = 0.16;
    wet.connect(leak).connect(rooms.outside);
  }
  return { bus, mech: d, t: c.currentTime + Math.min(0.5, dist / 340) };
}
/** rumore il cui filtro scende di colpo: lo schiocco che diventa tuono */
function sweep(
  dest: AudioNode,
  t0: number,
  dur: number,
  f0: number,
  f1: number,
  q: number,
  gain: number,
) {
  const c = ctx!;
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(dest);
  src.start(t0, Math.random() * 1.2, dur + 0.05);
}

export const sfx = {
  step(indoor: boolean, pos?: [number, number, number], run = false) {
    const d = out(pos, run ? 24 : 18);
    if (!d) return;
    const t = ctx!.currentTime;
    // mai due passi uguali: tacco e punta, un piede un po' diverso dall'altro, la suola che gratta
    foot = -foot;
    const r = 0.88 + Math.random() * 0.24 + foot * 0.04;
    const loud = run ? 1.5 : 1;
    if (indoor) {
      noise(d, t, 0.05, 900 * r, 1.4, 0.28 * loud);
      noise(d, t + 0.045, 0.04, 1300 * r, 1.6, 0.16 * loud);
      tone(d, t, 0.06, 130 * r, 60, 0.14 * loud);
    } else {
      noise(d, t, 0.09, 520 * r, 1.1, 0.22 * loud);
      noise(d, t + 0.05, 0.07, 2400 * r, 2.5, 0.05 * loud); // la ghiaia sotto la suola
      tone(d, t, 0.06, 110 * r, 55, 0.07 * loud);
    }
  },
  /** chi sonnecchia russa: il respiro che raschia e lo sbuffo (la portinaia nella guardiola) */
  snore(pos: [number, number, number]) {
    const d = out(pos, 12);
    if (!d) return;
    const t = ctx!.currentTime;
    // dentro: il raschio basso del palato, poi fuori lo sbuffo
    tone(d, t, 0.9, 62, 74, 0.16, 'sawtooth');
    noise(d, t, 0.9, 380, 2.5, 0.22);
    noise(d, t + 1.1, 0.6, 900, 1.2, 0.1);
  },
  /** l'asse del parquet sotto il piede: un gemito di legno */
  creak(pos?: [number, number, number]) {
    const d = out(pos, 14);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.32, 210 + Math.random() * 60, 130, 0.16, 'sawtooth');
    noise(d, t, 0.3, 900, 6, 0.3);
    noise(d, t + 0.12, 0.12, 1600, 8, 0.2);
  },
  /** cocci di vetro che scricchiolano */
  glass(pos?: [number, number, number]) {
    const d = out(pos, 16);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let i = 0; i < 4; i++)
      noise(d, t + i * 0.05 + Math.random() * 0.03, 0.07, 4500 + Math.random() * 2500, 9, 0.4);
  },
  /** vetro grosso che va in pezzi (acquario, bottiglie, vasetti): il colpo, la lastra che cede, i cocci che cadono */
  shatter(pos: [number, number, number], k: number) {
    const d = out(pos, 35);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.06, 3000, 0.8, 0.7 * k);
    tone(d, t, 0.1, 180, 70, 0.2 * k, 'triangle');
    noise(d, t + 0.02, 0.25, 6000, 1.5, 0.35 * k);
    for (let i = 0; i < 6 + Math.floor(10 * k); i++)
      tone(
        d,
        t + 0.08 + Math.random() * (0.3 + 0.5 * k),
        0.05 + Math.random() * 0.06,
        3200 + Math.random() * 4000,
        2600,
        0.05 * k,
        'sine',
      );
  },
  /** acqua rovesciata per terra tutta in una volta */
  splash(pos: [number, number, number]) {
    const d = out(pos, 25);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.6, 900, 0.6, 0.45);
    noise(d, t + 0.1, 0.9, 2200, 0.8, 0.18);
    for (let i = 0; i < 6; i++)
      tone(d, t + 0.3 + Math.random() * 0.8, 0.04, 600 + Math.random() * 500, 1100, 0.04, 'sine');
  },
  /** la scossa */
  zap(pos?: [number, number, number]) {
    const d = out(pos, 20);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.45, 110, 95, 0.35, 'sawtooth');
    for (let i = 0; i < 6; i++) noise(d, t + i * 0.07, 0.05, 5000, 2, 0.4);
  },
  /** «eh?»: qualcuno ti ha intravisto (nota che sale); `sure`: ti ha visto */
  notice(sure: boolean) {
    const d = out();
    if (!d) return;
    const t = ctx!.currentTime;
    if (sure) {
      tone(d, t, 0.1, 740, 740, 0.16, 'square');
      tone(d, t + 0.11, 0.35, 988, 960, 0.18, 'square');
    } else tone(d, t, 0.22, 330, 520, 0.12, 'triangle');
  },
  pickClick() {
    const t = ctx?.currentTime ?? 0;
    const d = out();
    if (!d) return;
    noise(d, t, 0.03, 3500 + Math.random() * 1500, 8, 0.25);
    if (Math.random() < 0.3) tone(d, t, 0.04, 2400, 1800, 0.05, 'square');
  },
  doorOpen(pos?: [number, number, number]) {
    const d = out(pos, 30);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.08, 1800, 4, 0.5); // scatto della serratura
    tone(d, t + 0.05, 0.9, 320, 190, 0.09, 'sawtooth'); // cigolio
    tone(d, t + 0.07, 0.8, 333, 205, 0.06, 'sawtooth');
  },
  pickup() {
    const d = out();
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.18, 2500, 0.8, 0.25, 'highpass'); // fruscio del sacchetto
    tone(d, t, 0.1, 500, 900, 0.08);
  },
  drop(pos?: [number, number, number]) {
    const d = out(pos, 25);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.25, 140, 50, 0.4);
    noise(d, t, 0.15, 400, 1, 0.3);
  },
  stash() {
    const d = out();
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.12, 1320, 1320, 0.12, 'triangle');
    tone(d, t + 0.1, 0.35, 1760, 1760, 0.12, 'triangle');
    noise(d, t, 0.3, 3000, 0.7, 0.2, 'highpass');
  },
  /** un achievement della banda: una fanfara corta, tre note che salgono e un tintinnio */
  trophy() {
    const d = out();
    if (!d) return;
    const t = ctx!.currentTime;
    [523, 659, 784].forEach((f, i) => tone(d, t + i * 0.1, 0.22, f, f, 0.11, 'square'));
    tone(d, t + 0.3, 0.7, 1047, 1047, 0.12, 'square');
    tone(d, t + 0.3, 0.7, 1568, 1568, 0.05, 'triangle');
    noise(d, t + 0.3, 0.5, 6000, 0.8, 0.06, 'highpass');
  },
  beep() {
    const d = out();
    if (!d) return;
    tone(d, ctx!.currentTime, 0.12, 2000, 2000, 0.06, 'square');
  },
  bark(pos: [number, number, number]) {
    const d = out(pos, 120);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) {
      const tt = t + k * (0.28 + Math.random() * 0.1);
      noise(d, tt, 0.14, 700, 3, 0.5);
      tone(d, tt, 0.13, 420, 250, 0.25, 'sawtooth');
    }
  },
  /** il cane che ringhia, prima di scatenarsi */
  growl(pos: [number, number, number]) {
    const d = out(pos, 25);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let k = 0; k < 7; k++) {
      noise(d, t + k * 0.13, 0.12, 260, 2, 0.35);
      tone(d, t + k * 0.13, 0.12, 95, 70, 0.22, 'sawtooth');
    }
  },
  /** il cane preso: un guaito che scende */
  yelp(pos: [number, number, number]) {
    const d = out(pos, 90);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.16, 900, 1500, 0.3, 'triangle');
    tone(d, t + 0.15, 0.4, 1300, 480, 0.28, 'triangle');
    noise(d, t, 0.2, 1400, 4, 0.12);
  },
  /** un bambino della culla che piange: «uè… uèèè», sale, trema e ricade */
  babyCry(pos: [number, number, number]) {
    const d = out(pos, 35);
    if (!d) return;
    const t = ctx!.currentTime;
    const f = 430 + Math.random() * 80;
    tone(d, t, 0.18, f, f * 1.35, 0.16, 'sawtooth');
    tone(d, t + 0.2, 0.75, f * 1.4, f * 1.05, 0.2, 'sawtooth');
    tone(d, t + 0.22, 0.7, f * 1.42, f * 1.08, 0.08, 'triangle');
    noise(d, t + 0.2, 0.6, 1800, 2, 0.03);
  },
  /** un bambino lanciato che urla: un grido acuto che sale e poi cala tremando */
  wail(pos: [number, number, number]) {
    const d = out(pos, 60);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.35, 700, 1250, 0.22, 'sawtooth');
    tone(d, t + 0.3, 0.9, 1250, 650, 0.24, 'sawtooth');
    tone(d, t + 0.32, 0.85, 1260, 640, 0.1, 'triangle');
    noise(d, t, 0.5, 2600, 3, 0.05);
  },
  /** un corpo contro il muro (o per terra): k 0–1 quanto forte */
  thud(pos: [number, number, number], k: number) {
    const d = out(pos, 40);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.22, 110, 38, 0.3 + 0.5 * k);
    noise(d, t, 0.12, 300 + 500 * k, 1, 0.2 + 0.4 * k);
  },
  /** lo sforzo di chi solleva o lancia */
  heave(pos?: [number, number, number]) {
    const d = out(pos, 25);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.28, 150, 95, 0.22, 'sawtooth');
    noise(d, t, 0.25, 600, 2, 0.14);
  },
  /** carne: il colpo che entra */
  flesh(pos: [number, number, number]) {
    const d = out(pos, 30);
    if (!d) return;
    const t = ctx!.currentTime + 0.03;
    noise(d, t, 0.09, 420, 2, 0.6);
    noise(d, t + 0.05, 0.16, 1500, 3, 0.18);
  },
  whistle(pos: [number, number, number]) {
    const d = out(pos, 90);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let k = 0; k < 3; k++) {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.frequency.value = 2900;
      const lfo = ctx!.createOscillator();
      const lg = ctx!.createGain();
      lfo.frequency.value = 38;
      lg.gain.value = 180;
      lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0, t + k * 0.45);
      g.gain.linearRampToValueAtTime(0.12, t + k * 0.45 + 0.02);
      g.gain.setValueAtTime(0.12, t + k * 0.45 + 0.3);
      g.gain.linearRampToValueAtTime(0, t + k * 0.45 + 0.34);
      o.connect(g).connect(d);
      o.start(t + k * 0.45);
      lfo.start(t + k * 0.45);
      o.stop(t + k * 0.45 + 0.36);
      lfo.stop(t + k * 0.45 + 0.36);
    }
  },
  /** la sirena della fabbrica di Navi, lunga e bassa: si sente in tutto il quartiere */
  factory() {
    const d = out(undefined, 1);
    if (!d) return;
    const t = ctx!.currentTime;
    for (const k of [0, 3.6]) {
      tone(d, t + k, 3.2, 180, 330, 0.07, 'sawtooth');
      tone(d, t + k, 3.2, 183, 334, 0.06, 'triangle');
    }
  },
  siren(pos: [number, number, number]) {
    const d = out(pos, 200);
    if (!d) return;
    const t = ctx!.currentTime;
    const o = ctx!.createOscillator();
    o.type = 'triangle';
    const g = ctx!.createGain();
    g.gain.value = 0.08;
    for (let k = 0; k < 6; k++) {
      o.frequency.setValueAtTime(650, t + k * 0.5);
      o.frequency.linearRampToValueAtTime(900, t + k * 0.5 + 0.25);
    }
    g.gain.setValueAtTime(0.08, t + 2.8);
    g.gain.linearRampToValueAtTime(0, t + 3);
    o.connect(g).connect(d);
    o.start(t);
    o.stop(t + 3);
  },
  honk(pos: [number, number, number]) {
    const d = out(pos, 60);
    if (!d) return;
    const t = ctx!.currentTime;
    // il clacson di una berlina vecchia: due trombe a una terza, un po' stonate, che partono gracchiando
    for (const k of [0, 0.24]) {
      tone(d, t + k, 0.2, 395, 410, 0.11, 'sawtooth');
      tone(d, t + k, 0.2, 498, 515, 0.08, 'sawtooth');
      tone(d, t + k, 0.2, 412, 400, 0.05, 'square');
      noise(d, t + k, 0.05, 1200, 3, 0.12);
    }
  },
  /** piccioni che tubano */
  coo(pos: [number, number, number]) {
    const d = out(pos, 14);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.35, 330, 250, 0.08);
    tone(d, t + 0.4, 0.5, 300, 220, 0.07);
  },
  /** ali che sbattono: i piccioni scappano */
  flap(pos: [number, number, number]) {
    const d = out(pos, 20);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let k = 0; k < 7; k++) noise(d, t + k * 0.07, 0.06, 1400, 0.8, 0.18);
  },
  meow(pos: [number, number, number]) {
    const d = out(pos, 18);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.5, 600, 900, 0.06, 'triangle');
    tone(d, t + 0.25, 0.4, 900, 500, 0.06, 'triangle');
  },
  /** le fusa di un gatto: un ronzio basso che va e viene col respiro, per `dur` secondi */
  purr(pos: [number, number, number], dur: number) {
    const d = out(pos, 6);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let k = 0; k * 0.045 < dur; k++) {
      const breath = 0.5 + 0.5 * Math.sin((k * 0.045 * Math.PI * 2) / 1.3);
      noise(d, t + k * 0.045, 0.04, 140, 2, 0.05 + 0.08 * breath, 'lowpass');
    }
  },
  /** un ubriaco che canta, stonato */
  sing(pos: [number, number, number]) {
    const d = out(pos, 40);
    if (!d) return;
    const t = ctx!.currentTime;
    const notes = [196, 220, 247, 220, 196, 165, 196];
    notes.forEach((f, k) => {
      const w = f * (0.94 + Math.random() * 0.12);
      tone(d, t + k * 0.32, 0.36, w, w * 0.97, 0.06, 'sawtooth');
    });
  },
  /** bambini che strillano giocando */
  kids(pos: [number, number, number]) {
    const d = out(pos, 45);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let k = 0; k < 3; k++) {
      const f = 900 + Math.random() * 500;
      tone(d, t + k * 0.18 + Math.random() * 0.1, 0.22, f, f * 1.4, 0.03, 'triangle');
    }
  },
  /** lamiera contro qualcosa */
  crash(pos: [number, number, number], strength: number) {
    const d = out(pos, 50);
    if (!d) return;
    const t = ctx!.currentTime;
    const k = Math.min(1, strength);
    noise(d, t, 0.35, 700, 0.7, 0.5 * k);
    noise(d, t + 0.05, 0.6, 2500, 2, 0.25 * k);
    tone(d, t, 0.25, 90, 40, 0.3 * k, 'triangle');
  },
  /** cambiata: la leva che entra in marcia (clac di metallo) */
  gearShift(pos?: [number, number, number]) {
    const d = out(pos, 12);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.05, 2200, 5, 0.25);
    tone(d, t + 0.03, 0.06, 420, 260, 0.08, 'square');
  },
  /** marcia rifiutata: gli ingranaggi grattano */
  gearGrind(pos?: [number, number, number]) {
    const d = out(pos, 20);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.35, 3200, 3, 0.35);
    tone(d, t, 0.3, 95, 80, 0.12, 'sawtooth');
  },
  /** accendino a benzina: due colpi di rotella, la fiammella, la boccata */
  lighter(pos?: [number, number, number]) {
    const d = out(pos, 9);
    if (!d) return;
    const t = ctx!.currentTime;
    for (const k of [0, 0.22]) noise(d, t + k, 0.06, 4200, 2.5, 0.35);
    noise(d, t + 0.3, 0.35, 900, 0.8, 0.12);
    noise(d, t + 0.75, 0.6, 2600, 1.2, 0.07);
  },
  /** portiera */
  carDoor(pos?: [number, number, number]) {
    const d = out(pos, 25);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.03, 3200, 4, 0.15); // la maniglia
    tone(d, t + 0.05, 0.16, 120, 48, 0.45, 'triangle'); // il tonfo
    noise(d, t + 0.05, 0.1, 700, 1, 0.3);
    noise(d, t + 0.07, 0.08, 2600, 5, 0.06); // il vetro che vibra nel telaio
  },
  /**
   * Pistola: uno schiocco di un millesimo, il corpo che scende di tono, il pugno basso nello stomaco,
   * il carrello che torna, e l'eco della stanza o della strada.
   */
  gunshot(pos?: [number, number, number], indoor = false) {
    const b = blastBus(pos, 220, indoor, 3.2);
    if (!b) return;
    const { bus, mech, t } = b;
    noise(bus, t, 0.012, 5200, 0.5, 2.4, 'highpass');
    sweep(bus, t, 0.13, 9000, 420, 0.8, 1.5);
    sweep(bus, t + 0.004, 0.3, 1500, 160, 0.6, 0.65);
    tone(bus, t, 0.16, 190 + Math.random() * 20, 42, 1.1);
    tone(bus, t, 0.035, 1150, 260, 0.5, 'triangle');
    if (!pos) {
      // carrello: indietro, avanti
      for (const [dt, f, g] of [
        [0.055, 3400, 0.3],
        [0.1, 2500, 0.38],
      ] as const) {
        noise(mech, t + dt, 0.028, f, 4, g);
        tone(mech, t + dt, 0.05, f * 0.62, f * 0.55, 0.035, 'triangle');
      }
    }
  },
  /** doppietta: due volte più grossa, più bassa e più lunga, coi pallini che grandinano in fondo */
  shotgun(pos?: [number, number, number], indoor = false) {
    const b = blastBus(pos, 340, indoor, 5.5);
    if (!b) return;
    const { bus, mech, t } = b;
    noise(bus, t, 0.018, 3600, 0.4, 3, 'highpass');
    sweep(bus, t, 0.24, 11000, 240, 0.7, 2.6);
    sweep(bus, t + 0.006, 0.75, 1300, 70, 0.9, 1.7);
    tone(bus, t, 0.42, 128, 25, 2.1);
    tone(bus, t + 0.018, 0.3, 74, 30, 1.3, 'triangle');
    tone(bus, t, 0.05, 820, 150, 0.8, 'triangle');
    for (let i = 0; i < 7; i++)
      noise(mech, t + 0.06 + Math.random() * 0.13, 0.03, 2200 + Math.random() * 3000, 3, 0.14);
  },
  /** il colpo che arriva: intonaco che salta, o metallo che fischia */
  impact(pos: [number, number, number], metal: boolean) {
    const d = out(pos, 45);
    if (!d) return;
    const t = ctx!.currentTime + 0.02;
    noise(d, t, 0.06, metal ? 4200 : 1700, 1.5, 0.8);
    if (metal) tone(d, t, 0.5, 3100 + Math.random() * 900, 900, 0.12, 'triangle');
    else
      for (let i = 0; i < 5; i++)
        noise(
          d,
          t + 0.08 + i * 0.06 + Math.random() * 0.04,
          0.04,
          1200 + Math.random() * 1800,
          3,
          0.16,
        );
  },
  /** un bossolo che tintinna per terra (quelli della doppietta sono di cartone: fanno toc) */
  casing(pos: [number, number, number], card: boolean) {
    const d = out(pos, 12);
    if (!d) return;
    const t = ctx!.currentTime;
    if (card) {
      tone(d, t, 0.05, 420, 260, 0.16, 'triangle');
      noise(d, t, 0.03, 1500, 2, 0.15);
      return;
    }
    const f = 4100 + Math.random() * 900;
    tone(d, t, 0.16, f, f * 0.98, 0.09);
    tone(d, t, 0.1, f * 1.52, f * 1.5, 0.05);
  },
  /** l'arma in pugno: il carrello tirato, o i cani armati */
  cock(shotgun: boolean) {
    const d = out();
    if (!d) return;
    const t = ctx!.currentTime;
    for (const [dt, f, g] of shotgun
      ? ([
          [0, 1500, 0.35],
          [0.16, 1300, 0.4],
        ] as const)
      : ([
          [0.02, 2600, 0.35],
          [0.15, 1900, 0.5],
        ] as const)) {
      noise(d, t + dt, 0.05, f, 3, g);
      tone(d, t + dt, 0.05, f * 0.7, f * 0.5, 0.06, 'square');
    }
  },
  /** scatto a vuoto */
  dry() {
    const d = out();
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.02, 3800, 4, 0.5);
    tone(d, t, 0.03, 1500, 900, 0.1, 'square');
  },
  /** si apre la bascula, cadono i bossoli, due cartucce dentro, clac */
  reload() {
    const d = out();
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t + 0.08, 0.05, 1900, 3, 0.5);
    tone(d, t + 0.08, 0.06, 900, 420, 0.1, 'square');
    for (const k of [0.85, 1.12]) {
      noise(d, t + k, 0.09, 700, 2, 0.35);
      noise(d, t + k + 0.06, 0.03, 2400, 4, 0.3);
    }
    noise(d, t + 1.52, 0.05, 1500, 1.5, 0.9);
    tone(d, t + 1.52, 0.09, 520, 180, 0.25, 'square');
    noise(d, t + 1.56, 0.04, 3200, 5, 0.3);
  },
  /** la mina */
  explosion(pos?: [number, number, number]) {
    const d = out(pos, 400);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.15, 3000, 0.3, 2.2, 'highpass');
    noise(d, t, 1.6, 260, 0.4, 3, 'lowpass');
    tone(d, t, 0.9, 90, 18, 2.4, 'sine');
    // i calcinacci che ricadono e i vetri
    for (let i = 0; i < 9; i++) noise(d, t + 0.35 + i * 0.14, 0.1, 700 + (i % 4) * 900, 2, 0.35);
  },
  mineBeep(pos: [number, number, number]) {
    const d = out(pos, 7);
    if (d) tone(d, ctx!.currentTime, 0.07, 2100, 2100, 0.35, 'square');
  },
  /** la tagliola che si chiude */
  snap(pos?: [number, number, number]) {
    const d = out(pos, 60);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.08, 2600, 1, 1.2);
    tone(d, t, 0.5, 900, 620, 0.35, 'triangle');
    noise(d, t + 0.03, 0.2, 400, 1, 0.8);
  },
  /** trappola per topi: la molla e il legno */
  mouseTrap(pos?: [number, number, number]) {
    const d = out(pos, 25);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.03, 3600, 1.5, 1.1);
    tone(d, t, 0.07, 700, 240, 0.4, 'square');
    noise(d, t + 0.02, 0.09, 900, 3, 0.5);
    tone(d, t + 0.02, 0.28, 1900, 1750, 0.05, 'triangle');
  },
  /** il ponte del garage: motore idraulico che sforza, poi il tonfo del fine corsa */
  winch(pos: [number, number, number], seconds: number) {
    const d = out(pos, 22);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, seconds, 72, 88, 0.12, 'sawtooth');
    noise(d, t, seconds, 420, 2, 0.14);
    tone(d, t + seconds, 0.14, 120, 50, 0.4, 'triangle');
  },
  /** le porte di ferro dell'ascensore che sbattono, e il soffietto che scorre */
  liftDoor(pos: [number, number, number]) {
    const d = out(pos, 26);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.35, 700, 2, 0.35); // il soffietto
    noise(d, t + 0.3, 0.12, 1400, 1, 0.9); // il colpo
    tone(d, t + 0.3, 0.6, 210, 150, 0.22, 'square');
    tone(d, t + 0.32, 0.5, 317, 290, 0.08, 'triangle');
  },
  /** saracinesca: le lamelle che sbattono una dopo l'altra */
  shutter(pos: [number, number, number]) {
    const d = out(pos, 40);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let i = 0; i < 14; i++) noise(d, t + i * 0.11, 0.06, 1500 + (i % 3) * 300, 3, 0.3);
    tone(d, t + 1.55, 0.2, 150, 60, 0.4, 'triangle');
  },
  /** pistola a spruzzo: tre passate */
  spray(pos: [number, number, number]) {
    const d = out(pos, 18);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let i = 0; i < 3; i++) noise(d, t + i * 0.45, 0.38, 5200, 0.8, 0.22);
  },
  /** nastro adesivo tirato dal rotolo */
  tape(pos?: [number, number, number]) {
    const d = out(pos, 12);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let i = 0; i < 8; i++) noise(d, t + i * 0.035, 0.05, 2600 + i * 160, 3, 0.3);
  },
  /** il bambino che sparisce nel fumo rosso: un soffio sordo che sale, «puff» */
  puff(pos: [number, number, number]) {
    const d = out(pos, 30);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.5, 380, 1.5, 0.45);
    tone(d, t, 0.4, 90, 260, 0.12, 'sine');
  },
  /** pistola a piombini: un «pof» d'aria e uno scatto di plastica, niente botto */
  bb(pos?: [number, number, number]) {
    const d = out(pos, 18);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.05, 1600, 1.5, 0.35);
    tone(d, t, 0.04, 520, 180, 0.12, 'triangle');
    noise(d, t + 0.03, 0.02, 4200, 5, 0.12);
  },
  /**
   * la banda della festa di nozze: una battuta (bar = quale, a giro) di una hora in re minore, fisarmonica, tromba e
   * tamburo; dura BAND_BAR secondi, game/party.ts la chiama una dopo l'altra. Ballo: più veloce e con la tromba
   */
  band(pos: [number, number, number], bar: number, dance: boolean) {
    const d = out(pos, 55);
    if (!d) return;
    const t = ctx!.currentTime;
    const beat = (dance ? BAND_BAR * 0.8 : BAND_BAR) / 4;
    const tune = BAND_TUNE[bar % BAND_TUNE.length]!;
    const bass = BAND_BASS[bar % BAND_BASS.length]!;
    for (let k = 0; k < 4; k++) {
      const at = t + k * beat;
      // tamburo sull'uno e sul tre, il rullo sul quattro
      if (k % 2 === 0) tone(d, at, 0.18, 110, 50, 0.22);
      else noise(d, at, 0.06, 2400, 1.2, 0.08);
      // la fisarmonica: il basso e l'accordo in levare
      tone(d, at, beat * 0.9, bass, bass, 0.05, 'square');
      tone(d, at + beat / 2, beat * 0.4, bass * 2.4, bass * 2.4, 0.03, 'sawtooth');
      // la melodia, due note a battito
      for (const h of [0, 1]) {
        const f = tune[k * 2 + h]!;
        if (!f) continue;
        tone(d, at + (h * beat) / 2, beat * 0.48, f, f * 1.003, 0.05, 'sawtooth');
        if (dance) tone(d, at + (h * beat) / 2, beat * 0.45, f * 2, f * 2, 0.025, 'square');
      }
    }
  },
  /** qualcuno preso da un piombino: «AAH!», sale di colpo e ricade */
  scream(pos: [number, number, number]) {
    const d = out(pos, 45);
    if (!d) return;
    const t = ctx!.currentTime;
    const f = 260 + Math.random() * 120;
    tone(d, t, 0.12, f, f * 2.1, 0.22, 'sawtooth');
    tone(d, t + 0.1, 0.55, f * 2.1, f * 1.3, 0.24, 'sawtooth');
    tone(d, t + 0.1, 0.5, f * 2.12, f * 1.32, 0.08, 'square');
    noise(d, t, 0.4, 1600, 2, 0.06);
  },
  /** atterraggio dopo un salto o una caduta: le suole e le ginocchia (k 0–1) */
  land(k: number, indoor: boolean) {
    const d = out(null);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.09, indoor ? 800 : 450, 1, 0.25 + 0.35 * k);
    tone(d, t, 0.12, 95, 45, 0.15 + 0.3 * k);
    if (k > 0.5) noise(d, t + 0.04, 0.12, 1400, 1.5, 0.12 * k); // la ghiaia o la polvere che schizza
  },
  /** la sospensione che va a pacco su un cordolo o una buca: un tonfo di gomma e ferro */
  clunk(pos: [number, number, number] | null, k: number) {
    const d = out(pos, 30);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.14, 120, 55, 0.25 * k, 'triangle');
    noise(d, t, 0.08, 500, 1.2, 0.3 * k);
    noise(d, t + 0.02, 0.05, 2600, 4, 0.1 * k); // la lamiera che vibra
  },
  /**
   * Botta della macchina: la lamiera che si accartoccia (rumore che scende), il tonfo, e da forte i vetri che
   * cadono a pezzetti. strength 0–1+.
   */
  carCrash(pos: [number, number, number], strength: number) {
    const d = out(pos, 60);
    if (!d) return;
    const c = ctx!;
    const t = c.currentTime;
    const k = Math.min(1, strength);
    tone(d, t, 0.3, 80, 32, 0.45 * k, 'triangle');
    noise(d, t, 0.18, 900, 0.7, 0.7 * k);
    // l'accartocciarsi: tanti scricchiolii di metallo in fila, sempre più bassi
    for (let i = 0; i < 4 + Math.floor(6 * k); i++) {
      const at = t + 0.03 + i * (0.025 + Math.random() * 0.03);
      const f = 2400 - i * 150 + Math.random() * 600;
      noise(d, at, 0.05, f, 6, 0.25 * k);
      tone(d, at, 0.08, f * 0.5, f * 0.3, 0.05 * k, 'square');
    }
    if (k > 0.55)
      for (let i = 0; i < 10; i++)
        tone(
          d,
          t + 0.12 + Math.random() * 0.5,
          0.06,
          3500 + Math.random() * 3000,
          2800,
          0.05 * k,
          'sine',
        );
  },
  /** il campanello dell'ascensore all'arrivo: un "din" di ottone */
  ding(pos: [number, number, number]) {
    const d = out(pos, 20);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 1.2, 1320, 1318, 0.12, 'sine');
    tone(d, t, 0.9, 2640, 2636, 0.04, 'sine');
    tone(d, t, 0.6, 3960, 3950, 0.015, 'sine');
  },
  /** il cassetto della cassa e le monete: chi ha appena comprato */
  till() {
    const d = out(null);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.25, 2100, 2090, 0.1, 'sine'); // il campanello
    tone(d, t, 0.25, 3150, 3140, 0.04, 'sine');
    noise(d, t + 0.12, 0.18, 1200, 1, 0.3); // il cassetto che scorre
    tone(d, t + 0.28, 0.08, 200, 90, 0.2, 'triangle'); // e sbatte
    for (let i = 0; i < 4; i++)
      tone(
        d,
        t + 0.34 + i * 0.05 + Math.random() * 0.03,
        0.1,
        4200 + Math.random() * 1500,
        3800,
        0.05,
        'sine',
      );
  },
  /** chi gioca ha mandato un acquisto: se la cassa scende fra poco, suona la cassa (solo per lui) */
  markPurchase() {
    purchaseAt = performance.now();
  },
  /** i soldi della banda adesso: se sono scesi dopo un acquisto mio, la cassa */
  money(value: number) {
    if (lastMoney !== null && value < lastMoney && performance.now() - purchaseAt < 4000) {
      purchaseAt = 0;
      sfx.till();
    }
    lastMoney = value;
  },
  /** sveglia: un vicino che urla dalla finestra (un "Ehi!" sintetico) */
  shout(pos: [number, number, number]) {
    const d = out(pos, 60);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.35, 300, 220, 0.25, 'sawtooth');
    noise(d, t, 0.35, 1200, 2, 0.2);
  },
};

/**
 * Motore a scoppio sempre acceso: giri (0–1), volume e posizione cambiano ogni fotogramma.
 *
 * Ogni marmitta ha la sua catena, non solo il volume (Phil, 17 dicembre): la nota del motore (dente di sega), un
 * sotto-armonico e un'armonica, e un soffio di rumore che pulsa a tempo con gli scoppi; poi la distorsione, un filtro
 * passa-basso e una risonanza. Bucata: ruvida, sfiata e perde colpi. Di serie: cupa e ovattata. Sportiva: metallica e
 * aperta, scoppietta quando si molla il gas. Doppia: due tubi un filo stonati che battono fra loro, bassa e piena,
 * borbotta in rilascio. Il motorino di Fred: un due tempi che ronza. Il motore cambia la nota: rifatto più pulito,
 * elaborato col minimo che zoppica, grosso più basso.
 */
interface Voice {
  /** quanto pesano nota, sotto-armonico, armonica e soffio */
  saw: number;
  sub: number;
  harm: number;
  hiss: number;
  /** quanto il soffio va a tempo con gli scoppi (0 continuo, 1 tutto a colpi) */
  pulse: number;
  /** frequenza del soffio */
  hissHz: number;
  drive: number;
  /** passa-basso: al minimo e in più a fondo giri */
  lp: number;
  lpRpm: number;
  /** risonanza della marmitta: dove, quanto stretta, quanto forte (dB) */
  peak: number;
  peakQ: number;
  peakDb: number;
  /** seconda canna, stonata di tanto (0 = una sola) */
  twin: number;
  /** nota: moltiplica i giri */
  pitch: number;
  vol: number;
  /** colpi persi (0–1) e tremolio della nota */
  misfire: number;
  wobble: number;
  /** in rilascio: niente, scoppiettio secco, borbottio basso, botto singolo, scoppietti piccoli */
  pops: 'none' | 'crackle' | 'burble' | 'bang' | 'pop';
}

const EXHAUSTS: Record<string, Voice> = {
  serie: {
    saw: 0.55,
    sub: 0.55,
    harm: 0.08,
    hiss: 0.05,
    pulse: 0.4,
    hissHz: 500,
    drive: 1.2,
    lp: 230,
    lpRpm: 700,
    peak: 180,
    peakQ: 1,
    peakDb: 3,
    twin: 0,
    pitch: 1,
    vol: 1,
    misfire: 0,
    wobble: 1,
    pops: 'none',
  },
  bucata: {
    saw: 0.7,
    sub: 0.3,
    harm: 0.3,
    hiss: 0.65,
    pulse: 0.9,
    hissHz: 1100,
    drive: 3.2,
    lp: 650,
    lpRpm: 2000,
    peak: 950,
    peakQ: 2.2,
    peakDb: 7,
    twin: 0,
    pitch: 1,
    vol: 1.3,
    misfire: 0.12,
    wobble: 2.5,
    pops: 'bang',
  },
  sportiva: {
    saw: 0.75,
    sub: 0.2,
    harm: 0.55,
    hiss: 0.18,
    pulse: 0.8,
    hissHz: 2600,
    drive: 2.2,
    lp: 900,
    lpRpm: 3400,
    peak: 1900,
    peakQ: 4,
    peakDb: 9,
    twin: 0,
    pitch: 1.04,
    vol: 1.2,
    misfire: 0,
    wobble: 0.6,
    pops: 'crackle',
  },
  doppia: {
    saw: 0.6,
    sub: 0.95,
    harm: 0.18,
    hiss: 0.1,
    pulse: 0.7,
    hissHz: 420,
    drive: 1.7,
    lp: 330,
    lpRpm: 1200,
    peak: 140,
    peakQ: 1.4,
    peakDb: 8,
    twin: 0.012,
    pitch: 0.94,
    vol: 1.4,
    misfire: 0,
    wobble: 1.2,
    pops: 'burble',
  },
  motorino: {
    saw: 0.75,
    sub: 0,
    harm: 0.9,
    hiss: 0.45,
    pulse: 0.6,
    hissHz: 3200,
    drive: 4,
    lp: 1600,
    lpRpm: 4200,
    peak: 2600,
    peakQ: 3,
    peakDb: 7,
    twin: 0,
    pitch: 2.7,
    vol: 0.9,
    misfire: 0.04,
    wobble: 3,
    pops: 'pop',
  },
};

/** cosa cambia il motore sulla voce della marmitta */
const ENGINES: Record<string, Partial<Voice> & { lope?: number }> = {
  serie: {},
  rifatto: { wobble: 0.5, misfire: 0 },
  elaborato: { pitch: 1.06, harm: 0.2, lope: 1 },
  grosso: { pitch: 0.84, sub: 0.4, vol: 0.15, lope: 0.5 },
};

export function createEngine() {
  let n: {
    saw: OscillatorNode;
    twin: OscillatorNode;
    sub: OscillatorNode;
    harm: OscillatorNode;
    beat: OscillatorNode;
    hiss: AudioBufferSourceNode;
    gSaw: GainNode;
    gTwin: GainNode;
    gSub: GainNode;
    gHarm: GainNode;
    gHiss: GainNode;
    beatDepth: GainNode;
    shape: WaveShaperNode;
    hissBand: BiquadFilterNode;
    lp: BiquadFilterNode;
    peak: BiquadFilterNode;
    g: GainNode;
    p: StereoPannerNode;
  } | null = null;
  let v: Voice = EXHAUSTS.serie!;
  let lope = 0;
  const build = () => {
    const c = ctx!;
    const osc = (type: OscillatorType) => {
      const o = c.createOscillator();
      o.type = type;
      o.start();
      return o;
    };
    const gain = (x = 0) => {
      const g = c.createGain();
      g.gain.value = x;
      return g;
    };
    const saw = osc('sawtooth'),
      twin = osc('sawtooth'),
      sub = osc('square'),
      harm = osc('triangle'),
      beat = osc('square');
    const hiss = c.createBufferSource();
    hiss.buffer = noiseBuf;
    hiss.loop = true;
    hiss.start();
    const [gSaw, gTwin, gSub, gHarm, gHiss, beatDepth] = [
      gain(),
      gain(),
      gain(),
      gain(),
      gain(),
      gain(),
    ];
    const hissBand = c.createBiquadFilter();
    hissBand.type = 'bandpass';
    hissBand.Q.value = 1.2;
    // il soffio va a colpi: un'onda quadra alla frequenza degli scoppi gli apre e chiude il volume
    beat.connect(beatDepth).connect(gHiss.gain);
    const mix = gain(1);
    const shape = c.createWaveShaper();
    shape.oversample = '2x';
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 1.5;
    const peak = c.createBiquadFilter();
    peak.type = 'peaking';
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 28;
    const g = gain();
    const p = c.createStereoPanner();
    saw.connect(gSaw).connect(mix);
    twin.connect(gTwin).connect(mix);
    sub.connect(gSub).connect(mix);
    harm.connect(gHarm).connect(mix);
    hiss.connect(hissBand).connect(gHiss).connect(mix);
    mix.connect(shape).connect(lp).connect(peak).connect(hp).connect(g).connect(p).connect(master);
    n = {
      saw,
      twin,
      sub,
      harm,
      beat,
      hiss,
      gSaw,
      gTwin,
      gSub,
      gHarm,
      gHiss,
      beatDepth,
      shape,
      hissBand,
      lp,
      peak,
      g,
      p,
    };
    apply();
  };
  /** i valori fissi della voce sui nodi */
  const apply = () => {
    if (!n || !ctx) return;
    const t = ctx.currentTime;
    n.gSaw.gain.setTargetAtTime(v.saw * (v.twin ? 0.6 : 1), t, 0.1);
    n.gTwin.gain.setTargetAtTime(v.twin ? v.saw * 0.6 : 0, t, 0.1);
    n.gSub.gain.setTargetAtTime(v.sub * 0.8, t, 0.1);
    n.gHarm.gain.setTargetAtTime(v.harm * 0.5, t, 0.1);
    n.hissBand.frequency.setTargetAtTime(v.hissHz, t, 0.1);
    n.shape.curve = curve(v.drive);
    n.peak.frequency.setTargetAtTime(v.peak, t, 0.1);
    n.peak.Q.setTargetAtTime(v.peakQ, t, 0.1);
    n.peak.gain.setTargetAtTime(v.peakDb, t, 0.1);
  };
  let lastGas = 0;
  let lastPop = 0;
  let miss = 0;
  /** i colpi in rilascio, uno stile per marmitta */
  const pops = (t: number, k: number) => {
    const d = n!.p;
    const r = Math.random;
    switch (v.pops) {
      case 'crackle': // sportiva: tanti schiocchi secchi, acuti
        for (let i = 0; i < 3 + Math.floor(r() * 5); i++) {
          const at = t + i * (0.03 + r() * 0.07);
          noise(d, at, 0.025, 2200 + r() * 1800, 1.5, 0.5 * k);
          tone(d, at, 0.03, 260 + r() * 120, 90, 0.12 * k, 'square');
        }
        break;
      case 'burble': // doppia: borbottio basso e rotondo
        for (let i = 0; i < 4 + Math.floor(r() * 4); i++) {
          const at = t + i * (0.08 + r() * 0.05);
          tone(d, at, 0.07, 95 + r() * 30, 45, 0.28 * k, 'sawtooth');
          noise(d, at, 0.06, 300, 1, 0.25 * k);
        }
        break;
      case 'bang': // bucata: un botto solo, ogni tanto
        if (r() < 0.5) {
          noise(d, t, 0.12, 700, 0.8, 0.9 * k);
          tone(d, t, 0.14, 150, 40, 0.35 * k, 'square');
        }
        break;
      case 'pop': // motorino: scoppietti piccoli e nasali
        for (let i = 0; i < 2 + Math.floor(r() * 3); i++)
          noise(d, t + i * (0.05 + r() * 0.05), 0.03, 1600 + r() * 800, 2, 0.3 * k);
        break;
    }
  };
  return {
    voice(exhaust: string, engine: string) {
      const e = ENGINES[engine] ?? {};
      const base = EXHAUSTS[exhaust] ?? EXHAUSTS.serie!;
      v = {
        ...base,
        ...(e.wobble !== undefined ? { wobble: base.wobble * e.wobble } : {}),
        ...(e.misfire !== undefined ? { misfire: e.misfire * base.misfire } : {}),
        pitch: base.pitch * (e.pitch ?? 1),
        harm: base.harm + (e.harm ?? 0),
        sub: base.sub + (e.sub ?? 0),
        vol: base.vol * (1 + (e.vol ?? 0)),
      };
      lope = e.lope ?? 0;
      apply();
    },
    /** rpm 0–1; pos null = sei dentro tu; gas 0–1 (per i botti quando lo si molla) */
    set(on: boolean, rpm: number, pos: [number, number, number] | null, gas = 0) {
      if (!ctx) return;
      if (!n) build();
      const t = ctx.currentTime;
      let vol = on ? (0.07 + rpm * 0.07 + gas * 0.03) * v.vol : 0;
      if (pos) {
        const dx = pos[0] - listener.x,
          dz = pos[2] - listener.z;
        const dist = Math.hypot(dx, dz);
        vol *= Math.max(0, 1 - dist / 60) ** 2;
        const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
        n!.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, right / Math.max(dist, 1))), t, 0.05);
      } else n!.p.pan.setTargetAtTime(0, t, 0.05);
      // il minimo che zoppica (camme spinte): la nota e il volume ondeggiano piano, solo a pochi giri
      const lump = lope * Math.max(0, 1 - rpm * 3) * Math.sin(t * 5.5) * Math.sin(t * 1.7);
      const hz =
        (36 + rpm * 115) * v.pitch +
        Math.sin(t * 13) * 1.5 * v.wobble +
        (Math.random() - 0.5) * v.wobble +
        lump * 4;
      // colpi persi: per un attimo il motore tace e la nota cade
      if (on && v.misfire && miss <= t && Math.random() < v.misfire * (1 - rpm) * 0.25)
        miss = t + 0.05;
      const dip = miss > t ? 0.25 : 1;
      n!.saw.frequency.setTargetAtTime(hz, t, 0.04);
      n!.twin.frequency.setTargetAtTime(hz * (1 + v.twin), t, 0.04);
      n!.sub.frequency.setTargetAtTime(hz * 0.5, t, 0.04);
      n!.harm.frequency.setTargetAtTime(hz * 2.01, t, 0.04);
      // gli scoppi: un quarto di giro di nota (quattro cilindri, due per giro)
      n!.beat.frequency.setTargetAtTime(hz * 0.5, t, 0.04);
      n!.gHiss.gain.setTargetAtTime(v.hiss * (1 - v.pulse) * (0.4 + rpm), t, 0.05);
      n!.beatDepth.gain.setTargetAtTime(v.hiss * v.pulse * 0.5 * (0.4 + rpm), t, 0.05);
      n!.lp.frequency.setTargetAtTime(v.lp + rpm * v.lpRpm + gas * v.lpRpm * 0.25, t, 0.05);
      n!.g.gain.setTargetAtTime(vol * dip * (1 + lump * 0.25), t, miss > t ? 0.01 : 0.06);
      // in rilascio: gas mollato di colpo con il motore su di giri
      if (on && v.pops !== 'none' && lastGas > 0.6 && gas < 0.2 && rpm > 0.4 && t - lastPop > 0.3) {
        lastPop = t;
        pops(t, vol / (0.14 * v.vol));
      }
      lastGas = gas;
    },
    dispose() {
      if (!n) return;
      for (const o of [n.saw, n.twin, n.sub, n.harm, n.beat, n.hiss]) o.stop();
      n.g.disconnect();
      n = null;
    },
  };
}

/**
 * Le gomme: il rotolare sull'asfalto che sale con la velocità (un rombo sordo, con dentro il fruscio del vento) e lo
 * stridio quando la macchina scivola di lato o inchioda con le ruote ferme. slip 0–1, speed in m/s.
 */
export function createTyres() {
  let n: {
    road: GainNode;
    squeal: GainNode;
    sq: OscillatorNode;
    sqBand: BiquadFilterNode;
    roadLp: BiquadFilterNode;
    p: StereoPannerNode;
    srcs: AudioScheduledSourceNode[];
  } | null = null;
  const build = () => {
    const c = ctx!;
    const src = () => {
      const s = c.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      s.loopStart = Math.random();
      s.start(0, Math.random() * 1.5);
      return s;
    };
    const p = c.createStereoPanner();
    p.connect(master);
    // il rombo: rumore filtrato basso
    const a = src();
    const roadLp = c.createBiquadFilter();
    roadLp.type = 'lowpass';
    roadLp.frequency.value = 220;
    const road = c.createGain();
    road.gain.value = 0;
    a.connect(roadLp).connect(road).connect(p);
    // lo stridio: un fischio che trema, sopra un rumore a banda stretta
    const b = src();
    const sqBand = c.createBiquadFilter();
    sqBand.type = 'bandpass';
    sqBand.frequency.value = 1100;
    sqBand.Q.value = 6;
    const sq = c.createOscillator();
    sq.type = 'triangle';
    sq.frequency.value = 850;
    const vib = c.createOscillator();
    vib.frequency.value = 9;
    const vibDepth = c.createGain();
    vibDepth.gain.value = 35;
    vib.connect(vibDepth).connect(sq.frequency);
    const sqTone = c.createGain();
    sqTone.gain.value = 0.35;
    const squeal = c.createGain();
    squeal.gain.value = 0;
    b.connect(sqBand).connect(squeal);
    sq.connect(sqTone).connect(squeal);
    squeal.connect(p);
    sq.start();
    vib.start();
    n = { road, squeal, sq, sqBand, roadLp, p, srcs: [a, b, sq, vib] };
  };
  return {
    /** pos null = sei dentro tu (si sente più ovattato) */
    set(slip: number, speed: number, pos: [number, number, number] | null) {
      if (!ctx) return;
      if (!n) build();
      const t = ctx.currentTime;
      let k = 1;
      if (pos) {
        const dx = pos[0] - listener.x,
          dz = pos[2] - listener.z;
        const dist = Math.hypot(dx, dz);
        k = Math.max(0, 1 - dist / 70) ** 2;
        const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
        n!.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, right / Math.max(dist, 1))), t, 0.05);
      } else n!.p.pan.setTargetAtTime(0, t, 0.05);
      const v = Math.min(1, Math.abs(speed) / 25);
      n!.road.gain.setTargetAtTime(v * v * 0.22 * k * (pos ? 1 : 0.8), t, 0.1);
      n!.roadLp.frequency.setTargetAtTime(160 + v * 700, t, 0.1);
      const s = Math.max(0, Math.min(1, slip)) * Math.min(1, Math.abs(speed) / 3);
      n!.squeal.gain.setTargetAtTime(s * 0.16 * k, t, s > 0.05 ? 0.03 : 0.12);
      n!.sq.frequency.setTargetAtTime(760 + s * 260 + v * 120, t, 0.05);
      n!.sqBand.frequency.setTargetAtTime(1000 + s * 600, t, 0.05);
    },
    dispose() {
      if (!n) return;
      for (const s of n.srcs) s.stop();
      n.p.disconnect();
      n = null;
    },
  };
}

/** Grilli d'estate e un ronzio lontano di città, sempre sotto. */
function startAmbience() {
  const c = ctx!;
  const hum = c.createBufferSource();
  hum.buffer = noiseBuf;
  hum.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 180;
  const hg = c.createGain();
  hg.gain.value = 0.04 + daylight * 0.07;
  humGain = hg;
  hum.connect(lp).connect(hg).connect(master);
  hum.start();
  const chirp = () => {
    if (!ctx) return;
    const t = c.currentTime;
    const f = 4200 + Math.random() * 600;
    const n = 2 + Math.floor(Math.random() * 3);
    const g = (0.012 + Math.random() * 0.01) * Math.max(0, 1 - daylight * 1.5);
    if (g > 0.001)
      for (let k = 0; k < n; k++) tone(master, t + k * 0.06, 0.035, f, f * 0.98, g, 'sine');
    setTimeout(chirp, 120 + Math.random() * 500);
  };
  chirp();
  chirp();
  // di giorno: passeri e merli, gorgheggi brevi
  const bird = () => {
    if (!ctx) return;
    if (daylight > 0.3) {
      const t = c.currentTime;
      const base = 2200 + Math.random() * 1800;
      const n = 2 + Math.floor(Math.random() * 5);
      for (let k = 0; k < n; k++) {
        const f = base * (0.85 + Math.random() * 0.3);
        tone(
          master,
          t + k * 0.09,
          0.07,
          f,
          f * (Math.random() < 0.5 ? 1.25 : 0.8),
          0.012 * daylight,
          'sine',
        );
      }
    }
    setTimeout(bird, 400 + Math.random() * 2200);
  };
  bird();
  bird();
}

const clips = new Map<string, Promise<AudioBuffer | null>>();
/** un file del gioco decodificato: si scarica la prima volta, poi resta pronto */
function loadClip(c: AudioContext, url: string) {
  let buf = clips.get(url);
  if (!buf) {
    buf = fetch(url)
      .then((r) => r.arrayBuffer())
      .then((a) => c.decodeAudioData(a))
      .catch(() => null);
    clips.set(url, buf);
  }
  return buf;
}
/**
 * Un suono registrato (un file del gioco, importato con ?url): addosso (pos null) o da un punto del mondo,
 * più piano con la distanza.
 */
export function playClip(url: string, pos?: [number, number, number] | null, range = 25) {
  if (!ctx) return;
  const c = ctx;
  void loadClip(c, url).then((b) => {
    const dest = out(pos, range);
    if (!b || !dest) return;
    const src = c.createBufferSource();
    src.buffer = b;
    src.connect(dest);
    src.start();
  });
}

/** un file audio che esce dall'altoparlante della macchina; null finché l'audio non è partito (primo clic) */
export function speaker(el: HTMLAudioElement) {
  if (!ctx) return null;
  const c = ctx;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  const g = c.createGain();
  g.gain.value = 0;
  const pan = c.createStereoPanner();
  c.createMediaElementSource(el).connect(lp).connect(g).connect(pan).connect(master);
  return {
    /** pos null = seduti dentro; open = finestrini giù (0..1): chiusi, da fuori arrivano solo i bassi */
    set(pos: [number, number, number] | null, range: number, open: number) {
      const t = c.currentTime;
      if (!pos) {
        g.gain.setTargetAtTime(0.8, t, 0.1);
        lp.frequency.setTargetAtTime(16000, t, 0.1);
        pan.pan.setTargetAtTime(0, t, 0.1);
        return;
      }
      const dx = pos[0] - listener.x,
        dz = pos[2] - listener.z;
      const dist = Math.hypot(dx, pos[1] - listener.y, dz);
      g.gain.setTargetAtTime(
        Math.pow(Math.max(0, 1 - dist / range), 2) * (0.35 + 0.5 * open),
        t,
        0.1,
      );
      lp.frequency.setTargetAtTime(500 + 7000 * open, t, 0.1);
      const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
      pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, right / Math.max(dist, 1))), t, 0.1);
    },
  };
}

/**
 * Autoradio della macchina: sette stazioni, col fruscio fra l'una e l'altra; le prime cinque sintetizzate.
 * 1 estrada (pop da balera: cassa, rullante, basso, melodia), 2 musica popolare (fisarmonica
 * veloce col tremolo), 3 una canzone hardbass, «Semințe pe asfalt»: sta in hardbass.ts, a tempo per tutti
 * (fino al 15 dicembre era uno che parlava).
 * 4 una canzone intera, la «Hora de la Botanica»: composta per il gioco, uguale e a tempo per tutti.
 * 5 un'altra canzone intera, «They Killed Gramma Over Her Television»: sta in ballad.ts, a tempo per tutti anche lei.
 * 6 «Gruppa Krovi» 8-bit: un file vero (musica/gruppa-krovi-8bit.mp3), in tondo sull'orologio di tutti.
 * 7 «Chișinău 96'»: un altro file vero (musica/chisinau-96.mp3, messo da XVII), come la 6.
 * Esce da un altoparlante piccolo: banda stretta, un po' distorto.
 */
export function createRadio() {
  let station = 0;
  let nodes: { bus: GainNode; out: GainNode; pan: StereoPannerNode; hiss: GainNode } | null = null;
  let timer = 0;
  let nextT = 0;
  let step = 0;
  let switchedAt = 0;
  /** la canzone della stazione 5, viva solo mentre è accesa */
  let ballad: ReturnType<typeof createBallad> | null = null;
  /** la canzone della stazione 3, viva solo mentre è accesa */
  let hardbass: ReturnType<typeof createHardbass> | null = null;
  /** le stazioni che suonano un file: gira in tondo sull'orologio di tutti, così ognuno è allo stesso punto */
  const RECORDS: Record<number, string> = { 6: krovi, 7: chisinau96 };
  let record: AudioBufferSourceNode | null = null;
  const stopRecord = () => {
    record?.stop();
    record?.disconnect();
    record = null;
  };
  const startRecord = (st: number) => {
    const url = RECORDS[st];
    const c = ctx;
    if (!url || !c) return;
    void loadClip(c, url).then((b) => {
      if (!b || station !== st || !nodes || record) return;
      const src = c.createBufferSource();
      src.buffer = b;
      src.loop = true;
      // un file è forte quanto può: più piano, se no l'altoparlante (saturato) gracchia
      const g = c.createGain();
      g.gain.value = 0.3;
      src.connect(g).connect(nodes.bus);
      const at = c.currentTime + 0.05;
      src.start(at, (clock() / 1000 + 0.05) % b.duration);
      record = src;
    });
  };
  // scale e frasi: la melodia cambia un po' a ogni giro
  const MINOR = [0, 2, 3, 5, 7, 8, 10, 12];
  const HARM = [0, 1, 4, 5, 7, 8, 10, 12]; // modo "orientale" della musica popolare
  const hz = (root: number, semi: number) => root * Math.pow(2, semi / 12);
  // ---- la «Hora de la Botanica»: semitoni sopra il re, un valore per sedicesimo (- tiene, . tace), quattro
  // battute di 2/4 per frase. Modo minore con la quarta alta, come si suona qui alle nozze.
  const HORA: Record<string, { mel: string; chords: number[]; minor: boolean[] }> = {
    intro: {
      mel: '0 . 7 . 12 . 7 . 0 . 7 . 12 . 7 . 0 . 7 . 12 . 14 15 14 12 10 9 7 - . .',
      chords: [0, 0, 0, -5],
      minor: [true, true, true, false],
    },
    a: {
      mel: '7 - 12 - 10 9 7 6 7 - 9 7 6 3 2 0 2 - 3 6 7 9 10 9 7 - - 6 7 - . .',
      chords: [0, 0, 2, 0],
      minor: [true, true, false, true],
    },
    a2: {
      mel: '7 - 12 - 10 9 7 6 7 - 9 7 6 3 2 0 2 3 6 7 6 3 2 -1 0 - - - 0 - . .',
      chords: [0, 0, 2, 0],
      minor: [true, true, false, true],
    },
    b: {
      mel: '15 - - 14 12 - 10 12 14 - 12 10 7 - - - 10 - - 9 7 - 6 7 9 - 7 6 2 - - -',
      chords: [3, -2, 3, 2],
      minor: [false, false, false, false],
    },
    b2: {
      mel: '15 - - 14 12 - 10 12 14 - 12 10 7 - - - 9 - 7 6 3 - 2 -1 0 - - - - - . .',
      chords: [3, -2, -5, 0],
      minor: [false, false, false, true],
    },
    c: {
      mel: '0 3 7 12 7 3 0 3 2 6 9 14 9 6 2 6 3 7 10 15 14 12 10 9 7 9 6 7 3 6 2 3',
      chords: [0, 2, 3, -5],
      minor: [true, false, false, false],
    },
    c2: {
      mel: '0 3 7 12 7 3 0 3 2 6 9 14 9 6 2 6 12 10 9 7 6 3 2 -1 0 . 12 . 0 . . .',
      chords: [0, 2, -5, 0],
      minor: [true, false, false, true],
    },
  };
  const HORA_FORM = 'intro a a2 a a2 b b2 b b2 c c2 c c2 a a2'.split(' ');
  const HORA_BEAT = 0.104;
  const HORA_STEPS = HORA_FORM.length * 32;
  /** per passo: nota che parte (o null) e quanti passi dura */
  const horaNotes = new Map(
    Object.entries(HORA).map(([name, p]) => {
      const t = p.mel.split(' ');
      return [
        name,
        t.map((v, i) => {
          if (v === '-' || v === '.') return null;
          let n = 1;
          while (t[i + n] === '-') n++;
          return { semi: Number(v), len: n };
        }),
      ];
    }),
  );
  let phrase: number[] = [];
  const newPhrase = (scale: number[], n: number) =>
    (phrase = Array.from({ length: n }, (_, i) =>
      i % 4 === 3 && Math.random() < 0.4 ? -1 : scale[Math.floor(Math.random() * scale.length)]!,
    ));

  const build = () => {
    const c = ctx!;
    const bus = c.createGain();
    // altoparlante della portiera: niente bassi profondi né acuti, un filo di saturazione
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 180;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    const sat = c.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * 2 - 1;
      curve[i] = Math.tanh(x * 2.2);
    }
    sat.curve = curve;
    const out = c.createGain();
    out.gain.value = 0;
    const pan = c.createStereoPanner();
    bus.connect(hp).connect(lp).connect(sat).connect(out).connect(pan).connect(master);
    // fruscio sempre sotto, forte quando si cambia stazione
    const n = c.createBufferSource();
    n.buffer = noiseBuf;
    n.loop = true;
    const nf = c.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 2500;
    nf.Q.value = 0.6;
    const hiss = c.createGain();
    hiss.gain.value = 0;
    n.connect(nf).connect(hiss).connect(lp);
    n.start();
    nodes = { bus, out, pan, hiss };
  };

  const note = (
    t: number,
    f: number,
    dur: number,
    gain: number,
    type: OscillatorType,
    trem = 0,
  ) => {
    const c = ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.setValueAtTime(gain * 0.8, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (trem) {
      // tremolo della fisarmonica: un secondo oscillatore appena stonato
      const o2 = c.createOscillator();
      o2.type = type;
      o2.frequency.value = f * (1 + trem);
      o2.connect(g);
      o2.start(t);
      o2.stop(t + dur + 0.02);
    }
    o.connect(g).connect(nodes!.bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  /** voce che canta «la la»: un'onda ricca passata per le formanti della a, col vibrato */
  const sing = (t: number, f: number, dur: number, gain: number) => {
    const c = ctx!;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.96, t);
    o.frequency.linearRampToValueAtTime(f, t + 0.05);
    const vib = c.createOscillator();
    vib.frequency.value = 5.6;
    const depth = c.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.014, t + Math.min(0.3, dur));
    vib.connect(depth).connect(o.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.04);
    g.gain.setValueAtTime(gain, t + dur * 0.75);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    for (const [ff, q, k] of [
      [780, 7, 1],
      [1250, 9, 0.6],
      [2700, 10, 0.25],
    ] as const) {
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = ff;
      bp.Q.value = q;
      const a = c.createGain();
      a.gain.value = k * 3;
      o.connect(bp).connect(a).connect(g);
    }
    g.connect(nodes!.bus);
    for (const x of [o, vib]) {
      x.start(t);
      x.stop(t + dur + 0.02);
    }
  };
  const kick = (t: number) => tone(nodes!.bus, t, 0.18, 120, 45, 0.5, 'sine');
  const snare = (t: number) => noise(nodes!.bus, t, 0.12, 1800, 0.8, 0.25);
  const hat = (t: number) => noise(nodes!.bus, t, 0.04, 7000, 1.5, 0.08);

  /** un passo del sequencer (sedicesimi) della stazione accesa */
  const play = (t: number) => {
    const s = step++;
    if (station === 1) {
      // estrada: 120 bpm, la minore
      const beat = 0.125;
      if (s % 4 === 0) kick(t);
      if (s % 8 === 4) snare(t);
      if (s % 2 === 1) hat(t);
      const bar = Math.floor(s / 16) % 4;
      const roots = [0, -4, 3, -2];
      if (s % 4 === 0) note(t, hz(110, roots[bar]!), beat * 3, 0.22, 'triangle');
      if (s % 64 === 0) newPhrase(MINOR, 16);
      const m = phrase[(s >> 1) % 16]!;
      if (s % 2 === 0 && m >= 0) note(t, hz(440, m + roots[bar]! * 0), beat * 1.8, 0.09, 'square');
      return beat;
    }
    if (station === 2) {
      // musica popolare: veloce, basso e accordo alternati, fisarmonica che corre
      const beat = 0.09;
      if (s % 4 === 0) note(t, hz(98, s % 8 === 0 ? 0 : 7), beat * 2, 0.22, 'triangle');
      if (s % 4 === 2) {
        note(t, hz(196, 4), beat * 1.5, 0.06, 'sawtooth', 0.006);
        note(t, hz(196, 7), beat * 1.5, 0.05, 'sawtooth', 0.006);
      }
      if (s % 32 === 0) newPhrase(HARM, 32);
      const m = phrase[s % 32]!;
      if (m >= 0) note(t, hz(392, m), beat * 1.1, 0.075, 'sawtooth', 0.008);
      return beat;
    }
    if (station === 3) {
      hardbass!.play(s % HARDBASS_STEPS, t);
      return HARDBASS_BEAT;
    }
    if (station === 4) {
      const at = s % HORA_STEPS;
      const name = HORA_FORM[Math.floor(at / 32)]!;
      const p = HORA[name]!;
      const i = at % 32;
      const bar = i >> 3;
      const root = p.chords[bar]!;
      const beat = HORA_BEAT;
      const n = horaNotes.get(name)![i];
      if (n) {
        const f = hz(293.66, n.semi);
        const d = n.len * beat * 0.95;
        // fisarmonica sempre; nella seconda parte canta la voce e il violino le va sopra
        note(t, f * (name[0] === 'c' ? 2 : 1), d, 0.075, 'sawtooth', 0.007);
        if (name[0] === 'b') {
          sing(t, f, d, 0.11);
          note(t, f * 2, d, 0.022, 'sawtooth', 0.003);
        }
        if (name[0] === 'a') note(t, f * 2, d, 0.02, 'square');
      }
      // contrabbasso in battere, țambal e accordo in levare, un colpo di cassa piccolo
      if (i % 4 === 0) {
        note(t, hz(73.42, root + (i % 8 === 4 ? 7 : 0)), beat * 2.4, 0.28, 'triangle');
        kick(t);
      }
      if (i % 4 === 2) {
        for (const semi of [0, p.minor[bar] ? 3 : 4, 7])
          note(t, hz(293.66, root + semi), beat * 0.9, 0.035, 'sawtooth', 0.006);
        snare(t);
      }
      if (name !== 'intro')
        note(t, hz(587.3, root + [0, 7, 12, 7][i % 4]!), beat * 0.6, 0.022, 'triangle');
      return beat;
    }
    if (station === 5) {
      ballad!.play(s % BALLAD_STEPS, t);
      return BALLAD_BEAT;
    }
    return 0.1;
  };
  /** le stazioni con una canzone vera: quanto dura un passo e quanti ne ha un giro */
  const SONGS: Record<number, { beat: number; steps: number }> = {
    3: { beat: HARDBASS_BEAT, steps: HARDBASS_STEPS },
    4: { beat: HORA_BEAT, steps: HORA_STEPS },
    5: { beat: BALLAD_BEAT, steps: BALLAD_STEPS },
  };
  /** orologio comune (ms) e, per le canzoni, il passo giusto a cui entrare */
  let clock: () => number = Date.now;
  const align = (from: number) => {
    nextT = from;
    const song = SONGS[station];
    if (!song) return;
    // quando suonerà il prossimo passo, sull'orologio di tutti
    const pos = (clock() / 1000 + (from - ctx!.currentTime)) / song.beat;
    const first = Math.ceil(pos);
    step = first % song.steps;
    nextT = from + (first - pos) * song.beat;
  };

  const tick = () => {
    if (!ctx || !nodes || !station) return;
    // programma un po' avanti nel tempo dell'audio, così non si inceppa se il gioco rallenta
    if (nextT < ctx.currentTime - 0.1) align(ctx.currentTime); // la scheda era ferma: si riparte da ora
    while (nextT < ctx.currentTime + 0.25) nextT += play(nextT);
    timer = window.setTimeout(tick, 60);
  };

  return {
    get station() {
      return station;
    },
    /**
     * station: 0 spenta · pos: null = sei in macchina, altrimenti dove sta la macchina ·
     * open: quanto sono aperti i finestrini (da fuori si sente di più)
     */
    set(
      st: number,
      pos: [number, number, number] | null,
      open: number,
      now: () => number = Date.now,
    ) {
      if (!ctx) return;
      clock = now;
      if (!nodes) build();
      const n = nodes!;
      const t = ctx.currentTime;
      if (st !== station) {
        station = st;
        switchedAt = t;
        ballad?.stop();
        ballad = st === 5 ? createBallad(ctx, n.bus) : null;
        hardbass?.stop();
        hardbass = st === 3 ? createHardbass(ctx, n.bus) : null;
        stopRecord();
        startRecord(st);
        step = 0;
        align(t + 0.35);
        clearTimeout(timer);
        if (st) tick();
      }
      let vol = station ? 0.55 : 0;
      if (pos) {
        const dx = pos[0] - listener.x,
          dz = pos[2] - listener.z;
        const dist = Math.hypot(dx, dz);
        const range = 8 + open * 22;
        vol *= Math.max(0, 1 - dist / range) ** 2 * (0.35 + open * 0.65);
        const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
        n.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, right / Math.max(dist, 1))), t, 0.05);
      } else n.pan.pan.setTargetAtTime(0, t, 0.05);
      n.out.gain.setTargetAtTime(vol, t, 0.05);
      // fruscio: forte per mezzo secondo dopo il cambio, poi un filo
      const fresh = Math.max(0, 1 - (t - switchedAt) / 0.5);
      n.hiss.gain.setTargetAtTime(station ? 0.04 + fresh * 0.5 : 0, t, 0.03);
    },
    dispose() {
      clearTimeout(timer);
      station = 0;
      stopRecord();
      ballad?.stop();
      ballad = null;
      hardbass?.stop();
      hardbass = null;
      nodes?.out.disconnect();
      nodes = null;
    },
  };
}
