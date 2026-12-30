// Il disegno sul fianco del furgone (Phil, 30 dicembre): una griglia di quadretti con quindici colori, fatta in officina
// (client/src/garage/vanArt.ts). Viaggia e si salva con la banda, in GangState.van.art; è lo stesso sui due fianchi, e si
// legge dritto da tutt'e due.

/** quanti quadretti per lato */
export const ART_SIZE = 64;
/** vernici e pennelli: si pagano una volta, poi si ridisegna quanto si vuole [proposta] */
export const ART_PRICE = 200;

/** i colori; lo 0 è la lamiera nuda (qui non si guarda). L'ordine è quello salvato: i nuovi non ci stanno più */
export const ART_INKS: readonly [number, number, number][] = [
  [0, 0, 0],
  [0.09, 0.09, 0.1],
  [0.9, 0.89, 0.84],
  [0.55, 0.55, 0.54],
  [0.72, 0.12, 0.1],
  [0.86, 0.42, 0.1],
  [0.9, 0.72, 0.16],
  [0.45, 0.62, 0.2],
  [0.13, 0.36, 0.18],
  [0.16, 0.55, 0.55],
  [0.35, 0.6, 0.82],
  [0.13, 0.22, 0.55],
  [0.42, 0.2, 0.52],
  [0.85, 0.45, 0.58],
  [0.4, 0.24, 0.12],
  [0.8, 0.64, 0.45],
];

const CELLS = ART_SIZE * ART_SIZE;
/** 4 bit a quadretto, in base64: sempre lungo uguale */
const PACKED = Math.ceil(CELLS / 2 / 3) * 4;
const SHAPE = /^[A-Za-z0-9+/]+={0,2}$/;

/** un disegno com'è fatto da noi: niente testo a sorpresa da un client; '' è la lamiera pulita */
export const isArt = (v: unknown): v is string =>
  typeof v === 'string' && (v === '' || (v.length === PACKED && SHAPE.test(v)));

/** dai quadretti (riga per riga, dall'alto) alla stringa; tutto vuoto è '' */
export function packArt(cells: Uint8Array): string {
  if (!cells.some((c) => c)) return '';
  let raw = '';
  for (let i = 0; i < CELLS; i += 2)
    raw += String.fromCharCode(((cells[i]! & 15) << 4) | (cells[i + 1]! & 15));
  return btoa(raw);
}

export function unpackArt(art: string): Uint8Array {
  const cells = new Uint8Array(CELLS);
  if (!art || !isArt(art)) return cells;
  const raw = atob(art);
  for (let i = 0; i < raw.length; i++) {
    const b = raw.charCodeAt(i);
    cells[i * 2] = b >> 4;
    cells[i * 2 + 1] = b & 15;
  }
  return cells;
}
