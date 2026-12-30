import type { Act } from './acting';
import type { Hours, SIT } from './hours';
import type { Kind } from '../assets/catalog/persone/persone';
import type { Spot } from '../world/city/places';
import { Line, rounded, type P2 } from '../world/city/roads';
import { BRIDGE, EDGE, LIFT_SHORE, LIFT_SPAN, NAVI_ROADS, SQUARE } from '../world/navi/layout';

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

/** chi sta in piedi a parlare: il centro del gruppo e chi c'è */
export const NAVI_CHATS: {
  at: [number, number];
  r: number;
  who: Kind[];
  drink?: boolean;
  when: keyof typeof SIT;
}[] = [
  // ai tavolini del chiosco, col bicchiere in mano
  {
    at: [mx - 15.6, mz - 4.6],
    r: 1,
    who: ['operaio', 'nonno', 'uomo'],
    drink: true,
    when: 'brindisi',
  },
  { at: [mx - 19.4, mz + 3.4], r: 1, who: ['tuta', 'operaio'], drink: true, when: 'brindisi' },
  // in piazza, davanti al municipio e davanti ai portoni
  { at: [mx + 9, mz - 11], r: 0.62, who: ['fazzoletto', 'donna', 'nonna'], when: 'chiacchiere' },
  { at: [391, -66.6], r: 0.55, who: ['uomo', 'postina'], when: 'chiacchiere' },
  { at: [372, -90.6], r: 0.6, who: ['nonna', 'fazzoletto'], when: 'chiacchiere' },
  { at: [440, 11.4], r: 0.6, who: ['operaio', 'tuta', 'operaio'], when: 'smontati' },
];
/** i pescatori sull'orlo della banchina, verso il lago */
export const NAVI_FISHERS: Spot[] = [
  // nei buchi fra una nave ormeggiata e l'altra (world/navi/navi.ts)
  [300.9, -106.4, N],
  [300.9, -108.8, N],
  [300.9, -126.2, N],
];
/** la donna delle pulizie, su e giù per il viale della piazza */
export const NAVI_SWEEP = new Line([
  [SQUARE.x0 + 10, mz + 13.4],
  [SQUARE.x1 - 10, mz + 13.4],
]);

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
  const off = r.w / 2 + (r.walk ? 1.9 : 0.3);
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

// ---- giri e commissioni
const RING = {
  x0: 322 + 3.5 + 0.3,
  x1: 410 - 4 - 0.3,
  z0: BRIDGE.z + 7.9,
  z1: -2 - 3.5 - 0.3,
};
const ring: P2[] = [
  [366, RING.z0],
  [RING.x1, RING.z0],
  [RING.x1, RING.z1],
  [RING.x0, RING.z1],
  [RING.x0, RING.z0],
  [366, RING.z0],
];
/** il giro dell'isolato della piazza, nei due versi */
export const NAVI_RING = [ring, [...ring].reverse()].map((p) => new Line(rounded(p, 1.2)));

const MW = 410 - 4.15,
  ME = 410 + 4.15,
  /** i marciapiedi della strada del ponte */
  UP = BRIDGE.z - 7.9,
  DOWN = BRIDGE.z + 7.9;
