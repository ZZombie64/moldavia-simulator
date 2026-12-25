import { mulberry32 } from '@game/shared';
import { Line, type P2, type RoadNet } from '../world/city/roads';

// Il traffico di passaggio: macchine e filobus che fanno sempre lo stesso giro, da un'uscita all'altra. Solo
// numeri, niente modelli (quelli in npc/life.ts). Tutti i giri durano uguale (PERIOD), quindi la scena si
// ripete precisa: basta scegliere una volta da che punto parte ognuno perché nessuno si tocchi mai. Chi va a Navi
// fa una corsa sola: quartiere, ponte, giro della piazza, ponte, quartiere. Dura più PERIOD, e la fanno altrettanti
// mezzi a un PERIOD uno dall'altro: così la scena si ripete lo stesso, e sul ponte nessuno appare o sparisce. Dove
// sta un mezzo lo dice l'ora del server; chi trova qualcuno davanti frena, resta indietro e poi recupera,
// così dopo un po' è di nuovo dove lo vedono gli altri.

/** quanto dura un giro, e quanto di quel tempo si passa fuori dal quartiere, dove non si vede (s) */
const PERIOD = 62;
const AWAY = 5;
/** quanti PERIOD ci mette chi va a Navi e torna: così va piano come gli altri */
const ACROSS = 3;
/** a quanti metri dal centro della strada si tiene la destra */
export const LANE = 1.8;
/** entra ed esce venti metri oltre il bordo */
const BEYOND = 20;
/** su quanti metri si ammorbidisce una svolta */
const EASE = 6;
/** passo delle tabelle (m) */
const STEP = 0.5;
/** accelerazioni in m/s²: di lato in curva, in ripresa, quando frena con calma e quando inchioda */
const SIDEWAYS = 2.6;
const PICKUP = 2.2;
const BRAKE = 4;
const SLAM = 9;
/** fin dove guarda avanti (m) */
const LOOK = 32;
/** metri liberi che lascia davanti al muso da fermo */
const KEEP = 2;
/** chi è in ritardo va al massimo così tanto più svelto */
const HURRY = 0.15;
/** anticipo che si smaltisce andando piano invece di aspettare il giro dopo (s) */
const EARLY = 6;
/** quanto si può spostare di lato senza invadere l'altra corsia, e verso il marciapiede */
const DODGE_IN = 0.7;
const DODGE_OUT = 1;
/** più in ritardo di così (s) salta un giro: dietro a un altro non recupererebbe mai */
const HOPELESS = 8;
/** coseno sotto cui due mezzi si stanno incrociando, e sopra cui uno segue l'altro */
const CROSSING = 0.9;
const FOLLOWING = 0.7;
/** una corsa si incrocia da sola se ci ripassa dopo almeno tanti metri (meno: è una svolta) */
const LOOP = 40;
/** sul ponte si va da questa luce in su: di notte è alzato, e quando si rialza (4:30) non ci deve essere nessuno */
const BRIDGE_LIGHT = 0.15;

const mod = (v: number, m: number) => ((v % m) + m) % m;

interface Pose {
  x: number;
  z: number;
  dx: number;
  dz: number;
}
export interface Size {
  /** mezza lunghezza e mezza larghezza */
  hl: number;
  hw: number;
}
export const CAR_SIZE: Size = { hl: 2.1, hw: 0.85 };
export const BUS_SIZE: Size = { hl: 5.55, hw: 1.27 };

/** Due rettangoli girati si toccano? `m` = margine attorno al primo. */
export function overlap(a: Pose, sa: Size, b: Pose, sb: Size, m = 0) {
  const x = b.x - a.x,
    z = b.z - a.z;
  const c = Math.abs(a.dx * b.dx + a.dz * b.dz),
    s = Math.abs(a.dx * b.dz - a.dz * b.dx);
  const [la, wa] = [sa.hl + m, sa.hw + m];
  return (
    Math.abs(x * a.dx + z * a.dz) < la + sb.hl * c + sb.hw * s &&
    Math.abs(x * a.dz - z * a.dx) < wa + sb.hl * s + sb.hw * c &&
    Math.abs(x * b.dx + z * b.dz) < sb.hl + la * c + wa * s &&
    Math.abs(x * b.dz - z * b.dx) < sb.hw + la * s + wa * c
  );
}

