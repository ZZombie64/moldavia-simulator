import * as THREE from 'three';
import { LUXURY_IDS, garageOf, type GangState, type LuxuryId } from '@game/shared';
import { assetMesh } from '../assets';
import { NORTH, SOUTH, WEST, toWorld } from '../world/garage/layout';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';

interface Spot {
  asset: string;
  at: [number, number, number];
  yaw: number;
  /** ingombro nel mondo: mezze misure */
  half?: [number, number, number];
}
/** dove sta nel capannone (coordinate di world/garage/layout.ts): tutto nel salotto a est, l'insegna sopra il biliardo */
const SPOTS: Record<LuxuryId, Spot> = {
  biliardo: { asset: 'biliardo', at: [-12.3, 0.03, -2.9], yaw: NORTH, half: [1.3, 0.46, 0.72] },
  tv: { asset: 'televisore-grande', at: [-10.97, 0.02, 2.6], yaw: WEST, half: [0.33, 0.87, 0.81] },
  neon: { asset: 'insegna-neon', at: [-12.3, 2.8, -5.68], yaw: SOUTH },
};

/** Il lusso comprato dalla banda: sta nel capannone, e basta */
export class Luxury {
  private key = '';
  private take: (() => void)[] = [];
  /** il chiarore rosa del neon, sempre acceso */
  lights: PointLight[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly phys: Physics,
  ) {}

  sync(gang: GangState) {
    const own = garageOf(gang) < 3 ? [] : LUXURY_IDS.filter((id) => gang.luxury?.includes(id));
    if (own.join() === this.key) return;
    this.key = own.join();
    for (const t of this.take) t();
    const [x, y, z] = SPOTS.neon.at;
    this.lights = own.includes('neon')
      ? [{ pos: toWorld(x, y, z + 0.6), col: new THREE.Vector3(1, 0.28, 0.5), range: 6 }]
      : [];
    this.take = own.map((id) => {
      const { asset, at, yaw, half } = SPOTS[id];
      const o = assetMesh(asset).group;
      const p = toWorld(...at);
      o.position.copy(p);
      o.rotation.y = yaw;
      this.scene.add(o);
      const c = half && this.phys.box(p.x, half[1], p.z, ...half);
      return () => {
        o.removeFromParent();
        if (c) this.phys.world.removeCollider(c, false);
      };
    });
  }
}
