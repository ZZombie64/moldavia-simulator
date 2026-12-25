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
import { Shop, buyButton, type ShopDeps, type ShopPage } from './shop';

// Il bancone del negozio di vestiti: di giorno Franciscu Conturv vende i vestiti coi soldi della cassa della
// banda (deciso da Phil, 15 dicembre: l'armadio del garage mostra solo quelli già comprati). Le regole stanno
// nel server (`buyGear` in server/src/room/shops.ts: di giorno, al bancone); qui c'è solo il catalogo coi prezzi.
// I pezzi si leggono da OUTFIT in shared: se se ne aggiungono, compaiono da soli.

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

export class ClothesShop extends Shop {
  private part: keyof Outfit = 'jacket';

  constructor(d: ShopDeps, signal: AbortSignal) {
    super('clothes', d, signal);
  }

  protected override press(b: HTMLButtonElement) {
    if (!b.dataset.part) return super.press(b);
    this.part = b.dataset.part as keyof Outfit;
    this.render();
  }

  protected page(g: GangState): ShopPage {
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
          : buyButton(`vest:${this.part}:${i}`, o, g);
        return `<div class="card${mine ? ' off' : ''}">${swatch}<div><b>${o.name}</b>${o.desc ? `<small>${o.desc}</small>` : ''}</div>${btn}</div>`;
      })
      .join('');
    return {
      title: L('VESTITI', 'CLOTHES', 'ROPA'),
      subs: [
        clothesShopName(),
        L(
          `Al bancone ${CLERK_NAME} · quello che compri va nell’armadio del garage`,
          `${CLERK_NAME} at the counter · what you buy goes in the garage wardrobe`,
          `En el mostrador, ${CLERK_NAME} · lo que compras va al armario del garaje`,
        ),
      ],
      tabs,
      cards,
    };
  }
}
