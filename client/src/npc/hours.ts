import type { Kind } from '../assets/catalog/persone/persone';
import type { Line } from '../world/city/roads';

// Chi c'è per strada e a che ora, nel quartiere e a Navi (docs/design.md, «La gente e le ore»). Le ore sono quelle del
// gioco: la notte va dall'1 alle 6, il giorno dalle 9 alle 21. Tutto esce dai semi, così ogni giocatore vede la stessa
// gente. Le mappe di calore di prima e dopo stanno in docs/mappa/.

/** da che ora a che ora è fuori */
export type Hours = [from: number, to: number][];

/** quando esce ognuno: la spesa al mattino, la scuola, il lavoro, il passeggio della sera */
const OUT: Partial<Record<Kind, Hours[]>> = {
  nonna: [
    [[8, 12]],
    [
      [8, 11.5],
      [16.5, 19],
    ],
    [[13.5, 17]],
  ],
  fazzoletto: [
    [[8, 12.5]],
    [
      [4.8, 6],
      [9.5, 12],
    ],
    [[13, 16.5]],
  ],
  nonno: [
    [
      [9.5, 12.5],
      [17, 20],
    ],
    [[16, 20.5]],
    [
      [8, 11.5],
      [14, 16.5],
    ],
  ],
  donna: [
    [
      [8, 10.5],
      [17, 19.5],
    ],
    [[12, 16]],
    [[17, 21]],
    [
      [4.8, 6],
      [13.5, 17],
    ],
  ],
  uomo: [
    [
      [8, 9.8],
      [17, 20],
    ],
    [[12, 15.5]],
    [[18, 22]],
    [
      [13, 16],
      [18.5, 22],
    ],
  ],
  operaio: [
    [
      [4.5, 6],
      [16.8, 19],
    ],
    [
      [8, 9.8],
      [14, 17],
    ],
    [[12, 16]],
    [[17.5, 21]],
  ],
  // a scuola fino all'una e mezza
  studente: [
    [[13.4, 17]],
    [
      [8, 9.4],
      [13.4, 15.5],
    ],
    [[18, 22]],
  ],
  bimbo: [[[13.4, 16]], [[15.5, 19]]],
  postina: [[[9, 14]]],
  prete: [
    [
      [9, 11],
      [16, 18.5],
    ],
  ],
  tuta: [[[10, 14]], [[18, 22]], [[13, 17]]],
};
/** il suo orario, con qualche minuto in più o in meno */
export function hoursOf(kind: Kind, r: () => number): Hours {
  const all = OUT[kind] ?? [[[9, 20]] as Hours];
  return jitter(all[Math.floor(r() * all.length)]!, r);
}
/** nessuno esce in punto */
export const jitter = (h: Hours, r: () => number, by = 0.35): Hours =>
  h.map(([a, b]) => [a + (r() - 0.5) * 2 * by, b + (r() - 0.5) * 2 * by]);

/** chi si siede, gioca e vende: la mattina, il pomeriggio o tutti e due */
const some =
  (...all: Hours[]) =>
  (r: () => number) =>
    jitter(all[Math.floor(r() * all.length)]!, r);
