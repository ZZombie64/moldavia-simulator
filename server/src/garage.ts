import {
  CAR_PAINTS,
  GARAGE_DOOR,
  LIFT,
  RADIO_STATIONS,
  carOnLift,
  inBase,
  inDoorway,
  liftRotation,
  nearLift,
  type CarState,
  type GangState,
  type GarageAction,
  type GarageState,
  type Vec3,
} from '@game/shared';

/** Quello che il garage chiede alla stanza: non la conosce, così si legge e si prova da solo. */
export interface GarageHost {
  readonly car: CarState;
  readonly gang: GangState;
  isDay(): boolean;
  /** dove sono i giocatori */
  people(): Vec3[];
  toast(text: string): void;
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
  act(who: { name: string; pos: Vec3 }, a: GarageAction): string | null {
    switch (a.do) {
      case 'lift':
        return this.lift(who.pos, a.up === true);
      case 'paint':
        return this.paint(who, a.paint);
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
    if (!this.host.isDay()) return 'Di notte niente officina: il ponte sveglia il palazzo';
    if (this.host.people().some(nearLift)) return 'Via dal ponte, prima che si muova!';
    if (up) {
      if (car.seats.some(Boolean)) return 'C’è ancora qualcuno in macchina';
      if (!carOnLift(car)) return 'Prima porta la macchina sul ponte, ben dritta';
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
    if (!inBase(who.pos) || !isIndex(paint, CAR_PAINTS.length)) return null;
    if (!this.host.isDay()) return 'Di notte niente officina';
    if (!carOnLift(car)) return 'Prima porta la macchina sul ponte';
    if ((gang.carPaint ?? 0) === paint) return null;
    gang.carPaint = paint;
    this.host.toast(
      `${who.name} ha ridipinto la macchina: ${CAR_PAINTS[paint]!.name.toLowerCase()}`,
    );
    this.host.gangChanged();
    return null;
  }

  private shutter(from: Vec3, open: boolean) {
    if (Math.hypot(from[0] - GARAGE_DOOR.x, from[2] - GARAGE_DOOR.z) > 5) return null;
    if (open === this.state.open) return null;
    if (!open) {
      if (!this.host.isDay())
        return 'Di notte resta su: se arriva la milizia si deve poter entrare';
      if (this.host.people().some((p) => inDoorway(p, 0.5)) || inDoorway(this.host.car.pos, 2.1))
        return 'C’è qualcosa sotto la saracinesca';
    }
    this.state.open = open;
    return null;
  }
}

const isIndex = (n: unknown, length: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) < length;
