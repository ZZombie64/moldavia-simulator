// La rete delle strade: ogni strada è una linea di punti, anche storta. Da qui si sa dov'è la strada più
// vicina, dove si incrociano, dove escono dal quartiere e dove passano i marciapiedi. Solo numeri.

export type P2 = [number, number];

export interface Road {
  id: string;
  /** i punti per cui passa (x, z); gli angoli li arrotonda la rete */
  p: P2[];
  /** larghezza dell'asfalto e di ognuno dei due marciapiedi */
  w: number;
  walk: number;
  trolley?: boolean;
  /** di terra battuta invece che d'asfalto */
  dirt?: boolean;
  /** stradina: porta ai portoni, ci si va piano e il traffico di passaggio la evita */
  lane?: boolean;
}

/** Un punto su una strada e la direzione in cui va lì. */
export interface OnRoad {
  x: number;
  z: number;
  dx: number;
  dz: number;
}

/** per quanti metri attorno a un vertice la direzione passa da un tratto all'altro */
const BLEND = 3;

/** Una linea di punti percorsa a metri: `s` = strada fatta dall'inizio. */
export class Line {
  readonly len: number;
  private readonly from: number[] = [0];
  private readonly dir: P2[] = [];
  /** gli stessi tratti in fila, per `nearest`: x, z, direzione x e z, lunghezza */
  private readonly legs: Float64Array;

  constructor(readonly p: P2[]) {
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1]!;
      const [bx, bz] = p[i]!;
      const l = Math.hypot(bx - ax, bz - az);
      this.dir.push([(bx - ax) / l, (bz - az) / l]);
      this.from.push(this.from[i - 1]! + l);
    }
    this.len = this.from[p.length - 1]!;
    this.legs = new Float64Array(
      this.dir.flatMap(([dx, dz], i) => [...p[i]!, dx, dz, this.from[i + 1]! - this.from[i]!]),
    );
  }

  /** Il punto a `s` metri, `off` metri a destra di chi la percorre. Oltre i capi tira dritto. */
  at(s: number, off = 0): OnRoad {
    const last = this.dir.length - 1;
    let i = 0;
    while (i < last && s > this.from[i + 1]!) i++;
    const u = s - this.from[i]!;
    const [a, d] = [this.p[i]!, this.dir[i]!];
    let [dx, dz] = d;
    // vicino a un vertice gira un po' alla volta: chi sta di lato non fa scatti
    const near = Math.min(BLEND, (this.from[i + 1]! - this.from[i]!) / 2);
    const left = this.from[i + 1]! - s;
    const other =
      i > 0 && u < near ? this.dir[i - 1] : i < last && left < near ? this.dir[i + 1] : null;
    if (other) {
      const k = 0.5 * (1 - Math.min(u, left) / near);
      dx += (other[0] - dx) * k;
      dz += (other[1] - dz) * k;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
    }
    return { x: a[0] + d[0] * u - dz * off, z: a[1] + d[1] * u + dx * off, dx, dz };
  }

  /** Il punto della linea più vicino: a che metro, quanto dista e da che parte sta (1 = destra). */
  nearest(x: number, z: number) {
    // si chiama centinaia di migliaia di volte mentre si costruisce la città: niente oggetti nel giro
    let at = 0,
      along = 0,
      d2 = Infinity;
    const { legs } = this;
    for (let i = 0; i < legs.length; i += 5) {
      const ax = x - legs[i]!,
        az = z - legs[i + 1]!,
        dx = legs[i + 2]!,
        dz = legs[i + 3]!,
        l = legs[i + 4]!;
      let t = ax * dx + az * dz;
      if (t > l) t = l;
      if (!(t > 0)) t = 0;
      const ox = ax - dx * t,
        oz = az - dz * t;
      const d = ox * ox + oz * oz;
      if (d < d2) ((d2 = d), (at = i), (along = t));
    }
    const ax = legs[at]!,
      az = legs[at + 1]!,
      dx = legs[at + 2]!,
      dz = legs[at + 3]!;
    const side: 1 | -1 = (z - az) * dx - (x - ax) * dz < 0 ? -1 : 1;
    return { s: this.from[at / 5]! + along, d: Math.sqrt(d2), side };
  }

  /** il pezzo fra due metri; con a > b è percorso al contrario */
  slice(a: number, b: number): P2[] {
    const [lo, hi] = a < b ? [a, b] : [b, a];
    const xz = (s: number): P2 => {
      const q = this.at(s);
      return [q.x, q.z];
    };
    const mid = this.p.filter((_, i) => this.from[i]! > lo + 0.01 && this.from[i]! < hi - 0.01);
    const out = [xz(lo), ...mid, xz(hi)];
    return a < b ? out : out.reverse();
  }
}

