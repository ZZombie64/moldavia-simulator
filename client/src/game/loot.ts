import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import RAPIER from '@dimforge/rapier3d-compat';
import {
  ITEMS,
  rollApartment,
  shapeCells,
  type ItemKind,
  type ItemState,
  type WorldState,
} from '@game/shared';
import { clayMaterial, type RGB } from '../render/clay';
import type { ApartmentInfo, LootSpot, SpotKind } from '../world/apartment';
import { DOOR_H, DOOR_V0, DOOR_V1 } from '../world/apartment';
import type { Physics } from '../world/physics';
import { makeItemModel, itemCenterY } from './itemModels';

// Porte degli appartamenti e bottino nel mondo, sincronizzati con lo stato del server.
// Gli oggetti di un appartamento compaiono solo quando la sua porta è aperta.

const DOOR_W = DOOR_V1 - DOOR_V0;
const OPEN_ANGLE = (100 * Math.PI) / 180;
const REACH = 2.3;

interface Door {
  apt: ApartmentInfo;
  pivot: THREE.Group;
  collider: RAPIER.Collider | null;
  angle: number;
  target: number;
}

interface LootItem {
  id: string;
  kind: ItemKind;
  apt: string;
  home: { pos: THREE.Vector3; yaw: number; inPlace: boolean };
  obj: THREE.Object3D | null;
}

export type Target =
  | { type: 'door'; apt: ApartmentInfo; point: THREE.Vector3 }
  | { type: 'item'; id: string; kind: ItemKind; point: THREE.Vector3 };

const doorMat = clayMaterial({ vertexColors: true, amp: 0.006, freq: 8 });
// luccichio: ogni tanto gli oggetti di valore mandano un lampo, per farsi notare sotto il VHS
const glintMat = clayMaterial({ color: [1, 0.97, 0.85], unlit: true, amp: 0.01, freq: 6 });
const glintGeo = new THREE.OctahedronGeometry(0.05, 0);

function coloredBox(sx: number, sy: number, sz: number, x: number, y: number, z: number, c: RGB) {
  const g = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);
  const n = g.attributes.position!.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Porta in un pezzo solo: anta, maniglia, spioncino, imbottitura o lamiera secondo la serratura. */
function doorGeometry(lock: number, side: number) {
  const z = DOOR_W / 2;
  const parts: THREE.BufferGeometry[] = [];
  const leaf: RGB =
    lock === 2 ? [0.42, 0.43, 0.42] : lock === 1 ? [0.38, 0.19, 0.12] : [0.5, 0.35, 0.2];
  parts.push(coloredBox(0.07, DOOR_H - 0.02, DOOR_W - 0.02, 0, DOOR_H / 2, z, leaf));
  const face = -side * 0.045; // lato verso la scala
  if (lock === 1) {
    // finta pelle imbottita con i bottoni
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 3; c++)
        parts.push(
          coloredBox(0.02, 0.05, 0.05, face, 0.3 + r * 0.38, 0.17 + c * 0.28, [0.55, 0.45, 0.25]),
        );
  }
  if (lock === 2) {
    for (const y of [0.25, 1.0, 1.75])
      parts.push(coloredBox(0.02, 0.06, DOOR_W - 0.1, face, y, z, [0.3, 0.3, 0.3]));
    parts.push(coloredBox(0.03, 0.12, 0.08, face * 1.2, 1.15, DOOR_W - 0.15, [0.75, 0.65, 0.3]));
  }
  parts.push(coloredBox(0.1, 0.04, 0.14, face * 1.5, 1.0, DOOR_W - 0.12, [0.7, 0.7, 0.65])); // maniglia
  parts.push(coloredBox(0.02, 0.03, 0.03, face * 1.1, 1.55, z, [0.1, 0.1, 0.1])); // spioncino
  const merged = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

