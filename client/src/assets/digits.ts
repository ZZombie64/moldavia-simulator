// Le cifre del gioco, a blocchetti 3×5 come quelle dipinte con la mascherina: targhe dei palazzi, numeri
// sulle porte, mappa della lavagna. Ogni riga piena è un rettangolo solo, per usare pochi pezzi.

const FONT: Record<string, string[]> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###', '..#', '###', '#..', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '###', '..#', '###'],
  '6': ['###', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '..#', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '###'],
  // le lettere delle soffiate sulla mappa
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['###', '#..', '#..', '#..', '###'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['###', '#..', '#.#', '#.#', '###'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  // «NAVI» sulla carta del quartiere, in fondo al ponte
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  // l'officina di Ponchutov sulla mappa
  P: ['###', '#.#', '###', '#..', '#..'],
  // la marcia sul quadro della macchina
  N: ['#.#', '###', '###', '###', '#.#'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
};

/** larghezza di un numero alto 1 */
export const digitsWidth = (n: number | string) => (String(n).length * 4 - 1) / 5;

/** i rettangoli di un numero alto 1, centrato nell'origine: u verso destra di chi legge, v in su */
export function digitRects(n: number | string): { u: number; v: number; w: number; h: number }[] {
  const out: { u: number; v: number; w: number; h: number }[] = [];
  const left = -digitsWidth(n) / 2;
  [...String(n)].forEach((ch, i) =>
    FONT[ch]!.forEach((row, r) => {
      for (const m of row.matchAll(/#+/g)) {
        const w = m[0].length / 5;
        // un filo più alti della riga: fra un blocchetto e l'altro non resta la fessura
        out.push({ u: left + (i * 4 + m.index) / 5 + w / 2, v: 0.5 - (r + 0.5) / 5, w, h: 0.21 });
      }
    }),
  );
  return out;
}
