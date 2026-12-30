import {
  ART_PRICE,
  isArt,
  CAR_PAINTS,
  MATTRESS_OFF_PRICE,
  PAINT_PRICE,
  paintOf,
  paintOn,
  GARAGE_DOOR,
  GARAGE_INFO,
  GARAGE_LEVELS,
  RANKS,
  garageOf,
  lockOf,
  rankOf,
  LIFT,
  radioHas,
  carOnLift,
  carAtMechanic,
  nearMechanic,
  carKind,
  CAR_KINDS,
  CAR_SINK,
  carPartsOf,
  getawayUnlocked,
  GETAWAY_CAR,
  keepCarParts,
  partOn,
  tvTime,
  ownsCar,
  seatsIn,
  VAN,
  VAN_SHELVES,
  GANG_MOTO,
  motoUnlocked,
  LUXURY,
  FRESHENERS,
  type FreshenerId,
  freshenerOf,
  hasFreshener,
  LUXURY_MODES,
  type LuxuryId,
  hasMattress,
  ownsPart,
  partById,
  PART_SLOTS,
  type PartSlot,
  inBase,
  inDoorway,
  liftRotation,
  nearLift,
  L,
  T,
  type CarKind,
  type CarState,
  type GangState,
  type GarageAction,
  type GarageState,
  type Txt,
  type Vec3,
} from '@game/shared';
import { Billiards, type BilliardsHost } from './billiards.js';

/** Quello che il garage chiede alla stanza: non la conosce, così si legge e si prova da solo. */
export interface GarageHost {
  readonly car: CarState;
  readonly gang: GangState;
  isDay(): boolean;
  /** dove sono i giocatori */
  people(): Vec3[];
  /** c'è ancora roba nel baule o nel vano */
  loaded(): boolean;
  toast(text: Txt): void;
  /** salva la banda e la rimanda a tutti */
  gangChanged(): void;
  readonly table: BilliardsHost;
}

/** coll'articolo, per le scritte */
const CAR_NAME: Record<CarKind, () => string> = {
  berlina: () => L('la berlina', 'the saloon', 'la berlina'),
  fuga: () => L('l’auto della fuga', 'the getaway car', 'el coche de la fuga'),
  furgone: () => L('il furgone', 'the van', 'la furgoneta'),
};

/** vuota, coi posti e i finestrini del mezzo che è adesso */
export function fitSeats(car: CarState, kind: CarKind) {
  const n = seatsIn(kind);
  car.seats = Array<string | null>(n).fill(null);
  car.windows = Array<number>(n).fill(0);
}

/** Le regole del garage: ponte, vernice, saracinesca, luce e radio. */
export class Garage {
  readonly state: GarageState = {
    up: false,
    height: 0,
    open: true,
    light: true,
    radio: 0,
    deco: {},
  };

  readonly billiards: Billiards;

  constructor(private readonly host: GarageHost) {
    this.billiards = new Billiards(host.table);
  }

  /** la macchina è in aria (o ci sta andando): non si sale e non si apre il baule */
  get carRaised() {
    return this.state.up || this.state.height > 0;
  }

  /** Esegue un'azione di un giocatore; restituisce il motivo se non si può. */
  act(who: { id: string; name: string; pos: Vec3 }, a: GarageAction): Txt | null {
    switch (a.do) {
      case 'cue':
        return this.billiards.join(who.id);
      case 'shot':
        return this.billiards.shoot(who.id, a);
      case 'aim':
        return this.billiards.aim(who.id, a);
      case 'rack':
        return this.billiards.rerack(who.id);
      case 'lift':
        return this.lift(who.pos, a.up === true);
      case 'paint':
        return this.paint(who, a.paint);
      case 'art':
        return this.drawVan(who, a.art);
      case 'moto':
        return this.buyMoto(who);
      case 'getaway':
        return this.buyGetaway(who);
      case 'car':
        return CAR_KINDS.includes(a.kind) ? this.useCar(who, a.kind) : null;
      case 'grow':
        return this.grow(who);
      case 'van':
        return this.fixVan(who);
      case 'luxury':
        return this.luxury(who, a.id);
      case 'deco':
        return this.deco(who.pos, a.id);
      case 'tv':
        return this.tv(who, a);
      case 'shelves':
        return this.shelves(who);
      case 'freshener':
        return this.freshener(who.pos, a.id);
      case 'mattress':
        return this.mattress(who, a.on === true);
      case 'part':
        return this.part(who, a.id);
      case 'unpart':
        return this.unpart(who, a.slot);
      case 'shutter':
        return this.shutter(who.pos, a.open === true);
      case 'light':
        if (inBase(who.pos)) this.state.light = a.on === true;
        return null;
      case 'radio':
        if (inBase(who.pos) && radioHas(a.station, { won: getawayUnlocked(this.host.gang) }))
          this.state.radio = a.station;
        return null;
      default:
        return null;
    }
  }

