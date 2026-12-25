import { L, tl } from './lang';
import { usesGetaway, type OwnedGetaway } from './carParts';
import type { CarState, Vec3 } from './index';

// Il garage della banda: dove sta, il ponte che solleva la macchina, la saracinesca, la luce, la radio e le
// vernici. Qui ci sono misure, stato e controlli uguali per client e server; le regole le applica
// server/src/garage.ts, quello che si vede e si tocca sta in client/src/garage/.

/** centro del palazzo del garage nel mondo: le misure «locali» partono da qui (x est, z sud) */
export const GARAGE_AT = { x: -70, z: 24 };

/**
 * I tre garage [deciso da Phil, 25 dicembre; prezzi e gradi: proposta]: il box da cui si parte, l'officina, il
 * capannone. Le bande di prima hanno già l'officina. Muri e arredo stanno in client/src/world/garage/.
 */
export type GarageLevel = 1 | 2 | 3;
export const GARAGE_LEVELS: readonly GarageLevel[] = [1, 2, 3];
export const garageOf = (gang: { garage?: GarageLevel }): GarageLevel => gang.garage ?? 2;
/** quanto costa, da che grado (RANKS), e quante soffiate in più porta */
export const GARAGE_INFO: Record<
  GarageLevel,
  { name: string; desc: string; price: number; rank: number; tips: number }
> = {
  1: tl(
    { name: 'Box', desc: 'Basso, stretto e umido', price: 0, rank: 0, tips: 0 },
    { name: 'Lock-up', desc: 'Low, narrow and damp' },
    { name: 'Cochera', desc: 'Baja, estrecha y húmeda' },
  ),
  2: tl(
    {
      name: 'Officina',
      desc: 'Più larga e più alta, con un angolo per stare. Una soffiata in più ogni notte',
      price: 4000,
      rank: 2,
      tips: 1,
    },
    {
      name: 'Workshop',
      desc: 'Wider and taller, with a corner to sit in. One more tip-off every night',
    },
    {
      name: 'Taller',
      desc: 'Más ancho y más alto, con un rincón para estar. Un soplo más cada noche',
    },
  ),
  3: tl(
    {
      name: 'Capannone',
      desc: 'Si butta giù il muro: posto per tre mezzi e un salotto. Tre soffiate in più ogni notte',
      price: 18000,
      rank: 5,
      tips: 3,
    },
    {
      name: 'Warehouse',
      desc: 'The wall comes down: room for three vehicles and a lounge. Three more tip-offs every night',
    },
    {
      name: 'Nave',
      desc: 'Se tira el muro: sitio para tres vehículos y un salón. Tres soplos más cada noche',
    },
  ),
};

/**
 * Roba che si vende solo da un certo garage in su [chiesto da Phil, 25 dicembre; cosa e dove: proposta]: è scritto accanto
 * al prezzo (`garage`), qui c'è solo la regola. Quello già comprato resta di chi ce l'ha.
 */
export const garageLocked = (gang: { garage?: GarageLevel }, o: { garage?: GarageLevel }) =>
  garageOf(gang) < (o.garage ?? 1);
export const garageNeeded = (o: { garage?: GarageLevel }) => {
  const { name } = GARAGE_INFO[o.garage ?? 1];
  return L(
    `serve il garage «${name}»`,
    `needs the garage “${name}”`,
    `hace falta el garaje «${name}»`,
  );
};

/**
 * Il lusso [chiesto da Phil, 25 dicembre; prezzi: proposta]: si compra solo col capannone, si vede lì dentro e non serve
 * a niente. Dove sta: client/src/garage/luxury.ts
 */
export type LuxuryId = 'biliardo' | 'tv' | 'neon';
export const LUXURY: Record<LuxuryId, { name: string; desc: string; price: number }> = {
  biliardo: tl(
    { name: 'Biliardo', desc: 'Panno verde, sponde buone. Nessuno sa le regole', price: 3000 },
    { name: 'Pool table', desc: 'Green felt, decent cushions. Nobody knows the rules' },
    { name: 'Billar', desc: 'Paño verde, buenas bandas. Nadie se sabe las reglas' },
  ),
  tv: tl(
    {
      name: 'Televisore gigante',
      desc: 'Grande come un armadio. Prende un canale solo',
      price: 2800,
    },
    { name: 'Giant TV', desc: 'As big as a wardrobe. It gets one channel' },
    { name: 'Tele gigante', desc: 'Grande como un armario. Pilla un solo canal' },
  ),
  neon: tl(
    { name: 'Insegna al neon', desc: '«ГАРАЖ», rosa. Così non vi sbagliate', price: 2200 },
    { name: 'Neon sign', desc: '“ГАРАЖ”, in pink. In case you forget where you are' },
    { name: 'Letrero de neón', desc: '«ГАРАЖ», en rosa. Para no perderse' },
  ),
};
export const LUXURY_IDS = Object.keys(LUXURY) as LuxuryId[];

