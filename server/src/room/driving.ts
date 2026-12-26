import {
  type Vec3,
  T,
  L,
  type CarState,
  CAR_GEARS,
  RADIO_TAPE,
  RADIO_STATIONS,
} from '@game/shared';
import { isVec } from './kit.js';
import type { Room } from '../room.js';

/** La macchina della banda: posti, guida, comandi, baule, cassette. */
export class Driving {
  constructor(private readonly room: Room) {}

  /** da quando suona la cassetta (ms) */
  tapeAt = 0;

  /** un passante sotto la macchina: lo dice chi guida, lo vedono tutti uguale */
  walker(userId: string, i: number, push: Vec3, stray = false) {
    if (
      this.room.car.seats[0] !== userId ||
      !Number.isInteger(i) ||
      i < 0 ||
      i > 200 ||
      !isVec(push)
    )
      return;
    if (!stray) this.room.trophies.tally('runs', userId);
    this.room.broadcast({ t: 'walker', i, push, by: userId, ...(stray ? { stray } : {}) });
  }

  /** un bambino preso dalla macchina: sparisce nel fumo rosso, lo dice chi guida */
  kid(userId: string, i: number) {
    if (this.room.car.seats[0] !== userId || !Number.isInteger(i) || i < 0 || i > 200) return;
    this.room.broadcast({ t: 'kid', i, by: userId });
  }

  /** salire (posto libero, vicino alla macchina) o scendere (null) */
  seat(userId: string, seat: number | null) {
    const c = this.room.clients.get(userId);
    if (!c) return;
    if (seat === null) return this.unseat(userId);
    if (
      !Number.isInteger(seat) ||
      seat < 0 ||
      seat >= this.room.car.seats.length ||
      c.state.arrested
    )
      return;
    if (this.room.phase === 'night' && this.room.heist?.state.chase?.car === 0)
      return this.room.refuse(c, () =>
        L(
          'Quest’auto è andata: cercate quella di riserva',
          'This car is done for: find the spare',
          'Este coche está para el desguace: buscad el de reserva',
        ),
      );
    if (this.room.garage.carRaised)
      return this.room.refuse(c, () =>
        L(
          'È sul ponte: prima va abbassata',
          'It’s on the lift: lower it first',
          'Está en el elevador: antes hay que bajarlo',
        ),
      );
    if (this.room.car.seats[seat])
      return this.room.refuse(c, () =>
        L('Quel posto è preso', 'That seat is taken', 'Ese sitio está ocupado'),
      );
    const [x, , z] = this.room.car.pos;
    if (Math.hypot(c.state.pos[0] - x, c.state.pos[2] - z) > 5) return;
    this.unseat(userId);
    this.room.bikes.offMoped(userId);
    this.room.bikes.offSidecar(userId);
    this.room.car.seats[seat] = userId;
    if (this.room.car.seats.every(Boolean)) this.room.trophies.give('pieno', userId);
  }