/** Un giro: dove si è a ogni metro e a ogni secondo, col mezzo che rallenta nelle svolte. */
export class Trip {
  readonly poses: Pose[] = [];
  /** secondi dall'ingresso a ogni posa */
  private readonly time: number[] = [0];
  private readonly pace: number[] = [];
  readonly len: number;

  constructor(
    line: Line,
    readonly size: Size,
    /** quanti PERIOD dura */
    readonly periods = 1,
    /** passa sul ponte di Navi: solo di giorno, e solo col ponte giù */
    readonly bridge = false,
  ) {
    // la corsia, con gli spigoli ammorbiditi: nessuno sterza di colpo
    const fine = STEP / 2;
    const reach = Math.round(EASE / fine);
    const raw: P2[] = [];
    for (let s = -BEYOND - EASE; s <= line.len + BEYOND + EASE; s += fine) {
      const q = line.at(s, LANE);
      raw.push([q.x, q.z]);
    }
    const soft: P2[] = [];
    for (let i = reach; i < raw.length - reach; i++) {
      let [x, z, sum] = [0, 0, 0];
      for (let k = -reach; k <= reach; k++) {
        const w = reach + 1 - Math.abs(k);
        x += raw[i + k]![0] * w;
        z += raw[i + k]![1] * w;
        sum += w;
      }
      const q: P2 = [x / sum, z / sum];
      const p = soft[soft.length - 1];
      if (!p || Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-4) soft.push(q);
    }
    const path = new Line(soft);
    // il mezzo poggia su due assi: il verso è quello fra l'uno e l'altro
    const axle = size.hl * 0.62;
    for (let d = 0; d <= path.len; d += STEP) {
      const [q, a, b] = [path.at(d), path.at(d - axle), path.at(d + axle)];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      this.poses.push({ x: q.x, z: q.z, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l });
    }
    this.len = (this.poses.length - 1) * STEP;
    this.plan();
  }

  /** sceglie l'andatura perché il giro duri quanto tutti gli altri */
  private plan() {
    const { poses } = this;
    const n = poses.length;
    const bend = poses.map((_, i) => {
      const [a, b] = [poses[Math.max(0, i - 4)]!, poses[Math.min(n - 1, i + 4)]!];
      const turn = Math.acos(Math.min(1, a.dx * b.dx + a.dz * b.dz));
      return Math.sqrt(SIDEWAYS / Math.max(1e-3, turn / (8 * STEP)));
    });
    const speeds = (cruise: number) => {
      const v = bend.map((b) => Math.min(b, cruise));
      for (let i = 1; i < n; i++)
        v[i] = Math.min(v[i]!, Math.sqrt(v[i - 1]! ** 2 + 2 * 1.6 * STEP));
      for (let i = n - 2; i >= 0; i--)
        v[i] = Math.min(v[i]!, Math.sqrt(v[i + 1]! ** 2 + 2 * 2.2 * STEP));
      return v;
    };
    const total = (v: number[]) => {
      let t = 0;
      for (let i = 1; i < n; i++) t += (2 * STEP) / (v[i]! + v[i - 1]!);
      return t;
    };
    let [lo, hi] = [3, 30];
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (total(speeds(m)) > this.cycle - AWAY) lo = m;
      else hi = m;
    }
    this.pace.push(...speeds(hi));
    for (let i = 1; i < n; i++)
      this.time.push(this.time[i - 1]! + (2 * STEP) / (this.pace[i]! + this.pace[i - 1]!));
  }

  /** ogni quanto si ricomincia, sosta fuori compresa (s) */
  get cycle() {
    return this.periods * PERIOD;
  }
  /** il secondo in cui esce dal quartiere */
  get out() {
    return this.time[this.time.length - 1]!;
  }
  get cruise() {
    return Math.max(...this.pace);
  }
  /** metri fatti dopo `t` secondi */
  dist(t: number) {
    let [lo, hi] = [0, this.time.length - 1];
    if (t >= this.time[hi]!) return this.len;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.time[m]! <= t) lo = m;
      else hi = m;
    }
    const [a, b] = [this.time[lo]!, this.time[hi]!];
    return (lo + (t - a) / (b - a)) * STEP;
  }
  private mix(of: number[], d: number) {
    const k = Math.max(0, Math.min(this.poses.length - 1.001, d / STEP));
    const i = Math.floor(k);
    return of[i]! + (of[i + 1]! - of[i]!) * (k - i);
  }
  /** il secondo in cui passa al metro `d`, e quanto va lì */
  when(d: number) {
    return this.mix(this.time, d);
  }
  speed(d: number) {
    return this.mix(this.pace, d);
  }
  /** dove sta al metro `d`, spostato di `side` metri a destra */
  at(d: number, side = 0): Pose {
    const k = Math.max(0, Math.min(this.poses.length - 1.001, d / STEP));
    const i = Math.floor(k),
      f = k - i;
    const [a, b] = [this.poses[i]!, this.poses[i + 1]!];
    let dx = a.dx + (b.dx - a.dx) * f,
      dz = a.dz + (b.dz - a.dz) * f;
    const l = Math.hypot(dx, dz);
    dx /= l;
    dz /= l;
    return { x: a.x + (b.x - a.x) * f - dz * side, z: a.z + (b.z - a.z) * f + dx * side, dx, dz };
  }
}

