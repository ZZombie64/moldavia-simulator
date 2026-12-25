import * as THREE from 'three';
import { garageOf, type GangState } from '@game/shared';
import { assetMesh } from '../assets';
import { paintColor } from '../vehicles/car/shell';
import { stillRide } from '../vehicles/sidecar';
import type { Physics } from '../world/physics';
import { GARAGES, SOUTH, toWorld } from '../world/garage/layout';

/** Nel capannone, l'auto che la banda non sta usando: ferma al suo posto, del suo colore. Solo da vedere. */
export class Parked {
  private key = '';
  private take: (() => void)[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly phys: Physics,
  ) {}

  sync(gang: GangState) {
    const { getaway } = gang;
    const fuga = !!getaway && !getaway.on;
    const paint = (fuga ? getaway.paint : gang.carPaint) ?? 0;
    const [car] = GARAGES[garageOf(gang)].bays;
    const key = getaway && car ? `${fuga}:${paint}` : '';
    if (key === this.key) return;
    this.key = key;
    for (const t of this.take.splice(0)) t();
    if (!key || !car) return;
    const color = paintColor(paint, fuga);
    this.put(
      fuga
        ? stillRide('auto', color).group
        : assetMesh('berlina', { variant: 'in-strada', colors: { carrozzeria: color } }).group,
      car,
      [0.82, 0.68, 2.05],
    );
  }

  private put(o: THREE.Object3D, [x, z]: [number, number], half: [number, number, number]) {
    const p = toWorld(x, 0.03, z);
    o.position.copy(p);
    o.rotation.y = SOUTH;
    this.scene.add(o);
    const c = this.phys.box(p.x, half[1], p.z, ...half);
    this.take.push(() => {
      o.removeFromParent();
      this.phys.world.removeCollider(c, false);
    });
  }
}