export const SIT = {
  panchina: some(
    [[9.6, 12.3]],
    [[13.5, 17.5]],
    [[16, 19.5]],
    [
      [10, 12],
      [16.5, 20],
    ],
  ),
  domino: (r: () => number) =>
    jitter(
      [
        [10.3, 12.8],
        [16, 20.3],
      ],
      r,
      0.15,
    ),
  giochi: some(
    [[10, 12]],
    [[13.8, 17]],
    [[15.5, 18.8]],
    [
      [10.3, 12],
      [16.5, 19],
    ],
  ),
  // il mercatino si svuota dopo pranzo
  banco: some([[8, 14.5]], [[8, 16]], [[8, 19]]),
  pesca: some(
    [[8, 11.5]],
    [
      [4.6, 6],
      [17.5, 22],
    ],
    [[17, 21]],
  ),
  brindisi: (r: () => number) =>
    jitter(
      [
        [12, 13.6],
        [17.3, 21],
      ],
      r,
      0.25,
    ),
  chiacchiere: (r: () => number) =>
    jitter(
      [
        [10, 12.2],
        [17, 19],
      ],
      r,
      0.25,
    ),
  // chi ha appena finito il turno
  smontati: (r: () => number) => jitter([[15, 17]], r, 0.2),
};
/** gli ubriachi, e chi di notte torna o va al lavoro */
export const LATE: Hours[] = [
  [
    [1, 3.6],
    [20.5, 22],
  ],
  [[1, 2.8]],
  [
    [1.6, 4.4],
    [20, 22],
  ],
];
export const DAWN: Hours[] = [[[4.2, 6]], [[3.4, 6]], [[1, 2.4]], [[4.8, 6]], [[2.6, 5]]];

export const isOut = (h: Hours | undefined, hour: number) =>
  !h || h.some(([a, b]) => hour >= a && hour < b);

// ---------------------------------------------------------------- dove
/** il lato di un riquadro della mappa di calore (m) */
const CELL = 20;
/** quanto vale un posto per qualcuno: 1 come gli altri, sotto si evita, sopra ci si va volentieri */
export type Appeal = (x: number, z: number, kind: Kind) => number;

/**
 * La mappa di calore mentre si riempie: quanta gente ci si aspetta in ogni riquadro a ogni ora. Chi arriva prova qualche
 * strada a caso e prende la più scarica nelle sue ore: niente mucchi, niente strade deserte.
 */
export function createSpread(appeal: Appeal = () => 1) {
  const load = new Map<string, number>();
  const eachCell = (line: Line, s0: number, len: number, f: (x: number, z: number) => void) => {
    const n = Math.max(1, Math.round(len / 8));
    for (let i = 0; i < n; i++) {
      const p = line.at(s0 + ((i + 0.5) / n) * len);
      f(p.x, p.z);
    }
    return n;
  };
  const eachHour = (h: Hours, f: (hour: number) => void) => {
    for (let k = 1; k < 22; k++) if (isOut(h, k + 0.5)) f(k);
  };
  const key = (x: number, z: number, h: number) =>
    `${Math.floor(x / CELL)},${Math.floor(z / CELL)},${h}`;
  const spread = {
    add(line: Line, s0: number, len: number, hours: Hours, people = 1) {
      const n = Math.max(1, Math.round(len / 8));
      eachHour(hours, (h) =>
        eachCell(line, s0, len, (x, z) => {
          const k = key(x, z, h);
          load.set(k, (load.get(k) ?? 0) + people / n);
        }),
      );
    },
    /** quanto è piena per lui: la media lungo la strada, e un po' il punto peggiore */
    score(line: Line, s0: number, len: number, hours: Hours, kind: Kind) {
      let sum = 0,
        worst = 0,
        count = 0;
      eachHour(hours, (h) =>
        eachCell(line, s0, len, (x, z) => {
          const v = ((load.get(key(x, z, h)) ?? 0) + 0.15) / appeal(x, z, kind);
          sum += v;
          worst = Math.max(worst, v);
          count++;
        }),
      );
      return count ? sum / count + worst * 0.4 : 0;
    },
    /** fra le strade date da `draw` la più scarica, e la segna */
    pick<T extends { line: Line; s0: number; len: number }>(
      draw: () => T,
      hours: Hours,
      kind: Kind,
      tries = 10,
    ): T {
      let best = draw(),
        low = spread.score(best.line, best.s0, best.len, hours, kind);
      for (let i = 1; i < tries; i++) {
        const b = draw();
        const v = spread.score(b.line, b.s0, b.len, hours, kind);
        if (v < low) ((best = b), (low = v));
      }
      spread.add(best.line, best.s0, best.len, hours);
      return best;
    },
  };
  return spread;
}
