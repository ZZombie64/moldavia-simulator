import { L } from './lang';
import { OUTFIT } from './gear';
import { fullOutfit, type Outfit } from './index';

// La festa di nozze, le regole di tutti e due (Phil, 31 dicembre: «è poco intuitivo sapere cosa puoi indossare per
// andarci»): cosa ci si mette, scritto una volta sola. Lo leggono la lavagna, la cartina, l'armadio, il negozio e la
// festa stessa (client/src/game/party.ts).

/** il passamontagna, fra i tocchi finali (il suo posto in OUTFIT.extra): a un matrimonio la faccia si vede */
export const MASK = 9;

/** un pezzo va bene per le nozze: ogni giacca e ogni paio di scarpe comprati, meno il corpetto tattico [proposta] */
export function weddingCloth(part: keyof Outfit, i: number) {
  const o = OUTFIT[part][i];
  return (
    !!o &&
    (part === 'jacket' || part === 'shoes') &&
    o.price > 0 &&
    !('shape' in o && o.shape === 'tattica')
  );
}
export type WeddingPiece = 'giacca' | 'scarpe' | 'volto';
/** quello che manca per passare da invitato (vuoto: va bene così) */
export function weddingLack(worn?: Partial<Outfit>): WeddingPiece[] {
  const o = fullOutfit(worn);
  return [
    ...(weddingCloth('jacket', o.jacket) ? [] : (['giacca'] as const)),
    ...(weddingCloth('shoes', o.shoes) ? [] : (['scarpe'] as const)),
    ...(o.extra === MASK ? (['volto'] as const) : []),
  ];
}
/** la regola, in una riga */
export const weddingRule = () =>
  L(
    'una giacca e un paio di scarpe comprate (non quelle gratis), a volto scoperto',
    'a jacket and a pair of shoes you bought (not the free ones), face uncovered',
    'una chaqueta y unos zapatos comprados (no los gratis), a cara descubierta',
  );
const LACK: Record<WeddingPiece, () => string> = {
  giacca: () => L('una giacca comprata', 'a bought jacket', 'una chaqueta comprada'),
  scarpe: () => L('un paio di scarpe comprate', 'bought shoes', 'unos zapatos comprados'),
  volto: () =>
    L('togliere il passamontagna', 'taking the balaclava off', 'quitarte el pasamontañas'),
};
/** «una giacca comprata e un paio di scarpe comprate» */
export const lackText = (lack: WeddingPiece[]) =>
  lack.map((k) => LACK[k]()).join(L(' e ', ' and ', ' y '));

/** quello che si prende dallo stender accanto al tendone: vale fino all'alba, non resta di nessuno [proposta] */
export function borrowed(worn?: Partial<Outfit>): Outfit {
  const o = fullOutfit(worn);
  return {
    ...o,
    jacket: weddingCloth('jacket', o.jacket)
      ? o.jacket
      : OUTFIT.jacket.findIndex((j) => j.shape === 'abito'),
    shoes: weddingCloth('shoes', o.shoes) ? o.shoes : 1,
    extra: o.extra === MASK ? 0 : o.extra,
  };
}

/** la rissa finisce se chi hanno visto rubare non lo vede più nessuno per tanto (ms) [proposta] */
export const PARTY_CALM_MS = 15_000;
/** ogni quanto, al più, qualcuno va a vedere cos'è stato quel rumore in casa (ms) [proposta] */
export const PARTY_CHECK_MS = 25_000;
