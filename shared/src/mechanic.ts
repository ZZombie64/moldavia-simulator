import type { CarState, GangState, Vec3 } from './index';
import { tl } from './lang';

// Ponchutov, il meccanico [deciso da Phil, 26 dicembre]: l'officina sul viale, dietro la villetta 136. Di giorno da lui si
// comprano i pezzi dell'auto, l'auto della fuga e il furgone (portando la macchina davanti alla porta); quello che la banda ha già
// si rimonta anche sul ponte del garage. Per il colpo salda delle lamiere all'auto della fuga: a pagamento, o gratis se una
// notte gli si porta un samovar. Casa sua non si svaligia. Le regole: server/src/garage.ts e server/src/room/shops.ts; quello
// che si vede: client/src/world/city/ponchutov.ts.

export const MECHANIC_NAME = 'Ponchutov';
/** la sua villetta: di notte è sempre sbarrata, e non ci si fanno feste */
export const MECHANIC_VILLA = 136;

/** l'officina (blender/ponchutov/): a terra in mezzo alla facciata, che guarda a `yaw`: avanti = (cos yaw, 0, −sin yaw) */
export const WORKSHOP = { x: 129.91, z: -31.68, yaw: (80 * Math.PI) / 180 };
/** un punto dell'officina, in coordinate del mondo: x verso il piazzale, z verso la casa */
export const inWorkshop = (x: number, z: number, y = 0): Vec3 => [
  WORKSHOP.x + x * Math.cos(WORKSHOP.yaw) + z * Math.sin(WORKSHOP.yaw),
  y,
  WORKSHOP.z - x * Math.sin(WORKSHOP.yaw) + z * Math.cos(WORKSHOP.yaw),
];
/** il posto per l'auto della banda sul piazzale, e quello del furgone rotto, di fianco */
export const APRON = inWorkshop(3.9, -0.65);
export const VAN_WAITS = { pos: inWorkshop(4.1, 5.4), yaw: WORKSHOP.yaw };

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** da lui: dentro l'officina o sul piazzale */
export const nearMechanic = (p: Vec3) => flat(p, inWorkshop(0, 0)) < 10.5 && p[1] < 3;
/** l'auto è sul piazzale, davanti alla porta */
export const carAtMechanic = (car: Pick<CarState, 'pos'>) => flat(car.pos, APRON) < 4.5;
/**
 * La moto col sidecar [deciso da Phil, 26 dicembre]: la vende se un colpo in banca è riuscito con quella preparazione già
 * fatta. Poi sta fuori dal garage, di giorno e di notte; nel colpo resta a casa (lì serve sempre quella rubata)
 */
export const GANG_MOTO = tl(
  { name: 'Moto col sidecar', price: 5000 },
  { name: 'Sidecar motorbike' },
  { name: 'Moto con sidecar' },
);
/** come si chiama nei messaggi (SidecarState.apt, sidecarRide.which) */
export const GANG_MOTO_ID = 'banda';
export const motoUnlocked = (gang: Pick<GangState, 'heist'>) => !!gang.heist?.moto;
/** fin qui si trascina il furgone (con la macchina ci si ferma anche sul viale) */
export const VAN_DROP_R = 9;
export const vanDelivered = (p: Vec3) => flat(p, APRON) < VAN_DROP_R;
