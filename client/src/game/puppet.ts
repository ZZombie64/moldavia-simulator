import * as THREE from 'three';
import type { Role } from '@game/shared';
import { clayMaterial, type RGB } from '../render/clay';

export const ROLE_COLOR: Record<Role, RGB> = {
  autista: [0.13, 0.2, 0.52],
  scassinatore: [0.22, 0.22, 0.25],
  armato: [0.28, 0.34, 0.16],
  forte: [0.55, 0.12, 0.1],
  fred: [0.55, 0.42, 0.18],
};
export const SKIN: RGB = [0.88, 0.66, 0.52];
const NO_ROLE: RGB = [0.4, 0.4, 0.4];

export function suitColor(role: Role | null): RGB {
  return role ? ROLE_COLOR[role] : NO_ROLE;
}

/** Pupazzo di plastilina in tuta. Senza testa per il proprio corpo visto in prima persona. */
export function makePuppet(role: Role | null, withHead = true) {
  const g = new THREE.Group();
  const suit = clayMaterial({ color: suitColor(role), amp: 0.02, freq: 9 });
  const skin = clayMaterial({ color: SKIN, amp: 0.015, freq: 9 });
  const black = clayMaterial({ color: [0.06, 0.05, 0.05], amp: 0.004, freq: 12 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.75, 6, 16), suit);
  body.position.y = 0.75;
  g.add(body);
  for (const s of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), black);
    shoe.scale.set(1, 0.6, 1.6);
    shoe.position.set(s * 0.15, 0.06, -0.08);
    g.add(shoe);
  }
  if (!withHead) return g;

  const white = clayMaterial({ color: [0.95, 0.95, 0.92], amp: 0.004, freq: 12 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), skin);
  head.position.y = 1.5;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), skin);
  nose.position.set(0, 1.48, -0.24);
  g.add(head, nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), white);
    eye.position.set(s * 0.09, 1.58, -0.2);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), black);
    pupil.position.set(s * 0.085 + 0.01, 1.58, -0.26);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), skin);
    hand.position.set(s * 0.42, 0.85, -0.05);
    g.add(eye, pupil, hand);
  }
  return g;
}
