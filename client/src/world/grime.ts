import * as THREE from 'three';
import type { RGB } from '../render/clay';
import type { StaticBatch } from './batch';

// Lo sporco fatto di triangoli: fogli piatti coi colori sui vertici, da stendere su muri, soffitti e pavimenti. Pochi
// pezzi grandi, che si leggano a 240 righe: colature, macchie, toppe, crepe, scritte. Gli strati sottili non sono
// trasparenti: una macchia morbida ha il bordo dello stesso colore del muro sotto, e per questo i colori si possono dare
// come funzione del punto (Shade).

export type Shade = RGB | ((u: number, v: number) => RGB);
/** da u0 a u1 e da v0 a v1 non c'è muro */
export type Hole = readonly [u0: number, u1: number, v0: number, v1: number];
type P2 = readonly [number, number];

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const smooth = (t: number) => {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
};
export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const colorAt = (c: Shade, u: number, v: number) => (typeof c === 'function' ? c(u, v) : c);

const hash = (x: number, z: number, k: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(k, 974634777)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** un numero fra 0 e 1 fisso per ogni casella intera (i, j), diverso per ogni seme */
export const cellHash = (i: number, j: number, seed: number) => hash(i, j, seed);
/** macchie morbide larghe un'unità, da 0 a 1 */
export function blur(x: number, y: number, seed: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(x - i), smooth(y - j)];
  const a = hash(i, j, seed) * (1 - u) + hash(i + 1, j, seed) * u;
  const b = hash(i, j + 1, seed) * (1 - u) + hash(i + 1, j + 1, seed) * u;
  return a * (1 - v) + b * v;
}

/** divide [a, b] in pezzi non più lunghi di `step`, passando per i punti dati */
export function cuts(a: number, b: number, step: number, through: number[] = []) {
  const stops = [a, ...through.filter((t) => t > a + 0.02 && t < b - 0.02), b].sort(
    (p, q) => p - q,
  );
  const out = [a];
  for (let i = 1; i < stops.length; i++) {
    const [p, q] = [stops[i - 1]!, stops[i]!];
    if (q - p < 1e-4) continue;
    const n = Math.max(1, Math.round((q - p) / step));
    for (let k = 1; k <= n; k++) out.push(p + ((q - p) * k) / n);
  }
  return out;
}

/**
 * Una superficie piatta su cui si stendono i fogli: `u` di lato, `v` in su (o in avanti, per terra), `out` verso chi
 * guarda. Si raccoglie tutto a riquadri di `size` metri e `done()` li passa al batch, ognuno col suo posto: così
 * finiscono nel pezzo di città giusto.
 */
export class Skin {
  private cells = new Map<
    string,
    { u: number; v: number; pos: number[]; col: number[]; idx: number[] }
  >();
  /** gli assi possono essere mancini (le facciate a nord, i pavimenti): i triangoli si girano da sé */
  private flip: boolean;

  constructor(
    private batch: StaticBatch,
    private place: THREE.Matrix4,
    private size = 8,
    /** il fondo non è piano (una strada in salita): quanto si alza in ogni punto */
    private lift: (u: number, v: number) => number = () => 0,
  ) {
    this.flip = place.determinant() < 0;
  }

  /** da che parte si legge: 1 se u va verso destra di chi guarda, −1 se va verso sinistra */
  get way() {
    return this.flip ? -1 : 1;
  }

