import {
  ITEM_ROOMS,
  ITEMS,
  ROOM_NEAR,
  shapeCells,
  type ItemKind,
  type RoomKind,
} from '@game/shared';
import type { LootSpot, SpotKind } from '../world/apartments/apartment';

/** che posti vuole un oggetto, in ordine; gli altri a seconda di quanto è grosso */
const PREFER: Partial<Record<ItemKind, SpotKind[]>> = {
  televisore: ['tv', 'floor'],
  tappeto: ['carpet', 'floor'],
  samovar: ['surface', 'floor'],
  radioSovietica: ['surface', 'floor'],
  pelliccia: ['floor'],
  termosifone: ['termosifone'],
};

/** i posti che vanno bene per tutti (tappeto, televisore e termosifone hanno i loro) */
const plain = (s: LootSpot) => s.kind !== 'carpet' && s.kind !== 'tv' && s.kind !== 'termosifone';

/**
 * Sceglie il posto di un oggetto fra quelli liberi, in modo deterministico (`n` viene dal seme della notte):
 * prima nelle stanze sue (ITEM_ROOMS), poi in quelle vicine di senso (ROOM_NEAR), mai a caso. Torna anche se
 * è finito in una stanza di ripiego, per le prove. Il posto scelto lo toglie da `free`.
 */
export function pickSpot(
  free: LootSpot[],
  kind: ItemKind,
  n: number,
): { spot: LootSpot | undefined; fallback: boolean } {
  const rooms = ITEM_ROOMS[kind];
  const cells = shapeCells(ITEMS[kind].shape).length;
  const prefer = PREFER[kind] ?? (cells >= 4 ? ['floor', 'surface'] : ['surface', 'floor']);
  const near: RoomKind[] = [];
  for (const r of rooms)
    for (const x of ROOM_NEAR[r]) if (!rooms.includes(x) && !near.includes(x)) near.push(x);
  const take = (spot: LootSpot | undefined, fallback: boolean) => {
    if (spot) free.splice(free.indexOf(spot), 1);
    return { spot, fallback };
  };
  for (const [set, fallback] of [
    [rooms, false],
    [near, true],
  ] as const) {
    for (const k of prefer) {
      const c = free.filter((s) => s.kind === k && set.includes(s.room));
      if (c.length) return take(c[n % c.length], fallback);
    }
  }
  // l'ultimo ripiego (case piccolissime piene di roba): un posto qualsiasi fuori dal bagno, il primo della lista
  if (kind === 'termosifone') return { spot: undefined, fallback: true };
  return take(free.find((s) => plain(s) && s.room !== 'bagno') ?? free.find(plain), true);
}
