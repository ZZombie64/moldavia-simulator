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
    this.panel.className = 'foglio hidden';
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
                : `<button class="buy" data-buy="${id}" ${g.money < o.price ? 'disabled' : ''}>${o.price} lei</button>`;
        return `<div class="card${o.owned ? ' off' : ''}"><div><b>${o.name}</b><small>${o.desc}</small></div>${btn}</div>`;
      })
      .join('');
    this.panel.innerHTML =
      `<h2>${L('ARMI E ALTRO', 'WEAPONS AND MORE', 'ARMAS Y OTRAS COSAS')}</h2>` +
      `<p class="sub">${L(`${DEALER_NAME}, nel garage aperto del palazzo 12 · armi per l’Armato (restano tue, all’armadio scegli quale portare) e roba per Forte, Scassinatore, Armato e Fred`, `${DEALER_NAME}, in the open garage of block 12 · weapons for the Gunman (they stay yours, pick one at the wardrobe) and gear for the Muscle, the Lockpicker, the Gunman and Fred`, `${DEALER_NAME}, en el garaje abierto del bloque 12 · armas para el Pistolero (se quedan para ti, en el armario eliges cuál llevar) y material para el Forzudo, el Cerrajero, el Pistolero y Fred`)}</p>` +
      `<p class="cassa">${L('CASSA DELLA BANDA', 'GANG CASH', 'CAJA DE LA BANDA')} ${g.money} LEI</p>` +
      `<div class="body">${cards}</div>` +
      `<p class="foot">${L('E o ESC chiude', 'E or ESC closes', 'E o ESC cierra')}</p>`;
  }
}
