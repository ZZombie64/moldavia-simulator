import type { Txt } from './lang';
import { L, T } from './lang';
import { hashSeed, mulberry32 } from './rng';

// La pianta della banca di Navi (docs/colpo-silenzioso.md): il seme compone stanze, porte, mobili e posti delle cose, e
// server e client la vedono uguale. Qui ci sono anche la vista attraverso i muri e le strade a piedi.
// Coordinate della banca: x e z dal centro, y dal pavimento; la porta di strada è a +z. Yaw dei modelli: davanti +x.

export type P3 = [number, number, number];

/** la banca di fuori (world/navi/citta.ts) e il pavimento di quella di dentro */
export const BANK = { x: 428, z: -76.5, w: 20, d: 12 };
export const BANK_Y = -30;
export const BANK_H = 4;
export const BANK_HX = 17;
export const BANK_HZ = 20;
export const inBank = (p: readonly number[]) =>
  p[1]! < BANK_Y + BANK_H + 1 &&
  p[1]! > BANK_Y - 1.5 &&
  Math.abs(p[0]! - BANK.x) < BANK_HX + 0.5 &&
  Math.abs(p[2]! - BANK.z) < BANK_HZ + 0.5;
/** le due porte viste da fuori: dove sta la soglia, e da che parte si esce */
export const BANK_OUT = {
  strada: { x: BANK.x, z: BANK.z + BANK.d / 2, nz: 1 },
  retro: { x: BANK.x + 5, z: BANK.z - BANK.d / 2, nz: -1 },
} as const;
export type BankGate = keyof typeof BANK_OUT;

// ------------------------------------------------------------ le piante

export type RoomId =
  | 'atrio'
  | 'sportelli'
  | 'uffici'
  | 'direzione'
  | 'guardie'
  | 'archivio'
  | 'corridoio'
  /** le stanze nuove: sala monitor, quadri elettrici, e il passaggio che porta al cancello */
  | 'sicurezza'
  | 'tecnico'
  | 'bagni'
  | 'disimpegno'
  /** dietro il cancello */
  | 'zona'
  | 'conta'
  | 'cassette'
  | 'anticamera'
  | 'caveau'
  | 'retro';
export const ROOM_NAME: Record<RoomId, Txt> = {
  atrio: T(() => L('atrio', 'lobby', 'vestíbulo')),
  sportelli: T(() => L('sportelli', 'teller desks', 'ventanillas')),
  uffici: T(() => L('uffici', 'offices', 'oficinas')),
  direzione: T(() => L('direzione', 'manager’s office', 'dirección')),
  guardie: T(() => L('stanza delle guardie', 'guard room', 'sala de guardias')),
  archivio: T(() => L('archivio', 'archive', 'archivo')),
  corridoio: T(() => L('corridoio di servizio', 'service corridor', 'pasillo de servicio')),
  sicurezza: T(() => L('sala monitor', 'monitor room', 'sala de monitores')),
  tecnico: T(() => L('locale tecnico', 'utility room', 'cuarto técnico')),
  bagni: T(() => L('bagni', 'washrooms', 'baños')),
  disimpegno: T(() => L('disimpegno', 'passageway', 'distribuidor')),
  zona: T(() => L('corridoio di sicurezza', 'secure corridor', 'pasillo de seguridad')),
  conta: T(() => L('sala conta', 'counting room', 'sala de recuento')),
  cassette: T(() => L('cassette di sicurezza', 'safe deposit room', 'cajas de seguridad')),
  anticamera: T(() => L('anticamera del caveau', 'vault antechamber', 'antecámara')),
  caveau: T(() => L('caveau', 'vault', 'cámara acorazada')),
  retro: T(() => L('retro', 'back room', 'trastienda')),
};
export interface BankRoom {
  id: RoomId;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}
/**
 * passaggio: aperto; banco: la porta di servizio accanto agli sportelli; bancone: gli sportelli, ci si vede e basta;
 * cancello: le sbarre davanti al corridoio di sicurezza, ci si vede attraverso;
 * blindata: la porta corazzata dell'anticamera, da trapanare come quella del caveau; strada e retro: si esce fuori
 */
/** le due porte che apre solo il trapano, nell'ordine */
export const DRILL_DOORS = ['blindata', 'caveau'] as const;
export type DrillDoor = (typeof DRILL_DOORS)[number];
export type DoorId = 'banco' | 'cancello' | DrillDoor | BankGate;
export interface BankDoorway {
  id: DoorId | 'passaggio' | 'bancone';
  /** le stanze che unisce (null: fuori) */
  a: RoomId;
  b: RoomId | null;
  x: number;
  z: number;
  /** lungo quale asse corre il muro */
  axis: 'x' | 'z';
  /** larghezza e altezza del buco nel muro */
  w: number;
  h: number;
  /** yaw del modello della porta: il davanti */
  yaw: number;
}
export interface Spot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}
export type CoverKind =
  | 'scrivania'
  | 'schedario'
  | 'monitor'
  | 'colonna'
  | 'moduli'
  | 'cassette'
  /** in mezzo alle stanze: due panche schiena a schiena, due scaffali, due banchi, il tavolo delle guardie, il tavolino */
  | 'panche'
  | 'scaffali'
  | 'banchi'
  | 'tavolo'
  | 'tavolino'
  /** il banco dove si contano i soldi, e il cassone dove si chiude un sacco */
  | 'conta'
  | 'cassone'
  /** il tavolo della camera delle cassette, coi divisori */
  | 'consulta';
export interface Cover extends Spot {
  kind: CoverKind;
  /** mezze misure in pianta (già girate) e altezza: chi sta dietro accovacciato non si vede */
  hx: number;
  hz: number;
  h: number;
}
/** modello, x, y, z, verso, grandezza */
export type BankDecor = [id: string, x: number, y: number, z: number, yaw: number, scale?: number];
export interface BankPlan {
  rooms: BankRoom[];
  doors: BankDoorway[];
  covers: Cover[];
  /** l'arredo che non ripara */
  decor: BankDecor[];
  /** i mobili contro i muri: le guardie ci girano attorno */
  blocks: { x0: number; x1: number; z0: number; z1: number }[];
  quadro: Spot;
  /** i due mezzi biglietti col codice */
  note: Spot[];
  chiavi: Spot;
  /** la copia della tessera del cancello */
  tessera: Spot;
  telefono: Spot;
  /** le due leve dei raggi, e i raggi dell'anticamera (da muro a muro, lungo x) */
  leve: Spot[];
  raggi: { x0: number; x1: number; z: number }[];
  /** dove si nascondono i sacchi */
  cassoni: Spot[];
  /** le cassette di sicurezza che si possono forzare */
  cassette: Spot[];
  monitor: Spot;
  tastierino: Spot;
  /** dove si monta il trapano, porta per porta */
  trapani: Record<DrillDoor, Spot>;
  telecamere: Spot[];
  piles: Spot[];
  teca: Spot;
  medicazioni: Spot[];
  munizioni: Spot;
  sirene: Spot[];
  /** la zona di ogni guardia; post: sta sempre lì, davanti ai monitor */
  guards: { kind: GuardKind; loop: RoomId[]; post?: Spot }[];
  /** i muri, già bucati dalle porte: rettangoli in pianta */
  walls: { x0: number; x1: number; z0: number; z1: number }[];
  /** gli architravi sopra le porte */
  lintels: { x0: number; x1: number; z0: number; z1: number; y: number }[];
}
/** milite: la milizia che arriva; assalto: quelli col giubbotto pesante e l'elmetto */
/** scudo: avanza dietro lo scudo antisommossa, che a forza di colpi si spacca; tank: corazza e mitragliatrice, lento */
export type GuardKind = 'vecchio' | 'giovane' | 'capo' | 'milite' | 'assalto' | 'scudo' | 'tank';

