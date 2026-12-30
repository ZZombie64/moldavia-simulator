import {
  BOAT_HOME,
  BOAT_ID,
  BOAT_LOAD,
  BOAT_REACH,
  BOAT_SEATS,
  HEARD_GAP,
  HEARD_REACH,
  HEARD_REST,
  ITEMS,
  type SidecarState,
  type Vec3,
  bodyKey,
  itemKindOf,
  roundOf,
  watchAt,
} from '@game/shared';
import { isVec, within } from './kit.js';
import type { Room } from '../room.js';

/** Il porto di Navi (docs/porto.md): i rumori sentiti da chi fa il giro, la sirena, la barca da rubare. */
export class Harbour {
  constructor(private readonly room: Room) {}

  /** la barca a motore: la muove chi la guida, qui chi c'è sopra e l'ultima posizione */
  boat: SidecarState | null = null;

  /** la notte comincia: la barca è al suo pontile */
  reset() {
    this.boat = {
      apt: BOAT_ID,
      pos: [...BOAT_HOME.pos],
      yaw: BOAT_HOME.yaw,
      speed: 0,
      throttle: 0,
      steer: 0,
      rider: null,
      crew: [],
    };
  }

  /** a che secondo della notte siamo */
  private get seconds() {
    return (Date.now() - this.room.nightStart) / 1000;
  }

  /** chi fa il giro ha sentito userId (lo dice chi fa rumore): si ferma e guarda da quella parte, per tutti */
  heard(userId: string, bi: number) {
    const c = this.room.free(userId);
    const r = roundOf(bi);
    if (!c || !r || this.room.heist) return;
    const { quarter, world } = this.room;
    if (quarter.porters.has(bi) || world.bodies[bodyKey('portinaia', bi)]) return;
    const list = world.heard?.[bi] ?? [];
    const t = this.seconds;
    const last = list.at(-1);
    if (last && t < last[0] + HEARD_REST + HEARD_GAP) return;
    const [x, , z] = c.state.pos;
    const w = watchAt(r, t, list);
    if (Math.hypot(x - w.x, z - w.z) > HEARD_REACH + 3) return;
    const noise: [number, number, number] = [t, x, z];
    (world.heard ??= {})[bi] = [...list, noise];
    this.room.broadcast({ t: 'heard', bi, noise });
  }

  /** la chiamata dal porto è partita: suona la sirena, la lancia accende il faro */
  siren() {
    if (this.room.world.siren !== undefined) return;
    this.room.world.siren = this.seconds;
    this.room.broadcast({ t: 'siren', at: this.seconds });
  }

  aboard(userId: string) {
    return !!this.boat && (this.boat.rider === userId || !!this.boat.crew?.includes(userId));
  }

  near(p: Vec3) {
    const at = this.boat?.pos;
    return !!at && Math.hypot(p[0] - at[0], p[2] - at[2]) < BOAT_REACH;
  }

  /** sale: il primo guida, gli altri si siedono */
  ride(userId: string) {
    const c = this.room.free(userId);
    const b = this.boat;
    if (!c || !b || this.room.heist || c.state.down || this.aboard(userId)) return;
    if (!this.near(c.state.pos)) return;
    if (!b.rider) b.rider = userId;
    else if (b.crew!.length < BOAT_SEATS - 1) b.crew!.push(userId);
  }

  /** scende: se guidava, il timone passa a chi è salito prima */
  off(userId: string) {
    const b = this.boat;
    if (!b || !this.aboard(userId)) return;
    b.crew = b.crew!.filter((id) => id !== userId);
    if (b.rider !== userId) return;
    Object.assign(b, { rider: b.crew.shift() ?? null, speed: 0, throttle: 0, steer: 0 });
  }

  drive(
    userId: string,
    m: { pos: Vec3; yaw: number; speed: number; throttle: number; steer: number },
  ) {
    const b = this.boat;
    if (b?.rider !== userId) return false;
    if (isVec(m.pos) && [m.yaw, m.speed, m.throttle, m.steer].every(Number.isFinite))
      Object.assign(b, {
        pos: m.pos,
        yaw: m.yaw,
        speed: within(m.speed, 12),
        throttle: within(m.throttle, 1),
        steer: within(m.steer, 1),
      });
    return true;
  }

  /** la roba pesante che uno ha in mano, sul fondo della barca */
  load(userId: string, item: unknown) {
    const c = this.room.free(userId);
    if (!c || typeof item !== 'string' || !this.near(c.state.pos)) return;
    const { items, lootSeed } = this.room.world;
    const s = Object.hasOwn(items, item) ? items[item] : undefined;
    const kind = itemKindOf(lootSeed, item);
    if (s?.at !== 'held' || s.by !== userId || !kind || !ITEMS[kind].hands) return;
    const taken = Object.values(items).flatMap((x) => (x.at === 'barca' ? [x.n] : []));
    const n = Array.from({ length: BOAT_LOAD }, (_, i) => i).find((i) => !taken.includes(i));
    if (n === undefined) return;
    this.room.loot.set(item, { at: 'barca', n }, userId);
  }
}
