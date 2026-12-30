import type { RGB } from '../../render/clay';
import { EXTRA_NUMBERS, HALF, PANEL, type Building } from '../city/plan';
import type { HeightAt } from '../city/terrain';
import { NAVI_FLATS, NAVI_VILLAS } from '@game/shared';
import { RoadNet, type P2, type Road } from '../city/roads';
import { DRIVES, MEZZACOSTA, SALITA, hillAt } from './collina';

// Navi, la città sul lago (docs/design.md, «Navi»; Davide, 18 dicembre): oltre il bordo est del quartiere c'è un lago
// lungo da nord a sud, largo 110 m; il viale ci entra con un ponte (campate fisse e, dal lato di Navi, il ponte
// levatoio di fred) e di là c'è Navi. A nord del ponte il porto: la banchina di pietra, le navi ormeggiate, i
// magazzini e la torre del capitano; a sud i pontili con le barche. Dentro: la piazza, le case basse, i blocchi degli
// operai. Qui le misure e la formula del terreno; la costruzione è in navi.ts.

const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

/** quota dell'acqua del lago e del fondo (si tocca: chi ci cade cammina con l'acqua al petto) */
export const LAKE_WATER = -1.2;
export const LAKE_BED = -2.6;
/** il lago: dalla scarpata del quartiere (x = HALF) alla banchina di Navi */
export const SHORE_W = HALF;
export const SHORE_E = 300;
/** il ponte: sul prolungamento del viale, dritto verso est */
export const BRIDGE = { z: -58, x0: HALF - 1, x1: SHORE_E, half: 8.5 };
/** il levatoio di fred: la spalla di 6 dietro il perno, la campata di 18 davanti */
export const LIFT_SHORE = 6;
export const LIFT_SPAN = 18;
/** i perni dei due levatoi, uno per testa: dove stanno e da che parte guardano */
export const bridgeHinges = () => [
  { x: BRIDGE.x0 + LIFT_SHORE, yaw: 0 },
  { x: BRIDGE.x1, yaw: Math.PI },
];
/** a sud del ponte la riva scende nell'acqua; fra la banchina e qui la testa del ponte, in piano */
export const SOUTH_BANK = BRIDGE.z + BRIDGE.half + 4;
/** la città in piano, a quota zero: il porto, le strade dritte, i palazzi */
export const TOWN = { x0: SHORE_E, x1: 470, z0: -235, z1: 115 };
/** tutta la terraferma: a nord c'è anche il dosso della torre dell'acqua, a sud la collina delle vigne (collina.ts) */
export const LAND = { x0: SHORE_E, x1: 470, z0: -294, z1: 264 };
/**
 * i confini di Navi (confini.ts): a nord e a sud la recinzione appena fuori dalla terraferma, a est il muro della
 * fabbrica in fondo alle strade
 */
export const EDGE = { north: LAND.z0 - 3, south: LAND.z1 + 3, east: LAND.x1 - 2 };
/** sul lago si chiude prima, dove finisce la città in piano: la fila di chiatte di traverso */
export const LAKE_EDGE = { north: TOWN.z0 - 3, south: TOWN.z1 + 3 };
/** dove corre la recinzione fra la riva e il dosso, e fra la riva e la collina */
export const BANK_X = 312;
/** la banchina del porto: a nord del ponte, lungo la riva */
export const QUAY = { z0: TOWN.z0, z1: BRIDGE.z - BRIDGE.half - 0.5 };
/** fin dove arriva il terreno attorno (oltre lo copre l'orizzonte dipinto); le celle da 4 m cadono sul bordo del
 * quartiere (±HALF) */
export const GROUND = { x0: 118, x1: 482, z0: -330, z1: 330 };
/** il lato delle celle del terreno (navi.ts) */
export const CELL = 4;

