import { getLang } from '@game/shared';

// I testi fissi della pagina (index.html): chi ha data-en="…" ha la versione inglese lì; quella italiana è
// il testo scritto nel tag, che si tiene da parte (data-it) la prima volta che si cambia.

export function applyPageLang() {
  const en = getLang() === 'en';
  document.documentElement.lang = getLang();
  document.querySelectorAll<HTMLElement>('[data-en]').forEach((el) => {
    el.dataset.it ??= el.textContent ?? '';
    el.textContent = en ? el.dataset.en! : el.dataset.it;
  });
}