type Rnd = () => number;
type Rect = { x0: number; x1: number; z0: number; z1: number };
const WALL = 0.3;
const PI = Math.PI;
const N = PI / 2,
  S = -PI / 2,
  E = 0,
  W = PI;

const DOOR_SIZE: Record<BankDoorway['id'], [number, number]> = {
  passaggio: [1.3, 2.25],
  bancone: [14, 4],
  banco: [1.32, 2.32],
  cancello: [1.82, 2.52],
  blindata: [1.82, 2.52],
  caveau: [3, 3],
  strada: [1.32, 2.32],
  retro: [1.32, 2.32],
};
const COVER_SIZE: Record<CoverKind, [number, number, number]> = {
  scrivania: [0.4, 0.75, 0.8],
  schedario: [0.3, 0.25, 1.35],
  monitor: [0.45, 1.3, 2.1],
  colonna: [0.32, 0.32, 4],
  moduli: [0.36, 0.75, 1.1],
  cassette: [0.26, 1, 2.6],
  panche: [0.68, 0.96, 0.9],
  scaffali: [0.46, 1, 2.45],
  banchi: [0.68, 0.82, 1.1],
  conta: [0.42, 0.9, 1.05],
  tavolo: [0.75, 0.65, 0.78],
  tavolino: [0.35, 0.65, 0.47],
  cassone: [0.36, 0.95, 0.95],
  consulta: [0.69, 1.3, 1.05],
};
/** quello che sta contro un muro: larghezza, profondità, quota (per quello appeso), e l'origine se non è sul muro */
const ALONG: Record<string, [w: number, d: number, y?: number, off?: number]> = {
  'scaffale-archivio': [2, 0.45],
  'scaffale-contanti': [2, 0.5],
  'libreria-direzione': [1.9, 0.47],
  'mobile-cassa': [2, 0.41],
  'armadietti-guardie': [1.64, 0.82],
  'rastrelliera-fucili': [1.5, 0.33],
  'tavolo-guardie': [1.8, 0.68],
  'tavolo-cassette': [1.64, 0.66],
  'banco-registro': [1.24, 0.6],
  'armadio-elettrico': [1.3, 0.5],
  fotocopiatrice: [1.46, 0.66],
  'distributore-bibite': [1, 0.85, 0, 0.45],
  frigo: [0.7, 0.75, 0, 0.35],
  divano: [2.45, 0.85, 0, 0.42],
  cassaforte: [0.8, 0.6, 0, 0.25],
  'panca-banca': [1.95, 0.66, 0, 0.37],
  'carrello-valori': [1.2, 0.7, 0, 0.35],
  'sacchi-monete': [1.25, 0.97, 0, 0.42],
  'palma-banca': [1.3, 1.25, 0, 0.54],
  scatoloni: [0.7, 0.5, 0, 0.24],
  cestino: [0.5, 0.47, 0, 0.23],
  attaccapanni: [0.5, 0.42, 0, 0.2],
  'lampada-stelo': [0.5, 0.5, 0, 0.26],
  mappamondo: [0.6, 0.6, 0, 0.3],
  ventilatore: [0.5, 0.4, 0, 0.2],
  lavello: [1, 0.65, 0, 0.32],
  water: [0.75, 0.6, 0, 0.28],
  'pila-roba': [1.1, 0.62, 0, 0.31],
  // appesi
  'orologio-banca': [0.8, 0.1, 2.55],
  calendario: [0.5, 0.05, 0],
  'manifesti-banca': [2.7, 0.08, 1.25],
  'antincendio-banca': [1, 0.22, 0],
  'ritratto-fondatore': [1.1, 0.08, 2.05],
  contatori: [0.9, 0.25, 0, 0.085],
};

/** cosa sta in ogni stanza: in mezzo (ripara, e ci si gira attorno) e contro i muri; ? = non sempre */
const KIT: Record<RoomId, { mid: [CoverKind, number][]; wall: string[] }> = {
  atrio: {
    mid: [],
    wall: ['manifesti-banca', 'panca-banca', 'panca-banca', 'cestino', 'antincendio-banca'],
  },
  sportelli: {
    mid: [],
    wall: [
      'mobile-cassa',
      'mobile-cassa',
      'mobile-cassa',
      'mobile-cassa',
      'calendario',
      'orologio-banca',
    ],
  },
  uffici: {
    mid: [['scrivania', 6]],
    wall: [
      'fotocopiatrice',
      'schedario',
      'schedario',
      'scaffale-archivio',
      'scaffale-archivio',
      'manifesti-banca',
      'palma-banca',
      'schedario',
      'orologio-banca',
      'attaccapanni',
      'cestino',
      'ventilatore',
      'calendario',
    ],
  },
  direzione: {
    mid: [
      ['scrivania', 1],
      ['tavolino', 1],
    ],
    wall: [
      'libreria-direzione',
      'ritratto-fondatore',
      'libreria-direzione',
      'cassaforte',
      'divano',
      'schedario',
      'palma-banca',
      'mappamondo',
      'lampada-stelo',
      'orologio-banca',
    ],
  },
  guardie: {
    mid: [
      ['scrivania', 1],
      ['tavolo', 1],
    ],
    wall: [
      'armadietti-guardie',
      'rastrelliera-fucili',
      'frigo',
      'tavolo-guardie',
      'orologio-banca',
      'attaccapanni',
      'calendario',
    ],
  },
  sicurezza: {
    mid: [['scrivania', 1]],
    wall: ['schedario', 'armadio-elettrico', 'calendario', 'cestino', 'attaccapanni'],
  },
  archivio: {
    mid: [['scaffali', 3]],
    wall: [
      'schedario',
      'schedario',
      'scaffale-archivio',
      'schedario',
      'scaffale-archivio',
      'scatoloni',
      'scatoloni',
    ],
  },
  bagni: {
    mid: [],
    wall: [
      'lavello',
      'lavello',
      'water',
      'water',
      'water',
      'armadietti-guardie',
      'cestino',
      'pila-roba',
    ],
  },
  tecnico: {
    mid: [],
    wall: [
      'armadio-elettrico',
      'contatori',
      'armadio-elettrico',
      'scatoloni',
      'pila-roba',
      'antincendio-banca',
    ],
  },
  corridoio: {
    mid: [],
    wall: [
      'antincendio-banca',
      'panca-banca',
      'manifesti-banca',
      'palma-banca',
      'schedario',
      'cestino',
      'schedario',
      'panca-banca',
      'calendario',
    ],
  },
  disimpegno: { mid: [], wall: ['antincendio-banca', 'schedario', 'calendario'] },
  zona: {
    mid: [],
    wall: [
      'schedario',
      'carrello-valori',
      'antincendio-banca',
      'scatoloni',
      'schedario',
      'cestino',
      'orologio-banca',
    ],
  },
  cassette: {
    // la camera la fa boxRoom; qui quello che sta nell'ingresso, di qua dalla cancellata
    mid: [],
    wall: ['banco-registro', 'panca-banca', 'orologio-banca', 'lampada-stelo', 'calendario'],
  },
  conta: {
    mid: [['conta', 2]],
    wall: [
      'scaffale-contanti',
      'carrello-valori',
      'sacchi-monete',
      'schedario',
      'scaffale-contanti',
      'calendario',
    ],
  },
  anticamera: {
    mid: [],
    wall: ['carrello-valori', 'panca-banca', 'antincendio-banca', 'orologio-banca'],
  },
  caveau: {
    mid: [['banchi', 1]],
    wall: [
      'scaffale-contanti',
      'sacchi-monete',
      'scaffale-contanti',
      'scaffale-contanti',
      'sacchi-monete',
      'scaffale-contanti',
    ],
  },
  retro: {
    mid: [],
    wall: [
      'carrello-valori',
      'scaffale-archivio',
      'scatoloni',
      'pila-roba',
      'antincendio-banca',
      'cestino',
    ],
  },
};

