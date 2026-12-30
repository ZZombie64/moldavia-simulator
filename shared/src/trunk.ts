import { carKind, type CarKind } from './carParts';
import { ITEMS, type ItemKind } from './items';
import type { GangState } from './index';

// Il carico dei mezzi della banda [deciso da Phil, 30 dicembre: il sistema del furgone su tutte le macchine, e dentro ci va
// solo la roba pesante, quella che nelle borse non entra]. Un posto per ogni cosa, grossa o piccola. Numeri: [proposta].
// Chi carica e scarica: server/src/room/trunk.ts; come si vede: client/src/items/hold.ts.

/** quante cose pesanti ci stanno: la berlina ha il baule più largo di quello dell'auto della fuga, il furgone il vano */
export const TRUNK: Record<CarKind, number> = { berlina: 4, fuga: 3, furgone: 10 };
/** quante in più nel furgone con gli scaffali */
export const TRUNK_SHELVES = 4;
/** fin dove si sta «dietro» a un mezzo per caricarlo: la coda, dal centro */
export const TRUNK_TAIL: Record<CarKind, number> = { berlina: -2.1, fuga: -2.1, furgone: -2.55 };

type Owner = Pick<GangState, 'van' | 'getaway'>;
export const trunkSpace = (gang: Owner, kind = carKind(gang)) =>
  TRUNK[kind] + (kind === 'furgone' && gang.van?.parts?.includes('scaffali') ? TRUNK_SHELVES : 0);
/** ci va solo quello che si porta a due mani */
export const fitsTrunk = (kind: ItemKind) => !!ITEMS[kind].hands;
