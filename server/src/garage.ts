import {
  CAR_PAINTS,
  MATTRESS_OFF_PRICE,
  PAINT_PRICE,
  GARAGE_DOOR,
  LIFT,
  RADIO_STATIONS,
  carOnLift,
  carPartsOf,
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
  type CarState,
  type GangState,
  type GarageAction,
  type GarageState,
  type Txt,
  type Vec3,
} from '@game/shared';

/** Quello che il garage chiede alla stanza: non la conosce, così si legge e si prova da solo. */
export interface GarageHost {
  readonly car: CarState;
  readonly gang: GangState;
  isDay(): boolean;
  /** dove sono i giocatori */
  people(): Vec3[];
  toast(text: Txt): void;
  /** salva la banda e la rimanda a tutti */
  gangChanged(): void;
}

/** Le regole del garage: ponte, vernice, saracinesca, luce e radio. */
export class Garage {
  readonly state: GarageState = { up: false, height: 0, open: true, light: true, radio: 0 };

  constructor(private readonly host: GarageHost) {}

  /** la macchina è in aria (o ci sta andando): non si sale e non si apre il baule */
  get carRaised() {
    return this.state.up || this.state.height > 0;
  }

  /** Esegue un'azione di un giocatore; restituisce il motivo se non si può. */
  act(who: { name: string; pos: Vec3 }, a: GarageAction): Txt | null {
    switch (a.do) {
      case 'lift':
        return this.lift(who.pos, a.up === true);
      case 'paint':
        return this.paint(who, a.paint);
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
        if (inBase(who.pos) && isIndex(a.station, RADIO_STATIONS + 1)) this.state.radio = a.station;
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
        ),
      );
    if (this.host.people().some(nearLift))
      return T(() => L('Via dal ponte, prima che si muova!', 'Off the lift before it moves!'));
    if (up) {
      if (car.seats.some(Boolean))
        return T(() => L('C’è ancora qualcuno in macchina', 'Someone is still in the car'));
      if (!carOnLift(car))
        return T(() =>
          L(
            'Prima porta la macchina sul ponte, ben dritta',
            'First park the car on the lift, nice and straight',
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
    // la 0 è la macchina scassata: non si torna indietro
    if (!inBase(who.pos) || !isIndex(paint, CAR_PAINTS.length) || paint === 0) return null;
    if (!this.host.isDay()) return T(() => L('Di notte niente officina', 'No workshop at night'));
    if (!carOnLift(car))
      return T(() => L('Prima porta la macchina sul ponte', 'First park the car on the lift'));
    if ((gang.carPaint ?? 0) === paint) return null;
    if (gang.money < PAINT_PRICE) return T(() => L('Non bastano i soldi', 'Not enough money'));
    gang.money -= PAINT_PRICE;
    gang.carPaint = paint;
    this.host.toast(
      T(() =>
        L(
          `${who.name} ha ridipinto la macchina: ${CAR_PAINTS[paint]!.name.toLowerCase()}`,
          `${who.name} repainted the car: ${CAR_PAINTS[paint]!.name.toLowerCase()}`,
        ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  /** controlli comuni dei pezzi: di giorno, alla base, macchina sul ponte */
  private workshopNo(who: { pos: Vec3 }): Txt | null | false {
    if (!inBase(who.pos)) return null;
    if (!this.host.isDay()) return T(() => L('Di notte niente officina', 'No workshop at night'));
    if (!carOnLift(this.host.car))
      return T(() => L('Prima porta la macchina sul ponte', 'First park the car on the lift'));
    return false;
  }

  /** un pezzo: se non è della banda si paga dalla cassa, poi si monta (rimontare quelli già comprati è gratis) */
  private part(who: { name: string; pos: Vec3 }, id: string) {
    const p = typeof id === 'string' ? partById(id) : undefined;
    if (!p) return null;
    const no = this.workshopNo(who);
    if (no !== false) return no;
    const { gang } = this.host;
    const parts = carPartsOf(gang);
    if (parts.on[p.slot] === p.id || (p.level === 0 && !parts.on[p.slot])) return null;
    const buying = !ownsPart(parts, p.id);
    if (buying && gang.money < p.price)
      return T(() => L('Non bastano i soldi', 'Not enough money'));
    if (buying) {
      gang.money -= p.price;
      parts.owned.push(p.id);
    }
    if (p.level === 0) delete parts.on[p.slot];
    else parts.on[p.slot] = p.id;
    gang.carParts = parts;
    this.host.toast(
      T(() =>
        buying
          ? L(
              `${who.name} ha comprato e montato: ${p.name}`,
              `${who.name} bought and fitted: ${p.name}`,
            )
          : L(`${who.name} ha montato: ${p.name}`, `${who.name} fitted: ${p.name}`),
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
    gang.carParts = parts;
    this.host.toast(
      T(() => L(`${who.name} ha smontato: ${was.name}`, `${who.name} took off: ${was.name}`)),
    );
    this.host.gangChanged();
    return null;
  }

  /** il materasso: si toglie o si rimette, di giorno, con la macchina nel garage */
  private mattress(who: { name: string; pos: Vec3 }, on: boolean) {
    const { car, gang } = this.host;
    if (!inBase(who.pos) || hasMattress(gang) === on) return null;
    if (!this.host.isDay()) return T(() => L('Di notte niente officina', 'No workshop at night'));
    if (!inBase(car.pos))
      return T(() =>
        L('Prima porta la macchina nel garage', 'First bring the car into the garage'),
      );
    if (!on && gang.money < MATTRESS_OFF_PRICE)
      return T(() => L('Non bastano i soldi', 'Not enough money'));
    if (!on) gang.money -= MATTRESS_OFF_PRICE;
    gang.carMattress = on;
    this.host.toast(
      T(() =>
        on
          ? L(
              `${who.name} ha rimesso il materasso sul tetto`,
              `${who.name} put the mattress back on the roof`,
            )
          : L(
              `${who.name} ha tolto il materasso dal tetto`,
              `${who.name} took the mattress off the roof`,
            ),
      ),
    );
    this.host.gangChanged();
    return null;
  }

  private shutter(from: Vec3, open: boolean) {
    if (Math.hypot(from[0] - GARAGE_DOOR.x, from[2] - GARAGE_DOOR.z) > 5) return null;
    if (open === this.state.open) return null;
    if (!open) {
      if (!this.host.isDay())
        return T(() =>
          L(
            'Di notte resta su: se arriva la milizia si deve poter entrare',
            'It stays up at night: if the police come, you need to get in',
          ),
        );
      if (this.host.people().some((p) => inDoorway(p, 0.5)) || inDoorway(this.host.car.pos, 2.1))
        return T(() => L('C’è qualcosa sotto la saracinesca', 'Something is under the shutter'));
    }
    this.state.open = open;
    return null;
  }
}

const isIndex = (n: unknown, length: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) < length;
