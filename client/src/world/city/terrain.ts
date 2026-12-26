import * as THREE from 'three';
import { annexId, hasAnnexDoor } from '@game/shared';
import type { BuildContext } from '../context';
import type { StaticBatch } from '../batch';
import { VILLA, cellarRect, villaLocal } from '../apartments/villa';
import { BRIDGES } from './places';
import { DITCH, HALF, PIPES, PLACES, buildingLocal, roadNet, type Building } from './plan';
import { WORKSHOP_FLAT, workshopLocal } from './ponchutov';
import { ditchWater, footwear, groundColor } from './suolo';

// Il terreno: piatto dove serve (strade, marciapiedi, palazzi, piazze e cortili), mosso dappertutto
// altrove. A sud c'è il fosso, e attorno al quartiere una scarpata mai uguale. Solo una formula: la stessa
// per quello che si vede, per la fisica e per chi cammina, e uguale per tutti.

/** larghezza dei raccordi fra piatto e mosso (m) */
const BLEND = 6;
/** quanto resta piatto oltre una stradina, e quanto in più oltre il marciapiede (siepi, banchi) */
const LANESIDE = 0.8;
const VERGE = 2.5;
/** piazzale davanti al garage: da lì entra ed esce la macchina della banda */
const YARD = { x: -89, z: 35, hx: 21, hz: 3.6 };
/** il fosso: quanto è profondo, mezza larghezza del fondo e della sponda */
const DITCH_DEPTH = 1.5;
const DITCH_BED = 1.6;
const DITCH_BANK = 4;
/** quota dell'acqua */
export const WATER = -1.15;

const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
/** distanza da un rettangolo (0 dentro) */
const away = (x: number, z: number, cx: number, cz: number, hx: number, hz: number) =>
  Math.hypot(Math.max(0, Math.abs(x - cx) - hx), Math.max(0, Math.abs(z - cz) - hz));

export type HeightAt = (x: number, z: number) => number;

export function createHeight(buildings: Building[]): HeightAt {
  // attorno ai palazzi: oltre questo raggio dal centro non contano
  const around = buildings.map((b) => ({ b, r: Math.hypot(b.w, b.d) / 2 + 9 }));
  // le rimesse delle villette (garage, cantina) stanno in piano col cortile, se no la porta resta su un gradino
  const sheds = buildings.filter((b) => b.small === 'casetta' && hasAnnexDoor(annexId(b.bi)));
  const [wx0, wx1, wz0, wz1] = WORKSHOP_FLAT;
  return (x, z) => {
    let flat = smooth((roadNet.fromEdge(x, z, LANESIDE + BLEND, VERGE) - LANESIDE) / BLEND);
    if (flat === 0) return 0;
    for (const { b, r } of around) {
      if (Math.abs(x - b.x) > r || Math.abs(z - b.z) > r) continue;
      // davanti alle facciate tre metri in piano: ingressi, panchine, aiuole
      const [lx, lz] = buildingLocal(b, x, z);
      flat *= smooth((away(lx, lz, 0, 0, b.w / 2 + 2.5, b.d / 2 + 2.5) - 0.2) / 5);
      if (flat === 0) return 0;
    }
    for (const b of sheds) {
      if (Math.abs(x - b.x) > 20 || Math.abs(z - b.z) > 20) continue;
      const [lx, lz] = villaLocal(b, x, z);
      flat *= smooth((away(lx, lz, -7.7, 6.9, 4.9, 2.2) - 0.3) / 5);
      if (flat === 0) return 0;
    }
    // l'officina di Ponchutov col suo piazzale
    const [wx, wz] = workshopLocal(x, z);
    flat *= smooth(
      away(wx, wz, (wx0 + wx1) / 2, (wz0 + wz1) / 2, (wx1 - wx0) / 2, (wz1 - wz0) / 2) / 4,
    );
    if (flat === 0) return 0;
    flat *= smooth(away(x, z, YARD.x, YARD.z, YARD.hx, YARD.hz) / BLEND);
    for (const p of PLACES)
      if (p.kind !== 'alberi') flat *= smooth(away(x, z, p.x, p.z, p.w / 2, p.d / 2) / BLEND);
    // i tubi del riscaldamento corrono in piano
    flat *= smooth((PIPES.nearest(x, z).d - 1.5) / BLEND);
    if (flat === 0) return 0;
    // gobbe larghe del prato, più spesso in su che in giù
    const n =
      Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.13 - 0.7) +
      0.6 * Math.sin(x * 0.07 - z * 0.09 + 2.1);
    let h = 0.45 + n * 0.95;
    // la scarpata che chiude il quartiere: alta da una parte, appena accennata dall'altra
    const rim = HALF - Math.max(Math.abs(x), Math.abs(z));
    if (rim < 14) {
      const top = 2.6 + 1.1 * Math.sin(x * 0.045 + 0.8) * Math.cos(z * 0.05 + 2);
      h += (top - h) * smooth((14 - rim) / 12);
    }
    // il fosso; dove passa una strada resta il terrapieno
    let near = DITCH.nearest(x, z).d;
    if (near < 14)
      // alle passerelle il fosso si stringe, e le due rive sono in piano
      for (const b of BRIDGES) {
        const d = Math.hypot(x - b.x, z - b.z);
        near += 2.6 * (1 - smooth((d - 4) / 5));
        h *= smooth((d - 5) / 4);
      }
    const bank = smooth((DITCH_BED + DITCH_BANK - near) / DITCH_BANK);
    h += (-DITCH_DEPTH - h) * bank;
    return h * flat;
  };
}

