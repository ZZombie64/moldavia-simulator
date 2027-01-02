import { depotItem, sputnikPays } from './depot';
import type { GangState } from './index';
import { WEEK_NIGHTS } from './quota';
import { ITEMS, openHomes, rollApartment, type ItemKind } from './items';
import { fitsTrunk } from './trunk';
import { hashSeed, mulberry32 } from './rng';

// Le richieste di Filipp [chieste da Phil, 2 gennaio]: ogni tanto al cassiere dello Sputnik serve una cosa pesante
// precisa, e la paga più del suo valore. Il biglietto è attaccato allo scaffale della stash (client/src/garage/wishNote.ts),
// e fra le soffiate c'è scritto in che casa ce n'è una stanotte. Le regole stanno in server/src/room/depot.ts.

export interface Wish {
  kind: ItemKind;
  /** le notti che restano per rubarla; 0: la si può ancora portare oggi */
  nights: number;
}
/** quante notti si hanno [proposta] */
export const WISH_NIGHTS = 3;
/** quanto paga quello che cerca, del valore: il resto 0,9 (SPUTNIK_CUT) [proposta] */
export const WISH_CUT = 1.5;
/** ogni alba senza un biglietto, quante volte ne scrive uno [proposta] */
export const WISH_ODDS = 0.5;

/** le prime notti non scrive: la banda ha altro a cui pensare [il primo giorno mai: chiesto da Phil] */
export const WISH_FIRST = 2;
/** può scrivere stamattina: una volta a settimana al massimo [chiesto da Phil] */
export const canWish = ({ nights, wishAt }: Pick<GangState, 'nights' | 'wishAt'>) =>
  nights >= WISH_FIRST && nights - (wishAt ?? -WEEK_NIGHTS) >= WEEK_NIGHTS;

/** Filipp che porta il biglietto al garage, la mattina che lo scrive (client/src/npc/filippWalk.ts) */
export interface FilippVisit {
  /** quando se ne va, ora del server (ms): niente, finché nessuno ha finito di vedere la scenetta */
  leaves?: number;
}
/** finita la scenetta aspetta gli altri fuori dal portone, ma non più di così (ms) [proposta] */
export const FILIPP_WAITS = 40_000;

/** quello che può chiedere: il termosifone ce l'hanno tutti */
const HEAVY = (Object.keys(ITEMS) as ItemKind[]).filter(
  (k) => fitsTrunk(k) && ITEMS[k].value && k !== 'termosifone' && k !== 'motoSidecar',
);

type Roll = ReturnType<typeof rollApartment>;
/** in quella casa ce n'è una da portare via, non nascosta e non addosso a qualcuno */
export const hasKind = (roll: Roll, kind: ItemKind) =>
  roll.items.some((i) => i.kind === kind && !i.secret && i.drawer === undefined && !i.carried);

/**
 * Quello che Filipp scrive stamattina, se scrive. `seed`: la prossima notte della banda. Solo roba pesante che stanotte c'è
 * davvero in una casa aperta (e senza sigilli), e che non avete già; la damigiana, che si trova sempre e vale poco, solo se non c'è altro
 */
export function newWish(
  seed: number,
  { depot = [], sealed = {} }: Pick<GangState, 'depot' | 'sealed'> = {},
): Wish | undefined {
  const r = mulberry32(hashSeed(seed, 'filipp'));
  if (r() >= WISH_ODDS) return;
  const have = new Set(depot.map((id) => depotItem(id)?.kind));
  const rolls = openHomes(seed)
    .filter((a) => !sealed[a])
    .map((a) => rollApartment(seed, a));
  const kinds = HEAVY.filter((k) => !have.has(k) && rolls.some((h) => hasKind(h, k)));
  const good = kinds.filter((k) => k !== 'damigiana');
  const kind = (good.length ? good : kinds)[Math.floor(r() * (good.length || kinds.length))];
  return kind && { kind, nights: WISH_NIGHTS };
}

/** quanto promette il biglietto */
export const wishPrice = (kind: ItemKind) => Math.round(ITEMS[kind].value * WISH_CUT);
/** quanto dà Filipp per una cosa della stash: di più se è quella del biglietto */
export function filippPays(id: string, gang: Pick<GangState, 'wish'>) {
  const it = depotItem(id);
  return it && it.kind === gang.wish?.kind ? Math.round(it.value * WISH_CUT) : sputnikPays(id);
}
