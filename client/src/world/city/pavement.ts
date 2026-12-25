import * as THREE from 'three';
import type { RGB } from '../../render/clay';
import type { StaticBatch } from '../batch';
import type { BuildContext } from '../context';
import { HALF } from './plan';
import type { RoadNet } from './roads';
import { asphaltColor, dirtColor, walkColor } from './suolo';

// Asfalto, terra battuta e marciapiedi, di qualunque forma siano le strade. Per ogni punto si calcola
// quanto manca al bordo della strada: dove è negativo c'è la carreggiata, poco oltre il marciapiede. Il
// disegno esce da una griglia tagliata su quei bordi: curve, incroci a T e angoli tondi vengono da sé.

/** lato delle celle, in metri */
const CELL = 1;
/** lato dei riquadri in cui si divide la geometria: un divisore di quelli di StaticBatch */
const TILE = 32;
/** quanto si allargano gli angoli di un incrocio, per metro di larghezza della strada più stretta */
const CORNER = 0.8;
/** quote: terra sotto, asfalto sopra; il marciapiede si sale coi piedi */
const DIRT_Y = 0.03;
const ASPHALT_Y = 0.04;
const WALK_Y = 0.12;
const FAR = 1e3;

/** il più piccolo dei due, con l'angolo smussato dove si somigliano */
const blend = ([a, b, wa, wb]: number[]) => {
  const corner = Math.min(wa!, wb!) * CORNER;
  const h = Math.max(0, corner - Math.abs(a! - b!)) / corner;
  return Math.min(a!, b!) - (h * h * corner) / 4;
};
/** oltre questa distanza dal marciapiede una strada non conta */
const reach = (net: RoadNet) => Math.max(...net.roads.map((r) => r.w)) * CORNER + 1;

/** Quanto manca, in un punto, al bordo di ogni cosa (negativo: ci si è sopra). */
export interface Edges {
  /** l'asfalto */
  asphalt: number;
  /** asfalto o terra: il cordolo */
  road: number;
  /** il bordo esterno del marciapiede */
  walk: number;
}

/** Misura i bordi delle strade di una rete. */
export function createEdges(net: RoadNet): (x: number, z: number) => Edges {
  const ends = net.lines.map((l, i) =>
    [0, l.len].map((s) =>
      net.junctions.some((c) => c.arms.some((a) => a.road === i && Math.abs(a.s - s) < 1)),
    ),
  );
  // i due più vicini di ogni tipo bastano: tre strade nello stesso angolo non capitano
  const two = [0, 1, 2].map(() => [FAR, FAR, 1, 1]);
  const put = (k: number, v: number, w: number) => {
    const t = two[k]!;
    if (v < t[0]!) ((t[1] = t[0]!), (t[3] = t[2]!), (t[0] = v), (t[2] = w));
    else if (v < t[1]!) ((t[1] = v), (t[3] = w));
  };
  const far = reach(net);
  return (x, z) => {
    for (const t of two) t[0] = t[1] = FAR;
    net.roads.forEach((r, i) => {
      if (!net.near(i, x, z, r.w / 2 + r.walk + far)) return;
      const line = net.lines[i]!;
      const n = line.nearest(x, z);
      let d = n.d;
      const end = n.s <= 0 ? 0 : n.s >= line.len ? 1 : -1;
      if (end >= 0 && ends[end]) {
        // finisce su un'altra strada: oltre il capo sparisce in fretta, se no dall'altra parte
        // dell'incrocio farebbe la pancia
        const q = line.at(end ? line.len : 0);
        const past = ((x - q.x) * q.dx + (z - q.z) * q.dz) * (end ? 1 : -1);
        const side = Math.abs((z - q.z) * q.dx - (x - q.x) * q.dz);
        d = Math.max(side, past * 2.5);
      }
      const v = d - r.w / 2;
      if (!r.dirt) put(0, v, r.w);
      put(1, v, r.w);
      put(2, v - r.walk, r.w);
    });
    return {
      asphalt: blend(two[0]!),
      road: blend(two[1]!),
      walk: blend(two[2]!),
    };
  };
}

/** un vertice della griglia coi suoi bordi: [x, z, ...valori] */
type V = number[];
/** Tiene la parte del poligono dove il valore `k` (per `sign`) è negativo o zero. */
function clip(poly: V[], k: number, sign: 1 | -1): V[] {
  const out: V[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    const [va, vb] = [a[k]! * sign, b[k]! * sign];
    if (va <= 0) out.push(a);
    if (va * vb < 0) {
      const t = va / (va - vb);
      const q = a.map((v, j) => v + (b[j]! - v) * t);
      q[k] = 0; // esatto: da qui si riconosce il bordo
      out.push(q);
    }
  });
  return out;
}

/** Triangoli di un pezzo solo (asfalto, terra o marciapiede), in un riquadro della città. */
class Patch {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly idx: number[] = [];
  /** i vertici piatti già messi, per posizione al millimetro */
  private readonly seen = new Map<number, number>();

  constructor(
    private readonly ox: number,
    private readonly oz: number,
  ) {}

