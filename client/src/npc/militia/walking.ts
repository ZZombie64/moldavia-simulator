import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { type PlayerState, wrapAngle } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { CURIOUS } from './doubt';
import type { Pursuers } from './driving';
import type { Eyes } from './eyes';
import {
  BAR_SLOW,
  FLAT,
  type MilitiaDeps,
  RADIO,
  RAID,
  type Ride,
  SEARCH_TIME,
  type Sim,
  UP,
  wayOut,
} from './kit';
import type { Patrols } from './patrols';
import type { Puppets } from './puppets';
import type { Squad } from './squad';

export const SPEED = { arrive: 3.0, search: 2.0, chase: 4.9, leave: 3.0, down: 0 };
export const CATCH = 0.95;
/** Fred in sella e quasi fermo: lo tirano giù da qui (il motorino davanti li tiene a più di un metro) */
export const CATCH_RIDER = 1.6;

/** Fred in sella e lento, a meno di così: a piedi gli corrono addosso invece di tornare alla macchina */
export const RUN_AT_RIDER = 9;

export const STAIR_CHASE = 14;
/** sui pioli della botola (m/s) */
export const CLIMB_SPEED = 1.6;
/** da quanto vicino aprono l'armadio (dentro non ci si arriva: c'è l'anta) */
export const CATCH_HIDDEN = 1.7;

/** a piedi verso la chiamata: oltre, da lì non si passa e si mettono a cercare (il nono piano sono 45 s) */
export const ARRIVE_TIME = 60;

