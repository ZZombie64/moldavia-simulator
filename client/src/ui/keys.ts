import { L } from '@game/shared';
import { pad, padButton } from '../base/gamepad';

// Le scritte coi tasti («TIENI E · scassina la serratura», «W gas · S freno»): i tasti diventano cappucci al negativo, così
// si trovano a colpo d'occhio. I testi restano come sono scritti nel gioco: qui si riconosce solo la forma.
// Con in mano il controller, al posto dei tasti ci sono i suoi pulsanti (base/gamepad.ts, padButton).

const HOLD = /^(TIENI|HOLD|MANTÉN) /;
const ONE = '(?:SHIFT|CTRL|SPAZIO|SPACE|ESPACIO|TAB|ESC|CLICK?|[A-Z](?:/[A-Z])?|[1-9])';
const KEY = new RegExp(`^${ONE}(?: \\+ ${ONE})*(?= |$)`);
/** parole di una lettera che a inizio frase non sono un tasto: «A TERRA», «I vicini» */
const WORD = /^[AIO] /;

const CODES: Record<string, string> = {
  SPAZIO: 'Space',
  SPACE: 'Space',
  ESPACIO: 'Space',
  CTRL: 'ControlLeft',
  SHIFT: 'ShiftLeft',
  TAB: 'Tab',
  I: 'Tab',
  ESC: 'Escape',
  CLIC: 'click',
  CLICK: 'click',
  'CLIC-DESTRO': 'aim',
  'RIGHT-CLICK': 'aim',
  'CLIC-DERECHO': 'aim',
  MOUSE: 'MouseMove',
  WASD: 'KeyA',
};
/** pulsanti che ci sono solo a volte (di giorno, nel colpo, con la 9mm): le scritte che ne parlano possono arrivare prima */
const SOMETIMES: Record<string, string> = { KeyP: '▶', KeyC: '▶', aim: 'LT' };

/** Un tasto («E», «SPAZIO», «CLIC») come va scritto adesso: lui, o il pulsante del controller; null se di là non c'è. */
export function keyLabel(key: string, on?: 'foot' | 'car'): string | null {
  if (!pad.active) return key;
  const code = CODES[key.toUpperCase()] ?? `Key${key}`;
  return padButton(code, on) ?? SOMETIMES[code] ?? null;
}

const cap = (k: string) => `<kbd>${k}</kbd>`;

/** una riga alla volta, un pezzo fra due «·» alla volta */
export function withKeys(html: string) {
  if (pad.active) return withButtons(html);
  return html
    .split('<br>')
    .map((line) => {
      let out = '';
      /** il pezzo prima era un tasto da solo: l'azione gli va accanto, senza il punto */
      let alone = false;
      line.split(' · ').forEach((part, i) => {
        const hold = HOLD.exec(part)?.[0] ?? '';
        const rest = part.slice(hold.length);
        const key = !WORD.test(rest) && KEY.exec(rest)?.[0];
        const text = key ? hold + cap(key) + rest.slice(key.length) : part;
        out += (i ? (alone ? ' ' : ' · ') : '') + `<span>${text}</span>`;
        alone = !!key && key.length === rest.length;
      });
      return out;
    })
    .join('<br>');
}

// come KEY, ma senza i numeri (dal controller non ci sono) e con «E o SPAZIO», «clic spara», «TIENI E, paga»
const PAD_ONE = '(?:SHIFT|CTRL|SPAZIO|SPACE|ESPACIO|TAB|ESC|CLICK?|click?|[A-Z](?:/[A-Z])?)';
const PAD_KEY = new RegExp(`^${PAD_ONE}(?:(?: \\+ | or? )${PAD_ONE})*(?=[ ,]|$)`);

/** «SHIFT + W», «A/D», «E o SPAZIO» coi pulsanti: i doppioni una volta sola; '' se non si può fare */
function buttons(keys: string) {
  const sep = / \+ | or? |\//.exec(keys)?.[0] ?? '';
  const all = keys.split(sep || ' ').map((k) => keyLabel(k));
  if (sep === ' + ' && all.includes(null)) return '';
  return [...new Set(all.filter((k) => k !== null))].map(cap).join(sep);
}

