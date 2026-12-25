import { GARAGE_INFO, garageOf, type GarageLevel } from './garage';
import { RANKS, rankOf } from './gear';
import { L } from './lang';
import { TROPHIES, type TrophyId } from './trophies';
import type { GangState } from './index';

/**
 * Cosa ci vuole per comprare una cosa, oltre ai soldi [chiesto da Phil, 25 dicembre; cosa chiede cosa: proposta]: il grado
 * della banda, il garage, un achievement. Sta scritto accanto al prezzo; qui c'è la regola, uguale per negozi e server. Quello
 * già comprato resta di chi ce l'ha.
 *
 * Coi garage si va a gradini: nel box i primi livelli di tutto, dall'officina i secondi, dal capannone i terzi.
 */
export interface Lock {
  rank?: number;
  garage?: GarageLevel;
  trophy?: TrophyId;
}

/** cosa manca, da far leggere a chi vuole comprare; null: si vende */
export function lockOf(
  gang: Pick<GangState, 'earned' | 'garage' | 'trophies'>,
  { rank = 0, garage = 1, trophy }: Lock,
): string | null {
  if (trophy && !gang.trophies?.[trophy]) {
    const { name } = TROPHIES[trophy];
    return L(`serve il trofeo «${name}»`, `needs the trophy “${name}”`, `hace falta «${name}»`);
  }
  if (rankOf(gang) < rank) {
    const { name } = RANKS[rank]!;
    return L(
      `serve il grado «${name}»`,
      `needs the rank “${name}”`,
      `hace falta el rango «${name}»`,
    );
  }
  if (garageOf(gang) < garage) {
    const { name } = GARAGE_INFO[garage];
    return L(
      `serve il garage «${name}»`,
      `needs the garage “${name}”`,
      `hace falta el garaje «${name}»`,
    );
  }
  return null;
}
