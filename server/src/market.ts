import {
  GROCERIES,
  isGrocery,
  nearCashier,
  L,
  T,
  type GangState,
  type Txt,
  type Vec3,
} from '@game/shared';

/** Quello che il minimarket chiede alla stanza: non la conosce, come il garage. */
export interface MarketHost {
  readonly gang: GangState;
  isDay(): boolean;
  toast(text: Txt): void;
  /** salva la banda e la rimanda a tutti */
  gangChanged(): void;
}

/** Le regole dello Sputnik: di giorno, al bancone, coi soldi della cassa. */
export class Market {
  constructor(private readonly host: MarketHost) {}

  /** Compra un pezzo per chi è al bancone; restituisce il motivo se non si può. */
  buy(who: { id: string; name: string; pos: Vec3 }, id: unknown): Txt | null {
    if (!isGrocery(id)) return null;
    if (!this.host.isDay())
      return T(() =>
        L('Lo Sputnik è chiuso: apre di giorno', 'The Sputnik is shut: it opens by day'),
      );
    if (!nearCashier(who.pos))
      return T(() => L('Bisogna essere al bancone', 'You have to be at the counter'));
    const g = GROCERIES[id];
    const gang = this.host.gang;
    if (gang.money < g.price) return T(() => L('Non bastano i soldi', 'Not enough money'));
    gang.money -= g.price;
    const mine = ((gang.pantry ??= {})[who.id] ??= {});
    mine[id] = (mine[id] ?? 0) + 1;
    this.host.gangChanged();
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha comprato allo Sputnik: ${GROCERIES[id].name} (${g.price} lei)`,
          `${who.name} bought at the Sputnik: ${GROCERIES[id].name} (${g.price} lei)`,
        ),
      ),
    );
    return null;
  }
}
