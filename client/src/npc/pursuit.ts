import { wrapAngle } from '@game/shared';
import type { RoadNet } from '../world/city/roads';

// Come guida chi insegue, rifatto da zero (ordine di Phil, 25 dicembre 2026). Solo numeri, niente grafica: si prova da
// solo (server/test/inseguimento.test.ts). Due pezzi:
// - il volante (`drive`): segue una strada guardando avanti, frena prima delle curve, prova più sterzate e sceglie quella
//   libera, scansa traffico e colleghi, e se si incastra fa manovra verso la parte aperta;
// - la squadra (`plan`): chi insegue la stessa preda si divide i compiti. Uno sta dietro, uno si mette di fianco, gli altri
//   le tagliano la strada agli incroci dove passerà. Quando la perdono si dividono le strade che poteva prendere.
// Sanno solo quello che hanno visto: la posizione vera la passa chi chiama, e solo se una volante la vede.

export interface Spot {
  x: number;
  z: number;
}
/** la città per chi guida */
export interface Ground {
  /** niente in mezzo fra due punti */
  clear(a: Spot, b: Spot): boolean;
  /** la strada da fare, senza il punto di partenza */
  path(from: Spot, to: Spot): Spot[];
}
/** qualcosa che si muove, da scansare */
export interface Bulk extends Spot {
  vx: number;
  vz: number;
  r: number;
  /** non si sposterà: nemmeno spazientito ci si infila (un'auto parcheggiata) */
  hard?: boolean;
}

export type Role = 'dietro' | 'fianco' | 'taglia' | 'cerca';
export interface Driver {
  id: string;
  x: number;
  z: number;
  /** come i pupazzi: 0 guarda verso -z */
  yaw: number;
  speed: number;
  role: Role;
  goal: Spot;
  path: Spot[];
  repath: number;
  /** quanto sta girando il volante (rad/s) */
  turn: number;
  /** manovra: quanti secondi ancora di retromarcia, e da che parte */
  back: number;
  backTurn: number;
  /** quante manovre di fila senza ripartire */
  tries: number;
  /** il traffico non si sposta: per tanti secondi ci si infila lo stesso */
  pushy: number;
  /** fra quanto può rifare inversione */
  uTurnIn: number;
  /** da quanto non si muove pur volendo */
  stuck: number;
  /** fra quanto può speronare di nuovo */
  ramIn: number;
  /** è fermo di traverso ad aspettare la preda */
  waiting: boolean;
  /** il posto in squadra: 0 è il più vicino alla preda */
  slot: number;
  /** la preda è ferma e lui si è messo a chiuderla: non si muove finché quella non riparte */
  settled: boolean;
}
export interface Prey extends Spot {
  vx: number;
  vz: number;
  /** da quanti secondi nessuno la vede */
  lost: number;
  /** da dove è passata, dal più vecchio (vedi `track`) */
  trail: Spot[];
  /** verso dove guardava l'ultima volta che andava (x, z di un versore): da ferma non si sa più dalla velocità */
  face?: Spot;
}
/** ogni quanti metri resta un segno della scia, e quanti se ne tengono */
const TRAIL = { step: 3, keep: 40 };
/** la preda è stata vista qui: si allunga la scia */
export function track(p: Prey) {
  const v = Math.hypot(p.vx, p.vz);
  if (v > 2) p.face = { x: p.vx / v, z: p.vz / v };
  const last = p.trail[p.trail.length - 1];
  if (last && dist(last, p) < TRAIL.step) return;
  // ricomparsa altrove: la scia di prima non serve più
  if (last && dist(last, p) > 25) p.trail.length = 0;
  p.trail.push({ x: p.x, z: p.z });
  if (p.trail.length > TRAIL.keep) p.trail.shift();
}

