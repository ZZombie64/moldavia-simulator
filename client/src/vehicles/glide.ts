import { NAVI_SHORE_X, wrapAngle } from '@game/shared';
import * as THREE from 'three';
import type { Probe } from './probe';
import { SIDECAR, ThreeWheels, type SideTune } from './threeWheels';

// La guida di moto col sidecar, furgone e auto da rubare (Phil, 25 dicembre: prima il furgone aveva una guida sua, che
// contro un muro rimbalzava e basta). La velocità è un vettore: il muso gira con lo sterzo e le gomme lo inseguono finché
// tengono, poi si va di traverso. Contro i muri si striscia, sui cordoli si sale, giù dai gradini si vola. Muove solo
// numeri: modelli e suoni stanno in sidecar.ts.

export interface GlideTune {
  /** spinta (m/s²), punta e retro (m/s), freno */
  accel: number;
  top: number;
  reverse: number;
  brake: number;
  /** attrito di rotolamento, e freno motore a gas chiuso a tutta velocità (m/s²) */
  roll: number;
  engine: number;
  /** sterzo da fermi (rad), quanto si stringe con la velocità, quanto è svelto (rad/s) */
  steerMax: number;
  steerFade: number;
  steerRate: number;
  wheelbase: number;
  /** quanta curva regge (m/s²), quanto in fretta le gomme fermano lo scivolare di lato, e col freno a mano */
  corner: number;
  grip: number;
  handGrip: number;
  /** le ruote che tirano, e quanta tenuta si prende il gas a fondo: davanti il muso allarga, dietro scoda */
  pulls: 'davanti' | 'dietro';
  powerLoss: number;
  /** quanto è pronta a girare (1/s) */
  turn: number;
  /** la carrozzetta a destra (threeWheels.ts) */
  side?: SideTune;
  /** il cambio: fino a che velocità arriva ogni marcia (m/s), quanto spinge rispetto ad `accel`, quanto dura la cambiata */
  box?: { to: readonly number[]; push: readonly number[]; shift: number };
  /** gradino che sale da sola (m) */
  step: number;
  gravity: number;
  /** galleggia: il pelo dell'acqua. Niente terreno sotto, e dove l'acqua è bassa non passa */
  floats?: number;
}

const BASE = { step: 0.3, gravity: 13, roll: 0.7 };
/**
 * La moto col sidecar [proposta]: un motore vecchio con tanta coppia sotto, quattro marce, lo sterzo pesante. Quello che fa la
 * carrozzetta sta in threeWheels.ts
 */
export const MOTO: GlideTune = {
  ...BASE,
  accel: 7.2,
  top: 28,
  reverse: 3.5,
  brake: 10,
  engine: 2.2,
  steerMax: 0.62,
  steerFade: 0.055,
  steerRate: 2.7,
  wheelbase: 1.5,
  corner: 11,
  grip: 14,
  handGrip: 3.4,
  pulls: 'dietro',
  powerLoss: 0.4,
  turn: 8,
  side: SIDECAR,
  box: { to: [7, 13, 20, 30], push: [1.3, 1.12, 0.98, 0.9], shift: 0.2 },
};
/** Il furgone [proposta]: pesante, lento a girare, tira dietro; punta e ripresa le cambia il motore rifatto (gangVan.ts) */
export const VAN_TUNE: GlideTune = {
  ...BASE,
  accel: 4,
  top: 18,
  reverse: 4,
  brake: 7.5,
  engine: 1.3,
  steerMax: 0.62,
  steerFade: 0.075,
  steerRate: 2.1,
  wheelbase: 2.9,
  corner: 7,
  grip: 10,
  handGrip: 3,
  pulls: 'dietro',
  powerLoss: 0.25,
  turn: 5.5,
};
/** L'auto della fuga da rubare [proposta]: tira davanti, come quando è della banda */
export const AUTO_TUNE: GlideTune = {
  ...BASE,
  accel: 5.8,
  top: 25.5,
  reverse: 5,
  brake: 10,
  engine: 1.5,
  steerMax: 0.62,
  steerFade: 0.06,
  steerRate: 2.6,
  wheelbase: 2.65,
  corner: 10.5,
  grip: 14,
  handGrip: 3.2,
  pulls: 'davanti',
  powerLoss: 0.28,
  turn: 7.5,
};
/** La barca di lamiera del porto [proposta]: lenta, gira larga e scivola di lato */
export const BOAT_TUNE: GlideTune = {
  ...BASE,
  accel: 2.6,
  top: 7,
  reverse: 2,
  brake: 2.4,
  engine: 0.9,
  steerMax: 0.6,
  steerFade: 0.03,
  steerRate: 1.8,
  wheelbase: 3.2,
  corner: 5,
  grip: 3,
  handGrip: 3,
  pulls: 'dietro',
  powerLoss: 0,
  turn: 2.6,
  floats: -1.2,
};
/** quanta acqua ci vuole sotto la chiglia (m) */
const DRAUGHT = 0.35;
/** una gomma a terra: quanta tenuta e quanta punta restano */
const FLAT = { grip: 0.72, top: 0.8 };

