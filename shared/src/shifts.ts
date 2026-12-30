import { DAY_HOURS, DAY_REAL_MS, NIGHT_HOURS, NIGHT_REAL_MS, NIGHT_START_HOUR } from './index';
import { L } from './lang';
import { hashSeed, mulberry32 } from './rng';

// I turni della fabbrica di Navi (docs/turni-navi.md): alla sirena delle 14 e delle 2 un turno entra e l'altro esce. Lo
// dice solo l'orologio del giorno o della notte, uguale per tutti. Di notte vale anche per le case dei portuali: chi ci
// abita è al lavoro, per strada, sveglio o a letto secondo l'ora.

export const SHIFT_HOUR = { day: 14, night: 2 };

/** secondi veri di un'ora della notte (una funzione: qui index.ts non è ancora pronto) */
const hourS = () => NIGHT_REAL_MS / NIGHT_HOURS / 1000;
/** a che secondo della notte è quell'ora, e viceversa */
export const nightSecs = (hour: number) => (hour - NIGHT_START_HOUR) * hourS();
export const nightHour = (secs: number) => NIGHT_START_HOUR + secs / hourS();

/** secondi veri passati dalla sirena (negativi: deve ancora suonare) */
export const sinceShift = (night: boolean, hour: number) =>
  night
    ? (hour - SHIFT_HOUR.night) * hourS()
    : ((hour - SHIFT_HOUR.day) * DAY_REAL_MS) / DAY_HOURS / 1000;

// ---- le case dei portuali

/** `notte`: in casa fino all'ora di uscire, poi vuota. `sera`: vuota finché non rientra */
export type Shift = 'notte' | 'sera';
/** l'orario di una persona, in secondi della notte: quando esce dalla porta di casa, o quando ci rientra */
export interface Outing {
  leaves?: number;
  returns?: number;
  /** la moglie resta in casa, sveglia */
  wife?: boolean;
  /** quanto sta su prima di mettersi giù (s); senza, WIND_DOWN */
  wind?: number;
}
export interface HomeShift extends Outing {
  shift: Shift;
}

/** quante case hanno chi fa la notte e chi fa la sera; le altre riposano [proposta] */
const NIGHT_ODDS = 0.36;
const LATE_ODDS = 0.3;
/** fra che ore esce chi fa la notte, e fra che ore rientra chi ha fatto la sera (la notte della paga passa al circolo) */
const LEAVES = [1 + 20 / 60, 1 + 35 / 60] as const;
const RETURNS = [2 + 25 / 60, 2 + 50 / 60] as const;
const RETURNS_PAY = [3 + 5 / 60, 3 + 35 / 60] as const;
const WIFE_ODDS = 0.35;
const WIFE_ODDS_PAY = 0.65;
/** tornato a casa sta su per tanto (s), poi dorme come un sasso: sente solo questa parte del rumore */
export const WIND_DOWN = 45;
export const DEEP_SLEEP = 0.5;

/** una notte su quattro è quella della paga [proposta] */
const PAY_ODDS = 0.25;
export const payNight = (seed: number) => mulberry32(hashSeed(seed, 'paga'))() < PAY_ODDS;

/** Il turno di una casa dei portuali stanotte, o null se lì nessuno lavora. */
export function rollShift(seed: number, apt: string): HomeShift | null {
  const r = mulberry32(hashSeed(seed, `${apt}/turno`));
  const k = r();
  const pay = payNight(seed);
  const at = ([a, b]: readonly [number, number]) => nightSecs(a + r() * (b - a));
  if (k < NIGHT_ODDS) {
    const leaves = at(LEAVES);
    return { shift: 'notte', leaves, wife: r() < (pay ? WIFE_ODDS_PAY : WIFE_ODDS) };
  }
  if (k < NIGHT_ODDS + LATE_ODDS)
    return { shift: 'sera', returns: at(pay ? RETURNS_PAY : RETURNS) };
  return null;
}

// ---- il figlio grande delle villette

/** in quante villette aperte c'è un figlio che stasera è al bar, e fra che ore torna [proposta] */
const SON_ODDS = 0.5;
const SON_BACK = [1.75, 3] as const;
/** Il figlio grande di una villetta: quando torna dal bar, o null se lì non c'è. Crolla subito a dormire */
export function rollSon(seed: number, villa: string): Outing | null {
  const r = mulberry32(hashSeed(seed, `${villa}/figlio`));
  if (r() >= SON_ODDS) return null;
  return { returns: nightSecs(SON_BACK[0] + r() * (SON_BACK[1] - SON_BACK[0])), wind: 8 };
}

/** dov'è: `via` al lavoro o per strada, `sveglio` in piedi per casa, `dorme` a letto */
export type Whereabouts = 'via' | 'sveglio' | 'dorme';
/** Dov'è chi ha un orario, a quel secondo della notte. `off`: l'orario è saltato (lo si è disturbato), resta in casa sveglio */
export function outingAt(o: Outing, secs: number, off = false): Whereabouts {
  if (off) return 'sveglio';
  if (o.leaves !== undefined) return secs < o.leaves ? 'sveglio' : 'via';
  const home = o.returns ?? 0;
  return secs < home ? 'via' : secs < home + (o.wind ?? WIND_DOWN) ? 'sveglio' : 'dorme';
}

// ---- la soffiata dello Zio Tolea

/** quanto costa sapere chi fa la notte, col ponte già pagato, e quante case dice [proposta] */
export const SHIFT_TIP_PRICE = 100;
export const SHIFT_TIPS = 3;

/** «2:35», arrotondata ai cinque minuti */
export function clockText(secs: number) {
  const m = Math.round((nightHour(secs) * 60) / 5) * 5;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
}
/** «vuota dalle 1:30», «vuota fino alle 2:35» */
export const outingText = (o: Outing) =>
  o.leaves !== undefined
    ? L(
        `vuota dalle ${clockText(o.leaves)}`,
        `empty from ${clockText(o.leaves)}`,
        `vacía desde las ${clockText(o.leaves)}`,
      )
    : L(
        `vuota fino alle ${clockText(o.returns ?? 0)}`,
        `empty until ${clockText(o.returns ?? 0)}`,
        `vacía hasta las ${clockText(o.returns ?? 0)}`,
      );