/** le strade di Navi: dritte, larghe, lungo x o lungo z */
export interface NaviRoad {
  axis: 'x' | 'z';
  /** la quota fissa (z per le strade lungo x, x per quelle lungo z) */
  at: number;
  from: number;
  to: number;
  w: number;
  /** larghezza del marciapiede (se no 1,8) */
  walk?: number;
  /** a sud non finisce: continua in una strada di collina (niente posto di blocco) */
  climbs?: boolean;
}
export const NAVI_ROADS: NaviRoad[] = [
  // la strada del ponte, fino in fondo: comincia dove finisce il levatoio, sopra la sua spalla (se no fra i due
  // resta il prato)
  // larga come il viale del quartiere e il ponte, coi marciapiedi uguali
  { axis: 'x', at: BRIDGE.z, from: SHORE_E, to: LAND.x1, w: 12, walk: 2.5 },
  // la strada del molo, dietro la banchina
  { axis: 'z', at: 322, from: TOWN.z0 + 4, to: TOWN.z1 - 4, w: 7, climbs: true },
  // la strada di mezzo: a nord si ferma ai piedi del dosso
  { axis: 'z', at: 410, from: -213, to: TOWN.z1 - 4, w: 8, climbs: true },
  // la strada delle case, a sud della piazza
  { axis: 'x', at: -2, from: 322, to: LAND.x1, w: 7 },
];
/** il cantiere delle barche, sulla riva sud */
export const BOATYARD = { x: 309, z: 79, hx: 7, hz: 17 };
/** i pontili della riva sud (z): partono da SHORE_E + 4 verso il largo */
export const PIERS = [-28, 2, 32];
/** le navi lungo la banchina, la prua a nord: modello, larghezza, lunghezza, z. Le disegna anche la cartina */
export const SHIPS: readonly [id: string, beam: number, len: number, z: number][] = [
  ['lancia-guardia', 3, 7, -76],
  ['chiatta', 7, 26, -92],
  ['rimorchiatore', 5, 14, -117],
  ['battello', 6.5, 28, -143],
  ['nave-crociera', 10, 50, -187],
  ['pontone', 8, 12, -224],
];
/** i magazzini del molo (z), con x del centro in WAREHOUSE_X */
export const WAREHOUSES = [-143, -104, -126, -160, -186, -212];
export const WAREHOUSE_X = 338;
/** la piazza: fra la strada del ponte e quella delle case */
export const SQUARE = { x0: 336, x1: 396, z0: -46, z1: -8 };

/** numeri interni dei palazzi di Navi: da qui in su (i palazzi del quartiere stanno sotto i 200) */
export const NAVI_BI = 900;

const YELLOW: RGB = [0.82, 0.72, 0.44],
  SKY: RGB = [0.58, 0.7, 0.78],
  GREEN: RGB = [0.42, 0.54, 0.4],
  RUST: RGB = [0.66, 0.42, 0.28],
  BLUE: RGB = [0.34, 0.5, 0.6],
  OCHRE: RGB = [0.72, 0.58, 0.3],
  DOCK_RED: RGB = [0.52, 0.27, 0.21],
  DOCK_BROWN: RGB = [0.47, 0.33, 0.26];

/**
 * i palazzi di Navi: chiusi, tranne le due case dei portuali (NAVI_FLATS), dove si ruba. Quelle hanno le misure dei
 * palazzi che si aprono nel quartiere: profonde 12, il portone a sud, mai girate
 */
export const NAVI_BUILDINGS: Building[] = (() => {
  const list: Omit<Building, 'bi' | 'num' | 'id'>[] = [
    // i blocchi degli operai, quattro piani, verso la fabbrica
    {
      x: 372,
      z: -100,
      w: 36,
      d: 12,
      floors: 4,
      side: 's',
      color: PANEL[1]!,
      accent: RUST,
      style: 'fasce',
    },
    {
      x: 372,
      z: -140,
      w: 28,
      d: 12,
      floors: 4,
      side: 's',
      color: DOCK_RED,
      accent: BLUE,
      style: 'mattoni',
      stair: 'portuali',
      open: 0,
    },
    {
      x: 440,
      z: -100,
      w: 36,
      d: 12,
      floors: 4,
      side: 's',
      color: PANEL[2]!,
      accent: GREEN,
      style: 'pannelli',
    },
    {
      x: 440,
      z: -140,
      w: 28,
      d: 12,
      floors: 3,
      side: 's',
      color: DOCK_BROWN,
      accent: OCHRE,
      style: 'mattoni',
      stair: 'portuali',
      open: 0,
    },
    {
      x: 444,
      z: 22,
      w: 36,
      d: 12,
      floors: 4,
      side: 'n',
      color: PANEL[4]!,
      accent: RUST,
      style: 'fasce',
    },
    {
      x: 444,
      z: 62,
      w: 36,
      d: 12,
      floors: 4,
      side: 'n',
      color: PANEL[1]!,
      accent: GREEN,
      style: 'pannelli',
    },
    // le case basse a due piani, gialle e celesti, col tetto di lamiera
    ...[340, 360, 380].flatMap((x, i) => [
      {
        x,
        z: 22,
        w: 13,
        d: 9,
        floors: 2,
        side: 'n' as const,
        color: i % 2 ? SKY : YELLOW,
        accent: OCHRE,
        style: 'mattoni' as const,
      },
      {
        x,
        z: 56,
        w: 13,
        d: 9,
        floors: 2,
        side: 'n' as const,
        color: i % 2 ? YELLOW : SKY,
        accent: OCHRE,
        style: 'mattoni' as const,
      },
    ]),
    {
      x: 350,
      z: 84,
      w: 13,
      d: 9,
      floors: 2,
      side: 'n',
      color: YELLOW,
      accent: OCHRE,
      style: 'mattoni',
    },
    {
      x: 376,
      z: 84,
      w: 13,
      d: 9,
      floors: 2,
      side: 'n',
      color: SKY,
      accent: OCHRE,
      style: 'mattoni',
    },
    // i blocchi lunghi che chiudono la città: due a sud, uno a nord verso il deposito dei container
    {
      x: 365,
      z: 104,
      w: 60,
      d: 12,
      floors: 5,
      side: 'n',
      color: PANEL[2]!,
      accent: RUST,
      style: 'fasce',
    },
    {
      x: 445,
      z: 104,
      w: 42,
      d: 12,
      floors: 5,
      side: 'n',
      color: PANEL[3]!,
      accent: OCHRE,
      style: 'pannelli',
    },
    {
      x: 445,
      z: -200,
      w: 40,
      d: 12,
      floors: 5,
      side: 's',
      color: PANEL[0]!,
      accent: BLUE,
      style: 'pannelli',
    },
  ];
  return list.map((b, i) => ({ ...b, id: `navi${i}`, bi: NAVI_BI + i, num: i + 1 }));
})();

