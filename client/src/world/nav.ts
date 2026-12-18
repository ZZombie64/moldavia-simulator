import * as THREE from 'three';
import { FLOOR_H } from './context';
import { BARRICADE_SHIFT } from './city/building';
import type { City } from './city/city';
import { DITCH } from './city/plan';
import { SPIRAL_HALF_W, SPIRAL_IN, SPIRAL_Z, spiralRise } from './city/stairwell';
import type { Physics } from './physics';

// Grafo di navigazione per gli agenti della milizia: fuori si va dritti, dentro i palazzi
// si seguono i punti del vano scala (rampe, pianerottoli) e degli appartamenti.

interface Node {
  p: THREE.Vector3;
  edges: number[];
  /** nodo raggiungibile dall'esterno in linea retta */
  outdoor: boolean;
  /** il piede della rampa crollata del palazzo con questo numero: si passa solo a barricata sfondata */
  gate?: number;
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

  /** palazzi con la barricata della scala crollata sfondata */
  const openGates = new Set<number>();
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
      if (s.spiral) {
        // la chiocciola del palazzo 19: dal pianerottolo al pezzo piano davanti all'ascensore, poi un giro
        // a metà della scala, che è larga da SPIRAL_IN fino al muro
        const rm = (SPIRAL_IN + SPIRAL_HALF_W) / 2;
        const flat = add(s.x, y, Z(SPIRAL_Z + rm));
        link(land, flat);
        if (prevTop >= 0) link(prevTop, flat);
        if (k < s.floors - 1) {
          let prev = flat;
          for (let i = 1; i <= 8; i++) {
            const th = 0.45 + (i * (2 * Math.PI - 0.9)) / 9;
            const p = add(
              s.x + Math.sin(th) * rm,
              y + spiralRise(th),
              Z(SPIRAL_Z + Math.cos(th) * rm),
            );
            link(prev, p);
            prev = p;
          }
          prevTop = prev;
        }
      } else if (prevTop >= 0) link(prevTop, land);
      for (const apt of city.apartments) {
        const d = apt.doorCenter;
        const half = s.spiral ? SPIRAL_HALF_W : 1.4;
        if (
          Math.abs(d.y - 1 - y) > 0.5 ||
          Math.abs(d.x - s.x) > half + 1.6 ||
          Math.abs(d.z - Z(5.0)) > 1
        )
          continue;
        // dentro si segue il giro della pianta: passa per tutte le stanze, lontano dai mobili
        const adOut = add(s.x + apt.side * (half - 0.55), y, Z(5.0));
        let prev = add(d.x + apt.side * 0.8, y, Z(5.0));
        link(land, adOut);
        link(adOut, prev);
        const first = nodes.length;
        for (const p of apt.route) {
          const q = add(p.x, y, p.z);
          link(prev, q);
          prev = q;
        }
        if (apt.loop) link(prev, first);
      }
      if (k === s.floors - 1 || s.spiral || s.gallery) continue;
      // la scala crollata: si passa dal buco in mezzo alla barricata, e finché è in piedi la milizia non sale
      // (docs/design.md, «Tipi di scala»)
      const gate = s.collapse?.floor === k;
      const a = add(s.x - (gate ? BARRICADE_SHIFT : 0.7), y, Z(4.0));
      if (gate) nodes[a]!.gate = s.bi;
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
  // il palazzo col ballatoio: dalla nicchia al ballatoio, lungo il ballatoio fino alla scala esterna, su per una
  // rampa, indietro per la passerella e su per quella dopo (world/city/building.ts, buildGallery)
  for (const s of city.stairwells) {
    const g = s.gallery;
    if (!g) continue;
    const zg = g.zFront + 0.7;
    const zb = g.zBack - 0.6;
    /** l'attacco della rampa di ogni piano, dietro; a terra si arriva da fuori */
    let back = add(g.ax, 0, zb, true);
    for (let k = 1; k < s.floors; k++) {
      const y = k * FLOOR_H;
      const land = nodes.findIndex(
        (n) => n.p.y === y && n.p.x === s.x && Math.abs(n.p.z - (s.z + 5.0)) < 1e-6,
      );
      const niche = add(s.x, y, zg);
      if (land >= 0) link(land, niche);
      const top = add(g.ax, y, zg);
      link(niche, top);
      link(back, top);
      if (k === s.floors - 1) break;
      const bf = add(g.bx, y, zg);
      const bb = add(g.bx, y, zb);
      back = add(g.ax, y, zb);
      link(top, bf);
      link(bf, bb);
      link(bb, back);
    }
  }
  const bo = add(city.baseDoor.out.x, 0, city.baseDoor.out.z, true);
  const bi = add(city.baseDoor.in.x, 0, city.baseDoor.in.z);
  const bc = add(city.baseDoor.in.x - 1, 0, city.baseDoor.in.z - 2);
  link(bo, bi);
  link(bi, bc);
  // le villette (world/apartments/villa.ts): dal cortile davanti, su per i gradini, dentro la porta e per le stanze
  for (const apt of city.apartments) {
    if (apt.doorYaw === undefined) continue;
    const fx = Math.cos(apt.doorYaw),
      fz = -Math.sin(apt.doorYaw);
    const d = apt.doorCenter,
      y = apt.hinge.y;
    const yard = add(d.x + fx * 3, 0, d.z + fz * 3, true);
    const porch = add(d.x + fx * 0.8, y, d.z + fz * 0.8);
    let prev = add(d.x - fx * 0.6, y, d.z - fz * 0.6);
    link(yard, porch);
    link(porch, prev);
    for (const p of apt.route) {
      const q = add(p.x, p.y, p.z);
      link(prev, q);
      prev = q;
    }
  }