export const LIMITS = {
  /** la presa in curva, il gas e i freni (m/s²): un fuoristrada guidato da uno che sa guidare */
  grip: 12,
  gas: 9.5,
  brake: 15,
  /** quanto gira al massimo da piano (rad/s) */
  turn: 1.9,
  /** raggio più stretto (m) */
  radius: 5.2,
  /** col freno a mano (rad/s) */
  yank: 2.5,
};
/** quanto guarda avanti quando sceglie dove sterzare (s) */
const AHEAD = 0.75;
/** mezza lunghezza e mezza larghezza di una volante */
const HALF = { long: 2.2, wide: 1 };
const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const createDriver = (id: string, at: Spot, yaw: number, speed = 0): Driver => ({
  id,
  x: at.x,
  z: at.z,
  yaw,
  speed,
  role: 'dietro',
  goal: { x: at.x, z: at.z },
  path: [],
  repath: 0,
  turn: 0,
  back: 0,
  backTurn: 0,
  tries: 0,
  uTurnIn: 0,
  pushy: 0,
  stuck: 0,
  ramIn: 1,
  waiting: false,
  slot: 0,
  settled: false,
});

// ---------------------------------------------------------------- il volante

/** su quanti metri si misura una curva */
const BEND = 9;
/** il punto a `far` metri lungo il percorso, e a che velocità ci si può arrivare per fare le curve che ci sono prima */
function lookAlong(d: Driver, far: number, top: number) {
  let from: Spot = d;
  let run = 0;
  let aim: Spot | null = null;
  let max = top;
  const legs: { run: number; a: number }[] = [];
  for (let i = 0; i < d.path.length; i++) {
    const to = d.path[i]!;
    const leg = dist(from, to);
    if (!aim && run + leg >= far) {
      const t = leg ? (far - run) / leg : 1;
      aim = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t };
    }
    if (leg > 0.05) {
      legs.push({ run, a: Math.atan2(to.x - from.x, to.z - from.z) });
      // la curva si misura su una decina di metri: un angolo secco o tanti piccoli sono la stessa cosa
      while (legs.length > 1 && run - legs[1]!.run > BEND) legs.shift();
      let bend = 0;
      for (let k = 1; k < legs.length; k++) bend += wrapAngle(legs[k]!.a - legs[k - 1]!.a);
      if (Math.abs(bend) > 0.15) {
        const v = Math.sqrt(LIMITS.grip * Math.max(LIMITS.radius, BEND / Math.abs(bend)));
        const room = Math.max(0, (legs[1]?.run ?? run) - 3);
        max = Math.min(max, Math.sqrt(v * v + 2 * LIMITS.brake * 0.7 * room));
      }
    }
    run += leg;
    if (run > 60) break;
    from = to;
  }
  return { aim: aim ?? d.path[d.path.length - 1] ?? d.goal, max };
}

/** quanti metri libera è questa sterzata, fino a `len` */
function freeAlong(d: Driver, w: number, v: number, len: number, g: Ground, bulks: Bulk[]) {
  const step = 1.5;
  let { x, z, yaw } = d;
  const dt = step / Math.max(3, v);
  let t = 0;
  // si parte dal muso
  let prev: Spot = d;
  for (let run = 0; run < len; run += step) {
    yaw += w * dt;
    x -= Math.sin(yaw) * step;
    z -= Math.cos(yaw) * step;
    t += dt;
    const nose = { x: x - Math.sin(yaw) * HALF.long, z: z - Math.cos(yaw) * HALF.long };
    if (!g.clear(prev, nose)) return run;
    prev = { x, z };
    for (const b of bulks) {
      const l = Math.hypot(b.x + b.vx * t - nose.x, b.z + b.vz * t - nose.z);
      // se ci si è già accanto conta solo se ci si va ancora più addosso
      if (l < b.r + HALF.wide && l < dist(d, b) - 0.6) return run;
    }
  }
  return len;
}

const TRIES = [0, 0.18, -0.18, 0.4, -0.4, 0.75, -0.75, 1.2, -1.2];

export interface Order {
  /** la velocità massima, e come arrivare al punto: fermandosi, o passandoci */
  top: number;
  stop?: boolean;
  bulks: Bulk[];
  /** dritto al punto senza cercare strada (speronata, affiancamento) */
  direct?: boolean;
  /** la strada è già questa (la scia della preda) */
  along?: Spot[];
}

