import type { Kind } from '../assets/catalog/persone/persone';
import type { Spot } from '../world/city/places';
import { Line, rounded, type P2 } from '../world/city/roads';
import { BRIDGE, EDGE, NAVI_ROADS, SQUARE } from '../world/navi/layout';

// Chi c'è a Navi (docs/design.md): solo posti e strade, come world/city/places.ts per il quartiere; a farli muovere ci
// pensa npc/life.ts. Al cambio turno (shared/src/shifts.ts) gli operai vanno dai portoni al cancello della fabbrica, in
// fondo alla strada del ponte, e quelli che hanno finito tornano a casa.

const N = Math.PI / 2,
  S = -Math.PI / 2,
  W = Math.PI;
const mx = (SQUARE.x0 + SQUARE.x1) / 2,
  mz = (SQUARE.z0 + SQUARE.z1) / 2;

/** le panchine di arredo.ts e citta.ts dove ci si siede a parlare */
export const NAVI_BENCHES: Spot[] = [
  [mx + 18, mz - 7.2, S],
  [mx + 18, mz + 7.2, N],
  [mx + 25.6, mz, W],
  [350, -69, S],
  [394, -69, S],
  [371, -112.8, S],
  [438, -113.3, S],
];
export const NAVI_DOMINO: Spot = [442, -118, 0];
export const NAVI_CASTLE: Spot = [432, -119, 0];
export const NAVI_SANDBOX: Spot = [382, -116.5, 0];
export const NAVI_FLOCKS: [number, number][] = [
  [mx - 8, mz - 10],
  [mx + 9, mz + 9],
];
/** il randagio della mensa, il gatto fra le reti dei pescatori */
export const NAVI_STRAY = { x: 366, z: -153, rx: 14, rz: 1.5 };
export const NAVI_CAT: Spot = [307.6, -156, 2];

export const NAVI_KINDS: Kind[] = [
  'operaio',
  'operaio',
  'tuta',
  'donna',
  'fazzoletto',
  'nonna',
  'uomo',
  'studente',
  'bimbo',
  'nonno',
  'postina',
];

/** un tratto di marciapiede, o un vialetto della piazza */
export interface Stroll {
  line: Line;
  y: number;
}
/** i marciapiedi della città in piano, fra un incrocio e l'altro e prima dei posti di blocco */
export const NAVI_STROLLS: Stroll[] = NAVI_ROADS.flatMap((r) => {
  const cross = NAVI_ROADS.filter((o) => o.axis !== r.axis).map((o) => ({
    at: o.at,
    m: o.w / 2 + (o.walk ?? 1.8),
  }));
  const from = r.from + 14,
    to = r.to - 24;
  const cuts = cross.filter((c) => c.at > from && c.at < to).sort((a, b) => a.at - b.at);
  const ends = [from, ...cuts.flatMap((c) => [c.at - c.m, c.at + c.m]), to];
  // i lampioni stanno a un metro dal bordo: sui marciapiedi larghi si passa dietro, sugli altri davanti
  const off = r.w / 2 + (r.walk ? 1.9 : 0.42);
  const out: Stroll[] = [];
  for (let i = 0; i < ends.length; i += 2)
    if (ends[i + 1]! - ends[i]! > 22)
      for (const side of [-off, off]) {
        const p = (s: number): P2 => (r.axis === 'x' ? [s, r.at + side] : [r.at + side, s]);
        out.push({ line: new Line([p(ends[i]!), p(ends[i + 1]!)]), y: 0.12 });
      }
  return out;
}).concat([
  // il viale della piazza che passa davanti al monumento, e quello del lungolago
  {
    line: new Line([
      [SQUARE.x0 + 3, mz + 11.5],
      [SQUARE.x1 - 3, mz + 11.5],
    ]),
    y: 0.07,
  },
  {
    line: new Line([
      [314.6, -34],
      [314.6, 56],
    ]),
    y: 0.05,
  },
]);

// ---- il turno
const MID = 410;
/** il marciapiede sud della strada del ponte: a nord, in fondo, la garitta della milizia chiude il passo */
const LAST = BRIDGE.z + 7.9;
/** dal marciapiede dentro il cancello aperto, e poi dietro il muro, dove non si vede più */
const GATE: P2[] = [
  [465.6, LAST],
  [466, BRIDGE.z + 1],
  [EDGE.east + 4.7, BRIDGE.z],
  [EDGE.east + 4.7, BRIDGE.z + 6.5],
];
/** da casa alla fabbrica: portone, vialetto, la strada di mezzo, la strada del ponte */
const toWork = (x: number, door: number, path: number): Line => {
  const walk = MID + (x < MID ? -1 : 1) * 4.15;
  const south = path > BRIDGE.z;
  return new Line(
    rounded(
      [
        [x, door],
        [x, path],
        [walk, path],
        // chi viene da nord attraversa la strada del ponte sulle strisce
        [walk, LAST + (south ? 0.8 : 0)],
        ...(x < MID ? ([[walk + 8.3, LAST]] as P2[]) : []),
        ...GATE,
      ],
      1.2,
    ),
  );
};
/** ogni strada porta un portone: i quattro blocchi a nord, i due a sud, le case basse */
export const SHIFT_WAYS: Line[] = [
  toWork(363, -94.4, -91.6),
  toWork(381, -94.4, -91.6),
  toWork(363, -134.4, -131.6),
  toWork(431, -94.4, -91.6),
  toWork(449, -134.4, -131.6),
  toWork(435, 16.4, 13.6),
  toWork(453, 56.4, 53.6),
  toWork(340, 16.8, 1.7),
  toWork(380, 16.8, 1.7),
];
/** quanti nel turno: gli stessi modelli entrano prima della sirena ed escono dopo */
export const SHIFT_CREW = 30;

// ---- il traffico: dal ponte un giro attorno alla piazza e via, sulla destra. Comincia e finisce sul ponte dove
// finiscono le strade del quartiere (traffic.ts, BEYOND)
const FROM = BRIDGE.x0 + 1 + 40;
const lap = (...p: P2[]) => new Line(rounded([[FROM, BRIDGE.z], ...p, [FROM, BRIDGE.z]], 6));
export const NAVI_LAPS = {
  /** il giro largo: giù per la strada del molo, davanti alle case, su per quella di mezzo */
  cars: lap([322, BRIDGE.z], [322, -2], [MID, -2], [MID, BRIDGE.z]),
  /** il pullmino del combinat, al contrario */
  shuttle: lap([MID, BRIDGE.z], [MID, -2], [322, -2], [322, BRIDGE.z]),
};
