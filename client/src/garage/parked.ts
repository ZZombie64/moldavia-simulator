import * as THREE from 'three';
import { CAR_PAINTS, VAN_WAITS, carPartsOf, garageOf, type GangState } from '@game/shared';
import { meshesOf } from '../vehicles/car/shell';
import { stillCar } from '../vehicles/car/still';
import { stillRide } from '../vehicles/sidecar';
import { GARAGES, SOUTH, toWorld } from '../world/garage/layout';
import type { Physics } from '../world/physics';

/** lungo il mezzo, in alto, di fianco */
type Half = [number, number, number];
interface Place {
  p: THREE.Vector3;
  yaw: number;
}

/**
 * I mezzi che adesso non si usano, fermi, solo da vedere: nel capannone l'auto messa da parte e il furgone; finché è
 * rotto, il furgone sta da Ponchutov
 */
export class Parked {
  private readonly bays: { key: string; take?: () => void }[] = [{ key: '' }, { key: '' }];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly phys: Physics,
  ) {}

  sync(gang: GangState, day: boolean) {
    const { getaway, van } = gang;
    const fuga = !!getaway && !getaway.on;
    const own = (fuga ? getaway.paint : gang.carPaint) ?? 0;
    const paint = CAR_PAINTS[own] ? own : 0;
    // messa da parte resta com'era: vernice, pezzi montati e, sulla berlina, il materasso
    const parts = carPartsOf(gang, fuga);
    const bed = !fuga && gang.carMattress !== false;
    const look = JSON.stringify([fuga, paint, parts.on, bed]);
    const spots = GARAGES[garageOf(gang)].bays;
    const bay = (i: number): Place | undefined =>
      spots[i] && { p: toWorld(spots[i][0], 0.03, spots[i][1]), yaw: SOUTH };
    this.park(0, getaway && bay(0), look, [2.05, 0.68, 0.82], () => stillCar(parts, paint, bed));
    // aggiustato, la notte sta fuori (server/src/room/van.ts); rotto è da Ponchutov, con una gomma a terra
    const waits = { p: new THREE.Vector3(...VAN_WAITS.pos).setY(0.03), yaw: VAN_WAITS.yaw };
    const at = van?.fixed ? (day ? bay(1) : undefined) : van && waits;
    this.park(1, at, `${!!van?.fixed}`, [2.5, 1.05, 1.1], () => {
      const o = new THREE.Group();
      const m = stillRide('van').group;
      if (!van?.fixed) m.rotation.set(0.035, 0, -0.02);
      return o.add(m);
    });
  }

  private park(
    i: number,
    at: Place | undefined,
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
    const { p, yaw } = at;
    o.position.copy(p);
    o.rotation.y = yaw;
    this.scene.add(o);
    const c = this.phys.box(p.x, half[1], p.z, ...half, [0, yaw, 0]);
    bay.take = () => {
      o.removeFromParent();
      for (const m of meshesOf(o)) m.geometry.dispose();
      this.phys.world.removeCollider(c, false);
    };
  }
}
