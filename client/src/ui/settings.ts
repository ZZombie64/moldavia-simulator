import { isLang, setLang, type Lang } from '@game/shared';

/** la lingua del browser (o di Discord), se c'è nel gioco; se no inglese */
function browserLang(): Lang {
  for (const l of navigator.languages ?? [navigator.language]) {
    const two = l.slice(0, 2).toLowerCase();
    if (isLang(two)) return two;
  }
  return 'en';
}

/** Impostazioni di partenza. Le schermate stanno in ui/settingsScreen.ts: ogni voce di là legge e scrive un campo di qui. */
const DEFAULTS = {
  // ---- gioco
  /** lingua dei testi */
  lang: browserLang(),
  /** la guida della prima notte (game/guide.ts): accesa per chi apre il gioco la prima volta */
  guide: false,
  /** quanto sono grandi le scritte e gli indicatori durante la partita (1 = come sono disegnati) */
  hud: 1,
  crosshair: 'dot' as 'off' | 'dot' | 'big',
  crosshairColor: 'white' as 'white' | 'green' | 'yellow' | 'red',
  /** REC, data e ora della videocamera */
  osd: true,
  fps: true,
  // ---- comandi
  /** mouse */
  sensitivity: 1,
  /** mirando con le 9mm, rispetto a prima di mirare (1 = come è nato: il 60%) */
  aimSensitivity: 1,
  padSensitivity: 1,
  /** sotto questo la levetta è ferma (le levette usate non tornano mai a zero) */
  deadzone: 0.18,
  invertY: false,
  padInvertY: false,
  /** tap: un colpetto a CTRL tiene accovacciati; hold: solo finché si tiene */
  crouch: 'tap' as 'tap' | 'hold',
  /** toggle: un colpetto a SHIFT e si corre finché non ci si ferma */
  run: 'hold' as 'hold' | 'toggle',
  // ---- video
  /** quanto si disegna: per i computer meno potenti (render/quality.ts) */
  quality: 'high' as 'low' | 'medium' | 'high',
  /** righe dell'immagine: 240 è quella della videocamera */
  lines: 240 as 240 | 360 | 480 | 720,
  /** fin dove si vede, in metri: oltre c'è solo la foschia */
  view: 260,
  /** fotogrammi al secondo al massimo (0 = quanti ne regge lo schermo) */
  fpsLimit: 0 as 0 | 30 | 60 | 120,
  fov: 75,
  brightness: 1,
  /** quanto è rovinato il nastro: 0 immagine pulita, 1 come è nato */
  vhs: 1,
  /** l'immagine che si strappa negli urti */
  glitch: true,
  /** quanto trema e ondeggia la videocamera a mano */
  shake: 1,
  // ---- audio, da 0 a 1
  /** generale: moltiplica tutti gli altri */
  volume: 1,
  effects: 1,
  ambience: 1,
  music: 1,
  radio: 1,
  /** zitto quando si guarda un'altra finestra */
  muteAway: false,
};
export type Settings = typeof DEFAULTS;

/** i valori ammessi dove si sceglie da un elenco */
const ALLOWED: Partial<Record<keyof Settings, readonly unknown[]>> = {
  crosshair: ['off', 'dot', 'big'],
  crosshairColor: ['white', 'green', 'yellow', 'red'],
  crouch: ['tap', 'hold'],
  run: ['hold', 'toggle'],
  quality: ['low', 'medium', 'high'],
  lines: [240, 360, 480, 720],
  fpsLimit: [0, 30, 60, 120],
};

/** Impostazioni locali del giocatore, salvate nel browser. */
export const settings: Settings = { ...DEFAULTS };

const KEY = 'settings-v1';
settings.guide = localStorage.getItem(KEY) === null;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
  for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const v = saved[k];
    // un valore storto o di una versione vecchia non entra: resta quello di partenza
    if (typeof v !== typeof DEFAULTS[k]) continue;
    if (ALLOWED[k] && !ALLOWED[k].includes(v)) continue;
    if (k === 'lang' && !isLang(v)) continue;
    (settings as Record<string, unknown>)[k] = v;
  }
} catch {
  // impostazioni corrotte: si usano quelle predefinite
}
setLang(settings.lang);

export function saveSettings() {
  localStorage.setItem(KEY, JSON.stringify(settings));
}

/** tutto come all'inizio, tranne la lingua e la guida: chi le ha scelte non le ha sbagliate */
export function resetSettings() {
  const { lang, guide } = settings;
  Object.assign(settings, DEFAULTS, { lang, guide });
  saveSettings();
}
