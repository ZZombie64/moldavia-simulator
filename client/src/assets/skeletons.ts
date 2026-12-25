import * as THREE from 'three';

// Ogni pupazzo ha le sue ossa, e Three.js le passa alla scheda video con una texture che si crea da sola al primo
// disegno. Togliere il pupazzo dalla scena non la libera: si segnano tutti qui e si puliscono a fine fase.

const live: { skeleton: THREE.Skeleton; body: THREE.Object3D }[] = [];

export function bindSkeleton(body: THREE.SkinnedMesh, skeleton: THREE.Skeleton) {
  body.bind(skeleton, new THREE.Matrix4());
  live.push({ skeleton, body });
}

/**
 * Libera la texture delle ossa di chi non è più nella scena. Se uno di loro ci torna, Three.js la ricrea.
 * Restituisce quante ne ha liberate.
 */
export function freeSkeletons(scene: THREE.Scene) {
  let freed = 0;
  let kept = 0;
  for (const x of live) {
    let top = x.body;
    while (top.parent) top = top.parent;
    if (top === scene) live[kept++] = x;
    else if (x.skeleton.boneTexture) {
      x.skeleton.dispose();
      freed++;
    }
  }
  live.length = kept;
  return freed;
}
