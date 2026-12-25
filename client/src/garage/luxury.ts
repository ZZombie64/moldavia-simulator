import * as THREE from 'three';
import {
  BILLIARD,
  GARAGE_AT,
  GARAGE_LEVELS,
  LUXURY,
  LUXURY_IDS,
  garageOf,
  mulberry32,
  type GangState,
  type GarageLevel,
  type LuxuryId,
} from '@game/shared';
import { assetMesh, type AssetOpts } from '../assets';
import { EAST, NORTH, SOUTH, WEST, toWorld } from '../world/garage/layout';
import type { PointLight } from '../render/lights';
import type { Physics } from '../world/physics';

/** un posto: coordinate di world/garage/layout.ts, e da che parte guarda */
type Spot = [x: number, y: number, z: number, yaw: number];
interface Piece {
  asset: string;
  /** dove sta in ogni garage in cui c'è */
  at: Partial<Record<GarageLevel, Spot[]>>;
  /** ingombro da fermo, com'è girato lui (davanti +x): mezze misure */
  half?: [number, number, number];
  opts?: AssetOpts;
}

const PIECES: Record<LuxuryId, Piece> = {
  quadro: {
    asset: 'quadro',
    opts: { variant: 'paesaggio' },
    at: {
      1: [[-22.33, 0, -2.1, WEST]],
      2: [[-21.33, 0.35, 0, WEST]],
      3: [[-13.2, 0.15, 5.67, NORTH]],
    },
  },
  lucine: {
    asset: 'lucine-natale',
    at: {
      1: [
        [-22.34, 2.3, -3.4, WEST],
        [-22.34, 2.3, -0.2, WEST],
        [-22.34, 2.3, 3.0, WEST],
      ],
      2: [
        [-29.67, 2.6, 3.9, EAST],
        [-21.33, 2.6, -1.6, WEST],
        [-21.33, 2.6, 1.6, WEST],
      ],
      3: [
        [-10.63, 3.15, 2.2, WEST],
        [-10.63, 3.15, -1.0, WEST],
        [-13.0, 3.15, 5.67, NORTH],
      ],
    },
  },
  cucu: {
    asset: 'cucu',
    at: {
      1: [[-23.0, 0, 5.67, NORTH]],
      2: [[-21.33, 0, 1.4, WEST]],
      3: [[-16.6, 0, 5.67, NORTH]],
    },
  },
  ventilatore: {
    asset: 'ventilatore',
    half: [0.2, 0.6, 0.2],
    at: { 2: [[-21.75, 0, -1.35, SOUTH]], 3: [[-16.3, 0, 4.7, NORTH]] },
  },
  acquario: {
    asset: 'acquario',
    half: [0.2, 0.55, 0.42],
    opts: { variant: 'intero' },
    at: { 2: [[-21.55, 0, 2.35, WEST]], 3: [[-14.0, 0, -5.42, SOUTH]] },
  },
  pendolo: {
    asset: 'orologio-pendolo',
    half: [0.15, 0.95, 0.25],
    at: { 3: [[-10.8, 0, -4.4, WEST]] },
  },
  bar: {
    asset: 'mobile-bar',
    half: [0.25, 0.6, 0.5],
    opts: { variant: 'aperto' },
    at: { 3: [[-10.9, 0, -0.75, WEST]] },
  },
  neon: { asset: 'insegna-neon', at: { 3: [[-12.3, 2.8, -5.68, SOUTH]] } },
  tv: {
    asset: 'televisore-grande',
    half: [0.33, 0.87, 0.81],
    at: { 3: [[-10.97, 0.02, 2.6, WEST]] },
  },
  biliardo: {
    asset: 'biliardo',
    half: [0.72, 0.46, 1.3],
    at: { 3: [[BILLIARD.x - GARAGE_AT.x, 0.03, BILLIARD.z - GARAGE_AT.z, NORTH]] },
  },
};
for (const id of LUXURY_IDS)
  for (const level of GARAGE_LEVELS)
    if (level >= LUXURY[id].garage !== !!PIECES[id].at[level])
      throw new Error(`${id}: il posto nel garage ${level} non torna col prezzo (LUXURY)`);

/** Gli abbellimenti comprati dalla banda, nel garage che ha adesso */
export class Luxury {
  private key = '';
  private take: (() => void)[] = [];
  lights: PointLight[] = [];

  constructor(
    private readonly scene: THREE.Scene,
    private readonly phys: Physics,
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
    for (const id of own) for (const spot of PIECES[id].at[level] ?? []) this.put(PIECES[id], spot);
  }

  private put({ asset, half, opts }: Piece, [x, y, z, yaw]: Spot) {
    const { group: o, lights } = assetMesh(asset, { rnd: mulberry32(1996), ...opts });
    o.position.copy(toWorld(x, y, z));
    o.rotation.y = yaw;
    this.scene.add(o);
    o.updateMatrixWorld();
    for (const l of lights)
      this.lights.push({
        pos: o.localToWorld(new THREE.Vector3(...l.pos)),
        col: new THREE.Vector3(...l.color).multiplyScalar(l.intensity),
        range: l.range,
      });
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
      o.removeFromParent();
      if (c) this.phys.world.removeCollider(c, false);
    });
  }
}
