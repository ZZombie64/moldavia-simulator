import { hashSeed, mulberry32 } from './rng';
import type { ItemKind, SecretKind } from './items';
import type { Vec3 } from './index';

// I posti di Navi che si aprono (Phil, 23 dicembre): municipio, chiesa e mercato. Di giorno ci si entra e c'è gente; di
// notte la porta è chiusa e si scassina, dentro c'è la roba e un custode che sonnecchia e si sveglia a turni, come la
// portinaia (client/src/game/porters.ts): se da sveglio ti vede, il custode del municipio telefona, il prete suona la
// campana, il guardiano del mercato fischia, e dopo qualche secondo parte la chiamata alla milizia (room.porter).
// Le coordinate sono quelle del modello: davanti +x, y sopra il terreno; placeWorld le porta nel mondo.

// Le navi e la torre del porto (docs/porto.md) sono posti come gli altri: la quota è quella dell'acqua, i mobili stanno nei
// modelli (blender/navi/flotta.py: se si spostano lì, la roba va spostata qui), e su chiatta e crociera al posto del custode
// seduto c'è chi fa il giro (harbour.ts).

export type PlaceId =
  | 'municipio'
  | 'chiesa'
  | 'mercato'
  | 'rimorchiatore'
  | 'chiatta'
  | 'battello'
  | 'crociera'
  | 'pontone'
  | 'torre';
type P3 = [number, number, number];

interface PlaceDoor {
  at: [number, number];
  w: number;
  out: [number, number];
}

export interface Place {
  x: number;
  z: number;
  yaw: number;
  /** la quota dell'origine, se non è quella del terreno (le navi stanno sull'acqua) */
  y?: number;
  /** mezze misure di dentro */
  hx: number;
  hz: number;
  floor: number;
  /** la porta che di notte è chiusa: centro, quanto è larga, da che parte sta chi la scassina */
  door?: PlaceDoor & {
    lock: 1 | 2;
    /** le altre porte dello stesso posto: si scassina quella che si vuole, e si aprono insieme */
    also?: PlaceDoor[];
    /** chiusa anche di giorno */
    shut?: boolean;
  };
  /** il custode: numero da portinaia, dove siede e verso dove guarda (coordinate del modello) */
  keeper?: { bi: number; seat: [number, number]; look: [number, number] };
  /** la cassaforte, se c'è */
  safe?: { at: P3; yaw: number };
}

