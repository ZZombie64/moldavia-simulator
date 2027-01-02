import * as THREE from 'three';
import {
  CASHIER_NAME,
  GROCERIES,
  GROCERY_IDS,
  ITEMS,
  L,
  MARKET_NAME,
  MARKET_TOOLS,
  TOOLS,
  gearOf,
  offerOf,
  wishPrice,
  type GangState,
  type PlayerState,
} from '@game/shared';
import { wishTime } from '../game/map/tips';
import { wearBar } from '../ui/screens';
import { createCounter, frameCounter, type Good } from './counter';
import { Shop, buyButton, type ShopDeps, type ShopPage } from './shop';

// Il bancone dello Sputnik: di giorno Filipp Rotonov vende alette di pollo, acqua e acquamelone coi
// soldi della cassa della banda. Le regole (prezzi, chi può comprare) stanno nel server, in
// server/src/market.ts; qui c'è il cartellino con i prezzi, e l'oggetto che si guarda sta sul bancone (counter.ts).

interface MarketDeps extends ShopDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  players(): readonly PlayerState[];
}
const GOODS: readonly Good[] = [...GROCERY_IDS, ...MARKET_TOOLS];

export class Market extends Shop<MarketDeps> {
  private readonly counter = createCounter(this.d.scene, this.d.camera);
  /** quello che si sta guardando */
  private look: Good = GOODS[0]!;
  /** quanti pezzi ha ognuno: se crescono, li ha appena comprati */
  private had = this.count();

  constructor(d: MarketDeps, signal: AbortSignal) {
    super('market', d, signal);
    const pick = (e: Event) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-good]')?.dataset.good;
      if (!id || id === this.look) return;
      this.look = id as Good;
      this.counter.show(this.look);
      for (const c of this.panel.querySelectorAll<HTMLElement>('[data-good]'))
        c.classList.toggle('try', c.dataset.good === id);
    };
    // col mouse basta passarci sopra, col dito si tocca
    for (const t of ['pointerover', 'click', 'focusin'])
      this.panel.addEventListener(t, pick, { signal });
    signal.addEventListener('abort', () => this.counter.dispose());
  }

  private count() {
    const g = this.d.gang();
    const had = new Map<string, number>();
    for (const [who, mine] of Object.entries(g.pantry ?? {}))
      for (const id of GROCERY_IDS) had.set(`${who} ${id}`, mine[id] ?? 0);
    for (const who of Object.keys(g.gear ?? {}))
      for (const id of MARKET_TOOLS)
        had.set(`${who} ${id}`, gearOf(g, who).tools.includes(id) ? 1 : 0);
    return had;
  }

  override show() {
    super.show();
    this.counter.show(this.look);
  }

  override close() {
    super.close();
    this.counter.show(null);
  }

  override refresh() {
    super.refresh();
    const now = this.count();
    for (const [key, n] of now) {
      if (n <= (this.had.get(key) ?? 0)) continue;
      const cut = key.lastIndexOf(' ');
      const [who, id] = [key.slice(0, cut), key.slice(cut + 1) as Good];
      if (who === this.d.selfId) {
        if (this.isOpen) this.counter.sell(id, null);
        continue;
      }
      const p = this.d.players().find((o) => o.id === who);
      if (p) this.counter.sell(id, p.pos);
    }
    this.had = now;
  }

  /** dopo il giocatore: col foglio aperto la videocamera guarda il bancone */
  update(dt: number) {
    if (this.isOpen) frameCounter(this.d.camera);
    this.counter.update(dt);
  }

  protected page(g: GangState): ShopPage {
    const mine = g.pantry?.[this.d.selfId] ?? {};
    const cards = GROCERY_IDS.map((id) => {
      const it = GROCERIES[id];
      const n = mine[id] ?? 0;
      const have = n ? ` · ${L(`ne hai ${n}`, `you have ${n}`, `tienes ${n}`)}` : '';
      return (
        `<div class="card${id === this.look ? ' try' : ''}" data-good="${id}"><div><b>${it.name}</b><small>${it.desc}${have}</small></div>` +
        buyButton(id, it, g) +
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
        : buyButton(id, o, g);
      return `<div class="card${id === this.look ? ' try' : ''}" data-good="${id}"><div><b>${it.name}</b><small>${it.desc}${wearBar(id, has ? gear : undefined)}</small></div>${btn}</div>`;
    }).join('');
    return {
      title: MARKET_NAME,
      subs: [
        ...(g.wish
          ? [
              L(
                `Cerca: ${ITEMS[g.wish.kind].name}, ${wishPrice(g.wish.kind)} lei, ${wishTime(g.wish.nights)}`,
                `Wants: ${ITEMS[g.wish.kind].name}, ${wishPrice(g.wish.kind)} lei, ${wishTime(g.wish.nights)}`,
                `Busca: ${ITEMS[g.wish.kind].name}, ${wishPrice(g.wish.kind)} lei, ${wishTime(g.wish.nights)}`,
              ),
            ]
          : []),
        L(
          `Minimarket · alla cassa ${CASHIER_NAME}`,
          `Minimarket · ${CASHIER_NAME} at the till`,
          `Minimercado · en la caja, ${CASHIER_NAME}`,
        ),
        L(
          'Compra anche la roba pesante della vostra stash: portategliela in mano',
          'Also buys the heavy stuff from your stash: bring it over by hand',
          'También compra lo pesado de vuestro alijo: llevádselo en mano',
        ),
      ],
      cards: `${cards}${tools}`,
    };
  }
}