/** Quanto è consumata l'erba, da 0 (prato) a 1 (terra nuda): sentieri, cortili, campi, portoni. */
export function createWear(buildings: Building[]) {
  return (x: number, z: number) => {
    let k = 0;
    // sentieri, scorciatoie, attorno a panchine e giochi, davanti ai portoni
    k = Math.max(k, footwear(x, z));
    // a chiazze: dove giocano e dove si siede la gente
    const spots = 0.5 + 0.5 * Math.sin(x * 0.43 + 1.7) * Math.sin(z * 0.39 + x * 0.12);
    for (const p of PLACES) {
      if (p.kind === 'alberi') continue;
      const inside = 1 - smooth(away(x, z, p.x, p.z, p.w / 2 - 4, p.d / 2 - 4) / 6);
      k = Math.max(k, inside * (p.kind === 'cantiere' ? 0.95 : p.kind === 'cortile' ? spots : 0.4));
    }
    for (const b of buildings) {
      if (Math.abs(x - b.x) > 45 || Math.abs(z - b.z) > 45) continue;
      const [lx, lz] = buildingLocal(b, x, z);
      const d = away(lx, lz, 0, 0, b.w / 2, b.d / 2);
      k = Math.max(k, (1 - smooth(d / 4)) * 0.75 * spots);
    }
    // le sponde del fosso
    k = Math.max(k, smooth((5 - DITCH.nearest(x, z).d) / 3) * 0.6);
    return k;
  };
}

const CELL = 2;
/** dove il bordo fra erba e terra è netto la cella si divide in FINE × FINE: stesse quote, colori più fitti */
const FINE = 4;