/** Un passo di guida verso `d.goal`. */
export function drive(d: Driver, dt: number, g: Ground, o: Order) {
  d.repath -= dt;
  d.uTurnIn -= dt;
  d.pushy -= dt;
  const hard = o.bulks.filter((b) => b.hard);
  const bulks = d.pushy > 0 ? hard : o.bulks;
  while (d.path.length > 1 && dist(d, d.path[0]!) < 3.5) d.path.shift();
  if (o.along) d.path = o.along;
  else if (o.direct) d.path = [d.goal];
  else if (d.repath <= 0 || !d.path.length) {
    d.path = g.path(d, d.goal);
    if (!d.path.length) d.path = [d.goal];
    d.repath = 0.85;
  }
  const v = Math.abs(d.speed);
  const left = dist(d, d.goal);

  // la manovra: indietro sterzando dalla parte aperta, poi si riparte
  if (d.back > 0) {
    d.back -= dt;
    d.speed += clamp(-5 - d.speed, -LIMITS.brake * dt, LIMITS.gas * dt);
    const tail = {
      x: d.x + Math.sin(d.yaw) * (HALF.long + 1),
      z: d.z + Math.cos(d.yaw) * (HALF.long + 1),
    };
    if (!g.clear(d, tail)) {
      d.speed = 0;
      // né avanti né indietro: gira sul posto finché il muso non trova un varco
      d.yaw = wrapAngle(d.yaw + d.backTurn * dt * 0.9);
      d.back = Math.min(d.back, d.tries > 1 ? 1.2 : 0.5);
      return;
    }
    if (d.speed < 0) d.yaw = wrapAngle(d.yaw + d.backTurn * dt * Math.min(1, v / 3));
    move(d, dt, g);
    return;
  }

  let { aim, max } = lookAlong(d, 5 + v * 0.55, o.top);
  // tagliando la curva si prenderebbe lo spigolo: si punta al vertice
  if (d.path[0] && !g.clear(d, aim)) aim = d.path[0];
  const err = wrapAngle(Math.atan2(-(aim.x - d.x), -(aim.z - d.z)) - d.yaw);
  if (Math.abs(err) > 0.5) max = Math.min(max, Math.max(5, o.top * (1 - Math.abs(err) / 1.7)));
  if (o.stop) max = Math.min(max, Math.sqrt(2 * LIMITS.brake * 0.45 * Math.max(0, left - 1.5)));

  // quanto può girare: da piano comanda il raggio delle ruote, forte comanda la presa
  // (col freno a mano, per i tornanti, gira molto più stretto ma perde velocità)
  const yank = Math.abs(err) > 0.85 && v > 3 && v < 13;
  const most = yank
    ? LIMITS.yank
    : Math.min(LIMITS.turn, v / LIMITS.radius, LIMITS.grip / Math.max(v, 1));
  const want = clamp(err * 2.6, -most, most);
  const len = clamp(v * AHEAD + 3, 4, 24);
  let best = want;
  let score = -Infinity;
  let free = len;
  for (const k of TRIES) {
    const w = clamp(want + k * Math.max(most, 0.35), -most, most);
    const f = freeAlong(d, w, Math.max(v, 3), len, g, bulks);
    const s = (f / len) * 3 - Math.abs(k) - Math.abs(w - d.turn) * 0.12;
    if (s > score) [score, best, free] = [s, w, f];
    // la prima è quella voluta: se è libera non se ne cercano altre
    if (!k && f >= len) break;
  }
  if (free < len) max = Math.min(max, Math.sqrt(2 * LIMITS.brake * 0.8 * Math.max(0, free - 1.2)));
  d.turn += clamp(best - d.turn, -7 * dt, 7 * dt);
  d.speed += clamp(max - d.speed, -LIMITS.brake * dt, LIMITS.gas * dt);
  d.yaw = wrapAngle(d.yaw + d.turn * dt * (d.speed < 0 ? -1 : 1));
  const moved = move(d, dt, g);

  // fermo ma vorrebbe andare: manovra dalla parte che lo gira verso il punto
  const willing = !(o.stop && left < 3) && o.top > 1;
  d.stuck = willing && (!moved || Math.abs(d.speed) < 0.7) ? d.stuck + dt : 0;
  if (Math.abs(d.speed) > 4) d.tries = 0;
  const behind = Math.abs(err) > 1.9 && v < 6 && willing && d.uTurnIn <= 0;
  if (d.stuck > 0.4 && bulks.length && !behind && freeAlong(d, best, 3, 5, g, hard) >= 5) {
    // non è un muro, è qualcuno in mezzo: avanti piano, si sposterà
    d.pushy = 2.5;
    d.stuck = 0;
  } else if (d.stuck > 0.4 || behind) {
    d.tries++;
    d.back = behind ? 1.1 : 0.9 + 0.3 * Math.min(d.tries, 3);
    d.backTurn = Math.sign(err || 1) * 1.2;
    d.stuck = 0;
    d.repath = 0;
    d.uTurnIn = 4;
  }
}