/** Il ponte: una pedana in fila col portone. Misure: mezza larghezza (x) e mezza lunghezza (z). */
export const LIFT = {
  x: GARAGE_AT.x - 25.5,
  z: GARAGE_AT.z - 1.6,
  hx: 1.05,
  hz: 2.2,
  /** spessore della pedana: a ponte giù la macchina sta già più in alto di così */
  deck: 0.1,
  /** di quanto sale (m), e in quanti secondi */
  travel: 1.1,
  seconds: 3.5,
};

/** Il portone: centro, mezza luce, altezza della saracinesca. */
export const GARAGE_DOOR = {
  x: GARAGE_AT.x - 25.5,
  z: GARAGE_AT.z + 5.85,
  half: 1.6,
  height: 2.3,
};

/** Stato del garage, deciso dal server e uguale per tutti (viaggia con lo snapshot). */
export interface GarageState {
  /** il ponte sta salendo o è su */
  up: boolean;
  /** quanto è salito: 0 a terra, 1 tutto su */
  height: number;
  /** saracinesca alzata */
  open: boolean;
  light: boolean;
  /** radio sul frigo: 0 spenta, poi le stazioni dell'autoradio */
  radio: number;
}

/** Quello che si può fare nel garage. */
export type GarageAction =
  | { do: 'lift'; up: boolean }
  | { do: 'shutter'; open: boolean }
  | { do: 'light'; on: boolean }
  | { do: 'radio'; station: number }
  /** compra l'auto della fuga (dopo un colpo in banca riuscito), e poi quale delle due usare */
  | { do: 'getaway' }
  | { do: 'car'; fuga: boolean }
  /** il garage più grande, uno alla volta */
  | { do: 'grow' }
  /** rimettere in piedi il furgone portato da Navi, e i suoi pezzi (van.ts) */
  | { do: 'van' }
  | { do: 'vanPart'; id: string }
  /** roba di lusso da mettere in mostra (LUXURY) */
  | { do: 'luxury'; id: string }
  /** vernice nuova: indice in CAR_PAINTS (mai la 0 per la berlina: è scassata, non si sceglie) */
  | { do: 'paint'; paint: number }
  /** il materasso sul tetto: c'è o no */
  | { do: 'mattress'; on: boolean }
  /** un pezzo (CAR_PARTS): se non è della banda si compra, poi si monta */
  | { do: 'part'; id: string }
  /** toglie un pezzo della scocca (spoiler, minigonne…); i posti a livelli tornano di serie con 'part' */
  | { do: 'unpart'; slot: string };

/**
 * Vernici della macchina della banda. La 0 è com'è all'inizio: scassata, arrugginita, la portiera di un altro
 * colore; non si sceglie, e verniciandola di un altro colore diventa bella (docs/auto/README.md). Il colore salvato
 * è la posizione nella lista: quelli nuovi vanno in fondo, o le bande che esistono già cambiano colore.
 */
