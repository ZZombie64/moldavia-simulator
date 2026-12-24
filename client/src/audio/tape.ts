import { L } from '@game/shared';
import { toast } from '../ui/screens';
import { inDiscord, openLink } from '../net/session';
import { getVolume, listenerPos } from './sfx';

// La «cassetta» dell'autoradio: una canzone da YouTube, col riproduttore ufficiale (IFrame API). Si vede
// in un angolo finché la si sente, come chiedono le regole di YouTube, e quindi mai nascosta. Quale video
// e da quanto suona lo dice il server: qui si sta a tempo con gli altri, e ci si riallinea se si va fuori.
// Dentro Discord le pagine esterne sono bloccate (lo dice la sua Content-Security-Policy): lì la cassetta
// non può suonare nel gioco, e U apre il video nel browser, già al punto dove sono gli altri.

interface YtPlayer {
  loadVideoById(o: { videoId: string; startSeconds: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(s: number, ahead: boolean): void;
  setVolume(v: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData?(): { title?: string };
}
interface YtApi {
  Player: new (
    el: HTMLElement,
    o: {
      host: string;
      width: number;
      height: number;
      playerVars: Record<string, number | string>;
      events: { onReady(): void; onError(e: { data: number }): void; onAutoplayBlocked(): void };
    },
  ) => YtPlayer;
}
declare global {
  interface Window {
    YT?: YtApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** fuori dalla macchina si sente fino a qui (m), coi finestrini giù */
const RANGE = 26;

let api: Promise<YtApi> | null = null;
function loadApi() {
  api ??= new Promise<YtApi>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => reject(new Error('YouTube unreachable'));
    document.head.append(s);
    setTimeout(() => reject(new Error('YouTube timeout')), 12000);
  });
  return api;
}

export function createTape() {
  const box = document.createElement('div');
  box.id = 'tape';
  box.className = 'hidden';
  box.innerHTML = '<p>♫ <span></span></p><div></div>';
  document.body.append(box);
  const title = box.querySelector('span')!;
  let player: YtPlayer | null = null;
  let ready = false;
  let broken = inDiscord;
  /** la canzone che gira adesso, se sono a portata d'orecchio */
  let now_: { id: string; t: number } | null = null;
  let loaded = '';
  let checkAt = 0;
  let playing = false;
  let warned = '';

  const start = () => {
    if (player || broken) return;
    loadApi()
      .then((YT) => {
        if (player) return;
        player = new YT.Player(box.querySelector('div')!, {
          host: 'https://www.youtube-nocookie.com',
          width: 256,
          height: 200,
          playerVars: {
            controls: 0,
            disablekb: 1,
            playsinline: 1,
            rel: 0,
            origin: location.origin,
          },
          events: {
            onReady: () => (ready = true),
            onError(e) {
              toast(
                e.data === 101 || e.data === 150
                  ? L(
                      'Questo video non si può sentire fuori da YouTube: provane un altro.',
                      'This video can’t be played outside YouTube: try another one.',
                      'Este vídeo no se puede escuchar fuera de YouTube: prueba con otro.',
                    )
                  : L(
                      'La cassetta è rovinata: video non trovato.',
                      'The tape is ruined: video not found.',
                      'La cinta está estropeada: vídeo no encontrado.',
                    ),
              );
            },
            onAutoplayBlocked: () =>
              toast(
                L(
                  'Il browser blocca la musica: fai un clic e riprova.',
                  'The browser is blocking the music: click and try again.',
                  'El navegador bloquea la música: haz clic y vuelve a probar.',
                ),
              ),
          },
        });
      })
      .catch(() => {
        broken = true;
      });
  };

  return {
    /** qui YouTube non può suonare: si ascolta nel browser */
    get blocked() {
      return broken;
    },
    /** apre la canzone su YouTube, al punto dove sono gli altri */
    openOutside(id = now_?.id, t = now_?.t ?? 0) {
      if (!id) return;
      document.exitPointerLock?.(); // Discord chiede conferma: serve il mouse
      openLink(`https://www.youtube.com/watch?v=${id}&t=${Math.floor(t)}s`);
    },
    /** ogni fotogramma. song null = radio spenta o su un'altra stazione; open = finestrini giù (0..1) */
    update(
      song: { id: string; t: number } | null,
      inside: boolean,
      at: { x: number; y: number; z: number },
      open: number,
    ) {
      const l = listenerPos();
      const dist = inside ? 0 : Math.hypot(at.x - l.x, at.y - l.y, at.z - l.z);
      const on = !!song && dist < RANGE;
      if (on) start();
      now_ = on ? song : null;
      box.classList.toggle('hidden', !on || (broken && !inside));
      if (broken) {
        if (!on || !inside || warned === song.id) return;
        warned = song.id;
        title.textContent = L(
          'U · ascoltala su YouTube',
          'U · listen on YouTube',
          'U · escúchala en YouTube',
        );
        toast(
          L(
            'Qui YouTube non può suonare nel gioco: premi U per aprire la canzone nel browser.',
            'YouTube can’t play inside the game here: press U to open the song in the browser.',
            'Aquí YouTube no puede sonar dentro del juego: pulsa U para abrir la canción en el navegador.',
          ),
        );
        return;
      }
      if (!player || !ready) return;
      if (!on) {
        if (playing) player.pauseVideo();
        playing = false;
        return;
      }
      const now = performance.now();
      if (song.id !== loaded) {
        loaded = song.id;
        title.textContent = L('cassetta…', 'tape…', 'cinta…');
        player.loadVideoById({ videoId: song.id, startSeconds: song.t });
        checkAt = now + 4000;
        playing = true;
      } else if (!playing) {
        playing = true;
        player.seekTo(song.t % (player.getDuration() || 1e9), true);
        player.playVideo();
        checkAt = now + 3000;
      }
      const near = Math.pow(1 - dist / RANGE, 2);
      player.setVolume(
        Math.round(100 * getVolume('radio') * (inside ? 0.8 : near * (0.25 + 0.6 * open))),
      );
      if (now < checkAt) return;
      checkAt = now + 1500;
      const len = player.getDuration();
      const name = player.getVideoData?.().title;
      if (name && title.textContent !== name) title.textContent = name;
      if (!len) return;
      // finita, ricomincia da capo: per tutti nello stesso momento
      const want = song.t % len;
      const state = player.getPlayerState();
      if (state !== 1 && state !== 3) {
        player.seekTo(want, true);
        player.playVideo();
        if (state === -1 && warned !== song.id) {
          warned = song.id;
          toast(
            L(
              'La cassetta non parte: fai un clic sul gioco.',
              'The tape won’t start: click on the game.',
              'La cinta no arranca: haz clic en el juego.',
            ),
          );
        }
        return;
      }
      const off = Math.abs(player.getCurrentTime() - want);
      if (off > 2.5 && len - off > 2.5) player.seekTo(want, true);
    },
    /** per le prove */
    debug: () => ({
      ready,
      broken,
      loaded,
      playing,
      t: ready ? player!.getCurrentTime?.() : null,
      state: ready ? player!.getPlayerState?.() : null,
      len: ready ? player!.getDuration?.() : null,
    }),
  };
}
