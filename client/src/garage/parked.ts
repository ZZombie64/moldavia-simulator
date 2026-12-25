import * as THREE from 'three';
import { garageOf, type GangState } from '@game/shared';
import { assetMesh } from '../assets';
import { paintColor } from '../vehicles/car/shell';
import { stillRide } from '../vehicles/sidecar';
import { GARAGES, SOUTH, toWorld } from '../world/garage/layout';
import type { Physics } from '../world/physics';

type Half = [number, number, number];

/** Nel capannone, i mezzi che adesso non si usano: l'auto messa da parte e il furgone. Fermi, solo da vedere. */
export class Parked {
  private readonly bays: { key: string; take?: () => void }[] = [{ key: '' }, { key: '' }];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly phys: Physics,
  ) {}

  sync(gang: GangState, day: boolean) {
    const { getaway, van } = gang;
    const fuga = !!getaway && !getaway.on;
    const paint = (fuga ? getaway.paint : gang.carPaint) ?? 0;
    const spots = GARAGES[garageOf(gang)].bays;
    this.park(0, getaway && spots[0], `${fuga}:${paint}`, [0.82, 0.68, 2.05], () => {
      const color = paintColor(paint, fuga);
      return fuga
        ? stillRide('auto', color).group
        : assetMesh('berlina', { variant: 'in-strada', colors: { carrozzeria: color } }).group;
    });
    // aggiustato, la notte sta fuori (server/src/room/van.ts); rotto ha una gomma a terra
    const inside = van && (day || !van.fixed);
    this.park(1, inside ? spots[1] : undefined, `${!!van?.fixed}`, [1.1, 1.05, 2.5], () => {
      const o = new THREE.Group();
      const m = stillRide('van').group;
      if (!van?.fixed) m.rotation.set(0.035, 0, -0.02);
      return o.add(m);
    });
  }

  private park(
    i: number,
    at: [number, number] | undefined,
    look: string,
    half: Half,
    make: () => THREE.Object3D,
  ) {
    const bay = this.bays[i]!;
    const key = at ? look : '';
    if (key === bay.key) return;
    bay.key = key;
    bay.take?.();
    bay.take = undefined;
    if (!at) return;
    const o = make();
    const p = toWorld(at[0], 0.03, at[1]);
    o.position.copy(p);
    o.rotation.y = SOUTH;
    this.scene.add(o);
    const c = this.phys.box(p.x, half[1], p.z, ...half);
    bay.take = () => {
      o.removeFromParent();
      this.phys.world.removeCollider(c, false);
    };
  }
}
