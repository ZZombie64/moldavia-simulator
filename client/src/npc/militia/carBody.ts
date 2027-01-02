import * as THREE from 'three';
import { wrapAngle } from '@game/shared';
import type { Physics } from '../../world/physics';

// Il corpo di una volante. Prima era un blocco che niente spostava: chi veniva tamponato prendeva tutta la botta e volava
// via, e un'auto vuota (ferma anche lei per tutti) se la lasciava passare attraverso [Phil, 2 gennaio]. Ora ha un peso:
// va alla velocità che le chiede chi la guida, e quello che la fisica le fa in mezzo (`Knock`) resta a lei.
// Muri e strada li conosce già chi guida (pursuit.ts): qui si tocca solo con `solid`.

/** un fuoristrada coi due dentro (kg) */
const MASS = 1750;
const HALF = { x: 0.95, y: 0.7, z: 2 };
const LIFT = 0.85;
/** oltre non la si rincorre: ci compare (m) */
const JUMP = 8;

/** quello che le ha fatto una botta dall'ultima volta: velocità (m/s) e giro (rad/s) in più */
export interface Knock {
  x: number;
  z: number;
  spin: number;
}

export function createCarBody(
  phys: Physics,
  at: THREE.Vector3,
  yaw: number,
  /** i corpi che tocca, per handle */
  solid: (body: number) => boolean,
) {
  const { RAPIER, world } = phys;
  const turn = (a: number) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(at.x, at.y + LIFT, at.z)
      .setRotation(turn(yaw))
      // sta alla quota della strada e non si ribalta: la quota la dà chi guida
      .enabledTranslations(true, false, true)
      .enabledRotations(false, true, false)
      .setGravityScale(0)
      .setCanSleep(false)
      .setCcdEnabled(true),
  );
  const collider = world.createCollider(
    RAPIER.ColliderDesc.cuboid(HALF.x, HALF.y, HALF.z).setMass(MASS).setFriction(0.25),
    body,
  );
  phys.only(collider, solid);
  /** la velocità chiesta all'ultimo passo */
  const asked = { x: 0, z: 0, spin: 0 };
  return {
    body,
    /** dov'è adesso (in `out`, alla quota della strada) */
    at(out: THREE.Vector3) {
      const t = body.translation();
      return out.set(t.x, t.y - LIFT, t.z);
    },
    get yaw() {
      const r = body.rotation();
      return wrapAngle(2 * Math.atan2(r.y, r.w));
    },
    /** la botta presa dall'ultimo `go` */
    knock(): Knock {
      const v = body.linvel();
      return { x: v.x - asked.x, z: v.z - asked.z, spin: body.angvel().y - asked.spin };
    },
    /**
     * Ci vada in `dt` secondi. `soft` (0..1): quanto ascolta; sotto 1 tiene anche la velocità che ha già (appena
     * urtata non torna al suo posto come se niente fosse)
     */
    go(to: THREE.Vector3, toYaw: number, dt: number, soft = 1) {
      const t = body.translation();
      const [dx, dz] = [to.x - t.x, to.z - t.z];
      if (Math.hypot(dx, dz) > JUMP) {
        body.setTranslation({ x: to.x, y: to.y + LIFT, z: to.z }, true);
        body.setRotation(turn(toYaw), true);
        Object.assign(asked, { x: 0, z: 0, spin: 0 });
      } else {
        body.setTranslation({ x: t.x, y: to.y + LIFT, z: t.z }, true);
        const v = body.linvel();
        const w = body.angvel().y;
        const k = 1 / Math.max(dt, 1e-3);
        asked.x = v.x + (dx * k - v.x) * soft;
        asked.z = v.z + (dz * k - v.z) * soft;
        asked.spin = w + (wrapAngle(toYaw - this.yaw) * k - w) * soft;
      }
      body.setLinvel({ x: asked.x, y: 0, z: asked.z }, true);
      body.setAngvel({ x: 0, y: asked.spin, z: 0 }, true);
    },
    dispose() {
      phys.only(collider, null);
      world.removeRigidBody(body);
    },
  };
}
export type CarBody = ReturnType<typeof createCarBody>;

// ---------------------------------------------------------------- la sbandata, per chi la simula

/** quanto frenano le gomme di traverso (m/s²) e in giro (rad/s²) */
const SLIDE = 9;
const TWIST = 5;
/** sotto è un contatto, non una botta */
const FELT = 0.06;
/** una volante sta ferma per terra anche se la sfiorano */
const MOST = { slide: 9, spin: 2.6 };

export interface Skid {
  x: number;
  z: number;
  spin: number;
}

/**
 * Una botta entra nella guida: il pezzo nel verso del muso cambia la velocità del volante, il resto è una sbandata.
 * Senza `wheel` (parcheggiata, col freno a mano) è tutto sbandata. Rende quanto è stata forte (m/s)
 */
export function takeKnock(
  s: Skid,
  k: Knock,
  yaw: number,
  wheel: { speed: number; turn: number } | null,
) {
  const hit = Math.hypot(k.x, k.z);
  if (hit < FELT && Math.abs(k.spin) < FELT) return 0;
  const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)];
  const along = wheel ? k.x * fx + k.z * fz : 0;
  if (wheel) wheel.speed += along;
  s.x += k.x - fx * along;
  s.z += k.z - fz * along;
  const l = Math.hypot(s.x, s.z);
  if (l > MOST.slide) ((s.x *= MOST.slide / l), (s.z *= MOST.slide / l));
  s.spin = THREE.MathUtils.clamp(s.spin + k.spin, -MOST.spin, MOST.spin);
  return hit;
}

/** la sbandata si spegne: quanto si è spostata in questo passo */
export function stepSkid(s: Skid, dt: number) {
  const l = Math.hypot(s.x, s.z);
  const out = { x: s.x * dt, z: s.z * dt, yaw: s.spin * dt };
  const k = l > SLIDE * dt ? 1 - (SLIDE * dt) / l : 0;
  s.x *= k;
  s.z *= k;
  s.spin = Math.sign(s.spin) * Math.max(0, Math.abs(s.spin) - TWIST * dt);
  return out;
}