const inflate = (r: Rect, k: number): Rect => ({
  x0: r.x0 - k,
  x1: r.x1 + k,
  z0: r.z0 - k,
  z1: r.z1 + k,
});
const hits = (a: Rect, b: Rect) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
const shuffle = <V>(a: V[], rnd: Rnd) => {
  const o = [...a];
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [o[i], o[j]] = [o[j]!, o[i]!];
  }
  return o;
};

/** le stanze e le porte: chi sta dove lo decide il seme */
function layout(rnd: Rnd) {
  const between = (a: number, b: number) => a + rnd() * (b - a);
  const half = (v: number) => Math.round(v * 2) / 2;
  const rooms: BankRoom[] = [];
  const doors: BankDoorway[] = [];
  const room = (id: RoomId, x0: number, x1: number, z0: number, z1: number) => {
    const r = { id, x0, x1, z0, z1 };
    rooms.push(r);
    return r;
  };
  const door = (
    id: BankDoorway['id'],
    a: RoomId,
    b: RoomId | null,
    x: number,
    z: number,
    axis: 'x' | 'z',
    yaw: number,
  ) => {
    const [w, h] = DOOR_SIZE[id];
    doors.push({ id, a, b, x, z, axis, w, h, yaw });
  };
  /** un passaggio in un punto a caso del muro in comune */
  const pass = (a: BankRoom, b: BankRoom, id: BankDoorway['id'] = 'passaggio') => {
    const edge = DOOR_SIZE[id][0] / 2 + 0.5;
    const onX = a.z0 === b.z1 || a.z1 === b.z0;
    const [lo, hi] = onX
      ? [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)]
      : [Math.max(a.z0, b.z0), Math.min(a.z1, b.z1)];
    if (hi - lo < edge * 2) return;
    const at = half(between(lo + edge, hi - edge));
    if (onX) door(id, a.id, b.id, at, a.z0 === b.z1 ? a.z0 : a.z1, 'x', a.z0 === b.z1 ? N : S);
    else door(id, a.id, b.id, a.x0 === b.x1 ? a.x0 : a.x1, at, 'z', a.x0 === b.x1 ? E : W);
  };
  const X = BANK_HX,
    Z = BANK_HZ;

  // davanti: l'atrio e gli sportelli in mezzo, due stanze per parte
  const atrio = room('atrio', -8, 8, 11.5, Z);
  const sportelli = room('sportelli', -8, 8, 9, 11.5);
  const corridoio = room('corridoio', -X, X, 6, 9);
  const flip = rnd() < 0.5 ? 1 : -1;
  door('strada', 'atrio', null, 0, Z, 'x', S);
  door('bancone', 'atrio', 'sportelli', -flip, 11.5, 'x', S);
  door('banco', 'atrio', 'sportelli', 7.1 * flip, 11.5, 'x', S);
  pass(sportelli, corridoio);
  // il retro dà fuori: sta su un fianco. Le altre dove capita
  const small = shuffle<RoomId>(['archivio', 'guardie', 'sicurezza', 'bagni', 'tecnico'], rnd);
  const backLeft = rnd() < 0.5;
  for (const left of [true, false]) {
    const [x0, x1] = left ? [-X, -8] : [8, X];
    const cut = half(between(14, 15.5));
    const front = room(small.shift()!, x0, x1, cut, Z);
    const isBack = left === backLeft;
    const rear = room(isBack ? 'retro' : small.shift()!, x0, x1, 9, cut);
    pass(atrio, front);
    pass(rear, corridoio);
    if (rnd() < 0.45) pass(front, rear);
    if (isBack)
      door(
        'retro',
        'retro',
        null,
        left ? -X : X,
        half(between(10.2, cut - 1.2)),
        'z',
        left ? E : W,
      );
  }

  // in mezzo: uffici, direzione, due stanze piccole una sull'altra, e il disimpegno che porta al cancello
  type Slot = { w: number; ids: RoomId[] };
  const mids = shuffle<Slot>(
    [
      { w: 13, ids: ['uffici'] },
      { w: 9, ids: ['direzione'] },
      { w: 9, ids: [small.shift()!, small.shift()!] },
    ],
    rnd,
  );
  mids.splice(rnd() < 0.5 ? 1 : 2, 0, { w: 3, ids: ['disimpegno'] });
  const row: BankRoom[][] = [];
  let x = -X;
  for (const s of mids) {
    row.push(
      s.ids.length === 1
        ? [room(s.ids[0]!, x, x + s.w, -4, 6)]
        : [room(s.ids[0]!, x, x + s.w, 1, 6), room(s.ids[1]!, x, x + s.w, -4, 1)],
    );
    x += s.w;
  }
  const zona = room('zona', -X, X, -7, -4);
  row.forEach((slot, i) => {
    const [top, low] = slot;
    pass(top!, corridoio);
    if (top!.id === 'uffici' && rnd() < 0.5) pass(top!, corridoio);
    if (top!.id === 'disimpegno') pass(top!, zona, 'cancello');
    // quella di sotto si apre nel disimpegno se ce l'ha accanto, se no dietro il cancello
    if (low) {
      const neck = [row[i - 1], row[i + 1]].find((s) => s?.[0]!.id === 'disimpegno');
      pass(low, neck && rnd() < 0.6 ? neck[0]! : zona);
    }
    const next = row[i + 1]?.[0];
    if (next && next.id !== 'disimpegno' && top!.id !== 'disimpegno' && rnd() < 0.6)
      pass(top!, next);
  });

  // in fondo: cassette, sala conta, e l'anticamera accanto al caveau
  const deep = (a: number, b: number) => -7 - half(between(a, b));
  const pair: { id: RoomId; w: number; z0: number }[] = [
    { id: 'anticamera', w: 7, z0: deep(10, 12) },
    { id: 'caveau', w: 11, z0: deep(11.5, 13) },
  ];
  if (rnd() < 0.5) pair.reverse();
  const ends = shuffle(
    [
      pair,
      [{ id: 'cassette' as RoomId, w: 9, z0: deep(8, 11) }],
      [{ id: 'conta' as RoomId, w: 7, z0: deep(7, 9.5) }],
    ],
    rnd,
  );
  x = -X;
  const at: Partial<Record<RoomId, BankRoom>> = {};
  for (const s of ends.flat()) {
    at[s.id] = room(s.id, x, x + s.w, s.z0, -7);
    x += s.w;
  }
  pass(at.cassette!, zona);
  pass(at.conta!, zona);
  const ante = at.anticamera!,
    vault = at.caveau!;
  // la corazzata sta lontano dalla parete del caveau: in mezzo ci sono i raggi
  const right = vault.x0 === ante.x1;
  door('blindata', 'zona', 'anticamera', (ante.x0 + ante.x1) / 2 + (right ? -1 : 1), -7, 'x', S);
  const low = Math.max(ante.z0, vault.z0);
  door('caveau', 'anticamera', 'caveau', right ? ante.x1 : ante.x0, low + 2.4, 'z', right ? W : E);
  return { rooms, doors, right };
}

