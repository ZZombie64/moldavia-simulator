import {
  BOAT_ID,
  GANG_MOTO_ID,
  MOTO_HOME,
  type MopedState,
  type SidecarState,
  heistCarHome,
  inBase,
  L,
  type Vec3,
  itemKindOf,
  fitsMoped,
  MOPED_HOME,
} from '@game/shared';
import { isVec, within } from './kit.js';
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

/** Il motorino di Fred, la moto col sidecar di stanotte e quella della banda. */
export class Bikes {
  constructor(private readonly room: Room) {}

  /** nel colpo in cinque: chi ha guidato la moto per ultimo */
  motoBy: string | null = null;
  /** il motorino di Fred: lo muove chi ci sta sopra, qui solo chi è e l'ultima posizione */
  moped: MopedState = mopedHome();
  /** la moto col sidecar di stanotte, se c'è (sidecarVilla) */
  sidecar: SidecarState | null = null;
  /** quella comprata da Ponchutov, se la banda ce l'ha: di giorno e di notte, ma non nel colpo */
  own: SidecarState | null = null;
  /** chi è appena caduto dal motorino: per qualche secondo manda ancora dove striscia */
  private slider: string | null = null;
  private slideUntil = 0;

  /** a ogni cambio di fase torna fuori dal garage */
  resetOwn() {
    this.own = null;
    this.checkOwn();
  }
  /** appena comprata, c'è */
  checkOwn() {
    if (!this.room.gang.moto || this.own) return;
    const { pos, yaw } = MOTO_HOME;
    this.own = {
      apt: GANG_MOTO_ID,
      pos: [...pos],
      yaw,
      speed: 0,
      throttle: 0,
      steer: 0,
      rider: null,
    };
  }
  private rideOwn(userId: string) {
    const c = this.room.clients.get(userId);
    const s = this.own;
    if (!c || !s?.pos || s.rider || c.state.arrested || c.state.down) return;
    if (this.room.car.seats.includes(userId) || this.moped.rider === userId) return;
    if (Math.hypot(c.state.pos[0] - s.pos[0], c.state.pos[2] - s.pos[2]) > 3.5) return;
    s.rider = userId;
  }

