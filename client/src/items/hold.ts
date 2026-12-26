import * as THREE from 'three';
import type { ItemKind } from '@game/shared';
import { VAN_BODY } from '../assets/catalog/veicoli/veicoli';
import { makeItemModel } from './itemModels';

// La roba caricata nel vano del furgone, solo da vedere: quante cose ci sono lo dice il server, dove stanno lo decide
// questo file. Ognuna va dove resta più in basso, dal fondo della cabina verso i portelloni; con gli scaffali la roba
// piccola sta sui ripiani. L'ordine è quello di carico: tirando giù l'ultima cosa le altre non si spostano.

const { x0, x1, z: SIDE, yFloor, yTop, archZ, archTop } = VAN_BODY.cargo;
const CELL = 0.08;
const NX = Math.floor((x1 - x0) / CELL);
const NZ = Math.floor((SIDE * 2) / CELL);
/** quanto più in là dell'asse arrivano i passaruota */
const ARCH = 0.46;
/** i ripiani (blender/furgone/carrozzeria.py, kit_scaffali): da dove cominciano, a che altezza, quanto ci sta in alto */
const SHELF = { z: 0.5, mid: 0.66, ys: [1.285, 0.9, 1.645], gap: 0.3, xs: [-1.25, -1.62, -1.99] };

interface Box {
  obj: THREE.Object3D;
  size: THREE.Vector3;
  /** dal punto d'origine del modello al centro della base */
  base: THREE.Vector3;
}

/** `wide`: quanto spazio c'è fra un fianco e l'altro */
function measured(kind: ItemKind, wide: number): Box {
  const obj = makeItemModel(kind);
  const box = new THREE.Box3().setFromObject(obj);
  let size = box.getSize(new THREE.Vector3());
  // la roba lunga si mette di traverso al vano, cioè nel senso della marcia
  if (size.z > size.x) {
    obj.rotation.y = Math.PI / 2;
    obj.updateMatrixWorld(true);
    box.setFromObject(obj);
    size = box.getSize(size);
  }
  const k = Math.min(1, (x1 - x0 - 0.1) / size.x, wide / size.z);
  if (k < 1) {
    obj.scale.multiplyScalar(k);
    obj.updateMatrixWorld(true);
    box.setFromObject(obj);
    size = box.getSize(size);
  }
  const base = box.getCenter(new THREE.Vector3()).setY(box.min.y);
  return { obj, size, base };
}

export function createHold(parent: THREE.Object3D) {
  const root = new THREE.Group();
  root.name = 'carico';
  parent.add(root);
  let key = '';

  /** il fondo del vano: quanto è già alto in ogni quadretto */
  function floorPlan(shelves: boolean) {
    const tops = new Float32Array(NX * NZ);
    for (let i = 0; i < NX; i++)
      for (let k = 0; k < NZ; k++) {
        const x = x0 + (i + 0.5) * CELL;
        const side = Math.abs(-SIDE + (k + 0.5) * CELL);
        const arch = side > archZ && Math.abs(x - VAN_BODY.axleRear) < ARCH;
        tops[i * NZ + k] = shelves && side > SHELF.z ? yTop : arch ? archTop : yFloor;
      }
    return tops;
  }

  function drop({ obj, size, base }: Box, tops: Float32Array) {
    const w = Math.min(NX, Math.ceil(size.x / CELL));
    const d = Math.min(NZ, Math.ceil(size.z / CELL));
    let best = { y: Infinity, i: 0, k: 0 };
    // dalla paratia verso i portelloni, e dai fianchi verso il mezzo
    for (let i = NX - w; i >= 0; i--)
      for (let n = 0; n <= NZ - d; n++) {
        const k = n % 2 ? NZ - d - (n - 1) / 2 : n / 2;
        let y = 0;
        for (let a = i; a < i + w; a++)
          for (let b = k; b < k + d; b++) y = Math.max(y, tops[a * NZ + b]!);
        if (y < best.y - 0.01) best = { y, i, k };
      }
    // pieno fino al tetto: la roba si schiaccia in cima
    const y = Math.min(best.y, yTop - size.y);
    for (let a = best.i; a < best.i + w; a++)
      for (let b = best.k; b < best.k + d; b++) tops[a * NZ + b] = y + size.y;
    obj.position.set(
      x0 + (best.i + w / 2) * CELL - base.x,
      y - base.y,
      -SIDE + (best.k + d / 2) * CELL - base.z,
    );
  }

  return {
    sync(items: { id: string; kind: ItemKind }[], shelves: boolean) {
      const now = JSON.stringify([shelves, items.map((i) => i.id)]);
      if (now === key) return;
      key = now;
      root.clear();
      const tops = floorPlan(shelves);
      let onShelf = 0;
      const spots = shelves ? SHELF.ys.length * SHELF.xs.length * 2 : 0;
      for (const { kind } of items) {
        const b = measured(kind, (shelves ? SHELF.z : archZ) * 2 - 0.08);
        const { size, base } = b;
        if (onShelf < spots && size.y < SHELF.gap && size.x < 0.38 && size.z < 0.32) {
          const n = onShelf++;
          const x = SHELF.xs[(n >> 1) % SHELF.xs.length]!;
          const y = SHELF.ys[Math.floor(n / (2 * SHELF.xs.length))]!;
          b.obj.position.set(x - base.x, y - base.y, (n % 2 ? 1 : -1) * SHELF.mid - base.z);
        } else drop(b, tops);
        root.add(b.obj);
      }
    },
  };
}