  /** il ponte sale e scende piano */
  tick(dt: number) {
    const s = this.state;
    const step = dt / LIFT.seconds;
    s.height = s.up ? Math.min(1, s.height + step) : Math.max(0, s.height - step);
  }

  /** cambio di fase: ponte giù e saracinesca su, perché di notte bisogna poter uscire e rientrare */
  reset() {
    Object.assign(this.state, { up: false, height: 0, open: true, radio: 0 });
  }

  private lift(from: Vec3, up: boolean) {
    const { car } = this.host;
    if (!inBase(from) || up === this.state.up) return null;
    if (!this.host.isDay())
      return T(() =>
        L(
          'Di notte niente officina: il ponte sveglia il palazzo',
          'No workshop at night: the lift wakes up the whole block',
          'De noche no hay taller: el elevador despierta a todo el bloque',
        ),
      );
    if (this.host.people().some(nearLift))
      return T(() =>
        L(
          'Via dal ponte, prima che si muova!',
          'Off the lift before it moves!',
          '¡Fuera del elevador, antes de que se mueva!',
        ),
      );
    if (up) {
      if (car.seats.some(Boolean))
        return T(() =>
          L(
            'C’è ancora qualcuno in macchina',
            'Someone is still in the car',
            'Aún hay alguien en el coche',
          ),
        );
      if (!carOnLift(car))
        return T(() =>
          L(
            'Prima porta la macchina sul ponte, ben dritta',
            'First park the car on the lift, nice and straight',
            'Primero pon el coche en el elevador, bien recto',
          ),
        );
      // si sistema in mezzo alla pedana
      car.pos = [LIFT.x, car.pos[1], LIFT.z];
      car.rot = liftRotation(car.rot);
      car.trunk = false;
    }
    this.state.up = up;
    return null;
  }

