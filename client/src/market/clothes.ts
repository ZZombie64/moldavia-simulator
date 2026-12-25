import {
  CLERK_NAME,
  L,
  OUTFIT,
  clothesShopName,
  gearOf,
  ownsCloth,
  type GangState,
  type Outfit,
} from '@game/shared';
import { sfx } from '../audio/sfx';

// Il bancone del negozio di vestiti: di giorno Franciscu Conturv vende i vestiti coi soldi della cassa della
// banda (deciso da Phil, 15 dicembre: l'armadio del garage mostra solo quelli già comprati). Le regole stanno
// nel server (`buyGear` in server/src/room.ts: di giorno, al bancone); qui c'è solo il catalogo coi prezzi.
// I pezzi si leggono da OUTFIT in shared: se se ne aggiungono, compaiono da soli.

export interface ClothesDeps {
  selfId: string;
  gang(): GangState;
  /** `vest:<pezzo>:<indice>`, come all'armadio */
  buy(id: string): void;
}

/** il nome di ogni scheda; un pezzo nuovo senza nome qui si vede col suo nome nel codice */
const PART_NAME: Record<string, () => string> = {
  hat: () => L('CAPPELLI', 'HATS', 'GORROS'),
  jacket: () => L('GIACCHE', 'JACKETS', 'CHAQUETAS'),
  shirt: () => L('MAGLIETTE', 'T-SHIRTS', 'CAMISETAS'),
  pants: () => L('PANTALONI', 'TROUSERS', 'PANTALONES'),
  shoes: () => L('SCARPE', 'SHOES', 'ZAPATOS'),
  extra: () => L('TOCCO FINALE', 'FINISHING TOUCH', 'TOQUE FINAL'),
  neck: () => L('AL COLLO', 'NECK', 'AL CUELLO'),
  hands: () => L('MANI', 'HANDS', 'MANOS'),
};
const hex = (c: [number, number, number]) =>
  `#${c
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

export class ClothesShop {
  private readonly panel = document.createElement('div');
  private open = false;
  private part: keyof Outfit = 'jacket';

  constructor(
    private readonly d: ClothesDeps,
    signal: AbortSignal,
  ) {
    this.panel.id = 'clothes';
    this.panel.className = 'foglio hidden';
    document.body.appendChild(this.panel);
    signal.addEventListener('abort', () => this.panel.remove());
    this.panel.addEventListener(
      'click',
      (e) => {
        const b = (e.target as HTMLElement).closest('button');
        if (!b) return;
        if (b.dataset.part) {
          this.part = b.dataset.part as keyof Outfit;
          return this.render();
        }
        if (!b.dataset.buy) return;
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

  /** la banda è cambiata (ho comprato, o un altro ha speso): cassa e vestiti nuovi */
  refresh() {
    if (this.open) this.render();
  }

  private render() {
    const g = this.d.gang();
    const gear = gearOf(g, this.d.selfId);
    const parts = Object.keys(OUTFIT) as (keyof Outfit)[];
    const tabs = parts
      .map(
        (p) =>
          `<button data-part="${p}" class="${p === this.part ? 'on' : ''}">${PART_NAME[p]?.() ?? p.toUpperCase()}</button>`,
      )
      .join('');
    const cards = OUTFIT[this.part]
      .map((o, i) => {
        // quello che c'è già (gratis o comprato) non si vende
        const mine = ownsCloth(gear, this.part, i);
        const swatch = o.color
          ? `<i class="swatch" style="background:${hex(o.color)}"></i>`
          : '<i class="swatch none"></i>';
        const btn = mine
          ? `<button class="buy" disabled>${L('CE L’HAI', 'OWNED', 'LO TIENES')}</button>`
          : `<button class="buy" data-buy="vest:${this.part}:${i}" ${g.money < o.price ? 'disabled' : ''}>${o.price} lei</button>`;
        return `<div class="card${mine ? ' off' : ''}">${swatch}<div><b>${o.name}</b></div>${btn}</div>`;
      })
      .join('');
    this.panel.innerHTML =
      `<h2>${L('VESTITI', 'CLOTHES', 'ROPA')}</h2>` +
      `<p class="sub">${clothesShopName()}</p>` +
      `<p class="sub">${L(`Al bancone ${CLERK_NAME} · quello che compri va nell’armadio del garage`, `${CLERK_NAME} at the counter · what you buy goes in the garage wardrobe`, `En el mostrador, ${CLERK_NAME} · lo que compras va al armario del garaje`)}</p>` +
      `<p class="cassa">${L('CASSA DELLA BANDA', 'GANG CASH', 'CAJA DE LA BANDA')} ${g.money} LEI</p>` +
      `<div class="tabs">${tabs}</div>` +
      `<div class="body">${cards}</div>` +
      `<p class="foot">${L('E o ESC chiude', 'E or ESC closes', 'E o ESC cierra')}</p>`;
  }
}
