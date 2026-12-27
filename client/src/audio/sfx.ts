// L'audio del gioco: gli effetti sono campioni (campioni.ts, generati da suoni/genera.py); motori, gomme e
// radio si sintetizzano qui con WebAudio.

import { BALLAD_BEAT, BALLAD_STEPS, createBallad } from './ballad';
import { HARDBASS_BEAT, HARDBASS_STEPS, createHardbass } from './hardbass';
import estrada from './musica/estrada.mp3?url';
import krovi from './musica/gruppa-krovi-8bit.mp3?url';
import chisinau96 from './musica/chisinau-96.mp3?url';
import nightUrl from './suoni/letto-notte.mp3?url';
import dayUrl from './suoni/letto-giorno.mp3?url';
import lakeUrl from './suoni/letto-lago.mp3?url';
import { loadSamples, play, type Play, type Sound } from './campioni';
import { chain, cut, feed, nodesOf } from './catene';
import { Voices } from './voci';
import type { DozeSound } from '../game/doze';
import { BRIDGE, LAKE_EDGE } from '../world/navi/layout';

export type P3 = [number, number, number];

let ctx: AudioContext | null = null;
/** il volume generale, uno per gli effetti e uno per tutto il resto: ognuno ha il suo compressore */
let masters: { effects: GainNode; rest: GainNode };
/** i gruppi con un volume loro nelle impostazioni; finiscono nei due masters */
export interface Volumes {
  effects: number;
  ambience: number;
  music: number;
  radio: number;
}
let volumes: Volumes = { effects: 1, ambience: 1, music: 1, radio: 1 };
let mixer: Record<keyof Volumes, GainNode>;
let noiseBuf: AudioBuffer;
const listener = { x: 0, y: 0, z: 0, yaw: 0 };
/** 1 = pieno giorno, 0 = notte: decide grilli o uccelli e quanto traffico si sente */
let daylight = 0;
/** volume generale scelto nelle impostazioni (0-1); il mix pieno è MIX */
let volume = 1;
const MIX = 0.6;
/** quando chi gioca ha comprato qualcosa, e i soldi della banda di prima */
let purchaseAt = 0;
let lastMoney: number | null = null;

export function setDaylight(d: number) {
  daylight = d;
}

/**
 * I botti superano il volume pieno: un compressore li schiaccia invece di farli gracchiare. Musica, radio e ambiente
 * ne hanno uno loro, uguale: così quando si spara tanto non si abbassano insieme agli spari.
 */
function makeMasters(c: AudioContext) {
  // le due uscite insieme possono superare 1: sotto 0,85 passa tutto com'è, sopra si arrotonda
  const half = c.createGain();
  half.gain.value = 0.5;
  const soft = c.createWaveShaper();
  const K = 0.85;
  soft.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 1024 - 2;
    const a = Math.abs(x);
    return a <= K ? x : Math.sign(x) * (K + (1 - K) * Math.tanh((a - K) / (1 - K)));
  });
  half.connect(soft).connect(c.destination);
  const make = () => {
    const g = c.createGain();
    g.gain.value = MIX * volume;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -10;
    limit.knee.value = 8;
    limit.ratio.value = 9;
    limit.attack.value = 0.002;
    limit.release.value = 0.22;
    g.connect(limit).connect(half);
    return g;
  };
  return { effects: make(), rest: make() };
}

/** Va chiamato dopo un gesto dell'utente (clic): i browser non suonano prima. */
export function initAudio() {
  if (ctx) {
    void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  masters = makeMasters(ctx);
  const group = (id: keyof Volumes) => {
    const g = ctx!.createGain();
    g.gain.value = volumes[id];
    g.connect(id === 'effects' ? masters.effects : masters.rest);
    return g;
  };
  mixer = {
    effects: group('effects'),
    ambience: group('ambience'),
    music: group('music'),
    radio: group('radio'),
  };
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  makeRooms(ctx);
  loadSamples(ctx);
  startAmbience();
  // i bottoni di menu, negozi e pannelli
  addEventListener('click', (e) => {
    if (e.target instanceof Element && e.target.closest('button')) sfx.ui();
  });
}

/** i volumi delle impostazioni: quello generale e quello di ogni gruppo */
export function setVolume(v: number, of: Volumes = volumes) {
  volume = v;
  volumes = { ...of };
  if (!ctx) return;
  for (const g of Object.values(masters)) g.gain.setTargetAtTime(MIX * v, ctx.currentTime, 0.05);
  for (const id of Object.keys(mixer) as (keyof Volumes)[])
    mixer[id].gain.setTargetAtTime(volumes[id], ctx.currentTime, 0.05);
}
/** per chi suona fuori dal mixer (YouTube, la musica del titolo) */
export const getVolume = (of: keyof Volumes) => volume * volumes[of];

/** dove sono le orecchie */
export const listenerPos = () => listener;

export function setListener(x: number, y: number, z: number, yaw: number) {
  // una posizione rotta zittirebbe tutto: si resta all'ultima buona
  if (Number.isFinite(x + y + z + yaw)) Object.assign(listener, { x, y, z, yaw });
}

/** Uscita con volume e panorama in base alla distanza da chi ascolta (null = suono "addosso"). */
function out(pos?: [number, number, number] | null, range = 25): AudioNode | null {
  if (!ctx) return null;
  if (!pos) return mixer.effects;
  const dx = pos[0] - listener.x,
    dz = pos[2] - listener.z,
    dy = pos[1] - listener.y;
  const dist = Math.hypot(dx, dy, dz);
  // scritto così scarta anche una posizione che non è un numero
  if (!(dist <= range)) return null;
  const g = ctx.createGain();
  g.gain.value = Math.pow(1 - dist / range, 2);
  const p = ctx.createStereoPanner();
  // destra della camera: (cos yaw, -sin yaw) con avanti = (-sin yaw, -cos yaw)
  const right = dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw);
  p.pan.value = Math.max(-1, Math.min(1, right / Math.max(dist, 1)));
  // di lontano l'aria si mangia gli acuti
  const air = ctx.createBiquadFilter();
  air.type = 'lowpass';
  air.frequency.value = Math.max(900, 19000 * Math.exp(-dist / 32));
  g.connect(air).connect(p).connect(mixer.effects);
  return chain(g, [g, air, p]);
}