/** avanti di un passo; contro un muro striscia, e se non può si ferma */
function move(d: Driver, dt: number, g: Ground) {
  const go = d.speed * dt;
  const dir = Math.sign(d.speed) || 1;
  const nose = (yaw: number) => ({
    x: d.x - Math.sin(yaw) * (go + dir * HALF.long),
    z: d.z - Math.cos(yaw) * (go + dir * HALF.long),
  });
  if (!g.clear(d, nose(d.yaw))) {
    const side = [0.35, -0.35, 0.7, -0.7].find((k) => g.clear(d, nose(d.yaw + k)));
    if (side === undefined) {
      d.speed = 0;
      return false;
    }
    d.yaw = wrapAngle(d.yaw + side * Math.min(1, dt * 9));
    d.speed *= Math.max(0, 1 - dt * 3);
  }
  d.x -= Math.sin(d.yaw) * d.speed * dt;
  d.z -= Math.cos(d.yaw) * d.speed * dt;
  return true;
}

/** due volanti una dentro l'altra si scostano */
export function spread(all: Driver[], g: Ground) {
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i]!, all[j]!];
      const l = dist(a, b);
      if (l > 2.6) continue;
      // proprio nello stesso punto: una da una parte, una dall'altra
      const [ux, uz] =
        l < 0.05
          ? [Math.cos(a.yaw) * 0.06, -Math.sin(a.yaw) * 0.06]
          : [((a.x - b.x) / l) * 0.06, ((a.z - b.z) / l) * 0.06];
      for (const [d, k] of [
        [a, 1],
        [b, -1],
      ] as const) {
        const to = { x: d.x + ux * k, z: d.z + uz * k };
        if (g.clear(d, to)) [d.x, d.z] = [to.x, to.z];
      }
    }
}

// ---------------------------------------------------------------- dove andrà

/** un posto dove la preda può passare: a quanti metri da lei, e quanto è probabile */
export interface Guess extends Spot {
  run: number;
  odds: number;
  /** la strada in quel punto */
  dx: number;
  dz: number;
}

/**
 * Le strade che la preda ha davanti: si parte dal suo tratto nel verso in cui va, e a ogni incrocio ci si divide (tirare
 * dritto è più probabile che svoltare, tornare indietro non si conta).
 */