  private paint(who: { name: string; pos: Vec3 }, paint: number) {
    const { car, gang } = this.host;
    const kind = carKind(gang);
    // la 0 è la berlina scassata: non si torna indietro; per gli altri è il colore con cui sono nati, e si può
    if (!inBase(who.pos) || !isIndex(paint, CAR_PAINTS.length)) return null;
    if (paint === 0 && kind === 'berlina') return null;
    if (!this.host.isDay())
      return T(() =>
        L('Di notte niente officina', 'No workshop at night', 'De noche no hay taller'),
      );
    if (!carOnLift(car))
      return T(() =>
        L(
          'Prima porta la macchina sul ponte',
          'First park the car on the lift',
          'Primero pon el coche en el elevador',
        ),
      );
    if (paintOf(gang) === paint) return null;
    if (gang.money < PAINT_PRICE)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    gang.money -= PAINT_PRICE;
    if (kind === 'fuga') gang.getaway!.paint = paint;
    else if (kind === 'furgone') gang.van!.paint = paint;
    else gang.carPaint = paint;
    const color = () => paintOn(paint, kind).name.toLowerCase();
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha ridipinto ${CAR_NAME[kind]()}: ${color()}`,
          `${who.name} repainted ${CAR_NAME[kind]()}: ${color()}`,
          `${who.name} ha repintado ${CAR_NAME[kind]()}: ${color()}`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** il disegno sui fianchi del furgone: i colori si pagano la prima volta, poi si ridisegna gratis */
  private drawVan(who: { name: string; pos: Vec3 }, art: unknown) {
    const { gang, car } = this.host;
    if (!isArt(art) || !inBase(who.pos) || !gang.van?.fixed || carKind(gang) !== 'furgone')
      return null;
    if (!this.host.isDay())
      return T(() =>
        L('Di notte niente officina', 'No workshop at night', 'De noche no hay taller'),
      );
    if (!carOnLift(car))
      return T(() =>
        L(
          'Prima porta il furgone sul ponte',
          'First park the van on the lift',
          'Primero pon la furgoneta en el elevador',
        ),
      );
    const { van } = gang;
    if ((van.art ?? '') === art) return null;
    if (van.art === undefined) {
      if (gang.money < ART_PRICE)
        return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
      gang.money -= ART_PRICE;
    }
    van.art = art;
    this.host.toast(
      T(() =>
        art
          ? L(
              `${who.name} ha dipinto le fiancate del furgone`,
              `${who.name} painted the sides of the van`,
              `${who.name} ha pintado los costados de la furgoneta`,
            )
          : L(
              `${who.name} ha ripulito le fiancate del furgone`,
              `${who.name} wiped the sides of the van clean`,
              `${who.name} ha limpiado los costados de la furgoneta`,
            ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** il garage più grande, dalla cassa: uno alla volta, di giorno */
  private grow(who: { name: string; pos: Vec3 }) {
    const { gang } = this.host;
    const next = GARAGE_LEVELS[garageOf(gang)];
    if (!next || !inBase(who.pos) || !this.host.isDay()) return null;
    const { price, rank } = GARAGE_INFO[next];
    if (rankOf(gang) < rank)
      return T(() =>
        L(
          `Serve il grado «${RANKS[rank]!.name}»`,
          `You need the rank “${RANKS[rank]!.name}”`,
          `Hace falta el rango «${RANKS[rank]!.name}»`,
        ),
      );
    if (gang.money < price)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    gang.money -= price;
    gang.garage = next;
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha pagato i muratori. Garage nuovo: ${GARAGE_INFO[next].name}`,
          `${who.name} paid the builders. New garage: ${GARAGE_INFO[next].name}`,
          `${who.name} ha pagado a los albañiles. Garaje nuevo: ${GARAGE_INFO[next].name}`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** il furgone trascinato da Ponchutov: rimetterlo in piedi */
  private fixVan(who: { name: string; pos: Vec3 }) {
    const { gang } = this.host;
    if (!gang.van || gang.van.fixed || !nearMechanic(who.pos) || !this.host.isDay()) return null;
    if (rankOf(gang) < VAN.rank)
      return T(() =>
        L(
          `Serve il grado «${RANKS[VAN.rank]!.name}»`,
          `You need the rank “${RANKS[VAN.rank]!.name}”`,
          `Hace falta el rango «${RANKS[VAN.rank]!.name}»`,
        ),
      );
    if (gang.money < VAN.price)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    gang.money -= VAN.price;
    gang.van.fixed = true;
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha pagato: il furgone va in moto. È in garage: per usarlo si sceglie in officina, alla voce MEZZI`,
          `${who.name} paid up: the van runs. It’s in the garage: pick it at the workshop, under RIDES`,
          `${who.name} ha pagado: la furgoneta arranca. Está en el garaje: se elige en el taller, en VEHÍCULOS`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** gli scaffali del furgone: li monta lui, anche se in quel momento si usa un altro mezzo */
  private shelves(who: { name: string; pos: Vec3 }) {
    const { gang } = this.host;
    if (!gang.van?.fixed || !nearMechanic(who.pos) || !this.host.isDay()) return null;
    if (gang.van.parts?.includes('scaffali')) return null;
    return this.pay(who, VAN_SHELVES, () => {
      gang.van!.parts = [...(gang.van!.parts ?? []), 'scaffali'];
    });
  }

  /** la moto col sidecar: dopo un colpo riuscito con la moto già preparata */
  private buyMoto(who: { name: string; pos: Vec3 }) {
    const { gang } = this.host;
    if (gang.moto || !nearMechanic(who.pos) || !this.host.isDay()) return null;
    if (!motoUnlocked(gang))
      return T(() =>
        L(
          'Prima preparate la moto per il colpo in banca, e portatelo a casa',
          'First set up the bike for the bank heist, and pull it off',
          'Antes preparad la moto para el golpe al banco, y que salga bien',
        ),
      );
    return this.pay(who, GANG_MOTO, () => {
      gang.moto = true;
    });
  }

  private luxury(who: { name: string; pos: Vec3 }, id: string) {
    const { gang } = this.host;
    if (!inBase(who.pos) || !this.host.isDay()) return null;
    if (!Object.hasOwn(LUXURY, id) || gang.luxury?.includes(id as LuxuryId)) return null;
    const luxury = LUXURY[id as LuxuryId];
    if (lockOf(gang, luxury)) return T(() => lockOf(gang, luxury)!);
    return this.pay(who, LUXURY[id as LuxuryId], () => {
      gang.luxury = [...(gang.luxury ?? []), id as LuxuryId];
    });
  }

  /** il profumino allo specchietto: gratis, se l'achievement c'è */
  private freshener(from: Vec3, id: string) {
    const { gang } = this.host;
    if (!inBase(from) || !Object.hasOwn(FRESHENERS, id)) return null;
    const what = id as FreshenerId;
    if (!hasFreshener(gang, what) || freshenerOf(gang) === what) return null;
    gang.freshener = what;
    this.host.gangChanged();
    return null;
  }

  /** un abbellimento usato: il modo dopo, o una volta in più. Anche di notte */
  private deco(from: Vec3, id: string) {
    if (!inBase(from) || !Object.hasOwn(LUXURY_MODES, id)) return null;
    const what = id as LuxuryId;
    if (!this.host.gang.luxury?.includes(what)) return null;
    const { deco } = this.state;
    // dal video si torna ai canali, da quello che c'era
    if (what === 'tv' && this.state.tv) {
      this.state.tv = undefined;
      deco.tv = (deco.tv ?? 0) % (LUXURY_MODES.tv! - 1);
      return null;
    }
    deco[what] = ((deco[what] ?? 0) + 1) % (LUXURY_MODES[what] || 1000);
    return null;
  }

  /** il telecomando del televisore: vale per tutti, anche di notte */
  private tv(who: { name: string; pos: Vec3 }, a: Extract<GarageAction, { do: 'tv' }>): Txt | null {
    const { state } = this;
    if (!inBase(who.pos) || !this.host.gang.luxury?.includes('tv')) return null;
    const now = Date.now();
    if (typeof a.id === 'string') {
      if (!/^[\w-]{11}$/.test(a.id)) return null;
      // un attimo per caricarlo, così nessuno perde l'inizio
      state.tv = { id: a.id, from: now + 1500 };
      this.host.toast(
        T(() =>
          L(
            `${who.name} ha messo un video sul televisore`,
            `${who.name} put a video on the TV`,
            `${who.name} ha puesto un vídeo en la tele`,
          ),
        ),
      );
      return null;
    }
    if (a.off === true) {
      state.tv = undefined;
      state.deco.tv = LUXURY_MODES.tv! - 1;
      return null;
    }
    if (!state.tv) return null;
    const { id } = state.tv;
    let at = tvTime(state.tv, now);
    if (typeof a.skip === 'number' && Number.isFinite(a.skip)) at = Math.max(0, at + a.skip);
    const stopped = typeof a.play === 'boolean' ? !a.play : state.tv.stop !== undefined;
    state.tv = stopped ? { id, from: 0, stop: at } : { id, from: now - at * 1000 };
    return null;
  }

  /** paga dalla cassa, prende e lo dice a tutti; o dice che i soldi non bastano */
  private pay(who: { name: string }, o: { name: string; price: number }, take: () => void) {
    const { gang } = this.host;
    if (gang.money < o.price)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    gang.money -= o.price;
    take();
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha comprato: ${o.name}`,
          `${who.name} bought: ${o.name}`,
          `${who.name} ha comprado: ${o.name}`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /**
   * controlli comuni dei pezzi: di giorno, con la macchina sul ponte del garage o davanti all'officina di Ponchutov.
   * Quello che si compra (`buy`) lo vende solo lui
   */
  private workshopNo(who: { pos: Vec3 }, buy = false): Txt | null | false {
    const his = nearMechanic(who.pos);
    if (!his && !inBase(who.pos)) return null;
    if (!this.host.isDay())
      return T(() =>
        L('Di notte niente officina', 'No workshop at night', 'De noche no hay taller'),
      );
    if (his)
      return carAtMechanic(this.host.car)
        ? (this.aboardNo() ?? false)
        : T(() =>
            L(
              'Porta la macchina qui davanti all’officina',
              'Bring the car here, in front of the workshop',
              'Trae el coche aquí, delante del taller',
            ),
          );
    if (buy)
      return T(() =>
        L(
          'Queste cose le vende Ponchutov: portagli la macchina',
          'Ponchutov sells these: take the car to him',
          'Esto lo vende Ponchutov: llévale el coche',
        ),
      );
    if (!carOnLift(this.host.car))
      return T(() =>
        L(
          'Prima porta la macchina sul ponte',
          'First park the car on the lift',
          'Primero pon el coche en el elevador',
        ),
      );
    return false;
  }

  /** un pezzo: se non è della banda si paga a Ponchutov, poi si monta (rimontare quelli già comprati è gratis) */
  private part(who: { name: string; pos: Vec3 }, id: string) {
    const raw = typeof id === 'string' ? partById(id) : undefined;
    if (!raw) return null;
    const { gang } = this.host;
    const parts = carPartsOf(gang);
    const p = partOn(raw, parts.car);
    const buying = !ownsPart(parts, p.id);
    const no = this.workshopNo(who, buying);
    if (no !== false) return no;
    if (parts.on[p.slot] === p.id || (p.level === 0 && !parts.on[p.slot])) return null;
    if (buying && lockOf(gang, p)) return T(() => lockOf(gang, p)!);
    if (buying && gang.money < p.price)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    if (buying) {
      gang.money -= p.price;
      parts.owned.push(p.id);
    }
    if (p.level === 0) delete parts.on[p.slot];
    else parts.on[p.slot] = p.id;
    keepCarParts(gang, parts);
    this.host.toast(
      T(() =>
        buying
          ? L(
              `${who.name} ha comprato e montato: ${partOn(raw, parts.car).name}`,
              `${who.name} bought and fitted: ${partOn(raw, parts.car).name}`,
              `${who.name} ha comprado y montado: ${partOn(raw, parts.car).name}`,
            )
          : L(
              `${who.name} ha montato: ${partOn(raw, parts.car).name}`,
              `${who.name} fitted: ${partOn(raw, parts.car).name}`,
              `${who.name} ha montado: ${partOn(raw, parts.car).name}`,
            ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** toglie un pezzo della scocca (resta della banda: si rimonta gratis) */
  private unpart(who: { name: string; pos: Vec3 }, slot: string) {
    if (!PART_SLOTS.includes(slot as PartSlot)) return null;
    const no = this.workshopNo(who);
    if (no !== false) return no;
    const { gang } = this.host;
    const parts = carPartsOf(gang);
    const was = partById(parts.on[slot as PartSlot] ?? '');
    if (!was) return null;
    delete parts.on[slot as PartSlot];
    keepCarParts(gang, parts);
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha smontato: ${partOn(was, parts.car).name}`,
          `${who.name} took off: ${partOn(was, parts.car).name}`,
          `${who.name} ha desmontado: ${partOn(was, parts.car).name}`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** l'auto della fuga: si compra dopo un colpo in banca riuscito, da Ponchutov, e la si trova subito lì davanti */
  private buyGetaway(who: { name: string; pos: Vec3 }): Txt | null {
    const no = this.workshopNo(who, true);
    if (no !== false) return no;
    const { gang } = this.host;
    if (gang.getaway) return null;
    if (!getawayUnlocked(gang))
      return T(() =>
        L(
          'Prima fate un colpo in banca come si deve',
          'Pull off a bank heist first',
          'Antes, dad un buen golpe al banco',
        ),
      );
    if (lockOf(gang, GETAWAY_CAR)) return T(() => lockOf(gang, GETAWAY_CAR)!);
    const busy = this.swapNo();
    if (busy) return busy;
    if (gang.money < GETAWAY_CAR.price)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    gang.money -= GETAWAY_CAR.price;
    gang.getaway = { on: false };
    this.swap('fuga');
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha comprato l’auto della fuga, coi documenti nuovi`,
          `${who.name} bought the getaway car, with fresh papers`,
          `${who.name} ha comprado el coche de la fuga, con papeles nuevos`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** quale mezzo usa la banda, uno solo: si scambiano sul ponte o da Ponchutov, gli altri restano in rimessa */
  private useCar(who: { name: string; pos: Vec3 }, kind: CarKind): Txt | null {
    const no = this.workshopNo(who);
    if (no !== false) return no;
    const { gang } = this.host;
    if (!ownsCar(gang, kind) || carKind(gang) === kind) return null;
    const busy = this.swapNo();
    if (busy) return busy;
    this.swap(kind);
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha tirato fuori ${CAR_NAME[kind]()}`,
          `${who.name} brought out ${CAR_NAME[kind]()}`,
          `${who.name} ha sacado ${CAR_NAME[kind]()}`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** per cambiare mezzo non ci dev'essere nessuno a bordo, né roba dentro: resterebbe su quello messo via */
  private swapNo() {
    if (!this.host.loaded()) return this.aboardNo();
    return T(() =>
      L(
        'C’è ancora roba dentro: prima va scaricata',
        'There’s still stuff inside: unload it first',
        'Aún hay cosas dentro: antes hay que descargarlas',
      ),
    );
  }

  private aboardNo() {
    return this.host.car.seats.some(Boolean)
      ? T(() =>
          L(
            'C’è ancora qualcuno in macchina',
            'Someone is still in the car',
            'Aún hay alguien en el coche',
          ),
        )
      : null;
  }

  /** un altro mezzo al posto di questo, alla sua altezza da terra e coi suoi posti */
  private swap(kind: CarKind) {
    const { car, gang } = this.host;
    const level = (k: CarKind) =>
      (k === 'fuga' ? GETAWAY_CAR.ride[(car.ride ?? 0) + 1]! : 0) - CAR_SINK[k];
    const was = level(carKind(gang));
    if (gang.getaway) gang.getaway.on = kind === 'fuga';
    if (gang.van) gang.van.on = kind === 'furgone';
    car.ride = undefined;
    car.gear = undefined;
    car.trunk = false;
    car.pos = [car.pos[0], car.pos[1] + level(kind) - was, car.pos[2]];
    fitSeats(car, kind);
  }

  /** il materasso: si toglie o si rimette, di giorno, con la macchina nel garage */
  private mattress(who: { name: string; pos: Vec3 }, on: boolean) {
    const { car, gang } = this.host;
    if (!inBase(who.pos) || carKind(gang) !== 'berlina' || hasMattress(gang) === on) return null;
    if (!this.host.isDay())
      return T(() =>
        L('Di notte niente officina', 'No workshop at night', 'De noche no hay taller'),
      );
    if (!inBase(car.pos))
      return T(() =>
        L(
          'Prima porta la macchina nel garage',
          'First bring the car into the garage',
          'Primero mete el coche en el garaje',
        ),
      );
    if (!on && gang.money < MATTRESS_OFF_PRICE)
      return T(() => L('Non bastano i soldi', 'Not enough money', 'No llega el dinero'));
    if (!on) gang.money -= MATTRESS_OFF_PRICE;
    gang.carMattress = on;
    this.host.toast(
      T(() =>
        on
          ? L(
              `${who.name} ha rimesso il materasso sul tetto`,
              `${who.name} put the mattress back on the roof`,
              `${who.name} ha vuelto a poner el colchón en el techo`,
            )
          : L(
              `${who.name} ha tolto il materasso dal tetto`,
              `${who.name} took the mattress off the roof`,
              `${who.name} ha quitado el colchón del techo`,
            ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  private shutter(from: Vec3, open: boolean) {
    if (Math.hypot(from[0] - GARAGE_DOOR.x, from[2] - GARAGE_DOOR.z) > 5) return null;
    if (open === this.state.open) return null;
    // si chiude anche di notte (Davide, 15 dicembre): la milizia nel garage non entra comunque
    if (!open) {
      if (this.host.people().some((p) => inDoorway(p, 0.5)) || inDoorway(this.host.car.pos, 2.1))
        return T(() =>
          L(
            'C’è qualcosa sotto la saracinesca',
            'Something is under the shutter',
            'Hay algo debajo de la persiana',
          ),
        );
    }
    this.state.open = open;
    return null;
  }
}

const isIndex = (n: unknown, length: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) < length;
