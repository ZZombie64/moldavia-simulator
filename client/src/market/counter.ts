import * as THREE from 'three';
import { MARKET_CASHIER, type GroceryId, type MarketToolId, type Vec3 } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { filippServes } from '../npc/clerks';

// Il bancone dello Sputnik mentre si compra (Phil, 27 dicembre): quello che si guarda sul foglio sta lì davanti e gira,
// lo vede solo chi compra. A ogni acquisto Filipp lo porge e finisce a chi ha pagato: questo lo vedono tutti.

export type Good = GroceryId | MarketToolId;
/** il piano davanti a Filipp, dalla parte dei clienti */
const SPOT = new THREE.Vector3(MARKET_CASHIER[0] + 1.22, 1.275, MARKET_CASHIER[2] - 0.02);
/** dove lo prende Filipp, sotto il banco */
const UNDER = new THREE.Vector3(MARKET_CASHIER[0] + 0.5, 1.12, MARKET_CASHIER[2] - 0.05);
/** quanto si ingrandisce e quanto sta più su l'oggetto in mostra */
const SHOWN = 1.25;
/** da sotto il banco al piano, una sosta, e poi a chi ha comprato (s) */
const SALE = { up: 0.4, rest: 0.55, end: 1.15 };

const model = (id: Good) => {
  const m = assetMesh('spesa', { variant: id, tiny: true }).group;
  const box = new THREE.Box3().setFromObject(m);
  // gira attorno al suo mezzo
  const mid = box.getCenter(new THREE.Vector3());
  m.position.set(-mid.x, -box.min.y, -mid.z);
  const g = new THREE.Group();
  g.add(m);
  return g;
};
const { smoothstep } = THREE.MathUtils;

export function createCounter(scene: THREE.Scene, camera: THREE.Camera) {
  let shown: { id: Good; obj: THREE.Group; age: number } | null = null;
  const sales: { obj: THREE.Group; t: number; to: () => THREE.Vector3 }[] = [];
  const clear = () => {
    if (shown) scene.remove(shown.obj);
    shown = null;
  };
  const at = new THREE.Vector3();
  return {
    /** quello che si sta guardando sul foglio (null = foglio chiuso) */
    show(id: Good | null) {
      if (shown?.id === id) return;
      clear();
      if (!id) return;
      const obj = model(id);
      obj.scale.setScalar(0.01);
      obj.position.copy(SPOT);
      scene.add(obj);
      shown = { id, obj, age: 0 };
    },
    /** venduto: Filipp lo tira su e va a chi l'ha comprato (`to` null = sono io) */
    sell(id: Good, to: Vec3 | null) {
      const obj = model(id);
      scene.add(obj);
      const chest = to && new THREE.Vector3(to[0], to[1] + 1, to[2]);
      sales.push({ obj, t: 0, to: () => chest ?? camera.localToWorld(at.set(0, -0.45, -0.25)) });
      filippServes();
      // chi compra sente già la sua cassa (sfx.markPurchase)
      if (to) sfx.till(SPOT.toArray());
    },
    update(dt: number) {
      if (shown) {
        shown.age += dt;
        const { obj, age } = shown;
        // spunta con un saltino, poi gira piano
        const k = smoothstep(age, 0, 0.22);
        obj.scale.setScalar(SHOWN * (k + Math.sin(k * Math.PI) * 0.12));
        obj.position.y = SPOT.y + Math.sin(smoothstep(age, 0, 0.35) * Math.PI) * 0.05;
        obj.rotation.y = 0.35 + age * 0.9;
        // mentre ne passa uno venduto, quello in mostra gli fa posto
        obj.visible = !sales.length;
      }
      for (let i = sales.length - 1; i >= 0; i--) {
        const s = sales[i]!;
        s.t += dt;
        if (s.t >= SALE.end) {
          scene.remove(s.obj);
          sales.splice(i, 1);
          continue;
        }
        const up = smoothstep(s.t, 0, SALE.up);
        const go = smoothstep(s.t, SALE.rest, SALE.end);
        s.obj.position.lerpVectors(UNDER, SPOT, up);
        s.obj.position.y += Math.sin(up * Math.PI) * 0.16;
        s.obj.position.lerp(s.to(), go);
        s.obj.position.y += Math.sin(go * Math.PI) * 0.12;
        s.obj.rotation.y = 0.35 + (1 - up) * 1.6 + go * 1.2;
        s.obj.scale.setScalar(1.1 * (1 - go * 0.55));
      }
    },
    dispose() {
      clear();
      for (const s of sales) scene.remove(s.obj);
      sales.length = 0;
    },
  };
}

/** da dove si guarda il bancone col foglio aperto: l'oggetto a sinistra, il foglio copre la destra */
export function frameCounter(camera: THREE.PerspectiveCamera) {
  camera.position.set(SPOT.x + 0.74, SPOT.y + 0.4, SPOT.z + 0.04);
  camera.lookAt(SPOT.x, SPOT.y + 0.16, SPOT.z);
  camera.translateX(0.19);
}
