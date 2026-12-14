import * as THREE from 'three';
import type { BuildContext } from '../context';
import type { StaticBatch } from '../batch';
import { BLOCKS, DIRT, GRASS, HALF, buildingLocal, roadNet, type Building } from './plan';

/** quello che del palazzo conta per il terreno: dove sta e quanto è grande (anche lo Sputnik) */
export type Footprint = Pick<Building, 'x' | 'z' | 'w' | 'd' | 'yaw'>;

// Il terreno: piatto dove serve (viali, marciapiedi, palazzi, vialetti, giostre, parcheggi), mosso
// dappertutto altrove. Ogni cortile ha due angoli arredati su un terrapieno o in una conca, il prato fa
// le sue gobbe e oltre i viali di fuori c'è una scarpata che chiude il quartiere. Solo una formula:
// uguale per tutti, e la stessa per quello che si vede, per la fisica e per chi cammina.

/** larghezza dei raccordi fra piatto e mosso (m) */
const BLEND = 6;
/** quanto resta piatto oltre il marciapiede: siepe, banchi del mercato */
const ROADSIDE = 3.3;
/** quota dei due angoli arredati [nord-ovest, sud-est] di ogni isolato, nell'ordine di THEMES */
const PADS: [number, number][] = [
  [1.5, -1],
  [0.6, 1.2],
  [-0.8, 1.2],
  [0.9, 1.4],
];
/** mezze misure e centro delle piazzole, relativi all'isolato */
const NW_PAD = { x: -24, z: -25, hx: 9, hz: 7 };
const SE_PAD = { x: 24, z: 25, hx: 10, hz: 8 };
/** piazzale davanti al garage (nel mondo) */
const YARD = { x: -89, z: 35, hx: 21, hz: 3.6 };
const GARDEN = { x: 20, z: -22, hx: 2.6, hz: 2.6 };

const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
/** distanza da un rettangolo (0 dentro) */
const away = (x: number, z: number, cx: number, cz: number, hx: number, hz: number) =>
  Math.hypot(Math.max(0, Math.abs(x - cx) - hx), Math.max(0, Math.abs(z - cz) - hz));

export type HeightAt = (x: number, z: number) => number;

export function createHeight(buildings: readonly Footprint[]): HeightAt {
  return (x, z) => {
    const ax = Math.abs(x),
      az = Math.abs(z);
    let flat = smooth((roadNet.fromEdge(x, z, ROADSIDE + BLEND) - ROADSIDE) / BLEND);
    if (flat === 0) return 0;
    // l'ultima fascia, venti metri: la scarpata
    const rim = HALF - Math.max(ax, az);
    if (rim < 20) return flat * 2.4 * smooth((11 - rim) / 11);
    // l'incrocio grande col mercato, il chiosco e le angurie
    flat *= smooth((Math.hypot(x, z) - 23) / BLEND);
    for (const b of buildings) {
      // davanti alle facciate tre metri in piano: ingressi, panchine, aiuole
      const [lx, lz] = buildingLocal(b, x, z);
      flat *= smooth((away(lx, lz, 0, 0, b.w / 2 + 2.5, b.d / 2 + 2.5) - 0.2) / 5);
      if (flat === 0) return 0;
    }
    const i = x < 0 ? 0 : 1,
      j = z < 0 ? 0 : 1;
    const lx = x - BLOCKS[i]!,
      lz = z - BLOCKS[j]!;
    // vialetti (fino a dove arrivano), giostre, cassonetti e macchine del cortile
    flat *= smooth(away(lx, lz, 0, 0, 3.6, 43) / BLEND);
    flat *= smooth(away(lx, lz, 0, 0, 45, 3.6) / BLEND);
    flat *= smooth((Math.hypot(lx, lz) - 18.5) / BLEND);
    flat *= smooth(away(lx, lz, -18, 20.5, 8.5, 4.5) / BLEND);
    // il piazzale davanti alla base, fino al vialetto: da lì entra ed esce la macchina
    flat *= smooth(away(x, z, YARD.x, YARD.z, YARD.hx, YARD.hz) / BLEND);
    if (flat === 0) return 0;
    // gobbe larghe del prato, più spesso in su che in giù
    const n =
      Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.13 - 0.7) +
      0.6 * Math.sin(x * 0.07 - z * 0.09 + 2.1);
    let h = 0.55 + n * 1.15;
    // le piazzole: piane alla loro quota
    const [nw, se] = PADS[(i * BLOCKS.length + j) % PADS.length]!;
    for (const [p, q] of [
      [NW_PAD, nw],
      [SE_PAD, se],
      [GARDEN, 0.7],
    ] as const) {
      const k = smooth(away(lx, lz, p.x, p.z, p.hx, p.hz) / BLEND);
      h = q + (h - q) * k;
    }
    return h * flat;
  };
}