  /** chi guida manda dove sta la macchina */
  drive(
    userId: string,
    m: Pick<
      CarState,
      | 'pos'
      | 'rot'
      | 'vel'
      | 'throttle'
      | 'steer'
      | 'horn'
      | 'hand'
      | 'dark'
      | 'susp'
      | 'gear'
      | 'rpm'
      | 'ride'
    >,
  ) {
    if (this.room.car.seats[0] !== userId) return;
    const nums = [...m.pos, ...m.rot, ...m.vel, m.throttle, m.steer];
    if (nums.length !== 12 || !nums.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return;
    this.room.car.susp =
      Array.isArray(m.susp) &&
      m.susp.length === 4 &&
      m.susp.every((n) => typeof n === 'number' && Number.isFinite(n))
        ? m.susp.map((n) => Math.max(0, Math.min(1, n)))
        : undefined;
    Object.assign(this.room.car, {
      pos: m.pos,
      rot: m.rot,
      vel: m.vel,
      throttle: m.throttle,
      steer: m.steer,
      horn: !!m.horn,
      hand: !!m.hand,
      dark: m.dark ? true : undefined,
      gear: Number.isInteger(m.gear) && m.gear! >= -1 && m.gear! <= CAR_GEARS ? m.gear : undefined,
      rpm:
        typeof m.rpm === 'number' && Number.isFinite(m.rpm)
          ? Math.max(0, Math.min(9000, m.rpm))
          : undefined,
      ride: m.ride === 1 || m.ride === -1 ? m.ride : undefined,
    });
    if (this.room.vehicle === 'furgone') this.room.van.shutOnTheMove();
    this.room.van.follow();
  }

  /** finestrino del proprio posto, radio dai posti davanti, baule da fuori vicino alla macchina */
  controls(userId: string, m: { window?: number; radio?: number; trunk?: boolean; tape?: string }) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested) return;
    const seat = this.room.car.seats.indexOf(userId);
    if (seat >= 0 && typeof m.window === 'number' && Number.isFinite(m.window))
      this.room.car.windows[seat] = Math.max(0, Math.min(1, m.window));
    if (
      (seat === 0 || seat === 1) &&
      Number.isInteger(m.radio) &&
      m.radio! >= 0 &&
      m.radio! <= (this.room.car.tape ? RADIO_TAPE : RADIO_STATIONS)
    ) {
      this.room.car.radio = m.radio!;
      this.touchedRadio(userId);
    }
    // una canzone da YouTube: qui passa solo l'id del video, mai il link
    if ((seat === 0 || seat === 1) && typeof m.tape === 'string' && /^[\w-]{11}$/.test(m.tape)) {
      this.room.car.tape = { id: m.tape, t: 0 };
      this.tapeAt = Date.now();
      this.room.car.radio = RADIO_TAPE;
      this.touchedRadio(userId);
      this.room.toast(
        T(() =>
          L(
            `${c.state.name} ha messo su una canzone`,
            `${c.state.name} put on a song`,
            `${c.state.name} ha puesto una canción`,
          ),
        ),
      );
      this.room.trophies.give('mixtape', userId);
    }
    if (
      typeof m.trunk === 'boolean' &&
      seat < 0 &&
      !this.room.garage.carRaised &&
      this.near(c.state.pos)
    )
      this.room.car.trunk = m.trunk;
  }

  /** la mano sull'autoradio la muove chi l'ha toccata, e la vedono tutti */
  private touchedRadio(by: string) {
    this.room.broadcast({ t: 'gesture', act: 'radio', by });
  }

  canPlayTape(userId: string) {
    const c = this.room.clients.get(userId);
    const seat = this.room.car.seats.indexOf(userId);
    return !!c && !c.state.arrested && (seat === 0 || seat === 1);
  }

  /** una canzone da file, già caricata: parte fra un attimo, il tempo che tutti la scarichino */
  playFile(userId: string, id: string, name: string) {
    if (!this.canPlayTape(userId)) return false;
    this.room.car.tape = { id, t: -2.5, file: name };
    this.tapeAt = Date.now() + 2500;
    this.room.car.radio = RADIO_TAPE;
    this.touchedRadio(userId);
    const who = this.room.clients.get(userId)!.state.name;
    this.room.trophies.give('mixtape', userId);
    const title = () =>
      name === 'senza titolo' ? L('senza titolo', 'untitled', 'sin título') : name;
    this.room.toast(
      T(() =>
        L(
          `${who} ha messo su «${title()}»`,
          `${who} put on “${title()}”`,
          `${who} ha puesto «${title()}»`,
        ),
      ),
    );
    return true;
  }

  /** roba mollata dentro il baule aperto: viaggia con la macchina */
  stow(userId: string, item: string, pos: Vec3, rot: [number, number, number, number]) {
    const s = this.room.world.items[item];
    const c = this.room.clients.get(userId);
    if (this.room.phase !== 'night' || !c || s?.at !== 'held' || s.by !== userId) return;
    if (!this.room.car.trunk || !this.near(c.state.pos)) return;
    const nums = [...pos, ...rot];
    if (nums.length !== 7 || !nums.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return;
    // nel furgone non conta dove: si impila tutto dietro
    if (this.room.vehicle === 'furgone') return this.room.van.put(userId, item);
    // dentro il vano del baule (sistema della macchina: x avanti, origine a terra)
    const [x, y, z] = pos;
    if (x < -2.4 || x > -1.0 || y < 0 || y > 1.4 || Math.abs(z) > 1) return;
    this.room.loot.set(item, { at: 'trunk', pos, rot }, userId);
  }

  near(p: Vec3) {
    const [x, , z] = this.room.car.pos;
    return Math.hypot(p[0] - x, p[2] - z) < 5;
  }

  unseat(userId: string) {
    const i = this.room.car.seats.indexOf(userId);
    if (i < 0) return;
    this.room.car.seats[i] = null;
    if (i === 0) Object.assign(this.room.car, { vel: [0, 0, 0], throttle: 0, horn: false });
  }
}
