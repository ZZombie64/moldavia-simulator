import { L, lockOf, type GangState, type Lock } from '@game/shared';
import { priceAndLock } from '../ui/price';
import { panelFoot } from '../ui/keys';
import { sfx } from '../audio/sfx';

// Un bancone dove si compra coi soldi della cassa: il foglio che si apre, si chiude e si riscrive quando la banda
// cambia, e i bottoni col prezzo (`data-buy`). Cosa c'è sul foglio lo dice ogni negozio (`page`): lo Sputnik, i
// vestiti, le armi. Le regole (prezzi, chi può comprare) stanno nel server.

export interface ShopDeps {
  selfId: string;
  gang(): GangState;
  buy(id: string): void;
}

/** quello che c'è scritto sul foglio */
export interface ShopPage {
  title: string;
  /** le righe piccole sotto il titolo */
  subs: string[];
  /** le schede in cima, se ci sono */
  tabs?: string;
  cards: string;
  /** la riga in fondo, se non basta dire come si chiude */
  foot?: string;
}

export abstract class Shop<D extends ShopDeps = ShopDeps> {
  protected readonly panel = document.createElement('div');
  private open = false;

  constructor(
    id: string,
    protected readonly d: D,
    signal: AbortSignal,
  ) {
    this.panel.id = id;
    this.panel.className = 'foglio hidden';
    document.body.appendChild(this.panel);
    signal.addEventListener('abort', () => this.panel.remove());
    this.panel.addEventListener(
      'click',
      (e) => {
        const b = (e.target as HTMLElement).closest('button');
        if (b) this.press(b);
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
    this.render(true);
  }

  close() {
    this.open = false;
    this.panel.classList.add('hidden');
  }

  /** la banda è cambiata (ho comprato, o un altro ha speso): cassa e merce nuove */
  refresh() {
    if (this.open) this.render();
  }

  protected abstract page(gang: GangState): ShopPage;

  protected press(b: HTMLButtonElement) {
    if (!b.dataset.buy) return;
    sfx.stash();
    this.d.buy(b.dataset.buy);
  }

  /** `top`: riparte dall'inizio della lista (una scheda nuova); se no resta dov'era */
  protected render(top = false) {
    const y = top ? 0 : (this.panel.querySelector('.body')?.scrollTop ?? 0);
    const g = this.d.gang();
    const p = this.page(g);
    this.panel.innerHTML =
      `<h2>${p.title}</h2>` +
      p.subs.map((s) => `<p class="sub">${s}</p>`).join('') +
      `<p class="cassa">${L('CASSA DELLA BANDA', 'GANG CASH', 'CAJA DE LA BANDA')} ${g.money} LEI</p>` +
      (p.tabs ? `<div class="tabs">${p.tabs}</div>` : '') +
      `<div class="body">${p.cards}</div>` +
      `<p class="foot">${p.foot ?? panelFoot(L('E o ESC chiude', 'E or ESC closes', 'E o ESC cierra'))}</p>`;
    this.panel.querySelector('.body')!.scrollTop = y;
  }
}

/** il bottone col prezzo: spento se la cassa non basta; o cosa ci vuole prima */
export const buyButton = (id: string, o: Lock & { price: number }, gang: GangState) => {
  const lock = lockOf(gang, o);
  return lock
    ? `<i class="lock">${priceAndLock(o.price, lock)}</i>`
    : `<button class="buy" data-buy="${id}" ${gang.money < o.price ? 'disabled' : ''}>${o.price} lei</button>`;
};