/** mette le cose nelle stanze senza che si tocchino, lontano dalle porte */
function furnisher(rooms: BankRoom[], doors: BankDoorway[], rnd: Rnd) {
  const covers: Cover[] = [];
  const decor: BankDecor[] = [];
  const blocks: Rect[] = [];
  /** occupato: quello che sta contro i muri, quello che sta in mezzo, il largo delle porte */
  const taken: Rect[] = [];
  const gates: Rect[] = doors
    .filter((d) => d.id !== 'bancone')
    .map((d) => {
      const h = d.w / 2 + 0.3,
        deep = 1.35;
      return d.axis === 'x'
        ? { x0: d.x - h, x1: d.x + h, z0: d.z - deep, z1: d.z + deep }
        : { x0: d.x - deep, x1: d.x + deep, z0: d.z - h, z1: d.z + h };
    });
  const free = (r: Rect) => !taken.some((t) => hits(r, t)) && !gates.some((g) => hits(r, g));
  const roomOf = (id: RoomId) => rooms.find((r) => r.id === id)!;

  /** un posto libero contro un muro: largo w, profondo d; off è quanto l'origine sta staccata dal muro */
  const along = (id: RoomId, w: number, d: number, off = 0, y = 0, keep = true): Spot | null => {
    const r = roomOf(id);
    const all: [Rect, Spot][] = [];
    const g = 0.155;
    for (const yaw of [S, N, E, W]) {
      const onX = yaw === S || yaw === N;
      const [lo, hi] = onX ? [r.x0, r.x1] : [r.z0, r.z1];
      for (let a = lo + w / 2 + 0.2; a <= hi - w / 2 - 0.2; a += 0.35) {
        const line = yaw === S ? r.z0 : yaw === N ? r.z1 : yaw === E ? r.x0 : r.x1;
        const s = yaw === S || yaw === E ? 1 : -1;
        const near = line + s * g,
          far = line + s * (g + d);
        const [p, q] = [Math.min(near, far), Math.max(near, far)];
        const rect = onX
          ? { x0: a - w / 2, x1: a + w / 2, z0: p, z1: q }
          : { x0: p, x1: q, z0: a - w / 2, z1: a + w / 2 };
        if (!free(rect)) continue;
        const o = line + s * (g + off);
        all.push([rect, onX ? { x: a, y, z: o, yaw } : { x: o, y, z: a, yaw }]);
      }
    }
    if (!all.length) return null;
    const [rect, spot] = all[Math.floor(rnd() * all.length)]!;
    if (keep) taken.push(rect);
    if (keep && d > 0.35) blocks.push(rect);
    return spot;
  };
  const cover = (kind: CoverKind, s: { x: number; z: number; yaw: number }) => {
    const [a, b, h] = COVER_SIZE[kind];
    const turned = Math.abs(Math.sin(s.yaw)) > 0.5;
    const c: Cover = {
      kind,
      x: s.x,
      y: 0,
      z: s.z,
      yaw: s.yaw,
      hx: turned ? b : a,
      hz: turned ? a : b,
      h,
    };
    covers.push(c);
    return c;
  };
  const wallCover = (id: RoomId, kind: CoverKind) => {
    const [a, b] = COVER_SIZE[kind];
    // chi sta contro il muro è già fra i `covers`: niente doppione fra i blocchi
    const had = blocks.length;
    // lo schedario ha un cassetto aperto che sporge
    const s = along(id, b * 2, a * 2 + (kind === 'schedario' ? 0.3 : 0), a);
    blocks.length = had;
    return s && cover(kind, s);
  };
  /** in mezzo alla stanza, con un metro libero tutto attorno */
  const middle = (id: RoomId, kind: CoverKind) => {
    const r = roomOf(id);
    const [a, b] = COVER_SIZE[kind];
    // la sedia dietro la scrivania
    const back = kind === 'scrivania' ? 0.75 : 0;
    const all: [Rect, { x: number; z: number; yaw: number }][] = [];
    for (const yaw of [E, N, W, S]) {
      const turned = yaw === N || yaw === S;
      const hx = turned ? b : a,
        hz = turned ? a : b;
      const [c, s] = [Math.cos(yaw) * back, -Math.sin(yaw) * back];
      for (let x = r.x0 + 1.15 + hx; x <= r.x1 - 1.15 - hx; x += 0.4)
        for (let z = r.z0 + 1.15 + hz; z <= r.z1 - 1.15 - hz; z += 0.4) {
          const rect = {
            x0: x - hx + Math.min(0, c),
            x1: x + hx + Math.max(0, c),
            z0: z - hz + Math.min(0, s),
            z1: z + hz + Math.max(0, s),
          };
          if (free(inflate(rect, 0.95))) all.push([rect, { x, z, yaw }]);
        }
    }
    if (!all.length) return null;
    const [rect, s] = all[Math.floor(rnd() * all.length)]!;
    taken.push(rect);
    return cover(kind, s);
  };
  const dress = (id: RoomId) => {
    for (const [kind, n] of KIT[id].mid) for (let i = 0; i < n; i++) middle(id, kind);
    for (const what of KIT[id].wall) {
      if (what in COVER_SIZE) {
        wallCover(id, what as CoverKind);
        continue;
      }
      const [w, d, y = 0, off = 0] = ALONG[what]!;
      const s = along(id, w, d, off, y);
      if (s) decor.push([what, s.x, s.y, s.z, s.yaw]);
    }
  };
  return { covers, decor, blocks, taken, free, along, cover, wallCover, middle, dress, roomOf };
}

/** la cancellata della camera delle cassette: mezza larghezza, e mezza larghezza del varco */
export const GRILLE = { half: 4.35, gap: 1.1 };
/**
 * la camera delle cassette: tre pareti piene, dal fondo fino alla cancellata, e il tavolo in mezzo. Di qua dalla
 * cancellata resta l'ingresso. Restituisce le sei cassette da forzare: due per parete, nelle nicchie
 */