export const PLACES: Record<PlaceId, Place> = {
  municipio: {
    x: 372,
    z: -78.5,
    yaw: -Math.PI / 2,
    hx: 7,
    hz: 18,
    floor: 0.9,
    door: { at: [7, 0], w: 2.2, out: [1, 0], lock: 2 },
    keeper: { bi: 190, seat: [-4.7, 0], look: [1, 0] },
    safe: { at: [-6.42, 0.9, 16.6], yaw: 0 },
  },
  chiesa: {
    x: 457,
    z: 241,
    yaw: Math.PI,
    hx: 8.4,
    hz: 4.2,
    floor: 0.3,
    door: { at: [8.4, 0], w: 1.4, out: [1, 0], lock: 1 },
    keeper: { bi: 191, seat: [-2.7, 3.1], look: [1, -0.25] },
  },
  mercato: {
    x: 453,
    z: -78,
    yaw: -Math.PI / 2,
    hx: 8,
    hz: 12,
    floor: 0.12,
    // la baracca della cassa, nell'angolo in fondo
    door: { at: [-5.6, 7.2], w: 0.95, out: [0, -1], lock: 1 },
    keeper: { bi: 192, seat: [-2.4, 6], look: [-1, 0] },
  },
  // le navi: la prua a nord, il lato +z al molo (client/src/world/navi/layout.ts, SHIPS)
  rimorchiatore: { x: 296.9, z: -117, yaw: Math.PI / 2, y: -1.2, hx: 7, hz: 2.5, floor: 1.6 },
  chiatta: {
    x: 295.9,
    z: -92,
    yaw: Math.PI / 2,
    y: -1.2,
    hx: 13,
    hz: 3.5,
    floor: 1.4,
    // la casetta di poppa
    door: { at: [-8.4, 0], w: 0.8, out: [1, 0], lock: 1, shut: true },
  },
  // il battello dei passeggeri: il salone, da poppa sotto gli occhi del custode o da prua alle sue spalle
  battello: {
    x: 296.15,
    z: -143,
    yaw: Math.PI / 2,
    y: -1.2,
    hx: 14,
    hz: 3.25,
    floor: 1.2,
    door: {
      at: [-9.4, 0],
      w: 1.2,
      out: [-1, 0],
      lock: 1,
      also: [{ at: [8.2, 0], w: 1.2, out: [1, 0] }],
      shut: true,
    },
    keeper: { bi: 199, seat: [4.5, -0.2], look: [-1, 0] },
  },
  // la baracca dei pescatori
  pontone: {
    x: 295.4,
    z: -224,
    yaw: Math.PI / 2,
    y: -1.2,
    hx: 6,
    hz: 4,
    floor: 1.25,
    door: { at: [-1.2, -1.8], w: 0.8, out: [1, 0], lock: 1, shut: true },
  },
  crociera: {
    x: 294.4,
    z: -187,
    yaw: Math.PI / 2,
    y: -1.2,
    hx: 25,
    hz: 5,
    floor: 2,
    // il corridoio delle cabine: da poppa, da prua, o dalla cambusa sul fianco del lago
    door: {
      at: [-18, 0],
      w: 1.2,
      out: [-1, 0],
      lock: 1,
      also: [
        { at: [16, 0], w: 1.2, out: [1, 0] },
        { at: [-3, -4.1], w: 1.2, out: [0, -1] },
      ],
      shut: true,
    },
    // nell'ufficio del commissario di bordo
    safe: { at: [-4.6, 2, 3.45], yaw: 0 },
  },
  // l'ufficio del capitano, ai piedi della torre
  torre: {
    x: 309,
    z: -229,
    yaw: 0,
    hx: 2.5,
    hz: 2.5,
    floor: 0,
    door: { at: [2.5, 0], w: 1, out: [1, 0], lock: 2, shut: true },
    keeper: { bi: 198, seat: [0.5, -0.45], look: [1, 0.25] },
    safe: { at: [-1.95, 0, -1.6], yaw: 0 },
  },
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const isPlace = (id: string): id is PlaceId => Object.hasOwn(PLACES, id);
export const placeOfKeeper = (bi: number) =>
  PLACE_IDS.find((id) => PLACES[id].keeper?.bi === bi) ?? null;
/** da quanto vicino alla porta o alla cassaforte (m) */
export const PLACE_REACH = 2.4;

/** dal modello al mondo (in piano) */
export function placeWorld(id: PlaceId, lx: number, lz: number): [number, number] {
  const p = PLACES[id];
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  return [p.x + lx * c + lz * s, p.z - lx * s + lz * c];
}
/** dal mondo al modello (in piano) */
export function placeLocal(id: PlaceId, x: number, z: number): [number, number] {
  const p = PLACES[id];
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw);
  const [dx, dz] = [x - p.x, z - p.z];
  return [dx * c - dz * s, dx * s + dz * c];
}
/** il posto in cui sta un punto, o null */
export function placeAt(x: number, z: number): PlaceId | null {
  return (
    PLACE_IDS.find((id) => {
      const [lx, lz] = placeLocal(id, x, z);
      return Math.abs(lx) < PLACES[id].hx && Math.abs(lz) < PLACES[id].hz;
    }) ?? null
  );
}
/** le porte di un posto: nessuna, una, o tutte quelle che si aprono insieme */
export function placeDoors(id: PlaceId): PlaceDoor[] {
  const { door } = PLACES[id];
  return door ? [door, ...(door.also ?? [])] : [];
}
/** chi sta qui può scassinare la porta: vicino, e dalla parte di fuori */
export function atPlaceDoor(id: PlaceId, x: number, z: number, reach = PLACE_REACH) {
  const [lx, lz] = placeLocal(id, x, z);
  return placeDoors(id).some(({ at, out }) => {
    const [dx, dz] = [lx - at[0], lz - at[1]];
    return Math.hypot(dx, dz) < reach && dx * out[0] + dz * out[1] > 0;
  });
}
export function atPlaceSafe(id: PlaceId, x: number, z: number, reach = PLACE_REACH) {
  const safe = PLACES[id].safe;
  if (!safe) return false;
  const [lx, lz] = placeLocal(id, x, z);
  return Math.hypot(lx - safe.at[0], lz - safe.at[2]) < reach;
}

/** la porta (anche delle rimesse delle villette, annexes.ts), la cassaforte, il calendario del funzionario */
export type PlaceAct = 'porta' | 'cassa' | 'combinazione';

export interface PlaceLoot {
  id: string;
  kind: ItemKind;
  /** coordinate del modello; la roba nella cassaforte prende il posto da lì */
  at: P3;
  yaw: number;
  /** chiusa in cassaforte: 0 o 1 il ripiano */
  secret?: SecretKind;
  spot: number;
  /** si prende anche con la porta chiusa (sotto i teloni del mercato, in stiva, in plancia) */
  yard?: boolean;
}

