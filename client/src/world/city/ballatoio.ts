import * as THREE from 'three';
import { CITY_SEED, hashSeed, mulberry32 } from '@game/shared';
import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import { FLOOR_H, PALETTE, addLight, type BuildContext } from '../context';
import { BUILDINGS, entrances, type Building } from './plan';
import type { Stairwell } from './building';

// Il fuori del palazzo col ballatoio (docs/design.md, «Tipi di scala»), rifatto il 30 dicembre: una facciata tutta sua a
// campate (intonaco e fascia a smalto, grate, pilastri fino a terra, tettoia in cima), il portale attorno alla nicchia delle
// porte e, sulla testata di destra, la torre della scala: due rampe per piano, si parte da davanti e a ogni giro si è
// di nuovo sul ballatoio. Modelli in catalog/citta/scalaBallatoio.ts (blender/scale/casa_ballatoio.py).
// Sta nel contesto di fuori: c'è anche le notti che il palazzo è chiuso.

/** quanto sporge il ballatoio, quanto è larga una campata nel modello, mezza nicchia col suo portale */
const DEPTH = 1.4;
const BAY = 3.6;
const NICHE = 1.8;
/** la torre: larga, le due corsie (centro, dalla testata), fin dove vanno le rampe e il pianerottolo di mezzo */
export const TOWER = { w: 2.7, inner: 0.65, outer: 2.05, run: 2.7, back: 4 };
/** quanto muro lasciano libero i portoni chiusi del pianterreno */
const PORTONE = 0.98;

/** la fascia a smalto in basso, un colore per palazzo; l'intonaco è quello di tutto il palazzo (plan.ts) */
const BAND: Record<string, RGB> = {
  a12: [0.36, 0.25, 0.18],
  c8: [0.3, 0.33, 0.3],
  c11: [0.22, 0.32, 0.3],
};

/** sul marciapiede sotto al ballatoio o ai piedi della torre: lì non cresce niente */
export const underGallery = (x: number, z: number) =>
  BUILDINGS.some((b) => {
    if (b.stair !== 'ballatoio') return false;
    const [dx, dz] = [x - b.x, z - b.z - b.d / 2];
    const tower = dx > 0 && dx < b.w / 2 + TOWER.w + 0.15 && dx > b.w / 2;
    return (
      dz < DEPTH + (tower ? 0.5 : 0.25) &&
      dz > (tower ? -TOWER.back : 0) &&
      dx > -b.w / 2 &&
      dx < b.w / 2 + TOWER.w + 0.15
    );
  });

const LOOKS = ['vuoto', 'panni', 'piante', 'roba', 'toppa', 'panni', 'vuoto'];
const WALLS = ['raggi', 'cucina', 'tenda', 'raggi', 'cucina', 'cartone'];

/** i tratti di muro fra i buchi, divisi in campate quasi uguali: [centro, larghezza] */
function bays(half: number, gaps: [number, number][]) {
  const out: [number, number][] = [];
  let from = -half;
  for (const [a, b] of [...gaps, [half, half]].sort((p, q) => p[0]! - q[0]!) as [
    number,
    number,
  ][]) {
    const len = a - from;
    const n = Math.max(1, Math.round(len / BAY));
    if (len > 0.05) for (let i = 0; i < n; i++) out.push([from + ((i + 0.5) * len) / n, len / n]);
    from = b;
  }
  return out;
}

export function buildGallery(ctx: BuildContext, b: Building): NonNullable<Stairwell['gallery']> {
  const rnd = mulberry32(hashSeed(CITY_SEED, `ballatoio:${b.id}`));
  const pick = (list: string[]) => list[Math.floor(rnd() * list.length)]!;
  const front = b.z + b.d / 2;
  const west = b.x - b.w / 2;
  const east = b.x + b.w / 2;
  const yaw = -Math.PI / 2;
  const colors = { muro: b.color, fascia: BAND[b.id] ?? BAND.a12! };
  const doors = entrances(b.w);
  const niche = doors[b.open!]!;
  const hole: [number, number] = [niche - NICHE, niche + NICHE];
  const upper = bays(b.w / 2, [hole]);
  const ground = bays(b.w / 2, [
    hole,
    ...doors.filter((t) => t !== niche).map((t): [number, number] => [t - PORTONE, t + PORTONE]),
  ]);
  const rails: NonNullable<Stairwell['gallery']>['rails'] = [];
  const put = (id: string, t: number, y: number, variant?: string, w = BAY, model = BAY) =>
    stampAsset(ctx, id, b.x + t, y, front, yaw, {
      variant,
      colors: id === 'ballatoio-facciata' ? colors : undefined,
      stretch: [1, 1, w / model],
    });

  for (let k = 0; k < b.floors; k++) {
    const y = k * FLOOR_H;
    for (const [t, w] of k ? upper : ground) {
      put('ballatoio-facciata', t, y, k ? pick(WALLS) : 'terra', w);
      // il vetro: qualcuno è sveglio
      const lit = rnd() < 0.26;
      const tv = lit && rnd() < 0.3;
      const s = w / BAY;
      ctx.glow.box(
        b.x + t,
        y + 1.5,
        front + 0.02,
        1.2 * s,
        1.3,
        0.05,
        lit ? (tv ? [0.3, 0.42, 0.75] : PALETTE.litWindow) : PALETTE.darkWindow,
      );
      if (k) put('ballatoio', t, y, pick(LOOKS), w);
      if (k === b.floors - 1) put('ballatoio-tettoia', t, y + FLOOR_H - 0.02, undefined, w);
    }
    put('ballatoio-portale', niche, y);
    addLight(ctx, b.x + niche + 1.6, y + 1.95, front + 0.3, PALETTE.bulb, 0.8, 5);
    if (k) put('ballatoio', niche, y, 'vuoto');
    if (k === b.floors - 1) put('ballatoio-tettoia', niche, y + FLOOR_H - 0.02);
    // i pilastri fra una campata e l'altra, uno sull'altro fino a terra; ai due capi, a filo
    const edges = new Set(
      [...upper.flatMap(([t, w]) => [t - w / 2, t + w / 2]), ...hole].map((t) => +t.toFixed(3)),
    );
    for (const t of edges)
      put(
        'ballatoio-pilastro',
        THREE.MathUtils.clamp(t, -b.w / 2 + 0.16, b.w / 2 - 0.16),
        y,
        k ? 'piano' : 'terra',
      );

    // la torre della scala
    const last = k === b.floors - 1;
    stampAsset(ctx, 'scala-esterna', east, y, front, 0, {
      variant: k === 0 ? 'terra' : last ? 'cima' : 'piano',
    });
    addLight(ctx, east + 0.3, y + 1.95, front + 0.7, PALETTE.bulb, 1.3, 6.5);
    if (!k) continue;
    stampAsset(ctx, 'ballatoio-testa', west, y, front, yaw);
    const edge = east + TOWER.w;
    rails.push(
      {
        floor: k,
        a: new THREE.Vector3(west, y, front + DEPTH),
        b: new THREE.Vector3(edge, y, front + DEPTH),
        out: new THREE.Vector3(0, 0, 1),
      },
      {
        floor: k,
        a: new THREE.Vector3(west, y, front),
        b: new THREE.Vector3(west, y, front + DEPTH),
        out: new THREE.Vector3(-1, 0, 0),
      },
      {
        floor: k,
        a: new THREE.Vector3(edge, y, front),
        b: new THREE.Vector3(edge, y, front + DEPTH),
        out: new THREE.Vector3(1, 0, 0),
      },
    );
  }
  return { rails, east, zFront: front };
}
