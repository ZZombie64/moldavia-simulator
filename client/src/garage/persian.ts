import type * as THREE from 'three';
import { L } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { SPOT, onGarage } from '../world/garage/layout';
import type { Device } from './device';

/** quanto dura una carezza (s) */
const PET = 2.6;

/**
 * Persian, il gatto persiano bianco dello Zio Tolea, accucciato sul bancone (chiesto da Phil il 17 dicembre).
 * Muove la coda piano, a tempo (uguale per tutti). Con E lo si accarezza: alza il muso contro la mano, fa le fusa e
 * ogni tanto miagola. La carezza si vede e si sente solo da chi la fa.
 */
export class Persian implements Device {
  readonly points = [SPOT.persian.clone()];
  private readonly head: THREE.Object3D;
  private readonly tail: THREE.Object3D;
  /** secondi di carezza che restano */
  private petting = 0;
  private pets = 0;

  constructor(scene: THREE.Scene) {
    const { group, tags } = assetMesh('gatto-persiano');
    onGarage(({ yaw }) => {
      group.position.copy(SPOT.persian);
      // come il bancone: il muso verso chi compra
      group.rotation.y = yaw.counter;
      this.points[0]!.copy(SPOT.persian).add({
        x: Math.cos(yaw.counter) * 0.12,
        y: 0.18,
        z: -Math.sin(yaw.counter) * 0.12,
      });
    });
    scene.add(group);
    this.head = tags['testa']!;
    this.tail = tags['coda']!;
  }

  prompt() {
    return L('E · accarezza Persian', 'E · pet Persian', 'E · acaricia a Persian');
  }

  use() {
    const p = this.points[0]!;
    this.petting = PET;
    sfx.purr([p.x, p.y, p.z], PET);
    if (++this.pets % 3 === 0) setTimeout(() => sfx.meow([p.x, p.y, p.z]), PET * 1000);
  }

  update(dt: number) {
    const t = Date.now() / 1000;
    this.petting = Math.max(0, this.petting - dt);
    // la carezza: sale in fretta e se ne va piano
    const k = Math.min(1, this.petting * 2, (PET - this.petting) * 4);
    const e = k * k * (3 - 2 * k);
    this.head.rotation.z = 0.28 * e + Math.sin(t * 0.4) * 0.04;
    this.head.rotation.x = 0.22 * e * Math.sin(t * 2.2);
    this.head.rotation.y = Math.sin(t * 0.23) * 0.25 * (1 - e);
    this.tail.rotation.y = Math.sin(t * (1.1 + 2.4 * e)) * (0.18 + 0.2 * e);
  }
}
