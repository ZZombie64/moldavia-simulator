import { hashSeed, mulberry32 } from './rng';
import type { ItemKind, SecretKind } from './items';
import type { Vec3 } from './index';

// I posti di Navi che si aprono (Phil, 23 dicembre): municipio, chiesa e mercato. Di giorno ci si entra e c'è gente; di
// notte la porta è chiusa e si scassina, dentro c'è la roba e un custode che sonnecchia e si sveglia a turni, come la
// portinaia (client/src/game/porters.ts): se da sveglio ti vede, il custode del municipio telefona, il prete suona la
// campana, il guardiano del mercato fischia, e dopo qualche secondo parte la chiamata alla milizia (room.porter).
// Le coordinate sono quelle del modello: davanti +x, y sopra il terreno; placeWorld le porta nel mondo.

export type PlaceId = 'municipio' | 'chiesa' | 'mercato';
type P3 = [number, number, number];

export interface Place {
  x: number;
  z: number;
  yaw: number;
  /** mezze misure di dentro */
  hx: number;
  hz: number;
  floor: number;
  /** la porta che di notte è chiusa: centro, quanto è larga, da che parte sta chi la scassina */
  door: { at: [number, number]; w: number; out: [number, number]; lock: 1 | 2 };
  /** il custode: numero da portinaia, dove siede e verso dove guarda (coordinate del modello) */
  keeper: { bi: number; seat: [number, number]; look: [number, number] };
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
};
export const PLACE_IDS = Object.keys(PLACES) as PlaceId[];
export const isPlace = (id: string): id is PlaceId => Object.hasOwn(PLACES, id);
export const placeOfKeeper = (bi: number) =>
  PLACE_IDS.find((id) => PLACES[id].keeper.bi === bi) ?? null;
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
/** chi sta qui può scassinare la porta: vicino, e dalla parte di fuori */
export function atPlaceDoor(id: PlaceId, x: number, z: number, reach = PLACE_REACH) {
  const { at, out } = PLACES[id].door;
  const [lx, lz] = placeLocal(id, x, z);
  const [dx, dz] = [lx - at[0], lz - at[1]];
  return Math.hypot(dx, dz) < reach && dx * out[0] + dz * out[1] > 0;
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
  /** si prende anche con la porta chiusa (sotto i teloni del mercato) */
  yard?: boolean;
}

type Row = [ItemKind, P3, number];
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
};
/** in cassaforte, dal municipio */
const SAFE: ItemKind[] = ['cassettaSoldi', 'banconote'];

/** la roba di un posto stanotte, uguale per tutti dal seed */
export function placeLoot(seed: number, place: PlaceId): PlaceLoot[] {
  const r = mulberry32(hashSeed(seed, `navi/${place}`));
  const out: PlaceLoot[] = [];
  const add = ([kind, at, yaw]: Row, more: Partial<PlaceLoot> = {}) =>
    out.push({ id: `${place}:${out.length}`, kind, at, yaw, spot: 0, ...more });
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
