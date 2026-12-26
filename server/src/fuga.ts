import {
  BANK_OUT,
  BRIDGE_HEAD,
  BRIDGE_NEAR,
  BRIDGE_WAIT_MS,
  CAR_HURT,
  PLATES_HURT,
  CHASE_POINTS,
  NAVI_SHORE_X,
  OLD_CAR_MIN,
  PIAZZA_R,
  POINT_LEFT_MS,
  POINT_MS,
  POINT_R,
  SHAKE,
  SMASH_SPEED,
  SPARE_R,
  SPARE_SPOTS,
  STREET_CARS,
  STREET_HP,
  STREET_HURT,
  chaseCars,
  escapePlan,
  FOE_DMG,
  holdMs,
  isStreetMan,
  onSpot,
  spikeV,
  streetMen,
  streetPost,
  streetUp,
  type CarState,
  type ChasePhase,
  type HeistChase,
  type HeistState,
  type NpcState,
  type SidecarState,
  type ServerMessage,
  type Vec3,
} from '@game/shared';

// La fuga dalla banca con l'allarme (shared/src/heistEscape.ts): le fasi, i militi in piazza, i colpi per strada, il
// blocco che si apre, la vita dell'auto. Le volanti che girano le muove il client del capo (npc/militia.ts): da qui si
// chiamano, e si decide quando sparano. Se un colpo arrivato è fermato da un muro lo sa solo il client di chi è mirato
// (resShot, come per gli abitanti armati). Ogni fase finisce anche da sola: non si resta mai chiusi da nessuna parte.

/** quello che la fuga chiede alla stanza */
export interface StreetHost {
  /** la milizia che gira, come la manda il capo */
  npcs(): NpcState[];
  car(): CarState;
  /** la moto del quinto, se siete in cinque */
  moto?(): SidecarState | null;
  /** tutti giù dall'auto che non va più */
  unseat(): void;
  /** l'auto della banda adesso è quella di riserva, qui */
  swap(pos: Vec3, rot: CarState['rot']): void;
  /** il samovar esce dal baule */
  samovar(pos: Vec3): void;
  /** la saracinesca del garage: giù finché vi inseguono */
  shutter(open: boolean): void;
}
interface Run {
  state: HeistState;
  crew(): number;
  hurt(id: string, dmg: number): void;
  changed(): void;
  police(pos: Vec3): void;
  broadcast(msg: ServerMessage): void;
}
export interface Runner {
  id: string;
  pos: Vec3;
  crouch: boolean;
}

const flat = (a: readonly number[], b: { x: number; z: number }) =>
  Math.hypot(a[0]! - b.x, a[2]! - b.z);
const crewOf = (id: string) => id.split('~')[0]!;
/** fin dove sparano: i militi in piazza, e quelli delle volanti */
const STREET_REACH = 46;
const PATROL_REACH = 36;
/** quanto si aspetta la risposta di chi è mirato */
const ANSWER_MS = 1500;
/** le volanti chiamate in tutto, e ogni quanto al massimo */
const CALLS = 30;
const CALL_MS = 6000;

export class Escape {
  private last = 0;
  private callAt = 0;
  private calls = 0;
  /** l'ultima volta che una volante vi aveva davanti */
  private seenAt = 0;
  private raised = false;
  private nextShot = new Map<string, number>();
  private pending = new Map<string, { target: string; car: boolean; until: number }>();
  private vel: Vec3 = [0, 0, 0];
  private spiked = new Set<number>();
  private crashAt = 0;
  private pace = new Map<string, { pos: Vec3; v: number }>();
  private sunk = 0;
  private deadAt = 0;
  private emptyAt = 0;

  constructor(
    private readonly host: StreetHost,
    private readonly run: Run,
  ) {}

  /** vi stanno ancora dietro: col bottino in garage non si entra */
  get locked() {
    const c = this.run.state.chase;
    return !!c && c.phase !== 'seminati';
  }

