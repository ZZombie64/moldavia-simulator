/**
 * Gli aiuti per chi sviluppa (client/src/ui/devHour.ts, server/src/room/dev.ts). La password sta nel codice, che è
 * pubblico: è un cancello leggero contro i tasti premuti per sbaglio, non una protezione.
 */
export const DEV_PASSWORD = '1996_dev';
/** tempo: dalla notte al giorno e viceversa; colpo: tutte le preparazioni fatte */
export type DevAct = 'tempo' | 'colpo';