/** Il prato che si vede e quello che si calpesta, dagli stessi vertici. */
export function buildTerrain(
  ctx: BuildContext,
  batch: StaticBatch,
  heightAt: HeightAt,
  buildings: Building[],
) {
  const N = (HALF * 2) / CELL;
  const wear = createWear(buildings);
  const { RAPIER, world } = ctx.phys;
  const at = (k: number) => -HALF + k * CELL;
  const inside = (x: number, z: number) =>
    buildings.some((b) => {
      const [lx, lz] = buildingLocal(b, x, z);
      return Math.abs(lx) < b.w / 2 && Math.abs(lz) < b.d / 2;
    });
  // le villette hanno la cantina: sotto la casa il prato scende (non si vede: c'è il pavimento) e non regge
  // (si cammina sui pavimenti della casa e sulla terra battuta intorno, world/apartments/villa.ts)
  const villas = buildings.filter((b) => b.small === 'casetta');
  const underVilla = (x: number, z: number, pad = 0) =>
    villas.some((b) => {
      const [lx, lz] = villaLocal(b, x, z);
      return Math.abs(lx) < VILLA.dx + pad && Math.abs(lz) < VILLA.dz + pad;
    });
  /** una cella del prato che tocca la cantina di una villetta, o col centro dentro la casa */
  const villaCell = (i: number, j: number) => {
    if (!underVilla(at(i) + CELL / 2, at(j) + CELL / 2, CELL)) return false;
    if (underVilla(at(i) + CELL / 2, at(j) + CELL / 2)) return true;
    for (let a = 0; a <= 4; a++)
      for (let c = 0; c <= 4; c++)
        for (const b of villas) {
          const [lx, lz] = villaLocal(b, at(i) + (a * CELL) / 4, at(j) + (c * CELL) / 4);
          const [cx0, cx1, cz0, cz1] = cellarRect(b);
          if (lx > cx0 - 0.4 && lx < cx1 + 0.4 && lz > cz0 - 0.4 && lz < cz1 + 0.4) return true;
        }
    return false;
  };
  // --- quello che si vede: riquadri di 38 m (dieci per lato), normali dalla formula
  const T = 19;
  const e = 0.4;
  const up = new THREE.Vector3();
  const slope = (x: number, z: number) =>
    up
      .set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e))
      .normalize();
  // dove è ripido spunta la terra; in cima l'erba è più bruciata dal sole
  const tint = (x: number, z: number, y: number, upY: number) =>
    groundColor(
      x,
      z,
      Math.max(smooth((1 - upY - 0.012) / 0.05) * 0.55, wear(x, z)),
      Math.max(0, Math.min(1, y / 2.5)),
    );
  /** le celle dove passa il bordo di una zona calpestata */
  const fine = new Uint8Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      if (villaCell(i, j) || inside(at(i) + CELL / 2, at(j) + CELL / 2)) continue;
      let [lo, hi] = [1, 0];
      for (let b = 0; b <= 2; b++)
        for (let a = 0; a <= 2; a++) {
          const k = footwear(at(i) + (a * CELL) / 2, at(j) + (b * CELL) / 2);
          lo = Math.min(lo, k);
          hi = Math.max(hi, k);
        }
      if (hi - lo < 0.3) continue;
      // sotto le strade non si vede
      const [x, z] = [at(i) + CELL / 2, at(j) + CELL / 2];
      if (roadNet.fromEdge(x, z) > -CELL) fine[j * N + i] = 1;
    }
  if (N % T) throw new Error(`il terreno (${N} celle) non si divide in riquadri da ${T}`);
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
          pos.push(
            x - ox,
            underVilla(x, z) ? VILLA.cellar - 0.4 : inside(x, z) ? -0.06 : y,
            z - oz,
          );
          slope(x, z);
          nor.push(up.x, up.y, up.z);
          uv.push(i / T, j / T);
          col.push(...tint(x, z, y, up.y));
          // sopra la cantina il prato non c'è: in pendenza verso il cortile spunterebbe dai muri di sotto
          if (i < T && j < T && !villaCell(ti + i, tj + j) && !fine[(tj + j) * N + ti + i]) {
            const a = j * (T + 1) + i;
            idx.push(a, a + T + 1, a + 1, a + 1, a + T + 1, a + T + 2);
          }
        }
      // le celle fitte: ogni punto sta sui due triangoli della cella grande. Sul lato di una cella non divisa i
      // punti in mezzo vanno sull'angolo più vicino, così fra le due non si apre una fessura
      const isFine = (i: number, j: number) =>
        i >= 0 && j >= 0 && i < N && j < N && fine[j * N + i];
      for (let j = 0; j < T; j++)
        for (let i = 0; i < T; i++) {
          const [ci, cj] = [ti + i, tj + j];
          if (!isFine(ci, cj)) continue;
          const corner = (a: number, b: number) => pos[((j + b) * (T + 1) + i + a) * 3 + 1]!;
          const [h00, h10, h01, h11] = [corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1)];
          const first = pos.length / 3;
          for (let b = 0; b <= FINE; b++)
            for (let a = 0; a <= FINE; a++) {
              let [u, v] = [a / FINE, b / FINE];
              if ((b === 0 && !isFine(ci, cj - 1)) || (b === FINE && !isFine(ci, cj + 1)))
                u = Math.round(u);
              if ((a === 0 && !isFine(ci - 1, cj)) || (a === FINE && !isFine(ci + 1, cj)))
                v = Math.round(v);
              const [x, z] = [at(ci) + u * CELL, at(cj) + v * CELL];
              const y =
                u + v <= 1
                  ? h00 + (h10 - h00) * u + (h01 - h00) * v
                  : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
              pos.push(x - ox, y, z - oz);
              slope(x, z);
              nor.push(up.x, up.y, up.z);
              uv.push(0, 0);
              col.push(...tint(x, z, y, up.y));
              if (!a || !b) continue;
              const q = first + b * (FINE + 1) + a;
              const [p00, p10, p01] = [q - FINE - 2, q - FINE - 1, q - 1];
              idx.push(p00, p01, p10, p10, p01, q);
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
  // --- l'acqua del fosso: una striscia piana sul fondo, interrotta dove passa la strada
  ditchWater(batch, WATER, heightAt);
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
  // le celle piane si fondono in lastre più grandi che si può: ogni lastra in più pesa a ogni passo
  // di fisica. Possono passare anche sotto le celle rialzate, dove si cammina sulla rete.
  // 0 = sotto la strada (il fosso), 1 = rialzata, 2 = piana
  const flat = new Uint8Array(N * N);
  let left = 0;
  const low = (i: number, j: number) =>
    [0, 1].some((a) => [0, 1].some((b) => heightAt(at(i + a), at(j + b)) < -0.002));
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      if (villaCell(i, j)) continue;
      if (!bumpy(i, j)) {
        flat[j * N + i] = 2;
        left++;
        continue;
      }
      if (!low(i, j)) flat[j * N + i] = 1;
      const a = vertex(i, j),
        b = vertex(i + 1, j),
        c = vertex(i, j + 1),
        d = vertex(i + 1, j + 1);
      tris.push(a, c, b, b, c, d);
    }
  while (left > 0) {
    // la più grande fra quelle rimaste (rettangolo massimo sotto l'istogramma delle colonne)
    let best = { area: 0, i: 0, j: 0, w: 0, h: 0 };
    const up = new Uint16Array(N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) up[i] = flat[j * N + i] ? up[i]! + 1 : 0;
      for (let i = 0; i < N; i++)
        // si smette appena, anche arrivando in fondo alla riga, non si batte più la migliore
        for (let k = i, h = up[i]!; k < N && (h = Math.min(h, up[k]!)) * (N - i) > best.area; k++)
          if (h * (k - i + 1) > best.area)
            best = { area: h * (k - i + 1), i, j: j - h + 1, w: k - i + 1, h };
    }
    const { i, j, w, h } = best;
    let piane = 0;
    for (let a = j; a < j + h; a++) {
      for (let b = i; b < i + w; b++) if (flat[a * N + b] === 2) piane++;
      flat.fill(0, a * N + i, a * N + i + w);
    }
    if (!piane) continue;
    left -= piane;
    ctx.phys.still(
      at(i) + (w * CELL) / 2,
      -0.5,
      at(j) + (h * CELL) / 2,
      (w * CELL) / 2,
      0.5,
      (h * CELL) / 2,
    );
  }
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(verts), new Uint32Array(tris)));
  // rete di sicurezza sotto, e un muro invisibile in cima alla scarpata: oltre non c'è niente. A est no: lì la
  // scarpata scende nel lago, e il ponte porta a Navi (world/navi/); i muri di là li mette Navi
  ctx.phys.still(0, -3.5, 0, HALF + 10, 1, HALF + 10);
  ctx.phys.still(-(HALF + 0.5), 10, 0, 0.5, 14, HALF + 1);
  for (const s of [-1, 1]) ctx.phys.still(0, 10, s * (HALF + 0.5), HALF + 1, 14, 0.5);
}
