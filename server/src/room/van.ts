import {
  L,
  ROPE,
  T,
  VAN_WRECK,
  garageOf,
  ropeGap,
  towStep,
  vanDelivered,
  yawOfRot,
  type SidecarState,
  type Vec3,
} from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

/**
 * Il furgone della banda (shared/src/van.ts): il relitto a Navi e al traino. Aggiustato si guida come la
 * macchina (driving.ts), se è lui il mezzo scelto in officina (garage.ts); il carico è in trunk.ts.
 */
export class Van {
  /** quello rotto, in strada; null: l'ha già preso Ponchutov, o stanotte non serve */
  state: SidecarState | null = null;

  constructor(private readonly room: Room) {}

  /** a ogni cambio di fase torna al suo posto: chi l'ha lasciato a metà strada lo ritrova a Navi */
  reset() {
    this.state = this.room.gang.van
      ? null
      : {
          apt: 'furgone',
          pos: [...VAN_WRECK.pos],
          yaw: VAN_WRECK.yaw,
          speed: 0,
          throttle: 0,
          steer: 0,
          rider: null,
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

  /** arrivati da Ponchutov, e fermi: ci pensa lui */
  tick() {
    const s = this.state;
    if (!s?.tow || !vanDelivered(s.pos!) || Math.hypot(...this.room.car.vel) > 0.6) return;
    this.state = null;
    this.room.gang.van = {};
    saveGangs();
    this.room.toast(
      T(() =>
        L(
          'Il furgone è da Ponchutov. Adesso ci vogliono i soldi per rimetterlo in piedi: parlate con lui',
          'The van is at Ponchutov’s. Now it takes money to get it running: talk to him',
          'La furgoneta está donde Ponchutov. Ahora hace falta dinero para arreglarla: hablad con él',
        ),
      ),
    );
    this.room.broadcastLobby();
  }
}