/** cosa è successo in un passo: chi lo guida ne fa suoni e sobbalzi */
export interface GlideEvents {
  /** contro un muro: quanto forte (m/s) */
  hit(speed: number): void;
  /** atterrato da un salto (m/s in giù) */
  land(speed: number): void;
  /** nel lago: riportato dove era all'asciutto */
  rescued(): void;
  /** la ruota del sidecar è ricaduta (m/s) */
  dropped?(speed: number): void;
}

export class Glide {
  yaw: number;
  pitch = 0;
  steer = 0;
  speed = 0;
  /** quanto va di traverso (0–1), se è per aria, freno a mano tirato */
  slip = 0;
  air = false;
  hand = false;
  /** quanto preme di lato e in avanti (m/s²): il corpo ci si corica */
  side = 0;
  push = 0;
  /** gomma a terra, e quanto toglie il carico alla ripresa (0–1) */
  flat = false;
  burden = 0;
  /** la carrozzetta, se ce l'ha */
  readonly third: ThreeWheels | null;
  /** la marcia (0 = la prima), e quanto manca alla fine della cambiata (s) */
  gear = 0;
  private shift = 0;
  private steerAngle = 0;
  private spin = 0;
  private vy = 0;
  private readonly vel = new THREE.Vector3();
  private wet = 0;
  /** il terreno sotto la moto: quanto il mezzo sta più giù di `pos.y`, e metà della differenza fra davanti e dietro */
  private readonly at = { low: 0, tilt: 0 };
  /** l'ultimo punto all'asciutto: chi finisce nel lago si ritrova lì, dalla parte da cui veniva */
  private readonly dry = {
    pos: new THREE.Vector3(),
    yaw: 0,
    next: new THREE.Vector3(),
    nextYaw: 0,
    t: 0,
  };

  constructor(
    readonly pos: THREE.Vector3,
    yaw: number,
    readonly tune: GlideTune,
    /** la scatola solida: mezze misure e centro; mezzo passo */
    private readonly box: {
      half: [number, number, number];
      at: [number, number, number];
      axle: number;
    },
    private readonly probe: Probe,
    private readonly on: GlideEvents,
  ) {
    this.yaw = yaw;
    this.third = tune.side ? new ThreeWheels(tune.side, (v) => on.dropped?.(v)) : null;
    this.stop();
  }

  /** fermo, qui: chi sale parte così */
  stop() {
    this.speed = this.steerAngle = this.steer = this.spin = this.vy = this.wet = this.slip = 0;
    this.side = this.push = this.gear = this.shift = 0;
    this.third?.reset();
    this.vel.set(0, 0, 0);
    this.air = false;
    const { dry } = this;
    for (const p of [dry.pos, dry.next]) p.copy(this.pos);
    dry.yaw = dry.nextYaw = this.yaw;
  }