function boxRoom(f: ReturnType<typeof furnisher>, rnd: Rnd): Spot[] {
  const r = f.roomOf('cassette');
  const [deep, half] = [COVER_SIZE.cassette[0] * 2, COVER_SIZE.cassette[1]];
  const cx = (r.x0 + r.x1) / 2,
    back = r.z0 + WALL / 2 + 0.005,
    front = back + deep;
  // quante pareti da due metri stanno su un fianco, lasciando almeno due metri d'ingresso
  const n = Math.floor((r.z1 - 2.3 - front) / (half * 2));
  const line = front + n * half * 2 + 0.16;
  const side = [r.x0 + WALL / 2 + 0.005 + deep / 2, r.x1 - WALL / 2 - 0.005 - deep / 2];
  const walls = [
    [-3, -1, 1, 3].map((x) => f.cover('cassette', { x: cx + x, z: back + deep / 2, yaw: S })),
    ...side.map((x, k) =>
      Array.from({ length: n }, (_, i) =>
        f.cover('cassette', { x, z: front + half + i * half * 2, yaw: k ? W : E }),
      ),
    ),
  ];
  // il tavolo di traverso nella camera corta, per il lungo in quella lunga; due se ci stanno
  const mid = (front + line) / 2;
  const tables = n > 3 ? [mid - 1.95, mid + 1.95] : [mid];
  for (const z of tables) {
    const c = f.cover('consulta', { x: cx, z, yaw: n > 2 ? E : N });
    f.decor.push(['lampada-consulta', c.x, BANK_H, c.z, c.yaw]);
  }
  f.decor.push(['cancellata-cassette', cx, 0, line, S]);
  for (const s of [-1, 1]) {
    const [a, b] = [cx + s * GRILLE.gap, cx + s * GRILLE.half];
    f.blocks.push({ x0: Math.min(a, b), x1: Math.max(a, b), z0: line - 0.18, z1: line + 0.12 });
  }
  f.taken.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: line + 0.15 });
  // davanti al varco si passa
  f.taken.push({ x0: cx - GRILLE.gap, x1: cx + GRILLE.gap, z0: line, z1: r.z1 - 0.8 });
  return walls.flatMap((w, k) => {
    // in fondo una delle due di mezzo; sui fianchi una qualsiasi
    const c = k ? w[Math.floor(rnd() * w.length)]! : w[rnd() < 0.5 ? 1 : 2]!;
    return [-0.5, 0.5].map((q): Spot => ({
      ...edge(c, COVER_SIZE.cassette[0] - 0.02, q),
      y: 1.25,
      yaw: c.yaw,
    }));
  });
}

/** una banca possibile per questo seme: può venire male, e allora si butta (bankPlan) */
function compose(rnd: Rnd): BankPlan | null {
  const pick = <V>(a: V[]) => a[Math.floor(rnd() * a.length)]!;
  const { rooms, doors, right } = layout(rnd);
  const f = furnisher(rooms, doors, rnd);
  const { along } = f;
  const door = (id: BankDoorway['id']) => doors.find((d) => d.id === id)!;
  const must = <V>(v: V | null | undefined): V => {
    if (!v) throw new Error('non ci sta');
    return v;
  };

  // l'atrio e dietro gli sportelli: sempre in ordine, è la parte che si vede di giorno
  const flip = Math.sign(door('banco').x);
  const fixed = (id: string, x: number, y: number, z: number, yaw: number, scale?: number) =>
    f.decor.push([id, x, y, z, yaw, scale]);
  for (const x of [-5.3, -2.3, 2.3, 5.3]) fixed('finestra-banca', x, 0, BANK_HZ - 0.155, N);
  f.taken.push({ x0: -8, x1: 8, z0: BANK_HZ - 0.6, z1: BANK_HZ });
  // sul bancone c'è il vetro: niente appeso, e davanti e dietro si sta in piedi
  const glass = door('bancone');
  f.taken.push({ x0: glass.x - 7, x1: glass.x + 7, z0: glass.z - 1.05, z1: glass.z + 0.8 });
  for (const [x, yaw] of [
    [7.05, E],
    [-7.05, 1],
  ] as const) {
    const pot = inflate({ x0: x, x1: x, z0: BANK_HZ - 0.95, z1: BANK_HZ - 0.95 }, 0.72);
    if (!f.free({ ...pot, z1: BANK_HZ - 0.61 })) continue;
    fixed('palma-banca', x, 0, BANK_HZ - 0.95, yaw);
    f.taken.push(pot);
  }
  fixed('lampadario-banca', 0, BANK_H, 15.75, E, 1.5);
  for (let i = 0; i < 7; i++) fixed('sgabello-cassa', -flip - 6 + i * 2, 0, 10.8, i);
  for (const [kind, x, z, yaw] of [
    ['colonna', -4.5, 15.5, E],
    ['colonna', 4.5, 15.5, E],
    ['moduli', -4.5, 18, N],
    ['panche', 3.3, 16.8, E],
  ] as const) {
    const c = f.cover(kind, { x, z, yaw });
    f.taken.push({ x0: x - c.hx, x1: x + c.hx, z0: z - c.hz, z1: z + c.hz });
  }

  try {
    // quello che serve al colpo, prima dei mobili
    const monitor = must(f.wallCover('sicurezza', 'monitor'));
    const front = (s: Spot, far: number): Spot => ({
      ...s,
      x: s.x + Math.cos(s.yaw) * far,
      z: s.z - Math.sin(s.yaw) * far,
    });
    const blindata = door('blindata'),
      caveau = door('caveau');
    const post = front({ ...monitor }, 1.35);
    // davanti ai monitor ci si siede: niente mobili
    f.taken.push(inflate({ x0: post.x, x1: post.x, z0: post.z, z1: post.z }, 0.7));
    const trapani: BankPlan['trapani'] = {
      blindata: front({ x: blindata.x, y: 0, z: blindata.z, yaw: N }, -1.1),
      caveau: front({ x: caveau.x, y: 0, z: caveau.z, yaw: caveau.yaw }, 1.1),
    };
    trapani.blindata.yaw = S;
    for (const t of Object.values(trapani))
      f.taken.push(inflate({ x0: t.x, x1: t.x, z0: t.z, z1: t.z }, 0.9));
    const vault = f.roomOf('caveau'),
      ante = f.roomOf('anticamera');
    // il tastierino accanto alla porta del caveau, dalla parte dell'anticamera
    const side = right ? -1 : 1;
    const tastierino: Spot = {
      x: caveau.x + side * 0.16,
      y: 1.35,
      z: caveau.z + 1.95,
      yaw: caveau.yaw,
    };
    f.taken.push(
      inflate({ x0: tastierino.x, x1: tastierino.x, z0: tastierino.z, z1: tastierino.z }, 0.35),
    );
    // i raggi attraversano l'anticamera fra la corazzata e il caveau
    const from = blindata.z - 2.1,
      to = caveau.z + 2.9;
    const raggi = [0, 1, 2].map((i) => ({
      x0: ante.x0 + 0.16,
      x1: ante.x1 - 0.16,
      z: from + ((to - from) * i) / 2,
    }));
    for (const b of raggi)
      f.taken.push({ x0: ante.x0, x1: ante.x1, z0: b.z - 0.25, z1: b.z + 0.25 });
    // l'oro ai quattro angoli del caveau, il samovar in fondo
    const cz = (vault.z0 + vault.z1) / 2,
      far = right ? vault.x1 - 2.4 : vault.x0 + 2.4;
    const near = right ? vault.x1 - 5.2 : vault.x0 + 5.2;
    const piles = [
      [near, vault.z0 + 1.5],
      [far, vault.z0 + 1.5],
      [near, vault.z1 - 1.5],
      [far, vault.z1 - 1.5],
    ].map(([x, z]): Spot => ({ x: x!, y: 0, z: z!, yaw: 0 }));
    const teca: Spot = { x: far, y: 0, z: cz, yaw: right ? W : E };
    for (const p of [...piles, teca])
      f.taken.push(inflate({ x0: p.x, x1: p.x, z0: p.z, z1: p.z }, 0.55));

    // appesi ai muri: quadro, leve, sirene
    const small = (id: RoomId, w: number, y: number) => must(along(id, w, 0.25, 0, y));
    const quadro = small(
      pick<RoomId>(['guardie', 'archivio', 'uffici', 'corridoio', 'tecnico']),
      0.9,
      1.45,
    );
    const other = pick<RoomId>(['archivio', 'bagni', 'guardie', 'uffici', 'corridoio']);
    const leve = [small('tecnico', 0.8, 1.3), small(other, 0.8, 1.3)];
    const sirene = (['atrio', 'uffici', 'zona'] as RoomId[]).map((id) => small(id, 0.6, 3));
    // tre cassoni per i sacchi
    const cassoni = shuffle<RoomId>(
      ['archivio', 'bagni', 'corridoio', 'retro', 'zona', 'conta', 'tecnico'],
      rnd,
    )
      .slice(0, 3)
      .map((id) => must(f.wallCover(id, 'cassone')));

    const forzare = boxRoom(f, rnd);
    for (const r of rooms) f.dress(r.id);
    for (const c of ['corridoio', 'zona'] as RoomId[]) {
      const r = f.roomOf(c);
      for (let x = r.x0 + 2.5; x < r.x1 - 2; x += 4) fixed('tubi-banca', x, BANK_H, r.z1 - 0.7, N);
    }

    // sopra le scrivanie: biglietti, chiavi, tessera, munizioni, telefono
    const desks = (ids: RoomId[]) =>
      f.covers.filter(
        (c) => c.kind === 'scrivania' && ids.includes(roomAt({ rooms }, c.x, c.z)!.id),
      );
    /** su un mobile, k lungo il fianco e far verso il davanti; sulle scrivanie libero c'è solo il bordo di chi ci siede */
    const top = (c: Cover, k: number, y = 0.752, far = 0.29): Spot => ({
      ...edge(c, far, k),
      y,
      yaw: c.yaw,
    });
    const office = shuffle(desks(['uffici']), rnd);
    const boss = must(desks(['direzione'])[0]);
    const guard = must(desks(['guardie'])[0]);
    const booth = must(desks(['sicurezza'])[0]);
    if (office.length < 3) return null;
    const count = f.covers.filter((c) => c.kind === 'conta');
    // un mezzo biglietto di qua dal cancello, uno di là o dal direttore
    const note = [
      top(office[0]!, 0.25),
      count[0] && rnd() < 0.5 ? top(count[0], 0.45, 0.905, 0.3) : top(boss, 0.25),
    ];
    const files = f.covers.filter(
      (c) => c.kind === 'schedario' && roomAt({ rooms }, c.x, c.z)!.id !== 'zona',
    );
    if (files.length < 2) return null;
    const medicazioni = [top(must(files[0]), 0, 1.325, 0), top(office[1]!, 0.23)];

    // telecamere negli angoli: i due corridoi sempre, poi quattro o cinque altre
    const corner = (id: RoomId): Spot => {
      const r = f.roomOf(id);
      let [e, s] = [rnd() < 0.5, rnd() < 0.5];
      // non addosso a una sirena: si va nell'angolo opposto
      const [cx, cz] = [e ? r.x1 : r.x0, r.x1 - r.x0 > 20 ? (r.z0 + r.z1) / 2 : s ? r.z1 : r.z0];
      if (sirene.some((q) => Math.hypot(q.x - cx, q.z - cz) < 1.1)) [e, s] = [!e, !s];
      const dx = e ? -1 : 1,
        dz = s ? -1 : 1;
      const long = r.x1 - r.x0 > 20;
      return {
        x: e ? r.x1 - 0.18 : r.x0 + 0.18,
        y: 3.3,
        z: long ? (r.z0 + r.z1) / 2 : s ? r.z1 - 0.4 : r.z0 + 0.4,
        yaw: long ? (e ? W : E) : Math.atan2(-dz, dx),
      };
    };
    const watched = shuffle<RoomId>(
      [
        'atrio',
        'uffici',
        'direzione',
        'archivio',
        'cassette',
        'conta',
        'disimpegno',
        'retro',
        'sportelli',
      ],
      rnd,
    ).slice(0, 4 + Math.floor(rnd() * 2));
    const telecamere = (['corridoio', 'zona', ...watched] as RoomId[]).map(corner);

    // le guardie: l'operatore ai monitor, il capo, una dietro il cancello, e da due a quattro in giro
    const open = shuffle<RoomId>(
      ['archivio', 'retro', 'bagni', 'direzione', 'uffici', 'guardie'],
      rnd,
    );
    const guards: BankPlan['guards'] = [
      { kind: 'vecchio', loop: ['sicurezza'], post },
      { kind: 'capo', loop: ['guardie', 'corridoio', 'direzione', 'uffici'] },
      { kind: 'giovane', loop: ['zona', 'cassette', 'conta', 'disimpegno'] },
      { kind: 'giovane', loop: ['atrio', 'sportelli', 'corridoio', open[0]!] },
      { kind: 'vecchio', loop: ['corridoio', 'uffici', open[1]!, 'disimpegno'] },
      { kind: 'giovane', loop: ['corridoio', open[2]!, open[3]!, 'sportelli'] },
      { kind: 'giovane', loop: ['corridoio', 'uffici', 'zona', 'direzione'] },
    ];
    guards.length = 5 + Math.floor(rnd() * 3);

    return {
      rooms,
      doors,
      covers: f.covers,
      decor: f.decor,
      blocks: f.blocks,
      quadro,
      note,
      chiavi: top(guard, 0.25),
      tessera: { ...top(boss, -0.3, 0.752, 0.35), yaw: boss.yaw + N },
      telefono: top(office[2]!, 0.28),
      leve,
      raggi,
      cassoni: cassoni.map((c) => ({ x: c.x, y: 0, z: c.z, yaw: c.yaw })),
      cassette: forzare,
      monitor: front({ ...monitor, y: 0.9 }, 0.64),
      tastierino,
      trapani,
      telecamere,
      piles,
      teca,
      medicazioni,
      munizioni: top(booth, 0.22),
      sirene,
      guards,
      ...buildWalls(rooms, doors),
    };
  } catch {
    return null;
  }
}
/** un punto sul davanti di un mobile, spostato di k lungo il fianco */
const edge = (c: Cover, far: number, k: number) => ({
  x: c.x + Math.cos(c.yaw) * far + Math.sin(c.yaw) * k,
  z: c.z - Math.sin(c.yaw) * far + Math.cos(c.yaw) * k,
});

