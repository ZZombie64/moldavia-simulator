import { hashSeed, mulberry32 } from './rng';

// Catalogo del bottino. Ogni oggetto ha una forma (righe di celle: X piena, . vuota)
// che deve entrare nelle tasche/borse; quelli "in mano" si portano solo a braccia.

export type ItemKind =
  | 'orologio'
  | 'anello'
  | 'banconote'
  | 'videocassetta'
  | 'walkman'
  | 'macchinaFoto'
  | 'cognac'
  | 'telefono'
  | 'cristalli'
  | 'radio'
  | 'videoregistratore'
  | 'servizio'
  | 'pelliccia'
  | 'icona'
  | 'televisore'
  | 'tappeto'
  | 'trapano'
  | 'calzino'
  | 'cetriolini'
  | 'samovar';

export interface ItemDef {
  name: string;
  /** righe della forma, X = cella occupata */
  shape: string[];
  /** prezzo dal ricettatore, in lei */
  value: number;
  /** oggetti grossi: solo in mano, rallentano */
  hands?: boolean;
  /** colore principale del modellino */
  color: [number, number, number];
  /** probabilità relativa di trovarlo */
  weight: number;
}

export const ITEMS: Record<ItemKind, ItemDef> = {
  orologio: {
    name: 'Orologio da polso',
    shape: ['X'],
    value: 60,
    color: [0.75, 0.62, 0.25],
    weight: 6,
  },
  anello: { name: "Anello d'oro", shape: ['X'], value: 120, color: [0.9, 0.72, 0.2], weight: 3 },
  banconote: {
    name: 'Mazzetta di banconote',
    shape: ['X'],
    value: 90,
    color: [0.45, 0.6, 0.4],
    weight: 4,
  },
  calzino: {
    name: 'Calzino coi risparmi',
    shape: ['X', 'X'],
    value: 70,
    color: [0.6, 0.55, 0.5],
    weight: 3,
  },
  videocassetta: {
    name: 'Videocassetta',
    shape: ['XX'],
    value: 15,
    color: [0.1, 0.1, 0.12],
    weight: 7,
  },
  walkman: { name: 'Walkman', shape: ['XX'], value: 45, color: [0.2, 0.25, 0.5], weight: 5 },
  macchinaFoto: {
    name: 'Macchina fotografica',
    shape: ['XX', 'XX'],
    value: 110,
    color: [0.15, 0.15, 0.15],
    weight: 4,
  },
  cognac: {
    name: 'Bottiglia di cognac',
    shape: ['X', 'X', 'X'],
    value: 35,
    color: [0.55, 0.3, 0.1],
    weight: 6,
  },
  cetriolini: {
    name: 'Barattolo di cetriolini',
    shape: ['X', 'X'],
    value: 5,
    color: [0.35, 0.5, 0.2],
    weight: 6,
  },
  telefono: {
    name: 'Telefono a disco',
    shape: ['XX', 'XX'],
    value: 40,
    color: [0.65, 0.15, 0.12],
    weight: 4,
  },
  cristalli: {
    name: 'Vaso di cristallo',
    shape: ['.X.', 'XXX'],
    value: 80,
    color: [0.75, 0.85, 0.9],
    weight: 4,
  },
  icona: {
    name: 'Icona antica',
    shape: ['XX', 'XX', 'XX'],
    value: 220,
    color: [0.8, 0.6, 0.2],
    weight: 1,
  },
  trapano: {
    name: 'Trapano',
    shape: ['XXX', 'X..'],
    value: 55,
    color: [0.25, 0.4, 0.3],
    weight: 3,
  },
  radio: {
    name: 'Radio a cassette',
    shape: ['XXX', 'XXX'],
    value: 95,
    color: [0.25, 0.25, 0.28],
    weight: 4,
  },
  videoregistratore: {
    name: 'Videoregistratore',
    shape: ['XXXX', 'XXXX'],
    value: 160,
    color: [0.2, 0.2, 0.22],
    weight: 3,
  },
  servizio: {
    name: 'Servizio di piatti buono',
    shape: ['XXX', 'XX.'],
    value: 65,
    color: [0.92, 0.9, 0.85],
    weight: 3,
  },
  pelliccia: {
    name: 'Pelliccia della nonna',
    shape: ['XXX', 'XXX', 'X.X'],
    value: 140,
    color: [0.4, 0.28, 0.18],
    weight: 2,
  },
  samovar: {
    name: 'Samovar',
    shape: ['XX', 'XX'],
    value: 130,
    hands: true,
    color: [0.75, 0.55, 0.3],
    weight: 2,
  },
  televisore: {
    name: 'Televisore',
    shape: ['X'],
    value: 260,
    hands: true,
    color: [0.35, 0.25, 0.18],
    weight: 3,
  },
  tappeto: {
    name: 'Tappeto da parete',
    shape: ['X'],
    value: 180,
    hands: true,
    color: [0.55, 0.15, 0.12],
    weight: 3,
  },
};

