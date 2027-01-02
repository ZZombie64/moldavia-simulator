import * as THREE from 'three';
import { NAVI_SHORE_X } from '@game/shared';
import { sfx } from '../../audio/sfx';
import {
  type Bulk,
  type Driver,
  type Ground,
  chase,
  createDriver,
  drive as steerTo,
  plan,
  spread,
  track,
} from '../pursuit';
import { RIDES } from '../traffic';
import type { Eyes } from './eyes';
import {
  ARRIVE_SPEED,
  BAR_SLOW,
  type Crew,
  type Drive,
  FLAT,
  HUNT_SPEED,
  LOSE_AFTER,
  type MilitiaDeps,
  type Quarry,
  RADIO,
  RAID,
  SEARCH_TIME,
  type Sim,
  driveTime,
  lengthOf,
  netAt,
  wayOut,
} from './kit';
import type { Squad } from './squad';

/**
 * La barra dell'arresto in macchina e sul motorino, una per mezzo: si riempie se una volante che vi insegue vi sta addosso (entro
 * BAR_NEAR m) e voi andate sotto BAR_SLOW m/s; piena, arrestano tutti quelli a bordo. Una volante la riempie
 * in BAR_TIME secondi, ognuna in più aggiunge BAR_EXTRA. Ripartendo si svuota in BAR_DRAIN secondi.
 */
export const BAR_NEAR = 7;

export const BAR_TIME = 3;
export const BAR_EXTRA = 0.6;
export const BAR_DRAIN = 1.5;
/** fermi, ma senza volanti addosso: scende piano */
export const BAR_IDLE = 4;
/** la macchina della banda tirata fa 20-25 m/s sui rettilinei: stanno al passo, e chi è rimasto indietro rimonta un po' */
export const DRIVE_MAX = 22;

/** quanto girano per le strade a cercare la macchina, prima di andarsene */
export const HUNT_TIME = 38;

/** fermi accanto alla macchina ferma: dopo quanto scendono (s) */
export const DISMOUNT = 2.5;
/** ogni quanto la squadra si ridivide i compiti (s) */
export const PLAN_EVERY = 0.35;