/** quanto forte arriva un suono da lì (0–1; 0 fuori portata o se la posizione non è un numero) */
function reach(pos: P3o, range: number) {
  if (!pos) return 1;
  const k = 1 - Math.hypot(pos[0] - listener.x, pos[1] - listener.y, pos[2] - listener.z) / range;
  return k > 0 ? k * k : 0;
}
/** quanti spari e quanti suoni di contorno insieme; due spari a meno di 22 ms l'orecchio li sente come uno */
const shots = new Voices(14, 0.022);
const hits = new Voices(18);
/** come out, per il contorno di una sparatoria: k quanto conta, secs quanto dura. null se non c'è posto */
function crowd(pos: P3, range: number, k: number, secs: number) {
  const now = ctx?.currentTime ?? 0;
  const v = ctx && hits.admit(reach(pos, range) * k, now, now, secs);
  const d = v && out(pos, range);
  if (v && d) v.stop = () => cut(d);
  return d;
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
  feed(src, [f, g], dest);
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
  feed(o, [g], dest);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

/** l'eco: una stanza piccola piena di mobili, e la strada fra i palazzi che rimanda il botto */
let rooms: { inside: AudioNode; outside: AudioNode };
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
    conv.connect(mixer.effects);
    return conv;
  };
  const room = {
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
  const inside = c.createGain();
  inside.connect(room.inside);
  // un po' esce dalle finestre
  const leak = c.createGain();
  leak.gain.value = 0.16;
  inside.connect(leak).connect(room.outside);
  rooms = { inside, outside: room.outside };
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
 * del posto in cui si spara. Restituisce dove collegare gli strati e quando farli partire; null se è troppo lontano o
 * se ci sono già abbastanza spari più forti. weight: quanto conta quest'arma, secs: quanto dura il colpo.
 */
function blastBus(
  pos: [number, number, number] | null | undefined,
  range: number,
  indoor: boolean,
  drive: number,
  weight: number,
  secs: number,
) {
  if (!ctx) return null;
  const c = ctx;
  const dist = pos ? Math.hypot(pos[0] - listener.x, pos[1] - listener.y, pos[2] - listener.z) : 0;
  const t = c.currentTime + Math.min(0.5, dist / 340);
  // i propri contano il doppio e non si accorpano
  const voice = shots.admit(
    reach(pos, range) * weight * (pos ? 1 : 2),
    c.currentTime,
    t,
    secs,
    !pos,
  );
  const d = voice && out(pos, range);
  if (!d) return null;
  const bus = c.createGain();
  const shape = c.createWaveShaper();
  shape.curve = curve(drive);
  const far = c.createBiquadFilter();
  far.type = 'lowpass';
  far.frequency.value = Math.max(500, 17000 * Math.exp(-dist / 34));
  bus.connect(shape).connect(far);
  if (pos) (d as GainNode).gain.value *= 1 / (1 + dist / 45);
  far.connect(d);
  const send = c.createGain();
  // l'eco passa dalla stessa distanza del colpo: si spegne con lei
  send.gain.value =
    (indoor ? 0.75 : 0.5 + Math.min(0.5, dist / 80)) * (pos ? Math.pow(1 - dist / range, 1.5) : 1);
  far.connect(send).connect(indoor ? rooms.inside : rooms.outside);
  chain(bus, [bus, shape, far, send, ...nodesOf(d)]);
  voice.stop = () => cut(bus);
  return { bus, mech: d, t };
}
type P3o = P3 | null | undefined;
/** le formanti delle vocali: a, e, o, u */
const VOWELS: [number, number][] = [
  [730, 1150],
  [500, 1750],
  [470, 880],
  [330, 780],
];
/**
 * Un verso di gola: la voce che passa per le altezze `f`, dentro una vocale. `rough` (0–1): quanto gratta, dal mugugno
 * pulito al russare
 */
function throat(
  dest: AudioNode,
  t0: number,
  dur: number,
  f: number[],
  [f1, f2]: [number, number],
  gain: number,
  rough: number,
) {
  const c = ctx!;
  const o = c.createOscillator();
  o.type = 'sawtooth';
  const wob = 0.97 + Math.random() * 0.06;
  f.forEach((hz, i) => {
    const at0 = t0 + (dur * i) / (f.length - 1);
    if (i) o.frequency.linearRampToValueAtTime(hz * wob, at0);
    else o.frequency.setValueAtTime(hz * wob, at0);
  });
  // il palato che batte: il volume trema
  const flap = c.createOscillator();
  flap.type = 'square';
  flap.frequency.value = 24 + Math.random() * 8;
  const depth = c.createGain();
  depth.gain.value = rough * 0.45;
  const flapped = c.createGain();
  flapped.gain.value = 1 - rough * 0.45;
  flap.connect(depth).connect(flapped.gain);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.12, dur * 0.25));
  g.gain.setValueAtTime(gain, t0 + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const own: AudioNode[] = [depth, flapped, g];
  for (const [hz, k] of [
    [f1, 1.6],
    [f2, 0.7],
  ] as const) {
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = hz;
    bp.Q.value = 4;
    const a = c.createGain();
    a.gain.value = k;
    o.connect(bp).connect(a).connect(flapped);
    own.push(bp, a);
  }
  flapped.connect(g).connect(dest);
  feed(o, own, dest);
  feed(flap, [], dest);
  for (const s of [o, flap]) {
    s.start(t0);
    s.stop(t0 + dur + 0.02);
  }
}
/** un campione da un punto del mondo (o addosso) */
const at = (name: Sound, pos: P3o, range: number, o?: Play) => void play(name, out(pos, range), o);
/** lo stesso per il contorno di una sparatoria: solo se c'è posto (k: quanto conta, secs: quanto dura) */
const mid = (name: Sound, pos: P3, range: number, k: number, secs: number, o?: Play) =>
  void play(name, crowd(pos, range, k, secs), o);
/** un campione fra `s` secondi */
const later = (s: number): Play => ({ at: (ctx?.currentTime ?? 0) + s });

/**
 * Gli effetti: il suono sta nel campione (suoni/genera.py), qui c'è da quanto lontano si sente e quanto è forte
 * secondo cosa succede.
 */
