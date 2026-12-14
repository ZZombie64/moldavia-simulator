import * as THREE from 'three';
import { L, GARAGE_DOOR, type GarageState } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { POINTS, toWorld } from '../world/garage/layout';
import type { Physics } from '../world/physics';
import type { Act, Device } from './device';

const SECONDS = 1.6;

/** La saracinesca: scorre in su dentro il muro, coi comandi dentro e fuori. */
export class Shutter implements Device {
  readonly points = [toWorld(...POINTS.shutterIn), toWorld(...POINTS.shutterOut)];
  private readonly mesh = assetMesh('serranda-garage').group;
  private readonly wall: ReturnType<Physics['box']>;
  /** 0 giù, 1 su */
  private k = 1;
  private was = true;

  constructor(
    scene: THREE.Scene,
    phys: Physics,
    private readonly act: Act,
  ) {
    const { x, z, half, height } = GARAGE_DOOR;
    this.mesh.position.set(x, 0, z);
    this.mesh.rotation.y = -Math.PI / 2;
    scene.add(this.mesh);
    this.wall = phys.box(x, height / 2, z, half, height / 2, 0.05);
    this.wall.setEnabled(false);
    this.points.forEach((p, i) => {
      const b = assetMesh('pulsantiera').group;
      b.position.copy(p);
      b.rotation.y = i ? -Math.PI / 2 : Math.PI / 2;
      scene.add(b);
    });
  }

  prompt(s: GarageState, day: boolean) {
    if (!day) return L('Saracinesca: di notte resta su', 'Shutter: it stays up at night');
    return s.open
      ? L('E · abbassa la saracinesca', 'E · lower the shutter')
      : L('E · alza la saracinesca', 'E · raise the shutter');
  }

  use(s: GarageState) {
    this.act({ do: 'shutter', open: !s.open });
  }

  update(dt: number, s: GarageState) {
    if (s.open !== this.was) {
      this.was = s.open;
      sfx.shutter([GARAGE_DOOR.x, 1.2, GARAGE_DOOR.z]);
    }
    const want = s.open ? 1 : 0;
    this.k += Math.sign(want - this.k) * Math.min(Math.abs(want - this.k), dt / SECONDS);
    this.mesh.position.y = this.k * GARAGE_DOOR.height;
    this.mesh.visible = this.k < 1;
    this.wall.setEnabled(!s.open || this.k < 0.6);
  }
}
