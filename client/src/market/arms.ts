import {
  DEALER_NAME,
  DEALER_STOCK,
  BOOST_IDS,
  BOOSTS,
  hasBoost,
  type BoostId,
  ROLE_INFO,
  L,
  RANKS,
  offerOf,
  gearOf,
  rankOf,
  type GangState,
  type Role,
} from '@game/shared';
import { Shop, buyButton, type ShopDeps, type ShopPage } from './shop';

// Il venditore d'armi del garage aperto nel palazzo 12 (Davide, 16 dicembre): di giorno vende le armi coi soldi
// della cassa della banda; l'armadio del covo mostra solo quelle già comprate. Le regole stanno nel server
// (`buyGear` in server/src/room/shops.ts: di giorno, vicino a lui); qui c'è solo il listino. Come il negozio di vestiti.

export interface ArmsDeps extends ShopDeps {
  /** il mio ruolo: le armi le compra solo l'Armato */
  role(): Role | null;
}

export class ArmsShop extends Shop<ArmsDeps> {
  constructor(d: ArmsDeps, signal: AbortSignal) {
    super('arms', d, signal);
  }

  protected page(g: GangState): ShopPage {
    const gear = gearOf(g, this.d.selfId);
    const rank = rankOf(g);
    const role = this.d.role();
    // le armi (dell'Armato) e i potenziamenti dei ruoli (Phil, 16 dicembre): ognuno li compra solo il suo ruolo
    const stock = [
      ...DEALER_STOCK.map((id) => ({ id: id as string, role: 'armato' as Role })),
      ...BOOST_IDS.map((b) => ({ id: `boost:${b}`, role: BOOSTS[b].role, needs: BOOSTS[b].needs })),
    ];
    const cards = stock
      .map(({ id, role: who, needs }: { id: string; role: Role; needs?: BoostId }) => {
        const o = offerOf(gear, id)!;
        const locked = rank < o.rank;
        // le armi comprate restano tue: quale portare si sceglie all'armadio (Phil, 16 dicembre)
        const btn = o.owned
          ? `<button class="buy" disabled>${L('CE L’HAI', 'YOURS', 'LO TIENES')}</button>`
          : role !== who
            ? `<i class="lock">${L(`SOLO ${ROLE_INFO[who].name.toUpperCase()}`, `${ROLE_INFO[who].name.toUpperCase()} ONLY`, `SOLO ${ROLE_INFO[who].name.toUpperCase()}`)}</i>`
            : needs && !hasBoost(gear, needs)
              ? `<i class="lock">${L(`PRIMA: ${BOOSTS[needs].name}`, `FIRST: ${BOOSTS[needs].name}`, `ANTES: ${BOOSTS[needs].name}`)}</i>`
              : locked
                ? `<i class="lock">${RANKS[o.rank]!.name}</i>`
                : buyButton(id, o.price, g);
        return `<div class="card${o.owned ? ' off' : ''}"><div><b>${o.name}</b><small>${o.desc}</small></div>${btn}</div>`;
      })
      .join('');
    return {
      title: L('ARMI E ALTRO', 'WEAPONS AND MORE', 'ARMAS Y OTRAS COSAS'),
      subs: [
        L(
          `${DEALER_NAME}, nel garage aperto del palazzo 12 · armi per l’Armato (restano tue, all’armadio scegli quale portare) e roba per Forte, Scassinatore, Armato e Fred`,
          `${DEALER_NAME}, in the open garage of block 12 · weapons for the Gunman (they stay yours, pick one at the wardrobe) and gear for the Muscle, the Lockpicker, the Gunman and Fred`,
          `${DEALER_NAME}, en el garaje abierto del bloque 12 · armas para el Pistolero (se quedan para ti, en el armario eliges cuál llevar) y material para el Forzudo, el Cerrajero, el Pistolero y Fred`,
        ),
      ],
      cards,
    };
  }
}