export const sfx = {
  step(indoor: boolean, pos?: P3, run = false) {
    // i propri sono piano; quelli degli altri di più: servono a capire dove sono, anche attraverso i muri
    at(indoor ? 'passo-dentro' : 'passo-fuori', pos, run ? 24 : 18, {
      gain: (pos ? 1.8 : 1) * (run ? 1.4 : 1) * (0.8 + Math.random() * 0.35),
      rate: (run ? 1.08 : 1) * (0.95 + Math.random() * 0.1),
    });
  },
  /**
   * Chi dorme al suo posto di guardia (game/doze.ts), da sentire dal portone: `snore` russa, il palato che raschia e lo
   * sbuffo. Quando sta per svegliarsi `snort`, il russare che si strozza, `grunt`, il grugnito, `cough`, due colpi di
   * tosse, `stretch`, si stiracchia. `yawn`: le sta venendo sonno
   */
  doze(kind: DozeSound, pos: P3, man = false) {
    if (kind === 'snore') return at('russa', pos, 12, { rate: man ? 0.88 : 1 });
    const d = out(pos, 14);
    if (!d) return;
    const t = ctx!.currentTime + 0.02;
    const f = man ? 98 : 172;
    switch (kind) {
      case 'snort':
        // tre raschi sempre più corti, e il fiato che si ferma
        for (const [at0, dur, g] of [
          [0, 0.3, 0.5],
          [0.36, 0.17, 0.62],
          [0.58, 0.1, 0.7],
        ] as const) {
          throat(d, t + at0, dur, [f * 0.42, f * 0.36], VOWELS[3]!, g, 0.9);
          noise(d, t + at0, dur, 620, 1.2, g * 0.9);
        }
        noise(d, t + 0.78, 0.35, 1900, 0.7, 0.2);
        break;
      case 'grunt':
        throat(d, t, 0.34, [f * 0.95, f * 0.7], VOWELS[3]!, 0.45, 0.35);
        throat(d, t + 0.42, 0.55, [f * 1.1, f * 0.66], VOWELS[2]!, 0.58, 0.35);
        noise(d, t + 0.4, 0.3, 480, 1, 0.3);
        break;
      case 'cough':
        // il colpo d'aria, poi la voce che ci va dietro
        for (const [at0, g] of [
          [0, 1],
          [0.37, 1.2],
        ] as const) {
          noise(d, t + at0, 0.13, man ? 900 : 1300, 0.7, g);
          noise(d, t + at0 + 0.02, 0.24, 2600, 0.8, 0.3 * g);
          throat(d, t + at0 + 0.02, 0.2, [f * 1.5, f * 0.9], VOWELS[0]!, 0.8 * g, 0.3);
        }
        break;
      case 'stretch':
        throat(d, t, 1.25, [f * 1.05, f * 1.45, f * 0.85], VOWELS[1]!, 0.36, 0.12);
        noise(d, t + 1.15, 0.45, 1500, 0.7, 0.16);
        break;
      case 'yawn':
        noise(d, t, 0.7, 1700, 0.8, 0.12);
        throat(d, t + 0.55, 1.15, [f * 1.5, f * 1.3, f * 0.75], VOWELS[0]!, 0.38, 0.1);
        noise(d, t + 0.7, 1.1, 1100, 0.7, 0.13);
    }
  },
  /** l'asse del parquet sotto il piede: un gemito di legno */
  creak: (pos?: P3) => at('scricchiolio', pos, 14),
  /** cocci di vetro che scricchiolano */
  glass: (pos?: P3) => at('coccio', pos, 16),
  /** vetro grosso che va in pezzi (acquario, bottiglie, vasetti): più è piccolo, più è acuto e corto */
  shatter: (pos: P3, k: number) => at('vetro', pos, 35, { gain: k, rate: 1.35 - 0.35 * k }),
  /** acqua rovesciata per terra tutta in una volta */
  splash: (pos: P3) => at('acqua', pos, 25),
  /** la scossa */
  zap: (pos?: P3) => at('scossa', pos, 20),
  /** «eh?»: qualcuno ti ha intravisto; `sure`: ti ha visto (l'attacco d'archi) */
  notice: (sure: boolean) => at(sure ? 'visto' : 'eh', null, 1),
  pickClick: () => at('scatto', null, 1),
  doorOpen: (pos?: P3) => at('porta', pos, 30),
  /** la porta blindata buttata giù a spallate dal Forte */
  doorKick: (pos?: P3) => at('sfondata', pos, 45),
  /** un cassetto o un'anta che si fruga */
  drawer: (pos?: P3) => at('cassetto', pos, 22),
  /** il nascondiglio: lo scatto e il pannello che si apre */
  secret: (pos?: P3) => at('segreto', pos, 22),
  pickup: () => at('presa', null, 1),
  /** un corpo (o una cosa pesante) che cade */
  drop: (pos?: P3) => at('caduta', pos, 25),
  /** roba piccola posata o lasciata cadere */
  place: (pos?: P3) => at('posata', pos, 18),
  /** la cerniera della borsa; chiudendo va più svelta */
  bag: (open: boolean) => at('borsa', null, 1, { rate: open ? 1 : 1.18, gain: open ? 1 : 0.8 }),
  /** la cartina che si spiega o si ripiega */
  map: (open: boolean) => at('mappa', null, 1, { rate: open ? 1 : 1.12 }),
  /** l'interruttore della torcia */
  torch: () => at('torcia', null, 1),
  /** un tasto dei menu, come quelli di un registratore */
  ui: () => at('tasto', null, 1),
  /** la catena del cancello tagliata, che scende fra le sbarre */
  chain: (pos?: P3) => at('catena', pos, 35),
  /** la barricata della scala che viene giù: assi e chiodi */
  barricade: (pos?: P3) => at('barricata', pos, 55),
  /** il telefono fatto a pezzi, con la suoneria che dà l'ultimo colpo */
  phone: (pos?: P3) => at('telefono', pos, 30),
  /** le manette */
  cuffs: (pos?: P3) => at('manette', pos, 20),
  /** il fiatone di chi ha corso troppo */
  breath: (k = 1) => at('fiato', null, 1, { gain: k }),
  /** il cuore in gola, un battito */
  heart: (k = 1) => at('cuore', null, 1, { gain: k }),
  /** un pezzo di giro della manovella del finestrino */
  crank: () => at('manovella', null, 1),
  /** la radio addosso a un agente: si capisce dov'è, non cosa dicono */
  chatter: (pos: P3) => at('ricetrasmittente', pos, 26),
  /** il ponte di Navi che comincia ad alzarsi */
  bridge: (pos: P3) => at('ponte', pos, 160),
  /** la roba consegnata: il tonfo e i lei contati col pollice */
  stash: () => at('consegna', null, 1),
  /** un achievement della banda: quattro corde di țambal e le campanelle */
  trophy: () => at('trofeo', null, 1),
  /** comincia la notte: la videocamera parte */
  beep: () => at('avvio-camera', null, 1),
  bark: (pos: P3) => at('abbaio', pos, 120),
  /** il cane che ringhia, prima di scatenarsi */
  growl: (pos: P3) => at('ringhio', pos, 25),
  /** il cane preso: un guaito che scende */
  yelp: (pos: P3) => at('guaito', pos, 90),
  /** un bambino della culla che piange */
  babyCry: (pos: P3) => at('neonato', pos, 35),
  /** un bambino lanciato che urla */
  wail: (pos: P3) => at('strillo', pos, 60),
  /** un corpo contro il muro (o per terra): k 0–1 quanto forte */
  thud: (pos: P3, k: number) => at('muro', pos, 40, { gain: 0.4 + 0.9 * k, rate: 1.1 - 0.15 * k }),
  /** lo sforzo di chi solleva o lancia */
  heave: (pos?: P3) => at('sforzo', pos, 25),
  /** carne: il colpo che entra */
  flesh: (pos: P3) => mid('carne', pos, 30, 1.2, 0.23, later(0.03)),
  whistle: (pos: P3) => at('fischietto', pos, 90),
  /** la sirena della fabbrica di Navi: si sente in tutto il quartiere */
  factory: () => at('fabbrica', null, 1),
  siren: (pos: P3) => at('sirena', pos, 200),
  honk: (pos: P3) => at('clacson', pos, 60),
  /** piccioni che tubano */
  coo: (pos: P3) => at('tubare', pos, 14),
  /** ali che sbattono: i piccioni scappano */
  flap: (pos: P3) => at('ali', pos, 20),
  meow: (pos: P3) => at('miagolio', pos, 18),
  /** le fusa di un gatto, per `dur` secondi */
  purr: (pos: P3, dur: number) => at('fusa', pos, 6, { loop: dur }),
  /** un ubriaco che canta, stonato */
  sing: (pos: P3) => at('canto', pos, 40),
  /** bambini che strillano giocando */
  kids: (pos: P3) => at('bambini', pos, 45),
  /** lamiera contro qualcosa */
  crash: (pos: P3, strength: number) =>
    at('lamiera', pos, 50, { gain: 0.3 + Math.min(1, strength) }),
  /** cambiata: la leva che entra in marcia */
  gearShift: (pos?: P3) => at('marcia', pos, 12),
  /** marcia rifiutata: gli ingranaggi grattano */
  gearGrind: (pos?: P3) => at('grattata', pos, 20),
  /** accendino a benzina: il coperchio, due colpi di rotella, la boccata */
  lighter: (pos?: P3) => at('accendino', pos, 9),
  carDoor: (pos?: P3) => at('portiera', pos, 25),
  gunshot(pos?: P3, indoor = false) {
    const b = blastBus(pos, 220, indoor, 1.7, 1, 0.6);
    if (b) play('sparo', b.bus, { at: b.t, gain: 0.6 });
  },
  /** le armi del colpo: la 9mm è secca e piena, la mitraglietta più acuta e corta, la mitragliatrice del tank grave */
  nine(kind: 'pistola' | 'mitra' | 'tank', pos?: P3, indoor = false) {
    const [drive, rate, gain] = {
      pistola: [1.8, 1.06, 0.62],
      mitra: [1.5, 1.32, 0.46],
      tank: [2.5, 0.74, 0.6],
    }[kind] as [number, number, number];
    const big = kind === 'tank';
    const b = blastBus(pos, big ? 260 : 220, indoor, drive, big ? 1.3 : 1, 0.6 / rate);
    if (!b) return;
    play('sparo', b.bus, { at: b.t, gain, rate: rate * (0.97 + Math.random() * 0.06) });
    // la botta nel petto, e il ferro che scorre
    tone(b.bus, b.t, kind === 'mitra' ? 0.05 : 0.1, kind === 'tank' ? 120 : 170, 48, 0.35);
    if (!pos) noise(b.mech, b.t + 0.035, 0.025, kind === 'mitra' ? 3600 : 2700, 3, 0.22);
  },
  /** gli ultimi colpi nel caricatore: lo scatto suona sempre più vuoto (k 0–1) */
  hollow(k: number) {
    const d = out(null);
    if (!d) return;
    const t = ctx!.currentTime + 0.03;
    tone(d, t, 0.06, 1100 + 900 * k, 900 + 700 * k, 0.03 + 0.05 * k, 'triangle');
    noise(d, t, 0.02, 4200, 5, 0.1 + 0.2 * k);
  },
  /** un colpo fermato: il policarbonato dello scudo fa «toc», la corazza canta */
  block(pos: P3, on: 'scudo' | 'corazza') {
    const d = crowd(pos, 45, 1, on === 'scudo' ? 0.1 : 0.3);
    if (!d) return;
    const t = ctx!.currentTime;
    const f = 0.94 + Math.random() * 0.12;
    if (on === 'scudo') {
      noise(d, t, 0.04, 1500 * f, 1.4, 0.9);
      tone(d, t, 0.1, 430 * f, 210, 0.3, 'triangle');
      tone(d, t, 0.05, 1250 * f, 900, 0.08);
    } else {
      noise(d, t, 0.02, 5200, 1, 0.6);
      tone(d, t, 0.3, 1870 * f, 1810 * f, 0.1, 'triangle');
      tone(d, t, 0.2, 2960 * f, 2890 * f, 0.06);
    }
  },
  /** lo scudo che si spacca, o la visiera che salta */
  burst(pos: P3, on: 'scudo' | 'corazza') {
    at('vetro', pos, 55, { gain: 1, rate: on === 'scudo' ? 0.72 : 1.25 });
    at('lamiera', pos, 50, { gain: on === 'scudo' ? 0.5 : 0.8, rate: 1.2 });
  },
  /** il passo del tank */
  stomp(pos: P3) {
    const d = crowd(pos, 32, 1.2, 0.2);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.2, 86, 34, 0.75);
    noise(d, t, 0.06, 260, 1, 0.5);
    noise(d, t + 0.05, 0.05, 2300, 3, 0.1);
  },
  /** le canne che prendono giri */
  spin(pos: P3, secs: number) {
    const d = out(pos, 40);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, secs, 70, 420, 0.16, 'sawtooth');
    tone(d, t, secs, 140, 1250, 0.05, 'square');
  },
  /** l'equipaggiamento che balla addosso a chi corre: cinghie, fibbie, caricatori */
  kit(pos: P3, k = 1) {
    const d = crowd(pos, 20, 0.3 * k, 0.16);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.07, 900 + Math.random() * 500, 1.2, 0.16 * k);
    for (let i = 0; i < 2; i++) {
      const s = t + 0.02 + Math.random() * 0.09;
      noise(d, s, 0.025, 3800 + Math.random() * 1800, 6, 0.3 * k);
      tone(d, s, 0.05, 2300 + Math.random() * 900, 1900, 0.018 * k, 'triangle');
    }
  },
  /** giù per la corda: i guanti che scivolano, e il cigolio di chi ci sta appeso */
  rope(pos: P3, secs: number) {
    const d = out(pos, 30);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.05, 1800, 2, 0.5);
    noise(d, t + 0.05, secs, 2100, 1.4, 0.75);
    noise(d, t + 0.05, secs * 0.9, 620, 3, 0.4);
    for (let i = 0; i < 3; i++)
      tone(d, t + 0.1 + (i * secs) / 3.2, 0.13, 330 + i * 45, 250, 0.045, 'sawtooth');
  },
  /** gli stivali che arrivano a terra tutti insieme: la suola, il peso, la roba addosso */
  boots(pos: P3, k = 1) {
    const d = crowd(pos, 34, k, 0.2);
    if (!d) return;
    const t = ctx!.currentTime;
    at('atterra', pos, 34, { gain: 1.1 * k, rate: 0.9 });
    tone(d, t, 0.16, 105, 42, 0.6 * k);
    noise(d, t, 0.05, 420, 1, 0.5 * k);
    sfx.kit(pos, 1.3 * k);
  },
  /** le macerie sotto i piedi di chi scavalca il muro saltato */
  rubble(pos: P3) {
    const d = out(pos, 28);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let i = 0; i < 6; i++)
      noise(d, t + i * 0.05 + Math.random() * 0.04, 0.06, 500 + Math.random() * 1700, 2, 0.35);
    at('caduta', pos, 28, { gain: 0.5, rate: 1.25 });
  },
  /** il carrello tirato da un altro: chi entra mette il colpo in canna */
  rack: (pos: P3) => at('carrello', pos, 24, { ...later(0.12), gain: 1.3 }),
  /** una voce senza parole: chi è preso (corta) o chi cade (lunga, che scende) */
  grunt(pos: P3, hz: number, dying = false) {
    const to = crowd(pos, dying ? 40 : 28, 1, dying ? 0.8 : 0.25);
    if (!to) return;
    const c = ctx!;
    const t = c.currentTime + 0.02;
    const dur = dying ? 0.55 + Math.random() * 0.25 : 0.16 + Math.random() * 0.08;
    const f = hz * (1.5 + Math.random() * 0.35);
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * 1.12, t + 0.04);
    o.frequency.exponentialRampToValueAtTime(f * (dying ? 0.5 : 0.72), t + dur);
    const g = c.createGain();
    const own: AudioNode[] = [g];
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.75, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const [f1, f2] = VOWELS[Math.random() < 0.6 ? 0 : 2]!;
    for (const [ff, k] of [
      [f1, 2],
      [f2, 1],
    ] as const) {
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = ff;
      bp.Q.value = 5;
      const a = c.createGain();
      a.gain.value = k;
      o.connect(bp).connect(a).connect(g);
      own.push(bp, a);
    }
    g.connect(to);
    feed(o, own, to);
    o.start(t);
    o.stop(t + dur + 0.02);
    noise(to, t, dur * 0.6, 1300, 0.8, 0.12);
  },
  /** legno e vetro presi da un colpo (muro e metallo: impact) */
  chip(pos: P3, on: 'legno' | 'vetro') {
    if (on === 'vetro') return mid('coccio', pos, 40, 0.8, 0.5, { ...later(0.02), gain: 1.3 });
    const d = crowd(pos, 45, 0.8, 0.1);
    if (!d) return;
    const t = ctx!.currentTime + 0.02;
    noise(d, t, 0.06, 720, 1.6, 0.9);
    tone(d, t, 0.07, 310, 140, 0.22, 'triangle');
  },
  /** due palle da biliardo che si toccano (k 0–1), e una che cade in buca */
  ball(pos: P3, k: number) {
    const d = out(pos, 14);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.018, 3400, 2, 0.5 * k);
    tone(d, t, 0.035, 2300, 1500, 0.28 * k, 'triangle');
  },
  /** la stecca che prende la battente, e una palla contro la sponda (k 0–1) */
  cueHit(pos: P3, k: number) {
    const d = out(pos, 14);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.012, 2100, 1.5, 0.35 + 0.4 * k);
    tone(d, t, 0.05, 880, 520, 0.2 + 0.25 * k, 'triangle');
    tone(d, t, 0.09, 210, 130, 0.12 + 0.2 * k, 'triangle');
  },
  cushion(pos: P3, k: number) {
    const d = out(pos, 12);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.09, 150, 85, 0.4 * k, 'triangle');
    noise(d, t, 0.05, 340, 1, 0.3 * k);
  },
  /** il cucù: due note, tante volte quante ne deve cantare */
  cuckoo(pos: P3, times: number) {
    const d = out(pos, 16);
    if (!d) return;
    for (let i = 0; i < times; i++) {
      const t = ctx!.currentTime + 0.25 + i * 1.1;
      for (const [at0, f] of [
        [0, 784],
        [0.34, 622],
      ] as const) {
        tone(d, t + at0, 0.3, f, f * 0.985, 0.22);
        tone(d, t + at0, 0.16, f * 2, f * 1.97, 0.04);
        noise(d, t + at0, 0.05, f * 2, 3, 0.05);
      }
    }
  },
  /** il rintocco della pendola */
  chime(pos: P3, times: number) {
    const d = out(pos, 26);
    if (!d) return;
    for (let i = 0; i < times; i++) {
      const t = ctx!.currentTime + 0.1 + i * 1.5;
      for (const [k, g] of [
        [1, 0.3],
        [2.41, 0.12],
        [3.93, 0.06],
        [5.6, 0.03],
      ] as const)
        tone(d, t, 2.6 / Math.sqrt(k), 196 * k, 195 * k, g);
      noise(d, t, 0.02, 1800, 2, 0.12);
    }
  },
  /** il cognac nel bicchierino: il collo della bottiglia che fa glu glu */
  pour(pos: P3) {
    const d = out(pos, 9);
    if (!d) return;
    for (let i = 0; i < 7; i++) {
      const t = ctx!.currentTime + 0.5 + i * 0.13;
      tone(d, t, 0.09, 330 + i * 38, 520 + i * 45, 0.12);
      noise(d, t, 0.1, 1500 + i * 120, 2, 0.05);
    }
  },
  /** bollicine */
  blub(pos: P3) {
    const d = out(pos, 8);
    if (!d) return;
    for (let i = 0; i < 6; i++) {
      const f = 420 + Math.random() * 500;
      tone(d, ctx!.currentTime + i * 0.09 + Math.random() * 0.05, 0.06, f, f * 1.7, 0.07);
    }
  },
  pocket(pos: P3) {
    const d = out(pos, 14);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.12, 190, 70, 0.4, 'triangle');
    noise(d, t + 0.07, 0.16, 420, 1.2, 0.35);
  },
  shotgun(pos?: P3, indoor = false) {
    const b = blastBus(pos, 340, indoor, 2.2, 1.6, 1.15);
    if (b) play('doppietta', b.bus, { at: b.t, gain: 0.55 });
  },
  /** la chiave di Ponchutov sul motore */
  wrench: (pos: P3) => mid('colpo-ferro', pos, 22, 0.22, 0.5, later(0)),
  /** Filipp dà una manata sul bancone (la mosca) */
  slap: (pos: P3) => mid('colpo-muro', pos, 14, 0.2, 1.5, later(0)),
  /** una pallina del pallottoliere di Franciscu */
  bead(pos: P3) {
    const d = crowd(pos, 10, 0.5, 0.05);
    if (d) tone(d, ctx!.currentTime, 0.03, 1500 + Math.random() * 500, 1100, 0.05, 'triangle');
  },
  /** il colpo che arriva: intonaco che salta, o metallo che fischia */
  impact: (pos: P3, metal: boolean) =>
    mid(metal ? 'colpo-ferro' : 'colpo-muro', pos, 45, 0.8, metal ? 0.78 : 0.47, later(0.02)),
  /** un colpo che passa vicino all'orecchio: uno schiocco e il fischio che scende */
  whizz(pos: P3) {
    const d = crowd(pos, 20, 1.5, 0.23);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.035, 5200, 0.8, 0.9);
    noise(d, t + 0.01, 0.22, 2600, 5, 0.5);
    tone(d, t + 0.01, 0.2, 2900, 900, 0.05);
  },
  /** un fischio piano fra i denti, per chiamare una guardia */
  psst(pos: P3) {
    const d = out(pos, 22);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(d, t, 0.16, 1500, 2150, 0.12);
    tone(d, t + 0.2, 0.24, 2150, 1350, 0.12);
    noise(d, t, 0.4, 2600, 3, 0.05);
  },
  /** il cercapersone di una guardia: due trilli secchi */
  pager(pos: P3) {
    const d = out(pos, 34);
    if (!d) return;
    const t = ctx!.currentTime;
    for (const k of [0, 0.11, 0.22, 0.45, 0.56, 0.67])
      tone(d, t + k, 0.07, 2640, 2640, 0.09, 'square');
  },
  /** una leva grossa della corrente: lo scatto e il ronzio che cala */
  lever(pos: P3) {
    const d = out(pos, 24);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.05, 1300, 1.5, 0.9);
    tone(d, t, 0.12, 160, 70, 0.3, 'square');
    tone(d, t + 0.05, 0.7, 118, 42, 0.12, 'sawtooth');
  },
  /** qualcuno mi sta notando (sure: mi ha visto): una nota tesa, bassa */
  spotted(sure: boolean) {
    const d = out(null);
    if (!d) return;
    const t = ctx!.currentTime;
    tone(
      d,
      t,
      sure ? 0.7 : 0.35,
      sure ? 392 : 262,
      sure ? 370 : 255,
      sure ? 0.1 : 0.06,
      'triangle',
    );
    if (sure) tone(d, t, 0.7, 554, 523, 0.07, 'triangle');
  },
  /** il caricatore delle 9mm: esce, o entra e batte in fondo */
  mag(into: boolean) {
    const d = out(null);
    if (!d) return;
    const t = ctx!.currentTime;
    noise(d, t, 0.03, into ? 1900 : 3100, 2.5, 0.5);
    noise(d, t + 0.05, 0.05, into ? 850 : 1500, 1.6, into ? 0.9 : 0.35);
    if (into) tone(d, t + 0.05, 0.05, 230, 120, 0.14, 'triangle');
  },
  /** il mio colpo è andato a segno: ogni posto ha la sua nota (dead: l'ha steso) */
  mark(on: 'corpo' | 'testa' | 'corazza' | 'scudo', dead: boolean) {
    const d = out(null);
    if (!d) return;
    const t = ctx!.currentTime;
    if (!dead && (on === 'corazza' || on === 'scudo')) {
      // non è entrato: sordo e basso
      tone(d, t, 0.06, on === 'scudo' ? 520 : 760, on === 'scudo' ? 400 : 700, 0.08, 'triangle');
      return;
    }
    if (on === 'testa') {
      tone(d, t, 0.16, 2350, 2200, 0.09);
      tone(d, t, 0.1, 3520, 3400, 0.05);
    }
    tone(d, t, 0.05, dead ? 900 : 1500, dead ? 500 : 1300, 0.09, 'square');
    if (dead) tone(d, t + 0.07, 0.09, 620, 300, 0.1, 'square');
  },
  /** il lacrimogeno che sfiata */
  hiss(pos: P3, secs: number) {
    const d = out(pos, 28);
    if (!d) return;
    const t = ctx!.currentTime;
    for (let i = 0; i < secs; i++)
      noise(d, t + i, 1.3, 3400, 0.6, 0.28 * (1 - i / secs / 2), 'highpass');
  },
  /** un bossolo che tintinna per terra (quelli della doppietta sono di cartone: fanno toc) */
  casing: (pos: P3, card: boolean) => mid(card ? 'cartuccia' : 'bossolo', pos, 12, 0.25, 0.35),
  /** l'arma in pugno: il carrello tirato, o i cani armati */
  cock: (shotgun: boolean) => at(shotgun ? 'cani' : 'carrello', null, 1),
  /** scatto a vuoto */
  dry: () => at('a-vuoto', null, 1),
  /** si apre la bascula, cadono i bossoli, due cartucce dentro, clac (i tempi sono quelli delle mani in viewmodel) */
  reload: () => at('ricarica', null, 1),
  /** la mina */
  explosion(pos?: P3) {
    const b = blastBus(pos, 400, false, 2.4, 4, 3.2);
    if (b) play('esplosione', b.bus, { at: b.t, gain: 0.5 });
  },
  mineBeep: (pos: P3) => at('bip-mina', pos, 7, { gain: 2 }),
  /** la tagliola che si chiude */
  snap: (pos?: P3) => at('tagliola', pos, 60),
  /** trappola per topi: la molla e il legno */
  mouseTrap: (pos?: P3) => at('topi', pos, 25),
  /** motore elettrico che sforza per tanti secondi, poi il tonfo del fine corsa (ponte del garage, ascensore) */
  winch(pos: P3, seconds: number) {
    at('argano', pos, 22, { loop: seconds });
    at('fine-corsa', pos, 22, later(seconds));
  },
  /** le porte di ferro dell'ascensore: il soffietto che scorre e il colpo */
  liftDoor: (pos: P3) => at('ascensore-porta', pos, 26),
  /** saracinesca: le lamelle una dopo l'altra */
  shutter: (pos: P3) => at('saracinesca', pos, 40),
  /** pistola a spruzzo: tre passate */
  spray: (pos: P3) => at('spruzzo', pos, 18),
  /** nastro adesivo tirato dal rotolo */
  tape: (pos?: P3) => at('nastro', pos, 12),
  /** il bambino che sparisce nel fumo rosso */
  puff: (pos: P3) => at('sbuffo', pos, 30),
  /** pistola a piombini: un «pof» d'aria e uno scatto di plastica */
  bb: (pos?: P3) => at('piombini', pos, 18),
  /** la 9 mm col silenziatore (colpo in banca) */
  silenced: (pos?: P3) => at('silenziato', pos, 24),
  /** una foto, con la pellicola che avanza */
  camera: () => at('scatto-foto', null, 1),
  /** la campana dell'allarme della banca */
  bell: (pos: P3) => at('campana', pos, 70),
  /** il trapano che morde la porta del caveau: un pezzo, da ripetere */
  vaultDrill: (pos: P3) => at('trapano-gira', pos, 45),
  /** qualcuno preso da un piombino: «AAH!» */
  scream: (pos: P3) => at('ahi', pos, 45),
  /** atterraggio dopo un salto o una caduta (k 0–1) */
  land: (k: number, indoor: boolean) =>
    at('atterra', null, 1, { gain: 0.5 + k, rate: indoor ? 1.06 : 0.96 }),
  /** la sospensione che va a pacco su un cordolo o una buca */
  clunk: (pos: P3 | null, k: number) => at('sospensione', pos, 30, { gain: k }),
  /** botta della macchina: piano è lamiera ammaccata, forte si accartoccia tutto e cadono i vetri */
  carCrash(pos: P3, strength: number) {
    const k = Math.min(1, strength);
    if (k < 0.3) at('lamiera', pos, 60, { gain: 0.3 + k * 1.6 });
    else at('schianto', pos, 60, { gain: 0.25 + k * 0.75, rate: 1.12 - k * 0.12 });
  },
  /** il campanello dell'ascensore all'arrivo */
  ding: (pos: P3) => at('campanello', pos, 20),
  /** il cassetto della cassa e le monete: chi ha appena comprato */
  till: () => at('cassa', null, 1),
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
  /** sveglia: un vicino che urla dalla finestra («Ehi!») */
  shout: (pos: P3) => at('ehi', pos, 60),
  /** una guardia che borbotta (o grida, heat 1): sillabe senza parole, un'onda ricca passata per due formanti */
  mumble(pos: P3, hz: number, letters: number, heat: number) {
    const to = out(pos, 18 + heat * 14);
    if (!to) return;
    const c = ctx!;
    let t = c.currentTime + 0.03;
    const n = Math.max(2, Math.min(9, Math.round(letters / 5)));
    for (let i = 0; i < n; i++) {
      const dur = (0.15 - heat * 0.04) * (0.8 + Math.random() * 0.5);
      const f = hz * (1 + heat * 0.7) * (1.08 - (i / n) * 0.2 + Math.random() * 0.12);
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      o.frequency.linearRampToValueAtTime(f * 0.92, t + dur);
      const g = c.createGain();
      const own: AudioNode[] = [g];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.35 + heat * 0.45, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      // una vocale a caso
      const [f1, f2] = VOWELS[Math.floor(Math.random() * VOWELS.length)]!;
      for (const [ff, k] of [
        [f1, 1],
        [f2, 0.5],
      ] as const) {
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = ff;
        bp.Q.value = 6;
        const a = c.createGain();
        a.gain.value = k * 2;
        o.connect(bp).connect(a).connect(g);
        own.push(bp, a);
      }
      g.connect(to);
      feed(o, own, to);
      o.start(t);
      o.stop(t + dur + 0.02);
      t += dur * (Math.random() < 0.25 ? 1.7 : 0.95);
    }
  },
};

