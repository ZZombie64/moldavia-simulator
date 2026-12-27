import * as THREE from 'three';
import type { GroceryId } from '@game/shared';
import type { Seated } from './sit';
import { startSnack, type Munch, type Snacking } from './snack';

// Le mani di chi sta seduto su un mezzo: girano col volante (o col manubrio) e ogni tanto lo lasciano per toccare
// qualcosa: cambio, radio, manovella, freno a mano, clacson, la bocca. Vale per tutti: per sé in prima persona e per
// chi guarda da fuori.

/** dove va una mano: un punto del mezzo che può muoversi (nel mondo) */
export type Spot = () => THREE.Vector3;
/** 0 sinistra, 1 destra */
export type Side = 0 | 1;

/** quanto può scivolare via la mano dal suo posto sul volante prima di riprenderlo più in là (m) */
const SLIP = 0.19;
const smooth = (k: number) => k * k * (3 - 2 * k);

interface Hand {
  /** dove tiene il volante, nel suo sistema */
  grip: THREE.Vector3 | null;
  /** cosa sta toccando invece del volante, e per quanto ancora (s) */
  touch: { key: string; at: Spot; left: number } | null;
  /** il passaggio da un posto all'altro: da dove, quanto dura, a che punto è */
  from: THREE.Vector3;
  time: number;
  k: number;
  pos: THREE.Vector3;
}

export class DriverHands {
  private readonly hands: [Hand, Hand];
  private readonly inv = new THREE.Matrix4();
  private readonly at = new THREE.Vector3();
  /** quello che sta mangiando o bevendo, con una mano sola */
  private snack: Snacking | null = null;
  private own = false;

  /**
   * `frame`: il mezzo, nel sistema di sit.ts · `wheel`: volante o manubrio (a riposo non è girato), null per i passeggeri
   * · `bar`: è un manubrio, le mani non lo lasciano mai
   */
  constructor(
    private readonly seat: Seated,
    private readonly frame: THREE.Object3D,
    private readonly wheel: THREE.Object3D | null,
    private readonly bar = false,
  ) {
    const hand = (i: Side): Hand => ({
      grip: null,
      touch: null,
      from: new THREE.Vector3(),
      time: 1,
      k: 1,
      pos: seat.rest[i].clone(),
    });
    this.hands = [hand(0), hand(1)];
  }

  /** la mano va lì e ci resta `secs`, poi torna. Richiamato di continuo con la stessa chiave, ci resta */
  touch(side: Side, key: string, at: Spot, secs = 0.25) {
    const h = this.hands[side];
    if (h.touch?.key === key) {
      h.touch.left = Math.max(h.touch.left, secs);
      return;
    }
    this.go(h, 0.16);
    h.touch = { key, at, left: secs + h.time };
  }

  /** la mano alla bocca: la sigaretta, o un boccone */
  toMouth(side: Side, own: boolean, what?: GroceryId, munch: Munch = () => {}) {
    if (!what) return this.touch(side, 'bocca', () => this.seat.mouth(own), 0.45);
    this.snack?.drop();
    const snack = (this.snack = startSnack(what, munch));
    this.own = own;
    this.seat.give(side, snack.main);
    this.hands[side].touch = null;
    // fra un morso e l'altro la mano scende un po'; vista da sé sta più avanti, se no resta sotto agli occhi
    const ahead = new THREE.Vector3();
    this.touch(
      side,
      'spesa',
      () => {
        const p = this.seat.mouth();
        const k = 1 - snack.near();
        if (!own) return p.setY(p.y - k * 0.12);
        ahead.set(0.09 + k * 0.16, -0.13 - k * 0.04, side ? 0.07 : -0.07);
        const far = ahead.length();
        return p.addScaledVector(ahead.transformDirection(this.frame.matrixWorld), far);
      },
      snack.secs - 0.3,
    );
  }

  /** la mano parte da dov'è verso un posto nuovo */
  private go(h: Hand, time: number) {
    h.from.copy(h.pos);
    h.time = time;
    h.k = 0;
  }

  /** dove sta il posto di riposo sul volante girato com'è adesso, o sulle ginocchia */
  private hold(h: Hand, side: Side, out: THREE.Vector3) {
    const { wheel, frame } = this;
    const rest = this.seat.rest[side];
    if (!wheel) return out.copy(rest);
    const spot = () => out.copy(rest).applyMatrix4(frame.matrixWorld);
    if (!h.grip) {
      // com'era a riposo: il volante dritto è solo spostato rispetto a chi lo porta
      h.grip = wheel.parent!.worldToLocal(spot()).sub(wheel.position).clone();
    }
    out.copy(h.grip).applyMatrix4(wheel.matrixWorld).applyMatrix4(this.inv);
    const other = this.hands[side ? 0 : 1];
    if (!this.bar && h.k >= 1 && other.k >= 1 && out.distanceTo(rest) > SLIP) {
      h.grip.copy(wheel.worldToLocal(spot()));
      this.go(h, 0.2);
      out.copy(rest);
    }
    return out;
  }

  /** `squeeze`: quanto ogni mano tira a sé la leva sul manubrio (0–1) · `twist`: il gas, che abbassa il polso destro */
  update(dt: number, squeeze: readonly [number, number] = [0, 0], twist = 0) {
    this.frame.updateWorldMatrix(true, false);
    this.wheel?.updateWorldMatrix(true, false);
    this.inv.copy(this.frame.matrixWorld).invert();
    if (this.snack?.tick(dt, this.own ? undefined : this.seat.mouth().toArray())) {
      this.snack.drop();
      this.snack = null;
    }
    for (const side of [0, 1] as const) {
      const h = this.hands[side];
      if (h.touch && (h.touch.left -= dt) <= 0) {
        h.touch = null;
        this.go(h, 0.2);
      }
      const at = h.touch
        ? this.at.copy(h.touch.at()).applyMatrix4(this.inv)
        : this.hold(h, side, this.at);
      if (!h.touch) {
        at.x -= squeeze[side] * 0.03;
        if (side) {
          at.x -= twist * 0.015;
          at.y -= twist * 0.03;
        }
      }
      if (h.k < 1) {
        h.k = Math.min(1, h.k + dt / h.time);
        // staccandosi viene un po' verso chi guida, così non passa attraverso il volante
        const off = Math.sin(h.k * Math.PI) * 0.045;
        at.lerpVectors(h.from, at, smooth(h.k));
        at.x -= off;
        at.y += off * 0.5;
      }
      h.pos.copy(at);
    }
    this.seat.hands(this.hands[0].pos, this.hands[1].pos);
  }
}

/** un punto di un pezzo che si muove, dal suo ingombro: la cima della leva, il pomello della manovella, un tasto */
export function spotOn(
  o: THREE.Object3D,
  pick: (box: THREE.Box3, mid: THREE.Vector3) => THREE.Vector3,
): Spot {
  let local: THREE.Vector3 | null = null;
  const out = new THREE.Vector3();
  return () => {
    o.updateWorldMatrix(true, true);
    if (!local) {
      const box = new THREE.Box3();
      const one = new THREE.Box3();
      const inv = o.matrixWorld.clone().invert();
      o.traverse((c) => {
        if (!(c instanceof THREE.Mesh)) return;
        c.geometry.computeBoundingBox();
        box.union(
          one.copy(c.geometry.boundingBox!).applyMatrix4(inv.clone().multiply(c.matrixWorld)),
        );
      });
      local = pick(box, box.getCenter(new THREE.Vector3()));
    }
    return out.copy(local).applyMatrix4(o.matrixWorld);
  };
}
