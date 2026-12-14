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

  constructor(readonly p: P2[]) {
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1]!;
      const [bx, bz] = p[i]!;
      const l = Math.hypot(bx - ax, bz - az);
      this.dir.push([(bx - ax) / l, (bz - az) / l]);
      this.from.push(this.from[i - 1]! + l);
    }
    this.len = this.from[p.length - 1]!;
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
    let best = { s: 0, d: Infinity, side: 1 as 1 | -1 };
    this.dir.forEach(([dx, dz], i) => {
      const [ax, az] = this.p[i]!;
      const l = this.from[i + 1]! - this.from[i]!;
      const t = Math.max(0, Math.min(l, (x - ax) * dx + (z - az) * dz));
      const ox = x - ax - dx * t,
        oz = z - az - dz * t;
      const d = Math.hypot(ox, oz);
      if (d < best.d) best = { s: this.from[i]! + t, d, side: oz * dx - ox * dz < 0 ? -1 : 1 };
    });
    return best;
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
  return out;
}
