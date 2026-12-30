import * as THREE from 'three';
import {
  CAR_KINDS,
  VAN_WAITS,
  carKind,
  carPartsOf,
  freshenerOf,
  garageOf,
  hasMattress,
  ownsCar,
  paintOf,
  type CarKind,
  type GangState,
} from '@game/shared';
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

/** mezzo ingombro da fermo */
const HALF: Record<CarKind, Half> = {
  berlina: [2.05, 0.68, 0.82],
  fuga: [2.05, 0.68, 0.82],
  furgone: [2.5, 1.05, 1.1],
};

/**
 * I mezzi che adesso non si usano, fermi, solo da vedere, nei due posti del capannone. Finché è rotto, il furgone sta da
 * Ponchutov
 */
export class Parked {
  private readonly bays: { key: string; take?: () => void }[] = [
    { key: '' },
    { key: '' },
    { key: '' },
  ];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly phys: Physics,
  ) {}

  sync(gang: GangState) {
    const spots = GARAGES[garageOf(gang)].bays;
    // i mezzi sono tre e uno si usa: gli altri due stanno in fila, sempre nello stesso ordine
    const idle = CAR_KINDS.filter((k) => ownsCar(gang, k) && k !== carKind(gang));
    for (const i of [0, 1]) {
      const kind = idle[i];
      const spot = spots[i];
      if (!kind || !spot) {
        this.park(i);
        continue;
      }
      // messo da parte resta com'era: vernice, pezzi montati e, sulla berlina, il materasso
      const paint = paintOf(gang, kind);
      const parts = carPartsOf(gang, kind);
      const bed = hasMattress(gang, kind);
      const at = { p: toWorld(spot[0], 0.03, spot[1]), yaw: SOUTH };
      const shelves = !!gang.van?.parts?.includes('scaffali');
      const scent = freshenerOf(gang);
      const art = kind === 'furgone' ? (gang.van?.art ?? '') : '';
      const look = JSON.stringify([kind, paint, parts.on, bed, shelves, scent, art]);
      this.park(i, at, look, HALF[kind], () => stillCar(parts, paint, bed, shelves, scent, art));
    }
    // rotto, con una gomma a terra
    if (!gang.van || gang.van.fixed) return this.park(2);
    const waits = { p: new THREE.Vector3(...VAN_WAITS.pos).setY(0.03), yaw: VAN_WAITS.yaw };
    this.park(2, waits, 'rotto', HALF.furgone, () => {
      const m = stillRide('van').group;
      m.rotation.set(0.035, 0, -0.02);
      return new THREE.Group().add(m);
    });
  }

  /** al posto `i` quel mezzo, o niente */
  private park(
    i: number,
    at?: Place,
    look = '',
    half: Half = HALF.berlina,
    make: () => THREE.Object3D = () => new THREE.Group(),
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
