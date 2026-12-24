// Lingua dei testi a schermo: 'it' (l'originale), 'en' o 'es'. La sceglie il client (impostazioni); il server
// resta in italiano e gli avvisi li manda in tutte le lingue (Txt), così ognuno legge la sua.
//
// Come si scrive un testo nuovo (le tre lingue sono obbligatorie: se ne manca una non compila):
// - nel codice: L('Pronto', 'Ready', 'Listo'), anche coi pezzi dentro: L(`${n} notti`, `${n} nights`, `${n} noches`);
// - nelle tabelle (oggetti, ruoli, upgrade…): tl({ name: 'Pinze', price: 75 }, { name: 'Pliers' }, { name: 'Alicates' });
//   il campo resta una stringa e cambia da solo con la lingua, chi lo legge non deve fare niente;
// - dal server: T(() => L(`${n} ha comprato…`, `${n} bought…`, `${n} ha comprado…`)) dà un Txt; il client usa pick();
// - nella pagina (client/index.html): data-en="…" e data-es="…" sul tag (li controlla server/test/lingue.test.ts).
// Parole fisse: milizia = police = milicia; Scassinatore = Lockpicker = Cerrajero; Armato = Gunman = Pistolero;
// Forte = Muscle = Forzudo; Autista = Driver = Conductor. In inglese le virgolette sono “ ”, nelle altre due « ».

export type Lang = 'it' | 'en' | 'es';
export const LANGS: readonly Lang[] = ['it', 'en', 'es'];
export const isLang = (l: unknown): l is Lang => LANGS.includes(l as Lang);

let lang: Lang = 'it';
export const getLang = () => lang;
export function setLang(l: Lang) {
  lang = l;
}

/** Il testo nella lingua scelta. */
export function L(it: string, en: string, es: string): string {
  return lang === 'it' ? it : lang === 'en' ? en : es;
}

/** Un testo in tutte le lingue: lo mandano il server e chi parla a tutti. */
export type Txt = Record<Lang, string>;

/** Calcola fn una volta per lingua (L e i campi tradotti con tl dentro fn seguono la lingua). */
export function T(fn: () => string): Txt {
  const was = lang;
  const out = {} as Txt;
  try {
    for (lang of LANGS) out[lang] = fn();
    return out;
  } finally {
    lang = was;
  }
}

/** Da Txt alla lingua scelta (un testo semplice resta com'è). */
export const pick = (t: Txt | string): string => (typeof t === 'string' ? t : (t[lang] ?? t.en));

type Same<V> = V extends string ? string : V extends readonly string[] ? readonly string[] : V;

/**
 * Aggiunge le traduzioni ai campi di testo di un oggetto (o di un array, per indice): da qui in poi quei campi danno
 * il testo nella lingua scelta. Restituisce lo stesso oggetto.
 */
export function tl<O extends readonly string[]>(
  o: O,
  en: Record<number, string>,
  es: Record<number, string>,
): O;
export function tl<O extends object, E extends { [K in keyof O]?: Same<O[K]> }>(
  o: O,
  en: E,
  es: { [K in keyof E]: K extends keyof O ? Same<O[K]> : never },
): O;
export function tl<O extends object>(
  o: O,
  en: Record<string, unknown>,
  es: Record<string, unknown>,
): O {
  for (const k of Object.keys(en) as (keyof O & string)[]) {
    const all: Record<Lang, unknown> = { it: o[k], en: en[k], es: es[k] };
    Object.defineProperty(o, k, {
      enumerable: true,
      configurable: true,
      get: () => all[lang],
    });
  }
  return o;
}
