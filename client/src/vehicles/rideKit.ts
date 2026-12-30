import * as THREE from 'three';
import type { GroceryId, PlayerState } from '@game/shared';
import { sfx } from '../audio/sfx';
import { makePuppetRig } from '../characters/puppet';
import { DriverHands, type Spot } from '../characters/driverHands';
import { sitOn, type Seated, type SeatKind } from '../characters/sit';
import { pad } from '../base/gamepad';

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

/** quello che fa chi guida, da 0 a 1 */
export interface Pedals {
  gas: number;
  brake: number;
  /** la marcia di adesso: quando cambia si vede cambiare */
  gear: number;
}

/** il pupazzo di chi guida: gli altri lo vedono intero, lui da dentro senza la testa (è la videocamera) */
export class SeatedRider {
  private puppet: THREE.Object3D | null = null;
  private seated: Seated | null = null;
  private hands: DriverHands | null = null;
  private gear = 0;
  /** la cambiata: quanto manca (s) */
  private shift = 0;
  private readonly bite = { gas: 0, brake: 0 };
  private look: string | undefined;
  private self = false;
  private players: PlayerState[] = [];
  private rider: string | null = null;
  private selfId = '';

  /**
   * `seat`: dove si attacca · `dx`: quanto più avanti del suo zero · `dz`: quanto più a destra · `wheel`: volante o
   * manubrio (niente: è un passeggero) · `lever`: la leva del cambio, se ce l'ha
   */
  constructor(
    private readonly seat: THREE.Object3D,
    private readonly pose: SeatKind,
    private readonly dx = 0,
    private readonly dz = 0,
    private readonly wheel: THREE.Object3D | null = null,
    private readonly lever: Spot | null = null,
    /** il posto, su un mezzo che ne ha più d'uno (la barca) */
    private readonly at = 0,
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
    const p = rider ? this.players.find((x) => x.id === rider) : undefined;
    const whole = rider !== this.selfId || this.self;
    const look = p ? `${p.role}:${JSON.stringify(p.outfit ?? null)}:${whole}` : undefined;
    if (look === this.look) return;
    this.look = look;
    this.remove();
    if (!p) return;
    const rig = makePuppetRig(p.role ?? null, whole, p.outfit);
    // le seconde pose: accanto a chi guida il furgone, e sé stessi sulle due ruote
    const second = this.bar ? !whole : this.pose === 'van' && !this.wheel;
    this.seated = sitOn(rig, this.pose, second ? 1 : this.at);
    rig.group.position.x += this.dx;
    rig.group.position.z += this.dz;
    this.seat.add(rig.group);
    this.puppet = rig.group;
    // il sistema del posto: quello del mezzo, spostato come il pupazzo
    const frame = new THREE.Group();
    frame.position.set(this.dx, 0, this.dz);
    rig.group.userData.frame = frame;
    this.seat.add(frame);
    this.hands = new DriverHands(this.seated, frame, this.wheel, this.bar);
  }

  private get bar() {
    return this.pose === 'moto' || this.pose === 'motorino';
  }

  /** la mano sinistra alla bocca (la destra dà gas): la sigaretta, o un boccone */
  toMouth(what?: GroceryId) {
    this.hands?.toMouth(0, this.rider === this.selfId && !this.self, what, (k, pos) =>
      sfx.munch(k, pos),
    );
  }

  /** le mani a ogni fotogramma: seguono il manubrio, danno gas, tirano freno e frizione, cambiano marcia */
  animate(dt: number, { gas, brake, gear }: Pedals) {
    const { hands, seated, bite } = this;
    if (!hands || !seated) return;
    const k = Math.min(1, dt * 14);
    bite.gas += (gas - bite.gas) * k;
    bite.brake += (brake - bite.brake) * k;
    if (gear !== this.gear) {
      this.gear = gear;
      this.shift = 0.4;
      if (this.lever) hands.touch(1, 'cambio', this.lever, 0.3);
    }
    this.shift = Math.max(0, this.shift - dt);
    if (!this.bar) return hands.update(dt);
    // la marcia sulla moto: la sinistra tira la frizione e la punta del piede sinistro alza la leva
    const pull = Math.sin((this.shift / 0.4) * Math.PI);
    hands.update(dt, [pull, bite.brake], bite.gas);
    seated.foot(0, pull * 0.4);
  }

  remove() {
    (this.puppet?.userData.frame as THREE.Object3D | undefined)?.removeFromParent();
    this.puppet?.removeFromParent();
    this.puppet = this.seated = this.hands = null;
  }
}
