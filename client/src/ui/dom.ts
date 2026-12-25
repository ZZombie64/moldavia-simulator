/** un elemento di index.html, dal suo id */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** un testo scritto da altri (nomi dei giocatori, titoli) dentro l'HTML */
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