/** le case dei portuali, dove si entra */
export const NAVI_OPEN = NAVI_BUILDINGS.filter((b) => b.open !== undefined);
if (NAVI_OPEN.map((b) => b.bi).join() !== NAVI_FLATS.join())
  throw new Error('le case dei portuali non sono quelle di NAVI_FLATS (shared/src/items.ts)');

// i numeri scritti sui palazzi di Navi: da 1, come in un'altra città
for (const b of NAVI_BUILDINGS) EXTRA_NUMBERS.set(b.bi, b.num);

/**
 * Le cinque villette della collina (V1–V5 nella cartina): case come quelle del quartiere (world/apartments/villa.ts),
 * dritte e col centro su un nodo delle celle del terreno, così il buco della cantina (navi.ts) sta sotto la casa e
 * sotto la terra battuta. `lato`: dove guardano porta e cancello
 */
export const NAVI_VILLA_LOTS: Building[] = (
  [
    [354, 158, 's'],
    [438, 162, 'w'],
    [354, 214, 'n'],
    [454, 206, 'w'],
    [390, 242, 'e'],
  ] as const
).map(([x, z, side], i) => {
  if ((x - GROUND.x0) % CELL || (z - GROUND.z0) % CELL)
    throw new Error(`la villetta V${i + 1} non è su un nodo del terreno`);
  const along = side === 'n' || side === 's';
  return {
    id: `V${i + 1}`,
    bi: NAVI_VILLAS[i]!,
    num: 0,
    x,
    z,
    y: hillAt(x, z),
    w: along ? 10 : 8,
    d: along ? 8 : 10,
    floors: 1,
    side,
    small: 'casetta',
    color: OCHRE,
  };
});

/** fin dove arriva la milizia sulle strade di Navi: appena prima dei posti di blocco a est (confini.ts) */
const EXIT_X = 450;
/**
 * La rete delle strade di Navi, per la milizia (npc/militia.ts, world/nav.ts): quelle dritte, le due che salgono (di
 * seguito a quella del molo e a quella di mezzo) e i vialetti. Si entra e si esce dai posti di blocco a est
 */
export const naviRoads = new RoadNet(
  [
    ...NAVI_ROADS.map((r, i): Road => {
      const up = r.climbs ? (r.at === 410 ? SALITA : MEZZACOSTA) : null;
      const hill = up ? up.pts.slice(1).map((q): P2 => [q.x, q.z]) : [];
      const to = r.axis === 'x' ? Math.min(r.to, EXIT_X) : up!.pts[0]!.z;
      const p: P2[] =
        r.axis === 'x'
          ? [
              [r.from, r.at],
              [to, r.at],
            ]
          : [[r.at, r.from], [r.at, to], ...hill];
      return { id: `navi${i}`, p, w: r.w, walk: r.walk ?? 1.8 };
    }),
    ...DRIVES.map((r): Road => {
      const [a, b] = [r.pts[0]!, r.pts[r.pts.length - 1]!];
      const p: P2[] = [
        [a.x, a.z],
        [b.x, b.z],
      ];
      return { id: `vialetto-${r.pad}`, p, w: r.w, walk: 0, lane: true };
    }),
  ],
  EXIT_X,
);

/** dentro il quadrato del quartiere */
const inCity = (x: number, z: number) => Math.abs(x) <= HALF && Math.abs(z) <= HALF;

