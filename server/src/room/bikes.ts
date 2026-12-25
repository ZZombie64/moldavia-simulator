import {
  type MopedState,
  type SidecarState,
  heistCarHome,
  T,
  L,
  type Vec3,
  itemKindOf,
  fitsMoped,
  MOPED_HOME,
} from '@game/shared';
import { send, isVec } from './kit.js';
import type { Room } from '../room.js';

/** il motorino al suo posto, davanti al garage */
export const mopedHome = (): MopedState => ({
  pos: [...MOPED_HOME.pos],
  yaw: MOPED_HOME.yaw,
  lean: 0,
  pitch: 0,
  speed: 0,
  throttle: 0,
  steer: 0,
  horn: false,
  rider: null,
});

/** Il motorino di Fred e la moto col sidecar. */
export class Bikes {
  constructor(private readonly room: Room) {}

  /** nel colpo in cinque: chi ha guidato la moto per ultimo */
  motoBy: string | null = null;
  /** il motorino di Fred: lo muove chi ci sta sopra, qui solo chi è e l'ultima posizione */
  moped: MopedState = mopedHome();
  /** la moto col sidecar di stanotte, se c'è (sidecarVilla) */
  sidecar: SidecarState | null = null;
  /** chi è appena caduto dal motorino: per qualche secondo manda ancora dove striscia */
  private slider: string | null = null;
  private slideUntil = 0;

  /** la moto del quinto è tornata davanti al garage, o dentro */
  motoHome() {
    return !!this.sidecar?.pos && heistCarHome(this.sidecar.pos);
  }

  // ---- motorino di Fred ----

  /** sale solo chi ha il ruolo Fred, da vicino, se non è già in macchina o a terra */
  rideMoped(userId: string, on: boolean) {
    const c = this.room.clients.get(userId);
    if (!c) return;
    if (!on) return this.offMoped(userId);
    if (c.state.role !== 'fred')
      return send(c.ws, {
        t: 'error',
        message: T(() =>
          L(
            'È il motorino di Fred: lo guida solo lui',
            'It’s Fred’s scooter: only he rides it',
            'Es el ciclomotor de Fred: solo lo lleva él',
          ),
        ),
      });
    if (
      this.moped.rider ||
      c.state.arrested ||
      c.state.down ||
      this.room.car.seats.includes(userId)
    )
      return;
    const [x, , z] = this.moped.pos;
    if (Math.hypot(c.state.pos[0] - x, c.state.pos[2] - z) > 3.5) return;
    this.moped.rider = userId;
    // se era per terra, Fred lo tira su
    Object.assign(this.moped, { fallen: false, lean: 0, pitch: 0 });
  }

  nearMoped(p: Vec3) {
    const [x, , z] = this.moped.pos;
    return Math.hypot(p[0] - x, p[2] - z) < 3.5;
  }

  /** l'oggetto legato sul portapacchi, se c'è */
  private tied() {
    return Object.keys(this.room.world.items).find(
      (id) => this.room.world.items[id]!.at === 'moped',
    );
  }

  /** chiunque può legare la roba pesante sul motorino, da fermo e in piedi: una cosa sola */
  tieMoped(userId: string, item: string) {
    const c = this.room.clients.get(userId);
    const s = this.room.world.items[item];
    if (this.room.phase !== 'night' || !c || s?.at !== 'held' || s.by !== userId) return;
    const kind = itemKindOf(this.room.world.lootSeed, item);
    if (!kind || !fitsMoped(kind) || this.tied()) return;
    if (this.moped.rider || this.moped.fallen || !this.nearMoped(c.state.pos)) return;
    this.room.loot.set(item, { at: 'moped' }, userId);
  }

  /** chi è sopra manda dove sta il motorino */
  driveMoped(userId: string, m: Omit<MopedState, 'rider'>) {
    // chi guida, o chi è appena caduto finché il motorino striscia
    const sliding =
      this.moped.rider === null && this.slider === userId && Date.now() < this.slideUntil;
    if (this.moped.rider !== userId && !sliding) return;
    const nums = [
      ...(Array.isArray(m.pos) ? m.pos : []),
      m.yaw,
      m.lean,
      m.pitch,
      m.speed,
      m.throttle,
      m.steer,
    ];
    if (nums.length !== 9 || !nums.every((n) => typeof n === 'number' && Number.isFinite(n)))
      return;
    const clamp = (n: number, a: number) => Math.max(-a, Math.min(a, n));
    Object.assign(this.moped, {
      pos: m.pos,
      yaw: m.yaw,
      lean: clamp(m.lean, 1.2),
      pitch: clamp(m.pitch, 1.4),
      speed: clamp(m.speed, 60),
      throttle: clamp(m.throttle, 1),
      steer: clamp(m.steer, 1),
      horn: !!m.horn,
      fallen: !!m.fallen,
    });
    // caduto: gli elastici saltano e la roba resta sull'asfalto
    const load = this.moped.fallen ? this.tied() : undefined;
    if (load) {
      const [x, y, z] = m.pos;
      const behind: Vec3 = [x - Math.cos(m.yaw) * 1.1, y + 0.05, z + Math.sin(m.yaw) * 1.1];
      this.room.loot.set(load, { at: 'world', pos: behind }, userId);
    }
  }

  /** sulla moto col sidecar: chiunque, di notte, vicino, se non è già su un altro mezzo */
  rideSidecar(userId: string, on: boolean, which?: string) {
    const c = this.room.clients.get(userId);
    const s = this.sidecar;
    if (!on) return this.offSidecar(userId);
    if (which) {
      if (this.room.phase !== 'night' || !c || c.state.arrested || c.state.down) return;
      if (this.room.car.seats.includes(userId) || this.moped.rider === userId) return;
      if (this.sidecar?.rider === userId) return;
      return this.room.job.setups?.ride(userId, c.state.pos, which);
    }
    if (!c || !s || this.room.job.setups?.riders.includes(userId)) return;
    if (this.room.phase !== 'night' || s.rider || c.state.arrested || c.state.down) return;
    if (this.room.car.seats.includes(userId) || this.moped.rider === userId) return;
    if (s.pos && Math.hypot(c.state.pos[0] - s.pos[0], c.state.pos[2] - s.pos[2]) > 3.5) return;
    s.rider = userId;
    this.motoBy = userId;
  }

  /** chi la guida manda dove sta la moto col sidecar */
  driveSidecar(
    userId: string,
    m: { pos: Vec3; yaw: number; speed: number; throttle: number; steer: number },
  ) {
    const s = this.sidecar;
    if (!isVec(m.pos)) return;
    const nums = [m.yaw, m.speed, m.throttle, m.steer];
    if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return;
    if (this.room.job.setups?.drive(userId, m)) return;
    if (!s || s.rider !== userId) return;
    const clamp = (n: number, a: number) => Math.max(-a, Math.min(a, n));
    Object.assign(s, {
      pos: m.pos,
      yaw: m.yaw,
      speed: clamp(m.speed, 40),
      throttle: clamp(m.throttle, 1),
      steer: clamp(m.steer, 1),
    });
  }

  offSidecar(userId: string) {
    this.room.job.setups?.off(userId);
    if (this.sidecar?.rider !== userId) return;
    Object.assign(this.sidecar, { rider: null, speed: 0, throttle: 0, steer: 0 });
  }

  offMoped(userId: string) {
    if (this.moped.rider !== userId) return;
    this.moped.rider = null;
    this.slider = userId;
    this.slideUntil = Date.now() + 6000;
    // la piega resta: se è caduto, sta per terra di lato
    Object.assign(this.moped, { throttle: 0, steer: 0, horn: false });
  }
}