const PREFER: Record<string, SpotKind[]> = {
  televisore: ['tv', 'floor'],
  tappeto: ['carpet', 'floor'],
  samovar: ['surface', 'floor'],
  pelliccia: ['floor'],
};

/** Assegna a ogni oggetto dell'appartamento un posto, in modo deterministico. */
function placeItems(apt: ApartmentInfo, lootSeed: number): LootItem[] {
  const free: LootSpot[] = [...apt.spots];
  return rollApartment(lootSeed, apt.id).items.map((it) => {
    const cells = shapeCells(ITEMS[it.kind].shape).length;
    const prefer = PREFER[it.kind] ?? (cells >= 4 ? ['floor', 'surface'] : ['surface', 'floor']);
    let spot: LootSpot | undefined;
    for (const kind of prefer) {
      const c = free.filter((s) => s.kind === kind);
      if (c.length) {
        spot = c[it.spot % c.length]!;
        break;
      }
    }
    spot ??= free.find((s) => s.kind !== 'carpet' && s.kind !== 'tv');
    if (spot) free.splice(free.indexOf(spot), 1);
    const pos = spot
      ? spot.pos.clone()
      : apt.bounds.getCenter(new THREE.Vector3()).setY(apt.bounds.min.y + 0.12);
    const inPlace = spot?.kind === 'carpet' || (it.kind === 'pelliccia' && spot?.kind === 'floor');
    return {
      id: it.id,
      kind: it.kind,
      apt: apt.id,
      home: { pos, yaw: spot?.yaw ?? 0, inPlace },
      obj: null,
    };
  });
}

