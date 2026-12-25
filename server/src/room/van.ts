import {
  L,
  ROPE,
  T,
  VAN,
  VAN_HOME,
  VAN_TAIL,
  VAN_WRECK,
  ahead,
  atDrop,
  garageOf,
  inBase,
  ropeGap,
  towStep,
  vanHome,
  vanSpace,
  yawOfRot,
  type SidecarState,
  type Vec3,
} from '@game/shared';
import { saveGangs } from '../gangs.js';
import { within } from './kit.js';
import type { Room } from '../room.js';

type Drive = { pos: Vec3; yaw: number; speed: number; throttle: number; steer: number };

/** Il furgone della banda (shared/src/van.ts): rotto a Navi, al traino, o in giro di notte. */
export class Van {
  /** in strada; null: è nel garage, o stanotte non serve */
  state: SidecarState | null = null;

  constructor(private readonly room: Room) {}

  /** a ogni cambio di fase torna al suo posto: chi l'ha lasciato a metà strada lo ritrova a Navi */
  reset() {
    const { van } = this.room.gang;
    const at = !van ? VAN_WRECK : van.fixed && this.room.phase === 'night' ? VAN_HOME : null;
    this.state = at && {
      apt: 'furgone',
      pos: [...at.pos],
      yaw: at.yaw,
      speed: 0,
      throttle: 0,
      steer: 0,
      rider: null,
      mates: Array<string | null>(VAN.mates).fill(null),
    };
  }

  private get pose() {
    return { pos: this.state!.pos!, yaw: this.state!.yaw! };
  }
  private get car() {
    const { pos, rot } = this.room.car;
    return { pos, yaw: yawOfRot(rot) };
  }
  private near(userId: string, reach: number, at: Vec3 = this.state!.pos!) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested || c.state.down) return undefined;
    return Math.hypot(c.state.pos[0] - at[0], c.state.pos[2] - at[2]) < reach ? c : undefined;
  }
  private cargo() {
    const { items } = this.room.world;
    return Object.keys(items).filter((id) => items[id]!.at === 'van');
  }

  /** legarlo alla macchina, o slegarlo */
  hook(userId: string) {
    const s = this.state;
    const c = s && this.near(userId, 6);
    if (!s || !c || this.room.gang.van) return;
    if (s.tow) {
      s.tow = undefined;
      s.speed = 0;
      return;
    }
    if (garageOf(this.room.gang) < 3)
      return this.room.refuse(c, () =>
        L(
          'Nel garage non ci sta: prima ci vuole il capannone',
          'It won’t fit in the garage: get the warehouse first',
          'En el garaje no cabe: antes hace falta la nave',
        ),
      );
    if (ropeGap(this.pose, this.car) > ROPE.reach)
      return this.room.refuse(c, () =>
        L(
          'La corda non ci arriva: la macchina va messa col baule davanti al muso del furgone',
          'The rope won’t reach: back the car up to the front of the van',
          'La cuerda no llega: poned el maletero del coche delante de la furgoneta',
        ),
      );
    s.tow = true;
  }

  /** la macchina si è mossa: il furgone le va dietro */
  follow() {
    const s = this.state;
    if (!s?.tow) return;
    const at = this.pose;
    if (!towStep(at, this.car)) {
      Object.assign(s, { tow: undefined, speed: 0 });
      return this.room.toast(
        T(() => L('La corda si è spezzata', 'The rope snapped', 'Se ha roto la cuerda')),
      );
    }
    const [x, , z] = this.room.car.vel;
    Object.assign(s, at, { speed: Math.hypot(x, z) });
  }

  /** arrivati davanti al garage, e fermi: lo spingono dentro */
  tick() {
    const s = this.state;
    if (!s?.tow || !(atDrop(s.pos!) || inBase(s.pos!)) || Math.hypot(...this.room.car.vel) > 0.6)
      return;
    this.state = null;
    this.room.gang.van = {};
    saveGangs();
    this.room.toast(
      T(() =>
        L(
          'Il furgone è nel capannone. Adesso ci vogliono i soldi per rimetterlo in piedi: chiedete allo Zio Tolea',
          'The van is in the warehouse. Now it takes money to get it running: ask Uncle Tolea',
          'La furgoneta está en la nave. Ahora hace falta dinero para arreglarla: hablad con el tío Tolea',
        ),
      ),
    );
    this.room.broadcastLobby();
  }

  // ---- aggiustato: si guida di notte

  ride(userId: string) {
    const s = this.state;
    if (!s || !this.room.gang.van?.fixed || !this.near(userId, 5) || this.aboard(userId)) return;
    const { bikes, car, job } = this.room;
    if (car.seats.includes(userId) || job.setups?.riders.includes(userId)) return;
    if ([bikes.moped.rider, bikes.sidecar?.rider].includes(userId)) return;
    if (!s.rider) s.rider = userId;
    else {
      const free = s.mates!.indexOf(null);
      if (free >= 0) s.mates![free] = userId;
    }
  }

  aboard(userId: string) {
    const s = this.state;
    return !!s && (s.rider === userId || !!s.mates?.includes(userId));
  }

  /** true: lo guidava lui */
  drive(userId: string, m: Drive) {
    const s = this.state;
    if (s?.rider !== userId) return false;
    Object.assign(s, {
      pos: m.pos,
      yaw: m.yaw,
      speed: within(m.speed, 40),
      throttle: within(m.throttle, 1),
      steer: within(m.steer, 1),
    });
    return true;
  }

  off(userId: string) {
    const s = this.state;
    if (!s) return;
    s.mates = s.mates?.map((id) => (id === userId ? null : id));
    if (s.rider === userId) Object.assign(s, { rider: null, speed: 0, throttle: 0, steer: 0 });
  }

  private behind(userId: string) {
    const s = this.state;
    if (this.room.phase !== 'night' || !s || !this.room.gang.van?.fixed) return undefined;
    if (Math.abs(s.speed) > 1 || this.aboard(userId)) return undefined;
    return this.near(userId, 3.5, ahead(this.pose, VAN_TAIL));
  }

  /** la roba che ha in mano e nelle borse, finché ci sta */
  load(userId: string, items: unknown) {
    const c = this.behind(userId);
    if (!c || !Array.isArray(items)) return;
    let room = vanSpace(this.room.gang.van) - this.cargo().length;
    for (const item of items) {
      const s = typeof item === 'string' ? this.room.world.items[item] : undefined;
      if (s?.at !== 'held' || s.by !== userId) continue;
      if (room-- <= 0)
        return this.room.refuse(c, () =>
          L('Il furgone è pieno', 'The van is full', 'La furgoneta está llena'),
        );
      this.room.loot.set(item as string, { at: 'van' }, userId);
    }
  }

  /** l'ultima cosa caricata, giù per terra dietro */
  unload(userId: string) {
    const last = this.behind(userId) && this.cargo().at(-1);
    if (!last) return;
    const [x, y, z] = ahead(this.pose, VAN_TAIL - 0.9);
    this.room.loot.set(last, { at: 'world', pos: [x, y + 0.05, z] }, userId);
  }

  /** all'alba quello che c'è dentro si vende solo se è tornato */
  home() {
    const at = this.state?.pos;
    return !!at && vanHome(at);
  }

  message(userId: string, m: { act: string; items?: unknown }) {
    if (m.act === 'hook') this.hook(userId);
    else if (m.act === 'ride') this.ride(userId);
    else if (m.act === 'load') this.load(userId, m.items);
    else if (m.act === 'unload') this.unload(userId);
  }
}