/** Un incrocio fra due giri: chi è fra a0 e a1 metri tocca chi è fra b0 e b1 sull'altro. */
interface Zone {
  a0: number;
  a1: number;
  b0: number;
  b1: number;
}
function crossings(a: Trip, b: Trip): Zone[] {
  const out: Zone[] = [];
  const cell = 10;
  const key = (x: number, z: number) => Math.round(x / cell) * 4096 + Math.round(z / cell);
  const grid = new Map<number, number[]>();
  for (let j = 0; j < b.poses.length; j += 2) {
    const k = key(b.poses[j]!.x, b.poses[j]!.z);
    const l = grid.get(k);
    if (l) l.push(j);
    else grid.set(k, [j]);
  }
  for (let i = 0; i < a.poses.length; i += 2) {
    const p = a.poses[i]!;
    for (let u = -1; u <= 1; u++)
      for (let w = -1; w <= 1; w++)
        for (const j of grid.get(key(p.x + u * cell, p.z + w * cell)) ?? []) {
          const q = b.poses[j]!;
          // due mezzi sulla stessa corsa: conta solo dove la strada torna sui suoi passi
          if (a === b && Math.abs(i - j) * STEP < LOOP) continue;
          if (p.dx * q.dx + p.dz * q.dz > CROSSING || !overlap(p, a.size, q, b.size, 0.25))
            continue;
          const [da, db] = [i * STEP, j * STEP];
          const z = out.find(
            (o) => da > o.a0 - 4 && da < o.a1 + 4 && db > o.b0 - 6 && db < o.b1 + 6,
          );
          if (!z) out.push({ a0: da, a1: da, b0: db, b1: db });
          else {
            z.a0 = Math.min(z.a0, da);
            z.a1 = Math.max(z.a1, da);
            z.b0 = Math.min(z.b0, db);
            z.b1 = Math.max(z.b1, db);
          }
        }
  }
  // chi si immette finisce quasi parallelo all'altro: la zona tiene conto di tutta la sua lunghezza
  for (const z of out) {
    z.a1 += b.size.hl * 0.8;
    z.b1 += a.size.hl * 0.8;
  }
  return out;
}

/**
 * Il giro fra due uscite, riportato al centro delle strade: `RoadNet.route` unisce gli incroci con linee
 * dritte, e dove una strada curva proprio lì taglierebbe sul marciapiede. Le svolte restano sue.
 */
