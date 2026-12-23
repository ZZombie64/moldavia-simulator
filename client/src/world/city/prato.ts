import * as THREE from 'three';
import { clayMaterial } from '../../render/clay';
import { villaLocal } from '../apartments/villa';
import type { Physics } from '../physics';
import { BUILDINGS, HALF } from './plan';
import { groundColor, noise } from './suolo';

// L'erba vera del quartiere (Phil, 23 dicembre: «prati verdi piatti»): ciuffi bassi fitti attorno a chi guarda, col colore
// del prato sotto. Dove stanno lo dice la posizione e basta (niente a caso): uguali per tutti, e tornando indietro si
// ritrovano. Non hanno urti e non si calpestano sentieri, campi, cortili di terra, cose posate.

/** lato di un riquadro, e distanza fra i ciuffi (m) */
const TILE = 6;
const STEP = 0.4;
/** oltre metà del raggio l'erba si dirada, e negli ultimi metri si abbassa fino a sparire */
const THIN = 0.45;
const SHRINK = 5;
/** ogni quanti metri di cammino si rifà il giro */
const MOVE = 1.2;
const MAX = 12000;

const hash = (x: number, z: number, k: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** un ciuffo: sette fili, larghi alla radice e scuri, chiari in punta. Le normali in su: prende la luce del prato */
function tuft() {
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [];
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4,
      r = 0.05 + 0.13 * hash(k, 1, 1),
      h = 0.15 + 0.13 * hash(k, 2, 1),
      lean = 0.05 + 0.1 * hash(k, 3, 1),
      w = 0.022;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [x, z] = [r * c, r * s];
    pos.push(
      x - s * w,
      -0.03,
      z + c * w,
      x + s * w,
      -0.03,
      z - c * w,
      x + c * lean,
      h,
      z + s * lean,
    );
    for (const v of [0.72, 0.72, 1.32]) {
      nor.push(0, 1, 0);
      col.push(v, v, v * 0.96);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** quello che sta posato per terra: le scatole d'urto all'aperto, in riquadri */
function footprints(phys: Physics, heightAt: (x: number, z: number) => number) {
  const grid = new Map<string, [number, number, number, number, number, number][]>();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  phys.world.forEachCollider((k) => {
    const h = (k.shape as { halfExtents?: { x: number; y: number; z: number } }).halfExtents;
    if (!h) return;
    const t = k.translation();
    // sotto terra, in aria (balconi, tettoie) e i pezzi grandi come il terreno non contano
    if (t.x > HALF || t.y < -20 || Math.max(h.x, h.z) > 25) return;
    const y = heightAt(t.x, t.z);
    if (t.y + h.y < y + 0.08 || t.y - h.y > y + 1.6) return;
    const r = k.rotation();
    v.set(1, 0, 0).applyQuaternion(q.set(r.x, r.y, r.z, r.w));
    const l = Math.hypot(v.x, v.z);
    const big = Math.max(h.x, h.y, h.z);
    const box: [number, number, number, number, number, number] =
      l < 0.7 ? [t.x, t.z, 1, 0, big, big] : [t.x, t.z, v.x / l, v.z / l, h.x, h.z];
    const reach = Math.hypot(box[4], box[5]) + 0.3;
    for (let i = Math.floor((t.x - reach) / TILE); i <= Math.floor((t.x + reach) / TILE); i++)
      for (let j = Math.floor((t.z - reach) / TILE); j <= Math.floor((t.z + reach) / TILE); j++) {
        const key = `${i},${j}`;
        (grid.get(key) ?? grid.set(key, []).get(key)!).push(box);
      }
  });
  return grid;
}

export function createTurf(d: {
  phys: Physics;
  heightAt(x: number, z: number): number;
  /** dove il prato è prato (suolo.ts) */
  grows(x: number, z: number): boolean;
}) {
  const material = clayMaterial({ vertexColors: true, amp: 0 });
  material.side = THREE.DoubleSide;
  const mesh = new THREE.InstancedMesh(tuft(), material, MAX);
  mesh.name = 'erba';
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  const M = mesh.instanceMatrix.array as Float32Array;
  const C = mesh.instanceColor.array as Float32Array;
  const villas = BUILDINGS.filter((b) => b.small === 'casetta');
  /** x, y, z, giro, altezza, r, g, b, quanto resiste al diradarsi: nove numeri per ciuffo */
  const tiles = new Map<string, Float32Array>();
  let boxes: ReturnType<typeof footprints> | null = null;
  const last = new THREE.Vector3(Infinity, 0, 0);
  let missing = false;
  let radius = 0;

  function grow(i: number, j: number) {
    boxes ??= footprints(d.phys, d.heightAt);
    const near = boxes.get(`${i},${j}`) ?? [];
    const out: number[] = [];
    const n = TILE / STEP;
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const [ci, cj] = [i * n + a, j * n + b];
        const x = (ci + hash(ci, cj, 1)) * STEP,
          z = (cj + hash(ci, cj, 2)) * STEP;
        // a chiazze: qua fitta, là si vede la terra
        const lush = noise(x / 5 + 31, z / 5 + 12);
        if (hash(ci, cj, 3) > 0.3 + lush * 0.95) continue;
        if (!d.grows(x, z)) continue;
        if (
          near.some(([bx, bz, c, s, hx, hz]) => {
            const [dx, dz] = [x - bx, z - bz];
            return Math.abs(dx * c + dz * s) < hx + 0.12 && Math.abs(-dx * s + dz * c) < hz + 0.12;
          })
        )
          continue;
        // dentro lo steccato delle villette c'è terra battuta, e in fondo la rimessa
        if (
          villas.some((v) => {
            if (Math.abs(v.x - x) > 16 || Math.abs(v.z - z) > 16) return false;
            const [lx, lz] = villaLocal(v, x, z);
            return lx > -12.6 && lx < 8.2 && lz > -8.4 && lz < 9.2;
          })
        )
          continue;
        const y = d.heightAt(x, z);
        const k = 0.9 + hash(ci, cj, 4) * 0.35;
        const c = groundColor(x, z, 0, Math.max(0, Math.min(1, y / 2.5)));
        const size = (0.6 + lush * 0.75) * (0.75 + hash(ci, cj, 5) * 0.5);
        out.push(
          x,
          y,
          z,
          hash(ci, cj, 6) * 6.3,
          size,
          c[0] * k,
          c[1] * k,
          c[2] * k,
          hash(ci, cj, 7),
        );
      }
    return new Float32Array(out);
  }

  return {
    mesh,
    /** a ogni fotogramma: l'erba entro `r` metri da chi guarda (0: niente) */
    see(at: THREE.Vector3, r: number) {
      mesh.visible = r > 0 && Math.max(Math.abs(at.x), Math.abs(at.z)) < HALF + r && at.y > -20;
      if (!mesh.visible) return;
      if (!missing && radius === r && Math.hypot(at.x - last.x, at.z - last.z) < MOVE) return;
      last.copy(at);
      radius = r;
      missing = false;
      let n = 0;
      // un paio di riquadri nuovi alla volta, dal più vicino: chi corre non sente lo scatto
      let budget = tiles.size ? 3 : 40;
      const [ci, cj] = [Math.floor(at.x / TILE), Math.floor(at.z / TILE)];
      const R = Math.ceil(r / TILE);
      for (let ring = 0; ring <= R; ring++)
        for (let j = -ring; j <= ring; j++)
          for (let i = -ring; i <= ring; i++) {
            if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
            const key = `${ci + i},${cj + j}`;
            let t = tiles.get(key);
            if (!t) {
              if (budget-- <= 0) {
                missing = true;
                continue;
              }
              tiles.set(key, (t = grow(ci + i, cj + j)));
            }
            for (let k = 0; k < t.length && n < MAX; k += 9) {
              const [x, z] = [t[k]!, t[k + 2]!];
              const far = Math.hypot(x - at.x, z - at.z);
              if (far > r || t[k + 8]! < (far / r - THIN) / (1 - THIN)) continue;
              const s = t[k + 4]! * Math.min(1, (r - far) / SHRINK);
              const [co, si] = [Math.cos(t[k + 3]!) * s, Math.sin(t[k + 3]!) * s];
              const m = n * 16;
              M[m] = co;
              M[m + 1] = 0;
              M[m + 2] = -si;
              M[m + 4] = 0;
              M[m + 5] = s;
              M[m + 6] = 0;
              M[m + 8] = si;
              M[m + 9] = 0;
              M[m + 10] = co;
              M[m + 12] = x;
              M[m + 13] = t[k + 1]!;
              M[m + 14] = z;
              M[m + 15] = 1;
              C[n * 3] = t[k + 5]!;
              C[n * 3 + 1] = t[k + 6]!;
              C[n * 3 + 2] = t[k + 7]!;
              n++;
            }
          }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    },
  };
}
