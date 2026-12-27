import {
  ANTENNA_PATH,
  L,
  isLang,
  packAir,
  setLang,
  type AirPacket,
  type AntennaHello,
  type AntennaNews,
} from '@game/shared';
import { createYouTube } from './audio/youtube';

// La pagina dell'antenna (client/antenna.html), aperta nel browser da chi gioca dentro Discord. Il video lo suona il
// riproduttore ufficiale di YouTube, allo stesso punto degli altri; il browser chiede se condividere questa scheda, e
// quello che si vede e si sente nel riquadro va al server, che lo passa al gioco (audio/antenna.ts).
// Niente timer: quando la scheda sta dietro ad altre finestre il browser li rallenta. Danno il passo i messaggi e il suono.

declare class MediaStreamTrackProcessor<T> {
  constructor(o: { track: MediaStreamTrack });
  readable: ReadableStream<T>;
}
declare const CropTarget: { fromElement(el: Element): Promise<object> };
type TabTrack = MediaStreamTrack & { cropTo(t: object): Promise<void> };

const [W, H] = [854, 480];
const FPS = 24;
/** ogni quanto un'immagine intera: chi si collega comincia da lì (ms) */
const KEY_EVERY = 2000;
/** ogni quanto parte un messaggio (ms) */
const SEND_EVERY = 100;

const $ = (id: string) => document.getElementById(id)!;
const [token = '', lang] = location.hash.slice(1).split('.');
if (isLang(lang)) setLang(lang);
document.documentElement.lang = lang ?? 'it';
const say = (text: string) => ($('say').textContent = text);
const can = 'MediaStreamTrackProcessor' in window && 'CropTarget' in window;

$('title').textContent = L('L’ANTENNA', 'THE AERIAL', 'LA ANTENA');
$('how').textContent = can
  ? L(
      'Accendila e lascia aperta questa scheda: il video arriva sul televisore e nell’autoradio di tutti, dentro Discord. Basta che lo faccia uno della banda. Quando il browser chiede, condividi QUESTA scheda, con l’audio.',
      'Turn it on and leave this tab open: the video reaches everyone’s TV and car radio, inside Discord. Only one of the gang has to do it. When the browser asks, share THIS tab, with its audio.',
      'Enciéndela y deja abierta esta pestaña: el vídeo llega a la tele y a la radio del coche de todos, dentro de Discord. Basta con que lo haga uno de la banda. Cuando el navegador pregunte, comparte ESTA pestaña, con el audio.',
    )
  : L(
      'Questo browser non può trasmettere: copia l’indirizzo e aprilo con Chrome o Edge, su un computer. Qui puoi solo guardare.',
      'This browser can’t broadcast: copy the address and open it with Chrome or Edge, on a computer. Here you can only watch.',
      'Este navegador no puede emitir: copia la dirección y ábrela con Chrome o Edge, en un ordenador. Aquí solo puedes mirar.',
    );
const onBtn = $('on') as HTMLButtonElement;
const lookBtn = $('look') as HTMLButtonElement;
onBtn.classList.toggle('hidden', !can);
lookBtn.textContent = L('SOLO GUARDARE QUI', 'JUST WATCH HERE', 'SOLO MIRAR AQUÍ');

const tube = createYouTube($('video'), W, H, say);
let ws: WebSocket;
let news: AntennaNews | null = null;
/** il browser fa partire il suono solo dopo un clic */
let started = false;
let air: ReturnType<typeof broadcast> | null = null;

function show() {
  onBtn.textContent = air
    ? L('SPEGNI L’ANTENNA', 'TURN THE AERIAL OFF', 'APAGAR LA ANTENA')
    : L('ACCENDI L’ANTENNA', 'TURN THE AERIAL ON', 'ENCENDER LA ANTENA');
  document.body.classList.toggle('air', !!air);
  lookBtn.classList.toggle('hidden', started);
  $('idle').classList.toggle('hidden', started && !!news?.what);
  $('idle').textContent = news?.what
    ? ''
    : L('NESSUN VIDEO, PER ORA', 'NO VIDEO, FOR NOW', 'NINGÚN VÍDEO, POR AHORA');
  $('state').textContent = !air
    ? news?.live
      ? L(
          'C’è già un’antenna accesa: non serve la tua.',
          'There’s already an aerial on: yours isn’t needed.',
          'Ya hay una antena encendida: la tuya no hace falta.',
        )
      : L('Antenna spenta', 'Aerial off', 'Antena apagada')
    : L(
        `IN ONDA · guardano in ${news?.watchers ?? 0}`,
        `ON AIR · ${news?.watchers ?? 0} watching`,
        `EN EL AIRE · mirando: ${news?.watchers ?? 0}`,
      );
}