/** Smussa gli angoli di una linea; i tratti dritti restano come sono. */
export function rounded(p: P2[], radius: number): P2[] {
  const out: P2[] = [p[0]!];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, v, b] = [p[i - 1]!, p[i]!, p[i + 1]!];
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]),
      lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    if (la < 0.01) continue;
    const cos = ((v[0] - a[0]) * (b[0] - v[0]) + (v[1] - a[1]) * (b[1] - v[1])) / (la * lb);
    const turn = Math.acos(Math.max(-1, Math.min(1, cos)));
    if (turn < 0.02) continue; // di fila: il vertice non serve
    const cut = Math.min(radius * Math.tan(turn / 2), la / 2, lb / 2);
    const n = Math.max(2, Math.ceil(turn / 0.14));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const [ka, kb] = [((1 - t) ** 2 * cut) / la, (t * t * cut) / lb];
      out.push([
        v[0] + (a[0] - v[0]) * ka + (b[0] - v[0]) * kb,
        v[1] + (a[1] - v[1]) * ka + (b[1] - v[1]) * kb,
      ]);
    }
  }
  out.push(p[p.length - 1]!);
  return out.filter(
    (q, i) => !i || Math.hypot(q[0] - out[i - 1]![0], q[1] - out[i - 1]![1]) > 0.01,
  );
}

/** raggio con cui si arrotondano le strade, e le svolte di chi passa da una all'altra */
const ROAD_RADIUS = 14;
const LANE_RADIUS = 5;
const TURN_RADIUS = 7;

export interface Junction {
  x: number;
  z: number;
  /** le strade che ci passano: quale (indice) e a che metro */
  arms: { road: number; s: number }[];
}

/** Tutte le strade insieme: la più vicina, gli incroci, le uscite, i percorsi. */
export class RoadNet {
  readonly lines: Line[];
  readonly junctions: Junction[] = [];
  private readonly boxes: [number, number, number, number][];

  constructor(
    readonly roads: Road[],
    private readonly half: number,
  ) {
    const radius = (r: Road) => (r.lane ? LANE_RADIUS : ROAD_RADIUS);
    const first = roads.map((r) => new Line(rounded(r.p, radius(r))));
    const sharp = roads.map((r) => new Line(r.p));
    /** chi finisce su una curva di un'altra strada si sposta con lei: arrotondata, passa più in dentro */
    const snap = (q: P2, i: number): P2 => {
      const h = sharp.findIndex((l, j) => {
        if (j === i) return false;
        const n = l.nearest(...q);
        return n.d < 0.6 && n.s > 0.6 && n.s < l.len - 0.6;
      });
      if (h < 0) return q;
      const at = first[h]!.at(first[h]!.nearest(...q).s);
      return [at.x, at.z];
    };
    this.lines = roads.map((r, i) => {
      const p = [snap(r.p[0]!, i), ...r.p.slice(1, -1), snap(r.p[r.p.length - 1]!, i)];
      return new Line(rounded(p, radius(r)));
    });
    this.boxes = this.lines.map(({ p }) => {
      const xs = p.map((q) => q[0]),
        zs = p.map((q) => q[1]);
      return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    });
    for (let i = 0; i < roads.length; i++)
      for (let j = i + 1; j < roads.length; j++) this.meet(i, j);
  }

  /** dove due strade si incrociano, o dove una finisce sull'altra */
  private meet(i: number, j: number) {
    const [a, b] = [this.lines[i]!, this.lines[j]!];
    const touch = (line: Line, other: Line, road: Road) => {
      for (const s of [0, line.len]) {
        const { x, z } = line.at(s);
        const n = other.nearest(x, z);
        if (n.d < road.w / 2) this.join(i, j, line === a ? s : n.s, line === a ? n.s : s);
      }
    };
    touch(a, b, this.roads[j]!);
    touch(b, a, this.roads[i]!);
    for (let m = 1; m < a.p.length; m++)
      for (let n = 1; n < b.p.length; n++) {
        const [p, q, r, t] = [a.p[m - 1]!, a.p[m]!, b.p[n - 1]!, b.p[n]!];
        const [ux, uz, vx, vz] = [q[0] - p[0], q[1] - p[1], t[0] - r[0], t[1] - r[1]];
        const det = ux * vz - uz * vx;
        if (Math.abs(det) < 1e-9) continue;
        const k = ((r[0] - p[0]) * vz - (r[1] - p[1]) * vx) / det;
        const h = ((r[0] - p[0]) * uz - (r[1] - p[1]) * ux) / det;
        if (k < 0 || k > 1 || h < 0 || h > 1) continue;
        const [x, z] = [p[0] + ux * k, p[1] + uz * k];
        this.join(i, j, a.nearest(x, z).s, b.nearest(x, z).s);
      }
  }

