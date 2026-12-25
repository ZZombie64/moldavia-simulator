import { BANK_OUT } from './heistPlan';

/**
 * Gli aiuti per chi sviluppa (client/src/ui/devHour.ts, server/src/room/dev.ts). La password sta nel codice, che è
 * pubblico: è un cancello leggero contro i tasti premuti per sbaglio, non una protezione.
 */
export const DEV_PASSWORD = '1996_dev';
/**
 * tempo: dalla notte al giorno e viceversa; colpo: tutte le preparazioni fatte; banca: durante il colpo, tutti e l'auto
 * davanti alla banca; via: il colpo pronto, cominciato e già davanti alla banca
 */
export type DevAct = 'tempo' | 'colpo' | 'banca' | 'via';

/** davanti alla porta di strada: chi gioca in fila, dietro l'auto (e la moto) col muso verso il ponte */
export const DEV_BANK = {
  x: BANK_OUT.strada.x,
  z: BANK_OUT.strada.z + 3,
  car: { pos: [434, 0.6, -63] as [number, number, number], yaw: Math.PI },
  moto: { pos: [441, 0, -63] as [number, number, number], yaw: Math.PI },
};