/**
 * Motore a scoppio sempre acceso: giri (0–1), volume e posizione cambiano ogni fotogramma.
 *
 * Ogni marmitta ha la sua catena, non solo il volume (Phil, 17 dicembre): la nota del motore (dente di sega), un
 * sotto-armonico e un'armonica, e un soffio di rumore che pulsa a tempo con gli scoppi; poi la distorsione, un filtro
 * passa-basso e una risonanza. Bucata: ruvida, sfiata e perde colpi. Di serie: cupa e ovattata. Sportiva: metallica e
 * aperta, scoppietta quando si molla il gas. Doppia: due tubi un filo stonati che battono fra loro, bassa e piena,
 * borbotta in rilascio. Il motorino di Fred: un due tempi sportivo, e più grosso col 70cc. Il motore cambia la nota: rifatto più pulito,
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
  // più sportivo dal 22 dicembre (Phil): prima ronzava come una zanzara. Ora ha corpo (il sotto-armonico), il soffio va
  // a colpi secchi e la risonanza è quella di una marmitta a espansione; schiocca quando si molla il gas
  motorino: {
    saw: 0.8,
    sub: 0.4,
    harm: 0.55,
    hiss: 0.3,
    pulse: 0.9,
    hissHz: 2300,
    drive: 2.8,
    lp: 1000,
    lpRpm: 3400,
    peak: 1500,
    peakQ: 3.2,
    peakDb: 8,
    twin: 0,
    pitch: 2.05,
    vol: 0.95,
    misfire: 0.02,
    wobble: 1.2,
    pops: 'crackle',
  },
  // il 70cc da corsa: più basso e grosso, aperto agli alti, il minimo che zoppica (createEngine lo prende da ENGINES.corsa)
  motorino70: {
    saw: 0.85,
    sub: 0.6,
    harm: 0.65,
    hiss: 0.36,
    pulse: 1,
    hissHz: 1900,
    drive: 3.4,
    lp: 850,
    lpRpm: 4600,
    peak: 1180,
    peakQ: 3.6,
    peakDb: 10,
    twin: 0.006,
    pitch: 1.85,
    vol: 1.15,
    misfire: 0.01,
    wobble: 1,
    pops: 'crackle',
  },
};

/** cosa cambia il motore sulla voce della marmitta */
const ENGINES: Record<string, Partial<Voice> & { lope?: number }> = {
  serie: {},
  rifatto: { wobble: 0.5, misfire: 0 },
  elaborato: { pitch: 1.06, harm: 0.2, lope: 1 },
  corsa: { lope: 1.4 },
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
    mix
      .connect(shape)
      .connect(lp)
      .connect(peak)
      .connect(hp)
      .connect(g)
      .connect(p)
      .connect(mixer.effects);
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
    p.connect(mixer.effects);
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

/** i letti d'ambiente: volume a pieno. Bassi: si devono notare solo quando tutto il resto tace */
const BEDS = { notte: nightUrl, giorno: dayUrl, lago: lakeUrl };
const BED_LEVEL = { notte: 0.03, giorno: 0.032, lago: 0.06 };
/** quanto sono lunghi i giri (suoni/effetti.py); il file ha un decimo in più davanti e dietro */
const BED_SECS = { notte: 24, giorno: 24, lago: 16 };
let beds: { gain: Record<keyof typeof BEDS, GainNode>; wall: BiquadFilterNode } | null = null;
/** chi ascolta è fra quattro mura: fuori arriva ovattato */
let indoors = false;

export function setIndoors(on: boolean) {
  if (on === indoors) return;
  indoors = on;
  mixBeds();
}
/** quanto è vicino il lago di Navi (0–1) */
function lakeNear() {
  const dx = Math.max(BRIDGE.x0 - listener.x, 0, listener.x - BRIDGE.x1);
  const dz = Math.max(LAKE_EDGE.north - listener.z, 0, listener.z - LAKE_EDGE.south);
  return Math.max(0, 1 - Math.hypot(dx, dz) / 35) ** 2;
}
function mixBeds() {
  if (!ctx || !beds) return;
  const t = ctx.currentTime;
  const k = indoors ? 0.55 : 1;
  const set = (id: keyof typeof BEDS, v: number) =>
    beds!.gain[id].gain.setTargetAtTime(v * BED_LEVEL[id] * k, t, 0.4);
  set('notte', Math.max(0, 1 - daylight * 1.5));
  set('giorno', daylight);
  set('lago', lakeNear());
  beds.wall.frequency.setTargetAtTime(indoors ? 700 : 18000, t, 0.15);
}

/** Grilli, foglie e città lontana di notte; uccelli e viale di giorno; l'acqua vicino al lago. E ogni tanto un treno. */
function startAmbience() {
  const c = ctx!;
  const wall = c.createBiquadFilter();
  wall.type = 'lowpass';
  wall.frequency.value = 18000;
  wall.connect(mixer.ambience);
  const bed = (id: keyof typeof BEDS) => {
    const g = c.createGain();
    g.gain.value = 0;
    g.connect(wall);
    void loadClip(c, BEDS[id]).then((b) => {
      if (!b) return;
      const src = c.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.loopStart = 0.1;
      src.loopEnd = 0.1 + BED_SECS[id];
      src.connect(g);
      src.start(0, 0.1 + Math.random() * BED_SECS[id]);
    });
    return g;
  };
  beds = { gain: { notte: bed('notte'), giorno: bed('giorno'), lago: bed('lago') }, wall };
  setInterval(mixBeds, 500);
  // di lontano: solo da sentire, non dicono niente della partita
  const far = () => {
    const lake = lakeNear() > 0.05;
    const night = daylight < 0.4;
    const name =
      lake && Math.random() < 0.5 ? 'nave' : night && Math.random() < 0.6 ? 'civetta' : 'treno';
    if (night || name !== 'treno' || Math.random() < 0.5) play(name, wall);
    setTimeout(far, 45000 + Math.random() * 75000);
  };
  setTimeout(far, 25000 + Math.random() * 30000);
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
    feed(src, [], dest);
    src.start();
  });
}