  /** triangoli qualsiasi: punti (u, v), un colore per punto */
  add(pts: P2[], out: number, cols: RGB[], tris: number[]) {
    const { size } = this;
    let [mu, mv] = [0, 0];
    for (const [u, v] of pts) {
      mu += u / pts.length;
      mv += v / pts.length;
    }
    const [i, j] = [Math.floor(mu / size), Math.floor(mv / size)];
    const key = `${i},${j}`;
    let c = this.cells.get(key);
    if (!c) this.cells.set(key, (c = { u: i * size, v: j * size, pos: [], col: [], idx: [] }));
    const n = c.pos.length / 3;
    pts.forEach(([u, v], k) => {
      c.pos.push(u - c.u, v - c.v, out + this.lift(u, v));
      c.col.push(...cols[k]!);
    });
    for (let k = 0; k < tris.length; k += 3) {
      const [a, b, d] = [tris[k]!, tris[k + 1]!, tris[k + 2]!];
      const [p, q, r] = [pts[a]!, pts[b]!, pts[d]!];
      const left = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0;
      if (left !== this.flip) c.idx.push(n + a, n + b, n + d);
      else c.idx.push(n + a, n + d, n + b);
    }
  }

  /** una griglia che passa per le righe date, bucata; `tone` riceve il punto e il centro della casella */
  sheet(
    us: number[],
    vs: number[],
    out: number,
    tone: (u: number, v: number, cu: number, cv: number) => RGB,
    holes: readonly Hole[] = [],
  ) {
    for (let j = 1; j < vs.length; j++)
      for (let i = 1; i < us.length; i++) {
        const [u0, u1, v0, v1] = [us[i - 1]!, us[i]!, vs[j - 1]!, vs[j]!];
        const [cu, cv] = [(u0 + u1) / 2, (v0 + v1) / 2];
        if (holes.some((h) => cu > h[0] && cu < h[1] && cv > h[2] && cv < h[3])) continue;
        const pts: P2[] = [
          [u0, v0],
          [u1, v0],
          [u1, v1],
          [u0, v1],
        ];
        this.add(
          pts,
          out,
          pts.map(([u, v]) => tone(u, v, cu, cv)),
          // la diagonale cambia verso a scacchi: con una sola le macchie venivano tutte tirate di traverso
          (i + j) % 2 ? [0, 1, 2, 0, 2, 3] : [0, 1, 3, 1, 2, 3],
        );
      }
  }

  rect(
    u0: number,
    u1: number,
    v0: number,
    v1: number,
    out: number,
    c: Shade,
    wobble = 0,
    rnd?: () => number,
  ) {
    const w = () => (rnd ? (rnd() - 0.5) * 2 * wobble : 0);
    const pts: P2[] = [
      [u0 + w(), v0 + w()],
      [u1 + w(), v0 + w()],
      [u1 + w(), v1 + w()],
      [u0 + w(), v1 + w()],
    ];
    this.add(
      pts,
      out,
      pts.map(([u, v]) => colorAt(c, u, v)),
      [0, 1, 2, 0, 2, 3],
    );
  }