/** l'ultimo: all'aperto, si prende senza aprire niente */
type Row = [ItemKind, P3, number, 'fuori'?];
/** la roba che c'è sempre, e quella che cambia di notte in notte [proposta] */
const ALWAYS: Record<PlaceId, Row[]> = {
  municipio: [
    ['timbri', [-3.7, 1.704, 14.6], Math.PI / 2],
    ['macchinaScrivere', [-1.9, 1.67, 8.9], 0],
    ['telefono', [-4.05, 1.68, 1.1], Math.PI / 2],
  ],
  chiesa: [
    ['calice', [-5.3, 1.33, 0.3], 0],
    ['candeliere', [-5.25, 1.33, -0.45], Math.PI / 2],
    ['candeliere', [-5.25, 1.33, 0.55], Math.PI / 2],
    ['icona', [-1.95, 1.06, -3.55], 0],
  ],
  mercato: [['cassettaSoldi', [-6.95, 0.91, 9.75], Math.PI]],
  // nella timoneria
  rimorchiatore: [
    ['timone', [1.18, 4.25, 0], 0, 'fuori'],
    ['bussola', [0.1, 3.7, 1.05], 0, 'fuori'],
  ],
  // il contrabbando sotto il telone, a prua della stiva; nella casetta la busta del marinaio, sul letto
  chiatta: [
    ['cassaSigarette', [7.1, 0.06, -1.6], 0.1, 'fuori'],
    ['cassaSigarette', [4.3, 0.06, 1.7], -0.2, 'fuori'],
    ['cassaVodka', [6.9, 0.155, 1], 0, 'fuori'],
    ['caviale', [-11.05, 2.14, 1.85], 0],
    ['bustaPaga', [-11.9, 2.02, -1.95], 0.4],
  ],
  // la cassa del bar; in timoneria la ruota
  battello: [
    ['cassettaSoldi', [5.3, 2.25, -1.75], Math.PI],
    ['timone', [6.68, 4.15, 0], 0, 'fuori'],
  ],
  pontone: [['tanicaAlcol', [-4.75, 2.12, -1.3], 0.3]],
  // in plancia
  crociera: [
    ['timone', [10.28, 7.37, 0], 0, 'fuori'],
    ['bussola', [9, 6.82, -1.6], 0, 'fuori'],
  ],
  torre: [
    ['binocolo', [0.9, 0.76, -1.2], 0.4],
    ['cognac', [0.85, 0.76, -1.75], 0],
  ],
};
const SOMETIMES: Record<PlaceId, { n: number; from: Row[]; yard?: boolean }> = {
  municipio: {
    n: 3,
    from: [
      ['cognac', [-3.65, 1.704, 13.95], 0],
      ['orologio', [-4.1, 1.704, 14.65], 0.4],
      ['samovar', [-0.2, 1.65, -11.6], 0],
      ['medaglie', [0.2, 1.65, -13.2], 0],
      ['radio', [-1.9, 1.67, 7.1], 0],
      ['macchinaFoto', [-0.1, 1.65, -9.4], 0],
    ],
  },
  chiesa: {
    n: 2,
    from: [
      ['banconote', [3.58, 1.17, -3.1], 0.3],
      ['icona', [-1.25, 1.06, -3.55], 0],
      ['collana', [-1.6, 1.06, -3.35], 0],
      ['cognac', [-6.4, 0.3, 2.9], 0],
    ],
  },
  mercato: {
    n: 4,
    yard: true,
    from: [
      ['caviale', [5.2, 1.01, 3.3], 0],
      ['salameCasa', [0, 1.01, 9.6], 0],
      ['cetriolini', [0, 1.01, -7.6], 0],
      ['vodka', [5.2, 1.01, -7.65], 0],
      ['tritacarne', [-5.4, 1.01, -1.4], 0],
      ['matrioska', [0, 1.01, 3.3], 0],
    ],
  },
  // in cabina, e in coperta la roba da macchinista
  rimorchiatore: {
    n: 2,
    yard: true,
    from: [
      ['vodka', [-1.35, 2.34, 0.95], 0],
      ['radio', [-0.95, 2.34, 1], Math.PI],
      ['generatore', [-5.9, 1.6, 1.2], 0.3],
      ['batteria', [0, 2.02, 1.32], 0],
      ['rame', [3.4, 1.72, 0.3], 0.5],
    ],
  },
  // sul bancone, sulle panche, nella biglietteria
  battello: {
    n: 4,
    from: [
      ['samovar', [5.3, 2.25, 0.45], 0],
      ['radioSovietica', [5.3, 2.25, -0.75], Math.PI],
      ['fisarmonica', [-2.9, 1.65, -1.45], 0.2],
      ['orologio', [-8.6, 2.2, 0.98], 0],
      ['cognac', [7.9, 2.05, -1.1], 0],
      ['matrioska', [7.9, 2.05, -1.7], 0],
      ['macchinaFoto', [0.2, 1.65, 1.4], 0.4],
      ['binocolo', [-5.95, 1.65, -1.3], 0],
    ],
  },
  pontone: {
    n: 3,
    from: [
      ['motoreAuto', [0.9, 1.25, -1.2], 0.2, 'fuori'],
      ['damigiana', [-2.2, 1.25, -0.55], 0],
      ['cassaVodka', [-2.6, 1.25, -3], 0.1],
      ['batteria', [-4.75, 2.12, -0.95], 0],
      ['rame', [-3.7, 1.68, -0.75], 0],
      ['radio', [-4.4, 1.87, -3.05], 0],
    ],
  },
  chiatta: {
    n: 3,
    yard: true,
    from: [
      ['cassaVodka', [3.7, 0.155, -1.5], 0.1],
      ['cassaSigarette', [2.5, 0.06, 0.5], 0],
      ['cassaVodka', [5.6, 0.06, 0.2], -0.1],
      // queste due nella stiva scoperta, sotto gli occhi di chi guarda giù
      ['cassaSigarette', [-3.3, 0.06, 0.1], 0.3],
      ['cassaVodka', [-2.2, 0.06, 1.6], 0],
    ],
  },
  // sulle cuccette, una cabina per una; nell'ufficio e in cambusa; e su, nel salone aperto
  crociera: {
    n: 11,
    from: [
      ['walkman', [-15.4, 2.62, -3.55], 0.3],
      ['orologio', [-15.4, 2.62, 3.55], 0],
      ['macchinaFoto', [-11.4, 2.62, -3.55], 0],
      ['pelliccia', [-11.4, 2.62, 3.55], 0],
      ['banconote', [-7.4, 2.62, -3.55], 0.5],
      ['fisarmonica', [-7.4, 2.62, 3.55], 0],
      ['collana', [0.6, 2.62, -3.55], 0],
      ['timbri', [-2.3, 2.76, 2.4], Math.PI / 2],
      ['macchinaScrivere', [-2.3, 2.76, 3.05], 0],
      ['samovar', [-4.55, 2.9, -2.65], 0],
      ['pentolaPressione', [-4.55, 2.9, -1.6], 0],
      ['radio', [0.6, 2.62, 3.55], Math.PI],
      ['medaglie', [4.6, 2.62, -3.55], 0],
      ['mangianastri', [4.6, 2.62, 3.55], Math.PI],
      ['cognac', [8.6, 2.62, -3.55], 0],
      ['cristalli', [8.6, 2.62, 3.55], 0],
      ['anello', [12.6, 2.62, -3.55], 0],
      ['matrioska', [12.6, 2.62, 3.55], 0],
      ['candeliere', [-14.8, 5.82, 3], 0, 'fuori'],
      ['servizio', [9.6, 5.42, -2.9], 0, 'fuori'],
      ['violino', [8.1, 4.92, 2.8], 0.3, 'fuori'],
      ['radioSovietica', [1.8, 5.18, 2.15], 0, 'fuori'],
    ],
  },
  torre: { n: 0, from: [] },
};
/** in cassaforte: in municipio, dal capitano le mance dei contrabbandieri, sulla crociera l'incasso */
const SAFE: ItemKind[] = ['cassettaSoldi', 'banconote'];

