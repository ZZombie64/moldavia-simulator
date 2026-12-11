// Suoni sintetizzati con WebAudio: niente file, tutto generato (rumore filtrato, oscillatori).
// Grilli d'estate, passi, grimaldello, porte, sacchetti, il bip della videocamera.

let ctx: AudioContext | null = null;
let master: GainNode;
let noiseBuf: AudioBuffer;
const listener = { x: 0, y: 0, z: 0, yaw: 0 };
/** 1 = pieno giorno, 0 = notte: decide grilli o uccelli e quanto traffico si sente */
let daylight = 0;
let humGain: GainNode | null = null;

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
  master.gain.value = 0.6;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startAmbience();
}

export function setVolume(v: number) {
  if (ctx) master.gain.value = v;
}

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

export const sfx = {
  step(indoor: boolean, pos?: [number, number, number]) {
    const d = out(pos, 18);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, indoor ? 0.07 : 0.11, indoor ? 900 : 500, 1.2, indoor ? 0.35 : 0.25);
    tone(d, t, 0.06, 120, 60, indoor ? 0.15 : 0.08);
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
  /** portiera */
  carDoor(pos?: [number, number, number]) {
    const d = out(pos, 25);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.12, 140, 60, 0.4, 'triangle');
    noise(d, t, 0.1, 900, 1, 0.25);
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
  return {
    /** rpm 0–1; pos null = sei dentro tu */
    set(on: boolean, rpm: number, pos: [number, number, number] | null) {
      if (!ctx) return;
      if (!nodes) build();
      const n = nodes!;
      const t = ctx.currentTime;
      let vol = on ? 0.09 + rpm * 0.08 : 0;
      if (pos) {
        const dx = pos[0] - listener.x,
          dz = pos[2] - listener.z;
        const dist = Math.hypot(dx, dz);
        vol *= Math.max(0, 1 - dist / 60) ** 2;
        const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
        n.p.pan.setTargetAtTime(Math.max(-1, Math.min(1, right / Math.max(dist, 1))), t, 0.05);
      } else n.p.pan.setTargetAtTime(0, t, 0.05);
      const hz = 38 + rpm * 110 + Math.sin(t * 13) * 2;
      n.a.frequency.setTargetAtTime(hz, t, 0.05);
      n.b.frequency.setTargetAtTime(hz * 0.503, t, 0.05);
      n.f.frequency.setTargetAtTime(260 + rpm * 900, t, 0.05);
      n.g.gain.setTargetAtTime(vol, t, 0.08);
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
