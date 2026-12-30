import * as THREE from 'three';
import type { CarKind, ItemKind } from '@game/shared';
import { VAN_BODY } from '../assets/catalog/veicoli/veicoli';
import { DECK, HALF } from '../vehicles/car/data';
import { makeItemModel } from './itemModels';

// La roba caricata dietro, nel baule o nel vano del furgone, solo da vedere: quante cose ci sono lo dice il server, dove
// stanno lo decide questo file. Ognuna va dove resta più in basso: nel furgone dalla cabina verso i portelloni (con gli
// scaffali la roba piccola sta sui ripiani), nel baule dalla coda verso il lunotto, così sporge dove il coperchio è alto.
// L'ordine è quello di carico: tirando giù l'ultima cosa le altre non si spostano.

/** dove ci sta la roba, da terra: x avanti, `side` mezza larghezza; `arch` i passaruota */
interface Bay {
  x0: number;
  x1: number;
  side: number;
  floor: number;
  top: number;
  arch: { z: number; top: number; x: number; reach: number };
  /** si comincia dalla parte del muso */
  fromFront: boolean;
}
const V = VAN_BODY.cargo;
const VANO: Bay = {
  x0: V.x0,
  x1: V.x1,
  side: V.z,
  floor: V.yFloor,
  top: V.yTop,
  arch: { z: V.archZ, top: V.archTop, x: VAN_BODY.axleRear, reach: 0.46 },
  fromFront: true,
};
/** il baule (vehicles/car/panels.ts, boot): sopra il bordo la roba sporge, e il coperchio resta alzato */
const BAULE: Bay = {
  x0: 0.06 - HALF.x,
  x1: DECK - 0.04,
  side: HALF.z - 0.07,
  floor: 0.37,
  top: 1.12,
  arch: { z: 0.54, top: 0.76, x: DECK - 0.08, reach: 0.1 },
  fromFront: false,
};
const BAYS: Record<CarKind, Bay> = { berlina: BAULE, fuga: BAULE, furgone: VANO };
/** il bordo del baule, e quanto si alza il coperchio al massimo per la roba che sporge (rad) */
const RIM = 0.88;
const AJAR = 0.55;
const CELL = 0.08;
/** i ripiani (blender/furgone/carrozzeria.py, kit_scaffali): da dove cominciano, a che altezza, quanto ci sta in alto */
const SHELF = { z: 0.5, mid: 0.66, ys: [1.285, 0.9, 1.645], gap: 0.3, xs: [-1.25, -1.62, -1.99] };

interface Box {
  obj: THREE.Object3D;
  size: THREE.Vector3;
  /** dal punto d'origine del modello al centro della base */
  base: THREE.Vector3;
}

/** `wide`: quanto spazio c'è fra un fianco e l'altro */
function measured(kind: ItemKind, wide: number, bay: Bay): Box {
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
  const k = Math.min(
    1,
    (bay.x1 - bay.x0 - 0.1) / size.x,
    wide / size.z,
    (bay.top - bay.floor) / size.y,
  );
  if (k < 1) {
    obj.scale.multiplyScalar(k);
    obj.updateMatrixWorld(true);
    box.setFromObject(obj);
    size = box.getSize(size);
  }
  const base = box.getCenter(new THREE.Vector3()).setY(box.min.y);
  return { obj, size, base };
}

export function createHold(parent: THREE.Object3D, ajar: (rad: number) => void) {
  const root = new THREE.Group();
  root.name = 'carico';
  parent.add(root);
  let key = '';

  /** il fondo del vano: quanto è già alto in ogni quadretto */
  function floorPlan(bay: Bay, shelves: boolean) {
    const nx = Math.floor((bay.x1 - bay.x0) / CELL);
    const nz = Math.floor((bay.side * 2) / CELL);
    const tops = new Float32Array(nx * nz);
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < nz; k++) {
        const x = bay.x0 + (i + 0.5) * CELL;
        const side = Math.abs(-bay.side + (k + 0.5) * CELL);
        const arch = side > bay.arch.z && Math.abs(x - bay.arch.x) < bay.arch.reach;
        tops[i * nz + k] = shelves && side > SHELF.z ? bay.top : arch ? bay.arch.top : bay.floor;
      }
    return { tops, nx, nz };
  }

  /** la posa dove sta più in basso; torna fin dove arriva */
  function drop(
    { obj, size, base }: Box,
    { x0, side: SIDE, top: yTop, fromFront }: Bay,
    { tops, nx: NX, nz: NZ }: ReturnType<typeof floorPlan>,
  ) {
    const w = Math.min(NX, Math.ceil(size.x / CELL));
    const d = Math.min(NZ, Math.ceil(size.z / CELL));
    let best = { y: Infinity, i: 0, k: 0 };
    // dalla parte da cui si comincia, e dai fianchi verso il mezzo
    for (let m = 0; m <= NX - w; m++) {
      const i = fromFront ? NX - w - m : m;
      for (let n = 0; n <= NZ - d; n++) {
        const k = n % 2 ? NZ - d - (n - 1) / 2 : n / 2;
        let y = 0;
        for (let a = i; a < i + w; a++)
          for (let b = k; b < k + d; b++) y = Math.max(y, tops[a * NZ + b]!);
        if (y < best.y - 0.01) best = { y, i, k };
      }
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
    return y + size.y;
  }

  return {
    sync(items: { id: string; kind: ItemKind }[], car: CarKind, rack: boolean) {
      const bay = BAYS[car];
      const shelves = rack && car === 'furgone';
      const now = JSON.stringify([car, shelves, items.map((i) => i.id)]);
      if (now === key) return;
      key = now;
      root.clear();
      const plan = floorPlan(bay, shelves);
      let high = 0;
      let onShelf = 0;
      const spots = shelves ? SHELF.ys.length * SHELF.xs.length * 2 : 0;
      for (const { kind } of items) {
        const wide = shelves ? SHELF.z : car === 'furgone' ? bay.arch.z : bay.side;
        const b = measured(kind, wide * 2 - 0.08, bay);
        const { size, base } = b;
        if (onShelf < spots && size.y < SHELF.gap && size.x < 0.38 && size.z < 0.32) {
          const n = onShelf++;
          const x = SHELF.xs[(n >> 1) % SHELF.xs.length]!;
          const y = SHELF.ys[Math.floor(n / (2 * SHELF.xs.length))]!;
          b.obj.position.set(x - base.x, y - base.y, (n % 2 ? 1 : -1) * SHELF.mid - base.z);
        } else high = Math.max(high, drop(b, bay, plan));
        root.add(b.obj);
      }
      ajar(car === 'furgone' ? 0 : AJAR * Math.max(0, Math.min(1, (high - RIM) / (bay.top - RIM))));
    },
  };
}