/** dal portone a un posto, e ritorno: si esce, si va, ci si ferma, si torna a casa */
export const NAVI_ERRANDS: { line: Line; act: Act; secs: number; hours: Hours }[] = (
  [
    // al municipio, a leggere gli avvisi
    {
      p: [
        [363, -94.4],
        [363, -91.6],
        [MW, -91.6],
        [MW, UP],
        [376, UP],
        [376, -68],
      ],
      act: 'guarda',
      secs: 14,
      hours: [[9, 12]],
    },
    // al chiosco della piazza, attraversando sulle strisce
    {
      p: [
        [381, -94.4],
        [381, -91.6],
        [MW, -91.6],
        [MW, DOWN],
        [mx + 14.5, DOWN],
        [mx + 14.5, mz - 9.5],
      ],
      act: 'fuma',
      secs: 16,
      hours: [
        [12, 13.5],
        [17, 21],
      ],
    },
    // dalle case basse in piazza
    {
      p: [
        [340, 16.8],
        [340, 1.7],
        [MW, 1.7],
        [MW, RING.z1],
        [mx, RING.z1],
        [mx, mz + 9.5],
      ],
      act: 'guarda',
      secs: 14,
      hours: [[16, 20]],
    },
    {
      p: [
        [380, 16.8],
        [380, 1.7],
        [326.2, 1.7],
        [326.2, -20],
      ],
      act: 'schiena',
      secs: 10,
      hours: [
        [9.5, 12],
        [17, 19],
      ],
    },
    // dai blocchi a sud e a nord al mercato
    {
      p: [
        [435, 16.4],
        [435, 13.6],
        [ME, 13.6],
        [ME, UP],
        [440, UP],
        [440, -68.4],
      ],
      act: 'guarda',
      secs: 14,
      hours: [[9, 11.5]],
    },
    {
      p: [
        [449, -134.4],
        [449, -131.6],
        [ME, -131.6],
        [ME, UP],
        [446, UP],
        [446, -68.4],
      ],
      act: 'orologio',
      secs: 12,
      hours: [[16.5, 18.5]],
    },
    {
      p: [
        [431, -94.4],
        [431, -91.6],
        [ME, -91.6],
        [ME, 1.4],
        [ME, 30],
      ],
      act: 'gratta',
      secs: 8,
      hours: [[13.5, 17]],
    },
  ] as { p: P2[]; act: Act; secs: number; hours: Hours }[]
).map(({ p, ...o }) => ({ line: new Line(rounded(p, 1.2)), ...o }));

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
export const toWork = (x: number, door: number, path: number): Line => {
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
/**
 * quanti nel turno: gli stessi modelli entrano prima della sirena ed escono dopo. Passano tutti dalla strada della
 * banca: erano trenta, e lì davanti c'era un corteo (Phil, 24-12-2026)
 */
export const SHIFT_CREW = 14;
/** le ore in cui quella strada è occupata da loro */
export const SHIFT_BUSY: Hours = [
  [1, 4],
  [10, 17],
];

// ---- il traffico: dalla testa del ponte un giro attorno alla piazza e indietro, sulla destra. Non è una corsa a sé: è
// il pezzo in mezzo di chi arriva dal quartiere e ci torna (traffic.ts, createTraffic)
const HEAD: P2 = [BRIDGE.x0 + 1, BRIDGE.z];
const lap = (radius: number, ...p: P2[]) => rounded([HEAD, ...p, HEAD], radius);
export const NAVI_LAPS = {
  /** il giro largo: giù per la strada del molo, davanti alle case, su per quella di mezzo */
  cars: lap(6, [322, BRIDGE.z], [322, -2], [MID, -2], [MID, BRIDGE.z]),
  /** il pullmino del combinat, al contrario: svolta stretto, sempre a destra */
  shuttle: lap(4, [MID, BRIDGE.z], [MID, -2], [322, -2], [322, BRIDGE.z]),
  /** il filobus, come le macchine: è lungo, e per non salire sul marciapiede si allarga prima di svoltare */
  bus: lap(10, [322.6, BRIDGE.z], [322.6, -2.6], [MID - 0.6, -2.6], [MID - 0.6, BRIDGE.z]),
};

/**
 * A che quota poggiano le ruote del traffico in x: sull'asfalto, sulle spalle dei levatoi, sulle loro campate, su quelle
 * fisse (misurate sui modelli). `city.heightAt` sul ponte dà il fondo del lago
 */
export function rideHeight(x: number) {
  const west = BRIDGE.x0 + LIFT_SHORE;
  if (x < BRIDGE.x0 + 1 || x > BRIDGE.x1) return 0.04;
  if (x < west) return 0.028;
  return x < west + LIFT_SPAN || x > BRIDGE.x1 - LIFT_SPAN ? 0.03 : 0.01;
}