const CELL = 2;

/** Il prato che si vede e quello che si calpesta, dagli stessi vertici. */
export function buildTerrain(
  ctx: BuildContext,
  batch: StaticBatch,
  heightAt: HeightAt,
  buildings: readonly Footprint[],
) {
  const N = (HALF * 2) / CELL;
  const { RAPIER, world } = ctx.phys;
  const at = (k: number) => -HALF + k * CELL;
  const inside = (x: number, z: number) =>
    buildings.some((b) => {
      const [lx, lz] = buildingLocal(b, x, z);
      return Math.abs(lx) < b.w / 2 && Math.abs(lz) < b.d / 2;
    });
  // --- quello che si vede: riquadri di 32 m, normali dalla formula
  const T = 16;
  const e = 0.4;
  const up = new THREE.Vector3();
  for (let tj = 0; tj < N; tj += T)
    for (let ti = 0; ti < N; ti += T) {
      const ox = at(ti) + (T * CELL) / 2,
        oz = at(tj) + (T * CELL) / 2;
      const pos: number[] = [],
        nor: number[] = [],
        uv: number[] = [],
        col: number[] = [],
        idx: number[] = [];
      for (let j = 0; j <= T; j++)
        for (let i = 0; i <= T; i++) {
          const x = at(ti + i),
            z = at(tj + j);
          const y = heightAt(x, z);
          // sotto i palazzi un filo più giù: i pavimenti stanno a quota zero
          pos.push(x - ox, inside(x, z) ? -0.06 : y, z - oz);
          up.set(
            heightAt(x - e, z) - heightAt(x + e, z),
            2 * e,
            heightAt(x, z - e) - heightAt(x, z + e),
          ).normalize();
          nor.push(up.x, up.y, up.z);
          uv.push(i / T, j / T);
          // dove è ripido spunta la terra; in cima l'erba è più bruciata dal sole
          const bare = smooth((1 - up.y - 0.012) / 0.05) * 0.55;
          const dry = Math.max(0, Math.min(1, y / 2.5)) * 0.14;
          for (let c = 0; c < 3; c++)
            col.push(
              GRASS[c]! * (1 - bare) + DIRT[c]! * bare + (c === 0 ? dry : c === 1 ? dry * 0.6 : 0),
            );
          if (i < T && j < T) {
            const a = j * (T + 1) + i;
            idx.push(a, a + T + 1, a + 1, a + 1, a + T + 1, a + T + 2);
          }
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      batch.add(g, new THREE.Matrix4().makeTranslation(ox, 0, oz), new Float32Array(col));
      g.dispose();
    }
  // --- quello che si calpesta: lastre spesse dove è piano, la rete dei triangoli dove è mosso
  const index = new Map<number, number>();
  const verts: number[] = [],
    tris: number[] = [];
  const vertex = (i: number, j: number) => {
    const key = j * (N + 1) + i;
    let v = index.get(key);
    if (v === undefined) {
      v = verts.length / 3;
      index.set(key, v);
      verts.push(at(i), heightAt(at(i), at(j)), at(j));
    }
    return v;
  };
  const bumpy = (i: number, j: number) =>
    [0, 1].some((a) => [0, 1].some((b) => Math.abs(heightAt(at(i + a), at(j + b))) > 0.002));
  for (let j = 0; j < N; j++) {
    // le celle piane della riga si fondono in lastre lunghe
    let from = -1;
    for (let i = 0; i <= N; i++) {
      const flat = i < N && !bumpy(i, j);
      if (flat && from < 0) from = i;
      if (!flat && from >= 0) {
        ctx.phys.box(
          (at(from) + at(i)) / 2,
          -0.5,
          at(j) + CELL / 2,
          ((i - from) * CELL) / 2,
          0.5,
          CELL / 2,
        );
        from = -1;
      }
      if (flat || i === N) continue;
      const a = vertex(i, j),
        b = vertex(i + 1, j),
        c = vertex(i, j + 1),
        d = vertex(i + 1, j + 1);
      tris.push(a, c, b, b, c, d);
    }
  }
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(verts), new Uint32Array(tris)));
  // rete di sicurezza sotto, e un muro invisibile in cima alla scarpata: oltre non c'è niente
  ctx.phys.box(0, -3.5, 0, HALF + 10, 1, HALF + 10);
  for (const s of [-1, 1]) {
    ctx.phys.box(s * (HALF + 0.5), 10, 0, 0.5, 14, HALF + 1);
    ctx.phys.box(0, 10, s * (HALF + 0.5), HALF + 1, 14, 0.5);
  }
}
