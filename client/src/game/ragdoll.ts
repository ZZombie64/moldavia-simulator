import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { clayMaterial, type RGB } from '../render/clay';
import type { Physics } from '../world/physics';
import { SKIN } from './puppet';

// Ragdoll di plastilina: busto, testa, mani e piedi sono corpi rigidi di Rapier uniti da giunti
// sferici. Solo estetica, ognuno simula i suoi: cade, rotola giù per le scale, si affloscia.

/** urtano il mondo ma non fra loro */
const GROUPS = (0x0002 << 16) | 0x0001;

interface Part {
  body: RAPIER.RigidBody;
  mesh: THREE.Object3D;
}

export function createRagdoll(
  phys: Physics,
  scene: THREE.Scene,
  feet: THREE.Vector3,
  yaw: number,
  suit: RGB,
  impulse: THREE.Vector3,
) {
  const { world } = phys;
  const parts: Part[] = [];
  const joints: RAPIER.ImpulseJoint[] = [];
  const suitMat = clayMaterial({ color: suit, amp: 0.02, freq: 9 });
  const skinMat = clayMaterial({ color: SKIN, amp: 0.015, freq: 9 });
  const black = clayMaterial({ color: [0.06, 0.05, 0.05], amp: 0.004, freq: 12 });
  const white = clayMaterial({ color: [0.95, 0.95, 0.92], amp: 0.004, freq: 12 });
  const rot = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const local = (x: number, y: number, z: number) =>
    new THREE.Vector3(x, y, z).applyQuaternion(rot).add(feet);

  const make = (
    pos: THREE.Vector3,
    shape: RAPIER.ColliderDesc,
    mesh: THREE.Object3D,
    mass: number,
  ) => {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y, pos.z)
        .setRotation({ x: rot.x, y: rot.y, z: rot.z, w: rot.w })
        .setLinearDamping(0.4)
        .setAngularDamping(1.5),
    );
    world.createCollider(shape.setCollisionGroups(GROUPS).setDensity(mass).setFriction(0.9), body);
    scene.add(mesh);
    parts.push({ body, mesh });
    return body;
  };

  // busto
  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.6, 6, 14), suitMat);
  const torso = make(local(0, 0.75, 0), RAPIER.ColliderDesc.capsule(0.3, 0.28), torsoMesh, 1);
  // testa con naso e occhi
  const head = new THREE.Group();
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), skinMat));
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skinMat);
  nose.position.set(0, -0.02, -0.24);
  head.add(nose);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 8), white);
    eye.position.set(s * 0.09, 0.08, -0.2);
    // occhi a X: svenuto, da cartone animato
    const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.015, 0.015), black);
    x1.position.set(s * 0.09, 0.08, -0.265);
    x1.rotation.z = 0.8;
    const x2 = x1.clone();
    x2.rotation.z = -0.8;
    head.add(eye, x1, x2);
  }
  const headBody = make(local(0, 1.5, 0), RAPIER.ColliderDesc.ball(0.24), head, 0.8);
  const ball = (r: number, mat: THREE.Material, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat);
    m.scale.set(1, sy, sz);
    return m;
  };
  const hands = [-1, 1].map((s) =>
    make(local(s * 0.42, 0.85, 0), RAPIER.ColliderDesc.ball(0.1), ball(0.1, skinMat), 0.5),
  );
  const shoes = [-1, 1].map((s) =>
    make(local(s * 0.15, 0.1, 0), RAPIER.ColliderDesc.ball(0.12), ball(0.13, black, 0.6, 1.6), 0.6),
  );

  const joint = (a: RAPIER.RigidBody, anchorA: [number, number, number], b: RAPIER.RigidBody) => {
    const data = RAPIER.JointData.spherical(
      { x: anchorA[0], y: anchorA[1], z: anchorA[2] },
      { x: 0, y: 0, z: 0 },
    );
    joints.push(world.createImpulseJoint(data, a, b, true));
  };
  joint(torso, [0, 0.75, 0], headBody);
  hands.forEach((h, i) => joint(torso, [(i ? 1 : -1) * 0.42, 0.1, 0], h));
  shoes.forEach((f, i) => joint(torso, [(i ? 1 : -1) * 0.15, -0.65, 0], f));

  // la spinta dell'arresto, più un giro su sé stesso
  torso.applyImpulse({ x: impulse.x, y: impulse.y, z: impulse.z }, true);
  headBody.applyImpulse({ x: impulse.x * 0.6, y: impulse.y * 0.3, z: impulse.z * 0.6 }, true);
  torso.applyTorqueImpulse(
    { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: (Math.random() - 0.5) * 2 },
    true,
  );

  return {
    head,
    update() {
      for (const p of parts) {
        const t = p.body.translation();
        const r = p.body.rotation();
        p.mesh.position.set(t.x, t.y, t.z);
        p.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      }
    },
    dispose() {
      for (const j of joints) world.removeImpulseJoint(j, true);
      for (const p of parts) {
        world.removeRigidBody(p.body);
        scene.remove(p.mesh);
      }
      parts.length = 0;
    },
  };
}

export type Ragdoll = ReturnType<typeof createRagdoll>;
