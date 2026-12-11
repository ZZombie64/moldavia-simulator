import * as THREE from 'three';
import { FLOOR_H } from './context';
import type { City } from './city';
import type { Physics } from './physics';

// Grafo di navigazione per gli agenti della milizia: fuori si va dritti, dentro i palazzi
// si seguono i punti del vano scala (rampe, pianerottoli) e degli appartamenti.

interface Node {
  p: THREE.Vector3;
  edges: number[];
  /** nodo raggiungibile dall'esterno in linea retta */
  outdoor: boolean;
}

export function createNav(city: City, phys: Physics) {
  const nodes: Node[] = [];
  const add = (x: number, y: number, z: number, outdoor = false) => {
    nodes.push({ p: new THREE.Vector3(x, y, z), edges: [], outdoor });
    return nodes.length - 1;
  };
  const link = (a: number, b: number) => {
    nodes[a]!.edges.push(b);
    nodes[b]!.edges.push(a);
  };

  for (const s of city.stairwells) {
    const Z = (v: number) => s.z + v;
    const out = add(s.x, 0, Z(s.fz + 1.8), true);
    const door = add(s.x, 0, Z(s.fz - 0.6));
    link(out, door);
    let prevTop = -1;
    for (let k = 0; k < s.floors; k++) {
      const y = k * FLOOR_H;
      const land = add(s.x, y, Z(5.0));
      if (k === 0) link(door, land);
      if (prevTop >= 0) link(prevTop, land);
      for (const side of [-1, 1]) {
        const U = (u: number) => s.x + side * (1.4 + u);
        const adOut = add(s.x + side * 0.85, y, Z(5.0));
        const adIn = add(U(0.8), y, Z(5.0));
        const mid = add(U(1.75), y, Z(3.25));
        const front = add(U(3.0), y, Z(2.4));
        const pd1 = add(U(1.75), y, Z(1.2));
        const pd2 = add(U(1.75), y, Z(0.0));
        const bed = add(U(2.6), y, Z(-2.0));
        link(land, adOut);
        link(adOut, adIn);
        link(adIn, mid);
        link(mid, front);
        link(mid, pd1);
        link(pd1, pd2);
        link(pd2, bed);
      }
      if (k === s.floors - 1) break;
      const a = add(s.x - 0.7, y, Z(4.0));
      const hA = add(s.x - 0.7, y + FLOOR_H / 2, Z(0.6));
      const hB = add(s.x + 0.7, y + FLOOR_H / 2, Z(0.6));
      const b = add(s.x + 0.7, y + FLOOR_H, Z(4.4));
      link(land, a);
      link(a, hA);
      link(hA, hB);
      link(hB, b);
      prevTop = b;
    }
  }
  const bo = add(city.baseDoor.out.x, 0, city.baseDoor.out.z, true);
  const bi = add(city.baseDoor.in.x, 0, city.baseDoor.in.z);
  const bc = add(city.baseDoor.in.x - 1, 0, city.baseDoor.in.z - 4);
  link(bo, bi);
  link(bi, bc);

  const outdoor = (p: THREE.Vector3) => p.y < 1.5 && !city.inBuilding(p.x, p.z);

  // ---- fuori: griglia A* attorno ai palazzi ----
  const CELL = 1.5;
  const HALF = 118;
  const GN = Math.ceil((HALF * 2) / CELL);
  const blocked = new Uint8Array(GN * GN);
  const cx = (x: number) => Math.max(0, Math.min(GN - 1, Math.floor((x + HALF) / CELL)));
  const wx = (i: number) => -HALF + (i + 0.5) * CELL;
  let built = false;
  /** costruita al primo uso, quando la fisica ha già fatto un passo: palazzi, alberi, auto, panchine */
  function buildGrid() {
    built = true;
    const { RAPIER: R, world } = phys;
    for (let j = 0; j < GN; j++)
      for (let i = 0; i < GN; i++) blocked[j * GN + i] = city.inBuilding(wx(i), wx(j)) ? 1 : 0;
    // ogni collider fisso all'altezza di una persona diventa celle bloccate (con margine)
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const PAD = 0.45;
    world.forEachCollider((c) => {
      const parent = c.parent();
      if (parent && !parent.isFixed()) return;
      let h: [number, number, number];
      switch (c.shapeType()) {
        case R.ShapeType.Cuboid: {
          const e = c.halfExtents();
          h = [e.x, e.y, e.z];
          break;
        }
        case R.ShapeType.Ball:
          h = [c.radius(), c.radius(), c.radius()];
          break;
        case R.ShapeType.Cylinder:
          h = [c.radius(), c.halfHeight(), c.radius()];
          break;
        case R.ShapeType.Capsule:
          h = [c.radius(), c.halfHeight() + c.radius(), c.radius()];
          break;
        default:
          return;
      }
      const t = c.translation();
      const r = c.rotation();
      m.makeRotationFromQuaternion(q.set(r.x, r.y, r.z, r.w));
      const el = m.elements;
      // mezza estensione del box ruotato su ogni asse
      const ext = [0, 1, 2].map(
        (row) =>
          Math.abs(el[row]!) * h[0] + Math.abs(el[row + 4]!) * h[1] + Math.abs(el[row + 8]!) * h[2],
      );
      if (t.y - ext[1]! > 1.8 || t.y + ext[1]! < 0.25) return;
      if (ext[0]! > 60 || ext[2]! > 60) return;
      const i0 = cx(t.x - ext[0]! - PAD),
        i1 = cx(t.x + ext[0]! + PAD),
        j0 = cx(t.z - ext[2]! - PAD),
        j1 = cx(t.z + ext[2]! + PAD);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[j * GN + i] = 1;
    });
  }
  const clearLine = (a: THREE.Vector3, b: THREE.Vector3) => {
    const n = Math.ceil(a.distanceTo(b) / 0.5);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (blocked[cx(a.z + (b.z - a.z) * t) * GN + cx(a.x + (b.x - a.x) * t)]) return false;
    }
    return true;
  };
  /** percorso all'aperto da a a b che gira attorno ai palazzi */
  function gridPath(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3[] {
    if (!built) buildGrid();
    if (clearLine(a, b)) return [b.clone()];
    let start = cx(a.z) * GN + cx(a.x);
    if (blocked[start]) {
      for (let r = 1; r < 4 && blocked[start]; r++)
        for (let dz = -r; dz <= r; dz++)
          for (let dx = -r; dx <= r; dx++) {
            const k = (cx(a.z) + dz) * GN + cx(a.x) + dx;
            if (k >= 0 && k < GN * GN && !blocked[k] && blocked[start]) start = k;
          }
    }
    const goal = cx(b.z) * GN + cx(b.x);
    const g = new Float32Array(GN * GN).fill(Infinity);
    const from = new Int32Array(GN * GN).fill(-1);
    const open: number[] = [start];
    const fScore = new Float32Array(GN * GN).fill(Infinity);
    const h = (k: number) =>
      Math.hypot((k % GN) - (goal % GN), Math.floor(k / GN) - Math.floor(goal / GN));
    g[start] = 0;
    fScore[start] = h(start);
    let found = false;
    let iter = 0;
    while (open.length && iter++ < 20000) {
      // il più promettente (lista piccola: scansione lineare)
      let bi = 0;
      for (let k = 1; k < open.length; k++) if (fScore[open[k]!]! < fScore[open[bi]!]!) bi = k;
      const u = open[bi]!;
      open[bi] = open[open.length - 1]!;
      open.pop();
      if (u === goal) {
        found = true;
        break;
      }
      const ux = u % GN,
        uz = Math.floor(u / GN);
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const vx = ux + dx,
            vz = uz + dz;
          if (vx < 0 || vz < 0 || vx >= GN || vz >= GN) continue;
          const v = vz * GN + vx;
          if (blocked[v] && v !== goal) continue;
          if (dx && dz && (blocked[uz * GN + vx] || blocked[vz * GN + ux])) continue;
          const ng = g[u]! + (dx && dz ? 1.414 : 1);
          if (ng < g[v]!) {
            if (g[v] === Infinity) open.push(v);
            g[v] = ng;
            fScore[v] = ng + h(v);
            from[v] = u;
          }
        }
    }
    if (!found) return [b.clone()];
    const cells: THREE.Vector3[] = [];
    for (let k = goal; k !== start && k >= 0; k = from[k]!)
      cells.unshift(new THREE.Vector3(wx(k % GN), 0, wx(Math.floor(k / GN))));
    cells[cells.length - 1] = b.clone();
    // tira la corda: salta i punti intermedi quando si vede il successivo
    const out: THREE.Vector3[] = [];
    let cur = a;
    let k = 0;
    while (k < cells.length) {
      let far = k;
      for (let j = cells.length - 1; j > k; j--)
        if (clearLine(cur, cells[j]!)) {
          far = j;
          break;
        }
      out.push(cells[far]!);
      cur = cells[far]!;
      k = far + 1;
    }
    return out;
  }
  const outdoorIds = nodes.flatMap((n, i) => (n.outdoor ? [i] : []));
  const nearest = (p: THREE.Vector3) => {
    let best = -1,
      bd = Infinity;
    nodes.forEach((n, i) => {
      const dy = Math.abs(n.p.y - p.y);
      if (dy > 1.6) return;
      const d = n.p.distanceToSquared(p) + dy * dy * 4;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };

  return {
    outdoor,
    /** Punti da seguire per andare da `from` a `to` (l'ultimo è `to`). */
    path(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] {
      const fo = outdoor(from),
        tout = outdoor(to);
      if (fo && tout) return gridPath(from, to);
      // Dijkstra con due nodi virtuali: partenza (S) e arrivo (T)
      const N = nodes.length;
      const S = N,
        T = N + 1;
      const startLinks: [number, number][] = fo
        ? nodes.flatMap((n, i) =>
            n.outdoor ? [[i, n.p.distanceTo(from)] as [number, number]] : [],
          )
        : [[nearest(from), 0]];
      const endLinks = new Map<number, number>(
        tout
          ? nodes.flatMap((n, i) =>
              n.outdoor ? [[i, n.p.distanceTo(to)] as [number, number]] : [],
            )
          : [[nearest(to), 0]],
      );
      const dist = new Float64Array(N + 2).fill(Infinity);
      const prev = new Int32Array(N + 2).fill(-1);
      const done = new Uint8Array(N + 2);
      dist[S] = 0;
      for (;;) {
        let u = -1;
        let ud = Infinity;
        for (let i = 0; i < N + 2; i++)
          if (!done[i] && dist[i]! < ud) {
            ud = dist[i]!;
            u = i;
          }
        if (u < 0 || u === T) break;
        done[u] = 1;
        const relax = (v: number, w: number) => {
          if (ud + w < dist[v]!) {
            dist[v] = ud + w;
            prev[v] = u;
          }
        };
        if (u === S) {
          for (const [v, w] of startLinks) if (v >= 0) relax(v, w);
        } else {
          const n = nodes[u]!;
          for (const v of n.edges) relax(v, n.p.distanceTo(nodes[v]!.p));
          if (n.outdoor)
            for (const v of outdoorIds) if (v !== u) relax(v, n.p.distanceTo(nodes[v]!.p) * 1.3);
          const e = endLinks.get(u);
          if (e !== undefined) relax(T, e);
        }
      }
      if (prev[T]! < 0) return [to.clone()];
      const seq: { p: THREE.Vector3; out: boolean }[] = [{ p: to.clone(), out: tout }];
      for (let v = prev[T]!; v !== S && v >= 0; v = prev[v]!)
        seq.unshift({ p: nodes[v]!.p.clone(), out: nodes[v]!.outdoor });
      // i tratti fra due punti all'aperto seguono la griglia, il resto va dritto
      const out: THREE.Vector3[] = [];
      let prevP = from;
      let prevOut = fo;
      for (const q of seq) {
        if (prevOut && q.out) out.push(...gridPath(prevP, q.p));
        else out.push(q.p);
        prevP = q.p;
        prevOut = q.out;
      }
      return out;
    },
    /** un punto a caso vicino a p, raggiungibile (per perlustrare) */
    wander(p: THREE.Vector3, radius: number) {
      if (outdoor(p)) {
        for (let k = 0; k < 8; k++) {
          const q = new THREE.Vector3(
            p.x + (Math.random() - 0.5) * radius * 2,
            0,
            p.z + (Math.random() - 0.5) * radius * 2,
          );
          if (!city.inBuilding(q.x, q.z)) return q;
        }
        return p.clone();
      }
      const near = nodes.filter((n) => n.p.distanceTo(p) < radius && Math.abs(n.p.y - p.y) < 3);
      return (near[Math.floor(Math.random() * near.length)]?.p ?? p).clone();
    },
  };
}

export type Nav = ReturnType<typeof createNav>;
