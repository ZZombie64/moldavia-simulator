import type { Vec3 } from './index';

// Il venditore d'armi del garage aperto del vicino, nel palazzo 12 (Davide, 16 dicembre): le armi si comprano solo
// da lui, di giorno, coi soldi della cassa della banda, e solo l'Armato. L'Armato ne porta una sola: la pistola a
// piombini ce l'hanno tutti; quelle comprate restano sue e all'armadio sceglie quale portare (Phil, 16 dicembre). Il garage di notte
// è chiuso. Le regole stanno in `buyGear` (server/src/room/shops.ts).

export const DEALER_NAME = 'Yevgeny Prigozhin';
/**
 * Dove sta, in coordinate del mondo: davanti alle casse di munizioni, girato verso il portone. Il server non legge
 * la pianta: client/src/world/garage/open.ts lo mette qui e controlla all'avvio che il garage sia ancora lì.
 */
export const ARMS_DEALER: Vec3 = [-110.7, 0, 72];
/** fino a che distanza da lui si compra (il server lo controlla) */
export const DEALER_REACH = 4;
export const nearDealer = (p: Vec3) =>
  Math.hypot(p[0] - ARMS_DEALER[0], p[2] - ARMS_DEALER[2]) < DEALER_REACH && p[1] < 2.5;
/**
 * quello che vende: le armi dell'Armato. Restano tue e all'armadio si sceglie quale portare (Phil, 16 dicembre); la
 * pistola a piombini ce l'hanno tutti, non si vende più
 */
export const DEALER_STOCK = ['pistola', 'fucile'] as const;
export const isDealerStock = (id: string) =>
  (DEALER_STOCK as readonly string[]).includes(id) || id.startsWith('boost:');
