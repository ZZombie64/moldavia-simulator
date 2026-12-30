import * as THREE from 'three';
import {
  CITY_SEED,
  SECRET_KINDS,
  hashSeed,
  mulberry32,
  rollApartment,
  villaId,
  villaKind,
  villaPlan,
  type RoomKind,
  type SecretKind,
  annexId,
  annexKind,
  hasCombo,
  type AnnexKind,
  type VillaCellar,
  type VillaType,
} from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { addLight, movedContext, type BuildContext } from '../context';
import type { StaticBatch } from '../batch';
import type { Building, Side } from '../city/plan';
import type { ApartmentInfo, AptPoint, LootSpot } from './apartment';
import type { Face } from './apartmentPlans';
import { footprint, type Taken } from './furnish';
import { CELLAR_BULBS, wearVilla } from './usura-villa';

// Le villette (docs/design.md, «Le villette»): sette tipi di casa (blender/villette/case.py, nuove.py) aperti, con dentro la
// famiglia, fatti dentro in tre modi (villaShape),
// ognuno sopra una di tre cantine (cantine.py); chi ha cosa lo dice villaKind in shared/items.ts. Per il resto del gioco
// è un appartamento con l'id «a<palazzo>-0-V»: porta, bottino, cassetti, posti chiusi, trappole, telefono, armadio e
// milizia funzionano come nei palazzi. In cantina ci si entra strisciando dalla finestrella sul retro, e dalla botola si
// sale in casa (game/villas.ts).
//
// Coordinate della casa: davanti (la porta) +x, il centro in zero, a terra y = 0; il pavimento di casa è a 0,6.
// `npm run piante` controlla che i mobili non si tocchino e che si passi dappertutto (scripts/controlla-piante.ts).

/** misure della casetta (come in casa.py) */
export const VILLA = {
  /** mezza profondità e mezza lunghezza, fuori dai muri */
  dx: 4,
  dz: 5,
  /** il pavimento di casa e quello della cantina */
  floor: 0.6,
  cellar: -2,
  /** quanto intorno alla casa la terra è battuta (e il prato sotto è scavato per la cantina) */
  apron: 3,
};
/** le cantine, dentro i muri (x0, x1, z0, z1): come RECT in blender/villette/cantine.py */
const CELLARS: Record<VillaCellar, readonly [number, number, number, number]> = {
  terra: [-3.7, -0.3, -4.7, -0.8],
  volta: [-3.7, -0.3, -4.7, 3.6],
  distilleria: [-3.7, 3.7, -4.7, -0.8],
};
/** quanto è grande la cantina di una villetta: lì sotto il prato non ci deve essere (terrain.ts, navi.ts) */
export const cellarRect = (b: Building) => CELLARS[villaKind(villaId(b.bi)).cellar];
const F = VILLA.floor;
/** la catena del cane in cortile (m) [proposta] */
const CHAIN = 2.6;
const CEIL = 3.15;
/**
 * La casa con la soffitta abitata (blender/villette/soffitta.py): il pavimento di sopra, la scala nella stanza dietro a
 * +z (dal piede x0 alla cima x1, lungo il muro), la cima del tetto
 */
const UP = 3.3;
const STAIRS = { x0: -2.9, x1: 0.3, z0: 3.7, z1: 4.7, z: 4.2 };
const ROOF = 7.6;
/** il modello di ogni tipo di casa */
export const HOUSE_MODEL: Record<VillaType, string> = {
  casetta: 'casetta',
  soffitta: 'casa-soffitta',
  portico: 'casa-portico',
  funzionario: 'casa-funzionario',
  vignaiolo: 'casa-vignaiolo',
  meccanico: 'casa-meccanico',
  cantiere: 'casa-cantiere',
};
/** com'è fatta dentro: la scala a due rampe, la scala dritta con le camere di sopra, la cucina grande a un piano solo */
export const villaShape = (t: VillaType) =>
  t === 'soffitta' || t === 'funzionario'
    ? 'soffitta'
    : t === 'portico' || t === 'vignaiolo'
      ? 'portico'
      : 'casetta';
/** la rimessa delle case nuove (shared/src/annexes.ts): la porta, in fondo al passaggio della macchina a +z */
const ANNEX = { x: -5.3, z: 6.8 };
/** il muro di cinta del funzionario: fin dove arriva dietro, e dov'è appoggiata la scala */
const WALL = { back: -11.4, ladder: -3 };
/** la scala della casetta (SC in case.py): due rampe attorno a zm, dal piede x1 al pianerottolo oltre xm, e su */
const TURN = { xm: -2.75, x1: -1.25, z0: -0.64, zm: 0.46, z1: 1.6, mid: 1.95 };
/** il tramezzo della stanza dietro a +z della casetta, spostato dal vano della scala (per x < −1,15) */
const NOTCH = 1.72;

/**
 * La festa di nozze (docs/design.md, «Le villette», colpo 2), nelle coordinate della casa: il cortile davanti è
 * stretto (dal portichetto allo steccato, a x = 8, ci sono due metri), e come nei paesi il tendone si monta sul prato
 * davanti al cancello (x 8,3–13,9; il cancello è a z ±1). Due tavolate lungo lo steccato con in mezzo il passaggio
 * dal cancello; a z + la tavola degli sposi coi padrini e le buste del regalo; davanti, il cerchio del ballo e la
 * banda. Lo monta game/party.ts, solo la notte della festa (partyVilla in shared/items.ts)
 */
export const PARTY = {
  /** il tendone (10 × 8, girato: i 10 lungo lo steccato, gli 8 schiacciati a 5,6) */
  tent: { x: 11.1, z: 0, depth: 0.7 },
  /** le due tavolate (4 m, girate lungo z); la seconda è quella degli sposi */
  tables: [
    { x: 9.35, z: -3.0 },
    { x: 9.35, z: 3.0 },
  ],
  /** il piano della tavolata, sopra la terra */
  top: 0.77,
  /** le buste, sulla tavola degli sposi in fondo, e il maiale arrosto sull'altra */
  gift: { x: 9.35, z: 4.55 },
  pig: { x: 9.35, z: -3.0 },
  /** le casse di vino, in fondo al tendone dietro la banda */
  wine: [
    { x: 11.0, z: 4.75 },
    { x: 11.75, z: 4.75 },
  ],
  /** il cerchio del ballo e la banda */
  dance: { x: 12.0, z: -2.0, r: 1.5 },
  band: { x: 12.9, z: 2.2, step: 0.9 },
  /** sotto il tendone: chi c'è quando parte il ballo viene preso per mano (x0, x1, z0, z1) */
  area: [8.2, 14.0, -5.2, 5.2] as const,
};

/** di quanto girare perché +x guardi da quella parte (come SIDE_YAW in city/small.ts) */
const SIDE: Record<Side, number> = { e: 0, n: Math.PI / 2, w: Math.PI, s: -Math.PI / 2 };
/** l'angolo della casa nel mondo (rotation.y): il davanti verso il lato della pianta */
export const villaTurn = (b: Building) => SIDE[b.side] - ((b.yaw ?? 0) * Math.PI) / 180;
/** un punto del mondo nelle coordinate della casa */
export function villaLocal(b: Building, x: number, z: number): [number, number] {
  const t = villaTurn(b);
  const dx = x - b.x,
    dz = z - b.z;
  return [dx * Math.cos(t) - dz * Math.sin(t), dx * Math.sin(t) + dz * Math.cos(t)];
}