  private join(i: number, j: number, si: number, sj: number) {
    const { x, z } = this.lines[i]!.at(si);
    let c = this.junctions.find((o) => Math.hypot(o.x - x, o.z - z) < 4);
    if (!c) this.junctions.push((c = { x, z, arms: [] }));
    for (const [road, s] of [
      [i, si],
      [j, sj],
    ] as const)
      if (!c.arms.some((o) => o.road === road)) c.arms.push({ road, s });
  }

  /** La strada `i` può essere entro `r` metri da qui? Svelto: guarda solo il rettangolo che la contiene. */
  near(i: number, x: number, z: number, r: number) {
    const b = this.boxes[i]!;
    return x >= b[0] - r && x <= b[1] + r && z >= b[2] - r && z <= b[3] + r;
  }

  /** La strada più vicina. */
  nearest(x: number, z: number) {
    let best = { road: 0, s: 0, d: Infinity, side: 1 as 1 | -1 };
    for (let road = 0; road < this.lines.length; road++) {
      if (!this.near(road, x, z, best.d)) continue;
      const n = this.lines[road]!.nearest(x, z);
      if (n.d < best.d) best = { road, s: n.s, d: n.d, side: n.side };
    }
    return best;
  }

  /**
   * Metri dal bordo esterno del marciapiede più vicino (negativo: sulla strada). Oltre `far` non conta.
   * `verge`: quanto allargare le strade col marciapiede, per chi vuole una fascia attorno.
   */
  fromEdge(x: number, z: number, far = Infinity, verge = 0) {
    let best = far;
    for (let i = 0; i < this.lines.length; i++) {
      const { w, walk } = this.roads[i]!;
      const r = w / 2 + walk + (walk ? verge : 0);
      if (this.near(i, x, z, best + r)) best = Math.min(best, this.lines[i]!.nearest(x, z).d - r);
    }
    return best;
  }

  /** Su cosa si è: la carreggiata, una stradina, un marciapiede o niente di tutto questo. */
  surface(x: number, z: number): 'road' | 'lane' | 'walk' | null {
    let out: 'lane' | 'walk' | null = null;
    for (let i = 0; i < this.lines.length; i++) {
      const { w, walk, lane } = this.roads[i]!;
      if (!this.near(i, x, z, w / 2 + walk + 0.5)) continue;
      const d = this.lines[i]!.nearest(x, z).d - w / 2;
      if (d < 0.3 && !lane) return 'road';
      if (d < 0.5 && lane) out = 'lane';
      else if (d < walk + 0.3) out ??= 'walk';
    }
    return out;
  }

  /** Dove si accosta per andare in (x, z): sulla strada più vicina, dalla sua parte. */
  park(x: number, z: number) {
    const n = this.nearest(x, z);
    return this.lines[n.road]!.at(n.s, (n.side * this.roads[n.road]!.w) / 4);
  }

  private onEdge(q: { x: number; z: number }) {
    return Math.max(Math.abs(q.x), Math.abs(q.z)) >= this.half - 1;
  }

  /**
   * Da dove si arriva (e si va via) per chi è fermo in (x, z): i due capi della sua strada, sulla stessa
   * corsia, o le altre uscite del quartiere se la strada finisce prima. Otto metri dentro il bordo, con la
   * direzione di chi entra.
   */
  ways(x: number, z: number): OnRoad[] {
    const near = this.nearest(x, z);
    const ends = (road: number, off: number) => {
      const l = this.lines[road]!;
      return [
        ...(this.onEdge(l.at(0)) ? [l.at(8, off)] : []),
        ...(this.onEdge(l.at(l.len)) ? [l.at(l.len - 8, off)] : []),
      ].map((q, i, all) =>
        // il secondo capo, o l'unico se è in fondo, si percorre al contrario
        i === 1 || (all.length === 1 && !this.onEdge(l.at(0))) ? { ...q, dx: -q.dx, dz: -q.dz } : q,
      );
    };
    const own = ends(near.road, near.side * Math.min(near.d, this.roads[near.road]!.w / 2));
    if (own.length === 2) return own;
    return [...own, ...this.lines.flatMap((_, i) => (i === near.road ? [] : ends(i, 0)))];
  }

