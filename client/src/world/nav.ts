import { TOWER } from './city/ballatoio';
import type RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { FLOOR_H } from './context';
import type { City } from './city/city';
import { VILLA } from './apartments/villa';
import { DITCH } from './city/plan';
import type { RoadNet } from './city/roads';
import { GROUND, LAND, naviRoads } from './navi/layout';
import { SHAFT, SPIRAL_HALF_W, SPIRAL_IN, SPIRAL_Z, THROUGH, spiralRise } from './city/stairwell';
import type { Physics } from './physics';
import { DECKS } from '@game/shared';

// Grafo di navigazione per gli agenti della milizia: fuori si va dritti, dentro i palazzi
// si seguono i punti del vano scala (rampe, pianerottoli) e degli appartamenti.

interface Node {
  p: THREE.Vector3;
  edges: number[];
  /** nodo raggiungibile dall'esterno in linea retta */
  outdoor: boolean;
  /** il piede della rampa crollata del palazzo con questo numero: si passa solo a barricata sfondata */
  gate?: number;
  /** dentro la porta sul retro di questo palazzo: da un'uscita all'altra si passa solo le notti che è aperto */
  passage?: number;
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
    /** la scala passante: il corridoio del piano, dal pianerottolo al fondo */
    let hall: [number, number] | null = null;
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
      } else if (s.back) {
        // il corridoio accanto alla rampa; al piano terra porta all'uscita sul retro
        const near = add(s.x + THROUGH.exit, y, Z(THROUGH.front + 0.3));
        const far = add(s.x + THROUGH.exit, y, Z(THROUGH.back - 0.8));
        link(land, near);
        link(near, far);
        if (prevTop >= 0) link(prevTop, far);
        hall = [near, far];
        if (k === 0) {
          const inside = add(s.back.x, 0, s.back.z + 0.8);
          nodes[inside]!.passage = s.bi;
          const outside = add(s.back.x, 0, s.back.z - 1.8, true);
          link(far, inside);
          link(inside, outside);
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
      if (s.shaft) {
        // tre rampe attorno al pozzo
        const m = (1.4 + SHAFT.half) / 2;
        const foot = add(s.x - m, y, Z(SHAFT.front + 0.1));
        const c1 = add(s.x - m, y + SHAFT.low, Z(SHAFT.back / 2 + 0.05));
        const c2 = add(s.x + m, y + SHAFT.high, Z(SHAFT.back / 2 + 0.05));
        prevTop = add(s.x + m, y + FLOOR_H, Z(SHAFT.front + 0.1));
        link(land, foot);
        link(foot, c1);
        link(c1, c2);
        link(c2, prevTop);
        continue;
      }
      if (hall) {
        const foot = add(s.x - THROUGH.exit, y, Z(THROUGH.front + 0.2));
        prevTop = add(s.x - THROUGH.exit, y + FLOOR_H, Z(THROUGH.back - 0.4));
        link(land, foot);
        link(foot, prevTop);
        continue;
      }
      // la scala crollata: si passa dal buco in mezzo alla barricata, e finché è in piedi la milizia non sale
      // (docs/design.md, «Tipi di scala»)
      const gate = s.collapse?.floor === k;
      const a = add(s.x - 0.7, y, Z(4.0));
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
  // il palazzo col ballatoio: dalla nicchia al ballatoio, lungo il ballatoio fino alla torre della scala; a ogni piano
  // su per la rampa di fuori, il pianerottolo di mezzo, e su per quella di dentro (world/city/ballatoio.ts)
  for (const s of city.stairwells) {
    const g = s.gallery;
    if (!g) continue;
    const zg = g.zFront + 0.7;
    const [out, inn] = [g.east + TOWER.outer, g.east + TOWER.inner];
    const zm = g.zFront - TOWER.run;
    /** davanti alla rampa di fuori, a ogni piano; a terra ci si arriva dalla strada, dritti */
    let foot = add(out, 0, zg);
    link(foot, add(out, 0, g.zFront + 2.4, true));
    for (let k = 0; k < s.floors - 1; k++) {
      const y = k * FLOOR_H;
      const [mid, top] = [y + FLOOR_H / 2, y + FLOOR_H];
      const a = add(out, y, g.zFront);
      const b = add(out, mid, zm - 0.65);
      const c = add(inn, mid, zm - 0.65);
      const d = add(inn, top, g.zFront + 0.05);
      const land = add(inn, top, zg);
      link(foot, a);
      link(a, b);
      link(b, c);
      link(c, d);
      link(d, land);
      foot = add(out, top, zg);
      link(land, foot);
      const niche = add(s.x, top, zg);
      link(land, niche);
      const door = nodes.findIndex(
        (n) => n.p.y === top && n.p.x === s.x && Math.abs(n.p.z - (s.z + 5.0)) < 1e-6,
      );
      if (door >= 0) link(door, niche);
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
    // la quota di terra: zero nel quartiere, quella della terrazza sulla collina di Navi
    const yard = add(d.x + fx * 3, y - VILLA.floor, d.z + fz * 3, true);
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

  // la botola delle villette: dal pavimento della cucina giù per la scala a pioli, e la cantina. Il tratto è quasi
  // verticale: gli agenti lo fanno a parte (npc/militia/walking.ts, climb)
  for (const v of city.villas) {
    const up = add(v.hatchUp.x, v.hatchUp.y, v.hatchUp.z);
    nodes
      .map((n, i) => ({
        i,
        d: i === up || Math.abs(n.p.y - v.hatchUp.y) > 0.1 ? 99 : n.p.distanceTo(v.hatchUp),
      }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 2)
      .forEach(({ i }) => link(up, i));
    let prev = add(v.hatchDown.x, v.hatchDown.y, v.hatchDown.z);
    link(up, prev);
    // fra le cassette e la scala a pioli si passa solo dritti: prima in fondo al varco, poi sotto la finestrella
    const lane = add(v.cellarLane.x, v.cellarLane.y, v.cellarLane.z);
    link(prev, lane);
    link(lane, add(v.windowIn.x, v.windowIn.y, v.windowIn.z));
    for (const p of v.cellarWalk) {
      const q = add(p.x, p.y, p.z);
      link(prev, q);
      prev = q;
    }
  }
  // le navi del porto: le passerelle, i ponti, i corridoi (shared/src/harbour.ts)
  for (const way of DECKS) {
    let last: number | null = null;
    way.forEach(([x, y, z], i) => {
      const q = add(x, y, z, y === 0 && i === 0);
      if (last !== null) link(last, q);
      last = q;
    });
  }

  // il giro di una casa va in fondo a una stanza e torna indietro per gli stessi punti: sono lo stesso posto. Senza
  // unirli, chi era a metà doveva ripassare dal fondo della stanza, e a ogni ricalcolo cambiava idea
  const spots = new Map<string, number>();
  nodes.forEach((n, i) => {
    const key = [n.p.x, n.p.y, n.p.z].map((v) => Math.round(v * 20)).join();
    const twin = spots.get(key);
    if (twin === undefined) spots.set(key, i);
    else if (!nodes[twin]!.edges.includes(i)) link(twin, i);
  });

  const onGround = (x: number, z: number) => new THREE.Vector3(x, city.heightAt(x, z), z);
  const outdoor = (p: THREE.Vector3) =>
    p.y < city.heightAt(p.x, p.z) + 1.5 && !city.inBuilding(p.x, p.z);

  // ---- fuori: griglia A* attorno ai palazzi ----
  const CELL = 1.5;
  /** Una griglia per ogni sponda del lago: il quartiere e Navi. Fra l'una e l'altra la milizia non passa. */
  interface Area {
    x0: number;
    z0: number;
    nx: number;
    nz: number;
    roads: RoadNet;
    /** sotto questa quota non si va (l'acqua del lago) */
    floor: number;
    blocked: Uint8Array;
    /**
     * per le macchine: le celle bloccate allargate di una (una macchina non passa fra due alberi). Quelle
     * a due celle (carTight) si possono fare ma costano: fra due auto parcheggiate sfalsate si passa
     */
    carBlocked: Uint8Array;
    carTight: Uint8Array;
    /** quanto costa in più un metro in macchina: niente sull'asfalto, poco sul marciapiede, molto sull'erba */
    rough: Float32Array;
    built: boolean;
  }
  type Grid = 'blocked' | 'carBlocked';
  const area = (
    [x0, x1, z0, z1]: [number, number, number, number],
    roads: RoadNet,
    floor: number,
  ): Area => {
    const nx = Math.ceil((x1 - x0) / CELL),
      nz = Math.ceil((z1 - z0) / CELL);
    const n = nx * nz;
    return {
      x0,
      z0,
      nx,
      nz,
      roads,
      floor,
      blocked: new Uint8Array(n),
      carBlocked: new Uint8Array(n),
      carTight: new Uint8Array(n),
      rough: new Float32Array(n),
      built: false,
    };
  };
  const HALF = city.plan.half + 3;
  const quarter = area([-HALF, HALF, -HALF, HALF], city.plan.roads, -Infinity);
  const navi = area([LAND.x0 - 6, GROUND.x1, LAND.z0 - 6, LAND.z1 + 6], naviRoads, -0.9);
  const areaOf = (p: { x: number }) => (p.x > navi.x0 ? navi : quarter);
  const ON_LANE = 0.2;
  const ON_WALK = 0.4;
  const ON_GRASS = 2;
  /** quanto fuori strada (in costo) si taglia lo stesso per andare dritti: una ventina di metri d'erba */
  const SHORTCUT = 40;
  const cellX = (A: Area, x: number) =>
    Math.max(0, Math.min(A.nx - 1, Math.floor((x - A.x0) / CELL)));
  const cellZ = (A: Area, z: number) =>
    Math.max(0, Math.min(A.nz - 1, Math.floor((z - A.z0) / CELL)));
  const midX = (A: Area, i: number) => A.x0 + (i + 0.5) * CELL;
  const midZ = (A: Area, j: number) => A.z0 + (j + 0.5) * CELL;
  /** costruita al primo uso, quando la fisica ha già fatto un passo: palazzi, alberi, auto, panchine */
  function buildGrid(A: Area) {
    A.built = true;
    const { nx, nz, blocked, carBlocked, carTight, rough } = A;
    const { RAPIER: R, world } = phys;
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const [x, z] = [midX(A, i), midZ(A, j)];
        blocked[j * nx + i] = city.inBuilding(x, z) || city.heightAt(x, z) < A.floor ? 1 : 0;
      }
    // ogni collider fisso all'altezza di una persona diventa celle bloccate (con margine)
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const PAD = 0.45;
    const block = (h: [number, number, number], t: RAPIER.Vector, r: RAPIER.Rotation) => {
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
      // sull'altra sponda
      if (t.x + ext[0]! < A.x0 || t.x - ext[0]! > A.x0 + nx * CELL) return;
      const i0 = cellX(A, t.x - ext[0]! - PAD),
        i1 = cellX(A, t.x + ext[0]! + PAD),
        j0 = cellZ(A, t.z - ext[2]! - PAD),
        j1 = cellZ(A, t.z + ext[2]! + PAD);
      // girato solo attorno a y e non dritto (un palazzo girato): il rettangolo che lo contiene
      // chiuderebbe anche gli spigoli vuoti, quindi si bloccano solo le celle che lo toccano davvero
      const slanted =
        Math.abs(el[5]! - 1) < 1e-6 && Math.abs(el[0]!) > 1e-6 && Math.abs(el[2]!) > 1e-6;
      const half = CELL / 2;
      const touches = (i: number, j: number) => {
        if (!slanted) return true;
        const dx = midX(A, i) - t.x,
          dz = midZ(A, j) - t.z;
        return (
          Math.abs(dx * el[0]! + dz * el[2]!) <=
            h[0] + PAD + half * (Math.abs(el[0]!) + Math.abs(el[2]!)) &&
          Math.abs(dx * el[8]! + dz * el[10]!) <=
            h[2] + PAD + half * (Math.abs(el[8]!) + Math.abs(el[10]!))
        );
      };
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) if (touches(i, j)) blocked[j * nx + i] = 1;
    };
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
        case R.ShapeType.Compound: {
          // le scatole ferme della città, raccolte a riquadri (physics.ts, settle)
          const all = c.shape as RAPIER.Compound;
          all.shapes.forEach((s, i) => {
            const e = (s as RAPIER.Cuboid).halfExtents;
            block([e.x, e.y, e.z], all.positions[i]!, all.rotations[i]!);
          });
          return;
        }
        default:
          return;
      }
      block(h, c.translation(), c.rotation());
    });
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const on = A.roads.surface(midX(A, i), midZ(A, j));
        rough[j * nx + i] = on === 'road' ? 0 : on === 'lane' ? ON_LANE : on ? ON_WALK : ON_GRASS;
      }
    // nel fosso una macchina non ci passa: solo sul terrapieno della strada
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        if (
          A === quarter &&
          DITCH.nearest(midX(A, i), midZ(A, j)).d < 5 &&
          city.heightAt(midX(A, i), midZ(A, j)) < -0.4
        )
          carBlocked[j * nx + i] = 1;
    const R2 = 2;
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        if (!blocked[j * nx + i]) continue;
        for (let dz = -R2; dz <= R2; dz++)
          for (let dx = -R2; dx <= R2; dx++) {
            const x = i + dx,
              z = j + dz;
            if (x < 0 || z < 0 || x >= nx || z >= nz) continue;
            carTight[z * nx + x] = 1;
            if (Math.abs(dx) < 2 && Math.abs(dz) < 2) carBlocked[z * nx + x] = 1;
          }
      }
  }
  /** la griglia di questa sponda, pronta */
  const ready = (p: { x: number }) => {
    const A = areaOf(p);
    if (!A.built) buildGrid(A);
    return A;
  };
  const clearLine = (a: THREE.Vector3, b: THREE.Vector3, which: Grid = 'blocked') => {
    const A = ready(a);
    if (areaOf(b) !== A) return false;
    const grid = A[which];
    const n = Math.ceil(a.distanceTo(b) / 0.5);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      if (grid[cellZ(A, a.z + (b.z - a.z) * t) * A.nx + cellX(A, a.x + (b.x - a.x) * t)])
        return false;
    }
    return true;
  };
  /** il costo in più di andare dritti da a a b in macchina (tutti e due sulla stessa sponda) */
  const roughLine = (a: THREE.Vector3, b: THREE.Vector3) => {
    const A = ready(a);
    const len = a.distanceTo(b);
    const n = Math.ceil(len / 0.5);
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      sum += A.rough[cellZ(A, a.z + (b.z - a.z) * t) * A.nx + cellX(A, a.x + (b.x - a.x) * t)]!;
    }
    return n ? (sum * len) / n : 0;
  };
  /** in macchina si va dritti: niente in mezzo, e poca erba */
  const straight = (a: THREE.Vector3, b: THREE.Vector3) =>
    clearLine(a, b, 'carBlocked') && roughLine(a, b) < SHORTCUT;
  // A* con una coda a priorità (heap binario): anche i percorsi lunghi da una parte all'altra
  const heap: number[] = [];
  const most = Math.max(quarter.blocked.length, navi.blocked.length);
  const fScore = new Float32Array(most);
  const g = new Float32Array(most);
  const from = new Int32Array(most);
  const closed = new Uint8Array(most);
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
  function gridPath(a: THREE.Vector3, b: THREE.Vector3, grid: Grid = 'blocked'): THREE.Vector3[] {
    const A = ready(a);
    const { nx, nz, carTight, rough } = A;
    const blocked = A[grid];
    const car = grid === 'carBlocked';
    // chi scappa sull'altra sponda del lago: si arriva alla riva, e lì ci si ferma
    const across = areaOf(b) !== A;
    if (car ? straight(a, b) : clearLine(a, b, grid)) return [b.clone()];
    let start = cellZ(A, a.z) * nx + cellX(A, a.x);
    if (blocked[start]) {
      for (let r = 1; r < 4 && blocked[start]; r++)
        for (let dz = -r; dz <= r; dz++)
          for (let dx = -r; dx <= r; dx++) {
            const k = (cellZ(A, a.z) + dz) * nx + cellX(A, a.x) + dx;
            if (k >= 0 && k < nx * nz && !blocked[k] && blocked[start]) start = k;
          }
    }
    const goal = cellZ(A, b.z) * nx + cellX(A, b.x);
    g.fill(Infinity);
    from.fill(-1);
    closed.fill(0);
    heap.length = 0;
    const [gx, gz] = [goal % nx, Math.floor(goal / nx)];
    // Math.sqrt e non hypot: qui si passa decine di migliaia di volte, ed è molto più lento
    const h = (k: number) => {
      const x = (k % nx) - gx,
        z = Math.floor(k / nx) - gz;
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
      const ux = u % nx,
        uz = Math.floor(u / nx);
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dz) continue;
          const vx = ux + dx,
            vz = uz + dz;
          if (vx < 0 || vz < 0 || vx >= nx || vz >= nz) continue;
          const v = vz * nx + vx;
          if (blocked[v] && v !== goal) continue;
          if (dx && dz && (blocked[uz * nx + vx] || blocked[vz * nx + ux])) continue;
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
    if (end === start) return [across ? a.clone() : b.clone()];
    const cells: THREE.Vector3[] = [];
    for (let k = end; k !== start && k >= 0; k = from[k]!)
      cells.unshift(onGround(midX(A, k % nx), midZ(A, Math.floor(k / nx))));
    if (found && !across) cells[cells.length - 1] = b.clone();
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
  /** tutti i tratti del grafo, una volta sola */
  const edges = nodes.flatMap((n, i) =>
    n.edges.filter((j) => j > i).map((j) => [i, j] as [number, number]),
  );
  /** i tratti che stanotte si possono fare: niente barricate in piedi né portoni sul retro chiusi */
  const shut = (n: Node) =>
    (n.gate !== undefined && !openGates.has(n.gate)) ||
    (n.passage !== undefined && !city.isOpen(n.passage));
  const { RAPIER: RP, world: W } = phys;
  /** un muro o un mobile fra due punti, all'altezza della vita (porte, persone e macchine non contano) */
  const walled = (a: THREE.Vector3, b: THREE.Vector3) => {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len < 0.05) return false;
    d.divideScalar(len);
    const ray = new RP.Ray({ x: a.x, y: a.y + 0.9, z: a.z }, d);
    return !!W.castRay(ray, len, true, undefined, undefined, undefined, undefined, (c) => {
      const body = c.parent();
      return !body || body.isFixed();
    });
  };
  interface Hook {
    a: number;
    b: number;
    /** il punto del tratto più vicino, e quanto è lontano */
    at: THREE.Vector3;
    d: number;
  }
  /**
   * Dove ci si aggancia al grafo: il punto più vicino del tratto più vicino, non il nodo più vicino. Col nodo, chi era
   * a un terzo di una rampa a ogni ricalcolo tornava al piede e non saliva mai (22 dicembre: gli agenti arrivavano in
   * cima solo alla chiocciola, che ha i punti fitti). Fra i tratti vicini vince quello che non sta dietro un muro.
   */
  const hook = (p: THREE.Vector3): Hook | null => {
    const near: (Hook & { k: number })[] = [];
    const ab = new THREE.Vector3();
    for (const [a, b] of edges) {
      const [A, B] = [nodes[a]!, nodes[b]!];
      if (Math.min(A.p.y, B.p.y) > p.y + 1.6 || Math.max(A.p.y, B.p.y) < p.y - 1.6) continue;
      if (shut(A) || shut(B)) continue;
      // sui pioli della botola non ci si aggancia: o si è sopra o si è sotto
      if (Math.abs(A.p.y - B.p.y) > 1.5 && Math.hypot(A.p.x - B.p.x, A.p.z - B.p.z) < 1.2) continue;
      ab.subVectors(B.p, A.p);
      const t = Math.max(
        0,
        Math.min(
          1,
          ((p.x - A.p.x) * ab.x + (p.y - A.p.y) * ab.y + (p.z - A.p.z) * ab.z) /
            (ab.lengthSq() || 1),
        ),
      );
      const at = A.p.clone().addScaledVector(ab, t);
      const dy = Math.abs(at.y - p.y);
      if (dy > 1.6) continue;
      const d = at.distanceTo(p);
      near.push({ a, b, at, d, k: d * d + dy * dy * 4 });
    }
    near.sort((x, y) => x.k - y.k);
    return near.slice(0, 8).find((h) => !walled(p, h.at)) ?? near[0] ?? null;
  };
  /**
   * All'aperto ma già su un passaggio: i primi gradini del ballatoio o del portichetto, la soglia di un portone. Da lì
   * si va avanti sul tratto, non si torna al punto fuori per ricominciare.
   */
  const onSteps = (p: THREE.Vector3) => {
    const h = hook(p);
    if (!h || (nodes[h.a]!.outdoor && nodes[h.b]!.outdoor)) return false;
    return h.d < (p.y > city.heightAt(p.x, p.z) + 0.35 ? 0.9 : 0.6);
  };

  return {
    /** la barricata della scala crollata del palazzo bi è sfondata (o di nuovo in piedi, la notte dopo) */
    setGate(bi: number, open: boolean) {
      if (open) openGates.add(bi);
      else openGates.delete(bi);
    },
    outdoor,
    walled,
    /** quota del terreno all'aperto */
    heightAt: city.heightAt,
    /** Punti da seguire per andare da `from` a `to` (l'ultimo è `to`). */
    path(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3[] {
      const fo = outdoor(from) && !onSteps(from),
        tout = outdoor(to) && !onSteps(to);
      if (fo && tout) return gridPath(from, to);
      // vicini e senza niente in mezzo: dritto addosso (nelle stanze, fuori dal giro dei punti)
      if (
        !fo &&
        !tout &&
        Math.abs(from.y - to.y) < 0.5 &&
        from.distanceTo(to) < 3 &&
        !walled(from, to)
      )
        return [to.clone()];
      const hf = fo ? null : hook(from);
      const ht = tout ? null : hook(to);
      // sullo stesso tratto (la stessa rampa): dritto
      if (hf && ht && hf.a === ht.a && hf.b === ht.b)
        return ht.d > 0.5 ? [ht.at, to.clone()] : [to.clone()];
      // Dijkstra con due nodi virtuali: partenza (S) e arrivo (T)
      const N = nodes.length;
      const S = N,
        T = N + 1;
      const startLinks: [number, number][] = fo
        ? nodes.flatMap((n, i) =>
            n.outdoor ? [[i, n.p.distanceTo(from)] as [number, number]] : [],
          )
        : hf
          ? [hf.a, hf.b].map((i) => [i, hf.d + nodes[i]!.p.distanceTo(hf.at)])
          : [];
      const endLinks = new Map<number, number>(
        tout
          ? nodes.flatMap((n, i) =>
              n.outdoor ? [[i, n.p.distanceTo(to)] as [number, number]] : [],
            )
          : ht
            ? [ht.a, ht.b].map((i) => [i, ht.d + nodes[i]!.p.distanceTo(ht.at)] as [number, number])
            : [],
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
            if (shut(nodes[v]!)) continue;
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
      // fuori dal giro si esce (e si rientra) nel punto più vicino, non tagliando per i muri
      if (ht && ht.d > 0.5) seq.unshift({ p: ht.at, out: false });
      for (let v = prev[T]!; v !== S && v >= 0; v = prev[v]!)
        seq.unshift({ p: nodes[v]!.p.clone(), out: nodes[v]!.outdoor });
      if (hf && hf.d > 0.5) seq.unshift({ p: hf.at, out: false });
      // i tratti fra due punti all'aperto seguono la griglia, il resto va dritto
      const out: THREE.Vector3[] = [];
      let prevP = from;
      let prevOut = fo;
      for (const q of seq) {
        if (prevOut && q.out) {
          out.push(...gridPath(prevP, q.p));
          // un passaggio (il portone, l'attacco della scala esterna) in una cella chiusa: la griglia si ferma
          // accanto, ma lì ci si deve passare davvero
          const last = out[out.length - 1];
          if (q !== seq[seq.length - 1] && last && last.distanceTo(q.p) > 0.3) out.push(q.p);
        } else out.push(q.p);
        prevP = q.p;
        prevOut = q.out;
      }
      return out;
    },
    /** percorso per una macchina: per strada finché conviene, lontano dagli ostacoli */
    drivePath(from: THREE.Vector3, to: THREE.Vector3) {
      return gridPath(from, to, 'carBlocked');
    },
    /** ostacoli veri (palazzi, alberi, lampioni) fra due punti all'aperto */
    walkClear(a: THREE.Vector3, b: THREE.Vector3) {
      return clearLine(a, b);
    },
    /** in macchina si può andare dritti? Niente in mezzo e poca erba */
    driveClear(a: THREE.Vector3, b: THREE.Vector3) {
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
      // anche il piano sopra e quello sotto: per le scale si cerca, non si gira solo sul pianerottolo
      const near = nodes.filter(
        (n) =>
          Math.hypot(n.p.x - p.x, n.p.z - p.z) < radius &&
          Math.abs(n.p.y - p.y) < FLOOR_H + 0.3 &&
          !shut(n),
      );
      return (near[Math.floor(Math.random() * near.length)]?.p ?? p).clone();
    },
  };
}

export type Nav = ReturnType<typeof createNav>;
