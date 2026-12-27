import * as THREE from 'three';
import {
  GARAGE_AT,
  LUXURY_IDS,
  garageOf,
  mulberry32,
  type GangState,
  type GarageState,
  type LuxuryId,
} from '@game/shared';
import { assetMesh } from '../assets';
import { NORTH, SOUTH, toWorld } from '../world/garage/layout';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';
import { aquarium } from './decor/aquarium';
import { cuckoo, grandfather } from './decor/clocks';
import { fairy, neon } from './decor/lamps';
import type { Animate, Live } from './decor/live';
import { PIECES, type Spot } from './decor/spots';
import { bar, fan, picture } from './decor/things';
import { poster } from './decor/poster';
import { tv } from './decor/tv';
import type { Act, Device } from './device';

/** come si muovono e cosa fanno con E; il biliardo fa da sé (billiards.ts) */
const LIFE: Partial<Record<LuxuryId, Animate>> = {
  poster,
  quadro: picture,
  lucine: fairy,
  cucu: cuckoo,
  ventilatore: fan,
  acquario: aquarium,
  pendolo: grandfather,
  bar,
  neon,
  tv,
};

/** da più lontano di così nessuno vede muoversi niente (m) */
const NEAR = 30;

/** Gli abbellimenti comprati dalla banda, nel garage che ha adesso: vivono e si usano con E (decor/) */
export class Luxury {
  private key = '';
  private take: (() => void)[] = [];
  private live: { id: LuxuryId; life: Live; at: THREE.Vector3 }[] = [];
  /** i numeri di GarageState.deco già visti: se cambiano, qualcuno ha usato qualcosa */
  private seen: GarageState['deco'] | null = null;
  lights: PointLight[] = [];
  devices: Device[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly phys: Physics,
    private readonly act: Act,
  ) {}

  sync(gang: GangState) {
    const level = garageOf(gang);
    const own = LUXURY_IDS.filter((id) => gang.luxury?.includes(id));
    const key = [level, ...own].join();
    if (key === this.key) return;
    this.key = key;
    for (const t of this.take) t();
    this.take = [];
    this.lights = [];
    this.live = [];
    this.devices = [];
    for (const id of own) for (const spot of PIECES[id].at[level] ?? []) this.put(id, spot);
  }

  /** now: l'ora del server (ms) */
  update(dt: number, state: GarageState, camera: THREE.Camera, now: number) {
    const { deco } = state;
    const near = Math.hypot(camera.position.x - GARAGE_AT.x, camera.position.z - GARAGE_AT.z);
    const t = Date.now() / 1000;
    const heard = new Set<LuxuryId>();
    for (const { id, life, at } of this.live) {
      const n = deco[id] ?? 0;
      // tre fili di lucine, un interruttore solo: il rumore lo fa il primo
      if (this.seen && (this.seen[id] ?? 0) !== n && !heard.has(id)) {
        heard.add(id);
        life.used?.([at.x, at.y, at.z], n);
      }
      if (near < NEAR) life.update?.(t, dt, n, { state, now });
      else life.off?.();
    }
    this.seen = { ...deco };
  }

  private put(id: LuxuryId, [x, y, z, yaw]: Spot) {
    const { asset, half, opts } = PIECES[id];
    const animate = LIFE[id];
    const m = assetMesh(asset, { rnd: mulberry32(1996), ...opts });
    const o = m.group;
    o.position.copy(toWorld(x, y, z));
    o.rotation.y = yaw;
    this.scene.add(o);
    o.updateMatrixWorld();
    const lights = m.lights.map((l) => ({
      pos: o.localToWorld(new THREE.Vector3(...l.pos)),
      col: new THREE.Vector3(...l.color).multiplyScalar(l.intensity),
      range: l.range,
    }));
    this.lights.push(...lights);
    if (animate) {
      const life = animate({ group: o, tags: m.tags, anchors: m.anchors, lights });
      const at = o.localToWorld(new THREE.Vector3(...life.look));
      this.live.push({ id, life, at });
      this.devices.push({
        points: [at],
        panel: life.panel,
        prompt: (s) => life.prompt(s.deco[id] ?? 0),
        use: () => {
          if (life.panel) return life.panel;
          life.mine?.();
          this.act({ do: 'deco', id });
        },
      });
    }
    // girato di un quarto, l'ingombro scambia i lati
    const side = yaw === NORTH || yaw === SOUTH;
    const c =
      half &&
      this.phys.box(
        o.position.x,
        y + half[1],
        o.position.z,
        side ? half[2] : half[0],
        half[1],
        side ? half[0] : half[2],
      );
    this.take.push(() => {
      this.live.find((l) => l.id === id)?.life.off?.();
      o.removeFromParent();
      if (c) this.phys.world.removeCollider(c, false);
    });
  }
}
