import {
  GROCERIES,
  TOOLS,
  gearOf,
  isGrocery,
  isMarketTool,
  withOffer,
  offerOf,
  nearCashier,
  L,
  T,
  type GangState,
  type GroceryId,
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
  /** dice a tutti che id ha consumato un pezzo della sua spesa */
  ate(id: string, what: GroceryId): void;
}

/** Le regole dello Sputnik: di giorno, al bancone, coi soldi della cassa. */
export class Market {
  constructor(private readonly host: MarketHost) {}

  /** Compra un pezzo per chi è al bancone; restituisce il motivo se non si può. */
  buy(who: { id: string; name: string; pos: Vec3 }, id: unknown): Txt | null {
    if (!isGrocery(id) && !isMarketTool(id)) return null;
    if (!this.host.isDay())
      return T(() =>
        L(
          'Lo Sputnik è chiuso: apre di giorno',
          'The Sputnik is shut: it opens by day',
          'El Sputnik está cerrado: abre de día',
        ),
      );
    if (!nearCashier(who.pos))
      return T(() =>
        L(
          'Bisogna essere al bancone',
          'You have to be at the counter',
          'Hay que estar en el mostrador',
        ),
      );
    const gang = this.host.gang;
    if (isMarketTool(id)) {
      // un attrezzo (il salame): va nella roba di chi lo compra, come all'armadio
      const gear = gearOf(gang, who.id);
      const o = offerOf(gear, `tool:${id}`)!;
      if (o.owned) return T(() => L('Ce l’hai già', 'You already have it', 'Ya lo tienes'));
      const price = o.price;
      if (gang.money < price)
        return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
      gang.money -= price;
      (gang.gear ??= {})[who.id] = withOffer(gear, `tool:${id}`);
      this.host.gangChanged();
      this.host.toast(
        T(() =>
          L(
            `${who.name} ha comprato allo Sputnik: ${TOOLS[id].name} (${price} lei)`,
            `${who.name} bought at the Sputnik: ${TOOLS[id].name} (${price} lei)`,
            `${who.name} ha comprado en el Sputnik: ${TOOLS[id].name} (${price} lei)`,
          ),
        ),
      );
      return null;
    }
    const g = GROCERIES[id];
    if (gang.money < g.price)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    gang.money -= g.price;
    const mine = ((gang.pantry ??= {})[who.id] ??= {});
    mine[id] = (mine[id] ?? 0) + 1;
    this.host.gangChanged();
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha comprato allo Sputnik: ${GROCERIES[id].name} (${g.price} lei)`,
          `${who.name} bought at the Sputnik: ${GROCERIES[id].name} (${g.price} lei)`,
          `${who.name} ha comprado en el Sputnik: ${GROCERIES[id].name} (${g.price} lei)`,
        ),
      ),
    );
    return null;
  }

  /** Mangia o beve un pezzo della spesa di id (ovunque, giorno o notte); restituisce il motivo se non si può. */
  eat(id: string, what: unknown): Txt | null {
    if (!isGrocery(what)) return null;
    const mine = this.host.gang.pantry?.[id];
    if (!mine?.[what])
      return T(() =>
        L(
          `Non hai ${GROCERIES[what].name}`,
          `You have no ${GROCERIES[what].name}`,
          `No tienes ${GROCERIES[what].name}`,
        ),
      );
    mine[what]! -= 1;
    if (!mine[what]) delete mine[what];
    this.host.gangChanged();
    this.host.ate(id, what);
    return null;
  }
}