  get forward() {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  /** quanto spinge adesso rispetto ad `accel`: ogni marcia la sua, e niente mentre si cambia */
  private thrust(dt: number, v: number) {
    const { box } = this.tune;
    if (!box) return 1;
    this.shift = Math.max(0, this.shift - dt);
    if (this.gear < box.to.length - 1 && v > box.to[this.gear]!) {
      this.gear++;
      this.shift = box.shift;
    } else if (this.gear && v < box.to[this.gear - 1]! * 0.82) this.gear--;
    return this.shift ? 0 : box.push[this.gear]!;
  }

  step(
    dt: number,
    { gas, brk, steer, hand }: { gas: number; brk: number; steer: number; hand: boolean },
  ) {
    const { pos, vel, tune: M, box } = this;
    this.hand = hand;
    const f = this.forward;
    const right = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let vf = vel.dot(f);
    let vs = vel.dot(right);
    const v = Math.abs(vf);
    const hold = this.flat ? FLAT.grip : 1;
    const top = M.top * (this.flat ? FLAT.top : 1);
    const max = M.steerMax / (1 + v * M.steerFade);
    // torna dritto un po' più in fretta di quanto gira
    const rate = M.steerRate * (steer ? 1 : 1.5) * dt;
    this.steerAngle += Math.max(-rate, Math.min(rate, steer * max - this.steerAngle));
    this.steer = this.steerAngle / M.steerMax;
    const was = vf;
    const { third } = this;
    const force = this.thrust(dt, v);
    if (!this.air) {
      const heavy = 1 - this.burden;
      const drowned = M.floats === undefined && pos.x > NAVI_SHORE_X && pos.y < -1;
      if (gas > 0 && !hand && !drowned)
        vf +=
          M.accel *
          force *
          heavy *
          gas *
          (vf < 0 ? 1.6 : 1 - Math.pow(Math.max(0, vf) / top, 2)) *
          dt;
      if (brk > 0) {
        if (vf > 0.4) vf = Math.max(0, vf - M.brake * hold * brk * dt);
        else if (!drowned) vf = Math.max(-M.reverse, vf - M.accel * 0.6 * brk * dt);
      }
      const drag =
        M.roll + (gas > 0 ? 0 : M.engine * Math.min(1, v / 12)) + (hand ? M.brake * 0.24 : 0);
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), drag * dt);
      if (drowned) vf *= Math.exp(-3 * dt);
      // in salita si fatica, in discesa si prende velocità (da ferma sta: è in marcia)
      if (v > 0.5 || gas > 0) vf -= 8.5 * Math.sin(this.pitch) * dt;
      // quanto si prende il gas: sotto i 60 all'ora, e a sterzo girato
      const power =
        1 - M.powerLoss * gas * Math.min(1, Math.abs(this.steer) * 1.6) * (v < 16 ? 1 : 0.4);
      const [nose, tail] = M.pulls === 'davanti' ? [power, 1] : [1, power];
      // il muso gira come vuole lo sterzo, finché le gomme tengono; di traverso col freno a mano gira di più
      const turn = (vf * Math.tan(this.steerAngle)) / M.wheelbase;
      const most =
        ((third ? third.corner(turn < 0, M.corner) : M.corner) * hold * nose * (hand ? 1.7 : 1)) /
        Math.max(3, v);
      let want = Math.max(-most, Math.min(most, turn));
      if (third) {
        // a sinistra col gas la coda parte; e gas e freno tirano da parti opposte
        if (turn > 0) want *= 1 + third.tune.tail * gas * Math.min(1, v / 8);
        vf -=
          Math.sign(vf) * Math.min(Math.abs(vf), Math.abs(this.spin * vf) * third.tune.scrub * dt);
        want -= ((vf - was) / Math.max(dt, 1e-3)) * third.tune.drag * Math.min(1, v / 3);
      }
      this.spin += (want - this.spin) * Math.min(1, dt * M.turn);
      // le gomme fermano lo scivolare di lato, fino a quanto tengono
      const drift = vs;
      const bite = Math.min(Math.abs(vs), (hand ? M.handGrip : M.grip * tail) * hold * dt);
      vs -= Math.sign(vs) * bite;
      // uscendo dalla scivolata col gas, un po' di quella velocità torna in avanti: mai più di quanta ce n'era, se no in
      // curva si passa la punta
      if (!hand && gas > 0 && vf > 1)
        vf = Math.min(vf + bite * 0.45 * gas, Math.hypot(vf, drift), Math.max(vf, top * 0.93));
      this.slip = Math.min(1, Math.max(0, (Math.abs(vs) - 0.7) / 4) + (hand && v > 3 ? 0.35 : 0));
    } else {
      this.slip = 0;
      this.spin *= Math.exp(-0.6 * dt);
    }
    const lat = this.spin * vf;
    vel.copy(f).multiplyScalar(vf).addScaledVector(right, vs);
    // i muri: ci si striscia lungo, e si perde solo quello che ci andava contro
    if (third) this.lean(dt, lat);
    const flatten = this.air ? 1 : Math.cos(this.pitch);
    const before = { x: pos.x, z: pos.z, yaw: this.yaw };
    const want = wrapAngle(this.yaw + this.spin * dt);
    vel.multiplyScalar(flatten);
    const turn = { from: this.yaw, to: want, pitch: this.pitch };
    const { yaw, into, blocked } = this.probe.sweep(pos, turn, vel, dt, box);
    vel.divideScalar(flatten);
    this.yaw = yaw;
    if (blocked) this.spin = 0;
    if (into) {
      if (into > 2.5) this.on.hit(into);
      vel.multiplyScalar(1 - Math.min(0.35, into * 0.02));
      // il muso si raddrizza lungo il muro
      const along = wrapAngle(Math.atan2(-vel.z, vel.x) - this.yaw);
      if (Math.abs(along) < 1.2 && vel.length() > 1.5) this.spin += along * Math.min(1, dt * 40);
    }
    this.speed = vel.dot(this.forward);

