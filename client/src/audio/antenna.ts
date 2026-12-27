import {
  ANTENNA_PATH,
  getLang,
  unpackAir,
  type AirOn,
  type AntennaHello,
  type AntennaLink,
  type AntennaNews,
} from '@game/shared';
import { openLink } from '../net/session';
import { speaker } from './sfx';

// Chi riceve l'antenna (shared/src/antenna.ts): dove YouTube non può entrare, il video arriva dalla scheda del browser di uno
// della banda. L'immagine finisce su una tela (il televisore, o l'angolo dell'autoradio), il suono esce dagli
// altoparlanti del gioco. La pagina che trasmette è src/antennaPage.ts.

/** quanto si aspetta prima di mostrare quello che arriva: assorbe gli sbalzi della linea (s) */
const DELAY = 0.4;
/** senza niente in arrivo per tanto (ms), l'immagine non c'è più */
const LOST = 3000;
/** nessuno ascolta più: si stacca dopo un po', non a ogni passo fuori portata (ms) */
const LINGER = 5000;

export interface Spot {
  /** null = seduti dentro la macchina */
  pos: [number, number, number] | null;
  range: number;
  /** 0 = ovattato da un vetro o da un muro, 1 = aria aperta */
  open: number;
}

/** la tela ha le proporzioni del televisore; l'autoradio la ritaglia */
const canvas = document.createElement('canvas');
[canvas.width, canvas.height] = [730, 480];
const pen = canvas.getContext('2d')!;

let key = () => '';
let ws: WebSocket | null = null;
let retryAt = 0;
let news: AntennaNews | null = null;
let got = 0;
/** dove si sta trasmettendo, e quando è arrivata l'ultima immagine */
let airOn: AirOn | null = null;
let pictureAt = -Infinity;
let drawn = 0;
const wanted = { tv: false, tape: false };
let idleAt = 0;

let out: ReturnType<typeof speaker> = null;
let audio: AudioDecoder | null = null;
let video: VideoDecoder | null = null;
/** dall'orologio di chi trasmette a quello dell'audio (s) */
let shift: number | null = null;
const frames: VideoFrame[] = [];
const sounds = new Set<AudioBufferSourceNode>();

function hush() {
  for (const s of sounds) s.stop();
  sounds.clear();
  for (const f of frames.splice(0)) f.close();
  shift = null;
}

function play(data: AudioData) {
  const { ctx, input } = out!;
  const buffer = ctx.createBuffer(data.numberOfChannels, data.numberOfFrames, data.sampleRate);
  for (let i = 0; i < data.numberOfChannels; i++)
    data.copyTo(buffer.getChannelData(i), { planeIndex: i, format: 'f32-planar' });
  const at = data.timestamp / 1e6;
  data.close();
  const now = ctx.currentTime;
  // arrivato tardi, o troppo avanti: si riprende il passo
  if (shift === null || at + shift < now + 0.01 || at + shift > now + 1.5) {
    hush();
    shift = now + DELAY - at;
  }
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.connect(input);
  s.start(at + shift);
  sounds.add(s);
  s.onended = () => sounds.delete(s);
}

function receive(msg: Uint8Array) {
  got++;
  const { on, packets } = unpackAir(msg);
  if (on !== airOn) {
    airOn = on;
    hush();
  }
  for (const p of packets) {
    const chunk = { timestamp: Math.round(p.at * 1000), data: p.data };
    if (p.kind === 'audio') {
      if (audio?.state !== 'configured') {
        audio = new AudioDecoder({ output: play, error: () => (audio = null) });
        audio.configure({ codec: 'opus', sampleRate: 48000, numberOfChannels: 2 });
      }
      audio.decode(new EncodedAudioChunk({ type: 'key', ...chunk }));
      continue;
    }
    if (video?.state !== 'configured') {
      if (p.kind !== 'key') continue;
      video = new VideoDecoder({
        output(f) {
          frames.push(f);
          // il gioco è fermo (finestra nascosta): non si accumulano
          if (frames.length > 40) frames.shift()!.close();
        },
        error: () => (video = null),
      });
      video.configure({ codec: 'vp8', optimizeForLatency: true });
    }
    video.decode(new EncodedVideoChunk({ type: p.kind === 'key' ? 'key' : 'delta', ...chunk }));
  }
}

