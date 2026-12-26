import * as THREE from 'three';
import {
  L,
  ROPE,
  VAN_NOSE,
  ahead,
  garageOf,
  hitchOf,
  ropeGap,
  towStep,
  type ClientMessage,
  type GangState,
  type PlayerState,
  type SidecarState,
} from '@game/shared';
import { clayMaterial } from '../render/clay';
import type { Physics } from '../world/physics';
import type { GangCar } from './car';
import { createSidecar, type Sidecar } from './sidecar';

export type GangVan = ReturnType<typeof createGangVan>;

/**
 * Il furgone rotto di Navi (shared/src/van.ts), finché non arriva da Ponchutov: fermo fra i magazzini, o legato alla
 * macchina. Qui ci sono il traino e le sue scritte; aggiustato è un mezzo della banda come gli altri (vehicles/car.ts).
 */
export function createGangVan(d: {
  scene: THREE.Scene;
  phys: Physics;
  heightAt: (x: number, z: number) => number;
  selfId: string;
  send: (m: ClientMessage) => void;
  car: GangCar;
  gang: () => GangState;
}) {
  let ride: Sidecar | null = null;
  let tow = false;
  /** il passo di traino si fa anche qui, a ogni fotogramma: dal server arriverebbe in ritardo sulla macchina */
  let pose = { pos: [0, 0, 0] as [number, number, number], yaw: 0 };
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 1, 5).rotateX(Math.PI / 2),
    clayMaterial({ color: [0.62, 0.5, 0.3] }),
  );
  rope.visible = false;
  d.scene.add(rope);

  const carPose = () => {
    const p = d.car.position;
    return { pos: [p.x, p.y, p.z] as [number, number, number], yaw: d.car.yaw };
  };
  const vanPose = (r: Sidecar) => ({
    pos: r.position.toArray() as [number, number, number],
    yaw: r.yaw,
  });
  const setTow = (on: boolean) => {
    if (on === tow) return;
    tow = on;
    d.car.towing = on;
    rope.visible = on;
    if (on && ride) pose = vanPose(ride);
    if (!on) ride?.pull(null);
  };

  return {
    get ride() {
      return ride;
    },
    snapshot(s: SidecarState | null | undefined, players: PlayerState[], now: number) {
      if (!s?.pos) {
        setTow(false);
        ride?.dispose();
        ride = null;
        return;
      }
      ride ??= createSidecar(
        d.scene,
        d.phys,
        d.heightAt,
        { pos: new THREE.Vector3(s.pos[0], 0, s.pos[2]), yaw: s.yaw ?? 0 },
        s.apt,
        'van',
      );
      ride.attach(d.selfId, d.send);
      ride.wreck = true;
      setTow(!!s.tow);
      ride.apply(s, players, now);
    },
    preStep(dt: number) {
      if (!ride) return;
      if (tow) {
        const car = carPose();
        if (towStep(pose, car)) ride.pull(pose);
      }
      ride.preStep(dt);
    },
    update(dt: number) {
      if (!ride) return;
      ride.update(dt);
      if (!tow) return;
      const a = new THREE.Vector3(...hitchOf(carPose())).setY(d.car.position.y - 0.12);
      const b = new THREE.Vector3(...ahead(vanPose(ride), VAN_NOSE - 0.05)).setY(
        ride.position.y + 0.45,
      );
      rope.position.lerpVectors(a, b, 0.5);
      rope.scale.set(1, 1, a.distanceTo(b));
      rope.lookAt(b);
    },
    /** cosa si può fare da qui, e la scritta sotto il mirino */
    job(): { text: string; act?: true } {
      if (!ride) return { text: '' };
      if (tow)
        return {
          act: true,
          text: L('E · slega il furgone', 'E · untie the van', 'E · desata la furgoneta'),
        };
      if (garageOf(d.gang()) < 3)
        return {
          text: L(
            'Un furgone rotto. Aggiustato servirebbe, ma nel garage non ci sta: ci vuole il capannone',
            'A broken van. Worth fixing, but it won’t fit in the garage: you need the warehouse',
            'Una furgoneta rota. Arreglada serviría, pero en el garaje no cabe: hace falta la nave',
          ),
        };
      if (ropeGap(vanPose(ride), carPose()) > ROPE.reach)
        return {
          text: L(
            'Rotto. Trainalo da Ponchutov: metti la macchina col baule davanti al suo muso',
            'Broken. Tow it to Ponchutov: back the car up to its nose',
            'Rota. Remólcala hasta Ponchutov: pon el maletero del coche delante de su morro',
          ),
        };
      return {
        act: true,
        text: L(
          'E · lega il furgone alla macchina',
          'E · tie the van to the car',
          'E · ata la furgoneta al coche',
        ),
      };
    },
    dispose() {
      setTow(false);
      ride?.dispose();
      ride = null;
      rope.removeFromParent();
      rope.geometry.dispose();
    },
  };
}