/** La milizia a piedi: insegue, circonda, cerca, arresta, torna alla macchina. */
export function createWalkers(
  d: MilitiaDeps,
  squad: Squad,
  patrols: Patrols,
  puppets: Puppets,
  eyes: Eyes,
  pursuers: Pursuers,
) {
  const { tracks, sims, raid, board, caught, removeSim, rideOf } = squad;
  const { cars } = patrols;
  const { visuals } = puppets;
  const { recognise, sawHide, hearsSteps } = eyes;
  const { raise, newDrive, spot } = pursuers;
  const { nav } = d;

  /** a terra come un sacco, poi si rialza dov'è finito il busto e riprende a cercare */
  function stepDown(s: Sim, dt: number) {
    if (s.out || d.lifted(s.id)) return;
    s.downT -= dt;
    if (s.downT > 0) return;
    const t = visuals.get(s.id)?.rag?.torso;
    if (t) {
      s.pos.set(t.x, s.pos.y, t.z);
      s.body.setTranslation({ x: t.x, y: s.pos.y + 0.9, z: t.z }, true);
      s.body.setNextKinematicTranslation({ x: t.x, y: s.pos.y + 0.9, z: t.z });
    }
    s.collider.setEnabled(true);
    s.mode = 'search';
    s.searchLeft = SEARCH_TIME * 0.6;
    s.callPos.copy(s.pos);
    s.path = [];
    s.repath = 0;
  }

  /** dove sarà fra poco: posizione più velocità (per tagliare la strada, non correre dietro) */
  function lead(id: string, from: THREE.Vector3, out: THREE.Vector3) {
    const t = tracks.get(id);
    if (!t) return out;
    const dist = from.distanceTo(t.pos);
    if (dist < 3) return out.copy(t.pos);
    const ahead = out.copy(t.pos).addScaledVector(t.vel, Math.min(1.2, dist / 6));
    // solo se il punto anticipato è raggiungibile in linea retta
    return nav.outdoor(ahead) && nav.walkClear(t.pos, ahead) ? ahead : out.copy(t.pos);
  }

  /**
   * A piedi in più d'uno: il più vicino gli corre dietro, gli altri gli vanno davanti, uno per parte, per chiuderlo.
   * `lost`: non lo vedono più, e si dividono le strade.
   */
  function surround(s: Sim, id: string, out: THREE.Vector3) {
    const t = tracks.get(id);
    if (!t || !nav.outdoor(t.pos)) return out;
    const pack = [...sims.values()].filter(
      (o) => o.seat === null && o.mode === 'chase' && o.chasing === id,
    );
    const gap = s.pos.distanceTo(t.pos);
    const rank = pack.filter((o) => o !== s && o.pos.distanceTo(t.pos) < gap).length;
    const v = t.vel.length();
    if (!rank || gap < 3.5 || v < 1) return out;
    const side = rank % 2 ? 1 : -1;
    const run = Math.min(12, 3 + gap * 0.6);
    const to = t.pos
      .clone()
      .addScaledVector(t.vel, run / v)
      .add(new THREE.Vector3((-t.vel.z / v) * side * 3.5, 0, (t.vel.x / v) * side * 3.5));
    return nav.outdoor(to) && nav.walkClear(t.pos, to) ? out.copy(to) : out;
  }

  /**
   * Gli agenti a piedi passano attraverso gli altri agenti e le macchine della milizia: prima si
   * bloccavano uno contro l'altro nei corridoi e sulle scale, e chi scendeva vicino a un'altra volante
   * restava chiuso dentro la sua scatola senza più potersi muovere.
   */
  const passThrough = (c: RAPIER.Collider) => {
    if (d.passable?.(c.handle)) return false;
    for (const o of sims.values()) if (o.collider.handle === c.handle) return false;
    const parent = c.parent()?.handle;
    if (parent !== undefined)
      for (const car of cars.values()) if (car.solid.body.handle === parent) return false;
    return true;
  };

  /** i pioli della botola: dritto da sopra a sotto, attraverso il pavimento */
  function stepClimb(s: Sim, dt: number) {
    const to = s.climb!;
    const v = to.clone().sub(s.pos);
    const len = v.length();
    if (len <= CLIMB_SPEED * dt) {
      s.pos.copy(to);
      s.climb = null;
      s.repath = 0;
      s.vy = 0;
    } else s.pos.addScaledVector(v, (CLIMB_SPEED * dt) / len);
    s.body.setNextKinematicTranslation({ x: s.pos.x, y: s.pos.y + 0.9, z: s.pos.z });
    s.stuckT = 0;
  }

  /** quello che vede e sente decide cosa fa: insegue, perde, cerca */
  function notice(
    s: Sim,
    dt: number,
    seen: ReturnType<typeof recognise>,
    players: (PlayerState & { self?: boolean })[],
  ) {
    if (seen) {
      if (s.mode !== 'chase') sfx.whistle([s.pos.x, s.pos.y + 1.6, s.pos.z]);
      s.mode = 'chase';
      s.chasing = seen.id;
      s.lostFor = 0;
      surround(s, seen.id, lead(seen.id, s.pos, s.goal.set(...seen.pos)));
      raise(seen.id, new THREE.Vector3(...seen.pos), (o) => o.pos.distanceTo(s.pos) <= RADIO);
    } else if (s.mode === 'chase' && s.chasing && sawHide.has(s.chasing)) {
      // l'ha visto entrare nell'armadio: va dritto lì, non lo perde
      const p = players.find((q) => q.id === s.chasing);
      if (p) s.goal.set(...p.pos);
      s.lostFor = 0;
    } else if (s.mode === 'chase') {
      s.lostFor += dt;
      const p = players.find((q) => q.id === s.chasing);
      const heard = !!p && hearsSteps(s, p);
      if (p && (s.lostFor < 2 || heard)) surround(s, p.id, lead(p.id, s.pos, s.goal.set(...p.pos))); // per un attimo indovina dove va
      if (s.lostFor > (heard ? STAIR_CHASE : 6)) {
        s.mode = 'search';
        s.searchLeft = SEARCH_TIME * 0.6;
        // cerca più avanti, dove stava andando
        const t = p && tracks.get(p.id);
        s.callPos.copy(s.goal);
        if (t) {
          // ognuno da una parte: davanti, a destra, a sinistra
          const n = [...sims.values()].filter((o) => o !== s && o.mode === 'search').length % 3;
          const ahead = s.goal
            .clone()
            .addScaledVector(t.vel.clone().applyAxisAngle(UP, [0, 0.9, -0.9][n]!), 3);
          if (nav.outdoor(ahead)) s.callPos.copy(ahead);
        }
        s.chasing = null;
        s.lastSeen = s.goal.clone();
      }
    } else {
      // l'orecchio: chi corre o trascina roba lì vicino si fa sentire anche alle spalle
      s.earT -= dt;
      if (s.earT <= 0)
        for (const p of players) {
          const t = tracks.get(p.id);
          if (!t || p.arrested || Math.abs(t.pos.y - s.pos.y) > 2.5) continue;
          const loud = t.vel.length() > 3.4 || (!!p.carry && t.vel.length() > 0.5);
          if (!loud || t.pos.distanceTo(s.pos) > 12) continue;
          s.earT = 2;
          s.mode = 'search';
          s.searchLeft = Math.max(s.searchLeft, SEARCH_TIME * 0.6);
          s.callPos.copy(t.pos);
          s.goal.copy(t.pos);
          s.repath = 0;
          s.yaw = Math.atan2(-(t.pos.x - s.pos.x), -(t.pos.z - s.pos.z));
          break;
        }
    }
  }

  /** scappano in macchina: corrono tutti e due alla loro e li inseguono. `true`: è salito */
  function runToCar(s: Sim, gc: Ride | undefined, toCar: number, waiting: boolean): boolean {
    const c = s.crew;
    if (
      s.mode === 'chase' &&
      s.chasing &&
      gc &&
      !(
        (gc.key === 'motorino' || raid()) &&
        Math.abs(gc.speed) < BAR_SLOW &&
        gc.pos.distanceTo(s.pos) < (raid() ? RAID.around : RUN_AT_RIDER)
      ) &&
      waiting &&
      toCar < 60
    ) {
      // la preda la perde di vista correndo: quello che sa è dove l'ha vista l'ultima volta
      const last = s.lostFor < 0.1 ? gc.pos.clone() : s.goal.clone();
      if (toCar < 3.4) {
        board(s);
        if (!c.drive) {
          const dv = newDrive(c, 'chase', last);
          dv.quarry = spot(s.chasing, last, Math.min(s.lostFor, 3));
          dv.hold = 2.5;
        }
        return true;
      }
      s.goal.copy(c.pos);
      s.lostFor = Math.min(s.lostFor, 4); // finché non è in macchina non molla
    }
    return false;
  }

  /** l'arresto: abbastanza vicino, lo prende (e chi sta nello stesso armadio) */
  function seize(s: Sim, gc: Ride | undefined, players: (PlayerState & { self?: boolean })[]) {
    if (s.mode === 'chase' && s.chasing && !raid()) {
      const p = players.find((q) => q.id === s.chasing);
      if (p && !p.arrested) {
        const dx = p.pos[0] - s.pos.x,
          dz = p.pos[2] - s.pos.z;
        const rider = gc?.key === 'motorino';
        const reach = p.hidden ? CATCH_HIDDEN : rider ? CATCH_RIDER : CATCH;
        // in corsa sul motorino non lo si acchiappa: passa
        const quick = rider && Math.abs(gc.speed) >= BAR_SLOW;
        if (!quick && Math.hypot(dx, dz) < reach && Math.abs(p.pos[1] - s.pos.y) < 1.3) {
          d.arrest(p.id, s.id);
          caught.add(p.id);
          p.arrested = true;
          // aperto l'armadio, prende anche chi ci stava dentro con lui
          if (p.hidden) {
            for (const o of players)
              if (
                o !== p &&
                o.hidden &&
                !o.arrested &&
                Math.hypot(o.pos[0] - p.pos[0], o.pos[2] - p.pos[2]) < 1.2
              ) {
                d.arrest(o.id, s.id);
                caught.add(o.id);
                o.arrested = true;
              }
          }
          s.mode = 'search';
          s.chasing = null;
          s.searchLeft = SEARCH_TIME * 0.5;
          s.callPos.copy(s.pos);
        }
      }
    }
  }

  /** dove andare, secondo lo stato. `true`: è salito in macchina o se n'è andato */
  function pickGoal(
    s: Sim,
    dt: number,
    players: (PlayerState & { self?: boolean })[],
    toCar: number,
    waiting: boolean,
  ): boolean {
    const c = s.crew;
    if (s.mode === 'arrive') {
      s.arriveT += dt;
      const late = s.arriveT > (s.path.length ? ARRIVE_TIME : 3);
      if (late || s.pos.distanceTo(s.goal) < 2) {
        // dal punto della chiamata non si passa (portone chiuso, cortile murato): cerca da dov'è arrivato
        if (late) s.callPos.copy(s.pos);
        s.mode = 'search';
        s.searchLeft = SEARCH_TIME;
        s.path = [];
      }
    } else s.arriveT = 0;
    if (s.mode === 'search') {
      s.searchLeft -= dt;
      if (s.searchLeft <= 0) {
        s.mode = 'leave';
        s.lastSeen = null;
        s.goal.copy(c.pos);
        s.repath = 0;
      } else if (s.pos.distanceTo(s.goal) < 1.2 || s.path.length === 0) {
        // il giro si allarga col passare del tempo
        s.goal.copy(nav.wander(s.callPos, 8 + (SEARCH_TIME - s.searchLeft) * 0.5));
        s.repath = 0;
      }
    }
    if (s.mode === 'leave') {
      s.strandT += dt;
      if (waiting) s.goal.copy(c.pos);
      if (waiting && (toCar < 3.4 || s.strandT > 60)) {
        board(s);
        if (!c.drive) {
          newDrive(c, 'leave', wayOut(c.pos)).hold = 14;
        }
        return true;
      }
      // la macchina è partita senza di lui: se ne va a piedi, e sparisce quando non lo guarda nessuno
      if (
        !waiting &&
        s.strandT > 20 &&
        players.every((p) => Math.hypot(p.pos[0] - s.pos.x, p.pos[2] - s.pos.z) > 35)
      ) {
        removeSim(s);
        return true;
      }
    } else s.strandT = 0;
    return false;
  }

  /** la strada, i pioli delle botole, il passo; `shooting`: fermo a tiro, si gira e basta */
  function walk(s: Sim, dt: number, shooting: boolean) {
    // percorso
    s.repath -= dt;
    if (s.repath <= 0) {
      s.path = nav.path(s.pos, s.goal);
      s.repath = s.mode === 'chase' ? 0.4 : 2;
    }
    let next = s.path[0];
    while (
      next &&
      Math.hypot(next.x - s.pos.x, next.z - s.pos.z) < 0.35 &&
      Math.abs(next.y - s.pos.y) < 1.2
    ) {
      s.path.shift();
      next = s.path[0];
    }
    // la botola: il punto dopo sta quasi a piombo, sotto o sopra
    if (
      next &&
      Math.abs(next.y - s.pos.y) > 1.5 &&
      Math.hypot(next.x - s.pos.x, next.z - s.pos.z) < 1.3
    ) {
      s.climb = next.clone();
      return;
    }
    const move = new THREE.Vector3();
    if (shooting) {
      const want = Math.atan2(-(s.goal.x - s.pos.x), -(s.goal.z - s.pos.z));
      s.yaw += wrapAngle(want - s.yaw) * Math.min(1, dt * 8);
    } else if (next) {
      move.set(next.x - s.pos.x, 0, next.z - s.pos.z);
      const len = move.length();
      if (len > 0.01) {
        move.multiplyScalar(Math.min(len, SPEED[s.mode] * dt) / len);
        const want = Math.atan2(-move.x, -move.z);
        let dy = want - s.yaw;
        dy = wrapAngle(dy);
        s.yaw += dy * Math.min(1, dt * 8);
      }
    } else if (s.mode === 'search') {
      s.yaw += dt * 0.8; // si guarda attorno
    }
    s.vy = s.cc.computedGrounded() && s.vy <= 0 ? -1 : s.vy - 18 * dt;
    move.y = s.vy * dt;
    s.cc.computeColliderMovement(s.collider, move, undefined, undefined, passThrough);
    const mv = s.cc.computedMovement();
    const t = s.body.translation();
    s.body.setNextKinematicTranslation({ x: t.x + mv.x, y: t.y + mv.y, z: t.z + mv.z });
    s.pos.set(t.x + mv.x, t.y + mv.y - 0.85, t.z + mv.z);
    // incastrato? ricalcola e fai un passo di lato
    s.stuckT += dt;
    if (s.stuckT > 1.2) {
      if (next && !shooting && s.pos.distanceTo(s.stuckAt) < 0.3) {
        s.repath = 0;
        const side = new THREE.Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw)).multiplyScalar(
          Math.random() < 0.5 ? -1.2 : 1.2,
        );
        s.path.unshift(s.pos.clone().add(side));
        if (s.mode === 'search') s.goal.copy(nav.wander(s.callPos, 10));
      }
      s.stuckT = 0;
      s.stuckAt.copy(s.pos);
    }
  }

  function stepSim(s: Sim, dt: number) {
    if (s.seat !== null) return; // ci pensa stepCrew
    if (s.mode === 'down') return stepDown(s, dt);
    if (s.climb) return stepClimb(s, dt);
    const players = d.players();
    // chi vede?
    const seen = recognise(s, dt);
    notice(s, dt, seen, players);
    if (s.mode !== 'chase' && s.doubt && s.doubt.n > 0.12) {
      const { x, y, z } = s.doubt.at;
      // «Chi è là?»: si ferma e guarda
      if (s.doubt.live) {
        s.goal.set(x, y, z);
        s.repath = 0;
        return walk(s, dt, true);
      }
      // sparito: ci va a guardare
      if (s.doubt.n > CURIOUS) {
        s.mode = 'search';
        s.searchLeft = Math.max(s.searchLeft, SEARCH_TIME * 0.5);
        s.callPos.set(x, y, z);
        s.goal.set(x, y, z);
        s.repath = 0;
        s.doubt = null;
      }
    }
    const gc = rideOf(s.chasing);
    const c = s.crew;
    const toCar = Math.hypot(c.pos.x - s.pos.x, c.pos.z - s.pos.z);
    const waiting = !c.gone && c.flats < FLAT.stop && (!c.drive || c.drive.hold > 0);
    if (runToCar(s, gc, toCar, waiting)) return;
    // nella fuga dalla banca non arrestano: si fermano a tiro e sparano
    const shooting = raid() && !!seen && s.pos.distanceTo(s.goal) < RAID.stand;
    seize(s, gc, players);
    if (pickGoal(s, dt, players, toCar, waiting)) return;
    walk(s, dt, shooting);
  }

  return { stepSim };
}

export type Walkers = ReturnType<typeof createWalkers>;