  flat(poly: V[], y: number) {
    const v = poly.map(([x, z]) => {
      const key = Math.round((x! + HALF) * 1e3) * 1e6 + Math.round((z! + HALF) * 1e3);
      let at = this.seen.get(key);
      if (at === undefined) {
        this.seen.set(key, (at = this.pos.length / 3));
        this.pos.push(x! - this.ox, y, z! - this.oz);
        this.nor.push(0, 1, 0);
      }
      return at;
    });
    for (let i = 2; i < v.length; i++) {
      const [a, b, c] = [v[0]!, v[i]!, v[i - 1]!];
      // ritagli più piccoli di un millimetro: niente triangolo
      if (a !== b && b !== c && a !== c) this.idx.push(a, b, c);
    }
  }

  /** muretto verticale da y 0 a `y` sotto il lato a → b di un poligono percorso come la griglia */
  wall([ax, az]: V, [bx, bz]: V, y: number) {
    const l = Math.hypot(bx! - ax!, bz! - az!);
    if (l < 1e-6) return;
    const at = this.pos.length / 3;
    const [nx, nz] = [(bz! - az!) / l, -(bx! - ax!) / l];
    for (const [x, z] of [
      [ax!, az!],
      [bx!, bz!],
    ] as const)
      for (const h of [0, y]) {
        this.pos.push(x - this.ox, h, z - this.oz);
        this.nor.push(nx, 0, nz);
      }
    this.idx.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
  }

  /** `color`: il colore di ogni vertice, dalla posizione nel mondo; `wall` = il fianco del cordolo */
  into(batch: StaticBatch, color: (x: number, z: number, wall: boolean) => RGB) {
    if (!this.idx.length) return;
    const c = new Float32Array(this.pos.length);
    for (let i = 0; i < c.length; i += 3)
      c.set(color(this.pos[i]! + this.ox, this.pos[i + 2]! + this.oz, !this.nor[i + 1]), i);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2),
    );
    g.setIndex(this.idx);
    batch.add(g, new THREE.Matrix4().makeTranslation(this.ox, 0, this.oz), c);
    g.dispose();
  }

  /** lo stesso, da calpestare */
  collide(ctx: BuildContext) {
    if (!this.idx.length) return;
    const { RAPIER, world } = ctx.phys;
    world.createCollider(
      RAPIER.ColliderDesc.trimesh(
        new Float32Array(this.pos),
        new Uint32Array(this.idx),
      ).setTranslation(this.ox, 0, this.oz),
    );
  }
}

const [ASPHALT_K, ROAD_K, WALK_K] = [2, 3, 4];

/** Stende carreggiate e marciapiedi di tutta la rete. */
export function buildPavement(ctx: BuildContext, net: RoadNet) {
  const edges = createEdges(net);
  const far = reach(net);
  for (let tz = -HALF; tz < HALF; tz += TILE)
    for (let tx = -HALF; tx < HALF; tx += TILE) {
      const n = Math.min(TILE, HALF - tx) / CELL;
      const m = Math.min(TILE, HALF - tz) / CELL;
      // niente strade qui attorno: si passa oltre
      if (!net.roads.some((r, i) => net.near(i, tx + 16, tz + 16, 16 + r.w / 2 + r.walk + far)))
        continue;
      const grid: V[][] = Array.from({ length: m + 1 }, (_, j) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const [x, z] = [tx + i * CELL, tz + j * CELL];
          const e = edges(x, z);
          return [x, z, e.asphalt, e.road, e.walk];
        }),
      );
      const [ox, oz] = [tx + TILE / 2, tz + TILE / 2];
      const asphalt = new Patch(ox, oz);
      const dirt = new Patch(ox, oz);
      const walk = new Patch(ox, oz);
      for (let j = 0; j < m; j++)
        for (let i = 0; i < n; i++) {
          const cell = [grid[j]![i]!, grid[j]![i + 1]!, grid[j + 1]![i + 1]!, grid[j + 1]![i]!];
          if (cell.every((v) => v[WALK_K]! > 0 && v[ROAD_K]! > 0)) continue;
          const a = clip(cell, ASPHALT_K, 1);
          if (a.length > 2) asphalt.flat(a, ASPHALT_Y);
          const d = clip(clip(cell, ROAD_K, 1), ASPHALT_K, -1);
          if (d.length > 2) dirt.flat(d, DIRT_Y);
          const w = clip(clip(cell, WALK_K, 1), ROAD_K, -1);
          if (w.length < 3) continue;
          walk.flat(w, WALK_Y);
          // il cordolo verso la strada e il bordo verso il prato
          w.forEach((p, k) => {
            const q = w[(k + 1) % w.length]!;
            if ((p[ROAD_K] === 0 && q[ROAD_K] === 0) || (p[WALK_K] === 0 && q[WALK_K] === 0))
              walk.wall(p, q, WALK_Y);
          });
        }
      dirt.into(ctx.decal, dirtColor);
      asphalt.into(ctx.decal, (x, z) => asphaltColor(x, z, edges(x, z).asphalt));
      // anche il marciapiede nello strato piatto, alla stessa quota: gonfiandosi copriva le fughe e le cartacce
      walk.into(ctx.decal, (x, z, wall) => walkColor(x, z, wall, edges(x, z)));
      walk.collide(ctx);
    }
}