/**
 * Una musica che gira in tondo senza buchi, fuori dal mondo (non viene da un punto). from: dove comincia il giro nel file,
 * len: quanto dura (s). null finché l'audio non è partito (primo clic).
 */
export function loopTrack(url: string, from: number, len: number) {
  if (!ctx) return null;
  const c = ctx;
  let buf: AudioBuffer | null = null;
  let src: AudioBufferSourceNode | null = null;
  let t0 = 0;
  /** chiesta prima che il file fosse pronto */
  let pending: number | null = null;
  let dead = false;
  const g = c.createGain();
  g.connect(mixer.music);
  const go = (wait: number, level: number) => {
    src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopStart = from;
    src.loopEnd = from + len;
    src.connect(g);
    g.gain.value = level;
    t0 = c.currentTime + wait;
    src.start(t0, from);
  };
  void loadClip(c, url).then((b) => {
    buf = b;
    if (b && pending !== null && !dead) go(0, pending);
  });
  return {
    get started() {
      return !!src || pending !== null;
    },
    /** da quanto suona (s) */
    time: () => (src ? c.currentTime - t0 : 0),
    /** parte fra wait secondi; false se il file non è ancora pronto (parte da sola appena lo è) */
    start(wait: number, level: number) {
      if (dead || src) return !!src;
      if (buf) go(wait, level);
      else pending = level;
      return !!src;
    },
    stop(wait: number, fade: number) {
      if (dead) return;
      dead = true;
      const t = c.currentTime + wait;
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + fade);
      src?.stop(t + fade + 0.05);
    },
  };
}