/** quello che serve per le cose della villetta che non sono di un appartamento (game/villas.ts) */
export interface VillaInfo {
  apt: string;
  /** da fuori: dove si striscia (davanti alla finestrella) e dove si arriva in cantina */
  windowOut: THREE.Vector3;
  windowIn: THREE.Vector3;
  /** la botola: il coperchio, dove si arriva sopra (in cucina, accanto al buco) e sotto (in cantina) */
  hatch: THREE.Vector3;
  hatchUp: THREE.Vector3;
  hatchDown: THREE.Vector3;
  /** gli altri punti della cantina, in fila dalla botola: per la milizia che ci scende (world/nav.ts) */
  cellarWalk: THREE.Vector3[];
  /** il varco fra le cassette e la scala a pioli, prima della finestrella */
  cellarLane: THREE.Vector3;
  /** il televisore del nonno, e il cane alla catena con la sua cuccia */
  tv: THREE.Vector3;
  tvSet: AptPoint;
  /** dall'ingresso alla strada: dentro, sul portichetto, in cortile, nel cancello, fuori */
  walkIn: THREE.Vector3[];
  dog: THREE.Vector3;
  dogYaw: number;
  /** la cantina, nel mondo: per sapere se uno è sotto */
  inCellar(p: THREE.Vector3): boolean;
  /** dentro casa (piano terra), per sapere se uno è sopra */
  inHouse(p: THREE.Vector3): boolean;
  /** l'abbaino della casa con la soffitta: dove si sta sotto la grondaia e cosa si guarda, dove si arriva di sopra */
  dormer?: {
    out: THREE.Vector3;
    pipe: THREE.Vector3;
    in: THREE.Vector3;
    window: THREE.Vector3;
    /** da dove si sale: la grondaia, o la scala del ponteggio nella casa da finire */
    via: 'grondaia' | 'ponteggio';
  };
  /** il muro di cinta del funzionario: fuori la scala appoggiata, dentro le cassette per riscavalcare */
  wall?: { out: THREE.Vector3; ladder: THREE.Vector3; in: THREE.Vector3; top: THREE.Vector3 };
  /** il calendario del funzionario in cucina, con la combinazione dietro */
  calendar?: THREE.Vector3;
  /** la rimessa (garage, cantina di terra, officina) o il cantiere: `at` porta nel mondo i punti di annexLoot */
  annex?: {
    id: string;
    kind: AnnexKind;
    turn: number;
    at(x: number, y: number, z: number): THREE.Vector3;
    inside(p: { x: number; z: number }): boolean;
  };
  /** sulla scala di legno, che scricchiola (mai nella casa col portico: non ce l'ha) */
  onStairs(p: THREE.Vector3): boolean;
  /** l'angolo della casa nel mondo, e un punto della casa (x, z) nel mondo, alla quota di terra (game/party.ts) */
  turn: number;
  world(x: number, z: number): THREE.Vector3;
  /** un punto del mondo nelle coordinate della casa ([x, z]) */
  local(p: THREE.Vector3): [number, number];
}

type Look = Record<'muro' | 'tetto' | 'legno' | 'dentro', RGB>;
const look = (muro: RGB, tetto: RGB, legno: RGB, dentro: RGB): Look => ({
  muro,
  tetto,
  legno,
  dentro,
});
/** i colori di ogni casa: intonaco, tetto, legno di fuori, fascia dipinta dentro (dal numero del palazzo) */
const LOOKS: Look[] = [
  look([0.86, 0.8, 0.62], [0.5, 0.26, 0.18], [0.24, 0.42, 0.58], [0.42, 0.56, 0.5]),
  look([0.9, 0.89, 0.84], [0.44, 0.24, 0.18], [0.2, 0.44, 0.66], [0.45, 0.58, 0.7]),
  look([0.72, 0.82, 0.62], [0.42, 0.4, 0.4], [0.5, 0.3, 0.17], [0.62, 0.56, 0.38]),
  look([0.88, 0.84, 0.74], [0.4, 0.3, 0.24], [0.22, 0.46, 0.36], [0.4, 0.55, 0.42]),
  look([0.62, 0.74, 0.78], [0.44, 0.46, 0.48], [0.62, 0.58, 0.5], [0.5, 0.6, 0.62]),
  look([0.86, 0.68, 0.54], [0.48, 0.24, 0.18], [0.34, 0.24, 0.17], [0.64, 0.5, 0.42]),
  look([0.88, 0.78, 0.5], [0.42, 0.26, 0.2], [0.2, 0.42, 0.4], [0.58, 0.6, 0.44]),
];
/** le case nuove hanno i loro colori: mattoni rossi, calce, mattoni silicati, intonaco fresco */
const LOOK_OF: Partial<Record<VillaType, Look>> = {
  funzionario: look([0.56, 0.27, 0.19], [0.24, 0.36, 0.3], [0.86, 0.85, 0.8], [0.4, 0.46, 0.36]),
  vignaiolo: look([0.92, 0.91, 0.86], [0.6, 0.5, 0.3], [0.2, 0.42, 0.62], [0.5, 0.32, 0.4]),
  meccanico: look([0.78, 0.77, 0.72], [0.5, 0.51, 0.5], [0.3, 0.42, 0.36], [0.4, 0.5, 0.56]),
  cantiere: look([0.74, 0.68, 0.56], [0.5, 0.5, 0.5], [0.5, 0.36, 0.22], [0.6, 0.56, 0.44]),
};
const DIRT: RGB = [0.37, 0.3, 0.22];

/** dove si poggiano i piedi sulla scala della casetta, dal piano di sotto a quello di sopra */
function turnHeight(lx: number, lz: number) {
  const t = THREE.MathUtils.clamp((lx - TURN.xm) / (TURN.x1 - TURN.xm), 0, 1);
  return lz < TURN.zm ? TURN.mid + (F - TURN.mid) * t : TURN.mid + (UP - TURN.mid) * t;
}

/**
 * Costruisce una villetta: la casa, l'arredo, il cortile, e la mette fra gli appartamenti. `outside` è il
 * contesto della città (terra battuta), `inner` quello dei palazzi (plastilina più ferma).
 */