  const onGround = (x: number, z: number) => new THREE.Vector3(x, city.heightAt(x, z), z);
  const outdoor = (p: THREE.Vector3) =>
    p.y < city.heightAt(p.x, p.z) + 1.5 && !city.inBuilding(p.x, p.z);

  // ---- fuori: griglia A* attorno ai palazzi ----
  const CELL = 1.5;
  const HALF = city.plan.half + 3;
  const GN = Math.ceil((HALF * 2) / CELL);
  const blocked = new Uint8Array(GN * GN);
  /**
   * per le macchine: le celle bloccate allargate di una (una macchina non passa fra due alberi). Quelle
   * a due celle (carTight) si possono fare ma costano: fra due auto parcheggiate sfalsate si passa
   */
  const carBlocked = new Uint8Array(GN * GN);
  const carTight = new Uint8Array(GN * GN);
  /** quanto costa in più un metro in macchina: niente sull'asfalto, poco sul marciapiede, molto sull'erba */
  const rough = new Float32Array(GN * GN);
  const ON_LANE = 0.2;
  const ON_WALK = 0.4;
  const ON_GRASS = 2;
  /** quanto fuori strada (in costo) si taglia lo stesso per andare dritti: una ventina di metri d'erba */
  const SHORTCUT = 40;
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
          const e = c.halfExtents()!;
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
      const ground = city.heightAt(t.x, t.z);
      if (t.y - ext[1]! > ground + 1.8 || t.y + ext[1]! < ground + 0.25) return;
      if (ext[0]! > 60 || ext[2]! > 60) return;
      const i0 = cx(t.x - ext[0]! - PAD),
        i1 = cx(t.x + ext[0]! + PAD),
        j0 = cx(t.z - ext[2]! - PAD),
        j1 = cx(t.z + ext[2]! + PAD);
      // girato solo attorno a y e non dritto (un palazzo girato): il rettangolo che lo contiene
      // chiuderebbe anche gli spigoli vuoti, quindi si bloccano solo le celle che lo toccano davvero
      const slanted =
        Math.abs(el[5]! - 1) < 1e-6 && Math.abs(el[0]!) > 1e-6 && Math.abs(el[2]!) > 1e-6;
      const half = CELL / 2;
      const touches = (i: number, j: number) => {
        if (!slanted) return true;
        const dx = wx(i) - t.x,
          dz = wx(j) - t.z;
        return (
          Math.abs(dx * el[0]! + dz * el[2]!) <=
            h[0] + PAD + half * (Math.abs(el[0]!) + Math.abs(el[2]!)) &&
          Math.abs(dx * el[8]! + dz * el[10]!) <=
            h[2] + PAD + half * (Math.abs(el[8]!) + Math.abs(el[10]!))
        );
      };
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) if (touches(i, j)) blocked[j * GN + i] = 1;
    });
    for (let j = 0; j < GN; j++)
      for (let i = 0; i < GN; i++) {
        const on = city.plan.roads.surface(wx(i), wx(j));
        rough[j * GN + i] = on === 'road' ? 0 : on === 'lane' ? ON_LANE : on ? ON_WALK : ON_GRASS;
      }
    // nel fosso una macchina non ci passa: solo sul terrapieno della strada
    for (let j = 0; j < GN; j++)
      for (let i = 0; i < GN; i++)
        if (DITCH.nearest(wx(i), wx(j)).d < 5 && city.heightAt(wx(i), wx(j)) < -0.4)
          carBlocked[j * GN + i] = 1;
    const R2 = 2;
    for (let j = 0; j < GN; j++)
      for (let i = 0; i < GN; i++) {
        if (!blocked[j * GN + i]) continue;
        for (let dz = -R2; dz <= R2; dz++)
          for (let dx = -R2; dx <= R2; dx++) {
            const x = i + dx,
              z = j + dz;
            if (x < 0 || z < 0 || x >= GN || z >= GN) continue;
            carTight[z * GN + x] = 1;
            if (Math.abs(dx) < 2 && Math.abs(dz) < 2) carBlocked[z * GN + x] = 1;
          }
      }
  }
  const clearLine = (a: THREE.Vector3, b: THREE.Vector3, grid = blocked) => {
    const n = Math.ceil(a.distanceTo(b) / 0.5);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (grid[cx(a.z + (b.z - a.z) * t) * GN + cx(a.x + (b.x - a.x) * t)]) return false;
    }
    return true;
  };
  /** il costo in più di andare dritti da a a b in macchina */
  const roughLine = (a: THREE.Vector3, b: THREE.Vector3) => {
    const len = a.distanceTo(b);
    const n = Math.ceil(len / 0.5);
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      sum += rough[cx(a.z + (b.z - a.z) * t) * GN + cx(a.x + (b.x - a.x) * t)]!;
    }
    return n ? (sum * len) / n : 0;
  };
  /** in macchina si va dritti: niente in mezzo, e poca erba */
  const straight = (a: THREE.Vector3, b: THREE.Vector3) =>
    clearLine(a, b, carBlocked) && roughLine(a, b) < SHORTCUT;
  // A* con una coda a priorità (heap binario): anche i percorsi lunghi da una parte all'altra
  const heap: number[] = [];
  const fScore = new Float32Array(GN * GN);
  const g = new Float32Array(GN * GN);
  const from = new Int32Array(GN * GN);
  const closed = new Uint8Array(GN * GN);
  const push = (k: number) => {
    heap.push(k);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (fScore[heap[p]!]! <= fScore[k]!) break;
      heap[i] = heap[p]!;
      i = p;
    }
    heap[i] = k;
  };
  const pop = () => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        const l = i * 2 + 1,
          r = l + 1;
        let m = i;
        let low = fScore[last]!;
        if (l < heap.length && fScore[heap[l]!]! < low) low = fScore[heap[(m = l)]!]!;
        if (r < heap.length && fScore[heap[r]!]! < low) m = r;
        if (m === i) break;
        heap[i] = heap[m]!;
        i = m;
      }
      heap[i] = last;
    }
    return top;
  };
  /** percorso all'aperto da a a b che gira attorno ai palazzi (grid: a piedi o in macchina) */
  function gridPath(a: THREE.Vector3, b: THREE.Vector3, grid = blocked): THREE.Vector3[] {
    if (!built) buildGrid();
    const blocked = grid;
    const car = grid === carBlocked;
    if (car ? straight(a, b) : clearLine(a, b, grid)) return [b.clone()];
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
    g.fill(Infinity);
    from.fill(-1);
    closed.fill(0);
    heap.length = 0;
    const [gx, gz] = [goal % GN, Math.floor(goal / GN)];
    // Math.sqrt e non hypot: qui si passa decine di migliaia di volte, ed è molto più lento
    const h = (k: number) => {
      const x = (k % GN) - gx,
        z = Math.floor(k / GN) - gz;
      return Math.sqrt(x * x + z * z);
    };
    g[start] = 0;
    fScore[start] = h(start);
    push(start);
    let found = false;
    // il più vicino all'arrivo, se l'arrivo non si raggiunge (dentro un cespuglio, oltre un muro)
    let best = start;
    while (heap.length) {
      const u = pop();
      if (closed[u]) continue;
      closed[u] = 1;
      if (h(u) < h(best)) best = u;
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
          const cost = car ? (carTight[v] ? 2 : 1) + rough[v]! : 1;
          const ng = g[u]! + (dx && dz ? 1.414 : 1) * cost;
          if (ng < g[v]!) {
            g[v] = ng;
            fScore[v] = ng + h(v) * 1.05;
            from[v] = u;
            push(v);
          }
        }
    }
    const end = found ? goal : best;
    if (end === start) return [b.clone()];
    const cells: THREE.Vector3[] = [];
    for (let k = end; k !== start && k >= 0; k = from[k]!)
      cells.unshift(onGround(wx(k % GN), wx(Math.floor(k / GN))));
    if (found) cells[cells.length - 1] = b.clone();
    // tira la corda: salta i punti intermedi quando si vede il successivo. In macchina solo se il
    // tratto dritto non passa su più erba del percorso che salta
    const off = [roughLine(a, cells[0]!)];
    for (let i = 1; i < cells.length; i++)
      off.push(off[i - 1]! + roughLine(cells[i - 1]!, cells[i]!));
    const out: THREE.Vector3[] = [];
    let cur = a;
    let curOff = 0;
    let k = 0;
    while (k < cells.length) {
      let far = k;
      for (let j = cells.length - 1; j > k; j--)
        if (
          clearLine(cur, cells[j]!, grid) &&
          (!car || roughLine(cur, cells[j]!) <= off[j]! - curOff + 1)
        ) {
          far = j;
          break;
        }
      out.push(cells[far]!);
      cur = cells[far]!;
      curOff = off[far]!;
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
    /** la barricata della scala crollata del palazzo bi è sfondata (o di nuovo in piedi, la notte dopo) */
    setGate(bi: number, open: boolean) {
      if (open) openGates.add(bi);
      else openGates.delete(bi);
    },
    outdoor,
    /** quota del terreno all'aperto */
    heightAt: city.heightAt,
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
          for (const v of n.edges) {
            const g = nodes[v]!.gate;
            if (g !== undefined && !openGates.has(g)) continue;
            relax(v, n.p.distanceTo(nodes[v]!.p));
          }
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
    /** percorso per una macchina: per strada finché conviene, lontano dagli ostacoli */
    drivePath(from: THREE.Vector3, to: THREE.Vector3) {
      return gridPath(from, to, carBlocked);
    },
    /** ostacoli veri (palazzi, alberi, lampioni) fra due punti all'aperto */
    walkClear(a: THREE.Vector3, b: THREE.Vector3) {
      if (!built) buildGrid();
      return clearLine(a, b);
    },
    /** in macchina si può andare dritti? Niente in mezzo e poca erba */
    driveClear(a: THREE.Vector3, b: THREE.Vector3) {
      if (!built) buildGrid();
      return straight(a, b);
    },
    /** un punto a caso vicino a p, raggiungibile (per perlustrare) */
    wander(p: THREE.Vector3, radius: number) {
      if (outdoor(p)) {
        for (let k = 0; k < 8; k++) {
          const q = onGround(
            p.x + (Math.random() - 0.5) * radius * 2,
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