  /** out: chi è in piedi fuori dalla banca; inside: quanti sono ancora dentro */
  tick(now: number, out: Runner[], inside: number) {
    const s = this.run.state;
    const dt = this.last ? Math.min(0.2, (now - this.last) / 1000) : 0;
    this.last = now;
    if (!s.loud) return;
    const navi = out.filter((p) => p.pos[0] > NAVI_SHORE_X);
    if (!s.chase) {
      if (!navi.length) return;
      this.begin(now, navi);
    }
    const c = s.chase!;
    // chi scappa: il più vicino al ponte
    const lead = [...navi].sort((a, b) => a.pos[0] - b.pos[0])[0];
    this.paces(out, dt);
    // l'auto è di qua con chi la guida, o di là non c'è più nessuno: si passa al quartiere. Chi è rimasto indietro (il
    // quinto, col motorino) non tiene chiuso il garage a tutti
    const car = this.host.car();
    const home = !!car.seats[0] && car.pos[0] < NAVI_SHORE_X - 4;
    const over = out.length > 0 && !navi.length && !inside;
    if ((over || home) && c.phase !== 'piazza' && c.phase !== 'quartiere' && c.phase !== 'seminati')
      this.quartiere(now, home ? car.pos : out[0]!.pos);
    else if (over && c.phase === 'piazza') this.quartiere(now, out[0]!.pos);
    switch (c.phase) {
      case 'piazza': {
        const loot =
          s.car > 0 ||
          !!s.moto ||
          s.samovar === 'auto' ||
          out.some((p) => (s.men[p.id]?.bag ?? 0) > 0);
        const gone = navi.find((p) => flat(p.pos, BANK_OUT.strada) > PIAZZA_R);
        if (gone && (loot || !inside)) this.caccia(now, gone.pos);
        break;
      }
      case 'caccia':
        this.points(now, out);
        if (now >= c.opens) this.go('ponte', now);
        else if (lead) this.call(now, lead.pos);
        break;
      case 'ponte':
        if (!lead) break;
        this.call(now, lead.pos);
        if (this.raised) break;
        if (flat(lead.pos, BRIDGE_HEAD) < BRIDGE_NEAR || now - c.since > BRIDGE_WAIT_MS) {
          // il guardiano ha avuto l'ordine: una volta sola
          this.raised = true;
          s.bridge = now;
          this.run.changed();
        }
        break;
      case 'quartiere':
        this.shake(now, out);
        break;
    }
    if (c.phase === 'piazza') this.refill(now, out);
    this.carTick(now, dt, out);
    this.fire(now, out);
  }

  /** quanto va veloce ognuno (m/s): chi corre in motorino si prende peggio */
  private paces(out: Runner[], dt: number) {
    if (dt <= 0) return;
    for (const p of out) {
      const was = this.pace.get(p.id);
      const v = was
        ? Math.min(25, Math.hypot(p.pos[0] - was.pos[0], p.pos[2] - was.pos[2]) / dt)
        : 0;
      this.pace.set(p.id, { pos: [...p.pos], v: was ? was.v + (v - was.v) * 0.15 : 0 });
    }
  }
  private go(phase: ChasePhase, now: number) {
    const c = this.run.state.chase!;
    c.phase = phase;
    c.since = now;
    this.run.changed();
  }

  /** qualcuno è uscito con l'allarme: davanti ci sono già le volanti, dove non danno addosso a nessuno */
  private begin(now: number, near: Runner[]) {
    const car = this.host.car().pos;
    const free = STREET_CARS.map((p, i) => ({ p, i })).filter(
      ({ p }) => flat(car, p) > 5.5 && near.every((q) => flat(q.pos, p) > 3.5),
    );
    // una per parte e una in mezzo, se si può: resta sempre un varco
    const cars = [...new Set([free[0], free.at(-1), free[1]].filter((x) => !!x).map((x) => x.i))];
    const c: HeistChase = {
      phase: 'piazza',
      since: now,
      car: 1,
      cars,
      men: {},
      opens: 0,
      points: [],
      broken: [],
    };
    this.run.state.chase = c;
    this.line();
    this.emptyAt = now;
    this.run.changed();
  }
  /** i militi ai loro posti, tutti in piedi */
  private line() {
    const c = this.run.state.chase!;
    if (!c.cars.length) return;
    const crew = this.run.crew();
    for (let i = 0; i < Math.min(streetMen(crew), c.cars.length * 2); i++)
      c.men[`via${i}`] = {
        car: c.cars[i % c.cars.length]!,
        side: i < c.cars.length ? -1 : 1,
        hp: STREET_HP,
      };
  }
  /** se tornate dentro per un po', fuori danno il cambio ai caduti */
  private refill(now: number, out: Runner[]) {
    if (out.length) this.emptyAt = now;
    else if (now - this.emptyAt > 30000) {
      this.emptyAt = now;
      this.line();
      this.run.changed();
    }
  }