export function guesses(net: RoadNet, p: Spot & { vx: number; vz: number }, reach = 260): Guess[] {
  const near = net.nearest(p.x, p.z);
  const at = net.lines[near.road]!.at(near.s);
  const speed = Math.hypot(p.vx, p.vz);
  const dot = speed > 1 ? (p.vx * at.dx + p.vz * at.dz) / speed : 0;
  const out: Guess[] = [];
  const seen = new Map<string, number>();
  const queue: { road: number; s: number; way: 1 | -1; run: number; odds: number }[] = [];
  const add = (way: 1 | -1, odds: number) =>
    queue.push({ road: near.road, s: near.s, way, run: near.d, odds });
  if (dot > 0.35) add(1, 1);
  else if (dot < -0.35) add(-1, 1);
  else (add(1, 0.5), add(-1, 0.5));
  while (queue.length && out.length < 60) {
    queue.sort((a, b) => a.run - b.run);
    const q = queue.shift()!;
    if (q.run > reach || q.odds < 0.03) continue;
    const line = net.lines[q.road]!;
    // il prossimo incrocio in quel verso
    let hit: { run: number; s: number; c: (typeof net.junctions)[number] } | null = null;
    for (const c of net.junctions) {
      const arm = c.arms.find((a) => a.road === q.road);
      if (!arm) continue;
      const run = (arm.s - q.s) * q.way;
      if (run > 3 && (!hit || run < hit.run)) hit = { run, s: arm.s, c };
    }
    if (!hit) {
      const run = q.way > 0 ? line.len - q.s : q.s;
      const e = line.at(q.way > 0 ? line.len : 0);
      out.push({ ...e, run: q.run + run, odds: q.odds });
      continue;
    }
    const run = q.run + hit.run;
    const key = `${hit.c.x.toFixed()},${hit.c.z.toFixed()}`;
    if ((seen.get(key) ?? Infinity) <= run) continue;
    seen.set(key, run);
    const here = line.at(hit.s);
    out.push({ x: hit.c.x, z: hit.c.z, dx: here.dx, dz: here.dz, run, odds: q.odds });
    const ways = hit.c.arms.flatMap((a) => {
      const l = net.lines[a.road]!;
      const o = l.at(a.s);
      return ([1, -1] as const).flatMap((way) => {
        if ((way > 0 ? l.len - a.s : a.s) < 6) return [];
        const k = (o.dx * here.dx + o.dz * here.dz) * way * q.way;
        return k < -0.8 ? [] : [{ road: a.road, s: a.s, way, w: k > 0.75 ? 1.6 : 1 }];
      });
    });
    const sum = ways.reduce((n, w) => n + w.w, 0) || 1;
    for (const w of ways) queue.push({ ...w, run, odds: (q.odds * w.w) / sum });
  }
  return out;
}

// ---------------------------------------------------------------- la squadra

/** quanto più lunga è la strada vera di quella in linea d'aria, a spanne */
const WINDING = 1.3;
export interface Rules {
  top: number;
  /** la fuga dalla banca: si sperona sul serio */
  raid: boolean;
}

/** I compiti di chi insegue la stessa preda: si rifanno qualche volta al secondo. */
export function plan(team: Driver[], p: Prey, net: RoadNet, r: Rules) {
  const speed = Math.hypot(p.vx, p.vz);
  const ahead = guesses(net, p);
  const taken: Spot[] = [];
  const free = (g: Spot) => taken.every((t) => dist(t, g) > 14);

  if (p.lost > 2.5) {
    // persa: ognuno una strada diversa, le più probabili a chi ci arriva prima
    const left = [...team];
    const near = ahead.filter((g) => g.run < 40 + (p.lost + 4) * Math.max(speed, 9));
    left.sort((a, b) => dist(a, p) - dist(b, p));
    // il primo va a vedere dove l'hanno vista l'ultima volta, se nessuno c'è ancora passato
    const first = left[0];
    if (first && dist(first, p) > 12 && p.lost < 7) {
      first.role = 'cerca';
      first.waiting = false;
      first.goal = { x: p.x, z: p.z };
      left.shift();
    }
    for (const d of left) {
      if (d.role === 'cerca' && dist(d, d.goal) > 9 && free(d.goal)) {
        taken.push(d.goal);
        continue;
      }
      const pick = near
        .filter((g) => free(g) && dist(d, g) > 10)
        .sort((a, b) => b.odds - dist(d, b) / 220 - (a.odds - dist(d, a) / 220))[0];
      d.role = 'cerca';
      d.waiting = false;
      d.goal = pick ? { x: pick.x, z: pick.z } : { x: p.x, z: p.z };
      taken.push(d.goal);
    }
    return;
  }

  // chi è già dietro ci resta, se un altro non è più vicino di un bel po': se no si scambiano di continuo
  const near = (d: Driver) => dist(d, p) - (d.role === 'dietro' ? 5 : 0);
  const order = [...team].sort((a, b) => near(a) - near(b));
  order.forEach((d, i) => {
    d.slot = i;
    const gap = dist(d, p);
    const was = d.role;
    // chi è già lì sta dietro; il secondo, se è vicino, di fianco; e chi è davanti alla preda le va incontro
    if (i === 0) d.role = 'dietro';
    else if (i === 1 && gap < 30) d.role = 'fianco';
    else if (speed < 4 && gap < 60) d.role = i % 2 ? 'fianco' : 'dietro';
    else {
      // tagliare la strada: il primo punto dove la preda passerà e io arrivo prima di lei
      const mine = (g: Guess) => (dist(d, g) * WINDING) / (r.top * 0.72) + 0.8;
      const hers = (g: Guess) => g.run / Math.max(speed, 8);
      const kept =
        was === 'taglia'
          ? ahead.find((g) => dist(g, d.goal) < 8 && (d.waiting || hers(g) > mine(g) - 1))
          : undefined;
      const pick =
        kept ??
        ahead
          .filter((g) => g.odds > 0.1 && g.run > 25 && hers(g) > mine(g) && free(g))
          .sort((a, b) => b.odds * 90 - b.run * 0.35 - (a.odds * 90 - a.run * 0.35))[0];
      if (pick) {
        d.role = 'taglia';
        if (!kept) {
          d.waiting = false;
          d.repath = 0;
        }
        d.goal = { x: pick.x, z: pick.z };
        taken.push(d.goal);
      } else d.role = 'dietro';
    }
    if (d.role !== 'taglia') d.waiting = false;
    if (d.role !== was) d.repath = 0;
  });
}