/** withKeys col controller: quello che di là non si può fare non si scrive */
function withButtons(html: string) {
  return html
    .split('<br>')
    .map((line) => {
      let out = '';
      let alone = false;
      /** il pezzo prima era un tasto che non c'è: via anche la sua azione */
      let skip = false;
      for (const part of line.split(' · ')) {
        if (skip) {
          skip = false;
          continue;
        }
        const hold = HOLD.exec(part)?.[0] ?? '';
        const rest = part.slice(hold.length);
        const key = WORD.test(rest) ? '' : (PAD_KEY.exec(rest)?.[0] ?? '');
        const only = !!key && key.length === rest.length;
        const label = key && buttons(key);
        if (key && !label) {
          skip = only;
          continue;
        }
        const text = key ? hold + label + rest.slice(key.length) : part;
        out += (out ? (alone ? ' ' : ' · ') : '') + `<span>${text}</span>`;
        alone = only;
      }
      return out;
    })
    .filter(Boolean)
    .join('<br>');
}

// I tasti dentro le frasi: solo dove dal contesto si vede che è un tasto («premi E», «(Q, poi clic)», «R ricarica»). Una
// frase nuova che ne nomina uno in un altro modo va aggiunta qui.
// Ogni forma ha due gruppi: quello che c'è prima, che resta, e il tasto (senza «lookbehind»: i Safari vecchi non lo leggono).
const B = String.raw`(?:^|[^\p{L}\d’'])`;
const E = String.raw`(?![\p{L}\d’'])`;
const IN_TEXT = new RegExp(
  [
    // «premi E», «tenete premuto E», «premi di nuovo R», «Tieni E», «Press E»; «con R solleva»
    `(${B}(?:[Pp]remi|premuto|di nuovo|[Tt]ieni|TIENI|[Pp]ress|[Hh]old|HOLD|[Pp]ulsa|[Mm]antén|mantened|MANTÉN) )([B-HJ-NP-Z])${E}`,
    `(${B}con )([ER])${E}`,
    // «(WASD)», «(E)», «(Q, poi clic)», «(o P, da dove sei)»
    String.raw`(\((?:or? )?)(WASD|[EMPQ])(?=[,)]| y luego)`,
    // «Q tira fuori», «E la prende», «I apre», «E per levartelo», «CTRL e niente rumore»
    `(^|[:;,.·] )(${[
      'Q(?= (?:la )?(?:tira|draws|saca))',
      'E(?= (?:la prende|picks|lo coge|molla|let go|suelta|per levar|to take|para quitár))',
      'I(?= (?:apre|opens|abre))',
      'R(?= (?:ricarica|reloads|recarga|lifts))',
      'C(?= (?:fischia|whistles|silba))',
      'CTRL(?= (?:e|to|y) )',
    ].join('|')})`,
    // «click lo lancia», «clic spara»; non «fai un clic»
    `(${B})(click?)(?= (?:lo lancia|throws|lo lanza|spara|shoots|dispara)${E})`,
    // «(Q, poi clic)»
    `(${B}(?:poi|then|luego) )(click?)(?=\\))`,
  ].join('|'),
  'gu',
);

/** Una frase che nomina dei tasti (toast, guida, obiettivi): col controller ci mette i pulsanti. */
export const padWords = (text: string) =>
  pad.active
    ? text.replace(IN_TEXT, (_, ...groups) => {
        const [before, key] = groups.filter((g) => g !== undefined) as [string, string];
        // le frasi parlano di quello che si fa a piedi, anche se si leggono in macchina
        return before + (keyLabel(key, 'foot') ?? key);
      })
    : text;

/** Come padWords, per una frase che resta a schermo: quando si cambia fra tastiera e controller si riscrive da sola. */
export const keysText = (text: string) =>
  `<span data-keys="${text.replace(/"/g, '&quot;')}">${padWords(text)}</span>`;

if (typeof addEventListener === 'function')
  // si cambia solo il testo: il primo clic del mouse cade spesso proprio su uno di questi bottoni
  addEventListener('padchange', () =>
    document
      .querySelectorAll<HTMLElement>('[data-keys]')
      .forEach((el) => (el.textContent = padWords(el.dataset.keys!))),
  );

/**
 * Il piede di un pannello («A/D gira · E o ESC chiude»): lì dentro i pulsanti sono altri. Ci sono tutte e due le
 * versioni, e quale si vede lo dice il CSS (.for-keys, .for-pad).
 */
export function panelFoot(text: string) {
  const click = /^(?:Clicca|Click|Haz clic en) /;
  const start = click.test(text)
    ? L('A su ', 'A on ', 'A en ')
    : L('A clicca · ', 'A clicks · ', 'A hace clic · ');
  const buttons = text
    .replace(click, '')
    .replace('A/D', 'LB/RB')
    .replace(/E or? ESC/, 'B');
  return `<span class="for-keys">${text}</span><span class="for-pad">${start}${buttons}</span>`;
}
