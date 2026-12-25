import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Physics } from '../../world/physics';

// Le quattro ruote della macchina: molla, tampone, ammortizzatore e gomma, fatti qui (Phil, 25 dicembre). Prima era il
// veicolo di Rapier, e coi pezzi al massimo la macchina si piantava o girava su sé stessa: le molle avevano 5 cm di corsa e
// poi niente, e la pancia finiva a terra; ogni ruota guardava giù con un raggio solo, che trovava anche la roba nel baule;
// i freni tiravano di più a chi aveva più fotogrammi al secondo.

/** da quanto sopra l'attacco si guarda giù (m): un gradino alto come la ruota resta fuori, non dentro */
const HEAD = 0.2;
/** la ruota è tonda: si guarda sotto il mozzo e un po' avanti e indietro (parti del raggio), così un cordolo la alza piano */
const ARC = [0, 0.7, -0.7];
/** il tampone di gomma: da che lunghezza della molla lavora (m), quanto è duro e quanto smorza (per kg) */
const STOP = { at: 0.1, k: 70, damp: 5 };
/** più su di così la ruota non va (m) */
const SHORTEST = 0.02;
/** la molla non spinge mai più di tante volte il peso che porta da ferma: un cordolo preso forte non la lancia */
const HARDEST = 3;
/** e la gomma non tiene mai come se portasse più di tante volte il suo peso */
const HEAVIEST = 1.7;
/** più ripido di così è un muro, non strada (coseno) */
const STEEP = 0.45;
/** a che angolo di deriva la gomma tiene di più (rad): prima cresce, dopo molla piano invece di staccarsi */
const PEAK = 0.13;
/** quanta della tenuta si possono prendere motore e freni: il resto serve sempre a curvare */
const DRIVE_SHARE = 0.84;
const BRAKE_SHARE = 0.9;
/** e di lato una ruota che gira tiene sempre almeno così (parti della tenuta): il gas allarga, non fa girare a trottola */
const SIDE_LEAST = 0.86;
/** quanto più su della strada spingono le gomme (parti dell'altezza del baricentro): decide rollio e beccheggio */
const LIFT = { side: 0.62, long: 0.45 };

export interface Wheel {
  /** l'attacco sulla scocca, e se è davanti */
  at: THREE.Vector3;
  front: boolean;
  radius: number;
  /** molla scarica (m), rigidezza e ammortizzatore, in giù e in su (per kg di macchina) */
  rest: number;
  stiff: number;
  bump: number;
  rebound: number;
  /** quello che chiede chi guida: sterzo (rad), motore e freno (N), ruota bloccata */
  steer: number;
  drive: number;
  brake: number;
  locked: boolean;
  /** quanto tiene (μ), e quanto è pronta di lato (0–1) */
  grip: number;
  bite: number;
  /** com'è adesso: lunghezza della molla, se tocca, quanto è girata, quanto peso porta (N) */
  len: number;
  touching: boolean;
  spin: number;
  load: number;
}

/** quanto tiene la gomma alla deriva `x` (1 = la migliore): sale in fretta, poi molla fino all'85% */
const curve = (x: number) => (x < 1 ? x * (1.5 - 0.5 * x * x) : 0.85 + 0.15 / (1 + (x - 1) * 1.5));

export class Wheels {
  readonly list: Wheel[] = [];
  private readonly ray: RAPIER.Ray;
  private readonly up = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private readonly right = new THREE.Vector3();

  constructor(
    private readonly phys: Physics,
    private readonly body: RAPIER.RigidBody,
  ) {
    this.ray = new phys.RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  }

  add(w: Pick<Wheel, 'at' | 'front' | 'radius' | 'rest'>) {
    this.list.push({
      ...w,
      stiff: 9,
      bump: 1,
      rebound: 1,
      steer: 0,
      drive: 0,
      brake: 0,
      locked: false,
      grip: 1,
      bite: 1,
      len: w.rest,
      touching: false,
      spin: 0,
      load: 0,
    });
  }

  /** velocità in avanti (m/s, negativa in retromarcia) */
  get speed() {
    const v = this.body.linvel();
    const r = this.body.rotation();
    this.ahead.set(1, 0, 0).applyQuaternion(r as THREE.Quaternion);
    return v.x * this.ahead.x + v.y * this.ahead.y + v.z * this.ahead.z;
  }

  /** su cosa si guida: strada, muri, tetti d'auto. Non la gente, né la roba che rotola o sta nel baule */
  private readonly solid = (c: RAPIER.Collider) => {
    const b = c.parent();
    if (b?.isDynamic()) return false;
    const { ShapeType } = this.phys.RAPIER;
    const kind = c.shapeType();
    return kind !== ShapeType.Capsule && kind !== ShapeType.Ball;
  };