/** a tutto quello che serve si arriva a piedi, e da lì lo si tocca */
export function bankTrouble(plan: BankPlan): string | null {
  const doors = ['banco', 'cancello', ...DRILL_DOORS];
  const from = bankClear(plan, doorOf(plan, 'strada'));
  const spots: [string, Spot | BankDoorway, number][] = [
    ['quadro', plan.quadro, 1.9],
    ['chiavi', plan.chiavi, 1.9],
    ['tessera', plan.tessera, 1.9],
    ['telefono', plan.telefono, 1.9],
    ['monitor', plan.monitor, 1.9],
    ['tastierino', plan.tastierino, 1.9],
    ['munizioni', plan.munizioni, 1.9],
    ['teca', plan.teca, 1.9],
    ['retro', doorOf(plan, 'retro'), 1.9],
    ...DRILL_DOORS.map((d): [string, Spot, number] => [`trapano ${d}`, plan.trapani[d], 1.2]),
    ...plan.note.map((s, i): [string, Spot, number] => [`biglietto ${i}`, s, 1.9]),
    ...plan.leve.map((s, i): [string, Spot, number] => [`leva ${i}`, s, 1.9]),
    ...plan.cassoni.map((s, i): [string, Spot, number] => [`cassone ${i}`, s, 1.9]),
    ...plan.cassette.map((s, i): [string, Spot, number] => [`cassetta ${i}`, s, 1.9]),
    ...plan.piles.map((s, i): [string, Spot, number] => [`pila ${i}`, s, 1.9]),
    ...plan.medicazioni.map((s, i): [string, Spot, number] => [`medicazione ${i}`, s, 1.9]),
  ];
  for (const [name, s, reach] of spots) {
    const to = bankClear(plan, s);
    if (Math.hypot(to.x - s.x, to.z - s.z) > reach) return `${name}: troppo stretto`;
    if (!bankRoute(plan, doors, from, to)) return `${name}: non ci si arriva`;
  }
  for (const r of plan.rooms)
    if (
      !bankRoute(plan, doors, from, bankClear(plan, { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }))
    )
      return `${r.id}: chiusa`;
  return null;
}