/** La milizia al volante: quello che sanno di chi scappa, i compiti della squadra, la guida (pursuit.ts), la barra dell’arresto. */
export function createPursuers(d: MilitiaDeps, squad: Squad, eyes: Eyes) {
  const { crewSims, alight, rideOf, velOf, st, crews, raid, trail, caught, removeSim, sims } =
    squad;
  const { recognise } = eyes;
  const { nav } = d;

  /** quanto può metterci ad arrivare in `goal` */
  const timeTo = (from: THREE.Vector3, goal: THREE.Vector3, why: Drive['why']) =>
    why === 'arrive' || why === 'leave'
      ? driveTime(roadLength(from, goal), why === 'arrive' ? ARRIVE_SPEED : HUNT_SPEED)
      : Infinity;

  const roadLength = (from: THREE.Vector3, goal: THREE.Vector3) =>
    lengthOf([from, ...nav.drivePath(from, goal)]);

  function newDrive(c: Crew, why: Drive['why'], goal: THREE.Vector3): Drive {
    c.drive = {
      why,
      goal: goal.clone(),
      quarry: null,
      wheel: createDriver(c.id, c.pos, c.yaw),
      t: 0,
      limit: timeTo(c.pos, goal, why),
      hold: 0,
      still: 0,
      stillT: 0,
      stillAt: c.pos.clone(),
    };
    return c.drive;
  }

  function setDrive(dv: Drive, why: Drive['why'], goal: THREE.Vector3) {
    dv.why = why;
    dv.goal.copy(goal);
    dv.t = 0;
    dv.wheel.repath = 0;
    dv.wheel.waiting = false;
  }

  /** tutti giù, la macchina resta lì: ognuno va verso il suo punto */
  function unload(
    c: Crew,
    mode: 'arrive' | 'search' | 'chase',
    goal: THREE.Vector3,
    search = SEARCH_TIME * 0.6,
  ) {
    const dir = new THREE.Vector3(goal.x - c.pos.x, 0, goal.z - c.pos.z).normalize();
    for (const s of crewSims(c)) {
      if (s.seat === null) continue;
      const wide = s.seat === 1 && mode !== 'chase' ? 6 : 0; // il collega gira largo
      alight(s);
      s.mode = mode;
      s.searchLeft = search;
      s.lostFor = 0;
      s.goal.copy(goal).addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x), wide);
      s.callPos.copy(goal);
      if (mode !== 'chase') s.chasing = null;
    }
    c.drive = null;
  }

  const quarries = new Map<string, Quarry>();

  /** qualcuno lo vede adesso (o l'ha visto `lost` secondi fa): da qui lo sanno tutti */
  function spot(id: string, at: THREE.Vector3, lost = 0): Quarry {
    const ride = rideOf(id);
    const key = ride?.key ?? id;
    let q = quarries.get(key);
    if (!q) {
      q = { key, x: at.x, z: at.z, vx: 0, vz: 0, lost, trail: [], byCar: !!ride, seen: false };
      quarries.set(key, q);
    } else if (lost > q.lost) return q;
    const v = velOf(id);
    Object.assign(q, { x: at.x, z: at.z, vx: v.x, vz: v.z, lost, seen: q.seen || !lost });
    if (!lost) track(q);
    return q;
  }

  /** un passo per tutto quello che si sa: chi nessuno vede più si immagina ancora un po' dove andava */
  function stepQuarries(dt: number) {
    for (const q of quarries.values()) {
      if (q.seen) {
        q.seen = false;
        continue;
      }
      q.lost += dt;
      const r = q.byCar ? st.rides.find((o) => o.key === q.key) : undefined;
      // per un attimo si intuisce dov'è, poi si tira dritto verso dove andava
      if (q.lost < 1 && r) [q.x, q.z] = [r.pos.x, r.pos.z];
      else if (q.lost < 3.5) {
        const [x, z] = [q.x + q.vx * dt, q.z + q.vz * dt];
        if (nav.outdoor(new THREE.Vector3(x, nav.heightAt(x, z), z))) [q.x, q.z] = [x, z];
      } else if (q.lost > HUNT_TIME * 2) quarries.delete(q.key);
    }
  }

  /** la città per chi guida (pursuit.ts) */
  const [ga, gb] = [new THREE.Vector3(), new THREE.Vector3()];

  const ground: Ground = {
    clear: (a, b) => nav.walkClear(ga.set(a.x, 0, a.z), gb.set(b.x, 0, b.z)),
    path: (a, b) =>
      nav
        .drivePath(new THREE.Vector3(a.x, 0, a.z), new THREE.Vector3(b.x, 0, b.z))
        .map((p) => ({ x: p.x, z: p.z })),
  };

  /** quello che chi guida deve scansare: traffico e volanti */
  function bulksFor(c: Crew): Bulk[] {
    const out: Bulk[] = [];
    for (const v of RIDES)
      if (v.shown && Math.hypot(v.pose.x - c.pos.x, v.pose.z - c.pos.z) < 40)
        out.push({ x: v.pose.x, z: v.pose.z, vx: 0, vz: 0, r: v.bus ? 3 : 1.6 });
    for (const o of crews.values())
      if (o !== c && !o.gone && o.pos.distanceTo(c.pos) < 30)
        out.push({ x: o.pos.x, z: o.pos.z, vx: 0, vz: 0, r: 1.2 });
    // i mezzi della banda lasciati lì, vuoti: non si spostano
    for (const r of d.rides())
      if (!r.occupants.length && Math.hypot(r.pos.x - c.pos.x, r.pos.z - c.pos.z) < 40)
        out.push({
          x: r.pos.x,
          z: r.pos.z,
          vx: 0,
          vz: 0,
          r: r.key === 'auto' || r.key === 'furgone' ? 1.7 : 0.6,
          hard: true,
        });
    return out;
  }

  /** la squadra di ogni preda si ridivide i compiti: chi è sull'altra sponda del lago fa squadra a sé */
  let planIn = 0;

  function stepPlans(dt: number) {
    planIn -= dt;
    if (planIn > 0) return;
    planIn = PLAN_EVERY;
    for (const q of quarries.values())
      for (const navi of [true, false]) {
        const team = [...crews.values()]
          .map((c) => c.drive)
          .filter((v) => v?.quarry === q && (v.why === 'chase' || v.why === 'hunt') && v.hold <= 0)
          .map((v) => v!.wheel)
          .filter((w) => w.x > NAVI_SHORE_X === navi);
        if (team.length && q.x > NAVI_SHORE_X === navi) plan(team, q, netAt(q.x), rules());
        // la preda è di là dal lago: la si aspetta alla riva
        else for (const w of team) Object.assign(w, { role: 'cerca', goal: { x: q.x, z: q.z } });
      }
  }

  /** due volanti in corsa una dentro l'altra si scostano */
  function spreadCars() {
    const on = [...crews.values()].filter((c) => c.drive && !c.gone);
    spread(
      on.map((c) => c.drive!.wheel),
      ground,
    );
    for (const c of on) [c.pos.x, c.pos.z] = [c.drive!.wheel.x, c.drive!.wheel.z];
  }

  const rules = () => ({ top: raid() ? RAID.max : DRIVE_MAX, raid: raid() });

  /** Un passo di guida: `move` muove il volante, qui la macchina gli va dietro. */
  function roll(c: Crew, move: (w: Driver, bulks: Bulk[]) => void) {
    const w = c.drive!.wheel;
    move(w, bulksFor(c));
    if (c.flats) w.speed = Math.min(w.speed, FLAT.slow);
    c.pos.set(w.x, nav.heightAt(w.x, w.z), w.z);
    c.yaw = w.yaw;
  }

  /** verso un punto qualsiasi, per strada */
  const goTo = (c: Crew, dt: number, top: number) =>
    roll(c, (w, bulks) => {
      w.goal = { x: c.drive!.goal.x, z: c.drive!.goal.z };
      steerTo(w, dt, ground, { top, stop: true, bulks });
    });

  /** la radio: un equipaggio in macchina si mette a inseguire */
  function tipOff(dv: Drive, q: Quarry) {
    if (dv.why !== 'chase') setDrive(dv, 'chase', new THREE.Vector3(q.x, 0, q.z));
    dv.quarry = q;
  }

  /** la barra dell'arresto, una per mezzo: piena, tutti giù e in arresto */
  function stepBar(dt: number) {
    if (raid()) return;
    for (const key of ['auto', 'motorino', 'moto'] as const) {
      const t = trail(key);
      const r = st.rides.find((q) => q.key === key);
      if (!r?.occupants.length) {
        t.bar = 0;
        continue;
      }
      if (!t.pressing.length) {
        const drain = Math.abs(r.speed) >= BAR_SLOW ? BAR_DRAIN : BAR_IDLE;
        t.bar = Math.max(0, t.bar - dt / drain);
        continue;
      }
      t.bar += (dt / BAR_TIME) * (1 + BAR_EXTRA * (t.pressing.length - 1));
      if (t.bar < 1) continue;
      t.bar = 0;
      for (const id of r.occupants) {
        d.arrest(id, t.pressing[0]!.by);
        caught.add(id);
      }
      for (const p of t.pressing) unload(p.c, 'search', p.c.pos, SEARCH_TIME * 0.5);
    }
  }

  /** la macchina in strada: chi è a bordo guarda, il volante segue quello che sanno */
  function stepCrew(c: Crew, dt: number) {
    const dv = c.drive;
    if (!dv) return;
    const aboard = crewSims(c).filter((s) => s.seat !== null);
    if (!aboard.some((s) => s.seat === 0)) {
      // al volante non c'è più nessuno (l'hanno colpito): il collega scende e cerca
      if (aboard.length) unload(c, 'search', c.pos);
      c.drive = null;
      return;
    }
    // tutte e due le gomme a terra: si scende
    if (c.flats >= FLAT.stop) return unload(c, 'chase', dv.goal);
    dv.t += dt;
    let seen: ReturnType<typeof recognise> = null;
    for (const s of aboard) {
      s.pos.copy(c.pos);
      s.yaw = c.yaw;
      const r = recognise(s, dt);
      seen ??= r;
    }
    if (seen) {
      for (const s of aboard) s.doubt = null;
      const r = rideOf(seen.id);
      if (dv.why !== 'chase') sfx.whistle([c.pos.x, c.pos.y + 1.6, c.pos.z]);
      const at = r ? r.pos : new THREE.Vector3(...seen.pos);
      tipOff(dv, spot(seen.id, at));
      for (const s of aboard) s.chasing = seen.id;
      radio(seen.id, at, c);
    }
    /** il mezzo di chi stanno inseguendo */
    const gc = rideOf(aboard[0]!.chasing);
    const q = dv.quarry;
    if (q && dv.why === 'chase') dv.goal.set(q.x, c.pos.y, q.z);
    const lost = q?.lost ?? 0;
    for (const s of aboard) s.mode = dv.why === 'hunt' ? 'search' : dv.why;
    if (dv.hold > 0) {
      dv.hold -= dt;
      const mate = crewSims(c).find((s) => s.seat === null && s.mode !== 'down' && !s.out);
      if (mate && mate.pos.distanceTo(c.pos) < 25) return;
      dv.hold = 0;
    }
    const dist = Math.hypot(dv.goal.x - c.pos.x, dv.goal.z - c.pos.z);
    // fermo da troppo: incastrato
    dv.stillT += dt;
    let stuck = false;
    if (dv.stillT > 5) {
      stuck = c.pos.distanceTo(dv.stillAt) < 1.5;
      dv.stillT = 0;
      dv.stillAt.copy(c.pos);
    }

    if (dv.why === 'arrive') {
      if (dist < 4 || stuck || dv.t > dv.limit) return unload(c, 'arrive', c.call, SEARCH_TIME);
      return goTo(c, dt, ARRIVE_SPEED);
    }
    if (dv.why === 'chase' && q) {
      // l'ha già preso un collega
      const prey = d.players().find((p) => p.id === aboard[0]!.chasing);
      if (!seen && (!prey || prey.arrested || caught.has(prey.id)))
        return unload(c, 'search', c.pos, SEARCH_TIME * 0.5);
      // scappa a piedi: si scende e si corre
      if (!q.byCar && dist < 14 && Math.abs(dv.wheel.speed) < 7)
        return unload(c, lost < 2 ? 'chase' : 'search', dv.goal);
      // vi sta addosso e andate piano: la barra dell'arresto sale (vedi stepBar)
      if (
        seen &&
        q.byCar &&
        gc &&
        Math.abs(gc.speed) < BAR_SLOW &&
        c.pos.distanceTo(gc.pos) < BAR_NEAR
      )
        trail(gc.key).pressing.push({ c, by: aboard[0]!.id });
      // fermo dove la volante non arriva (un cortile, dietro i garage): lo si va a prendere a piedi
      if (
        stuck &&
        seen &&
        gc &&
        Math.abs(gc.speed) < BAR_SLOW &&
        c.pos.distanceTo(gc.pos) >= BAR_NEAR
      )
        return unload(c, 'chase', gc.pos);
      // seminati
      if (lost > LOSE_AFTER) {
        if (!q.byCar) return unload(c, 'search', dv.goal);
        for (const s of aboard) s.chasing = null;
        setDrive(dv, 'hunt', dv.goal);
        return;
      }
      // nella fuga: la macchina è ferma e chiusa, giù tutti a sparare (se riparte risalgono, vedi stepSim)
      if (raid() && seen && dv.wheel.settled && gc && Math.abs(gc.speed) < 2) {
        dv.still += dt;
        if (dv.still > DISMOUNT) return unload(c, 'chase', dv.goal);
      } else dv.still = 0;
      // a piedi non lo si investe: ci si accosta
      if (!q.byCar) return goTo(c, dt, dist < 30 ? 9 : DRIVE_MAX);
      return roll(c, (w, bulks) => chase(w, dt, q, ground, rules(), bulks));
    }
    if (dv.why === 'hunt') {
      if (dv.t > (raid() ? RAID.hunt : HUNT_TIME)) {
        setDrive(dv, 'leave', wayOut(c.pos));
        dv.limit = timeTo(c.pos, dv.goal, 'leave');
        return;
      }
      // ognuno la sua strada (plan): a passo di chi guarda bene in giro
      return roll(c, (w, bulks) => steerTo(w, dt, ground, { top: HUNT_SPEED, bulks }));
    }
    // se ne va: arrivato al bordo del quartiere sparisce
    if (dist < 6 || dv.t > dv.limit) {
      c.gone = true;
      c.drive = null;
      for (const s of aboard) removeSim(s);
      return;
    }
    goTo(c, dt, HUNT_SPEED);
  }

  /** chi è a piedi e sente la chiamata (`near`) si mette a inseguire anche lui */
  function raise(id: string, at: THREE.Vector3, near: (o: Sim) => boolean) {
    for (const o of sims.values()) {
      if (o.seat !== null || o.mode === 'down' || o.chasing === id || !near(o)) continue;
      o.mode = 'chase';
      o.chasing = id;
      o.lostFor = 0.5;
      o.goal.copy(at);
      o.repath = 0;
    }
  }

  /** fischio e radio: i colleghi vicini arrivano di corsa; se scappano su un mezzo, le altre volanti da dovunque siano */
  function radio(id: string, at: THREE.Vector3, from: Crew) {
    const q = spot(id, at);
    for (const c of crews.values()) {
      const dv = c.drive;
      if (c === from || !dv || c.pos.x > NAVI_SHORE_X !== from.pos.x > NAVI_SHORE_X) continue;
      if (!q.byCar && (dv.why === 'leave' || c.pos.distanceTo(from.pos) > RADIO * 3)) continue;
      // sta già dietro a un altro
      if (dv.why === 'chase' && dv.quarry && dv.quarry !== q && dv.quarry.lost < 2) continue;
      tipOff(dv, q);
      for (const s of crewSims(c)) if (s.seat !== null) s.chasing = id;
    }
    raise(id, at, (o) => o.pos.distanceTo(from.pos) <= RADIO || o.pos.distanceTo(at) <= RADIO);
  }

  return {
    newDrive,
    tipOff,
    spot,
    roadLength,
    quarries,
    stepPlans,
    stepCrew,
    stepQuarries,
    spreadCars,
    stepBar,
    raise,
  };
}

export type Pursuers = ReturnType<typeof createPursuers>;