function connect() {
  const now = performance.now();
  if (ws || now < retryAt || !key() || !('VideoDecoder' in window)) return;
  out ??= speaker(null);
  if (!out) return; // l'audio parte col primo clic
  retryAt = now + 3000;
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const sock = (ws = new WebSocket(`${proto}://${location.host}${ANTENNA_PATH}`));
  sock.binaryType = 'arraybuffer';
  got = 0;
  sock.onopen = () => sock.send(JSON.stringify({ watch: key() } satisfies AntennaHello));
  sock.onmessage = (e: MessageEvent<string | ArrayBuffer>) => {
    if (ws !== sock) return;
    if (typeof e.data !== 'string') return receive(new Uint8Array(e.data));
    news = JSON.parse(e.data) as AntennaNews;
    // il server sa così quanto è indietro la linea
    sock.send(String(got));
  };
  sock.onclose = () => {
    if (ws === sock) unplug();
  };
}

function unplug() {
  const old = ws;
  ws = null;
  old?.close();
  news = null;
  airOn = null;
  pictureAt = -Infinity;
  hush();
  for (const d of [audio, video]) if (d && d.state !== 'closed') d.close();
  audio = video = null;
}

/** mette sulla tela l'immagine di adesso */
function draw() {
  const now = out!.ctx.currentTime;
  let last: VideoFrame | undefined;
  while (frames[0] && (shift === null || frames[0].timestamp / 1e6 + shift <= now)) {
    last?.close();
    last = frames.shift();
  }
  if (!last) return;
  const { width: w, height: h } = canvas;
  const k = Math.min(w / last.displayWidth, h / last.displayHeight);
  const [iw, ih] = [last.displayWidth * k, last.displayHeight * k];
  pen.drawImage(last, (w - iw) / 2, (h - ih) / 2, iw, ih);
  last.close();
  pictureAt = performance.now();
  drawn++;
}

export const antenna = {
  canvas,
  /** cambia a ogni immagine nuova */
  get drawn() {
    return drawn;
  },
  /** c'è un'antenna accesa; undefined: non si sa ancora */
  get up() {
    return news?.live;
  },
  /** la chiave del mio posto in partita, com'è adesso */
  use(k: () => string) {
    key = k;
  },
  /**
   * Ogni fotogramma, da chi vorrebbe mostrare un video. spot null = spento o fuori portata. Vero se il video sta arrivando
   * proprio lì.
   */
  listen(on: AirOn, spot: Spot | null): boolean {
    wanted[on] = !!spot;
    const now = performance.now();
    if (wanted.tv || wanted.tape) {
      idleAt = now;
      connect();
    } else if (ws && now - idleAt > LINGER) unplug();
    if (airOn !== on || !out) return false;
    if (!spot) {
      out.mute();
      return false;
    }
    out.set(spot.pos, spot.range, spot.open);
    draw();
    return !!news?.live && now - pictureAt < LOST;
  },
  /** apre la pagina dell'antenna nel browser; con `spare` anche se ce n'è già una accesa */
  async open(spare = false) {
    document.exitPointerLock?.(); // Discord chiede conferma: serve il mouse
    const r = await fetch(ANTENNA_PATH, {
      headers: { 'X-Key': key(), 'X-Lang': getLang() },
    }).catch(() => null);
    if (!r?.ok) return;
    const link = (await r.json()) as AntennaLink;
    if (spare || !link.live) openLink(link.url);
  },
  /** per le prove */
  debug: () => ({
    news,
    got,
    airOn,
    drawn,
    shift,
    frames: frames.length,
    sounds: sounds.size,
    audio: audio?.state,
    video: video?.state,
  }),
};
