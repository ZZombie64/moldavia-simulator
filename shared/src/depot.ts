import type { GarageLevel } from './garage';
import type { ItemKind } from './items';

// La stash [chiesta da Phil, 1 gennaio]: lo scaffale del garage dove finisce la roba pesante riportata la notte. All'alba ci
// va da sola, quella che vale di più per prima; quella che non ci sta la compra lo Zio Tolea come sempre. Di giorno la si
// porta allo Sputnik, che paga meglio. Le regole stanno in server/src/room/depot.ts, lo scaffale in
// client/src/world/garage/depot.ts. Nel codice si chiama «depot»: `stash` è già il bancone dove si lascia la roba la notte.

/** quante cose ci stanno [deciso: 3 nel box; le altre: proposta] */
export const DEPOT_SIZE: Record<GarageLevel, number> = { 1: 3, 2: 6, 3: 9 };
/** quanto paga lo Sputnik del valore: lo Zio Tolea ne dà 0,6 (FENCE_CUT), e si stufa [proposta] */
export const SPUTNIK_CUT = 0.9;

export const DEPOT = 'deposito';
/** il nome di una cosa nella stash dice tutto: che cos'è, quanto vale (a Navi di più), e un numero per distinguerle */
export const depotId = (kind: ItemKind, value: number, n: number) =>
  `${DEPOT}:${kind}:${value}:${n}`;
export function depotItem(id: string): { kind: ItemKind; value: number } | null {
  const [from, kind, value, n] = id.split(':');
  if (from !== DEPOT || !kind || !/^\d{1,6}$/.test(value ?? '') || !n) return null;
  return { kind: kind as ItemKind, value: Number(value) };
}
/** quanto la paga lo Sputnik */
export const sputnikPays = (id: string) => Math.round((depotItem(id)?.value ?? 0) * SPUTNIK_CUT);
