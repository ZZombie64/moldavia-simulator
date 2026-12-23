import { setLang, type Lang } from '@game/shared';

/** Impostazioni locali del giocatore, salvate nel browser. */
export const settings = {
  sensitivity: 1,
  fov: 75,
  brightness: 1,
  /** volume generale, da 0 a 1 */
  volume: 1,
  /** quanto si disegna: per i computer meno potenti (render/quality.ts) */
  quality: 'high' as 'low' | 'medium' | 'high',
  /** fin dove si vede, in metri: oltre c'è solo la foschia */
  view: 260,
  /** la guida della prima notte (game/guide.ts): accesa per chi apre il gioco la prima volta */
  guide: false,
  /** lingua dei testi: chi ha il browser (o Discord) in italiano parte in italiano, gli altri in inglese */
  lang: (navigator.language.toLowerCase().startsWith('it') ? 'it' : 'en') as Lang,
};

const KEY = 'settings-v1';
settings.guide = localStorage.getItem(KEY) === null;
try {
  Object.assign(settings, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
} catch {
  // impostazioni corrotte: si usano quelle predefinite
}
if (settings.lang !== 'it' && settings.lang !== 'en') settings.lang = 'it';
if (!['low', 'medium', 'high'].includes(settings.quality)) settings.quality = 'high';
setLang(settings.lang);

export function saveSettings() {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