/** la roba di un posto stanotte, uguale per tutti dal seed */
export function placeLoot(seed: number, place: PlaceId): PlaceLoot[] {
  const r = mulberry32(hashSeed(seed, `navi/${place}`));
  const out: PlaceLoot[] = [];
  const add = ([kind, at, yaw, open]: Row, more: Partial<PlaceLoot> = {}) =>
    out.push({
      id: `${place}:${out.length}`,
      kind,
      at,
      yaw,
      spot: 0,
      ...(open ? { yard: true } : {}),
      ...more,
    });
  for (const row of ALWAYS[place]) add(row);
  const some = SOMETIMES[place];
  const from = [...some.from];
  for (let i = 0; i < some.n; i++)
    add(from.splice(Math.floor(r() * from.length), 1)[0]!, some.yard ? { yard: true } : {});
  const safe = PLACES[place].safe;
  if (safe)
    SAFE.forEach((kind, spot) =>
      add([kind, safe.at, safe.yaw + Math.PI / 2], { secret: 'cassaforte', spot }),
    );
  return out;
}

/** il punto del server: chi è lì può fare quella cosa */
export const canPlace = (place: PlaceId, act: PlaceAct, pos: Vec3) =>
  act !== 'combinazione' &&
  (act === 'porta' ? atPlaceDoor : atPlaceSafe)(place, pos[0], pos[2], PLACE_REACH + 0.4);