/** i muri dai bordi delle stanze: ogni linea una volta sola, coi buchi delle porte */
function buildWalls(rooms: BankRoom[], doors: BankDoorway[]) {
  const walls: BankPlan['walls'] = [];
  const lintels: BankPlan['lintels'] = [];
  const lines = new Map<string, [number, number][]>();
  const edge = (axis: 'x' | 'z', at: number, a: number, b: number) => {
    const k = `${axis}:${at}`;
    lines.set(k, [...(lines.get(k) ?? []), [a, b]]);
  };
  for (const r of rooms) {
    edge('x', r.z0, r.x0, r.x1);
    edge('x', r.z1, r.x0, r.x1);
    edge('z', r.x0, r.z0, r.z1);
    edge('z', r.x1, r.z0, r.z1);
  }
  const rect = (axis: 'x' | 'z', at: number, a: number, b: number) =>
    axis === 'x'
      ? { x0: a, x1: b, z0: at - WALL / 2, z1: at + WALL / 2 }
      : { x0: at - WALL / 2, x1: at + WALL / 2, z0: a, z1: b };
  for (const [k, list] of lines) {
    const axis = k[0] as 'x' | 'z';
    const at = Number(k.slice(2));
    const merged: [number, number][] = [];
    for (const [a, b] of [...list].sort((p, q) => p[0] - q[0])) {
      const last = merged[merged.length - 1];
      if (last && a <= last[1] + 1e-6) last[1] = Math.max(last[1], b);
      else merged.push([a, b]);
    }
    const holes = doors
      .filter((d) => d.axis === axis && Math.abs((axis === 'x' ? d.z : d.x) - at) < 1e-6)
      .map((d) => ({ c: axis === 'x' ? d.x : d.z, d }))
      .sort((p, q) => p.c - q.c);
    for (const [a, b] of merged) {
      let from = a - WALL / 2;
      for (const { c, d } of holes) {
        if (c < a || c > b) continue;
        if (c - d.w / 2 > from + 0.01) walls.push(rect(axis, at, from, c - d.w / 2));
        if (d.h < BANK_H) lintels.push({ ...rect(axis, at, c - d.w / 2, c + d.w / 2), y: d.h });
        from = c + d.w / 2;
      }
      if (b + WALL / 2 > from + 0.01) walls.push(rect(axis, at, from, b + WALL / 2));
    }
  }
  return { walls, lintels };
}

const cache = new Map<number, BankPlan>();
/** la banca di questo seme, uguale per server e giocatori */
export function bankPlan(seed: number): BankPlan {
  const had = cache.get(seed);
  if (had) return had;
  for (let k = 0; ; k++) {
    const plan = compose(mulberry32(hashSeed(seed, `banca${k}`)));
    // dopo tanti tentativi va bene anche una con un angolo stretto: non deve mai mancare la banca
    if (!plan || (k < 60 && bankTrouble(plan))) continue;
    cache.set(seed, plan);
    return plan;
  }
}
export const bankWorld = (s: { x: number; y?: number; z: number }): P3 => [
  BANK.x + s.x,
  BANK_Y + (s.y ?? 0),
  BANK.z + s.z,
];
export const bankLocal = (p: readonly number[]): P3 => [
  p[0]! - BANK.x,
  p[1]! - BANK_Y,
  p[2]! - BANK.z,
];
export const roomAt = (plan: { rooms: BankRoom[] }, x: number, z: number) =>
  plan.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) ?? null;
export const roomOf = (plan: BankPlan, id: RoomId) => plan.rooms.find((r) => r.id === id)!;
export const doorOf = (plan: BankPlan, id: DoorId) => plan.doors.find((d) => d.id === id)!;
/** le stanze dove i clienti possono stare, di giorno */
export const PUBLIC_ROOMS: RoomId[] = ['atrio'];

/** il segmento (in pianta) tocca il rettangolo */
function crosses(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  r: { x0: number; x1: number; z0: number; z1: number },
) {
  let t0 = 0,
    t1 = 1;
  for (const [o, d, lo, hi] of [
    [ax, bx - ax, r.x0, r.x1],
    [az, bz - az, r.z0, r.z1],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return false;
      continue;
    }
    const a = (lo - o) / d,
      b = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return false;
  }
  return true;
}
/**
 * si vede da un punto all'altro: muri, porte chiuse (il vetro degli sportelli no) e, se chi è
 * guardato sta più basso, i mobili
 */
export function bankSees(
  plan: BankPlan,
  open: readonly string[],
  a: { x: number; z: number },
  b: { x: number; z: number },
  headY: number,
) {
  for (const w of plan.walls) if (crosses(a.x, a.z, b.x, b.z, w)) return false;
  for (const d of plan.doors) {
    if (d.id === 'passaggio' || d.id === 'cancello' || open.includes(d.id)) continue;
    if (d.id === 'bancone' && headY > 1.1) continue;
    const half = d.w / 2;
    const r =
      d.axis === 'x'
        ? { x0: d.x - half, x1: d.x + half, z0: d.z - 0.1, z1: d.z + 0.1 }
        : { x0: d.x - 0.1, x1: d.x + 0.1, z0: d.z - half, z1: d.z + half };
    if (crosses(a.x, a.z, b.x, b.z, r)) return false;
  }
  for (const c of plan.covers) {
    if (c.h < headY) continue;
    if (Math.abs(a.x - c.x) < c.hx + 0.1 && Math.abs(a.z - c.z) < c.hz + 0.1) continue;
    const r = { x0: c.x - c.hx, x1: c.x + c.hx, z0: c.z - c.hz, z1: c.z + c.hz };
    if (crosses(a.x, a.z, b.x, b.z, r)) return false;
  }
  return true;
}
/** le lastre di vetro degli sportelli, una per sportello: 2 m l'una, da 1,25 a 2,24 m da terra */
export const PANES = 7;
export const paneX = (plan: BankPlan, i: number) => queueX(plan) - PANES + 1 + i * 2;
/**
 * la lastra che un colpo da a a b attraversa (coordinate della banca), o -1. low: non si guarda l'altezza (le guardie
 * mirano a persone, non a un punto)
 */