  private caccia(now: number, pos: Vec3) {
    this.run.state.chase!.opens = now + holdMs(this.run.crew());
    this.go('caccia', now);
    this.call(now, pos);
  }
  private quartiere(now: number, pos: Vec3) {
    this.go('quartiere', now);
    this.host.shutter(false);
    this.callAt = 0;
    this.seenAt = now;
    this.call(now, pos);
  }

  /** un'altra volante, se di qua ne girano meno del giusto */
  private call(now: number, pos: Vec3) {
    if (now < this.callAt || this.calls >= CALLS) return;
    const here = (x: number) => x > NAVI_SHORE_X === pos[0] > NAVI_SHORE_X;
    const on = new Set(
      this.host
        .npcs()
        .filter((n) => !n.out && n.mode !== 'leave' && here(n.pos[0]))
        .map((n) => crewOf(n.id)),
    );
    if (on.size >= chaseCars(this.run.crew())) return;
    this.calls++;
    // le prime arrivano una dietro l'altra
    this.callAt = now + (on.size > 1 ? CALL_MS : CALL_MS / 3);
    this.run.police(pos);
  }

  /** passando dai punti segnati il blocco si apre prima */
  private points(now: number, out: Runner[]) {
    const c = this.run.state.chase!;
    CHASE_POINTS.forEach((p, i) => {
      if (c.points.includes(i) || !out.some((q) => flat(q.pos, p) < POINT_R)) return;
      c.points.push(i);
      c.opens = Math.max(Math.min(c.opens, now + POINT_LEFT_MS), c.opens - POINT_MS);
      this.run.changed();
    });
  }

  /** nel quartiere: finita quando non vi vedono più da un po', e comunque dopo un minuto e mezzo abbondante */
  private shake(now: number, out: Runner[]) {
    const c = this.run.state.chase!;
    if (out[0] && now - c.since < SHAKE.min) this.call(now, out[0].pos);
    const ids = new Set(out.map((p) => p.id));
    if (this.host.npcs().some((n) => n.mode === 'chase' && !n.lost && !!n.prey && ids.has(n.prey)))
      this.seenAt = now;
    const t = now - c.since;
    if (t < SHAKE.min || (now - this.seenAt < SHAKE.lost && t < SHAKE.max)) return;
    this.go('seminati', now);
    this.host.shutter(true);
  }

  // ---- l'auto ----

  private hurtCar(by: number) {
    const c = this.run.state.chase!;
    if (c.phase === 'seminati' || c.car <= 0) return;
    const k = this.run.state.plates && (!c.old || c.fine) ? PLATES_HURT : 1;
    c.car = Math.max(c.old ? OLD_CAR_MIN : 0, c.car - by * k);
    this.run.changed();
  }

  private carTick(now: number, dt: number, out: Runner[]) {
    const c = this.run.state.chase!;
    const car = this.host.car();
    const driven = !!car.seats[0];
    const speed = Math.hypot(car.vel[0], car.vel[2]);
    // le botte: un salto di velocità da un messaggio all'altro
    if (driven) {
      const jump = Math.hypot(car.vel[0] - this.vel[0], car.vel[2] - this.vel[2]);
      // i rimbalzi della stessa botta contano una volta sola
      if (jump > 5 && now - this.crashAt > 1200) {
        this.crashAt = now;
        this.hurtCar(Math.min(CAR_HURT.crashMax, (jump - 4) * CAR_HURT.crash));
      }
    }
    this.vel = [...car.vel];
    if (driven && (c.phase === 'caccia' || c.phase === 'ponte')) this.road(c, car.pos, speed);
    // la moto del quinto: anche lei apre i blocchi leggeri, e sui chiodi buca
    const b = this.host.moto?.();
    if (b?.rider && b.pos && (c.phase === 'caccia' || c.phase === 'ponte'))
      this.road(c, b.pos, Math.abs(b.speed), true);
    // sul fondo del lago non serve più a niente (l'oro lo riporta a riva heist.ts)
    this.sunk = car.pos[1] < -1.5 ? this.sunk + dt : 0;
    if (c.spare === undefined && (c.car <= 0 || this.sunk > 4)) this.wrecked(now, out);
    if (c.spare !== undefined) this.takeSpare(now, out);
  }

