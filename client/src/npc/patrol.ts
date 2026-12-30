import * as THREE from 'three';
import { hashSeed, mulberry32, wrapAngle } from '@game/shared';
import type { ApartmentInfo } from '../world/apartments/apartment';

// Il giro per casa di chi non dorme. È una funzione del tempo della notte: ogni client calcola da sé
// dove si trova l'abitante e tutti vedono la stessa cosa, senza messaggi in rete.
// Cammina lungo `apt.route`, si ferma in qualche punto a guardarsi attorno, poi si volta e riparte.

interface Leg {
  t0: number;
  t1: number;
  a: THREE.Vector3;
  b: THREE.Vector3;
  yaw0: number;
  yaw1: number;
  /** ampiezza con cui gira la testa da fermo (rad) */
  sweep: number;
}
export interface PatrolPose {
  pos: THREE.Vector3;
  yaw: number;
}
export type Patrol = (clock: number) => PatrolPose;

const TURN = 2.0; // rad/s
/** yaw di chi guarda da a verso b (davanti = -z, come il giocatore) */
export const yawTo = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(-(b.x - a.x), -(b.z - a.z));

/** `who`: chi è, se in quella casa girano in due (se no farebbero lo stesso giro, uno dentro l'altro) */
export function createPatrol(
  apt: ApartmentInfo,
  lootSeed: number,
  speed: number,
  who = '',
): Patrol {
  const rnd = mulberry32(hashSeed(lootSeed, `${apt.id}/giro${who}`));
  rnd();
  const pts = apt.loop ? apt.route : [...apt.route, ...apt.route.slice(1, -1).reverse()];
  const n = pts.length;
  const legs: Leg[] = [];
  let t = 0;
  let yaw = yawTo(pts[n - 1]!, pts[0]!);
  const add = (time: number, a: THREE.Vector3, b: THREE.Vector3, yaw1: number, sweep = 0) => {
    legs.push({ t0: t, t1: t + time, a, b, yaw0: yaw, yaw1, sweep });
    t += time;
    yaw = yaw1;
  };
  // agli estremi del giro ci si ferma sempre, negli altri punti ogni tanto
  const ends = apt.loop ? [0, Math.floor(n / 2)] : [0, apt.route.length - 1];
  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    const q = pts[(i + 1) % n]!;
    if (ends.includes(i) || rnd() < 0.22) add(2.6 + rnd() * 2.4, p, p, yaw, 0.9);
    const next = yawTo(p, q);
    add(Math.max(0.12, Math.abs(wrapAngle(next - yaw)) / TURN), p, p, next);
    add(p.distanceTo(q) / speed, p, q, next);
  }
  const total = t;
  const offset = rnd() * total;
  const out: PatrolPose = { pos: new THREE.Vector3(), yaw: 0 };
  return (clock) => {
    const now = (((clock + offset) % total) + total) % total;
    const leg = legs.find((l) => now < l.t1) ?? legs[legs.length - 1]!;
    const k = (now - leg.t0) / (leg.t1 - leg.t0);
    out.pos.lerpVectors(leg.a, leg.b, k);
    out.yaw = leg.yaw0 + wrapAngle(leg.yaw1 - leg.yaw0) * k + Math.sin(k * Math.PI * 2) * leg.sweep;
    return out;
  };
}
