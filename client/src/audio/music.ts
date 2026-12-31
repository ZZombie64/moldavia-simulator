import url from './musica/chisinau-1996.mp3?url';
import { getVolume } from './sfx';

// La musica della schermata iniziale: «Chișinău, 1996» (fatta da XVII). Parte appena si apre il gioco
// (o al primo clic, se il browser non lascia suonare prima) e sfuma quando si entra nella banda.

/** quanto è forte rispetto al volume generale delle impostazioni */
const LEVEL = 0.5;
/** quanto dura la sfumata, in secondi */
const FADE = 2.5;

let el: HTMLAudioElement | null = null;
let fading = false;
let follow = 0;

const tryPlay = () => {
  if (!el || fading || !el.paused) return;
  el.play().then(unhook, () => {});
};
const unhook = () => {
  removeEventListener('pointerdown', tryPlay);
  removeEventListener('keydown', tryPlay);
};

const target = () => Math.min(1, LEVEL * getVolume('music'));

/** Fa partire la musica del titolo, se non suona già. */
export function startTitleMusic() {
  if (el) return;
  fading = false;
  el = new Audio(url);
  el.loop = true;
  el.volume = target();
  // i browser (e Discord) non fanno suonare niente prima che si tocchi la pagina: si riprova al primo clic
  addEventListener('pointerdown', tryPlay);
  addEventListener('keydown', tryPlay);
  tryPlay();
  // segue il cursore del volume nelle impostazioni
  follow = window.setInterval(() => {
    if (el && !fading) el.volume = target();
  }, 200);
}

/** Sfuma e si ferma (si è entrati nella banda). */
export function fadeOutTitleMusic() {
  const a = el;
  if (!a || fading) return;
  fading = true;
  clearInterval(follow);
  if (a.paused) return stop(a);
  const from = a.volume;
  const t0 = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / (FADE * 1000));
    // la sfumata scende più in fretta all'inizio, come una manopola girata a mano
    a.volume = from * (1 - k) * (1 - k);
    if (k < 1) requestAnimationFrame(step);
    else stop(a);
  };
  requestAnimationFrame(step);
}

function stop(a: HTMLAudioElement) {
  unhook();
  a.pause();
  a.removeAttribute('src');
  a.load();
  el = null;
}
