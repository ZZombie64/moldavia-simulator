import * as THREE from 'three';
import { assetMesh } from '../assets';
import { clayMaterial } from '../render/clay';
import type { Stairwell } from '../world/city/building';

// I vetri delle guardiole (la scala con la portinaia). Cotti nella città diventerebbero scuri come tutti gli altri
// (assets/index.ts, stampAsset), e lei non si vedrebbe: qui sono lastre trasparenti a parte. Si disegnano dopo le cose
// piene, quindi lei resta sempre dietro al vetro, e non fanno ombra (render/clay.ts scarta il trasparente nelle mappe).
// Gli urti restano quelli della guardiola: per i colpi il vetro è un muro.

/** quanto copre una lastra: polvere e riflessi sono altre lastre sopra, quindi lì si vede un po' di meno */
const HAZE = 0.13;

export function createBooths(
  scene: THREE.Scene,
  wells: Pick<Stairwell, 'bi' | 'porter'>[],
  /** il palazzo è aperto: chiuso, dietro il portone c'è un muro pieno */
  isOpen: (bi: number) => boolean,
) {
  // stessa grana dei muri dentro (world/city/city.ts, IN): il vetro ondeggia col suo telaio
  const pane = clayMaterial({ vertexColors: true, amp: 0.007, freq: 3, opacity: HAZE });
  const list = wells.flatMap(({ bi, porter }) => {
    if (!porter?.booth) return [];
    const { group } = assetMesh('guardiola-vetri');
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.material = pane;
    });
    group.position.copy(porter.booth);
    group.rotation.y = porter.yaw;
    scene.add(group);
    return [{ bi, group }];
  });
  const update = () => {
    for (const b of list) b.group.visible = isOpen(b.bi);
  };
  update();
  return {
    update,
    dispose() {
      for (const b of list) {
        b.group.removeFromParent();
        b.group.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
      }
      pane.dispose();
    },
  };
}
