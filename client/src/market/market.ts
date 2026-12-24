import {
  CASHIER_NAME,
  GROCERIES,
  GROCERY_IDS,
  L,
  MARKET_NAME,
  MARKET_TOOLS,
  TOOLS,
  gearOf,
  type GangState,
  type GroceryId,
  type MarketToolId,
} from '@game/shared';
import { sfx } from '../audio/sfx';

// Il bancone dello Sputnik: di giorno Filipp Rotonov vende alette di pollo, acqua e acquamelone coi
// soldi della cassa della banda. Le regole (prezzi, chi può comprare) stanno nel server, in
// server/src/market.ts; qui c'è solo il cartellino con i prezzi e il bottone per comprare.

export interface MarketDeps {
  selfId: string;
  gang(): GangState;
  buy(id: GroceryId | MarketToolId): void;
}

export class Market {
  private readonly panel = document.createElement('div');
  private open = false;

  constructor(
    private readonly d: MarketDeps,
    signal: AbortSignal,
  ) {
    this.panel.id = 'market';
    this.panel.className = 'foglio hidden';
    document.body.appendChild(this.panel);
    signal.addEventListener('abort', () => this.panel.remove());
    this.panel.addEventListener(
      'click',
      (e) => {
        const b = (e.target as HTMLElement).closest('button');
        const id = b?.dataset.buy as GroceryId | MarketToolId | undefined;
        if (!id) return;
        sfx.stash();
        this.d.buy(id);
      },
      { signal },
    );
  }

  get isOpen() {
    return this.open;
  }

  show() {
    this.open = true;
    this.panel.classList.remove('hidden');
    document.exitPointerLock?.();
    this.render();
  }

  close() {
    this.open = false;
    this.panel.classList.add('hidden');
  }

  /** la banda è cambiata (ho comprato, o un altro ha speso): cassa e spesa nuove */
  refresh() {
    if (this.open) this.render();
  }

  private render() {
    const g = this.d.gang();
    const mine = g.pantry?.[this.d.selfId] ?? {};
    const cards = GROCERY_IDS.map((id) => {
      const it = GROCERIES[id];
      const n = mine[id] ?? 0;
      const have = n ? ` · ${L(`ne hai ${n}`, `you have ${n}`, `tienes ${n}`)}` : '';
      return (
        `<div class="card"><div><b>${it.name}</b><small>${it.desc}${have}</small></div>` +
        `<button class="buy" data-buy="${id}" ${g.money < it.price ? 'disabled' : ''}>${it.price} lei</button></div>`
      );
    }).join('');
    // gli attrezzi (il salame): uno solo, va nella roba di chi lo compra
    const gear = gearOf(g, this.d.selfId);
    const tools = MARKET_TOOLS.map((id) => {
      const it = TOOLS[id];
      const has = gear.tools.includes(id);
      const btn = has
        ? `<button class="buy" disabled>${L('CE L’HAI', 'OWNED', 'LO TIENES')}</button>`
        : `<button class="buy" data-buy="${id}" ${g.money < it.price ? 'disabled' : ''}>${it.price} lei</button>`;
      return `<div class="card"><div><b>${it.name}</b><small>${it.desc}</small></div>${btn}</div>`;
    }).join('');
    this.panel.innerHTML =
      `<h2>${MARKET_NAME}</h2>` +
      `<p class="sub">${L(`Minimarket · alla cassa ${CASHIER_NAME}`, `Minimarket · ${CASHIER_NAME} at the till`, `Minimercado · en la caja, ${CASHIER_NAME}`)}</p>` +
      `<p class="cassa">${L('CASSA DELLA BANDA', 'GANG CASH', 'CAJA DE LA BANDA')} ${g.money} LEI</p>` +
      `<div class="body">${cards}${tools}</div>` +
      `<p class="foot">${L('E o ESC chiude', 'E or ESC closes', 'E o ESC cierra')}</p>`;
  }
}