export function paneHit(plan: BankPlan, a: P3, b: P3, low = false) {
  const { z } = plan.doors.find((d) => d.id === 'bancone')!;
  const t = (z - a[2]) / (b[2] - a[2]);
  if (!(t > 0 && t < 1)) return -1;
  const y = a[1] + (b[1] - a[1]) * t;
  if (!low && (y < 1.25 || y > 2.24)) return -1;
  const i = Math.floor((a[0] + (b[0] - a[0]) * t - queueX(plan) + PANES) / 2);
  return i >= 0 && i < PANES ? i : -1;
}
type XZ = { x: number; z: number };
/** la fila davanti agli sportelli sta in mezzo al bancone */
const queueX = (plan: BankPlan) => plan.doors.find((d) => d.id === 'bancone')!.x;
/** quanto stanno larghe le guardie dai mobili (m) */
const BERTH = 0.38;
/** quello che si aggira camminando: mobili, pile d'oro, teca e i cordoni della fila, allargati di quanto è larga una guardia */
const solids = (plan: BankPlan) =>
  [
    ...plan.covers,
    ...[...plan.piles, plan.teca].map((p) => ({ x: p.x, z: p.z, hx: 0.5, hz: 0.5 })),
    ...[-1.2, 1.2].map((x) => ({ x: queueX(plan) + x, z: 15.5, hx: 0.1, hz: 1 })),
    ...plan.blocks.map((b) => ({
      x: (b.x0 + b.x1) / 2,
      z: (b.z0 + b.z1) / 2,
      hx: (b.x1 - b.x0) / 2 - 0.1,
      hz: (b.z1 - b.z0) / 2 - 0.1,
    })),
  ].map((c) => ({
    x0: c.x - c.hx - BERTH,
    x1: c.x + c.hx + BERTH,
    z0: c.z - c.hz - BERTH,
    z1: c.z + c.hz + BERTH,
  }));
const within = (p: XZ, r: { x0: number; x1: number; z0: number; z1: number }) =>
  p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

/** il punto libero più vicino a uno qualsiasi: dentro la stanza, lontano dai muri e fuori dai mobili */
export function bankClear(plan: BankPlan, p: XZ): XZ {
  const r = roomAt(plan, p.x, p.z);
  if (!r) return p;
  const wall = 0.55;
  const fit = (q: XZ) => ({
    x: Math.max(r.x0 + wall, Math.min(r.x1 - wall, q.x)),
    z: Math.max(r.z0 + wall, Math.min(r.z1 - wall, q.z)),
  });
  const all = solidsOf(plan);
  const free = (q: XZ) => !all.some((s) => within(q, s));
  const at = fit(p);
  if (free(at)) return at;
  for (let d = 0.25; d < 5; d += 0.25)
    for (let k = 0; k < 16; k++) {
      const q = {
        x: at.x + Math.cos((k * Math.PI) / 8) * d,
        z: at.z + Math.sin((k * Math.PI) / 8) * d,
      };
      const f = fit(q);
      if (f.x === q.x && f.z === q.z && free(q)) return q;
    }
  return at;
}

/** ci si può stare in piedi: né nei muri, né nelle porte chiuse, né nei mobili */
export function bankFree(plan: BankPlan, open: readonly string[], p: XZ, r = 0.3) {
  if (Math.abs(p.x) > BANK_HX || Math.abs(p.z) > BANK_HZ) return false;
  for (const w of plan.walls)
    if (p.x > w.x0 - r && p.x < w.x1 + r && p.z > w.z0 - r && p.z < w.z1 + r) return false;
  for (const d of plan.doors) {
    if (d.id === 'passaggio' || (d.id !== 'bancone' && open.includes(d.id))) continue;
    const [hx, hz] = d.axis === 'x' ? [d.w / 2, 0.15] : [0.15, d.w / 2];
    if (Math.abs(p.x - d.x) < hx + r && Math.abs(p.z - d.z) < hz + r) return false;
  }
  return !solidsOf(plan).some((s) => within(p, s));
}
const solidCache = new Map<BankPlan, ReturnType<typeof solids>>();
const solidsOf = (plan: BankPlan) => {
  let s = solidCache.get(plan);
  if (!s) solidCache.set(plan, (s = solids(plan)));
  return s;
};

/** da un punto a un altro della stessa stanza girando attorno ai mobili: la strada più corta fra i loro spigoli */
function around(plan: BankPlan, a: XZ, b: XZ): XZ[] {
  const room = roomAt(plan, a.x, a.z);
  if (!room || roomAt(plan, b.x, b.z) !== room) return [b];
  // un mobile che contiene già la partenza o l'arrivo non conta: se no non se ne esce
  const all = solidsOf(plan).filter((s) => hits(s, room) && !within(a, s) && !within(b, s));
  const open = (p: XZ, q: XZ) => !all.some((s) => crosses(p.x, p.z, q.x, q.z, s));
  if (open(a, b)) return [b];
  const e = 0.03;
  const nodes: XZ[] = [a, b];
  for (const s of all)
    for (const x of [s.x0 - e, s.x1 + e])
      for (const z of [s.z0 - e, s.z1 + e]) {
        const inside =
          x > room.x0 + 0.4 && x < room.x1 - 0.4 && z > room.z0 + 0.4 && z < room.z1 - 0.4;
        if (inside && !all.some((q) => within({ x, z }, q))) nodes.push({ x, z });
      }
  const best = nodes.map((_, i) => (i ? Infinity : 0));
  const from = nodes.map(() => -1);
  const done = new Set<number>();
  for (;;) {
    let i = -1;
    best.forEach((v, k) => {
      if (!done.has(k) && v < (i < 0 ? Infinity : best[i]!)) i = k;
    });
    if (i < 0) return [b];
    if (i === 1) break;
    done.add(i);
    nodes.forEach((q, k) => {
      const p = nodes[i]!;
      const v = best[i]! + Math.hypot(q.x - p.x, q.z - p.z);
      if (done.has(k) || v >= best[k]! || !open(p, q)) return;
      best[k] = v;
      from[k] = i;
    });
  }
  const way: XZ[] = [];
  for (let i = 1; i > 0; i = from[i]!) way.unshift(nodes[i]!);
  return way;
}

/** la strada a piedi da un punto a un altro, di porta in porta e attorno ai mobili; null se non ci si arriva */
export function bankRoute(
  plan: BankPlan,
  open: readonly string[],
  from: { x: number; z: number },
  to: { x: number; z: number },
  /** la porta da cui non passare: chi aggira cerca un'altra strada */
  avoid?: BankDoorway,
): { x: number; z: number }[] | null {
  const a = roomAt(plan, from.x, from.z)?.id,
    b = roomAt(plan, to.x, to.z)?.id;
  if (!a || !b) return null;
  const came = new Map<RoomId, { room: RoomId; door: BankDoorway } | null>([[a, null]]);
  const queue: RoomId[] = [a];
  while (queue.length && !came.has(b)) {
    const r = queue.shift()!;
    for (const d of plan.doors) {
      if (
        !d.b ||
        d === avoid ||
        d.id === 'bancone' ||
        (d.id !== 'passaggio' && !open.includes(d.id))
      )
        continue;
      const next = d.a === r ? d.b : d.b === r ? d.a : null;
      if (!next || came.has(next)) continue;
      came.set(next, { room: r, door: d });
      queue.push(next);
    }
  }
  if (!came.has(b)) return null;
  const pts: { x: number; z: number }[] = [{ x: to.x, z: to.z }];
  for (let at = came.get(b); at; at = came.get(at.room)) {
    const { door: d, room } = at;
    // un passo prima e uno dopo la soglia, dalla parte giusta
    const r = roomOf(plan, room);
    const side =
      d.axis === 'x' ? Math.sign((r.z0 + r.z1) / 2 - d.z) : Math.sign((r.x0 + r.x1) / 2 - d.x);
    const step = (s: number) =>
      d.axis === 'x' ? { x: d.x, z: d.z + s * 0.8 } : { x: d.x + s * 0.8, z: d.z };
    pts.unshift(step(side), step(-side));
  }
  let at: XZ = from;
  return pts.flatMap((p) => {
    const leg = around(plan, at, p);
    at = p;
    return leg;
  });
}