function centred(net: RoadNet, line: Line): Line {
  const at = (s: number) => {
    const q = line.at(s);
    let best = { d: Infinity, road: 0, x: q.x, z: q.z };
    net.lines.forEach((l, road) => {
      if (net.roads[road]!.lane || !net.near(road, q.x, q.z, 6)) return;
      const n = l.nearest(q.x, q.z);
      if (n.d < best.d) {
        const c = l.at(n.s);
        best = { d: n.d, road, x: c.x, z: c.z };
      }
    });
    return { ...best, s, q };
  };
  const all = Array.from({ length: Math.floor(line.len) + 1 }, (_, i) => at(i));
  // dove cambia strada; passare sopra a una traversa non conta
  const runs: { road: number; from: number; to: number }[] = [];
  for (const p of all) {
    const r = runs[runs.length - 1];
    if (r && r.road === p.road) r.to = p.s;
    else runs.push({ road: p.road, from: p.s, to: p.s });
  }
  const long = runs.filter((r) => r.to - r.from > 9);
  const turns = long.slice(1).flatMap((r, i) => (r.road === long[i]!.road ? [] : [r.from]));
  const out = all.map((p): P2 => {
    const k = Math.min(
      1,
      Math.max(0, Math.min(...turns.map((t) => Math.abs(t - p.s)), 99) - 10) / 5,
    );
    return [p.q.x + (p.x - p.q.x) * k, p.q.z + (p.z - p.q.z) * k];
  });
  const end = line.at(line.len);
  return new Line(
    [...out, [end.x, end.z] as P2].filter(
      (p, i, l) => !i || Math.hypot(p[0] - l[i - 1]![0], p[1] - l[i - 1]![1]) > 0.05,
    ),
  );
}

/** Qualcosa in mezzo alla strada: una persona, o un pezzo di macchina (un cerchio). */
export interface Obstacle {
  x: number;
  z: number;
  r: number;
  vx: number;
  vz: number;
  /** la milizia: le si fa largo, e non le si suona */
  patrol?: boolean;
  person?: boolean;
}

export interface Vehicle {
  trip: Trip;
  bus: boolean;
  /** da che ora di luce gira (-1: anche di notte) */
  minDay: number;
  phase: number;
  /** a che secondo del suo giro è, e a che metro */
  u: number;
  d: number;
  /** quanto va rispetto all'orario: 1 = puntuale, 0 = fermo */
  rate: number;
  side: number;
  /** stavolta gira (si decide fuori dal quartiere, così nessuno appare o sparisce per strada) */
  on: boolean;
  /** si vede adesso? */
  shown: boolean;
  pose: Pose;
  /** chi sta aspettando: un altro mezzo, o -1 un ostacolo */
  waits: number | null;
  /** fino a quando passa lo stesso, se si stanno aspettando in cerchio */
  forceUntil: number;
  honkIn: number;
  waited: number;
}

/** i mezzi in giro adesso: la pattuglia (npc/militia.ts) ci frena davanti */
export const RIDES: Vehicle[] = [];

/** I giri di Navi, dalla testa del ponte alla testa del ponte (npc/navi.ts), e com'è grande il pullmino. */
export interface NaviLaps {
  cars: P2[];
  shuttle: P2[];
  bus: P2[];
  shuttleSize: Size;
}

/**
 * Crea il traffico: `cars` macchine che restano nel quartiere sui giri `routes` (andata e ritorno), quelle che vanno a
 * Navi e tornano, il pullmino della fabbrica e il filobus. `night`: quante girano anche di notte.
 */
