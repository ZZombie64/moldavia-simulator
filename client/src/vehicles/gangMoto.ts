import * as THREE from 'three';
import type { ClientMessage, PlayerState, SidecarState } from '@game/shared';
import type { Physics } from '../world/physics';
import { createSidecar, type Sidecar } from './sidecar';

/** La moto col sidecar della banda, comprata da Ponchutov (shared/src/mechanic.ts): c'è quando la manda il server. */
export function createGangMoto(d: {
  scene: THREE.Scene;
  phys: Physics;
  heightAt: (x: number, z: number) => number;
  selfId: string;
  send: (m: ClientMessage) => void;
}) {
  let ride: Sidecar | null = null;
  return {
    get ride() {
      return ride;
    },
    snapshot(s: SidecarState | null | undefined, players: PlayerState[], now: number) {
      if (!s?.pos) {
        ride?.dispose();
        ride = null;
        return;
      }
      if (!ride) {
        const home = { pos: new THREE.Vector3(s.pos[0], 0, s.pos[2]), yaw: s.yaw ?? 0 };
        ride = createSidecar(d.scene, d.phys, d.heightAt, home, s.apt);
        ride.attach(d.selfId, d.send);
      }
      ride.apply(s, players, now);
    },
    dispose() {
      ride?.dispose();
      ride = null;
    },
  };
}
