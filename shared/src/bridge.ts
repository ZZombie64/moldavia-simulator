// Il ponte levatoio di Navi (docs/design.md, «Il ponte»). Di giorno è giù: a Navi si va a lavorare, e l'ufficio NAVI è
// aperto. Di notte è alzato, tranne quando la banda ha pagato lo Zio Tolea di giorno (room.payBridge): allora resta giù
// fino alle 4:30, con la sirena un po' prima. A che punto è lo dicono solo l'orologio e il pagamento: uguale per tutti.

/** quanto vuole il guardiano, e da che grado ci si può parlare (RANKS: «Pezzi da novanta») [proposta] */
export const BRIDGE_PRICE = 500;
export const BRIDGE_RANK = 3;
/** l'ora della notte in cui si rialza, e quella della sirena: 35 secondi veri prima, il tempo di attraversare [proposta] */
export const BRIDGE_UP_HOUR = 4.5;
export const BRIDGE_SIREN_HOUR = 4 + 1 / 6;
/** quanto ci mette ad alzarsi, in ore della notte (una quindicina di secondi veri) */
const BRIDGE_MOVE_HOURS = 0.14;
/** la macchina rimasta di là: lo Zio Tolea la riporta, a pagamento [proposta] */
export const TOW_PRICE = 200;
/** la riva del quartiere: da qui verso est (+x) c'è il lago, e poi Navi */
export const NAVI_SHORE_X = 190;

/** quanto è alzato il ponte: 0 giù, 1 su */
export function bridgeLift(night: boolean, paid: boolean, hour: number) {
  if (!night) return 0;
  if (!paid) return 1;
  return Math.max(0, Math.min(1, (hour - BRIDGE_UP_HOUR) / BRIDGE_MOVE_HOURS));
}
