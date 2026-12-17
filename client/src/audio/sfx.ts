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
  step(indoor: boolean, pos?: [number, number, number]) {
    const d = out(pos, 18);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, indoor ? 0.07 : 0.11, indoor ? 900 : 500, 1.2, indoor ? 0.35 : 0.25);
    tone(d, t, 0.06, 120, 60, indoor ? 0.15 : 0.08);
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
    for (const k of [0, 0.22]) {
      tone(d, t + k, 0.18, 420, 400, 0.12, 'square');
      tone(d, t + k, 0.18, 530, 505, 0.08, 'square');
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
    tone(d, t, 0.12, 140, 60, 0.4, 'triangle');
    noise(d, t, 0.1, 900, 1, 0.25);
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
 * Due oscillatori stonati e un filtro: un motore vecchio che tossisce.
 */
export function createEngine() {
  let nodes: {
    a: OscillatorNode;
    b: OscillatorNode;
    f: BiquadFilterNode;
    g: GainNode;
    p: StereoPannerNode;
  } | null = null;
  const build = () => {
    const c = ctx!;
    const a = c.createOscillator();
    a.type = 'sawtooth';
    const b = c.createOscillator();
    b.type = 'square';
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 3;
    const g = c.createGain();
    g.gain.value = 0;
    const p = c.createStereoPanner();
    a.connect(f);
    b.connect(f);
    f.connect(g).connect(p).connect(master);
    a.start();
    b.start();
    nodes = { a, b, f, g, p };
  };
  /**
   * la voce della marmitta: di serie cupa; bucata ruvida e forte; sportiva più aperta e acuta; doppia più bassa e
   * piena. Il motore grosso aggiunge un po' di basso. Le sportive fanno i botti quando si molla il gas su di giri.
   */
  let voice = { vol: 1, open: 1, low: 1, pops: 0 };
  let lastGas = 0;
  let lastPop = 0;
  return {
    voice(exhaust: string, engine: string) {
      voice = {
        serie: { vol: 1, open: 1, low: 1, pops: 0 },
        bucata: { vol: 1.5, open: 1.6, low: 1, pops: 0.4 },
        sportiva: { vol: 1.3, open: 1.9, low: 1.08, pops: 1 },
        doppia: { vol: 1.55, open: 1.5, low: 0.9, pops: 1 },
        // il due tempi del motorino di Fred: acuto, ronzante, con qualche scoppio
        motorino: { vol: 0.85, open: 2.6, low: 2.7, pops: 0.5 },
      }[exhaust] ?? { vol: 1, open: 1, low: 1, pops: 0 };
      if (engine === 'grosso') voice = { ...voice, low: voice.low * 0.88, vol: voice.vol * 1.1 };
    },
    /** rpm 0–1; pos null = sei dentro tu; gas 0–1 (per i botti quando lo si molla) */
    set(on: boolean, rpm: number, pos: [number, number, number] | null, gas = 0) {
      if (!ctx) return;
      if (!nodes) build();
      const n = nodes!;
      const t = ctx.currentTime;
      let vol = on ? (0.09 + rpm * 0.08) * voice.vol : 0;
      if (pos) {
        const dx = pos[0] - listener.x,
          dz = pos[2] - listener.z;
        const dist = Math.hypot(dx, dz);
        vol *= Math.max(0, 1 - dist / 60) ** 2;
        const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
        n.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, right / Math.max(dist, 1))), t, 0.05);
      } else n.p.pan.setTargetAtTime(0, t, 0.05);
      const hz = (38 + rpm * 110) * voice.low + Math.sin(t * 13) * 2 * voice.open;
      n.a.frequency.setTargetAtTime(hz, t, 0.05);
      n.b.frequency.setTargetAtTime(hz * 0.503, t, 0.05);
      n.f.frequency.setTargetAtTime((260 + rpm * 900) * voice.open, t, 0.05);
      n.g.gain.setTargetAtTime(vol, t, 0.08);
      // botti in rilascio: gas mollato di colpo con il motore su di giri
      if (on && voice.pops > 0 && lastGas > 0.6 && gas < 0.2 && rpm > 0.45 && t - lastPop > 0.25) {
        lastPop = t;
        const k = vol / (0.17 * voice.vol);
        for (let i = 0; i < 1 + Math.floor(Math.random() * 3 * voice.pops); i++)
          tone(
            n.p,
            t + i * (0.07 + Math.random() * 0.06),
            0.05,
            120 + Math.random() * 60,
            50,
            0.2 * k,
            'square',
          );
      }
      lastGas = gas;
    },
    dispose() {
      if (!nodes) return;
      nodes.a.stop();
      nodes.b.stop();
      nodes.g.disconnect();
      nodes = null;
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
