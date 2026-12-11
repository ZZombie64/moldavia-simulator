import * as THREE from 'three';
import type { ItemKind, Role } from '@game/shared';
import { ITEMS } from '@game/shared';
import { makeItemModel } from './itemModels';
import { clayMaterial } from '../render/clay';
import { SKIN, makePuppet, suitColor } from './puppet';

const STEP = 1 / 12;

/**
 * Ciò che vedi di te in prima persona: le mani (davanti alla videocamera, come chi filma)
 * e il corpo quando guardi in basso. Anche loro si muovono a passo uno.
 */
export function createViewmodel(scene: THREE.Scene, camera: THREE.Camera, role: Role | null) {
  const suit = clayMaterial({ color: suitColor(role), amp: 0.006, freq: 14 });
  const skin = clayMaterial({ color: SKIN, amp: 0.006, freq: 14 });
  const hands = new THREE.Group();
  const arm = (side: number) => {
    const g = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.32, 4, 10), suit);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.z = 0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), skin);
    hand.scale.set(1, 0.8, 1.25);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), skin);
    thumb.position.set(-side * 0.055, 0.02, -0.02);
    g.add(sleeve, hand, thumb);
    g.position.set(side * 0.27, -0.27, -0.5);
    g.rotation.set(0.15, side * 0.12, 0);
    return g;
  };
  const right = arm(1);
  const left = arm(-1);
  left.position.y = -0.3; // la sinistra regge la videocamera, un po' più in basso
  hands.add(right, left);
  camera.add(hands);
  scene.add(camera);

  const body = makePuppet(role, false);
  scene.add(body);

  let acc = 0;
  let phase = 0;
  let carried: THREE.Object3D | null = null;
  let picking = false;

  return {
    update(dt: number, feet: THREE.Vector3, yaw: number, moving: boolean) {
      body.position.set(feet.x + Math.sin(yaw) * 0.18, feet.y, feet.z + Math.cos(yaw) * 0.18);
      body.rotation.y = yaw;
      acc += dt;
      if (acc < STEP) return;
      acc %= STEP;
      phase += moving ? 1 : 0.15;
      const swing = Math.sin(phase * 0.9) * (moving ? 0.03 : 0.006);
      right.position.y = -0.26 + swing;
      left.position.y = -0.3 - swing;
      right.position.z = -0.5 + Math.abs(swing) * 0.5;
      if (picking) {
        // grimaldello: la destra avanti, piccoli scatti
        right.position.set(0.12 + Math.sin(phase * 3) * 0.015, -0.2, -0.42);
      } else if (carried) {
        right.position.set(0.3, -0.33, -0.52);
        left.position.set(-0.3, -0.33, -0.52);
      } else {
        right.position.x = 0.27;
        left.position.x = -0.27;
      }
    },
    setPicking(on: boolean) {
      picking = on;
    },
    /** oggetto grosso tenuto davanti, fra le mani */
    setCarry(kind: ItemKind | null) {
      if (carried) camera.remove(carried);
      carried = null;
      if (!kind) return;
      const m = makeItemModel(kind);
      const big = ITEMS[kind].hands;
      m.position.set(0, big ? -0.75 : -0.35, big ? -0.75 : -0.5);
      if (kind === 'tappeto') m.position.y = -0.5;
      camera.add(m);
      carried = m;
    },
    dispose() {
      if (carried) camera.remove(carried);
      camera.remove(hands);
      scene.remove(body);
    },
  };
}