  /** I tratti di strada fra un incrocio e l'altro, in metri: lì il marciapiede è intero. */
  stretches(road: number): [number, number][] {
    const { len } = this.lines[road]!;
    const cuts = this.junctions
      .flatMap((c) => {
        const me = c.arms.find((a) => a.road === road);
        if (!me) return [];
        const m = this.lines[road]!.at(me.s);
        return c.arms.flatMap((a) => {
          if (a.road === road) return [];
          const o = this.lines[a.road]!.at(a.s);
          const { w, walk } = this.roads[a.road]!;
          // di sbieco l'incrocio è più lungo
          const wide = (w / 2 + walk) / Math.max(0.5, Math.abs(m.dx * o.dz - m.dz * o.dx));
          return [[me.s - wide, me.s + wide] as [number, number]];
        });
      })
      .sort((a, b) => a[0] - b[0]);
    const out: [number, number][] = [];
    let from = 0;
    for (const [a, b] of cuts) {
      if (a > from) out.push([from, a]);
      from = Math.max(from, b);
    }
    if (from < len) out.push([from, len]);
    return out;
  }

  /**
   * La strada più breve che tocca in ordine questi punti della rete (capi o incroci), già arrotondata
   * alle svolte. Le stradine si prendono solo se non c'è altro.
   */
  route(...at: P2[]): Line {
    const stops = this.lines.map((l, road) =>
      [
        ...new Set([
          0,
          l.len,
          ...this.junctions.flatMap((c) => c.arms.filter((a) => a.road === road).map((a) => a.s)),
        ]),
      ].sort((a, b) => a - b),
    );
    // un nodo per incrocio e per capo libero
    const nodes: P2[] = this.junctions.map((c) => [c.x, c.z]);
    const node = (road: number, s: number) => {
      const c = this.junctions.findIndex((o) =>
        o.arms.some((a) => a.road === road && Math.abs(a.s - s) < 4),
      );
      if (c >= 0) return c;
      const q = this.lines[road]!.at(s);
      const i = nodes.findIndex((n) => Math.hypot(n[0] - q.x, n[1] - q.z) < 0.01);
      return i >= 0 ? i : nodes.push([q.x, q.z]) - 1;
    };
    const edges = stops.flatMap((all, road) =>
      all.slice(1).flatMap((b, i) => {
        const a = all[i]!;
        const [u, v] = [node(road, a), node(road, b)];
        return u === v
          ? []
          : [
              { u, v, road, a, b },
              { u: v, v: u, road, a: b, b: a },
            ];
      }),
    );
    const closest = (p: P2) =>
      nodes.reduce(
        (best, n, i) =>
          Math.hypot(n[0] - p[0], n[1] - p[1]) <
          Math.hypot(nodes[best]![0] - p[0], nodes[best]![1] - p[1])
            ? i
            : best,
        0,
      );
    const pts: P2[] = [];
    for (let leg = 1; leg < at.length; leg++) {
      const [start, goal] = [closest(at[leg - 1]!), closest(at[leg]!)];
      const dist = nodes.map((_, i) => (i === start ? 0 : Infinity));
      const via: ((typeof edges)[number] | undefined)[] = [];
      // poche decine di incroci: basta ripassare gli archi finché qualcosa migliora
      for (let changed = true; changed;) {
        changed = false;
        for (const e of edges) {
          const d = dist[e.u]! + Math.abs(e.b - e.a) * (this.roads[e.road]!.lane ? 6 : 1);
          if (d < dist[e.v]! - 1e-6) {
            dist[e.v] = d;
            via[e.v] = e;
            changed = true;
          }
        }
      }
      if (!via[goal]) throw new Error(`nessuna strada da ${at[leg - 1]} a ${at[leg]}`);
      const part: P2[] = [nodes[goal]!];
      for (let n = goal; n !== start; n = via[n]!.u) {
        const e = via[n]!;
        // attorno agli incroci conta solo il centro: la svolta la disegna rounded
        const ends = [nodes[e.u]!, nodes[e.v]!];
        const mid = this.lines[e.road]!.slice(e.a, e.b).filter((p) =>
          ends.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > TURN_RADIUS * 1.5),
        );
        part.unshift(nodes[e.u]!, ...mid);
      }
      pts.push(...(leg > 1 ? part.slice(1) : part));
    }
    return new Line(rounded(pts, TURN_RADIUS));
  }
}