export const CAR_PAINTS: { name: string; color: [number, number, number] }[] = [
  tl({ name: 'Scassata', color: [0.74, 0.7, 0.6] }, { name: 'Wrecked' }, { name: 'Hecha polvo' }),
  tl(
    { name: 'Bianco latte', color: [0.88, 0.88, 0.85] },
    { name: 'Milk white' },
    { name: 'Blanco leche' },
  ),
  tl(
    { name: 'Rosso ciliegia', color: [0.55, 0.1, 0.1] },
    { name: 'Cherry red' },
    { name: 'Rojo cereza' },
  ),
  tl(
    { name: 'Arancio cantiere', color: [0.85, 0.42, 0.1] },
    { name: 'Roadworks orange' },
    { name: 'Naranja obra' },
  ),
  tl(
    { name: 'Giallo taxi', color: [0.88, 0.7, 0.14] },
    { name: 'Taxi yellow' },
    { name: 'Amarillo taxi' },
  ),
  tl(
    { name: 'Verde bottiglia', color: [0.12, 0.34, 0.2] },
    { name: 'Bottle green' },
    { name: 'Verde botella' },
  ),
  tl(
    { name: 'Azzurro cucina', color: [0.42, 0.63, 0.72] },
    { name: 'Kitchen blue' },
    { name: 'Azul cocina' },
  ),
  tl(
    { name: 'Blu notte', color: [0.1, 0.15, 0.36] },
    { name: 'Midnight blue' },
    { name: 'Azul noche' },
  ),
  tl(
    { name: 'Viola vinaccia', color: [0.32, 0.12, 0.3] },
    { name: 'Wine purple' },
    { name: 'Morado vino' },
  ),
  tl(
    { name: 'Nero funerale', color: [0.1, 0.1, 0.11] },
    { name: 'Funeral black' },
    { name: 'Negro funeral' },
  ),
  tl(
    { name: 'Beige di fabbrica', color: [0.82, 0.78, 0.66] },
    { name: 'Factory beige' },
    { name: 'Beige de fábrica' },
  ),
];
type Painted = { carPaint?: number; carMattress?: boolean; getaway?: OwnedGetaway };
/** il colore di fabbrica dell'auto della fuga: per lei la vernice 0 è questa */
export const GETAWAY_PAINT: { name: string; color: [number, number, number] } = tl(
  { name: 'Rosso di fabbrica', color: [0.5, 0.1, 0.11] },
  { name: 'Factory red' },
  { name: 'Rojo de fábrica' },
);
/** la vernice dell'auto che la banda sta usando */
export const paintOf = (gang: Painted) => {
  const paint = (usesGetaway(gang) ? gang.getaway?.paint : gang.carPaint) ?? 0;
  return CAR_PAINTS[paint] ? paint : 0;
};
/** prezzi dell'officina, dalla cassa della banda: una vernice nuova, e togliere il materasso (rimetterlo è gratis) */
export const PAINT_PRICE = 100;
export const MATTRESS_OFF_PRICE = 50;
/** il materasso è sul tetto della berlina (le bande salvate prima non hanno il campo: ce l'hanno) */
export const hasMattress = (gang: Painted) => !usesGetaway(gang) && gang.carMattress !== false;

/** quaternione della macchina sul ponte: muso verso il portone (sud) o verso il fondo (nord) */
export function liftRotation(rot: CarState['rot']): CarState['rot'] {
  const h = (carForward(rot)[1] > 0 ? -1 : 1) * (Math.PI / 4);
  return [0, Math.sin(h), 0, Math.cos(h)];
}

/** verso del muso (x, z) e quanto la macchina è dritta (1 = sulle ruote) */
function carForward([x, y, z, w]: CarState['rot']): [number, number, number] {
  return [1 - 2 * (y * y + z * z), 2 * (x * z - w * y), 1 - 2 * (x * x + z * z)];
}

/** La macchina è sul ponte, abbastanza dritta da sollevarla? Di manica larga: poi si centra da sola. */
export function carOnLift(car: Pick<CarState, 'pos' | 'rot'>) {
  const [, fz, up] = carForward(car.rot);
  return (
    Math.abs(car.pos[0] - LIFT.x) < 1 &&
    Math.abs(car.pos[2] - LIFT.z) < 1.3 &&
    Math.abs(fz) > 0.88 &&
    up > 0.95
  );
}

/** qualcuno sul ponte, o così vicino che ci resterebbe sotto? */
export const nearLift = (p: Vec3) =>
  Math.abs(p[0] - LIFT.x) < LIFT.hx + 0.3 && Math.abs(p[2] - LIFT.z) < LIFT.hz + 0.3;

/** nel passaggio della saracinesca? (margin: mezzo ingombro di chi ci sta) */
export const inDoorway = (p: Vec3, margin: number) =>
  Math.abs(p[0] - GARAGE_DOOR.x) < GARAGE_DOOR.half + margin &&
  Math.abs(p[2] - GARAGE_DOOR.z) < margin;
