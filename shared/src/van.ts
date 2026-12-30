import { tl } from './lang';
import { inBase, type Vec3 } from './index';
import { heistCarHome } from './heistJobs';
import type { CarParts } from './carParts';

// Il furgone della banda [deciso da Phil, 25 dicembre]: ce n'è uno rotto a Navi, fra i magazzini del molo. Si aggancia alla
// macchina, si trascina da Ponchutov (mechanic.ts) e lui lo rimette in piedi, a pagamento. Da lì è un mezzo della banda come
// la berlina e l'auto della fuga [deciso da Phil, 26 dicembre]: si sceglie in officina, ha i suoi pezzi e la sua vernice
// (carParts.ts), cinque posti e il vano di carico. Prezzi, posti e misure: proposta. Il relitto, il traino e il carico
// stanno in server/src/room/van.ts, quello che si vede del traino in client/src/vehicles/gangVan.ts.

/** il furgone della banda (GangState.van): c'è da quando è arrivato da Ponchutov */
export interface OwnedVan {
  /** è il mezzo che la banda usa adesso, al posto della macchina */
  on?: boolean;
  /** rimesso in piedi */
  fixed?: boolean;
  /** gli scaffali; motore e marmitta solo nelle bande che li hanno comprati prima (carParts.ts, vanParts) */
  parts?: VanPart[];
  /** vernice (0 o niente: il bianco di fabbrica), e i pezzi montati nei posti della macchina */
  paint?: number;
  mods?: Omit<CarParts, 'car'>;
  /** il disegno sui fianchi (vanArt.ts); c'è, anche vuoto, da quando si sono pagati i colori */
  art?: string;
}
export type VanPart = 'motore' | 'scaffali' | 'marmitta';

export const VAN = {
  /** quanto costa rimetterlo in piedi, e da che grado (RANKS: «Padroni della Moldavia») */
  price: 12000,
  rank: 6,
  /** quante cose ci stanno dietro, e quante in più con gli scaffali */
  space: 12,
  shelves: 8,
};
/** quello che ha solo lui */
export const VAN_SHELVES = tl(
  { name: 'Scaffali nel furgone', desc: 'Ci stanno otto cose in più', price: 1500 },
  { name: 'Van shelves', desc: 'Room for eight more things' },
  { name: 'Estantes en la furgoneta', desc: 'Caben ocho cosas más' },
);
export const vanSpace = (van?: OwnedVan) =>
  VAN.space + (van?.parts?.includes('scaffali') ? VAN.shelves : 0);

export interface TowPose {
  pos: Vec3;
  /** verso del muso: avanti = (cos yaw, 0, −sin yaw) */
  yaw: number;
}
/** rotto, fra i magazzini del molo di Navi, il muso verso la strada */
export const VAN_WRECK: TowPose = { pos: [330, 0, -90], yaw: Math.PI };
/** il posto comodo per lasciarlo fuori, accanto al garage (più a nord ci sono i gradini del portone) */
export const VAN_HOME: TowPose = { pos: [-85.5, 0, 35.6], yaw: 0 };

/** all'alba quello che c'è dentro si vende solo se è qui: nel garage, lì davanti o accanto */
export const vanHome = (p: Vec3) =>
  inBase(p) || heistCarHome(p) || Math.hypot(p[0]! - VAN_HOME.pos[0], p[2]! - VAN_HOME.pos[2]) < 8;

/** misure lungo il furgone dal centro (m): il muso, la coda, l'asse dietro; e il gancio dietro la macchina */
export const VAN_NOSE = 2.55;
export const VAN_TAIL = -2.55;
const AXLE = -1.45;
const HITCH = -2.15;
/** la corda: quanto è lunga, e da quanto lontano si aggancia o si spezza */
export const ROPE = { length: 1.7, reach: 5.5, snap: 9 };

export const ahead = ({ pos, yaw }: TowPose, by: number): Vec3 => [
  pos[0] + Math.cos(yaw) * by,
  pos[1],
  pos[2] - Math.sin(yaw) * by,
];
/** il gancio della macchina; `car`: dove sta e da che parte guarda */
export const hitchOf = (car: TowPose) => ahead(car, HITCH);
/** quanto manca fra il gancio e il muso del furgone */
export function ropeGap(van: TowPose, car: TowPose) {
  const [n, h] = [ahead(van, VAN_NOSE), hitchOf(car)];
  return Math.hypot(n[0] - h[0], n[2] - h[2]);
}
/**
 * Un passo di traino: a corda lenta il furgone sta fermo, a corda tesa il muso segue il gancio e il dietro gli va dietro,
 * come un rimorchio. Uguale sul server e sui client. false: la corda si è spezzata (la macchina è finita altrove)
 */
export function towStep(van: TowPose, car: TowPose) {
  const gap = ropeGap(van, car);
  if (gap > ROPE.snap) return false;
  if (gap <= ROPE.length) return true;
  const n = ahead(van, VAN_NOSE);
  const h = hitchOf(car);
  const k = ROPE.length / gap;
  const nose = [h[0] + (n[0] - h[0]) * k, h[2] + (n[2] - h[2]) * k] as const;
  const back = ahead(van, AXLE);
  van.yaw = Math.atan2(-(nose[1] - back[2]), nose[0] - back[0]);
  van.pos = [
    nose[0] - Math.cos(van.yaw) * VAN_NOSE,
    car.pos[1],
    nose[1] + Math.sin(van.yaw) * VAN_NOSE,
  ];
  return true;
}
/** un punto lungo l'asse della macchina, `by` metri avanti dal centro: in salita sale anche lui */
export const alongCar = (pos: Vec3, [x, y, z, w]: readonly number[], by: number): Vec3 => [
  pos[0] + (1 - 2 * (y! * y! + z! * z!)) * by,
  pos[1] + 2 * (x! * y! + w! * z!) * by,
  pos[2] + 2 * (x! * z! - w! * y!) * by,
];
/** da che parte guarda la macchina, dal suo quaternione */
export const yawOfRot = ([x, y, z, w]: readonly number[]) =>
  Math.atan2(-(2 * (x! * z! - w! * y!)), 1 - 2 * (y! * y! + z! * z!));