/** un file audio che esce dall'altoparlante della macchina; null finché l'audio non è partito (primo clic) */
export function speaker(el: HTMLAudioElement | null, group: 'radio' | 'music' = 'radio') {
  if (!ctx) return null;
  const c = ctx;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  const g = c.createGain();
  g.gain.value = 0;
  const pan = c.createStereoPanner();
  if (el) c.createMediaElementSource(el).connect(lp);
  lp.connect(g).connect(pan).connect(mixer[group]);
  return {
    ctx: c,
    /** senza file: qui si attacca il suono */
    input: lp as AudioNode,
    mute: () => void g.gain.setTargetAtTime(0, c.currentTime, 0.1),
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
 * Autoradio della macchina: sette stazioni, col fruscio fra l'una e l'altra; dalla 2 alla 5 suonate al volo.
 * 1 estrada: una canzone intera composta per il gioco, da file (la genera musica/estrada.py), 2 musica popolare (fisarmonica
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
  const RECORDS: Record<number, string> = { 1: estrada, 6: krovi, 7: chisinau96 };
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
    bus.connect(hp).connect(lp).connect(sat).connect(out).connect(pan).connect(mixer.radio);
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
      feed(o2, [], g);
      o2.start(t);
      o2.stop(t + dur + 0.02);
    }
    o.connect(g).connect(nodes!.bus);
    feed(o, [g], nodes!.bus);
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
    const own: AudioNode[] = [g];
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
      own.push(bp, a);
    }
    g.connect(nodes!.bus);
    feed(o, own, nodes!.bus);
    feed(vib, [depth], g);
    for (const x of [o, vib]) {
      x.start(t);
      x.stop(t + dur + 0.02);
    }
  };
  const kick = (t: number) => tone(nodes!.bus, t, 0.18, 120, 45, 0.5, 'sine');
  const snare = (t: number) => noise(nodes!.bus, t, 0.12, 1800, 0.8, 0.25);

  /** un passo del sequencer (sedicesimi) della stazione accesa */
  const play = (t: number) => {
    const s = step++;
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