/** le colline basse attorno, fuori dal quartiere */
const hills = (x: number, z: number) =>
  2.2 + 0.9 * Math.sin(x * 0.04 + 1.1) * Math.cos(z * 0.035 + 0.4) + 0.4 * Math.sin(z * 0.09);

/** in quanti metri dal limite del quartiere il terreno passa dalla sua quota a quella delle colline */
const SETTLE = 30;
/** fuori dal quartiere, ma non a Navi: sul limite la quota del quartiere, poi piano piano quella delle colline */
const beyond = (city: HeightAt, x: number, z: number) => {
  const cx = Math.max(-HALF, Math.min(HALF, x)),
    cz = Math.max(-HALF, Math.min(HALF, z));
  const edge = city(cx, cz);
  return edge + (hills(x, z) - edge) * smooth(Math.hypot(x - cx, z - cz) / SETTLE);
};

/**
 * Il terreno con Navi: nel quartiere la sua formula, fuori il lago, le sponde e la terraferma di Navi. Una formula
 * sola, uguale per tutti, come quella del quartiere.
 */
export function withNavi(city: HeightAt): HeightAt {
  const exact = shape(city);
  // sul dosso e sulla collina la quota è quella dei triangoli del terreno (navi.ts, celle da CELL): quello che si
  // appoggia sta sul prato che si vede, non sulla formula
  const seen = new Map<number, number>();
  const node = (i: number, j: number) => {
    const key = j * 4096 + i;
    let h = seen.get(key);
    if (h === undefined) seen.set(key, (h = exact(GROUND.x0 + i * CELL, GROUND.z0 + j * CELL)));
    return h;
  };
  return (x, z) => {
    if (x < 290 || x > GROUND.x1 || z < GROUND.z0 || z > GROUND.z1 || (z > -210 && z < 110))
      return exact(x, z);
    const [u, v] = [(x - GROUND.x0) / CELL, (z - GROUND.z0) / CELL];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [fx, fz] = [u - i, v - j];
    const b = node(i + 1, j),
      c = node(i, j + 1);
    if (fx + fz <= 1) {
      const a = node(i, j);
      return a + (b - a) * fx + (c - a) * fz;
    }
    const d = node(i + 1, j + 1);
    return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  };
}

function shape(city: HeightAt): HeightAt {
  const lakeBed = (x: number, z: number) =>
    LAKE_BED + 0.25 * Math.sin(x * 0.07 + z * 0.05) * Math.cos(z * 0.04);
  return (x, z) => {
    if (inCity(x, z)) return city(x, z);
    // a ovest del lago, oltre i lati del quartiere: colline, che cominciano alla quota del suo bordo
    if (x <= SHORE_W) return beyond(city, x, z);
    if (x < SHORE_E) {
      // la sponda del quartiere scende nel lago
      const edge = beyond(city, HALF, z);
      let h = edge + (lakeBed(x, z) - edge) * smooth((x - SHORE_W) / 16);
      // dove non c'è la banchina la sponda di Navi sale piano dall'acqua
      if (z > SOUTH_BANK || z < QUAY.z0) h += (0 - LAKE_BED) * smooth((x - (SHORE_E - 8)) / 22);
      return h;
    }
    const inLand = z >= LAND.z0 && z <= LAND.z1 && x <= LAND.x1;
    if (!inLand) {
      // la riva a nord e a sud di Navi: un pendio che esce dall'acqua, poi le colline, che salgono piano solo oltre
      // la recinzione (prima saltavano su di due metri appena fuori: ci si saliva in macchina). Dietro il muro della
      // fabbrica il piazzale resta in piano
      const d = Math.max(LAND.z0 - z, z - LAND.z1, 0);
      const land = hills(x, z) * smooth((d - 4) / 16);
      const t = smooth((x - SHORE_E + 8) / 26);
      return lakeBed(x, z) + (land - lakeBed(x, z)) * t + hillAt(x, z);
    }
    // a sud del ponte niente banchina: la riva scende nell'acqua, coi pontili (fra la banchina e qui, la spalla del
    // ponte in piano)
    if (z > SOUTH_BANK || z < QUAY.z0) {
      const bank = lakeBed(x, z) + (0 - lakeBed(x, z)) * smooth((x - SHORE_E + 8) / 22);
      // il piazzale del cantiere delle barche: in piano fin quasi all'acqua
      const yard = Math.hypot(
        Math.max(0, Math.abs(x - BOATYARD.x) - BOATYARD.hx),
        Math.max(0, Math.abs(z - BOATYARD.z) - BOATYARD.hz),
      );
      return bank + (0 - bank) * (1 - smooth((yard - 2) / 5)) + hillAt(x, z);
    }
    // il resto è in piano; a nord comincia il dosso
    return hillAt(x, z);
  };
}