export function createLoot(scene: THREE.Scene, phys: Physics, apartments: ApartmentInfo[]) {
  const doors = new Map<string, Door>();
  const items = new Map<string, LootItem>();
  const byApt = new Map<string, LootItem[]>();
  let world: WorldState | null = null;

  for (const apt of apartments) {
    const pivot = new THREE.Group();
    pivot.position.copy(apt.hinge);
    const mesh = new THREE.Mesh(doorGeometry(apt.lock, apt.side), doorMat);
    pivot.add(mesh);
    scene.add(pivot);
    const closed = apt.lock === 0 ? apt.side * 0.12 : 0; // le porte senza chiave sono socchiuse
    pivot.rotation.y = closed;
    const c = apt.doorCenter;
    const collider = phys.box(c.x, c.y + 0.03, c.z, 0.06, DOOR_H / 2, DOOR_W / 2);
    doors.set(apt.id, { apt, pivot, collider, angle: closed, target: closed });
  }

  const show = (it: LootItem, state: ItemState | undefined) => {
    const visible = state ? state.at === 'world' : world?.openDoors.includes(it.apt);
    if (it.obj) {
      scene.remove(it.obj);
      it.obj = null;
    }
    if (!visible) return;
    const inPlace = !state && it.home.inPlace;
    const obj = makeItemModel(it.kind, inPlace);
    if (state?.at === 'world') {
      obj.position.set(...state.pos);
      obj.rotation.y = (it.id.length * 1.7) % 6.28;
    } else {
      obj.position.copy(it.home.pos);
      obj.rotation.y = it.home.yaw;
    }
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.name = 'glint';
    glint.position.y = ITEMS[it.kind].hands ? 0.7 : 0.25;
    glint.visible = false;
    obj.add(glint);
    scene.add(obj);
    it.obj = obj;
  };

  const openDoor = (id: string, instant: boolean) => {
    const d = doors.get(id);
    if (!d) return;
    // l'anta ruota verso l'interno dell'appartamento
    d.target = d.apt.side < 0 ? -OPEN_ANGLE : OPEN_ANGLE;
    if (instant) d.angle = d.target;
    if (d.collider) {
      phys.world.removeCollider(d.collider, false);
      d.collider = null;
    }
    for (const it of byApt.get(id) ?? []) show(it, world?.items[it.id]);
  };

  const tmp = new THREE.Vector3();
  let clock = 0;

  return {
    /** Nuova notte (o primo ingresso): porte e bottino come dice il server. */
    applyWorld(w: WorldState) {
      world = w;
      for (const it of items.values()) if (it.obj) scene.remove(it.obj);
      items.clear();
      byApt.clear();
      for (const d of doors.values()) {
        const closed = d.apt.lock === 0 ? d.apt.side * 0.12 : 0;
        d.angle = d.target = closed;
        d.pivot.rotation.y = closed;
        if (!d.collider) {
          const c = d.apt.doorCenter;
          d.collider = phys.box(c.x, c.y + 0.03, c.z, 0.06, DOOR_H / 2, DOOR_W / 2);
        }
        const list = placeItems(d.apt, w.lootSeed);
        byApt.set(d.apt.id, list);
        for (const it of list) items.set(it.id, it);
      }
      for (const id of w.openDoors) openDoor(id, true);
      for (const [id, s] of Object.entries(w.items)) {
        const it = items.get(id);
        if (it) show(it, s);
      }
    },
    onDoor(id: string) {
      openDoor(id, false);
    },
    onItem(id: string, state: ItemState | null) {
      const it = items.get(id);
      if (it) show(it, state ?? undefined);
    },
    isOpen: (id: string) => !!world?.openDoors.includes(id),
    kindOf: (id: string) => items.get(id)?.kind ?? null,
    apartments: () => [...doors.values()].map((d) => d.apt),

    update(dt: number) {
      clock += dt;
      for (const it of items.values()) {
        const gl = it.obj?.getObjectByName('glint');
        if (!gl) continue;
        const ph = (clock + (it.id.charCodeAt(it.id.length - 1) % 7) * 0.37) % 2.2;
        gl.visible = ph < 0.16;
        gl.rotation.y = clock * 6;
        gl.scale.setScalar(1 + ph * 6);
      }
      for (const d of doors.values()) {
        if (d.angle === d.target) continue;
        const step = dt * 3;
        d.angle =
          Math.abs(d.target - d.angle) < step
            ? d.target
            : d.angle + Math.sign(d.target - d.angle) * step;
        d.pivot.rotation.y = d.angle;
      }
    },

    /** Cosa si sta guardando, a portata di mano. */
    target(camera: THREE.Camera, exclude?: RAPIER.Collider): Target | null {
      const origin = camera.getWorldPosition(new THREE.Vector3());
      const dir = camera.getWorldDirection(new THREE.Vector3());
      let best: Target | null = null;
      let bestScore = Infinity;
      const consider = (p: THREE.Vector3, radius: number, make: () => Target, margin: number) => {
        tmp.copy(p).sub(origin);
        const along = tmp.dot(dir);
        if (along < 0.2 || along > REACH) return;
        const off = tmp.addScaledVector(dir, -along).length();
        if (off > radius) return;
        const score = off + along * 0.15;
        if (score >= bestScore) return;
        if (phys.blocked(origin, p, margin, exclude)) return;
        bestScore = score;
        best = make();
      };
      for (const d of doors.values()) {
        if (d.collider === null || origin.distanceToSquared(d.apt.doorCenter) > 9) continue;
        const p = d.apt.doorCenter.clone().setY(d.apt.doorCenter.y + 0.1);
        consider(p, 0.6, () => ({ type: 'door', apt: d.apt, point: p }), 0.35);
      }
      for (const it of items.values()) {
        if (!it.obj || origin.distanceToSquared(it.obj.position) > 9) continue;
        const p = it.obj.position.clone();
        p.y += it.home.inPlace && it.kind === 'tappeto' ? 0 : itemCenterY(it.kind);
        consider(
          p,
          ITEMS[it.kind].hands ? 0.45 : 0.25,
          () => ({ type: 'item', id: it.id, kind: it.kind, point: p }),
          0.3,
        );
      }
      return best;
    },
  };
}

export type Loot = ReturnType<typeof createLoot>;