export const ITEM_KINDS = Object.keys(ITEMS) as ItemKind[];

/** Livello della serratura: 0 porta socchiusa, 1 normale, 2 blindata. */
export type LockLevel = 0 | 1 | 2;

export interface ApartmentRoll {
  lock: LockLevel;
  /** oggetti dell'appartamento: id stabile, tipo e indice del punto in cui sta */
  items: { id: string; kind: ItemKind; spot: number }[];
}

/** Id stabile di un appartamento: palazzo-piano-lato. */
export const apartmentId = (building: number, floor: number, side: number) =>
  `a${building}-${floor}-${side < 0 ? 'L' : 'R'}`;

const MAX_ITEMS = 7;

/**
 * Cosa c'è in un appartamento. Funzione pura: client e server ottengono lo stesso risultato
 * (il server per i valori, il client per mostrare gli oggetti).
 */
export function rollApartment(citySeed: number, aptId: string, tier = 1): ApartmentRoll {
  const rnd = mulberry32(hashSeed(citySeed, aptId));
  const r = rnd();
  const lock: LockLevel = r < 0.12 ? 0 : r < 0.8 - tier * 0.05 ? 1 : 2;
  const count = 3 + Math.floor(rnd() * (MAX_ITEMS - 2)) + (lock === 2 ? 1 : 0);
  const total = ITEM_KINDS.reduce((s, k) => s + ITEMS[k].weight, 0);
  const items: ApartmentRoll['items'] = [];
  for (let i = 0; i < Math.min(count, MAX_ITEMS); i++) {
    let x = rnd() * total;
    let kind = ITEM_KINDS[0]!;
    for (const k of ITEM_KINDS) {
      x -= ITEMS[k].weight;
      if (x <= 0) {
        kind = k;
        break;
      }
    }
    items.push({ id: `${aptId}:${i}`, kind, spot: Math.floor(rnd() * 1000) });
  }
  return { lock, items };
}

/** Ritrova tipo di un oggetto dal suo id ("aptId:n"), o null se l'id non esiste. */
export function itemKindOf(citySeed: number, itemId: string): ItemKind | null {
  const [apt, n] = itemId.split(':');
  if (!apt || n === undefined || !/^a\d+-\d+-[LR]$/.test(apt)) return null;
  return rollApartment(citySeed, apt).items[Number(n)]?.kind ?? null;
}

/** Celle occupate da una forma, eventualmente ruotata di 90°. */
export function shapeCells(shape: string[], rotated = false): [number, number][] {
  const cells: [number, number][] = [];
  shape.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === 'X') cells.push(rotated ? [shape.length - 1 - y, x] : [x, y]);
    }),
  );
  return cells;
}

export function shapeSize(shape: string[], rotated = false) {
  const w = Math.max(...shape.map((r) => r.length));
  return rotated ? { w: shape.length, h: w } : { w, h: shape.length };
}
