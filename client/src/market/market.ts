import {
  CASHIER_NAME,
  GROCERIES,
  GROCERY_IDS,
  L,
  MARKET_NAME,
  MARKET_TOOLS,
  TOOLS,
  gearOf,
  offerOf,
  type GangState,
} from '@game/shared';
import { wearBar } from '../ui/screens';
import { Shop, buyButton, type ShopDeps, type ShopPage } from './shop';

// Il bancone dello Sputnik: di giorno Filipp Rotonov vende alette di pollo, acqua e acquamelone coi
// soldi della cassa della banda. Le regole (prezzi, chi può comprare) stanno nel server, in
// server/src/market.ts; qui c'è solo il cartellino con i prezzi e il bottone per comprare.

export class Market extends Shop {
  constructor(d: ShopDeps, signal: AbortSignal) {
    super('market', d, signal);
  }

  protected page(g: GangState): ShopPage {
    const mine = g.pantry?.[this.d.selfId] ?? {};
    const cards = GROCERY_IDS.map((id) => {
      const it = GROCERIES[id];
      const n = mine[id] ?? 0;
      const have = n ? ` · ${L(`ne hai ${n}`, `you have ${n}`, `tienes ${n}`)}` : '';
      return (
        `<div class="card"><div><b>${it.name}</b><small>${it.desc}${have}</small></div>` +
        buyButton(id, it.price, g) +
        '</div>'
      );
    }).join('');
    // gli attrezzi (il salame): uno solo, va nella roba di chi lo compra
    const gear = gearOf(g, this.d.selfId);
    const tools = MARKET_TOOLS.map((id) => {
      const it = TOOLS[id];
      const has = gear.tools.includes(id);
      const o = offerOf(gear, `tool:${id}`)!;
      const btn = o.owned
        ? `<button class="buy" disabled>${L('CE L’HAI', 'OWNED', 'LO TIENES')}</button>`
        : buyButton(id, o.price, g);
      return `<div class="card"><div><b>${it.name}</b><small>${it.desc}${wearBar(id, has ? gear : undefined)}</small></div>${btn}</div>`;
    }).join('');
    return {
      title: MARKET_NAME,
      subs: [
        L(
          `Minimarket · alla cassa ${CASHIER_NAME}`,
          `Minimarket · ${CASHIER_NAME} at the till`,
          `Minimercado · en la caja, ${CASHIER_NAME}`,
        ),
      ],
      cards: `${cards}${tools}`,
    };
  }
}
