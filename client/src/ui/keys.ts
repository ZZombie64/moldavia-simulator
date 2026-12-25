// Le scritte coi tasti («TIENI E · scassina la serratura», «W gas · S freno»): i tasti diventano cappucci al negativo, così
// si trovano a colpo d'occhio. I testi restano come sono scritti nel gioco: qui si riconosce solo la forma.

const HOLD = /^(TIENI|HOLD|MANTÉN) /;
const ONE = '(?:SHIFT|CTRL|SPAZIO|SPACE|ESPACIO|TAB|ESC|CLICK?|[A-Z](?:/[A-Z])?|[1-9])';
const KEY = new RegExp(`^${ONE}(?: \\+ ${ONE})*(?= |$)`);
/** parole di una lettera che a inizio frase non sono un tasto: «A TERRA», «I vicini» */
const WORD = /^[AIO] /;

const cap = (k: string) => `<kbd>${k}</kbd>`;

/** una riga alla volta, un pezzo fra due «·» alla volta */
export function withKeys(html: string) {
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
