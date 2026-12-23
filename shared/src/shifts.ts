import { DAY_HOURS, DAY_REAL_MS, NIGHT_HOURS, NIGHT_REAL_MS } from './index';

// I turni della fabbrica di Navi (docs/design.md, «L'idea forte: i turni»): alla sirena delle 14 e delle 2 un turno
// entra e l'altro esce. Lo dice solo l'orologio del giorno o della notte, uguale per tutti.

export const SHIFT_HOUR = { day: 14, night: 2 };

/** secondi veri passati dalla sirena (negativi: deve ancora suonare) */
export const sinceShift = (night: boolean, hour: number) =>
  night
    ? ((hour - SHIFT_HOUR.night) * NIGHT_REAL_MS) / NIGHT_HOURS / 1000
    : ((hour - SHIFT_HOUR.day) * DAY_REAL_MS) / DAY_HOURS / 1000;