/** la scia della preda dal punto in cui la si può prendere, se da qui ci si arriva dritti */
function join(d: Driver, p: Prey, g: Ground): Spot[] | undefined {
  const [fx, fz] = [-Math.sin(d.yaw), -Math.cos(d.yaw)];
  // da lontano, o se ha fatto un giro lungo, conviene la strada più corta
  const gap = dist(d, p);
  if (gap > 50) return undefined;
  for (let i = p.trail.length - 1, n = 0; i >= 0; i--, n++) {
    if (n * TRAIL.step > gap * 1.5 + 12) return undefined;
    const q = p.trail[i]!;
    const l = dist(d, q);
    if (l < 3 || l > 40 || (q.x - d.x) * fx + (q.z - d.z) * fz < 0 || !g.clear(d, q)) continue;
    return [...p.trail.slice(i), { x: p.x, z: p.z }];
  }
  return undefined;
}

/** quanto si stacca dopo una botta, di quanto la supera per dargliela */
const RAM = { raid: { push: 5, rest: 2.4 }, street: { push: 3.5, rest: 4.5 } };

/** Un passo di chi insegue: il punto giusto secondo il compito, e la velocità per non passarle attraverso. */
export function chase(d: Driver, dt: number, p: Prey, g: Ground, r: Rules, bulks: Bulk[]) {
  d.ramIn -= dt;
  const speed = Math.hypot(p.vx, p.vz);
  const gap = dist(d, p);
  if (d.role === 'cerca') {
    const near = dist(d, d.goal) < 12;
    return drive(d, dt, g, { top: near ? 8 : r.top * 0.8, bulks });
  }
  const seen = p.lost < 1.2;
  if (d.role === 'taglia') {
    // arrivato: di traverso in mezzo, fermo; quando la preda è lì le va addosso
    if (dist(d, d.goal) < 5) d.waiting = true;
    const coming = (d.x - p.x) * p.vx + (d.z - p.z) * p.vz > 0;
    if (!(seen && gap < (r.raid ? 26 : 16) && coming)) {
      if (d.waiting) {
        d.speed += clamp(-d.speed, -LIMITS.brake * dt, LIMITS.brake * dt);
        if (Math.abs(d.speed) > 0.2) move(d, dt, g);
        return;
      }
      return drive(d, dt, g, { top: r.top, stop: true, bulks });
    }
    // incontro: dove sarà fra poco
    const t = clamp(gap / (speed + 10), 0, 1.2);
    d.goal = { x: p.x + p.vx * t, z: p.z + p.vz * t };
    d.waiting = false;
    return close(d, dt, p, g, r, bulks, gap, speed, true);
  }
  // da lontano si corre dove sarà, non dov'è
  const t = clamp(gap / 28, 0, 1.4) * (gap > 60 ? 2 : 1);
  const to = { x: p.x + p.vx * t, z: p.z + p.vz * t };
  if (gap > 16 || !seen) {
    d.goal = seen && g.clear(p, to) ? to : { x: p.x, z: p.z };
    // indietro si rimonta: chi scappa non se ne va tirando dritto
    const top = Math.min(
      r.top + (seen ? clamp((gap - 14) * 0.15, 0, 5) : 0),
      // non si arriva lunghi addosso a chi rallenta per girare
      seen ? speed + Math.sqrt(2 * LIMITS.brake * 0.5 * Math.max(0, gap - 8)) : Infinity,
    );
    return drive(d, dt, g, { top, bulks, along: d.role === 'dietro' ? join(d, p, g) : undefined });
  }
  close(d, dt, p, g, r, bulks, gap, speed, false);
}

