import * as THREE from 'three';
import type { RGB } from '../render/clay';
import type { Smoke } from '../render/smoke';
import type { Wreck } from './wreck';

// Quello che un mezzo si lascia dietro: il fumo della marmitta, la polvere delle ruote sullo sterrato e sul prato, la
// gomma bruciata quando va di traverso. Si ricava da dove sta e da come va, uguale per chi guida e per chi guarda.

const EXHAUST: RGB = [0.5, 0.5, 0.53];
const OILY: RGB = [0.5, 0.55, 0.66];
const DUST: RGB = [0.72, 0.62, 0.47];
const RUBBER: RGB = [0.8, 0.8, 0.8];

export interface Ride {
  pos: THREE.Vector3;
  /** da che parte guarda (rad), o come sta girata */
  turn: number | THREE.Quaternion;
  /** motore acceso, e quanto è su di giri (0–1) */
  on: boolean;
  revs: number;
  /** dove sta la bocca della marmitta e dove toccano le ruote dietro, nelle sue coordinate (davanti = +x) */
  pipe: [number, number, number];
  wheels: [number, number, number][];
  /** quanto strisciano le gomme, se il mezzo lo sa (freno a mano) */
  slip?: number;
  /** gomme a terra: va sui cerchi, e la gomma si sbriciola */
  flat?: boolean;
  /** miscela: fumo azzurro e di più */
  oily?: boolean;
}

