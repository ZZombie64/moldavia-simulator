import {
  SHIFT_TIP_PRICE,
  T,
  L,
  rankOf,
  BRIDGE_RANK,
  RANKS,
  BRIDGE_PRICE,
  type UpgradeId,
  UPGRADES,
  upgradeLevel,
  gearOf,
  offerOf,
  type Txt,
  isMarketTool,
  nearClerk,
  CLERK_NAME,
  isDealerStock,
  nearDealer,
  DEALER_NAME,
  BOOSTS,
  type BoostId,
  ROLE_INFO,
  hasBoost,
  withOffer,
  wantsTool,
  lockOf,
  upgradeGarage,
  EXTRAS,
  itemKindOf,
  nearMechanic,
  extraLeft,
  type ExtraId,
  withUse,
  usesLeft,
  type Weapon,
  WEAPONS,
  weaponsOf,
  type ToolId,
  toolSlots,
  type Outfit,
  isOutfit,
  fullOutfit,
  NO_OUTFIT,
  ownsCloth,
  type GarageAction,
} from '@game/shared';
import { send } from './kit.js';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

/** Quello che si compra di giorno: potenziamenti, armadio, ponte, Sputnik, garage. */
export class Shops {
  constructor(private readonly room: Room) {}

  /** il ponte di Navi (shared/src/bridge.ts): si paga di giorno, vale per la notte che viene */
  payBridge(userId: string) {
    const c = this.room.clients.get(userId);
    if (!c || this.room.phase !== 'lobby') return;
    const no = this.room.gang.bridge
      ? T(() =>
          L(
            'Già pagato: stanotte il ponte è giù',
            'Already paid: the bridge is down tonight',
            'Ya está pagado: esta noche el puente está bajado',
          ),
        )
      : rankOf(this.room.gang) < BRIDGE_RANK
        ? T(() =>
            L(
              `Il guardiano parla solo coi «${RANKS[BRIDGE_RANK].name}»`,
              `The bridge keeper only talks to “${RANKS[BRIDGE_RANK].name}”`,
              `El guarda solo habla con «${RANKS[BRIDGE_RANK].name}»`,
            ),
          )
        : this.room.gang.money < BRIDGE_PRICE
          ? T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'))
          : null;
    if (no) return send(c.ws, { t: 'error', message: no });
    this.room.gang.money -= BRIDGE_PRICE;
    this.room.gang.bridge = true;
    saveGangs();
    this.room.toast(
      T(() =>
        L(
          `${c.state.name} ha pagato il guardiano: stanotte il ponte di Navi è giù fino alle 5:15`,
          `${c.state.name} paid the keeper: tonight the Navi bridge is down until 5:15`,
          `${c.state.name} ha pagado al guarda: esta noche el puente de Navi está bajado hasta las 5:15`,
        ),
      ),
    );
    this.room.broadcastLobby();
  }

  /** la soffiata dello Zio Tolea: chi fa la notte a Navi (shared/src/shifts.ts). Solo col ponte già pagato */
  shiftTip(userId: string) {
    const c = this.room.clients.get(userId);
    const { gang } = this.room;
    if (!c || this.room.phase !== 'lobby' || gang.shiftTip) return;
    if (!gang.bridge)
      return this.room.refuse(c, () =>
        L('Prima si paga il ponte', 'Pay for the bridge first', 'Primero se paga el puente'),
      );
    if (gang.money < SHIFT_TIP_PRICE)
      return this.room.refuse(c, () =>
        L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'),
      );
    gang.money -= SHIFT_TIP_PRICE;
    gang.shiftTip = true;
    saveGangs();
    this.room.toast(
      T(() =>
        L(
          `${c.state.name} sa chi fa la notte a Navi: tre case vuote segnate sulla carta (M)`,
          `${c.state.name} knows who works nights in Navi: three empty homes marked on the map (M)`,
          `${c.state.name} sabe quién trabaja de noche en Navi: tres casas vacías marcadas en el mapa (M)`,
        ),
      ),
    );
    this.room.broadcastLobby();
  }