/** addosso: speronare, affiancare, chiudere chi è fermo */
function close(
  d: Driver,
  dt: number,
  p: Prey,
  g: Ground,
  r: Rules,
  bulks: Bulk[],
  gap: number,
  speed: number,
  meet: boolean,
) {
  const [ux, uz] =
    speed > 2
      ? [p.vx / speed, p.vz / speed]
      : p.face
        ? [p.face.x, p.face.z]
        : [-Math.sin(d.yaw), -Math.cos(d.yaw)];
  // da che parte della preda sono
  const side = Math.sign((d.x - p.x) * -uz + (d.z - p.z) * ux) || 1;
  const spot = (along: number, off: number) => ({
    x: p.x + ux * along - uz * off * side,
    z: p.z + uz * along + ux * off * side,
  });
  if (speed >= 3) d.settled = false;
  const k = r.raid ? RAM.raid : RAM.street;
  const ram = d.ramIn <= 0 && speed > 3;
  let top: number;
  if (meet) top = r.raid ? 14 : 9;
  else if (speed < 3) {
    // ferma o quasi: il primo le si mette dietro, il secondo di muso, gli altri attorno. Arrivati, si sta fermi
    d.goal = d.slot === 0 ? spot(-4.9, 0) : d.slot === 1 ? spot(4.6, 1.2) : spot(0, 6);
    const there = dist(d, d.goal) < 2.5 || gap < (d.slot > 1 ? 10 : 5.2);
    if (there && speed < 2) d.settled = true;
    top = d.settled ? 0 : clamp(dist(d, d.goal) * 1.3, 2, 9);
  } else if (d.role === 'fianco') {
    // di fianco e un po' avanti, poi le stringe il muso
    d.goal = ram ? spot(2.5 + speed * 0.25, 0.6) : spot(1 + speed * 0.3, 2.9);
    top = speed + (ram ? k.push : 2.5);
  } else {
    // la botta si dà su uno spigolo di dietro: la fa girare
    d.goal = ram ? spot(speed * 0.2, 0.7) : spot(speed * 0.2 - 6.5, 0);
    top = speed + (ram ? k.push : clamp((gap - 6.5) * 1.2, -4, 4));
    // la preda ha appena girato: prima si finisce la curva dietro di lei
    const trail = g.clear(d, d.goal) ? undefined : join(d, p, g);
    if (trail) return drive(d, dt, g, { top: Math.min(top, r.top), bulks, along: trail });
  }
  // la preda davanti al muso: non le si passa attraverso
  const [fx, fz] = [-Math.sin(d.yaw), -Math.cos(d.yaw)];
  const front = (p.x - d.x) * fx + (p.z - d.z) * fz;
  const off = Math.abs((p.x - d.x) * -fz + (p.z - d.z) * fx);
  if (front > 0 && front < 4.7 && off < 2) {
    const along = Math.max(0, p.vx * fx + p.vz * fz);
    if (ram) d.ramIn = k.rest;
    top = Math.min(top, along + (ram ? 1.5 : -1.5));
  }
  const others = bulks;
  if (top <= 0.3) {
    d.speed += clamp(-d.speed, -LIMITS.brake * dt, LIMITS.brake * dt);
    if (Math.abs(d.speed) > 0.2) move(d, dt, g);
    return;
  }
  drive(d, dt, g, { top: Math.min(top, r.top + 4), bulks: others, direct: g.clear(d, d.goal) });
}
