import * as THREE from 'three';
import { L, type Outfit, type PlayerState, type Role } from '@game/shared';
import { makePuppetRig } from '../characters/puppet';
import { sitOn } from '../characters/sit';
import { SPAWNS, couchSeats, toWorld } from '../world/garage/layout';
import type { Device } from './device';

/** Divano e poltrona del garage: dove ci si siede, se c'è posto, e il corpo di chi è seduto visto da sé. */
export class Couch {
  private others: () => PlayerState[] = () => [];
  private body: THREE.Object3D | null = null;
  private devices: Device[] = [];
  private seats = couchSeats();

  constructor(private readonly scene: THREE.Scene) {}

  attach(others: () => PlayerState[]) {
    this.others = others;
  }

  /** un posto per comando: si guarda il cuscino. Il garage può essere cresciuto */
  get all(): Device[] {
    const now = couchSeats();
    if (this.seats === now && this.devices.length === now.length) return this.devices;
    this.seats = now;
    return (this.devices = now.map((s, i) => ({
      points: [s.cushion],
      prompt: () =>
        this.taken(i)
          ? L('Posto occupato', 'Seat taken', 'Sitio ocupado')
          : L('E · siediti', 'E · sit down', 'E · siéntate'),
      use: () => (this.taken(i) ? undefined : { sit: i }),
    })));
  }

  /** ci sta seduto un altro; `before`: solo se vince lui (due che si siedono insieme) */
  taken(i: number, before?: string) {
    return this.others().some(
      (p) => p.sit === i && !p.arrested && (before === undefined || p.id < before),
    );
  }

  /** il mio corpo sul cuscino, senza testa: è la videocamera */
  show(i: number, me: { role: Role | null; outfit?: Outfit } | undefined) {
    this.hide();
    const seat = couchSeats()[i];
    if (!seat) return;
    const rig = makePuppetRig(me?.role ?? null, false, me?.outfit);
    sitOn(rig, seat.kind, seat.n);
    this.body = new THREE.Group().add(rig.group);
    this.body.position.copy(seat.at);
    this.body.rotation.y = seat.yaw;
    this.scene.add(this.body);
  }

  hide() {
    this.body?.removeFromParent();
    this.body = null;
  }

  /** dove ci si rialza se intanto il garage è diventato un altro */
  readonly door = toWorld(SPAWNS[0]![0], 0.05, SPAWNS[0]![1]);
}