export function createTraffic(
  net: RoadNet,
  routes: P2[][],
  navi: NaviLaps,
  { cars = 6, night = 3 } = {},
) {
  const back = (l: Line) => new Line([...l.p].reverse());
  const there = routes.map((t) => centred(net, net.route(...t)));
  const lines = [...there, ...there.map(back)];
  const avenue = net.lines[net.roads.findIndex((r) => r.trolley)]!;
  // chi arriva alla testa del ponte prosegue: il giro di Navi, e poi una delle strade che da lì rientrano
  const [hx, hz] = navi.cars[0]!;
  const head = ([x, z]: P2) => Math.hypot(x - hx, z - hz) < 1;
  const inward = lines.filter((l) => head(l.p[l.p.length - 1]!));
  const outward = lines.filter((l) => head(l.p[0]!));
  const across = (a: Line, b: Line, lap: P2[], size: Size) =>
    new Trip(new Line([...a.p.slice(0, -1), ...lap, ...b.p.slice(1)]), size, ACROSS, true);
  // le due liste girano al contrario l'una dell'altra (prima gli andata, poi i ritorno): chi viene da nord torna a sud
  const round = inward.map((l, i) => [l, outward[i]!] as const);
  return runTrips(
    [
      across(avenue, back(avenue), navi.bus, BUS_SIZE),
      across(...round[0]!, navi.shuttle, navi.shuttleSize),
      ...round.map(([a, b]) => across(a, b, navi.cars, CAR_SIZE)),
      ...lines
        .filter((l) => !inward.includes(l) && !outward.includes(l))
        .map((l) => new Trip(l, CAR_SIZE)),
    ],
    { seed: 0x7aff1c, cars, night },
  );
}

