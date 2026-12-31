import type { GangState } from './index';

// La quota della settimana [deciso da Phil, 31 dicembre; cifre: proposta] (docs/design.md, «La quota»): ogni sette notti la
// banda versa allo Zio Tolea una cifra che sale di settimana in settimana, fino a un tetto. Si versa di giorno, quando e
// quanto si vuole. Una settimana mancata è un avviso, la seconda con l'avviso addosso è game over; tre pagate di fila lo
// tolgono. Conti e soldi li tiene il server (server/src/room/quota.ts).

export const WEEK_NIGHTS = 7;
/** in quattro o cinque, settimana per settimana: l'ultima è il tetto */
export const QUOTAS = [600, 1000, 1500, 2100, 2800, 3600, 4500, 5000] as const;
/** in meno persone si paga meno: da soli, in due, in tre, in quattro, in cinque */
export const QUOTA_SHARE = [0.5, 0.7, 0.85, 1, 1] as const;
/** quante settimane pagate di fila tolgono l'avviso */
export const CLEAN_WEEKS = 3;

export interface Quota {
  /** quante settimane sono state pagate: decide la cifra */
  week: number;
  /** notti già passate di questa settimana; a sette è l'ultimo giorno per versare */
  night: number;
  /** quanti sono in banda: chi c'era la prima notte, meno chi poi è mancato. Prima della prima notte non c'è */
  crew?: number;
  paid: number;
  /** una settimana è già mancata */
  warned?: true;
  /** settimane pagate di fila */
  streak: number;
}

/** com'è finita la settimana; tolto: pagata, e se ne va l'avviso */
export type QuotaEnd = 'pagata' | 'tolto' | 'avviso' | 'fine';
/** la riga del resoconto dell'alba */
export interface QuotaNews {
  due: number;
  paid: number;
  /** notti che restano; 0: è l'ultimo giorno */
  left: number;
  end?: QuotaEnd;
}

/** la quota di una banda: quelle di prima, e quelle nuove, partono dalla prima settimana */
export const quotaOf = (gang: Pick<GangState, 'quota'>): Quota =>
  gang.quota ?? { week: 0, night: 0, paid: 0, streak: 0 };

/** quanto si deve in tutto questa settimana; people: quanti sono adesso, se la settimana non è ancora cominciata */
export function quotaDue(q: Quota, people: number) {
  const n = Math.max(1, Math.min(QUOTA_SHARE.length, q.crew ?? people));
  return Math.round((QUOTAS[Math.min(q.week, QUOTAS.length - 1)]! * QUOTA_SHARE[n - 1]!) / 10) * 10;
}
/** quanto manca */
export const quotaLeft = (q: Quota, people: number) => Math.max(0, quotaDue(q, people) - q.paid);