  /** le moto col sidecar in giro: quella di stanotte (o del colpo), quella della banda, quella da rubare */
  private get motos() {
    return [this.sidecar, this.own, this.room.job.setups?.find('moto')].filter((s) => !!s);
  }
  /** su una moto, in sella o nel sidecar */
  aboard(userId: string) {
    return this.motos.some((s) => s.rider === userId || s.crew?.includes(userId));
  }
  /** quello che è legato nel sidecar di quella moto */
  private inTub(apt: string) {
    const { items } = this.room.world;
    return Object.keys(items).find((id) => {
      const s = items[id]!;
      return s.at === 'sidecar' && s.apt === apt;
    });
  }
  /** nel sidecar c'è un posto solo: per uno, per una cosa pesante, o per l'oro del colpo */
  private tubFree(s: SidecarState) {
    const gold = s === this.sidecar && this.room.heist?.state.moto;
    return !s.crew?.length && !gold && !this.inTub(s.apt);
  }
  /** a piedi accanto alla moto ferma (senza `pos` è ancora nel cortile, e dove lo sa solo il client) */
  private beside(p: Vec3, s: SidecarState) {
    if (Math.abs(s.speed) > 1.5) return false;
    return !s.pos || Math.hypot(p[0] - s.pos[0], p[2] - s.pos[2]) < 3.5;
  }
  /** la guida già un altro: ci si siede nel sidecar */
  private sit(userId: string, s: SidecarState) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested || c.state.down) return;
    if (this.beside(c.state.pos, s) && this.tubFree(s)) s.crew = [userId];
  }

  /** la roba pesante che uno ha in mano, legata nel sidecar */
  loadSidecar(userId: string, item: unknown, apt: unknown) {
    const c = this.room.clients.get(userId);
    const s = this.motos.find((x) => x.apt === apt);
    if (!c || c.state.arrested || !s || typeof item !== 'string' || !this.room.loot.live(item))
      return;
    if (this.room.phase === 'night' && this.room.heist) return;
    const { items, lootSeed } = this.room.world;
    const it = Object.hasOwn(items, item) ? items[item] : undefined;
    const kind = itemKindOf(lootSeed, item);
    if (it?.at !== 'held' || it.by !== userId || !kind || !fitsMoped(kind)) return;
    if (!this.beside(c.state.pos, s) || !this.tubFree(s)) return;
    this.room.loot.set(item, { at: 'sidecar', apt: s.apt }, userId);
  }
  /** si tira giù solo da vicino e a moto ferma */
  nearTub(p: Vec3, apt: string) {
    const s = this.motos.find((x) => x.apt === apt);
    return !!s && this.beside(p, s);
  }
  /** all'alba la moto è al garage: dentro, o parcheggiata lì davanti */
  tubHome(apt: string) {
    const p = this.motos.find((x) => x.apt === apt)?.pos;
    const [x, , z] = MOTO_HOME.pos;
    return !!p && (inBase(p) || Math.hypot(p[0] - x, p[2] - z) < 8);
  }
  /** la moto consegnata sparisce sotto un telo: quello che aveva nel sidecar va in magazzino */
  emptyTub(apt: string) {
    const item = this.inTub(apt);
    if (!item) return;
    this.room.loot.stashItem(item, this.room.loot.lastHolder.get(item) ?? '');
    this.room.broadcast({ t: 'stashValue', value: this.room.world.stashValue });
  }

  /** la moto del quinto è tornata davanti al garage, o dentro */
  motoHome() {
    return !!this.sidecar?.pos && heistCarHome(this.sidecar.pos);
  }

  /** sale solo chi ha il ruolo Fred, da vicino, se non è già in macchina o a terra */
  rideMoped(userId: string, on: boolean) {
    const c = this.room.clients.get(userId);
    if (!c) return;
    if (!on) return this.offMoped(userId);
    if (this.aboard(userId)) return;
    if (c.state.role !== 'fred')
      return this.room.refuse(c, () =>
        L(
          'È il motorino di Fred: lo guida solo lui',
          'It’s Fred’s scooter: only he rides it',
          'Es el ciclomotor de Fred: solo lo lleva él',
        ),
      );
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
    if (!this.room.loot.live(item) || !c || s?.at !== 'held' || s.by !== userId) return;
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
    Object.assign(this.moped, {
      pos: m.pos,
      yaw: m.yaw,
      lean: within(m.lean, 1.2),
      pitch: within(m.pitch, 1.4),
      speed: within(m.speed, 60),
      throttle: within(m.throttle, 1),
      steer: within(m.steer, 1),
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
    if (this.aboard(userId) || this.room.harbour.aboard(userId)) return;
    const taken = this.motos.find((x) => (which ? x.apt === which : x === s) && x.rider);
    if (taken) {
      if (this.room.car.seats.includes(userId) || this.moped.rider === userId) return;
      if (this.room.job.setups?.riders.includes(userId)) return;
      return this.sit(userId, taken);
    }
    if (which === BOAT_ID) {
      if (this.room.car.seats.includes(userId) || this.moped.rider === userId) return;
      if (this.room.job.setups?.riders.includes(userId)) return;
      return this.room.harbour.ride(userId);
    }
    if (which === GANG_MOTO_ID) return this.rideOwn(userId);
    if (which) {
      if (this.room.phase !== 'night' || !c || c.state.arrested || c.state.down) return;
      if (this.room.car.seats.includes(userId) || this.moped.rider === userId) return;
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
    m: {
      pos: Vec3;
      yaw: number;
      speed: number;
      throttle: number;
      steer: number;
      tilt?: number;
    },
  ) {
    const s = this.own?.rider === userId ? this.own : this.sidecar;
    if (!isVec(m.pos)) return;
    const nums = [m.yaw, m.speed, m.throttle, m.steer];
    if (!nums.every((n) => typeof n === 'number' && Number.isFinite(n))) return;
    if (this.room.harbour.drive(userId, m)) return;
    if (this.room.job.setups?.drive(userId, m)) return;
    if (!s || s.rider !== userId) return;
    Object.assign(s, {
      pos: m.pos,
      yaw: m.yaw,
      speed: within(m.speed, 40),
      throttle: within(m.throttle, 1),
      steer: within(m.steer, 1),
      tilt: Number.isFinite(m.tilt) ? within(m.tilt!, 0.6) : undefined,
    });
  }

  offSidecar(userId: string) {
    this.room.job.setups?.off(userId);
    this.room.harbour.off(userId);
    // chi sta nel sidecar ci resta anche se chi guida scende
    for (const s of this.motos) {
      if (s.crew?.includes(userId)) s.crew = s.crew.filter((id) => id !== userId);
      if (s.rider === userId) Object.assign(s, { rider: null, speed: 0, throttle: 0, steer: 0 });
    }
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
