import { L } from '@game/shared';
import { inDiscord, openLink } from '../net/session';

// Il riproduttore ufficiale di YouTube (IFrame API), tenuto a tempo con gli altri giocatori: quale video e da quanto va
// lo dice il server, qui ci si riallinea se si va fuori. Lo usano l'autoradio (tape.ts) e il televisore del garage
// (garage/decor/tvVideo.ts). Dentro Discord le pagine esterne sono bloccate (lo dice la sua Content-Security-Policy): lì
// questo riproduttore gira nella pagina dell'antenna (antennaPage.ts), nel browser di uno della banda.

interface YtPlayer {
  loadVideoById(o: { videoId: string; startSeconds: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(s: number, ahead: boolean): void;
  setVolume(v: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  getVideoData?(): { title?: string; isLive?: boolean };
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

/** cosa suona adesso, e a che secondo; stop: è in pausa, fermo lì */
export interface Playing {
  id: string;
  t: number;
  stop?: boolean;
}

/** `spot`: l'elemento che YouTube sostituisce col suo riquadro; `toast`: dove si dicono i guai */
export function createYouTube(
  spot: HTMLElement,
  width: number,
  height: number,
  toast: (text: string) => void,
) {
  let player: YtPlayer | null = null;
  let ready = false;
  let broken = inDiscord;
  let loaded = '';
  let checkAt = 0;
  let playing = false;
  let warned = '';

  const start = () => {
    if (player || broken) return;
    loadApi()
      .then((YT) => {
        if (player) return;
        player = new YT.Player(spot, {
          host: 'https://www.youtube-nocookie.com',
          width,
          height,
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
                      'Questo video non si può aprire fuori da YouTube: provane un altro.',
                      'This video can’t be played outside YouTube: try another one.',
                      'Este vídeo no se puede abrir fuera de YouTube: prueba con otro.',
                    )
                  : L('Video non trovato.', 'Video not found.', 'Vídeo no encontrado.'),
              );
            },
            onAutoplayBlocked: () =>
              toast(
                L(
                  'Il browser blocca YouTube: fai un clic e riprova.',
                  'The browser is blocking YouTube: click and try again.',
                  'El navegador bloquea YouTube: haz clic y vuelve a probar.',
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
    /** qui YouTube non può andare: serve l'antenna (antenna.ts) */
    get broken() {
      return broken;
    },
    /** il titolo del video, appena si sa */
    get title() {
      return (ready && player?.getVideoData?.().title) || '';
    },
    /** l'immagine c'è: gira, è in pausa o riprende fiato, ma non è ancora da caricare */
    get shown() {
      return ready && !!player!.getDuration() && [1, 2, 3].includes(player!.getPlayerState());
    },
    /** apre il video su YouTube, a quel punto */
    openOutside(id: string, t: number) {
      document.exitPointerLock?.(); // Discord chiede conferma: serve il mouse
      openLink(`https://www.youtube.com/watch?v=${id}&t=${Math.floor(t)}s`);
    },
    /** ogni fotogramma. what null = spento, o troppo lontano per sentirlo; volume 0..100 */
    update(what: Playing | null, volume: number) {
      if (what) start();
      if (!player || !ready) return;
      if (!what || what.stop) {
        if (playing) player.pauseVideo();
        playing = false;
        // in pausa il quadro resta fermo dove sono tutti
        if (what && loaded === what.id && Math.abs(player.getCurrentTime() - what.t) > 1.5)
          player.seekTo(what.t, true);
        if (!what || loaded) return;
      }
      const now = performance.now();
      if (what.id !== loaded) {
        loaded = what.id;
        player.loadVideoById({ videoId: what.id, startSeconds: Math.max(0, what.t) });
        checkAt = now + 4000;
        playing = true;
      } else if (!playing) {
        playing = true;
        player.seekTo(what.t % (player.getDuration() || 1e9), true);
        player.playVideo();
        checkAt = now + 3000;
      }
      player.setVolume(Math.round(volume));
      if (now < checkAt) return;
      checkAt = now + 1500;
      const len = player.getDuration();
      if (!len) return;
      const state = player.getPlayerState();
      const live = !!player.getVideoData?.().isLive;
      // finito, ricomincia da capo: per tutti nello stesso momento
      const want = what.t % len;
      if (state !== 1 && state !== 3) {
        if (!live) player.seekTo(want, true);
        player.playVideo();
        if (state === -1 && warned !== what.id) {
          warned = what.id;
          toast(
            L(
              'Il video non parte: fai un clic sul gioco.',
              'The video won’t start: click on the game.',
              'El vídeo no arranca: haz clic en el juego.',
            ),
          );
        }
        return;
      }
      // una diretta è già a tempo da sé
      if (live) return;
      const off = Math.abs(player.getCurrentTime() - want);
      // mentre carica si ha più pazienza: a ogni salto ricomincerebbe da zero, e con la linea lenta non partirebbe mai
      const most = state === 3 ? 12 : 2.5;
      if (off > most && len - off > most) player.seekTo(want, true);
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