  /** una macchia storta: `core` in mezzo, `edge` sul bordo (il colore del muro: sfuma; lo stesso di core: netta) */
  blob(
    u: number,
    v: number,
    ru: number,
    rv: number,
    out: number,
    core: Shade,
    edge: Shade,
    rnd: () => number,
    n = 9,
    /** quanto è frastagliata: il raggio va da 1,1 − jag a 1,1 */
    jag = 0.42,
  ) {
    const pts: P2[] = [[u, v]];
    const tris: number[] = [];
    const turn = rnd() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * Math.PI * 2;
      const r = 1.1 - jag * (1 - rnd());
      pts.push([u + Math.cos(a) * ru * r, v + Math.sin(a) * rv * r]);
      tris.push(0, 1 + i, 1 + ((i + 1) % n));
    }
    this.add(
      pts,
      out,
      pts.map(([a, b], i) => colorAt(i ? edge : core, a, b)),
      tris,
    );
  }

  /** una colatura: parte larga `w` in (u, v), scende di `len` e svanisce nel muro */
  drip(
    u: number,
    v: number,
    w: number,
    len: number,
    out: number,
    dark: Shade,
    wall: Shade,
    lean = 0,
  ) {
    const pts: P2[] = [
      [u - w / 2, v],
      [u, v],
      [u + w / 2, v],
      [u + lean, v - len],
    ];
    this.add(
      pts,
      out,
      pts.map(([a, b], i) => colorAt(i === 1 ? dark : wall, a, b)),
      [0, 1, 3, 1, 2, 3],
    );
  }

  /** un nastro che passa per i punti: crepe, catrame sui giunti, tratti di pennello */
  ribbon(line: P2[], w: number | ((k: number) => number), out: number, c: Shade) {
    const pts: P2[] = [];
    const tris: number[] = [];
    line.forEach(([u, v], i) => {
      const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const h = (typeof w === 'number' ? w : w(i / Math.max(1, line.length - 1))) / 2;
      const [nu, nv] = [(-(b[1] - a[1]) / l) * h, ((b[0] - a[0]) / l) * h];
      pts.push([u + nu, v + nv], [u - nu, v - nv]);
      if (i) tris.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
    });
    this.add(
      pts,
      out,
      pts.map(([u, v]) => colorAt(c, u, v)),
      tris,
    );
  }

  /** una crepa che va a zigzag da (u, v) per `len` metri nella direzione `dir` (radianti), a volte con un ramo */
  crack(
    u: number,
    v: number,
    dir: number,
    len: number,
    w: number,
    out: number,
    c: Shade,
    rnd: () => number,
  ) {
    const line: P2[] = [[u, v]];
    let [a, b, d] = [u, v, dir];
    const step = 0.28;
    for (let s = 0; s < len; s += step) {
      d = dir + (rnd() - 0.5) * 1.5;
      a += Math.cos(d) * step;
      b += Math.sin(d) * step;
      line.push([a, b]);
    }
    this.ribbon(line, (k) => w * (1 - k * 0.75), out, c);
    if (len > 1 && rnd() < 0.6) {
      const p = line[Math.floor(line.length / 2)]!;
      this.crack(p[0], p[1], dir + (rnd() < 0.5 ? -0.9 : 0.9), len * 0.4, w * 0.7, out, c, rnd);
    }
  }

  /** una scritta a mano, col pennello o col gesso: maiuscole storte, alte `h`; `u` è dove comincia */
  scrawl(
    text: string,
    u: number,
    v: number,
    h: number,
    out: number,
    c: Shade,
    rnd: () => number,
    w = h * 0.13,
  ) {
    let at = 0;
    const tilt = (rnd() - 0.5) * 0.12;
    for (const ch of text) {
      const strokes = LETTERS[ch];
      const k = (h / 3) * (0.86 + rnd() * 0.28);
      const [ox, oy] = [at, v + at * tilt + (rnd() - 0.5) * h * 0.12];
      for (const s of strokes ?? [])
        this.ribbon(
          s.map(([x, y]): P2 => [
            u + this.way * (ox + (x + (rnd() - 0.5) * 0.22) * k * 0.85),
            oy + (y + (rnd() - 0.5) * 0.22) * k,
          ]),
          w * (0.8 + rnd() * 0.4),
          out,
          c,
        );
      at += k * (strokes ? 2.5 : 1.3);
    }
  }

  done() {
    const local = new THREE.Matrix4();
    for (const c of this.cells.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3));
      const nor = new Float32Array(c.pos.length);
      for (let k = 2; k < nor.length; k += 3) nor[k] = 1;
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setIndex(c.idx);
      local.makeTranslation(c.u, c.v, 0).premultiply(this.place);
      this.batch.add(g, local, new Float32Array(c.col));
      g.dispose();
    }
    this.cells.clear();
  }
}

const UP = new THREE.Vector3(0, 1, 0);
/** un muro: (x, y, z) è lo zero, `u` va nel verso (ux, uz), chi guarda sta dalla parte di (nx, nz) */
export const onWall = ([x, y, z]: readonly [number, number, number], [ux, uz]: P2, [nx, nz]: P2) =>
  new THREE.Matrix4()
    .makeBasis(new THREE.Vector3(ux, 0, uz), UP, new THREE.Vector3(nx, 0, nz))
    .setPosition(x, y, z);