export function buildVilla(
  outside: BuildContext,
  inner: BuildContext,
  b: Building,
  apartments: ApartmentInfo[],
  villas: VillaInfo[],
) {
  const id = villaId(b.bi);
  const turn = villaTurn(b);
  // la pianta (shared/items.ts, villaPlan): l'arredo di una metà della casa si specchia (z → −z) per scambiare le
  // sue due stanze. Vale solo dentro casa e solo dove `rooms` è acceso: muri, botola, cantina e cortile restano
  const plan = villaPlan(id);
  const { type, cellar } = villaKind(id);
  const shape = villaShape(type);
  const attic = shape === 'soffitta';
  const porch = shape === 'portico';
  /** si va di sopra: nella casa con la soffitta abitata, e nella casetta fra le cianfrusaglie */
  const upper = !porch;
  // solo nella casetta le stanze dietro si scambiano: nelle altre la scala o la cucina grande hanno il loro posto
  const back = plan.back && shape === 'casetta';
  // con le camere di sopra non si scambia niente: la scala, i tramezzi e i letti lassù hanno il loro posto
  const front = plan.front && !attic;
  let rooms = false;
  const flips = (x: number) => rooms && Math.abs(x) < VILLA.dx && (x > 0.5 ? front : back);
  const rz = (x: number, z: number) => (flips(x) ? -z : z);
  const ryaw = (x: number, yaw: number) => (flips(x) ? -yaw : yaw);
  /** la quota di terra: qui sotto tutto è sopra o sotto di lei, W e i contesti spostati la aggiungono */
  const Y = b.y ?? 0;
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(b.x, Y, b.z);
  const W = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(place);
  const moved = movedContext(inner, b.x, b.z, turn, Y);
  const ctx = moved.ctx;
  const rnd = mulberry32(hashSeed(CITY_SEED, `${id}/arredo`));
  // gli ingombri dei mobili, nelle coordinate della casa (u = x, v = z): li guarda scripts/controlla-piante.ts
  const furniture: Taken[] = [];
  const FACES: Face[] = ['u+', 'v-', 'u-', 'v+'];
  const take = (id: string, x: number, y: number, z: number, yaw: number, o: AssetOpts) => {
    const q = (yaw / Math.PI) * 2;
    if (Math.abs(q - Math.round(q)) > 0.01) return;
    const face = FACES[((Math.round(q) % 4) + 4) % 4]!;
    const t = footprint(id, x, z, face, o, y);
    const [sx, , sz] = o.stretch ?? [1, 1, 1];
    const [su, sv] = face[0] === 'u' ? [sx, sz] : [sz, sx];
    furniture.push({
      ...t,
      u0: x + (t.u0 - x) * su,
      u1: x + (t.u1 - x) * su,
      v0: z + (t.v0 - z) * sv,
      v1: z + (t.v1 - z) * sv,
      id,
      face,
      at: [x, y, z],
      opts: o,
    });
  };
  const put = (id: string, x: number, y: number, z: number, yaw = 0, o: AssetOpts = {}) => {
    take(id, x, y, rz(x, z), ryaw(x, yaw), o);
    stampAsset(ctx, id, x, y, rz(x, z), ryaw(x, yaw), { rnd, ...o });
  };
  // i mobili che si disegnano a parte (cassetti, culla): qui solo il collisore
  const sink = { add() {}, box() {} } as unknown as StaticBatch;
  const solidOnly: BuildContext = {
    ...ctx,
    clay: sink,
    glow: sink,
    decal: sink,
    detail: undefined,
  };
  const at = (x: number, y: number, z: number, yaw: number): AptPoint => ({
    pos: W(x, y, rz(x, z)),
    yaw: turn + ryaw(x, yaw),
  });

  // ---- la casa: la porta di casa la disegna loot.ts (si apre), qui si lascia fuori
  const colors = LOOK_OF[type] ?? LOOKS[b.bi % LOOKS.length]!;
  stampAsset(ctx, HOUSE_MODEL[type], 0, 0, 0, 0, { rnd, colors, skip: ['porta'] });
  stampAsset(ctx, `cantina-${cellar}`, 0, 0, 0, 0, { rnd });

  const drawers: ApartmentInfo['drawers'] = [];
  const cribs: ApartmentInfo['cribs'] = [];
  const drawer = (id: string, x: number, z: number, yaw: number, o: AssetOpts = {}, y = F) => {
    drawers.push({ id, ...at(x, y, z, yaw), opts: o });
    take(id, x, y, rz(x, z), ryaw(x, yaw), o);
    stampAsset(solidOnly, id, x, y, rz(x, z), ryaw(x, yaw), o);
  };
  const spots: LootSpot[] = [];
  const spot = (x: number, y: number, z: number, kind: LootSpot['kind'], room: RoomKind) =>
    spots.push({ pos: W(x, y, rz(x, z)), kind, yaw: turn + rnd() * 6.28, room });
  const wood: AssetOpts = { colors: { legno: [0.42, 0.27, 0.15] } };
  // i nascondigli dei soldi: si frugano come i cassetti, ma sono piccoli e senza collisore
  const stash = (id: string, x: number, y: number, z: number, yaw: number) =>
    drawers.push({ id, ...at(x, y, z, yaw), opts: {} });

  // Le stanze (dentro i muri): davanti il corridoio fra z ±0,7 con le due porte a x 1,85, e il muro di mezzo a x 0,5. Dietro,
  // nella casetta e nella casa con la soffitta il corridoio continua fino alle porte a x −0,55; nella casa col portico c'è
  // la cucina grande (fino a z 0,96) e dietro la camera. Finestre: davanti (x 3,7) a z ±2,7, dietro (x −3,7) a z −2,8 e
  // 2,7, ai lati (z ±4,7) a x 2 e (a +z) a x −2: davanti alle finestre solo roba bassa.
  const [E, N, WW, S] = [0, Math.PI / 2, Math.PI, -Math.PI / 2]; // il davanti verso +x, −z, −x, +z
  const crib = (x: number, y: number, z: number) => {
    cribs.push({ ...at(x, y, z, 0), opts: {} });
    take('culla', x, y, rz(x, z), 0, {});
    stampAsset(solidOnly, 'culla', x, y, rz(x, z), 0);
  };

  /** la stanza della scala, e di sopra la camera dei genitori (z < −0,3), quella dei figli (x > 1,4), il pianerottolo */
  function furnishAttic() {
    drawer('cassettiera', 0.16, 2.75, WW, wood);
    put('armadio', -2.55, F, 1.12, S, { ...wood, stretch: [1, 1, 0.8] });
    if (type === 'funzionario') {
      // lo studio: la scrivania sotto la finestra
      put('scrivania', -3.34, F, 2.12, E, wood);
    } else put('dondolo', -3.2, F, 2.15, E);
    put('tappeto-corsia', -1.4, F, 2.1, E, { stretch: [0.8, 1, 1.2] });
    spot(-1.6, F + 0.02, 2.4, 'floor', 'corridoio');
    spot(-3.3, F + 0.02, 2.2, 'floor', 'corridoio');
    // i genitori: il letto sotto la finestra di testata, la culla dalla parte della mamma, la cassapanca e il baule
    // (secretsAt) sotto le falde, dove il tetto è basso
    put('letto', 0.6, UP, -3.6, -Math.PI / 2);
    drawer('comodino', -0.82, -4.4, -Math.PI / 2, wood, UP);
    crib(2.15, UP, -3.7);
    put('sedia-vestiti', 1.9, UP, -0.62, N);
    drawer('cassapanca', 3.4, -1.7, Math.PI, wood, UP);
    put('tappeto', -1.9, UP, -2.4, 0);
    spot(-1.9, UP + 0.02, -2.4, 'carpet', 'camera');
    spot(-2.6, UP + 0.02, -4.2, 'floor', 'camera');
    spot(-0.82, UP + 0.575, -4.4, 'surface', 'camera');
    spot(2.3, UP + 0.02, -1.0, 'floor', 'camera');
    // i figli: due letti e la scrivania coi libri di scuola
    put('letto-singolo', 3.2, UP, 3.55, Math.PI / 2);
    put('lettino', 2.0, UP, 3.92, 0);
    drawer('scrivania-bambino', 3.35, 1.0, Math.PI, {}, UP);
    spot(3.2, UP + 0.67, 1.0, 'surface', 'cameretta');
    spot(2.4, UP + 0.02, 2.6, 'floor', 'cameretta');
    spot(3.4, UP + 0.02, 0.1, 'floor', 'cameretta');
    spot(1.9, UP + 0.02, 3.2, 'floor', 'cameretta');
    put('tappeto-corsia', 2.4, UP, 2.0, N, { stretch: [0.8, 1, 1] });
    // il pianerottolo sotto l'abbaino
    put('tappeto-corsia', -1.6, UP, 0.7, E, { stretch: [0.9, 1, 1] });
    put('quadro', 0.6, UP, -0.24, S, { variant: 'paesaggio' });
    spot(-3.2, UP + 0.02, 0.4, 'floor', 'corridoio');
    addLight(ctx, -2.6, UP + 1.6, 2.0, [0.32, 0.38, 0.6], 0.9, 5);
    addLight(ctx, 0, UP + 1.6, -3.4, [0.32, 0.38, 0.6], 0.8, 5);
    addLight(ctx, 2.4, UP + 1.5, 3.4, [0.32, 0.38, 0.6], 0.7, 4);
  }

  /** la soffitta della casetta: il telaio, la roba che non si butta, quello che si mette da parte */
  function furnishLoft() {
    put('telaio', 0.5, UP, -2.9, E);
    put('scatoloni', -2.0, UP, -4.4, S);
    put('scatoloni', -2.68, UP, -4.4, S);
    drawer('valigia', -1.2, -4.52, S, {}, UP);
    put('pila-roba', 2.1, UP, -4.36, S, { variant: 'bassa' });
    drawer('cassapanca', 2.7, 0.5, WW, wood, UP);
    put('materasso', -1.7, UP, 3.6, E);
    put('cesto-panni', -0.4, UP, 4.3, N);
    put('damigiane', 0.6, UP, 4.4, N);
    put('scatoloni', 2.3, UP, 4.3, N);
    put('trecce-appese', -1.3, UP, 4.69, N);
    put('trecce-appese', -1.3, UP, -4.69, S);
    spot(-0.6, UP + 0.02, -1.6, 'floor', 'studio');
    spot(1.4, UP + 0.02, -0.6, 'floor', 'studio');
    spot(0.2, UP + 0.02, 3.2, 'floor', 'studio');
    spot(2.2, UP + 0.02, 3.2, 'floor', 'studio');
    addLight(ctx, 0.4, UP + 1.9, -2.6, [0.32, 0.38, 0.6], 0.8, 5);
    addLight(ctx, 0.2, UP + 1.9, 2.8, [0.32, 0.38, 0.6], 0.8, 5);
  }

  /** il primo piano della casa da finire: i blocchi, il cemento, il materasso del figlio sotto il telo */
  function furnishSite() {
    put('pila-cantiere', -2.9, UP, -3.4, E, { variant: 'blocchi' });
    put('pila-cantiere', 2.3, UP, -3.7, E, { variant: 'cemento' });
    put('materasso', 2.5, UP, 3.7, N);
    drawer('valigia', 0.9, 4.45, N, {}, UP);
    put('sgabello', -2.6, UP, 3.2, E);
    spot(-0.6, UP + 0.02, -1.6, 'floor', 'studio');
    spot(1.4, UP + 0.02, -0.6, 'floor', 'studio');
    spot(0.0, UP + 0.02, 3.2, 'floor', 'studio');
    spot(-1.4, UP + 0.02, 3.9, 'floor', 'studio');
  }

  rooms = true;
  // ---- il soggiorno (x 0,56…3,7, z −4,7…−0,76): il divano sotto la finestra davanti, di fronte il televisore del nonno,
  // la vetrina (secretsAt) e la credenza contro il muro di mezzo, il radiogrammofono sotto la finestra di lato
  // il televisore lo disegna game/villaTv.ts (a una cert'ora le trasmissioni finiscono): qui solo il collisore
  take('televisore-villetta', 0.95, F, rz(0.95, -3.0), ryaw(0.95, E), { variant: 'programma' });
  stampAsset(solidOnly, 'televisore-villetta', 0.95, F, rz(0.95, -3.0), ryaw(0.95, E), {
    variant: 'programma',
  });
  put('divano', 3.29, F, -3.0, WW);
  drawer('credenza', 0.83, -1.85, E, wood);
  put('radiogrammofono', 1.98, F, -4.47, S, wood);
  put('foto-famiglia', 2.95, F, -0.76, N);
  // la casa povera: niente poltrona, niente tappeto, niente lampadario; la ricca ha l'orologio a pendolo nell'angolo
  if (plan.wealth >= 0) {
    put('poltrona', 3.2, F, -1.3, WW);
    put('tappeto', 2.1, F, -2.8, N);
    put('lampadario', 2.1, CEIL, -2.6);
  }
  if (plan.wealth > 0) put('orologio-pendolo', 3.35, F, -4.53, S, wood);
  spot(1.4, F + 0.02, -3.75, 'floor', 'soggiorno');
  spot(2.3, F + 0.02, -1.25, 'floor', 'soggiorno');
  spot(2.68, F + 0.02, -4.35, 'floor', 'soggiorno');
  spot(2.0, F + 0.02, -2.0, 'carpet', 'soggiorno');
  spot(1.7, F + 0.85, -4.45, 'surface', 'soggiorno');

  // ---- la stanza della stufa (x 0,56…3,7, z 0,76…4,7): la stufa e la dote contro il muro di mezzo, il letto della nonna
  // lungo il muro +z col cuscino verso la finestra, sotto la finestra la macchina da cucire, la cassapanca
  drawer('stufa-mattoni', 1.04, 2.6, E);
  put('letto-singolo', 2.69, F, 4.22, WW);
  drawer('comodino', 3.38, 3.45, N, wood);
  drawer('cassapanca', 3.42, 1.45, WW, wood);
  put('macchina-cucire', 3.4, F, 2.62, WW, wood);
  if (plan.wealth >= 0) put('dote', 0.86, F, 3.95, E);
  put('tappeto-corsia', 2.1, F, 3.35, E, { stretch: [0.7, 1, 1] });
  // i nascondigli (catalog/casa/nascondigli.ts): uno strappo ricucito nel materasso, l'icona appesa che copre un
  // buco nel muro (la scatola dei bottoni è sul tavolo della cucina)
  stash('materasso-nonna', 2.3, F, 3.77, N);
  stash('icona-nascondiglio', 0.56, F, 1.4, E);
  put('lampadario', 2.1, CEIL, 2.7);
  spot(2.0, F + 0.02, 1.4, 'floor', 'camera');
  spot(3.38, F + 0.575, 3.45, 'surface', 'camera');
  spot(1.45, F + 0.02, 3.55, 'floor', 'camera');

  // ---- la cucina (x −3,7…0,44, a −z): stufa a legna, mobile, lavello e frigo contro il muro −z, il tavolo con la panca,
  // la dispensa accanto alla porta, la botola della cantina in mezzo (x −2,2…−1,4, z −2,6…−1,8: lì non va niente)
  put('cucina-economica', -3.39, F, -4.22, E);
  drawer('base-cucina', -2.6, -4.41, S, wood);
  put('lavello', -1.66, F, -4.39, S);
  put('frigo', -0.79, F, -4.36, S);
  put('tavolo-cucina', -0.6, F, -3.1, E);
  put('panca-cucina', 0.18, F, -3.1, WW);
  put('sedia', -1.24, F, -3.1, E);
  put('sgabello', -0.15, F, -2.2, E);
  put('mensola-spezie', 0.44, F, -3.1, WW);
  put('calendario-casa', 0.44, F, -2.15, WW);
  put('dispensa', 0.26, F, -1.4, WW, wood);
  put('cassetta-patate', -3.5, F, -2.8, E);
  put('lampadario', -1.6, CEIL, -3.0);
  // la scatola di latta dei bottoni, uno dei nascondigli dei soldi (catalog/casa/nascondigli.ts)
  stash('scatola-bottoni', -0.85, F + 0.77, -3.35, E);
  spot(-0.5, F + 0.77, -2.95, 'surface', 'cucina');
  spot(-2.6, F + 0.855, -4.4, 'surface', 'cucina');
  spot(-2.8, F + 0.02, -3.4, 'floor', 'cucina');
  spot(-0.2, F + 0.02, -1.7, 'floor', 'cucina');
  if (!back) {
    put('trecce-appese', -3.69, F, -1.5, E);
    spot(-3.0, F + 0.02, -1.4, 'floor', 'cucina');
  }
  // la cucina grande della casa col portico: il tavolo della famiglia davanti alla camera
  if (porch) {
    put('tavolo-pranzo', -2.6, F, 0, N, wood);
    for (const x of [-3.0, -2.2]) {
      put('sedia', x, F, -0.62, S);
      put('sedia', x, F, 0.62, N);
    }
    put('quadro', -2.6, F, 0.9, N, { variant: 'natura-morta' });
    put('icona-parete', -3.69, F, 0.35, E);
    spot(-2.4, F + 0.77, 0.1, 'surface', 'cucina');
  }

  // ---- la camera (x −3,7…0,44, a +z): il letto dei genitori con la testiera sotto la finestra, la culla accanto alla
  // mamma, l'armadio contro il muro di mezzo, il comodino, la cassaforte e il baule (secretsAt) contro il muro dietro
  put('lampadario', -1.6, CEIL, 2.7);
  /** dove comincia la camera, dietro: nella casetta a +z c'è il vano della scala */
  const edge = porch ? 1.02 : back ? 0.76 : NOTCH;
  if (attic) furnishAttic();
  else {
    put('letto', -2.05, F, 3.68, N);
    crib(0.13, F, 3.6);
    put('armadio', 0.11, F, 2.15, WW, { ...wood, stretch: [1, 1, 0.65] });
    // la casa ricca: il tappeto appeso al muro di mezzo, sopra la culla
    if (plan.wealth > 0) put('tappeto-parete', 0.44, F, 3.78, WW, { stretch: [1, 1, 0.8] });
    drawer('comodino', 0.13, 4.41, N, wood);
    put('sedia-vestiti', -3.4, F, 4.35, E);
    spot(-1.3, F + 0.02, 2.25, 'floor', 'camera');
    spot(0.13, F + 0.575, 4.41, 'surface', 'camera');
    spot(-0.5, F + 0.02, 3.4, 'floor', 'camera');
  }
  rooms = false;
  if (type === 'cantiere') furnishSite();
  else if (shape === 'casetta') furnishLoft();

  // ---- il corridoio (nella casa col portico l'ingresso): cappotti, specchio, la passatoia
  const hall = porch ? 1.0 : 0.65;
  put('attaccapanni', hall, F, -0.46, S);
  put('specchio-parete', hall, F, 0.64, N);
  put('tappeto-corsia', 1.95, F, 0, E);

  // la botola resta dov'è la cantina (sotto la stanza dietro a −z), qualunque stanza ci sia sopra
  put('botola', -1.8, F, -2.2, 0, { variant: 'chiusa' });
  // la botola chiusa regge: un'asse sopra il buco
  ctx.phys.still(-1.8, F - 0.05, -2.2, 0.42, 0.05, 0.42);

  // ---- la cantina: la stanza delle cose di casa grosse è «officina» (in shared/items.ts lì vanno vino, salame e
  // conserve). Sotto la finestrella le cassette (x < −2,3, z −2,6…−1,9), la scala a pioli a x −1,6…−1,2
  const C = VILLA.cellar;
  const down = (x: number, z: number) => spot(x, C + 0.02, z, 'floor', 'officina');
  if (cellar === 'terra') {
    put('scaffale-cantina', -0.6, C, -2.9, WW);
    put('damigiana', -0.65, C, -4.35, E, { variant: 'vuota' });
    put('cassetta-patate', -3.48, C, -3.4, E);
    put('cassetta-patate', -3.48, C, -4.0, E);
    put('botte', -3.2, C, -1.2, E, { variant: 'piccola' });
    put('trecce-appese', -2.0, C, -4.66, S);
    for (const [x, z] of [
      [-2.9, -4.3],
      [-2.2, -4.35],
      [-1.4, -4.3],
      [-1.2, -1.35],
      [-2.2, -1.2],
      [-1.2, -3.6],
    ] as const)
      down(x, z);
  } else if (cellar === 'volta') {
    for (const z of [-0.6, 0.6, 1.8]) put('botte', -0.96, C, z, WW);
    put('portabottiglie', -3.48, C, -0.2, E);
    put('portabottiglie', -3.48, C, 1.2, E);
    put('scaffale-cantina', -3.43, C, -3.88, E);
    put('torchio', -1.0, C, -3.95, WW);
    put('damigiana', -3.35, C, 2.4, E, { variant: 'vuota' });
    put('botte', -0.9, C, 3.05, WW, { variant: 'piccola' });
    for (const [x, z] of [
      [-2.7, -4.4],
      [-2.0, -4.35],
      [-2.6, -1.3],
      [-2.0, 0.6],
      [-2.7, 2.0],
      [-2.0, 3.0],
      [-3.0, 3.1],
      [-1.9, 1.8],
    ] as const)
      down(x, z);
  } else {
    put('scaffale-cantina', -0.4, C, -3.9, WW);
    put('cassetta-patate', -3.48, C, -3.4, E);
    put('damigiana', -3.35, C, -4.3, E, { variant: 'vuota' });
    put('botte', -3.2, C, -1.2, E, { variant: 'piccola' });
    put('alambicco', 3.05, C, -3.55, WW);
    put('scaffale-conserve', 0.32, C, -3.9, E);
    put('portabottiglie', 1.55, C, -4.48, S);
    put('tavolo-cucina', 1.9, C, -1.3, E);
    put('botte', 0.5, C, -1.2, S, { variant: 'piccola' });
    put('sgabello', 2.7, C, -1.5, E);
    for (const [x, z] of [
      [-2.6, -4.35],
      [-1.8, -4.3],
      [-1.2, -1.35],
      [-2.2, -1.2],
      [1.0, -3.0],
      [2.2, -2.3],
      [2.2, -3.4],
    ] as const)
      down(x, z);
    spot(1.9, C + 0.77, -1.3, 'surface', 'officina');
  }
  for (const [x, y, z] of CELLAR_BULBS[cellar])
    addLight(ctx, x, y, z, [0.95, 0.62, 0.33], 0.8, 5.5);
  wearVilla(ctx, { id, shape, cellar, dado: colors.dentro, wealth: plan.wealth, furniture });
  // un po' di luna dalle finestre
  addLight(ctx, 2.2, F + 1.8, -2.6, [0.32, 0.38, 0.6], 0.8, 5);
  addLight(ctx, -1.8, F + 1.8, -2.6, [0.32, 0.38, 0.6], 0.7, 5);
  addLight(ctx, 2.2, F + 1.8, 2.6, [0.32, 0.38, 0.6], 0.7, 5);
  addLight(ctx, -1.8, F + 1.8, 2.6, [0.32, 0.38, 0.6], 0.8, 5);

  // ---- il cortile: la finestrella della cantina, il cane alla catena, il pollaio, il capanno
  const g = (x: number, z: number) => ctx.heightAt(x, z);
  put('finestrella-cantina', -VILLA.dx, 0, -2.275, Math.PI, { variant: 'chiusa' });
  put('cuccia', -5.4, g(-5.4, 3.6), 3.6, Math.PI / 2);
  const annex = annexKind(annexId(b.bi));
  if (type !== 'funzionario') put('pollaio', -6.0, g(-6, -6), -6.0, 0);
  if (!annex || annex === 'cantiere') put('capanno', -6.2, g(-6.2, 5.96), 5.96, 0);
  // la roba del cortile: il lato a +z resta libero, ci passa la macchina per arrivare al capanno
  const yard = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    put(id, x, Math.max(g(x, z), 0), z, yaw, o);
  if (type !== 'cantiere') yard('catasta-legna', -1.6, -5.36, N);
  if (type !== 'funzionario') yard('latrina', 2.6, -7.05, S, { colors: { legno: colors.legno } });
  if (type !== 'cantiere')
    for (const z of [-2.7, 2.7]) yard('aiuola-fiori', type === 'portico' ? 5.5 : 4.32, z);
  if (type === 'funzionario') {
    yard('gazebo', 6.0, -5.7, WW);
  } else if (type === 'vignaiolo') {
    yard('pergola', 6.0, -6.62, 0, { stretch: [0.72, 1, 0.8] });
    yard('panchina', 7.35, -3.9, WW, { variant: 'sana' });
  } else if (type === 'meccanico') {
    yard('macchina-mattoni', 6.2, -5.4, N);
    yard('gomme', 4.7, -4.4);
    yard('gomme', 4.75, -6.6, 1.1);
    yard('mucchio-rottami', 4.5, 4.6, E);
  } else if (type === 'cantiere') {
    // non è simmetrico (sta tutto a −z): `put` lo crederebbe dentro casa
    const pz = -VILLA.dz - 0.07;
    stampAsset(ctx, 'ponteggio', -0.7, g(-0.7, pz), pz, 0, { rnd });
    yard('betoniera', 5.6, -3.4, 0.4);
    yard('pila-cantiere', 6.9, 5.6, E, { variant: 'tavole' });
    yard('pila-cantiere', 6.2, -6.9, E, { variant: 'cemento' });
  } else if (porch) {
    // la pergola accanto al portico e il forno di terra
    yard('pergola', 6.0, -6.62, 0, { stretch: [0.72, 1, 0.8] });
    yard('forno-cortile', 7.1, -3.9, WW);
  } else {
    yard('pozzo', 6.6, -6.5);
    yard('panchina', 7.35, -3.9, WW, { variant: 'sana' });
    if (!attic) yard('bidone-pioggia', 4.42, -4.72);
  }
  // la serra coi pomodori, di fianco alla casa con la soffitta
  if (type === 'soffitta') yard('serra', 1.2, 6.7, N);
  // la rimessa in fondo al passaggio: il garage con la berlina nera, la cantina con le botti
  const ay = Math.max(g(ANNEX.x, ANNEX.z), g(ANNEX.x - 5, ANNEX.z), 0);
  const inAnnex = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}, y = 0.03) =>
    stampAsset(ctx, id, ANNEX.x + x, ay + y, ANNEX.z + z, yaw, { rnd, ...o });
  const annexLight = (x: number, c: RGB, i: number, r: number) =>
    addLight(ctx, ANNEX.x + x, ay + 1.95, ANNEX.z, c, i, r);
  if (annex === 'garage') {
    inAnnex('garage-villa', 0, 0, 0, {}, 0);
    inAnnex('berlina', -2.55, 0.55, 0, {
      variant: 'parcheggiata',
      colors: { carrozzeria: [0.05, 0.05, 0.06] },
    });
    annexLight(-2.4, [0.9, 0.85, 0.7], 0.6, 5.5);
  } else if (annex === 'beci') {
    inAnnex('beci', 0, 0, 0, {}, 0);
    for (const x of [-1.35, -2.55]) inAnnex('botte', x, -0.87, S);
    for (const x of [-3.7, -4.4, -5.1]) inAnnex('botte', x, -1.1, S, { variant: 'piccola' });
    inAnnex('letto-singolo', -5.05, 1.0, WW);
    inAnnex('sgabello', -3.3, 1.05);
    annexLight(-3.2, [1.0, 0.62, 0.3], 0.9, 6.5);
  }
  // il muro di cinta del funzionario, al posto dello steccato: tutto intorno, col buco del cancello davanti
  if (type === 'funzionario') {
    const wall = (x: number, z: number, yaw: number) =>
      stampAsset(ctx, 'muro-cinta', x, g(x, z), z, yaw, { rnd });
    // davanti lascia i pilastri del cancello (z ±2)
    for (const s of [-1, 1]) for (const z of [3, 5, 7.1]) wall(8, s * z, s > 0 ? 0 : Math.PI);
    const n = 10;
    for (let i = 0; i < n; i++) {
      const x = WALL.back + ((i + 0.5) * (8 - WALL.back)) / n;
      // il garage sporge di mezzo metro: a +z il muro gli gira dietro
      for (const s of [-1, 1]) wall(x, s > 0 ? 8.9 : -8.2, N * s);
    }
    for (let z = -7.2; z < 8.9; z += 2) wall(WALL.back, z, 0);
    wall(8, 8.0, 0);
    // la scala dimenticata fuori, e dentro le cassette per tornare su
    yard('scala-appoggiata', WALL.back - 0.14, WALL.ladder, WW);
    for (const [y, dz] of [
      [0, 0],
      [0, 0.62],
      [0.52, 0.3],
    ] as const)
      put('cassetta-patate', WALL.back + 0.42, g(-11, -3) + y, WALL.ladder + dz, E);
  }
  // la terra battuta tutto intorno: copre il prato che sotto la casa scende per far posto alla cantina
  // (world/city/terrain.ts); il collisore regge chi ci cammina
  const out = movedContext(outside, b.x, b.z, turn, Y).ctx;
  const A = VILLA.apron;
  const ring: [number, number, number, number][] = [
    [-VILLA.dx - A, -VILLA.dx, -VILLA.dz - A, VILLA.dz + A],
    [VILLA.dx, VILLA.dx + A, -VILLA.dz - A, VILLA.dz + A],
    [-VILLA.dx, VILLA.dx, -VILLA.dz - A, -VILLA.dz],
    [-VILLA.dx, VILLA.dx, VILLA.dz, VILLA.dz + A],
  ];
  for (const [x0, x1, z0, z1] of ring) {
    out.clay.box((x0 + x1) / 2, -0.14, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, DIRT);
    out.phys.still((x0 + x1) / 2, -0.25, (z0 + z1) / 2, (x1 - x0) / 2, 0.25, (z1 - z0) / 2);
  }

  /** la terra battuta intorno alla casa sta appena sopra lo zero (il prato sotto è scavato per la cantina) */
  const yardY = (x: number, z: number) => Math.max(g(x, z), 0.01);
  // ---- per gli abitanti, la milizia e le trappole (le stanze secondo la pianta; il cane e la festa sono fuori)
  rooms = true;
  const ahead: [number, number][] = [
    [3.2, 0],
    [1.85, 0],
    [1.85, -1.4],
    [1.8, -3.4],
    [1.85, -1.4],
    [1.85, 0],
    [1.85, 1.4],
    [2.3, 2.7],
    [1.85, 1.4],
    [1.85, 0],
  ];
  const ground: [number, number][] = [
    ...ahead,
    ...((porch
      ? [
          [0.0, 0],
          [-0.65, 0.1],
          [-0.55, 1.5],
          [-1.2, 2.2],
          [-0.55, 1.5],
          [-0.65, 0.1],
          [-0.75, -1.5],
        ]
      : [
          [-0.55, 0],
          ...(attic
            ? []
            : [
                [-0.55, 1.4],
                [-1.0, 2.2],
                [-0.55, 1.4],
                [-0.55, 0],
              ]),
          [-0.55, -1.4],
          [-0.8, -2.1],
          [-0.55, -1.4],
          [-0.55, 0],
        ]) as [number, number][]),
  ];
  // la casa con la soffitta: dopo il giro di sotto si sale (il piede e la cima della scala sono due punti: in mezzo si
  // va dritti sui gradini), e si finisce in camera dei genitori
  const upstairs: [number, number, number][] = [
    [-0.55, 1.4, F],
    [-1.6, 2.7, F],
    [-3.3, 3.3, F],
    [-3.25, STAIRS.z, F],
    [STAIRS.x0, STAIRS.z, F],
    [STAIRS.x1, STAIRS.z, UP],
    [0.72, STAIRS.z, UP],
    [0.68, 3.1, UP],
    [0.6, 0.95, UP],
    [2.2, 0.95, UP],
    [2.3, 2.4, UP],
    [2.2, 0.95, UP],
    [0.6, 0.95, UP],
    [-0.55, 0.5, UP],
    [-0.55, -1.2, UP],
    [0.4, -1.8, UP],
    [-0.55, -1.2, UP],
    [-1.0, -2.6, UP],
  ];
  // la casetta: dal corridoio su per le due rampe, un'occhiata in soffitta (la scala non si specchia mai)
  const [low, high] = [-0.09, 1.05];
  const loft: [number, number, number][] = [
    [-1.2, low, F],
    [-3.2, low, TURN.mid],
    [-3.2, high, TURN.mid],
    [-1.2, high, UP],
    [-0.4, 1.0, UP],
    [-0.2, -1.2, UP],
    [-0.4, 1.0, UP],
    [-0.2, 3.0, UP],
  ];
  const route = [
    ...ground.map(([x, z]) => W(x, F, rz(x, z))),
    ...(attic ? upstairs : porch ? [] : loft).map(([x, z, y]) => W(x, y, z)),
  ];
  const inStairs = (lx: number, lz: number) =>
    attic
      ? lx > STAIRS.x0 && lx < STAIRS.x1 && lz > STAIRS.z0 && lz < STAIRS.z1
      : upper && lx < TURN.x1 && lx > -3.75 && lz > TURN.z0 && lz < TURN.z1;
  const stairHeight = (lx: number, lz: number) =>
    attic ? F + ((UP - F) * (lx - STAIRS.x0)) / (STAIRS.x1 - STAIRS.x0) : turnHeight(lx, lz);
  const onStairs = (p: THREE.Vector3) => {
    const [lx, lz] = villaLocal(b, p.x, p.z);
    return inStairs(lx, lz) && p.y - Y > F - 0.3 && p.y - Y < UP + 0.3;
  };
  const path: THREE.Vector3[] = [];
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!,
      c = route[i]!;
    const n = Math.max(1, Math.round(a.distanceTo(c) / 0.5));
    // niente trappole sui gradini
    if (Math.abs(a.y - c.y) > 0.1) continue;
    for (let k = 0; k < n; k++) path.push(a.clone().lerp(c, k / n));
  }
  const secretsAt: Record<SecretKind, AptPoint> = {
    vetrina: at(0.78, F, -4.2, 0),
    // il baule e la cassaforte sono della camera, i tubi della cucina: contro il muro dietro, oltre il vano della scala
    tubi: at(-3.65, F, back ? -(NOTCH + 0.42) : -1.35, 0),
    baule: attic ? at(-3.4, UP, -1.6, 0) : at(-3.44, F, 2.78, 0),
    cassaforte: attic ? at(0.14, F, 1.55, Math.PI) : at(-3.45, F, edge + 0.3, 0),
  };
  // l'armadio della camera: gli occhi alle ante, si esce mezzo metro davanti. Nella casa con la soffitta sta contro il
  // muro del corridoio (ante verso +z), nelle altre contro il muro di mezzo (ante verso −x)
  const hide = attic
    ? { eye: W(-2.55, F + 1.45, 1.48), out: W(-2.55, F, 1.87), yaw: turn + Math.PI }
    : {
        eye: W(-0.25, F + 1.45, rz(-0.25, 2.15)),
        out: W(-0.64, F, rz(-0.64, 2.15)),
        yaw: turn + Math.PI / 2,
      };
  const corners = [
    [-3.7, -4.7],
    [3.7, -4.7],
    [-3.7, 4.7],
    [3.7, 4.7],
  ].map(([x, z]) => W(x!, 0, z!));
  const bounds = new THREE.Box3().setFromPoints(corners);
  bounds.min.y = Y + F;
  bounds.max.y = Y + (upper ? ROOF : CEIL + 0.15);
  const roll = rollApartment(CITY_SEED, id);
  // la porta: l'anta di loot.ts gira attorno al cardine verso -x (dentro casa)
  const xd = VILLA.dx - 0.125;
  apartments.push({
    id,
    lock: roll.lock,
    hinge: W(xd, F, -0.44),
    side: -1,
    doorYaw: turn,
    doorCenter: W(xd, F + 1, 0.01),
    spots,
    bounds,
    plan: 'villetta',
    marks: {
      // il letto della nonna e il divano del nonno; padre e madre stanno nel letto grande (beds)
      bed: at(2.69, F, 4.22, Math.PI),
      sofa: at(3.29, F, -3.0, Math.PI),
      entry: at(3.3, F, 0, 0),
      // il cane alla catena, in cortile davanti alla cuccia (items/traps.ts, `chain` qui sotto)
      dog: at(-4.7, g(-4.7, 3.6), 3.6, Math.PI / 2),
      mine: at(1.85, F, -1.0, 0),
      snare: at(-0.55, F, porch ? 0.5 : 1.0, 0),
      phone: at(2.6, F, 0.62, Math.PI / 2),
    },
    // davanti al capanno, fuori dal giro del cane (la catena non arriva oltre z 4,9): il motocoltivatore, la damigiana
    yardSpots: [
      // davanti al capanno; con la rimessa lungo il muro di casa, se no la porta resta sbarrata
      ...(annex && annex !== 'cantiere'
        ? [at(-2.6, yardY(-2.6, 5.6), 5.6, 0), at(-0.6, yardY(-0.6, 5.6), 5.6, 0)]
        : [at(-4.45, yardY(-4.45, 6.5), 6.5, Math.PI / 2), at(-4.6, yardY(-4.6, 5.45), 5.45, 0)]),
    ],
    partySpots: [
      at(PARTY.gift.x, g(PARTY.gift.x, PARTY.gift.z) + PARTY.top, PARTY.gift.z, 0),
      ...PARTY.wine.map((w) => at(w.x, g(w.x, w.z), w.z, 0)),
      at(PARTY.pig.x, g(PARTY.pig.x, PARTY.pig.z) + PARTY.top, PARTY.pig.z, 0),
    ],
    beds: [
      // padre e madre, uno per parte del letto grande; il nonno sul divano; la nonna nel suo letto
      ...(attic
        ? [at(0.1, UP, -3.6, -Math.PI / 2), at(1.1, UP, -3.6, -Math.PI / 2)]
        : [at(-2.55, F, 3.68, Math.PI / 2), at(-1.55, F, 3.68, Math.PI / 2)]),
      at(3.29, F, -3.0, Math.PI),
      at(2.69, F, 4.22, Math.PI),
      // il figlio grande crolla per terra, davanti al televisore
      at(1.95, F, -2.9, Math.PI / 2),
    ],
    secrets: Object.fromEntries(SECRET_KINDS.map((k) => [k, secretsAt[k]])) as Record<
      SecretKind,
      AptPoint
    >,
    drawers,
    aquarium: null,
    cribs,
    doors: [
      at(1.85, F, -0.7, Math.PI / 2),
      at(1.85, F, 0.7, -Math.PI / 2),
      ...(porch
        ? [at(0.5, F, 0, Math.PI), at(-0.55, F, 0.96, -Math.PI / 2)]
        : [at(-0.55, F, -0.7, Math.PI / 2), at(-0.55, F, 0.7, -Math.PI / 2)]),
      ...(attic ? [at(-0.55, UP, -0.3, Math.PI / 2), at(1.4, UP, 0.95, 0)] : []),
    ],
    path,
    route,
    loop: false,
    hide,
    // il cane alla catena: il paletto davanti alla cuccia e quanto è lunga la catena; non entra nei muri di casa
    // né nel capanno
    chain: {
      at: W(-5.4, g(-5.4, 3.6), 3.6),
      r: CHAIN,
      roam: W(-6.3, g(-6.3, 2.0), 2.0),
      keep(p) {
        let [lx, lz] = villaLocal(b, p.x, p.z);
        const dx = lx + 5.4,
          dz = lz - 3.6,
          d = Math.hypot(dx, dz);
        if (d > CHAIN) {
          lx = -5.4 + (dx * CHAIN) / d;
          lz = 3.6 + (dz * CHAIN) / d;
        }
        lx = Math.min(lx, -VILLA.dx - 0.3);
        lz = Math.min(lz, 4.9);
        const q = W(lx, 0, lz);
        p.set(q.x, q.y + g(lx, lz), q.z);
      },
    },
    lamps: [],
    balcony: null,
    furniture,
    levels: upper
      ? {
          floorAt(x, z, y) {
            const [lx, lz] = villaLocal(b, x, z);
            if (inStairs(lx, lz)) return Y + stairHeight(lx, lz);
            return Y + (y - Y > (F + UP) / 2 ? UP : F);
          },
          onStairs,
          // le due rampe della casetta sono affiancate: dall'una all'altra non si taglia per il divisorio
          flight: (p) => (attic || villaLocal(b, p.x, p.z)[1] < TURN.zm ? 0 : 1),
        }
      : undefined,
    onRug(x, z) {
      const [lx, lz] = villaLocal(b, x, z);
      const m = 0.3;
      return furniture.some(
        (t) =>
          /^tappeto(-corsia)?$/.test(t.id ?? '') &&
          lx > t.u0 - m &&
          lx < t.u1 + m &&
          lz > t.v0 - m &&
          lz < t.v1 + m,
      );
    },
    /**
     * 0 soggiorno, 1 cucina, 2 stanza della stufa, 3 camera (o la stanza della scala), 4 corridoio; di sopra 5 camera
     * dei genitori, 6 camera dei figli, 7 pianerottolo; 8 la soffitta della casetta
     */
    roomAt(x, z, y = Y + F) {
      const [lx, lz] = villaLocal(b, x, z);
      if (Math.abs(lx) > 3.76 || Math.abs(lz) > 4.76) return -1;
      if (upper && y - Y > UP - 0.6) return !attic ? 8 : lz < -0.3 ? 5 : lx > 1.4 ? 6 : 7;
      if (shape === 'casetta' && inStairs(lx, lz)) return 4;
      if (porch && lx < 0.5) return lz < 0.96 ? 1 : 3;
      if (Math.abs(lz) < 0.7) return 4;
      // le stanze dove sono davvero: rooms è acceso, flips guarda la pianta
      const side = rz(lx, lz);
      return side < 0 ? (lx > 0.5 ? 0 : 1) : lx > 0.5 ? 2 : 3;
    },
  });
  const [c0x, c1x, c0z, c1z] = CELLARS[cellar];
  const inRect = (p: THREE.Vector3, x0: number, x1: number, z0: number, z1: number) => {
    const [lx, lz] = villaLocal(b, p.x, p.z);
    return lx > x0 && lx < x1 && lz > z0 && lz < z1;
  };
  villas.push({
    apt: id,
    windowOut: W(-VILLA.dx - 0.7, 0, -2.275),
    // giù dalle cassette impilate sotto la finestrella, sul pavimento di terra
    windowIn: W(-2.0, VILLA.cellar, -3.2),
    hatch: W(-1.8, F, -2.2),
    hatchUp: W(-1.0, F, -1.6),
    hatchDown: W(-1.8, VILLA.cellar, -1.3),
    cellarLane: W(-1.8, VILLA.cellar, -2.85),
    cellarWalk: (cellar === 'volta'
      ? [
          [-2.0, 1.0],
          [-2.0, 2.8],
        ]
      : cellar === 'distilleria'
        ? [
            [-0.7, -1.45],
            [-0.6, -1.9],
            [-0.6, -2.45],
            [0.9, -2.6],
            [2.0, -2.4],
          ]
        : []
    ).map(([x, z]) => W(x!, VILLA.cellar, z!)),
    tv: W(0.95, F + 0.8, rz(0.95, -3.0)),
    tvSet: at(0.95, F, -3.0, E),
    // da dentro casa fin fuori dal cancello, dritto: la strada di chi rientra (npc/commute.ts)
    walkIn: [
      W(3.3, F, 0),
      W(4.7, F, 0),
      W(6.6, g(6.6, 0), 0),
      W(8, g(8, 0), 0),
      W(9.2, g(9.2, 0), 0),
    ],
    dog: W(-4.6, g(-4.6, 3.6), 3.6),
    dogYaw: turn + Math.PI / 2,
    inCellar: (p) => p.y - Y < 0.2 && p.y - Y > VILLA.cellar - 0.5 && inRect(p, c0x, c1x, c0z, c1z),
    inHouse: (p) =>
      p.y - Y > F - 0.3 && p.y - Y < (upper ? ROOF : CEIL) && inRect(p, -3.7, 3.7, -4.7, 4.7),
    dormer: attic
      ? {
          out: W(-3.4, g(-3.4, 5.6), 5.6),
          pipe: W(-3.75, 1.5, 5.1),
          in: W(-2.7, UP, 2.0),
          window: W(-3.8, UP + 1.5, 2.0),
          via: 'grondaia',
        }
      : type === 'cantiere'
        ? {
            // la scala del ponteggio, e dentro dall'apertura del muro grezzo
            out: W(2.75, g(2.75, -5.7), -5.7),
            pipe: W(2.0, 1.6, -5.7),
            in: W(1.0, UP, -4.05),
            window: W(1.0, UP + 1.3, -5.3),
            via: 'ponteggio',
          }
        : undefined,
    wall:
      type === 'funzionario'
        ? {
            out: W(WALL.back - 1.0, g(WALL.back - 1, WALL.ladder), WALL.ladder),
            ladder: W(WALL.back, 1.6, WALL.ladder),
            in: W(WALL.back + 1.1, g(WALL.back + 1, WALL.ladder), WALL.ladder),
            top: W(WALL.back, 1.5, WALL.ladder),
          }
        : undefined,
    calendar: hasCombo(id) ? W(0.44, F + 1.5, -2.15) : undefined,
    annex: annex
      ? {
          id: annexId(b.bi),
          kind: annex,
          turn,
          at: (x, y, z) =>
            annex === 'cantiere'
              ? W(x, y > 2 ? y : Math.max(g(x, z), 0) + y, z)
              : W(ANNEX.x + x, ay + y, ANNEX.z + z),
          inside(p) {
            const [lx, lz] = villaLocal(b, p.x, p.z);
            return (
              annex !== 'cantiere' &&
              lx < ANNEX.x &&
              lx > ANNEX.x - 7 &&
              Math.abs(lz - ANNEX.z) < 1.8
            );
          },
        }
      : undefined,
    onStairs,
    turn,
    world: (x, z) => W(x, 0, z),
    local: (p) => villaLocal(b, p.x, p.z),
  });
  moved.done();
}
