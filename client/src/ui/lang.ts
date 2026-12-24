import { getLang } from '@game/shared';

// I testi fissi della pagina (index.html): chi ha data-en="…" e data-es="…" ha lì le traduzioni; l'italiano è
// il testo scritto nel tag, che si tiene da parte (data-it) la prima volta.

export function applyPageLang() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>('[data-en]').forEach((el) => {
    el.dataset.it ??= el.textContent ?? '';
    el.textContent = el.dataset[lang] ?? el.dataset.en!;
  });
}