function connect() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}${ANTENNA_PATH}`);
  ws.onopen = () => {
    ws.send(JSON.stringify({ send: token } satisfies AntennaHello));
    if (air) ws.send('1');
  };
  ws.onmessage = (e: MessageEvent<string>) => {
    const was = news;
    news = JSON.parse(e.data) as AntennaNews;
    if (started) tube.update(news.what, 100);
    air?.news(news, was);
    show();
  };
  ws.onclose = (e) => {
    news = null;
    if (e.code !== 4404 && e.code !== 4000) return void setTimeout(connect, 2000);
    air?.stop();
    tube.update(null, 0);
    started = true;
    show();
    onBtn.classList.add('hidden');
    say(
      e.code === 4000
        ? L(
            'Trasmette un altro della banda: puoi chiudere questa scheda.',
            'Someone else in the gang is broadcasting: you can close this tab.',
            'Emite otro de la banda: puedes cerrar esta pestaña.',
          )
        : L(
            'La partita è finita: riapri l’antenna dal gioco.',
            'The game is over: open the aerial again from the game.',
            'La partida ha terminado: vuelve a abrir la antena desde el juego.',
          ),
    );
  };
}

/** la scheda condivisa, tradotta in pezzi e mandata al server */
function broadcast(tracks: { picture: MediaStreamTrack; sound: MediaStreamTrack }) {
  let live = true;
  let needKey = true;
  let keyAt = 0;
  let frameAt = 0;
  let sentAt = 0;
  /** il momento del prossimo pezzo di suono (ms) */
  let soundAt = 0;
  let packets: AirPacket[] = [];
  const sketch = new OffscreenCanvas(W, H);
  const pen = sketch.getContext('2d', { alpha: false })!;

  const flush = () => {
    if (!packets.length) return;
    const on = news?.what?.on;
    // la linea in salita non ce la fa: si salta fino alla prossima immagine intera
    if (ws.bufferedAmount > 600_000) needKey = true;
    else if (on && ws.readyState === ws.OPEN) ws.send(packAir(on, packets));
    packets = [];
    sentAt = performance.now();
  };
  const add = (kind: AirPacket['kind'], c: EncodedVideoChunk | EncodedAudioChunk) => {
    const data = new Uint8Array(c.byteLength);
    c.copyTo(data);
    if (kind === 'key') flush(); // un'immagine intera sta sempre in testa al suo messaggio
    packets.push({ kind, at: c.timestamp / 1000, data });
    if (performance.now() - sentAt > SEND_EVERY) flush();
  };
  const fail = (e: DOMException) => {
    console.error(e);
    stop();
  };
  const video = new VideoEncoder({
    output: (c) => add(c.type === 'key' ? 'key' : 'video', c),
    error: fail,
  });
  video.configure({
    codec: 'vp8',
    width: W,
    height: H,
    bitrate: 1_000_000,
    framerate: FPS,
    latencyMode: 'realtime',
  });
  const audio = new AudioEncoder({ output: (c) => add('audio', c), error: fail });

  /** manda quello che c'è sulla tela */
  const shoot = () => {
    if (!live || !news?.watchers || video.encodeQueueSize > 2) return;
    const now = performance.now();
    const keyFrame = needKey || now - keyAt > KEY_EVERY;
    if (keyFrame) {
      keyAt = now;
      needKey = false;
    }
    frameAt = now;
    const f = new VideoFrame(sketch, { timestamp: Math.round(now * 1000) });
    video.encode(f, { keyFrame });
    f.close();
  };

  const each = async <T>(track: MediaStreamTrack, use: (x: T) => void) => {
    const from = new MediaStreamTrackProcessor<T>({ track }).readable.getReader();
    for (;;) {
      const { done, value } = await from.read();
      if (done || !live) return void from.cancel();
      use(value);
    }
  };
  each<VideoFrame>(tracks.picture, (f) => {
    if (performance.now() - frameAt > 1000 / FPS - 6) {
      pen.fillRect(0, 0, W, H);
      const k = Math.min(W / f.displayWidth, H / f.displayHeight);
      const [w, h] = [f.displayWidth * k, f.displayHeight * k];
      pen.drawImage(f, (W - w) / 2, (H - h) / 2, w, h);
      shoot();
    }
    f.close();
  }).catch(fail);
  each<AudioData>(tracks.sound, (d) => {
    const now = performance.now();
    if (Math.abs(soundAt - now) > 150) soundAt = now;
    const { sampleRate, numberOfChannels, numberOfFrames } = d;
    if (audio.state === 'unconfigured')
      audio.configure({ codec: 'opus', sampleRate, numberOfChannels, bitrate: 112_000 });
    if (news?.watchers && audio.state === 'configured') {
      const data = new Float32Array(numberOfFrames * numberOfChannels);
      for (let i = 0; i < numberOfChannels; i++)
        d.copyTo(data.subarray(i * numberOfFrames), { planeIndex: i, format: 'f32-planar' });
      const mine = new AudioData({
        format: 'f32-planar',
        sampleRate,
        numberOfChannels,
        numberOfFrames,
        timestamp: Math.round(soundAt * 1000),
        data,
      });
      audio.encode(mine);
      mine.close();
    }
    soundAt += (numberOfFrames / sampleRate) * 1000;
    d.close();
  }).catch(fail);

  const stop = () => {
    if (!live) return;
    live = false;
    for (const t of Object.values(tracks)) t.stop();
    for (const e of [video, audio]) if (e.state !== 'closed') e.close();
    air = null;
    if (ws.readyState === ws.OPEN) ws.send('0');
    show();
  };
  for (const t of Object.values(tracks)) t.onended = stop;
  return {
    stop,
    news(n: AntennaNews, was: AntennaNews | null) {
      if (n.watchers > (was?.watchers ?? 0) || n.what?.on !== was?.what?.on) needKey = true;
      // immagine ferma (video in pausa): il browser non ne manda di nuove, si ripete l'ultima
      if (needKey || performance.now() - frameAt > 900) shoot();
    },
  };
}

async function turnOn() {
  say('');
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: { max: FPS } },
      // il suono esce dal gioco: qui la scheda sta zitta, se no si sentirebbe due volte
      audio: {
        suppressLocalAudioPlayback: true,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
    } as DisplayMediaStreamOptions);
  } catch {
    return; // ha detto di no
  }
  const [picture] = stream.getVideoTracks() as TabTrack[];
  const [sound] = stream.getAudioTracks();
  const drop = (why: string) => {
    for (const t of stream.getTracks()) t.stop();
    say(why);
  };
  try {
    // si trasmette solo il riquadro del video; con un'altra scheda o finestra non riesce, e non parte niente
    await picture!.cropTo(await CropTarget.fromElement($('stage')));
  } catch {
    return drop(
      L(
        'Hai scelto un’altra finestra: riprova e condividi QUESTA scheda.',
        'You picked another window: try again and share THIS tab.',
        'Has elegido otra ventana: prueba otra vez y comparte ESTA pestaña.',
      ),
    );
  }
  if (!sound)
    return drop(
      L(
        'Manca il suono: riprova e lascia acceso «condividi anche l’audio della scheda».',
        'There’s no sound: try again and leave “also share tab audio” on.',
        'Falta el sonido: prueba otra vez y deja activado «compartir también el audio de la pestaña».',
      ),
    );
  started = true;
  air = broadcast({ picture: picture!, sound });
  if (ws.readyState === ws.OPEN) ws.send('1');
  if (news) tube.update(news.what, 100);
  show();
}

onBtn.addEventListener('click', () => (air ? air.stop() : void turnOn()));
lookBtn.addEventListener('click', () => {
  started = true;
  if (news) tube.update(news.what, 100);
  show();
});
connect();
show();