  /** blocchi leggeri e strisce chiodate */
  private road(c: HeistChase, pos: Vec3, speed: number, moto = false) {
    const plan = escapePlan(this.run.state.seed);
    plan.lights.forEach((l, i) => {
      if (c.broken.includes(i) || speed < SMASH_SPEED) return;
      const { u, v } = onSpot(l, pos[0], pos[2]);
      if (Math.abs(u) > 3.4 || Math.abs(v) > l.w / 2 + 1.5) return;
      c.broken.push(i);
      if (!moto) this.hurtCar(CAR_HURT.light);
      this.run.changed();
    });
    plan.spikes.forEach((k, i) => {
      if (this.spiked.has(i)) return;
      const { u, v } = onSpot(k, pos[0], pos[2]);
      const strip = spikeV(k);
      // mezza carreggiata dell'auto: basta una ruota
      if (Math.abs(u) > 1.8 || Math.abs(v - strip.at) > strip.half + 0.7) return;
      if (moto) {
        if (this.run.state.motoFlat) return;
        this.run.state.motoFlat = true;
        return this.run.changed();
      }
      this.spiked.add(i);
      c.flat = true;
      this.hurtCar(CAR_HURT.spikes);
      this.run.changed();
    });
  }

  /** l'auto è andata: il bottino resta lì accanto, e da un'altra parte ce n'è una vecchia che va ancora */
  private wrecked(now: number, out: Runner[]) {
    const s = this.run.state;
    const c = s.chase!;
    const at = this.host.car().pos;
    c.car = 0;
    this.deadAt = now;
    this.spill(at);
    // sul fondo del lago si cerca dalla parte dove sta la gente
    const under = at[1] < -1.5;
    const from = under && out[0] ? out[0].pos : at;
    const side = from[0] > NAVI_SHORE_X;
    const far = SPARE_SPOTS.map((p, i) => ({ i, side: p.x > NAVI_SHORE_X, d: flat(from, p) }))
      .filter((p) => p.side === side)
      .sort((a, b) => a.d - b.d);
    c.spare = (far.find((p) => p.d > 25) ?? far[0]!).i;
    this.run.changed();
  }
  private spill(at: Vec3) {
    const s = this.run.state;
    if (at[1] < -1.5) return;
    const by: Vec3 = [at[0] + 1.6, Math.max(0.05, at[1] - 0.5), at[2] + 1.6];
    if (s.car > 0) s.drops.push({ pos: by, n: s.car });
    s.car = 0;
    if (s.samovar === 'auto') this.host.samovar([by[0], by[1] + 0.4, by[2] - 1]);
  }
  private takeSpare(now: number, out: Runner[]) {
    const c = this.run.state.chase!;
    const car = this.host.car();
    // si è fermata: giù tutti
    if (now - this.deadAt > 2500 && car.seats.some(Boolean)) this.host.unseat();
    const p = SPARE_SPOTS[c.spare!]!;
    if (!out.some((q) => !car.seats.includes(q.id) && flat(q.pos, p) < SPARE_R)) return;
    // quello che avevano ricaricato sulla carcassa
    this.spill(car.pos);
    if (car.pos[1] > -1.5) c.wreck = { pos: [...car.pos], rot: [...car.rot] };
    this.host.unseat();
    this.host.swap([p.x, 0.6, p.z], [0, Math.sin(p.yaw / 2), 0, Math.cos(p.yaw / 2)]);
    this.vel = [0, 0, 0];
    c.old = true;
    if (this.run.state.spare) c.fine = true;
    c.car = c.fine ? 1 : 0.7;
    c.flat = undefined;
    c.spare = undefined;
    this.sunk = 0;
    this.run.changed();
  }

  // ---- i colpi ----