/** Mette in strada questi giri: uno per ogni giro del ponte, e `cars` macchine su quelli del quartiere. */
function runTrips(
  trips: Trip[],
  { seed, cars, night }: { seed: number; cars: number; night: number },
) {
  const rnd = mulberry32(seed);
  const zones = trips.map((a) => trips.map((b) => crossings(a, b)));

  // ---- da che punto parte ognuno: in due, con la scena che si ripete ogni PERIOD, conta solo quanto sono sfasati
  const GRAIN = 0.5;
  const turns = Math.round(PERIOD / GRAIN);
  const known = new Map<number, boolean>();
  /** b parte `k` passi avanti ad a: si toccano, o si stanno troppo addosso? */
  const clash = (a: number, b: number, k: number): boolean => {
    const id = (a * 100 + b) * 1000 + k;
    const old = known.get(id);
    if (old !== undefined) return old;
    const [ta, tb] = [trips[a]!, trips[b]!];
    const shift = k * GRAIN;
    // agli incroci: un secondo buono fra l'uscita di uno e l'ingresso dell'altro
    let bad = zones[a]![b]!.some((z) => {
      const a0 = ta.when(z.a0) - 1,
        a1 = ta.when(z.a1) + 1;
      const b0 = tb.when(z.b0) - shift;
      const wide = tb.when(z.b1) - tb.when(z.b0);
      return mod(b0 - a0, PERIOD) < a1 - a0 || mod(a0 - b0, PERIOD) < wide;
    });
    for (let t = 0; !bad && t <= ta.out; t += 0.5) {
      const p = ta.at(ta.dist(t));
      // chi fa una corsa lunga c'è più volte, un PERIOD dopo l'altro
      for (let u = mod(t + shift, PERIOD); !bad && u <= tb.out; u += PERIOD) {
        const q = tb.at(tb.dist(u));
        if (p.dx * q.dx + p.dz * q.dz < FOLLOWING) continue;
        const [x, z] = [q.x - p.x, q.z - p.z];
        bad =
          Math.abs(x * p.dx + z * p.dz) < ta.size.hl + tb.size.hl + 9 &&
          Math.abs(x * p.dz - z * p.dx) < 3;
      }
    }
    known.set(id, bad);
    return bad;
  };
  const placed: { trip: number; k: number }[] = [];
  const fits = (trip: number, k: number) =>
    placed.every((o) => !clash(o.trip, trip, mod(k - o.k, turns)));
  const settle = (trip: number) => {
    const from = Math.floor(rnd() * turns);
    for (let i = 0; i < turns; i++) {
      const k = (from + i) % turns;
      if (fits(trip, k)) return placed.push({ trip, k });
    }
    return 0;
  };
  // prima chi passa il ponte (sono i giri più lunghi), poi una macchina per giro, poi le altre dove c'è posto
  const local = trips.flatMap((t, i) => (t.bridge ? [] : [i]));
  trips.forEach((t, i) => t.bridge && settle(i));
  const full = placed.length + cars;
  for (let i = 0; i < cars * 2 && placed.length < full; i++)
    settle(local[i < local.length ? i : Math.floor(rnd() * local.length)]!);

  let nights = night;
  const vehicles: Vehicle[] = placed.flatMap(({ trip: n, k }) => {
    const trip = trips[n]!;
    const bus = trip.size === BUS_SIZE;
    return Array.from({ length: trip.periods }, (_, lap) => ({
      trip,
      bus,
      minDay: bus
        ? 0.35
        : trip.bridge
          ? BRIDGE_LIGHT + rnd() * (0.8 - BRIDGE_LIGHT)
          : nights-- > 0
            ? -1
            : rnd() * 0.8,
      phase: k * GRAIN + lap * PERIOD,
      u: 0,
      d: 0,
      rate: 1,
      side: 0,
      on: false,
      shown: false,
      pose: trip.at(0),
      waits: null,
      forceUntil: 0,
      honkIn: 0,
      waited: 0,
    }));
  });
  const zonesOf = new Map(
    trips.map((t, i) => [t, new Map(trips.map((o, j) => [o, zones[i]![j]!]))]),
  );
  const pair = vehicles.map((a) => vehicles.map((b) => zonesOf.get(a.trip)!.get(b.trip)!));
  let last: number | null = null;
  /** il ponte è alzato? chi ci deve passare non parte */
  let closed = false;
  const goes = (v: Vehicle, daylight: number) => daylight > v.minDay && !(closed && v.trip.bridge);
  /** al suo posto d'orario */
  const place = (v: Vehicle, now: number) => {
    v.u = mod(now + v.phase, v.trip.cycle);
    v.d = v.trip.dist(v.u);
    v.pose = v.trip.at(v.d);
    v.shown = v.on && v.u < v.trip.out;
    v.rate = 1;
    v.side = 0;
  };

  /** Dove lungo la strada di `v` c'è questo punto, se ci finisce sopra: metri dal suo centro. */
  function onPath(v: Vehicle, x: number, z: number, wide: number, side: number): number | null {
    const far = Math.hypot(x - v.pose.x, z - v.pose.z);
    if (far > LOOK + 6) return null;
    let best = Infinity;
    let at = null;
    for (let k = 0; k <= LOOK; k += 1) {
      if (v.d + k > v.trip.len) break;
      const p = v.trip.poses[Math.round((v.d + k) / STEP)]!;
      const [rx, rz] = [x - p.x, z - p.z];
      const along = rx * p.dx + rz * p.dz;
      const lat = -rx * p.dz + rz * p.dx - side;
      if (Math.abs(along) > 1 || Math.abs(lat) > wide) {
        if (at !== null) break;
        continue;
      }
      if (Math.abs(along) < best) ((best = Math.abs(along)), (at = k + along));
    }
    return at;
  }

  /** quanto si può andare per fermarsi in `gap` metri, dietro a uno che va a `v` */
  const allowed = (gap: number, v = 0) => Math.sqrt(v * v + 2 * BRAKE * Math.max(0, gap));

  function drive(i: number, dt: number, now: number, obstacles: Obstacle[], daylight: number) {
    const v = vehicles[i]!;
    const { trip } = v;
    const due = mod(now + v.phase, trip.cycle);
    let late = mod(due - v.u, trip.cycle);
    // orologio corretto all'indietro: è in anticipo, rallenta un filo
    const early = late > trip.cycle - EARLY ? trip.cycle - late : 0;
    if (early) late = 0;
    v.honkIn -= dt;
    if (v.u >= trip.out) {
      // fuori dal quartiere: chi è in ritardo accorcia la sosta, e rientra quando c'è posto
      v.shown = false;
      v.side = 0;
      v.rate = 1;
      v.waits = null;
      v.waited = 0;
      v.u += late > dt ? Math.min(late, trip.cycle - v.u) : dt;
      if (v.u < trip.cycle - 1e-6) return;
      const p = trip.at(0);
      const taken = (q: Pose, hl: number) =>
        Math.hypot(q.x - p.x, q.z - p.z) < hl + trip.size.hl + 7 && q.dx * p.dx + q.dz * p.dz > 0;
      if (vehicles.some((o) => o !== v && o.shown && taken(o.pose, o.trip.size.hl))) {
        v.u = trip.cycle - 1e-5;
        return;
      }
      v.u = 0;
      v.d = 0;
      v.on = goes(v, daylight) && late < HOPELESS;
      v.shown = v.on;
      v.pose = p;
      return;
    }
    if (!v.on) {
      // stavolta non gira: il tempo passa lo stesso
      v.u = Math.min(trip.out, v.u + dt + late);
      v.shown = false;
      return;
    }
    const nominal = trip.speed(v.d);
    let max = Infinity;
    let waits: number | null = null;
    let quiet = true;
    const hold = (speed: number, who: number) => {
      if (speed < max) ((max = speed), (waits = who));
    };

    // ---- di lato: si fa largo alla milizia che corre, si scansa chi è fermo a bordo strada
    let side = 0;
    if (!v.bus)
      for (const o of obstacles) {
        if (o.person) continue;
        const speed = Math.hypot(o.vx, o.vz);
        const [x, z] = [o.x - v.pose.x, o.z - v.pose.z];
        const far = Math.hypot(x, z);
        if (o.patrol && speed > 2 && far < 35) {
          side = DODGE_OUT;
          hold(Math.max(2.5, nominal * 0.45), -1);
          continue;
        }
        if (speed > 0.5 || far > LOOK) continue;
        const k = onPath(v, o.x, o.z, o.r + trip.size.hw + 0.25, 0);
        if (k === null) continue;
        const p = trip.at(v.d + k);
        const lat = -(o.x - p.x) * p.dz + (o.z - p.z) * p.dx;
        const need = o.r + trip.size.hw + 0.3;
        const want = lat > 0 ? lat - need : lat + need;
        if (want < 0 && want >= -DODGE_IN) side = Math.min(side, want);
        else if (want > 0 && want <= DODGE_OUT) side = Math.max(side, want);
      }
    const going = v.rate * nominal;
    const slide = Math.min(1.1, going * 0.3) * dt;
    v.side += Math.max(-slide, Math.min(slide, side - v.side));

    // ---- chi c'è davanti
    for (const o of obstacles) {
      const wide = o.r + trip.size.hw + (o.person ? 0.35 : 0.15);
      const k = onPath(v, o.x, o.z, wide, side);
      if (k === null) continue;
      const along = Math.max(0, o.vx * v.pose.dx + o.vz * v.pose.dz);
      const s = allowed(k - trip.size.hl - o.r - KEEP, along);
      if (s < max && s < nominal * 0.8) quiet = !!o.patrol;
      hold(s, -1);
    }
    vehicles.forEach((o, j) => {
      if (j === i || !o.shown) return;
      const dot = o.pose.dx * v.pose.dx + o.pose.dz * v.pose.dz;
      // chi è fermo ad aspettare che passi io sta fuori dalla mia strada
      if (dot > FOLLOWING && !(o.waits === i && o.rate < 0.1)) {
        // conta la sua coda: il filobus è lungo, e può essere ancora per metà nella svolta
        const tail = o.trip.size.hl - 1;
        const k =
          onPath(v, o.pose.x - o.pose.dx * tail, o.pose.z - o.pose.dz * tail, 2.4, 0) ??
          onPath(v, o.pose.x, o.pose.z, 2.4, 0);
        if (k !== null && k > 0.5)
          hold(allowed(k - trip.size.hl - 1 - KEEP, o.rate * o.trip.speed(o.d)), j);
      }
      if (now < v.forceUntil) return;
      for (const z of pair[i]![j]!) {
        const gap = z.a0 - v.d - 0.8;
        // già dentro o già passato; o l'altro è già passato
        if (v.d >= z.a0 || gap > LOOK || o.d > z.b1) continue;
        if (o.d < z.b0) {
          // ci arrivano tutti e due: chi ci arriva dopo aspetta, se l'altro non è fermo
          if (o.rate < 0.12) continue;
          const mine = (trip.when(z.a0) - v.u) / Math.max(0.4, v.rate);
          const my = trip.when(z.a1) - trip.when(z.a0);
          const its = (o.trip.when(z.b0) - o.u) / Math.max(0.4, o.rate);
          const it = o.trip.when(z.b1) - o.trip.when(z.b0);
          if (mine > its + it + 0.5 || its > mine + my + 0.5) continue;
          if (mine < its || (mine === its && i < j)) continue;
        }
        hold(allowed(gap), j);
      }
    });

    // ---- piano piano: frena e riparte, non si ferma di botto
    const full = Math.max(nominal, 1.5);
    const want = Math.min(early > 0.05 ? 0.85 : 1 + Math.min(HURRY, late * 0.3), max / full);
    const jerk = want < v.rate ? (max < going * 0.6 ? SLAM : BRAKE * 1.4) : PICKUP;
    v.rate += Math.max((-jerk / full) * dt, Math.min((jerk / full) * dt, want - v.rate));
    if (max < 0.05 && v.rate * nominal < 0.4) v.rate = 0;
    v.waits = max < nominal * 0.8 ? waits : null;
    // puntuale e libero: resta attaccato all'orario
    v.u = Math.min(trip.out, v.u + Math.min(v.rate * dt, dt + late));
    v.d = trip.dist(v.u);
    v.pose = trip.at(v.d, v.side);
    v.shown = v.u < trip.out;
    v.waited = v.rate < 0.1 ? v.waited + dt : 0;

    // ---- si aspettano in cerchio? il primo della fila passa
    if (v.rate < 0.05 && v.waits !== null && v.waits >= 0) {
      let j: number | null = v.waits;
      let low = i;
      for (let n = 0; n < vehicles.length && j !== null && j >= 0 && j !== i; n++) {
        low = Math.min(low, j);
        const o: Vehicle = vehicles[j]!;
        j = o.rate < 0.05 ? o.waits : null;
      }
      if (j === i && low === i) v.forceUntil = now + 6;
    }
    // ---- il clacson: subito a chi sta in mezzo, poi ogni tanto; in coda dopo un po'
    if (v.honkIn > 0 || v.waits === null) return;
    if (v.waits === -1 ? quiet || v.rate > 0.6 : v.waited < 6) return;
    v.honkIn = 8 + ((i * 2.7) % 5);
    return true;
  }

  RIDES.push(...vehicles);
  return {
    trips,
    vehicles,
    period: PERIOD,
    /** quanti secondi è in ritardo */
    late: (v: Vehicle, now: number) => {
      const l = mod(now + v.phase - v.u, v.trip.cycle);
      return l > v.trip.cycle - EARLY ? 0 : l;
    },
    /** `now` in secondi, l'ora del server; `up`: il ponte è alzato. Dice chi sta suonando il clacson. */
    update(now: number, daylight: number, obstacles: Obstacle[], up = false): Vehicle[] {
      if (up !== closed) {
        // si alza di notte, quando sul ponte non c'è nessuno, e si riabbassa col giorno nuovo: lì si ricomincia da capo
        closed = up;
        for (const v of vehicles)
          if (v.trip.bridge) {
            v.on = goes(v, daylight);
            place(v, last ?? now);
          }
      }
      const gone = last === null ? Infinity : now - last;
      if (gone < -EARLY || gone > 2) {
        // appena arrivati, orologio rimesso, scheda nascosta: tutti al loro posto d'orario
        for (const v of vehicles) {
          if (last === null) v.on = goes(v, daylight);
          place(v, now);
        }
        last = now;
        return [];
      }
      const honks: Vehicle[] = [];
      if (gone <= 0) {
        last = now;
        return honks;
      }
      const n = Math.ceil(gone / 0.1);
      for (let k = 1; k <= n; k++)
        vehicles.forEach((v, i) => {
          const at = last! + (gone * k) / n;
          if (drive(i, gone / n, at, obstacles, daylight)) honks.push(v);
        });
      last = now;
      return honks;
    },
  };
}