  /** quanto è lunga la molla con la ruota appoggiata a quello che ha sotto; null se non tocca niente */
  private reach(w: Wheel, hook: THREE.Vector3, along: THREE.Vector3, n: THREE.Vector3) {
    const { up, ray } = this;
    const max = HEAD + w.rest + w.radius;
    let best: number | null = null;
    for (const k of ARC) {
      const dx = k * w.radius;
      const drop = Math.sqrt(w.radius * w.radius - dx * dx);
      ray.origin = {
        x: hook.x + up.x * HEAD + along.x * dx,
        y: hook.y + up.y * HEAD + along.y * dx,
        z: hook.z + up.z * HEAD + along.z * dx,
      };
      ray.dir = { x: -up.x, y: -up.y, z: -up.z };
      const hit = this.phys.world.castRayAndGetNormal(
        ray,
        max,
        true,
        this.phys.RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        0xffff_ffef,
        undefined,
        this.body,
        this.solid,
      );
      // da dentro a qualcosa (un muro accanto alla ruota) non è terra
      if (!hit || hit.timeOfImpact < 1e-3) continue;
      const m = hit.normal;
      if (m.x * up.x + m.y * up.y + m.z * up.z < STEEP) continue;
      const len = hit.timeOfImpact - drop - HEAD;
      // un gradino davanti o dietro più alto di quanto la ruota sale: ci pensa la scocca
      if (k && len < SHORTEST) continue;
      if (best !== null && len >= best) continue;
      best = len;
      n.set(m.x, m.y, m.z);
    }
    return best === null || best > w.rest ? null : Math.max(SHORTEST, best);
  }

  /** un passo: le molle reggono la scocca, le gomme la muovono */
  step(dt: number) {
    const { body, up, ahead, right } = this;
    const mass = body.mass();
    // appena fatta non pesa ancora: Rapier la pesa al primo passo
    if (!(mass > 0)) return;
    const rot = body.rotation() as THREE.Quaternion;
    const p = body.translation();
    const com = new THREE.Vector3().copy(body.worldCom() as THREE.Vector3);
    const lin = new THREE.Vector3().copy(body.linvel() as THREE.Vector3);
    const ang = new THREE.Vector3().copy(body.angvel() as THREE.Vector3);
    up.set(0, 1, 0).applyQuaternion(rot);
    ahead.set(1, 0, 0).applyQuaternion(rot);
    right.set(0, 0, 1).applyQuaternion(rot);
    const still = (mass * 9.81) / 4;
    const arm = new THREE.Vector3();
    /** quanto va un punto della scocca */
    const velAt = (at: THREE.Vector3, out: THREE.Vector3) =>
      out.copy(ang).cross(arm.copy(at).sub(com)).add(lin);
    // tutte le forze si contano su come va adesso, poi si danno insieme
    const pushes: [THREE.Vector3, THREE.Vector3][] = [];
    for (const w of this.list) {
      const hook = w.at
        .clone()
        .applyQuaternion(rot)
        .add(p as THREE.Vector3);
      const along = ahead
        .clone()
        .multiplyScalar(Math.cos(w.steer))
        .addScaledVector(right, -Math.sin(w.steer));
      const n = new THREE.Vector3();
      const len = this.reach(w, hook, along, n);
      w.touching = len !== null;
      if (len === null) {
        // per aria la ruota scende piano fino in fondo, e continua a girare
        w.len += (w.rest - w.len) * Math.min(1, dt * 12);
        w.load = 0;
        if (!w.locked) w.spin += (this.speed / w.radius) * dt;
        continue;
      }
      w.len = len;
      const v = velAt(hook, new THREE.Vector3());
      // sullo spigolo di un cordolo si spinge dritto in su, non all'indietro
      if (n.dot(up) < 0.85) n.copy(up);
      const down = -v.dot(n);
      let f = w.stiff * (w.rest - len) + (down > 0 ? w.bump : w.rebound) * down;
      if (len < STOP.at) f += STOP.k * (STOP.at - len) + STOP.damp * Math.max(0, down);
      f = Math.max(0, Math.min(HARDEST * still, f * mass));
      w.load = f;
      pushes.push([n.clone().multiplyScalar(f * dt), hook]);

      // ---- la gomma, sul piano della strada
      const fwd = along.addScaledVector(n, -along.dot(n)).normalize();
      const side = fwd.clone().cross(n).normalize();
      const foot = hook.clone().addScaledVector(up, -(len + w.radius));
      velAt(foot, v);
      const vx = v.dot(fwd);
      const vy = v.dot(side);
      const carried = Math.min(f, HEAVIEST * still);
      const hold = w.grip * carried;
      // quanta macchina muove questa ruota: più di così in un passo la farebbe tremare
      const share = carried / 9.81;
      const stop = (s: number) => (Math.abs(s) * share * 0.6) / dt;
      let fx = Math.max(-DRIVE_SHARE * hold, Math.min(DRIVE_SHARE * hold, w.drive));
      if (w.brake > 0) {
        const most = w.locked ? hold : BRAKE_SHARE * hold;
        fx -= Math.sign(vx) * Math.min(w.brake, most, stop(vx));
      }
      const room = Math.max(
        w.locked ? 0 : SIDE_LEAST * hold,
        Math.sqrt(Math.max(0, hold * hold - fx * fx)),
      );
      const drift = Math.abs(Math.atan2(vy, Math.max(Math.abs(vx), 2.5)));
      const fy = -Math.sign(vy) * Math.min(room * curve((drift / PEAK) * w.bite), stop(vy));
      const h = arm.copy(com).sub(foot).dot(up);
      pushes.push([
        fwd.clone().multiplyScalar(fx * dt),
        foot.clone().addScaledVector(up, h * LIFT.long),
      ]);
      pushes.push([side.multiplyScalar(fy * dt), foot.addScaledVector(up, h * LIFT.side)]);
      if (!w.locked) w.spin += (vx / w.radius) * dt;
    }
    for (const [push, at] of pushes) body.applyImpulseAtPoint(push, at, true);
  }
}