  /** militi in piazza e volanti: chi ha qualcuno a tiro spara; se il colpo è buono lo conferma chi è mirato */
  private fire(now: number, out: Runner[]) {
    const c = this.run.state.chase!;
    for (const [k, p] of this.pending) if (now > p.until) this.pending.delete(k);
    if (c.phase === 'seminati' || !out.length) return;
    for (const [k, m] of Object.entries(c.men)) {
      // il tempo di sbucare
      if (m.hp <= 0 || !streetUp(k, now) || !streetUp(k, now - 700)) continue;
      const at = streetPost(m, true);
      const t = out
        // chi esce dal retro ha la banca in mezzo
        .filter((q) => q.pos[2] > BANK_OUT.strada.z - 2 && flat(q.pos, at) < STREET_REACH)
        .sort((a, b) => flat(a.pos, at) - flat(b.pos, at))[0];
      if (t) this.shoot(now, k, at, t, 900 + Math.random() * 700);
    }
    for (const n of this.host.npcs()) {
      // chi guida guida
      if (n.mode !== 'chase' || n.lost || n.out || n.seat === 0 || !n.prey) continue;
      const t = out.find((q) => q.id === n.prey);
      const at = { x: n.pos[0], z: n.pos[2] };
      if (t && flat(t.pos, at) < PATROL_REACH)
        this.shoot(now, n.id, at, t, 1300 + Math.random() * 900);
    }
  }
  private shoot(now: number, k: string, at: { x: number; z: number }, t: Runner, every: number) {
    const due = this.nextShot.get(k);
    if (due && now < due) return;
    this.nextShot.set(k, now + every);
    // il primo colpo non parte mai subito: c'è il tempo di accorgersene
    if (!due) return;
    const car = this.host.car();
    const inCar = car.seats.includes(t.id);
    const v = inCar ? Math.hypot(car.vel[0], car.vel[2]) : (this.pace.get(t.id)?.v ?? 0);
    const aim =
      0.55 -
      flat(t.pos, at) * 0.007 -
      v * (inCar ? 0.012 : 0.022) -
      (t.crouch && !inCar ? 0.12 : 0);
    const hit = Math.random() < Math.max(0.1, aim);
    if (hit) this.pending.set(k, { target: t.id, car: inCar, until: now + ANSWER_MS });
    this.run.broadcast({ t: 'heistShot', k, target: t.id, hit });
  }
  /** chi era mirato dice se il colpo è arrivato (muri, auto e volanti li vede lui) */
  answer(id: string, k: string, hit: boolean) {
    const p = this.pending.get(k);
    if (!p || p.target !== id || !this.run.state.chase) return;
    this.pending.delete(k);
    if (!hit || Date.now() > p.until) return;
    const dmg = FOE_DMG;
    if (!p.car) return this.run.hurt(id, (isStreetMan(k) ? 11 : 9) * dmg * STREET_HURT);
    this.hurtCar(CAR_HURT.shot * dmg);
    if (Math.random() < 0.25) this.run.hurt(id, 7 * dmg * STREET_HURT);
  }
  /** un colpo di chi gioca a un milite in piazza */
  shot(k: string, dmg: number) {
    const m = this.run.state.chase?.men[k];
    if (!m || m.hp <= 0) return false;
    m.hp = Math.max(0, m.hp - dmg);
    this.run.changed();
    return true;
  }

  /** qualcuno ha riabbassato il ponte dalla garitta: lo si è sentito */
  lowered(pos: Vec3) {
    this.callAt = 0;
    if (this.run.state.chase) this.call(Date.now(), pos);
  }

  /** solo in sviluppo: salta a una fase, da dove si è */
  jump(phase: ChasePhase, pos: Vec3) {
    const now = Date.now();
    const s = this.run.state;
    if (!s.chase || phase === 'piazza') this.begin(now, []);
    this.callAt = 0;
    this.calls = 0;
    this.raised = false;
    s.bridge = 0;
    if (phase === 'caccia') this.caccia(now, pos);
    else if (phase === 'quartiere') this.quartiere(now, pos);
    else if (phase !== 'piazza') this.go(phase, now);
    if (phase === 'seminati') this.host.shutter(true);
  }
}
