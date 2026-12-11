import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { assetMesh } from '../assets';
import type { RGB } from '../render/clay';
import type { Physics } from '../world/physics';
import { SKIN } from './puppet';

// Ragdoll di plastilina: busto, testa, mani e piedi sono corpi rigidi di Rapier uniti da giunti
// sferici. Solo estetica, ognuno simula i suoi: cade, rotola giù per le scale, si affloscia.

/** urtano il mondo ma non fra loro */
const GROUPS = (0x0002 << 16) | 0x000d; // e il personaggio (0x0008) e la roba trascinata (0x0004)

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
  // il pupazzo della libreria a pezzi staccati: ogni pezzo ha il perno al centro del suo corpo rigido
  const doll = assetMesh('pupazzo', { variant: 'svenuto', colors: { tuta: suit, pelle: SKIN } }).tags;
  const piece = (tag: string) => {
    const g = doll[tag]!;
    g.removeFromParent();
    g.position.set(0, 0, 0);
    return g;
  };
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

  const torso = make(local(0, 0.75, 0), RAPIER.ColliderDesc.capsule(0.3, 0.28), piece('busto'), 1);
  // testa con naso e occhi a X: svenuto, da cartone animato
  const head = piece('testa');
  const headBody = make(local(0, 1.5, 0), RAPIER.ColliderDesc.ball(0.24), head, 0.8);
  const hands = (['s', 'd'] as const).map((side, i) =>
    make(local((i ? 1 : -1) * 0.42, 0.85, 0), RAPIER.ColliderDesc.ball(0.1), piece(`mano-${side}`), 0.5),
  );
  const shoes = (['s', 'd'] as const).map((side, i) =>
    make(local((i ? 1 : -1) * 0.15, 0.1, 0), RAPIER.ColliderDesc.ball(0.12), piece(`piede-${side}`), 0.6),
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

  // la spinta (arresto, macchina, colpo), più un giro su sé stesso
  // (è una velocità, non un impulso: i pezzi pesano pochi etti)
  for (const p of parts) p.body.setLinvel({ x: impulse.x, y: impulse.y, z: impulse.z }, true);
  headBody.setLinvel({ x: impulse.x * 1.15, y: impulse.y * 0.9, z: impulse.z * 1.15 }, true);
  const spin = () => (Math.random() - 0.5) * 6;
  torso.setAngvel({ x: spin(), y: spin() * 0.5, z: spin() }, true);

  return {
    head,
    /** dove sta il busto (per rialzarsi lì) */
    get torso() {
      const t = torso.translation();
      return new THREE.Vector3(t.x, t.y, t.z);
    },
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
