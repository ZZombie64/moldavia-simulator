import * as THREE from 'three';
import { assetMesh } from '../assets';
import type { VillaInfo } from '../world/apartments/villa';
import { TV_OFF_AIR } from './villas';

// Il televisore del nonno, nelle villette: alle 2:30 le trasmissioni finiscono e resta il fruscio, che copre meno rumore
// (tvMask in game/villas.ts). Lo decide l'orologio della notte, uguale per tutti.

/** oltre questa distanza non lo vede nessuno (m) */
const NEAR = 45;

export function createVillaTvs(scene: THREE.Scene, villas: VillaInfo[], seconds: () => number) {
  const sets = villas.map((v) => {
    const [on, hiss] = (['programma', 'fruscio'] as const).map((variant) => {
      const { group } = assetMesh('televisore-villetta', { variant });
      group.position.copy(v.tvSet.pos);
      group.rotation.y = v.tvSet.yaw;
      group.visible = false;
      scene.add(group);
      return group;
    }) as [THREE.Group, THREE.Group];
    return { v, on, hiss };
  });
  let was: boolean | null = null;
  return {
    /** true nel momento in cui finiscono, per chi è lì davanti */
    update(eye: THREE.Vector3): boolean {
      const over = seconds() >= TV_OFF_AIR;
      let here = false;
      for (const s of sets) {
        const near = s.on.position.distanceTo(eye) < NEAR;
        s.on.visible = near && !over;
        s.hiss.visible = near && over;
        here ||= s.v.inHouse(eye);
      }
      const now = was === false && over && here;
      was = over;
      return now;
    },
    dispose() {
      for (const s of sets) scene.remove(s.on, s.hiss);
    },
  };
}
