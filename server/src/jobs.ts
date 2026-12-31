import {
  atDrop,
  autoSpot,
  motoSpot,
  JOB_RIDES,
  VAN_FLEE,
  VAN_PATH,
  VAN_SPEED,
  VAN_STOPS,
  VAN_WAIT_MS,
  vanStart,
  vanTonight,
  type HeistPrep,
  type HeistSetup,
  type JobRide,
  type SidecarState,
  type Vec3,
} from '@game/shared';
import { within } from './room/kit.js';

// I setup del colpo nelle notti normali (shared/src/heistJobs.ts): il furgone delle armi, che gira da solo finché non lo si
// ferma, e l'auto della fuga parcheggiata. Chi li guida li muove dal suo client, come la moto col sidecar.

export interface JobsHost {
  people(): { id: string; pos: Vec3; out: boolean }[];
  /** la macchina della banda e il motorino: di traverso fermano il furgone */
  blocks(): Vec3[];
  /** un setup è fatto */
  done(what: HeistSetup, by: string): void;
  police(pos: Vec3): void;
  /** ha le pinze: taglia i fili dell'antifurto prima di partire */
  cutter(id: string): boolean;
  /** baccano: l'antifurto */
  wail(by: string): void;
}

/** quanto davanti al muso guarda l'autista (m), e quanto di lato */
const LOOK = 9;
const WIDE = 2.1;
/** quanto scappa dopo uno sparo (ms) */
const PANIC_MS = 25_000;
/** quanto resta fermo dopo che la strada è libera (ms) */
const HELD_MS = 3000;

export class HeistJobs {
  readonly rides: SidecarState[] = [];
  /** dove sta il furgone lungo il giro (m) */
  private s: number;
  private speed = 0;
  /** fermo a una consegna fino a, e l'ultima dove si è fermato */
  private wait = 0;
  private lastStop = -1;
  private panic = 0;
  /** qualcuno gli si è messo davanti: resta fermo fino a */
  private held = 0;
  private stolen = new Set<string>();

  constructor(
    private readonly host: JobsHost,
    seed: number,
    prep: HeistPrep,
  ) {
    this.s = vanStart(seed);
    const add = (apt: JobRide, pos: Vec3, yaw: number) =>
      this.rides.push({ apt, pos, yaw, speed: 0, throttle: 0, steer: 0, rider: null });
    if (vanTonight(seed) && !prep.done.includes('van')) {
      const p = VAN_PATH[this.s]!;
      add('van', [p.x, 0, p.z], p.yaw);
    }
    if (!prep.done.includes('auto')) {
      const a = autoSpot(seed);
      add('auto', [a.at[0], 0, a.at[1]], a.yaw);
    }
    if (!prep.done.includes('moto')) {
      const a = motoSpot(seed);
      add('moto', [a.at[0], 0, a.at[1]], a.yaw);
    }
  }

  find(id: string) {
    return this.rides.find((r) => r.apt === id);
  }
  /** chi è sopra, nel sidecar compreso */
  get riders() {
    return this.rides.flatMap((r) => [r.rider, ...(r.crew ?? [])]);
  }

  ride(userId: string, pos: Vec3, which: string) {
    const r = this.find(which);
    if (!r?.pos || r.rider || !JOB_RIDES.includes(r.apt as JobRide)) return;
    if (this.riders.includes(userId)) return;
    if (Math.hypot(pos[0] - r.pos[0], pos[2] - r.pos[2]) > 5 || Math.abs(r.speed) > 1.5) return;
    r.rider = userId;
    r.speed = 0;
    if (this.stolen.has(which)) return;
    this.stolen.add(which);
    if (which !== 'auto') return;
    if (this.host.cutter(userId)) r.hush = true;
    else this.host.wail(userId);
  }

  drive(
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
    const r = this.rides.find((x) => x.rider === userId);
    if (!r) return false;
    Object.assign(r, {
      pos: m.pos,
      yaw: m.yaw,
      speed: within(m.speed, 40),
      throttle: within(m.throttle, 1),
      steer: within(m.steer, 1),
      tilt: Number.isFinite(m.tilt) ? within(m.tilt!, 0.6) : undefined,
    });
    return true;
  }

  off(userId: string) {
    const r = this.rides.find((x) => x.rider === userId);
    if (r) Object.assign(r, { rider: null, speed: 0, throttle: 0, steer: 0 });
  }

  /** uno sparo vicino: l'autista scappa e chiama la milizia */
  shot(from: Vec3) {
    const v = this.find('van');
    if (!v?.pos || this.stolen.has('van') || Date.now() < this.panic) return;
    if (Math.hypot(from[0] - v.pos[0], from[2] - v.pos[2]) > 35) return;
    this.panic = Date.now() + PANIC_MS;
    this.wait = 0;
    this.host.police(v.pos);
  }

  tick(now: number, dt: number) {
    const van = this.find('van');
    if (van && !this.stolen.has('van')) this.tour(van, now, dt);
    // consegnati: fermi davanti al garage
    for (const r of [...this.rides]) {
      if (!this.stolen.has(r.apt) || !r.pos || !atDrop(r.pos) || Math.abs(r.speed) > 1) continue;
      const by = r.rider ?? '';
      this.rides.splice(this.rides.indexOf(r), 1);
      this.host.done(r.apt as HeistSetup, by);
    }
  }

  private tour(van: SidecarState, now: number, dt: number) {
    const n = VAN_PATH.length;
    const p = VAN_PATH[Math.floor(this.s) % n]!;
    const [dx, dz] = [Math.cos(p.yaw), -Math.sin(p.yaw)];
    const inFront = (q: Vec3, slack: number) => {
      const [x, z] = [q[0] - p.x, q[2] - p.z];
      const along = x * dx + z * dz;
      return (
        q[1] < 3 && along > 0 && along < LOOK + slack && Math.abs(x * dz - z * dx) < WIDE + slack
      );
    };
    const blocked =
      this.host.people().some((c) => !c.out && inFront(c.pos, 0)) ||
      this.host.blocks().some((q) => inFront(q, 1.8));
    const panic = now < this.panic;
    // chi l'ha fermato può girargli attorno fino alla portiera: non riparte con uno addosso, né appena si sposta
    const beside =
      this.speed < 1 &&
      !panic &&
      this.host.people().some((c) => !c.out && Math.hypot(c.pos[0] - p.x, c.pos[2] - p.z) < 4);
    if (blocked || beside) this.held = now + (panic ? 0 : HELD_MS);
    // una consegna: si ferma un po'
    const stop = VAN_STOPS.findIndex(({ s }) => {
      const d = (s - this.s + n) % n;
      return d < 3;
    });
    if (stop >= 0 && stop !== this.lastStop && !panic) {
      this.lastStop = stop;
      this.wait = now + VAN_WAIT_MS;
    }
    const want = blocked || now < this.held || now < this.wait ? 0 : panic ? VAN_FLEE : VAN_SPEED;
    const rate = want < this.speed ? 11 : 3;
    this.speed += Math.max(-rate * dt, Math.min(rate * dt, want - this.speed));
    this.s = (this.s + this.speed * dt) % n;
    const q = VAN_PATH[Math.floor(this.s) % n]!;
    const q2 = VAN_PATH[(Math.floor(this.s) + 1) % n]!;
    const f = this.s % 1;
    van.pos = [q.x + (q2.x - q.x) * f, 0, q.z + (q2.z - q.z) * f];
    van.yaw = q.yaw;
    van.speed = this.speed;
    van.throttle = want > this.speed ? 0.6 : 0.2;
  }
}
