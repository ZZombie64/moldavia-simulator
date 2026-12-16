import {
  DEALER_NAME,
  DEALER_STOCK,
  L,
  RANKS,
  offerOf,
  gearOf,
  rankOf,
  type GangState,
  type Role,
} from '@game/shared';
import { sfx } from '../audio/sfx';

// Il venditore d'armi del garage aperto nel palazzo 12 (Davide, 16 dicembre): di giorno vende le armi coi soldi
// della cassa della banda; l'armadio del covo mostra solo quelle già comprate. Le regole stanno nel server
// (`buyGear` in server/src/room.ts: di giorno, vicino a lui); qui c'è solo il listino. Come il negozio di vestiti.

export interface ArmsDeps {
  selfId: string;
  gang(): GangState;
  /** il mio ruolo: le armi le compra solo l'Armato */
  role(): Role | null;
  /** come all'armadio: 'fucile' */
  buy(id: string): void;
}

export class ArmsShop {
  private readonly panel = document.createElement('div');
  private open = false;

  constructor(
    private readonly d: ArmsDeps,
    signal: AbortSignal,
  ) {
    this.panel.id = 'arms';
    this.panel.className = 'hidden';
    document.body.appendChild(this.panel);
    signal.addEventListener('abort', () => this.panel.remove());
    this.panel.addEventListener(
      'click',
      (e) => {
        const b = (e.target as HTMLElement).closest('button');
        if (!b?.dataset.buy) return;
        sfx.stash();
        this.d.buy(b.dataset.buy);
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

  /** la banda è cambiata (ho comprato, o un altro ha speso): cassa e armi nuove */
  refresh() {
    if (this.open) this.render();
  }

  private render() {
    const g = this.d.gang();
    const gear = gearOf(g, this.d.selfId);
    const rank = rankOf(g);
    const gunman = this.d.role() === 'armato';
    const cards = DEALER_STOCK.map((id) => {
      const o = offerOf(gear, id)!;
      const locked = rank < o.rank;
      // le armi comprate restano tue: quale portare si sceglie all'armadio (Phil, 16 dicembre)
      const btn = o.owned
        ? `<button class="buy" disabled>${L('CE L’HAI', 'YOURS')}</button>`
        : !gunman
          ? `<i class="lock">${L('SOLO ARMATO', 'GUNMAN ONLY')}</i>`
          : locked
            ? `<i class="lock">${RANKS[o.rank]!.name}</i>`
            : `<button class="buy" data-buy="${id}" ${g.money < o.price ? 'disabled' : ''}>${o.price} lei</button>`;
      return `<div class="card${o.owned ? ' off' : ''}"><div><b>${o.name}</b><small>${o.desc}</small></div>${btn}</div>`;
    }).join('');
    this.panel.innerHTML =
      `<h2>${L('ARMI', 'WEAPONS')}</h2>` +
      `<p class="sub">${L(`${DEALER_NAME}, nel garage aperto del palazzo 12 · solo per l’Armato: restano tue, e all’armadio scegli quale portare`, `${DEALER_NAME}, in the open garage of block 12 · Gunman only: they stay yours, pick which to carry at the wardrobe`)}</p>` +
      `<p class="sub">${L('CASSA DELLA BANDA', 'GANG CASH')} ${g.money} LEI</p>` +
      `<div class="body">${cards}</div>` +
      `<p class="foot">${L('E o ESC chiude', 'E or ESC closes')}</p>`;
  }
}