const p = new THREE.Vector3();
const fwd = new THREE.Vector3();
const quat = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function createWake(d: {
  smoke: Smoke;
  wreck: Wreck;
  heightAt(x: number, z: number): number;
  ground(x: number, z: number): 'terra' | 'duro';
  /** il pelo dell'acqua, dove ce n'è */
  water(x: number, z: number): number | null;
}) {
  /** per ogni mezzo: fra quanto il prossimo sbuffo della marmitta e delle ruote, dov'era e a che velocità va */
  const known = new Map<
    string,
    { pipe: number; wheel: number; last: THREE.Vector3; vel: THREE.Vector3 }
  >();
  let hazeIn = 0;
  return {
    /** ogni fotogramma, un mezzo */
    ride(id: string, dt: number, r: Ride) {
      const n = known.get(id) ?? {
        pipe: 0,
        wheel: 0,
        last: r.pos.clone(),
        vel: new THREE.Vector3(),
      };
      known.set(id, n);
      const { vel } = n;
      // la posizione degli altri arriva a scatti: la velocità si ammorbidisce; un salto è un teletrasporto
      p.subVectors(r.pos, n.last).divideScalar(dt);
      n.last.copy(r.pos);
      if (p.lengthSq() < 60 * 60) vel.lerp(p, Math.min(1, dt * 8));
      const speed = Math.hypot(vel.x, vel.z);
      if (!r.on && speed < 2.5) return;
      if (typeof r.turn === 'number') quat.setFromAxisAngle(UP, r.turn);
      else quat.copy(r.turn);
      fwd.set(1, 0, 0).applyQuaternion(quat);
      if (r.on && (n.pipe -= dt) <= 0) {
        // al minimo tossisce, tirando soffia; in corsa se lo porta via l'aria
        const fast = Math.min(1, speed / 12);
        n.pipe = THREE.MathUtils.lerp(rand(0.1, 0.18) - r.revs * 0.05, 0.055, fast);
        p.set(...r.pipe)
          .applyQuaternion(quat)
          .add(r.pos);
        d.smoke.puff(p, {
          from: 0.12 + 0.22 * fast,
          to: rand(0.6, 0.9) + r.revs * 0.4,
          life: rand(1.2, 2),
          vel: new THREE.Vector3()
            .copy(fwd)
            .multiplyScalar(-0.8 - r.revs * 1.6)
            .addScaledVector(vel, 0.35)
            .add(new THREE.Vector3(rand(-0.15, 0.15), rand(0, 0.12), rand(-0.15, 0.15))),
          color: r.oily ? OILY : EXHAUST,
          thick: ((r.oily ? 0.55 : 0.5) + r.revs * 0.15) * (1 - 0.45 * fast),
          lift: 0.12,
          floor: d.heightAt(p.x, p.z),
        });
      }
      if (speed < 2.5) return;
      const side = Math.abs(-fwd.z * vel.x + fwd.x * vel.z);
      const soft = d.ground(r.pos.x, r.pos.z) === 'terra';
      const skid = side > 1.8 || (r.slip ?? 0) > 0.3;
      const wet = d.water(r.pos.x, r.pos.z);
      const wading = wet !== null && r.pos.y - 0.5 < wet;
      // le strisciate vanno a ogni fotogramma, se no in curva fanno gli angoli
      if (!soft && !wading && (skid || r.flat))
        r.wheels.forEach((w, i) => {
          p.set(...w)
            .applyQuaternion(quat)
            .add(r.pos);
          const y = d.heightAt(p.x, p.z);
          if (p.y - y < 0.5 && p.y - y > -1) d.wreck.mark(`${id}${i}`, p);
        });
      if ((n.wheel -= dt) > 0) return;
      if (wading) {
        n.wheel = 0.09;
        for (const w of r.wheels) {
          p.set(...w)
            .applyQuaternion(quat)
            .add(r.pos);
          d.wreck.splash(p.x, wet, p.z, Math.min(1, speed / 14), vel);
        }
        return;
      }
      if (!soft && !skid && !r.flat) return void (n.wheel = 0.08);
      // la polvere è tanta quanto si corre; di traverso anche di più
      const k = Math.min(1, (speed - 2) / 12 + (skid ? 0.35 : 0));
      n.wheel = 0.09 - 0.045 * k;
      for (const w of r.wheels) {
        p.set(...w)
          .applyQuaternion(quat)
          .add(r.pos);
        const floor = d.heightAt(p.x, p.z);
        // sospesa per aria, o giù dal ponte
        if (p.y - floor > 0.6 || p.y - floor < -1) continue;
        d.smoke.puff(p.setY(floor + 0.12), {
          from: soft ? 0.45 : 0.3,
          to: soft ? 1.3 + 1.7 * k : 1 + 1.1 * k,
          life: soft ? rand(1.4, 2.6) : rand(1, 1.8),
          vel: new THREE.Vector3(
            rand(-0.5, 0.5),
            rand(0.35, 0.9) * k,
            rand(-0.5, 0.5),
          ).addScaledVector(vel, 0.22),
          color: soft ? DUST : RUBBER,
          thick: soft ? 0.3 + 0.3 * k : skid ? 0.6 : 0.3,
          lift: soft ? -0.12 : 0.1,
          drag: 1.9,
          floor,
          flat: 0.72,
        });
      }
    },
    /** l'abitacolo pieno di fumo di sigaretta, visto da fuori (k: quanto): da fermi ristagna, in corsa resta indietro */
    cabin(dt: number, k: number, pos: THREE.Vector3, turn: THREE.Quaternion) {
      if ((hazeIn -= dt) > 0) return;
      hazeIn = 0.3 - 0.15 * k;
      p.set(rand(-0.75, 0.55), rand(0.3, 0.55), rand(-0.4, 0.4)).applyQuaternion(turn).add(pos);
      d.smoke.puff(p, {
        from: 0.3,
        to: 0.62,
        life: rand(1.3, 2),
        vel: new THREE.Vector3(rand(-0.05, 0.05), 0.02, rand(-0.05, 0.05)),
        color: EXHAUST,
        thick: 0.25 + 0.3 * k,
        lift: 0,
        flat: 0.8,
      });
    },
    /** un passo di corsa sulla terra, o chi atterra da un salto (k: quanto forte) */
    step(at: THREE.Vector3, k = 0.4) {
      const wet = d.water(at.x, at.z);
      if (wet !== null && at.y < wet) return d.wreck.splash(at.x, wet, at.z, k > 0.8 ? 0.6 : 0.25);
      if (d.ground(at.x, at.z) !== 'terra') return;
      const n = k > 0.8 ? 6 : 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand(0, 1);
        d.smoke.puff(p.copy(at).setY(at.y + 0.05), {
          from: 0.16,
          to: 0.5 + 0.6 * k,
          life: rand(0.8, 1.2) + k * 0.5,
          vel: new THREE.Vector3(Math.cos(a) * k, 0.25, Math.sin(a) * k),
          color: DUST,
          thick: 0.55,
          lift: -0.05,
          floor: at.y,
          flat: 0.7,
        });
      }
    },
  };
}

export type Wake = ReturnType<typeof createWake>;
