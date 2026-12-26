import * as THREE from 'three';
import {
  L,
  ROPE,
  VAN,
  VAN_NOSE,
  VAN_TAIL,
  ahead,
  garageOf,
  hitchOf,
  ropeGap,
  towStep,
  vanSpace,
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
 * Il furgone della banda (shared/src/van.ts), quando è in strada: rotto a Navi, legato alla macchina, o in moto di notte.
 * Lo guida lo stesso codice dei mezzi da rubare (sidecar.ts); qui ci sono il traino, il carico e le scritte.
 */
export function createGangVan(d: {
  scene: THREE.Scene;
  phys: Physics;
  heightAt: (x: number, z: number) => number;
  selfId: string;
  send: (m: ClientMessage) => void;
  car: GangCar;
  gang: () => GangState;
  /** quante cose ci sono dentro */
  cargo: () => number;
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

  const parts = () => d.gang().van?.parts ?? [];
  const full = () => d.cargo() >= vanSpace(d.gang().van);
  const tail = (r: Sidecar) =>
    new THREE.Vector3(...ahead(vanPose(r), VAN_TAIL)).setY(r.position.y + 1);

  return {
    get ride() {
      return ride;
    },
    /** quanto si sente: è un diesel vecchio */
    get noise() {
      return parts().includes('marmitta') ? 0.55 : 1.1;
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
      ride.tune = parts().includes('motore') ? { accel: 4.6, top: 23.5 } : { accel: 3, top: 14.5 };
      // pieno riprende peggio
      ride.burden = Math.min(0.3, d.cargo() * 0.015);
      ride.wreck = !d.gang().van;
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
    /** la coda, dove si carica */
    tail,
    /** cosa si può fare da qui, e la scritta sotto il mirino. `back`: si è dietro · `loads`: quante cose si hanno addosso */
    job(back: boolean, loads: number): { text: string; act?: 'hook' | 'ride' | 'load' | 'unload' } {
      if (!ride) return { text: '' };
      const g = d.gang();
      if (!g.van) {
        if (tow)
          return {
            act: 'hook',
            text: L('E · slega il furgone', 'E · untie the van', 'E · desata la furgoneta'),
          };
        if (garageOf(g) < 3)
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
          act: 'hook',
          text: L(
            'E · lega il furgone alla macchina',
            'E · tie the van to the car',
            'E · ata la furgoneta al coche',
          ),
        };
      }
      if (back) {
        const n = `${d.cargo()}/${vanSpace(g.van)}`;
        if (loads)
          return full()
            ? {
                text: L(
                  `Il furgone è pieno (${n})`,
                  `The van is full (${n})`,
                  `La furgoneta está llena (${n})`,
                ),
              }
            : {
                act: 'load',
                text: L(
                  `E · carica nel furgone (${n})`,
                  `E · load it into the van (${n})`,
                  `E · carga en la furgoneta (${n})`,
                ),
              };
        if (d.cargo())
          return {
            act: 'unload',
            text: L(
              `E · tira giù l’ultima cosa (${n})`,
              `E · take the last thing out (${n})`,
              `E · baja lo último (${n})`,
            ),
          };
      }
      if (ride.seats === VAN.mates + 1)
        return { text: L('Il furgone è pieno', 'The van is full', 'La furgoneta está llena') };
      return {
        act: 'ride',
        text: ride.rider
          ? L('E · sali sul furgone', 'E · get in the van', 'E · sube a la furgoneta')
          : L('E · guida il furgone', 'E · drive the van', 'E · conduce la furgoneta'),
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
