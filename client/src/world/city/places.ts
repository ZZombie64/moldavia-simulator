import { Line } from './roads';
import { DITCH, PATHS, roadNet } from './plan';

// Dove sta la gente: giostre, panchine, tavoli, banchi, fermate. Solo numeri: courtyards.ts e streets.ts ci
// mettono i modelli, npc/life.ts le persone, così nessuno si siede dove non c'è la panchina.

/** un posto: x, z e da che parte guarda il modello (rotation.y, davanti = +x) */
export type Spot = [x: number, z: number, yaw: number];
const E = 0,
  N = Math.PI / 2,
  W = Math.PI,
  S = -Math.PI / 2;

/** panchine dove il pomeriggio si spettegola */
export const BENCHES: Spot[] = [
  // cortile della banda: due panchine una di fronte all'altra, vicino alle giostre
  [-41, 51, S],
  [-41, 57, N],
  // cortile lungo
  [-108, -71, S],
  [-108, -65, N],
  // piazzale delle torri, piazza del mercato, campo della scuola
  [64, -56, S],
  [36, 9.5, E],
  [146, 152.5, N],
];
export const DOMINOS: Spot[] = [
  [-79, 54, E],
  [-119, -68, E],
];
/** il bambino dondola verso sud e verso nord */
export const SWINGS: Spot[] = [
  [-60, 56, N],
  [-122, -74, N],
];
export const CASTLES: Spot[] = [
  [-51, 57, E],
  [-97, -75, E],
];
export const SANDBOXES: Spot[] = [
  [-69, 57, E],
  [-127, -73, E],
];
/** cassonetti: il primo di una fila di tre, verso est */
export const DUMPSTERS: [number, number][] = [
  [-87, 90.2],
  [-138, -77.4],
  [72, -55.6],
  [34, 136],
];

/** banchi del mercato in due file, coi clienti in mezzo; le montagne di angurie e il kvas in fondo */
export const STALLS: Spot[] = [0, 1, 2, 3, 4].flatMap((k): Spot[] => [
  [40 + k * 3.4, 5.4, S],
  [40 + k * 3.4, 13.4, N],
]);
export const KIOSK: Spot = [59, 9.5, W];
export const MELONS: Spot = [34, 14.5, E];
export const KVAS: Spot = [33.5, 5.5, S];

/** dove beccano i piccioni */
export const FLOCKS: [number, number][] = [
  [46, 9.4],
  [53, 9.6],
  [-62, 65],
  [-113, -62],
  [64, -52],
];
/** i giri dei cani randagi: centro e quanto si allontanano */
export const STRAYS: { x: number; z: number; rx: number; rz: number }[] = [
  { x: -62, z: 69, rx: 24, rz: 4 },
  // fino a 15 m: più in là passava sotto il tavolo con le panche
  { x: -112, z: -62, rx: 15, rz: 4 },
  { x: 146, z: 140, rx: 16, rz: 8 },
  { x: 47, z: 9.5, rx: 8, rz: 1 },
  { x: -160, z: 45, rx: 4, rz: 20 },
];
export const CATS: Spot[] = [
  [-67.8, 57.3, 1],
  [-125.8, -72.6, 4],
];

/** dove si cammina senza marciapiede: i sentieri, e le stradine dei portoni */
export const FOOTWAYS: Line[] = [
  ...PATHS,
  ...roadNet.lines.filter((l, i) => roadNet.roads[i]!.lane && l.len > 40),
];

/** le fermate del filobus: un punto lì vicino e da che parte del viale (1 = destra andando a est) */
export const STOPS: { x: number; z: number; side: 1 | -1 }[] = [
  { x: -95, z: -9, side: 1 },
  { x: -71, z: -5.5, side: -1 },
  { x: 38, z: -12, side: 1 },
  { x: 60, z: -18, side: -1 },
  { x: 152, z: -53, side: 1 },
];
/** macchine ferme nei cortili e davanti ai negozi */
export const PARKED: Spot[] = [
  [-160, -27.5, N],
  [-132, -30.8, E],
  [-104, -30.6, E],
  [-109, -84.4, E],
  [-70, -84.4, E],
  [-52, 101.5, E],
  [-34, 49, N],
  [78, -45, 0.5],
  [40, -142.6, E],
  [58, -137.6, E],
  [12, -113, N],
  [30, 59.2, E],
  [84.5, 59.2, E],
  [40, 163.8, E],
  [22, 164, E],
  [66, 135.8, E],
  [-147, 94.6, E],
  [-156, 12, N],
];

/** passerelle sul fosso: sulla scorciatoia del cortile e davanti agli orti */
export const BRIDGES = [-118, -80].map((x) => {
  let s = 0;
  while (DITCH.at(s).x < x) s += 0.5;
  return DITCH.at(s);
});
