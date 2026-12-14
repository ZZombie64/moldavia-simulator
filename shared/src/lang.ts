// Lingua dei testi a schermo: 'it' (l'originale) o 'en'. La sceglie il client (impostazioni); il server
// resta in italiano e gli avvisi li manda in tutte e due le lingue (Txt), così ognuno legge la sua.
//
// Come si scrive un testo nuovo:
// - nel codice: L('Pronto', 'Ready'), anche coi pezzi dentro: L(`${n} lei`, `${n} lei`);
// - nelle tabelle (oggetti, ruoli, upgrade…): tl({ name: 'Pinze', price: 75 }, { name: 'Pliers' });
//   il campo resta una stringa e cambia da solo con la lingua, chi lo legge non deve fare niente;
// - dal server: T(() => L(`${n} ha comprato…`, `${n} bought…`)) dà { it, en }; il client usa pick().

export type Lang = 'it' | 'en';
export const LANGS: readonly Lang[] = ['it', 'en'];

let lang: Lang = 'it';
export const getLang = () => lang;
export function setLang(l: Lang) {
  lang = l;
}

/** Il testo nella lingua scelta. */
export function L(it: string, en: string): string {
  return lang === 'en' ? en : it;
}

/** Un testo in tutte e due le lingue: lo mandano il server e chi parla a tutti. */
export interface Txt {
  it: string;
  en: string;
}

/** Calcola fn una volta per lingua (L e i campi tradotti con tl dentro fn seguono la lingua). */
export function T(fn: () => string): Txt {
  const was = lang;
  try {
    lang = 'it';
    const it = fn();
    lang = 'en';
    const en = fn();
    return { it, en };
  } finally {
    lang = was;
  }
}

/** Da Txt alla lingua scelta (un testo semplice resta com'è). */
export const pick = (t: Txt | string): string => (typeof t === 'string' ? t : t[lang]);

type Same<V> = V extends string ? string : V extends readonly string[] ? readonly string[] : V;

/**
 * Aggiunge la traduzione inglese ai campi di testo di un oggetto (o di un array, per indice): da qui in poi
 * quei campi danno il testo nella lingua scelta. Restituisce lo stesso oggetto.
 */
export function tl<O extends readonly string[]>(o: O, en: Record<number, string>): O;
export function tl<O extends object>(o: O, en: { [K in keyof O]?: Same<O[K]> }): O;
export function tl<O extends object>(o: O, en: Record<string, unknown>): O {
  for (const k of Object.keys(en) as (keyof O)[]) {
    const it = o[k];
    const e = en[k as string];
    Object.defineProperty(o, k, {
      enumerable: true,
      configurable: true,
      get: () => (lang === 'en' ? e : it),
    });
  }
  return o;
}