/** per terra (`up` 1) o sul soffitto (−1): u è +x, v è +z */
export const onFloor = (x: number, y: number, z: number, up: 1 | -1 = 1) =>
  new THREE.Matrix4()
    .makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, up, 0))
    .setPosition(x, y, z);

/** le lettere a tratti, in un riquadro largo 2 e alto 3: quelle che servono alle scritte (WORDS) */
const LETTERS: Record<string, P2[][]> = {
  А: [
    [
      [0, 0],
      [1, 3],
      [2, 0],
    ],
    [
      [0.4, 1.1],
      [1.6, 1.1],
    ],
  ],
  Б: [
    [
      [1.8, 3],
      [0, 3],
      [0, 0],
      [1.6, 0],
      [1.9, 0.9],
      [1.5, 1.7],
      [0, 1.7],
    ],
  ],
  В: [
    [
      [0, 1.6],
      [1.4, 1.7],
      [1.6, 2.6],
      [0, 3],
      [0, 0],
      [1.7, 0.2],
      [1.8, 1.2],
      [0.4, 1.6],
    ],
  ],
  Д: [
    [
      [0, -0.4],
      [0, 0],
      [2, 0],
      [2, -0.4],
    ],
    [
      [0.3, 0],
      [0.9, 3],
      [1.7, 3],
      [1.7, 0],
    ],
  ],
  Е: [
    [
      [1.8, 3],
      [0, 3],
      [0, 0],
      [1.8, 0],
    ],
    [
      [0, 1.6],
      [1.4, 1.6],
    ],
  ],
  Ж: [
    [
      [0, 3],
      [2, 0],
    ],
    [
      [2, 3],
      [0, 0],
    ],
    [
      [1, 3],
      [1, 0],
    ],
  ],
  И: [
    [
      [0, 3],
      [0, 0],
      [2, 3],
      [2, 0],
    ],
  ],
  К: [
    [
      [0, 3],
      [0, 0],
    ],
    [
      [1.8, 3],
      [0.1, 1.5],
      [1.9, 0],
    ],
  ],
  Л: [
    [
      [0, 0],
      [0.8, 3],
      [1.9, 3],
      [1.9, 0],
    ],
  ],
  М: [
    [
      [0, 0],
      [0.2, 3],
      [1, 1.2],
      [1.8, 3],
      [2, 0],
    ],
  ],
  Н: [
    [
      [0, 3],
      [0, 0],
    ],
    [
      [2, 3],
      [2, 0],
    ],
    [
      [0, 1.5],
      [2, 1.5],
    ],
  ],
  О: [
    [
      [1, 3],
      [0, 2],
      [0, 0.9],
      [1, 0],
      [2, 0.9],
      [2, 2],
      [1, 3],
    ],
  ],
  Р: [
    [
      [0, 0],
      [0, 3],
      [1.6, 2.8],
      [1.7, 1.7],
      [0, 1.4],
    ],
  ],
  С: [
    [
      [1.8, 2.6],
      [1, 3],
      [0, 2],
      [0, 0.9],
      [1, 0],
      [1.9, 0.5],
    ],
  ],
  Т: [
    [
      [0, 3],
      [2, 3],
    ],
    [
      [1, 3],
      [1, 0],
    ],
  ],
  У: [
    [
      [0, 3],
      [1, 1.4],
    ],
    [
      [2, 3],
      [0.6, 0],
    ],
  ],
  Х: [
    [
      [0, 3],
      [2, 0],
    ],
    [
      [2, 3],
      [0, 0],
    ],
  ],
  Ш: [
    [
      [0, 3],
      [0, 0],
      [2, 0],
      [2, 3],
    ],
    [
      [1, 0],
      [1, 3],
    ],
  ],
  Ы: [
    [
      [0, 3],
      [0, 0],
      [1.1, 0.2],
      [1.1, 1.4],
      [0, 1.6],
    ],
    [
      [2, 3],
      [2, 0],
    ],
  ],
  Ь: [
    [
      [0, 3],
      [0, 0],
      [1.6, 0.1],
      [1.7, 1.2],
      [0, 1.5],
    ],
  ],
  Ю: [
    [
      [0, 3],
      [0, 0],
    ],
    [
      [0, 1.5],
      [0.8, 1.5],
    ],
    [
      [1.4, 3],
      [0.8, 1.5],
      [1.4, 0],
      [2, 1.5],
      [1.4, 3],
    ],
  ],
  Я: [
    [
      [1.8, 0],
      [1.8, 3],
      [0.2, 2.8],
      [0.2, 1.6],
      [1.8, 1.4],
    ],
    [
      [1, 1.4],
      [0, 0],
    ],
  ],
  '1': [
    [
      [0.4, 2.2],
      [1.2, 3],
      [1.2, 0],
    ],
  ],
  '2': [
    [
      [0.1, 2.4],
      [0.9, 3],
      [1.8, 2.3],
      [0.1, 0],
      [1.9, 0],
    ],
  ],
  '3': [
    [
      [0.2, 3],
      [1.8, 3],
      [0.8, 1.7],
      [1.8, 1],
      [1.4, 0],
      [0.1, 0.3],
    ],
  ],
  '4': [
    [
      [1.5, 0],
      [1.5, 3],
      [0, 1],
      [2, 1],
    ],
  ],
  '5': [
    [
      [1.8, 3],
      [0.3, 3],
      [0.2, 1.7],
      [1.6, 1.7],
      [1.7, 0.4],
      [0.1, 0],
    ],
  ],
  '6': [
    [
      [1.6, 3],
      [0.3, 1.5],
      [0.3, 0.2],
      [1.6, 0],
      [1.7, 1.3],
      [0.3, 1.4],
    ],
  ],
  '7': [
    [
      [0, 3],
      [1.9, 3],
      [0.7, 0],
    ],
  ],
  '8': [
    [
      [1, 1.6],
      [0.2, 2.3],
      [1, 3],
      [1.8, 2.3],
      [0.1, 0.8],
      [1, 0],
      [1.9, 0.8],
      [1, 1.6],
    ],
  ],
  '9': [
    [
      [1.7, 1.8],
      [0.4, 1.6],
      [0.3, 2.8],
      [1.7, 2.9],
      [1.7, 1],
      [0.6, 0],
    ],
  ],
  '+': [
    [
      [1, 0.7],
      [1, 2.3],
    ],
    [
      [0.2, 1.5],
      [1.8, 1.5],
    ],
  ],
  '=': [
    [
      [0.2, 1.9],
      [1.8, 1.9],
    ],
    [
      [0.2, 1],
      [1.8, 1],
    ],
  ],
  '!': [
    [
      [0.6, 3],
      [0.6, 1],
    ],
    [
      [0.6, 0.4],
      [0.6, 0],
    ],
  ],
  // il cuore, per chi ha scritto con chi
  '*': [
    [
      [1, 0.3],
      [0, 1.8],
      [0.4, 2.6],
      [1, 2],
      [1.6, 2.6],
      [2, 1.8],
      [1, 0.3],
    ],
  ],
};
/** quello che la gente scrive sui muri: nomi, amori, date, avvisi. Niente marchi, niente persone vere */
export const WORDS = [
  'ОЛЯ+ВИТЯ',
  'ТУТ ЖИЛ',
  'КОЛЯ',
  'ЛЕНА *',
  '1993',
  'НЕ КУРИТЬ',
  'ВАСЯ ТУТ',
  'ТАНЯ=*',
  'НЕТ ВОРАМ!',
  'СВЕТА',
  'ТИШЕ!',
  '1974',
  'МИР',
  'ВЫХОД',
];