  /** una spesa facoltativa (shared/src/extras.ts): vale una volta, per la notte o per il colpo che viene */
  extra(userId: string, id: ExtraId) {
    const c = this.room.clients.get(userId);
    if (!c || !Object.hasOwn(EXTRAS, id)) return;
    if (this.room.phase === 'night' && id === 'lamiere') return this.samovar(userId);
    if (this.room.phase !== 'lobby') return;
    const { gang } = this.room;
    const no = (it: string, en: string, es: string) => this.room.refuse(c, () => L(it, en, es));
    if (id !== 'mazzetta' && rankOf(gang) < BRIDGE_RANK)
      return no(
        'Il colpo non è ancora sbloccato',
        'The heist isn’t unlocked yet',
        'El golpe aún no está desbloqueado',
      );
    // le lamiere le salda Ponchutov: si va da lui
    if (id === 'lamiere' && !nearMechanic(c.state.pos))
      return no(
        'Le lamiere le salda Ponchutov: andate da lui',
        'Ponchutov welds the plates: go and see him',
        'Las chapas las suelda Ponchutov: id a verle',
      );
    const { prep } = this.room.job;
    if (id === 'mazzetta' ? gang.bribe : !extraLeft(prep.extras, id))
      return no('Già pagato', 'Already paid', 'Ya está pagado');
    if (gang.money < EXTRAS[id].price)
      return no('Non bastano i soldi', 'Not enough money', 'No llega el dinero');
    gang.money -= EXTRAS[id].price;
    if (id === 'mazzetta') gang.bribe = true;
    else prep.extras = { ...prep.extras, [id]: 1 };
    saveGangs();
    this.room.toast(
      T(() =>
        L(
          `${c.state.name} ha pagato: ${EXTRAS[id].name} (${EXTRAS[id].price} lei)`,
          `${c.state.name} paid for: ${EXTRAS[id].name} (${EXTRAS[id].price} lei)`,
          `${c.state.name} ha pagado: ${EXTRAS[id].name} (${EXTRAS[id].price} lei)`,
        ),
      ),
    );
    this.room.broadcastLobby();
  }

  /** di notte, da Ponchutov con un samovar rubato in mano: se lo tiene, e per il prossimo colpo le lamiere sono gratis */
  private samovar(userId: string) {
    const { room } = this;
    const c = room.clients.get(userId);
    if (!c || room.heist || c.state.arrested || c.state.down || !nearMechanic(c.state.pos)) return;
    const { items, lootSeed } = room.world;
    const item = Object.keys(items).find((id) => {
      const s = items[id]!;
      return s.at === 'held' && s.by === userId && itemKindOf(lootSeed, id) === 'samovar';
    });
    if (!item) return;
    if (rankOf(room.gang) < BRIDGE_RANK)
      return room.refuse(c, () =>
        L(
          'Le lamiere servono per il colpo in banca, e non è ancora sbloccato',
          'The plates are for the bank heist, and it isn’t unlocked yet',
          'Las chapas son para el golpe al banco, y aún no está desbloqueado',
        ),
      );
    const { prep } = room.job;
    if (!extraLeft(prep.extras, 'lamiere'))
      return room.refuse(c, () =>
        L(
          'Le lamiere sono già pronte per il prossimo colpo',
          'The plates are already done for the next heist',
          'Las chapas ya están listas para el próximo golpe',
        ),
      );
    room.loot.set(item, { at: 'stash' }, userId);
    prep.extras = { ...prep.extras, lamiere: 1 };
    saveGangs();
    room.toast(
      T(() =>
        L(
          `${c.state.name} ha portato un samovar a Ponchutov: le lamiere per il colpo le salda gratis`,
          `${c.state.name} brought Ponchutov a samovar: he’ll weld the heist plates for free`,
          `${c.state.name} le ha llevado un samovar a Ponchutov: suelda gratis las chapas del golpe`,
        ),
      ),
    );
    room.broadcastLobby();
  }

  buy(userId: string, upgrade: UpgradeId) {
    const c = this.room.clients.get(userId);
    const def = UPGRADES[upgrade];
    if (!c || !def || this.room.phase !== 'lobby') return;
    const level = upgradeLevel(this.room.gang, upgrade);
    const price = def.prices[level];
    if (price === undefined)
      return this.room.refuse(c, () =>
        L('Già al massimo', 'Already maxed out', 'Ya está al máximo'),
      );
    const need = { garage: upgradeGarage(level) };
    if (lockOf(this.room.gang, need))
      return this.room.refuse(c, () => lockOf(this.room.gang, need)!);
    if (this.room.gang.money < price)
      return this.room.refuse(c, () =>
        L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'),
      );
    this.room.gang.money -= price;
    this.room.gang.upgrades.push(upgrade);
    saveGangs();
    this.room.toast(
      T(() =>
        L(
          `${c.state.name} ha comprato: ${def.name} (livello ${level + 1})`,
          `${c.state.name} bought: ${def.name} (level ${level + 1})`,
          `${c.state.name} ha comprado: ${def.name} (nivel ${level + 1})`,
        ),
      ),
    );
    this.room.broadcastLobby();
  }

