import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import type { PlayerState } from '@game/shared';
import { makePuppetRig } from '../characters/puppet';
import { sitOn, type SeatKind } from '../characters/sit';
import { pad } from '../base/gamepad';
import type { Physics } from '../world/physics';

// Quello che il motorino di Fred e i mezzi del colpo (moto col sidecar, furgone, auto) hanno in comune: i tasti, chi
// si vede seduto sopra, il terreno sotto e i muri davanti. Come si guida ognuno resta nel suo file.

/** i tasti (e il controller) di chi guida: contano solo mentre `on`, cioè in sella e senza menu aperti */
export class RideKeys {
  private readonly held = new Set<string>();
  private readonly stop = new AbortController();
  private active = false;

  constructor(onPress?: (e: KeyboardEvent) => void) {
    const { signal } = this.stop;
    addEventListener(
      'keydown',
      (e) => {
        if (!this.active) return;
        this.held.add(e.code);
        onPress?.(e);
      },
      { signal },
    );
    addEventListener('keyup', (e) => this.held.delete(e.code), { signal });
    addEventListener('blur', () => this.held.clear(), { signal });
  }

  get on() {
    return this.active;
  }
  set on(on: boolean) {
    this.active = on;
    if (!on) this.held.clear();
  }

  /** si sta tenendo premuto uno di questi */
  is(...codes: string[]) {
    return this.active && codes.some((k) => this.held.has(k));
  }

  /** gas e freno da 0 a 1, sterzo da -1 (destra) a 1 (sinistra). `dead`: sotto questo il grilletto non conta */
  drive(dead = 0) {
    if (!this.active) return { gas: 0, brk: 0, steer: 0 };
    const pedal = (trigger: number, ...codes: string[]) =>
      Math.max(this.is(...codes) ? 1 : 0, trigger > dead ? trigger : 0);
    const l = this.is('KeyA', 'ArrowLeft');
    const r = this.is('KeyD', 'ArrowRight');
    return {
      gas: pedal(pad.gas, 'KeyW', 'ArrowUp'),
      brk: pedal(pad.brake, 'KeyS', 'ArrowDown'),
      steer: l || r ? (l ? 1 : 0) - (r ? 1 : 0) : -pad.move.x,
    };
  }

  dispose() {
    this.stop.abort();
  }
}

/** il pupazzo di chi guida, per gli altri: chi guida è la videocamera e si vede solo con la visuale da fuori */
export class SeatedRider {
  private puppet: THREE.Object3D | null = null;
  private look: string | undefined;
  private self = false;
  private players: PlayerState[] = [];
  private rider: string | null = null;
  private selfId = '';

  /** `seat`: dove si attacca · `dx`: quanto più avanti del suo zero · `dz`: quanto più a destra */
  constructor(
    private readonly seat: THREE.Object3D,
    private readonly pose: SeatKind,
    private readonly dx = 0,
    private readonly dz = 0,
  ) {}

  /** visuale da fuori (V): mi vedo seduto anche io */
  set showSelf(on: boolean) {
    this.self = on;
    this.dress();
  }

  update(rider: string | null, selfId: string, players: PlayerState[]) {
    this.rider = rider;
    this.selfId = selfId;
    this.players = players;
    this.dress();
  }

  private dress() {
    const { rider } = this;
    const p =
      rider && (rider !== this.selfId || this.self)
        ? this.players.find((x) => x.id === rider)
        : undefined;
    const look = p ? `${p.role}:${JSON.stringify(p.outfit ?? null)}` : undefined;
    if (look === this.look) return;
    this.look = look;
    this.remove();
    if (!p) return;
    const rig = makePuppetRig(p.role ?? null, true, p.outfit);
    sitOn(rig, this.pose);
    rig.group.position.x += this.dx;
    rig.group.position.z += this.dz;
    this.seat.add(rig.group);
    this.puppet = rig.group;
  }

  remove() {
    this.puppet?.removeFromParent();
    this.puppet = null;
  }
}

/** cosa c'è attorno a un mezzo: il terreno sotto e i muri davanti */
export function createProbe(
  phys: Physics,
  collider: RAPIER.Collider,
  heightAt: (x: number, z: number) => number,
) {
  const tmp = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  /** quota del terreno sotto un punto (marciapiedi e scale compresi), cercata da `from` in giù */
  const groundAt = (x: number, z: number, from: number) => {
    tmp.set(x, from, z);
    const max = 3;
    const toi = phys.ray(tmp, down, max, collider);
    return toi < max ? from - toi : heightAt(x, z);
  };
  /**
   * C'è un muro lungo lo spostamento `d`? `reach`: quanto sporge il muso · `heights`: a che altezze si guarda ·
   * `sides`: da quali punti di fianco (+ a destra del mezzo girato verso `yaw`)
   */
  const blockedAhead = (
    pos: THREE.Vector3,
    yaw: number,
    d: THREE.Vector3,
    reach: number,
    heights: readonly number[],
    sides: readonly number[] = [0],
  ) => {
    const len = d.length();
    if (len < 1e-4) return false;
    const dir = d.clone().divideScalar(len);
    const side = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    for (const off of sides)
      for (const h of heights) {
        tmp.set(pos.x, pos.y + h, pos.z).addScaledVector(side, off);
        if (phys.ray(tmp, dir, len + reach, collider) < len + reach) return true;
      }
    return false;
  };
  /** dove scendere: il primo lato libero (verso, e quanto lontano), se no in piedi sul mezzo */
  const exitSpot = (
    pos: THREE.Vector3,
    sides: readonly (readonly [THREE.Vector3, number])[],
    blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean,
  ) => {
    const from = pos.clone().setY(pos.y + 0.9);
    for (const [dir, far] of sides) {
      const to = from.clone().addScaledVector(dir, far);
      if (!blocked(from, to)) return to.setY(groundAt(to.x, to.z, pos.y + 1.2));
    }
    return pos.clone().setY(pos.y + 1);
  };
  return { groundAt, blockedAhead, exitSpot };
}