    const at =
      M.floats === undefined
        ? this.probe.footing(before, pos.x, pos.z, this.yaw, box.axle, pos.y, M.step)
        : this.probe.depth(before, pos.x, pos.z, this.yaw, box.axle, M.floats, DRAUGHT);
    if (!at) {
      // un gradino troppo alto è un muro
      pos.x = before.x;
      pos.z = before.z;
      this.yaw = before.yaw;
      this.spin = 0;
      vel.multiplyScalar(-0.15);
      this.speed = vel.dot(this.forward);
      return;
    }
    const g = Math.max(at.front, at.rear);
    this.at.low = (at.front + at.rear) / 2 - g;
    this.at.tilt = (at.front - at.rear) / 2;
    const fall = this.vy - M.gravity * dt;
    if (pos.y + fall * dt > g + 0.03) {
      // il terreno se ne va da sotto: si vola
      this.air = pos.y - g > 0.12 || this.air;
      this.vy = fall;
      pos.y += this.vy * dt;
    } else {
      if (this.air && this.vy < -2.5) this.on.land(-this.vy);
      this.air = false;
      // la spinta in su di una rampa resta addosso quando finisce; un cordolo non lancia
      const up = (g - pos.y) / Math.max(dt, 1e-3);
      this.vy = Math.max(-4, Math.min(9, this.vy + (up - this.vy) * Math.min(1, dt * 14)));
      if (Math.abs(this.vy) < 0.05) this.vy = 0;
      pos.y = g;
    }
    const slope = this.air
      ? this.pitch * (1 - dt * 0.5)
      : Math.atan2(at.front - at.rear, box.axle * 2);
    this.pitch += (slope - this.pitch) * Math.min(1, dt * 9);
    this.side = this.air ? 0 : lat;
    this.push = this.air ? 0 : (vf - was) / Math.max(dt, 1e-3);
    if (M.floats === undefined) this.shore(dt);
  }

  /** la carrozzetta: il terreno sotto la sua ruota rispetto alla linea fra le due della moto */
  private lean(dt: number, side: number) {
    const { pos, third, box, tune } = this;
    const { x, z } = third!.tune.wheel;
    const [c, s] = [Math.cos(this.yaw), Math.sin(this.yaw)];
    const line = pos.y + this.at.low + (x / box.axle) * this.at.tilt;
    const under = this.probe.groundAt(
      pos.x + c * x + s * z,
      pos.z - s * x + c * z,
      pos.y + tune.step + 0.15,
    );
    // più alto di un cordolo è un muro, e ci pensa la scatola; un vuoto non la tira giù più di tanto
    const up = under - line;
    third!.step(dt, side, this.air || up > tune.step ? 0 : up, this.air);
  }

  /** nel lago il motore si spegne: dopo un attimo ci si ritrova dove si era ancora all'asciutto */
  private shore(dt: number) {
    const { pos, dry } = this;
    if (pos.y < -0.5 && pos.x > NAVI_SHORE_X - 6) {
      this.wet += dt;
      if (this.wet <= 2.2) return;
      pos.copy(dry.pos);
      this.yaw = dry.yaw;
      this.stop();
      this.on.rescued();
      return;
    }
    this.wet = 0;
    dry.t += dt;
    if (this.air || dry.t <= 1.5) return;
    // si tiene quello di prima: l'ultimo può essere già sull'orlo
    dry.t = 0;
    dry.pos.copy(dry.next);
    dry.yaw = dry.nextYaw;
    dry.next.copy(pos);
    dry.nextYaw = this.yaw;
  }
}