  /** all'armadio: compra per sé, coi soldi di tutti */
  buyGear(userId: string, id: string) {
    const c = this.room.clients.get(userId);
    if (!c || this.room.phase !== 'lobby' || typeof id !== 'string') return;
    const gear = gearOf(this.room.gang, userId);
    const o = offerOf(gear, id);
    const no = (message: Txt) => send(c.ws, { t: 'error', message });
    // il salame lo vende Filipp allo Sputnik, non l'armadio
    if (isMarketTool(id.split(':')[1]) && !o?.owned)
      return no(
        T(() =>
          L(
            'Questo si compra allo Sputnik',
            'You buy this at the Sputnik',
            'Esto se compra en el Sputnik',
          ),
        ),
      );
    // i vestiti li vende Franciscu, al bancone del negozio di vestiti (deciso da Phil, 15 dicembre)
    if (id.startsWith('vest:') && !o?.owned && !nearClerk(c.state.pos))
      return no(
        T(() =>
          L(
            `I vestiti si comprano da ${CLERK_NAME}, al negozio di vestiti sul viale`,
            `Clothes are sold by ${CLERK_NAME}, at the clothes shop on the avenue`,
            `La ropa la vende ${CLERK_NAME}, en la tienda de ropa de la avenida`,
          ),
        ),
      );
    // le armi le vende il venditore d'armi (DEALER_NAME), nel garage aperto del palazzo 12, non l'armadio (Davide, 16 dicembre)
    if (isDealerStock(id) && !o?.owned && !nearDealer(c.state.pos))
      return no(
        T(() =>
          L(
            `Le armi si comprano da ${DEALER_NAME}, nel garage aperto del palazzo 12`,
            `Weapons are sold by ${DEALER_NAME}, in the open garage of block 12`,
            `Las armas las vende ${DEALER_NAME}, en el garaje abierto del bloque 12`,
          ),
        ),
      );
    // i potenziamenti sono del loro ruolo (Phil, 16 dicembre); le armi, come sempre, dell'Armato
    const boost = id.startsWith('boost:') ? BOOSTS[id.slice(6) as BoostId] : null;
    if (boost && c.state.role !== boost.role)
      return no(
        T(() =>
          L(
            `Questo è solo per il ruolo ${ROLE_INFO[boost.role].name}`,
            `Only for the ${ROLE_INFO[boost.role].name} role`,
            `Esto es solo para el papel ${ROLE_INFO[boost.role].name}`,
          ),
        ),
      );
    // il secondo livello dopo il primo
    if (boost?.needs && !hasBoost(gear, boost.needs))
      return no(
        T(() =>
          L(
            `Prima ci vuole: ${BOOSTS[boost.needs!].name}`,
            `First you need: ${BOOSTS[boost.needs!].name}`,
            `Antes hace falta: ${BOOSTS[boost.needs!].name}`,
          ),
        ),
      );
    if (isDealerStock(id) && !boost && c.state.role !== 'armato')
      return no(
        T(() =>
          L(
            'Le armi le compra solo l’Armato',
            'Only the Gunman buys weapons',
            'Las armas solo las compra el Pistolero',
          ),
        ),
      );
    if (!o || o.owned) return no(T(() => L('Ce l’hai già', 'You already have it', 'Ya lo tienes')));
    // rimettere a nuovo quello che si ha già si può sempre
    if (!o.refill && lockOf(this.room.gang, o)) return no(T(() => lockOf(this.room.gang, o)!));
    if (this.room.gang.money < o.price)
      return no(T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero')));
    this.room.gang.money -= o.price;
    (this.room.gang.gear ??= {})[userId] = withOffer(gear, id);
    saveGangs();
    this.room.trophies.check(userId);
    if (id.startsWith('vest:')) {
      this.room.trophies.give('vestiti', userId);
      if (id.startsWith('vest:shoes:')) this.room.trophies.give('shoes', userId);
    }
    // il nome si rilegge nelle due lingue (o è già una copia, fatta prima dell'acquisto)
    this.room.toast(
      T(() =>
        L(
          `${c.state.name} ${o.refill ? 'ha rimesso a nuovo' : 'ha comprato'}: ${offerOf(gear, id)!.name}`,
          `${c.state.name} ${o.refill ? 'renewed' : 'bought'}: ${offerOf(gear, id)!.name}`,
          `${c.state.name} ${o.refill ? 'ha renovado' : 'ha comprado'}: ${offerOf(gear, id)!.name}`,
        ),
      ),
    );
    this.room.broadcastLobby();
  }

  /** l'Armato si porta un'arma sola: si sceglie di giorno */
  arm(userId: string, weapon: Weapon) {
    if (
      !this.room.clients.has(userId) ||
      this.room.phase !== 'lobby' ||
      !Object.hasOwn(WEAPONS, weapon)
    )
      return;
    const gear = gearOf(this.room.gang, userId);
    // se ne porta una sola, a scelta fra quelle che ha (Phil, 16 dicembre)
    if (!weaponsOf(gear).includes(weapon)) return;
    (this.room.gang.gear ??= {})[userId] = { ...gear, arma: weapon };
    saveGangs();
    this.room.broadcastLobby();
  }

  /** un attrezzo adoperato di notte: si consuma, e all'ultimo uso sparisce (TOOL_USES) */
  useTool(userId: string, tool: ToolId) {
    const c = this.room.clients.get(userId);
    const gear = gearOf(this.room.gang, userId);
    if (!c || !gear.equip.includes(tool) || usesLeft(gear, tool) === null) return;
    const now = withUse(gear, tool);
    (this.room.gang.gear ??= {})[userId] = now;
    saveGangs();
    this.room.broadcastLobby();
    send(c.ws, { t: 'worn', tool, left: now.tools.includes(tool) ? usesLeft(now, tool)! : 0 });
  }

  /** un attrezzo trovato in una casa: è suo, nuovo (alla cintura, se c'è posto). Falso se ce l'ha già nuovo */
  foundTool(userId: string, tool: ToolId) {
    const c = this.room.clients.get(userId);
    const gear = gearOf(this.room.gang, userId);
    if (!c || !wantsTool(gear, tool)) return false;
    const now = withOffer(gear, `tool:${tool}`);
    (this.room.gang.gear ??= {})[userId] = now;
    saveGangs();
    this.room.broadcastLobby();
    send(c.ws, { t: 'foundTool', tool, belt: now.equip.includes(tool) });
    return true;
  }

  /** quali attrezzi si porta alla cintura stanotte */
  equip(userId: string, tools: ToolId[]) {
    if (!this.room.clients.has(userId) || this.room.phase !== 'lobby' || !Array.isArray(tools))
      return;
    const gear = gearOf(this.room.gang, userId);
    const list = [...new Set(tools)]
      .filter((t) => gear.tools.includes(t))
      .slice(0, toolSlots(gear));
    (this.room.gang.gear ??= {})[userId] = { ...gear, equip: list };
    saveGangs();
    this.room.broadcastLobby();
  }

  /** vestiti nuovi: si cambiano nel garage o nel camerino del negozio, di giorno; restano nei dati della banda */
  outfit(userId: string, o: Outfit) {
    const c = this.room.clients.get(userId);
    if (!c || this.room.phase !== 'lobby' || !isOutfit(o)) return;
    const full = fullOutfit(o);
    // solo roba comprata (quella che ha già addosso resta sua)
    const gear = gearOf(this.room.gang, userId);
    if ((Object.keys(NO_OUTFIT) as (keyof Outfit)[]).some((k) => !ownsCloth(gear, k, full[k])))
      return;
    const clean: Outfit = {
      hat: full.hat,
      jacket: full.jacket,
      pants: full.pants,
      shoes: full.shoes,
      extra: full.extra,
      shirt: full.shirt,
      neck: full.neck,
      hands: full.hands,
    };
    c.state.outfit = clean;
    (this.room.gang.outfits ??= {})[userId] = clean;
    saveGangs();
    this.room.broadcastLobby();
  }

  /** qualcuno compra allo Sputnik */
  marketBuy(userId: string, id: unknown) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested) return;
    const money = this.room.gang.money;
    const no = this.room.market.buy(c.state, id);
    if (no) send(c.ws, { t: 'error', message: no });
    else if (this.room.gang.money < money) {
      this.room.trophies.give('sputnik', userId);
      if (id === 'biscotti') this.room.trophies.give('cookies', userId);
    }
  }

  /** mangia o beve un pezzo della sua spesa, di giorno o di notte */
  marketEat(userId: string, id: unknown) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested) return;
    const no = this.room.market.eat(userId, id);
    if (no) send(c.ws, { t: 'error', message: no });
  }

  /** qualcuno tocca qualcosa nel garage */
  garage(userId: string, action: GarageAction) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested || !action) return;
    // la saracinesca non si apre con la milizia alle calcagna
    if (this.room.phase === 'night' && action.do === 'shutter' && this.room.heist?.escape.locked)
      return this.room.refuse(c, () =>
        L(
          'Con le volanti addosso no: prima seminatele',
          'Not with the police on you: lose them first',
          'Con las patrullas encima no: antes despistadlas',
        ),
      );
    const no = this.room.garage.act(c.state, action);
    if (no) send(c.ws, { t: 'error', message: no });
  }
}
