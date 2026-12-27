import * as THREE from 'three';
import type { FreshenerId } from '@game/shared';
import { assetMesh } from '../../assets';

// Il profumino che pende dallo specchietto: un pendolo vero, mosso da quello che fa la macchina (gas, freno, curve, salite,
// botte, il motore che trema, l'aria dai finestrini). Si calcola nel sistema del mezzo: così va uguale a ogni velocità, per chi
// guida e per chi guarda.

const G = 9.8;
/** dal nodo al baricentro (m) */
const LONG = 0.115;
/** quanto si ferma da solo, e quanto torna dritto se si è girato su se stesso */
const DRAG = 0.9;
const TWIST = { back: 26, drag: 1.6 };
/** più su di così tocca il vetro o il cielo: ci rimbalza (rad) */
const MOST = 1.15;
/** in avanti nel furgone, che ha il parabrezza dritto e vicino */
const MOST_VAN = 0.75;
/** una botta non lo fa girare come un'elica (m/s²) */
const JOLT = 26;
const STEP = 1 / 180;
const DOWN = new THREE.Vector3(0, -1, 0);

/** come si muove il mezzo adesso */
export interface Motion {
  /** in avanti (m/s) */
  speed: number;
  quat: THREE.Quaternion;
  running: boolean;
  /** quanto sono giù i finestrini, 0–1 */
  open: number;
  van: boolean;
}

export class Dangle {
  /** da che parte pende (lungo uno), e quanto corre la punta */
  readonly at = DOWN.clone();
  private readonly vel = new THREE.Vector3();
  twist = 0;
  private spin = 0;
  private speed: number | null = null;
  private readonly was = new THREE.Quaternion();
  private readonly push = new THREE.Vector3();
  private readonly pull = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private time = 0;
  private left = 0;

  /** appena appeso: dondola */
  nudge() {
    this.vel.set(0.8, 0, 4);
    this.spin = 5;
  }

  update(dt: number, m: Motion) {
    if (dt <= 0) return;
    const first = this.speed === null;
    // quanto gira la macchina su se stessa, dal fotogramma prima
    this.turn.copy(this.was).invert().multiply(m.quat);
    if (this.turn.w < 0) this.turn.set(-this.turn.x, -this.turn.y, -this.turn.z, -this.turn.w);
    const rate = first ? 0 : THREE.MathUtils.clamp((2 * this.turn.y) / dt, -4, 4);
    const gain = first ? 0 : THREE.MathUtils.clamp((m.speed - this.speed!) / dt, -JOLT, JOLT);
    this.speed = m.speed;
    this.was.copy(m.quat);
    // resta indietro col gas, va avanti in frenata, in fuori nelle curve
    const k = Math.min(1, dt * 14);
    this.push.x += (-gain - this.push.x) * k;
    this.push.z += (THREE.MathUtils.clamp(rate * m.speed, -JOLT, JOLT) - this.push.z) * k;
    this.left = Math.min(0.1, this.left + dt);
    while (this.left >= STEP) {
      this.left -= STEP;
      this.step(m, rate);
    }
  }

  private step(m: Motion, rate: number) {
    this.time += STEP;
    const { at, vel, pull, time: t } = this;
    pull
      .copy(DOWN)
      .multiplyScalar(G)
      .applyQuaternion(this.turn.copy(m.quat).invert())
      .add(this.push);
    const pace = Math.abs(m.speed);
    // il motore al minimo trema, la strada di più; dai finestrini aperti entra aria a folate
    const shake = m.running ? 0.35 + Math.min(1.5, pace * 0.07) : 0;
    const gust = m.open * Math.min(1, pace / 22) * 5;
    pull.x += Math.sin(t * 31) * shake - gust * (0.4 + 0.6 * Math.sin(t * 2.3 + Math.sin(t * 5.1)));
    pull.z += Math.sin(t * 23 + 1.3) * shake + gust * Math.sin(t * 3.7 + Math.sin(t * 7.9) * 1.4);
    // solo di traverso al laccetto: lungo il laccetto tiene lui
    pull.addScaledVector(at, -pull.dot(at)).divideScalar(LONG);
    vel.addScaledVector(pull, STEP).multiplyScalar(Math.exp(-DRAG * STEP));
    at.addScaledVector(vel, STEP).normalize();
    vel.addScaledVector(at, -vel.dot(at));
    const angle = Math.acos(THREE.MathUtils.clamp(-at.y, -1, 1));
    const side = Math.hypot(at.x, at.z) || 1;
    const most = m.van ? MOST + (MOST_VAN - MOST) * Math.max(0, at.x / side) : MOST;
    if (angle > most) {
      const s = Math.sin(most) / side;
      at.set(at.x * s, -Math.cos(most), at.z * s);
      // rimbalza, e la botta lo fa girare
      const out = pull.set(at.x, 0, at.z).normalize();
      const hit = vel.dot(out);
      if (hit > 0) {
        vel.addScaledVector(out, -1.35 * hit);
        this.spin += (at.z >= 0 ? 1 : -1) * Math.min(6, hit * 0.4);
      }
      vel.addScaledVector(at, -vel.dot(at));
    }
    // il giro su se stesso: resta fermo mentre la macchina volta, poi il laccetto lo riporta
    this.spin +=
      (-this.twist * TWIST.back - this.spin * TWIST.drag - rate * 3 + vel.z * 0.5) * STEP;
    this.spin += gust * Math.sin(t * 4.3) * 6 * STEP;
    this.twist += this.spin * STEP;
  }
}

const about = new THREE.Quaternion();

/** quello che si vede, da attaccare al mezzo dove sta lo specchietto */
export class Freshener {
  readonly root = new THREE.Group();
  private readonly swing = new THREE.Group();
  private readonly dangle = new Dangle();
  private id: FreshenerId | null = null;

  constructor() {
    this.root.add(this.swing);
  }

  set look(id: FreshenerId) {
    if (id === this.id) return;
    if (this.id) this.dangle.nudge();
    this.id = id;
    for (const o of [...this.swing.children]) o.removeFromParent();
    this.swing.add(assetMesh('profumino', { variant: id, tiny: true }).group);
  }

  update(dt: number, m: Motion) {
    const { dangle } = this;
    dangle.update(dt, m);
    this.swing.quaternion
      .setFromUnitVectors(DOWN, dangle.at)
      .multiply(about.setFromAxisAngle(DOWN, Math.PI + dangle.twist));
  }
}
/** sotto lo specchietto, e un filo verso chi siede: la cornice non lo tocca */
export const UNDER_MIRROR = new THREE.Vector3(-0.012, -0.035, 0);
