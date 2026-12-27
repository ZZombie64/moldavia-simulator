import { GARAGE_AT } from './garage';
import type { Vec3 } from './index';

// Il biliardo del capannone [chiesto da Phil, 25 dicembre; rifatto il 26]: piramide russa, quella che si giocava lì.
// Quindici palle bianche e la battente rossa: si imbuca con qualunque, ogni palla è un punto, chi arriva a otto ha vinto.
// Il tiro lo decide il server; il rotolare si calcola qui a passi fissi, solo con somme, prodotti e radici, così viene
// uguale per tutti.

/**
 * centro del tavolo nel mondo; è girato di un quarto: il lungo (z del tavolo) va da est a ovest. Attorno resta quasi un
 * metro da ogni lato, per girarci [chiesto da Phil, 27 dicembre]
 */
export const BILLIARD = { x: GARAGE_AT.x - 12.85, z: GARAGE_AT.z - 3.05 };
/** da quanto lontano si gioca (m dal centro) */
export const BILLIARD_REACH = 3.2;
export const nearBilliard = (p: Vec3) =>
  Math.hypot(p[0] - BILLIARD.x, p[2] - BILLIARD.z) < BILLIARD_REACH;

export const BALL_R = 0.034;
/** il filo delle sponde (misure del modello: blender/biliardo/biliardo.py) */
export const CUSHION = { x: 0.56, z: 1.14 };
/** quanto si apre la sponda all'angolo (per lato), e mezza bocca delle buche di mezzo */
const CORNER = 0.084;
const SIDE = 0.066;
/** le buche: centro, e a quanto dal centro la palla cade */
export const POCKETS = [-1, 1].flatMap((s) => [
  { x: s * 0.597, z: -1.177, r: 0.066 },
  { x: s * 0.597, z: 1.177, r: 0.066 },
  { x: s * 0.632, z: 0, r: 0.062 },
]);

type P2 = [number, number];
interface Rail {
  a: P2;
  b: P2;
  /** verso il panno */
  n: P2;
}
/** le sponde, con gli spigoli che accompagnano in buca */
const RAILS: Rail[] = [];
{
  const { x, z } = CUSHION;
  const rail = (a: P2, b: P2, inside: P2) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.sqrt(dx * dx + dz * dz);
    let n: P2 = [-dz / len, dx / len];
    if ((inside[0] - a[0]) * n[0] + (inside[1] - a[1]) * n[1] < 0) n = [-n[0], -n[1]];
    RAILS.push({ a, b, n });
  };
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      rail([s * x, t * SIDE], [s * x, t * (z - CORNER)], [0, 0]);
      rail([0, t * z], [s * (x - CORNER), t * z], [0, 0]);
      const corner: P2 = [s * (x + 0.02), t * (z + 0.02)];
      rail([s * x, t * (z - CORNER)], [s * (x + 0.075), t * (z - CORNER + 0.045)], corner);
      rail([s * (x - CORNER), t * z], [s * (x - CORNER + 0.045), t * (z + 0.075)], corner);
      rail([s * x, t * SIDE], [s * (x + 0.075), t * (SIDE - 0.014)], [s * (x + 0.03), 0]);
    }
}

const STEP = 1 / 240;
/** al massimo rotolano per tanto (s) */
const LONGEST = 25;
/** quanto frena il panno (m/s²): la palla che rotola, quella che ancora striscia, e il giro su sé stessa */
const ROLL = 0.3;
const SLIDE = 2;
const TWIST = 0.9;
/** quanto resta della velocità dopo una sponda e dopo un urto */
const SPRING = 0.8;
const BOUNCE = 0.95;
/** la velocità del tiro più piano e del più forte (m/s) */
const SPEED = [0.3, 6.2] as const;
/** quanto gira una palla presa sul bordo dell'effetto, rispetto a quanto corre */
const ENGLISH = 1.1;
/** per vincere */
export const BILLIARD_WIN = 8;

/** dov'è una palla (coordinate del tavolo), o null: imbucata. La prima è la battente */
export type Ball = [number, number] | null;
export interface TableState {
  balls: Ball[];
  /** chi gioca (id): i suoi punti, nell'ordine in cui tirano */
  score: Record<string, number>;
  /** a chi tocca; null: a chi vuole */
  turn: string | null;
  /** i tiri fatti in questa partita */
  shots: number;
}
export interface TableShot {
  by: string;
  /** direzione lunga 1, e forza 0–1 */
  dx: number;
  dz: number;
  power: number;
  /** dove si prende la battente, in un cerchio di raggio 1: a destra, e in alto (va avanti) o in basso (torna) */
  side: number;
  top: number;
}

/** com'è finita la partita: chi ha vinto, con quante palle, e in quanti tiri */
export interface TableWin {
  id: string;
  n: number;
  shots: number;
}

const HEAD = 0.62;
/** la piramide appena fatta */
export function rack(): Ball[] {
  const balls: Ball[] = [[0, HEAD]];
  const d = BALL_R * 2 + 0.0008;
  for (let row = 0; row < 5; row++)
    for (let i = 0; i <= row; i++) balls.push([(i - row / 2) * d, -0.5 - row * d * 0.8661]);
  return balls;
}
export const newTable = (): TableState => ({ balls: rack(), score: {}, turn: null, shots: 0 });

/** rimette una palla sul panno, il più vicino possibile a z sulla riga di mezzo */
export function respot(balls: Ball[], i: number, z: number) {
  const free = (at: number) =>
    balls.every((b, j) => j === i || !b || Math.hypot(b[0], b[1] - at) > BALL_R * 2 + 0.001);
  for (let k = 0; k < 60; k++)
    for (const s of [1, -1]) {
      const at = z + s * k * 0.035;
      if (Math.abs(at) < CUSHION.z - 0.09 && free(at)) return void (balls[i] = [0, at]);
    }
}

/** Le palle che rotolano dopo un tiro */
export class Rolling {
  readonly balls: Ball[];
  /** imbucate finora, in ordine */
  readonly potted: number[] = [];
  /** la battente ha toccato qualcosa */
  touched = false;
  /** l'urto più forte dell'ultimo giro (m/s), fra palle e contro la sponda: per il rumore */
  knock = 0;
  thud = 0;
  /** come girano: verso dove rotolerebbero (m/s), e su sé stesse (m/s, a destra di chi le spinge) */
  readonly spin: P2[];
  readonly twist: number[];
  private readonly v: P2[];
  private rest = 0;
  private left = LONGEST / STEP;

  constructor(from: readonly Ball[], shot: TableShot) {
    this.balls = from.map((b) => b && [...b]);
    this.v = from.map(() => [0, 0]);
    this.spin = from.map(() => [0, 0]);
    this.twist = from.map(() => 0);
    const speed = SPEED[0] + shot.power * (SPEED[1] - SPEED[0]);
    this.v[0] = [shot.dx * speed, shot.dz * speed];
    // presa in mezzo parte strisciando, e a metà strada già rotola
    const over = speed * (0.25 + shot.top * ENGLISH);
    this.spin[0] = [shot.dx * over, shot.dz * over];
    this.twist[0] = shot.side * speed * ENGLISH;
  }

  get still() {
    return this.left <= 0 || this.v.every((v) => !v[0] && !v[1]);
  }

  /** va avanti di dt secondi, a passi fissi */
  advance(dt: number) {
    this.knock = this.thud = 0;
    for (this.rest += dt; this.rest >= STEP && !this.still; this.rest -= STEP) this.step();
  }
  /** da quanto rotolano (s) */
  get seconds() {
    return LONGEST - this.left * STEP;
  }
  finish() {
    while (!this.still) this.step();
    return this;
  }

  private step() {
    this.left--;
    const { balls, v } = this;
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      const s = v[i]!;
      if (!b || (!s[0] && !s[1])) continue;
      b[0] += s[0] * STEP;
      b[1] += s[1] * STEP;
      if (this.falls(b)) {
        balls[i] = null;
        v[i] = [0, 0];
        this.potted.push(i);
        continue;
      }
      for (const r of RAILS) this.bounce(i, b, r);
      this.drag(i);
    }
    for (let i = 0; i < balls.length; i++)
      for (let j = i + 1; j < balls.length; j++) this.hit(i, j);
  }

  /** in buca; oltre il filo delle sponde non c'è altro posto dove finire */
  private falls(b: P2) {
    return (
      POCKETS.some((p) => (b[0] - p.x) ** 2 + (b[1] - p.z) ** 2 < p.r * p.r) ||
      Math.abs(b[0]) > CUSHION.x + 0.06 ||
      Math.abs(b[1]) > CUSHION.z + 0.06
    );
  }

  /** il panno: finché striscia tira la palla verso il suo giro, poi la frena piano */
  private drag(i: number) {
    const [v, w] = [this.v[i]!, this.spin[i]!];
    const [ux, uz] = [v[0] - w[0], v[1] - w[1]];
    const slip = Math.sqrt(ux * ux + uz * uz);
    const bite = SLIDE * STEP;
    if (slip > 3.5 * bite) {
      v[0] -= (ux / slip) * bite;
      v[1] -= (uz / slip) * bite;
      w[0] += (ux / slip) * 2.5 * bite;
      w[1] += (uz / slip) * 2.5 * bite;
    } else {
      const [x, z] = [(5 * v[0] + 2 * w[0]) / 7, (5 * v[1] + 2 * w[1]) / 7];
      const speed = Math.sqrt(x * x + z * z);
      const k = Math.max(0, speed - ROLL * STEP) / (speed || 1);
      v[0] = w[0] = x * k;
      v[1] = w[1] = z * k;
    }
    const t = this.twist[i]!;
    this.twist[i] = t > 0 ? Math.max(0, t - TWIST * STEP) : Math.min(0, t + TWIST * STEP);
  }

  private bounce(i: number, b: P2, { a, b: end, n: flat }: Rail) {
    const [ex, ez] = [end[0] - a[0], end[1] - a[1]];
    const along = ((b[0] - a[0]) * ex + (b[1] - a[1]) * ez) / (ex * ex + ez * ez);
    const k = Math.min(1, Math.max(0, along));
    const [x, z] = [b[0] - a[0] - ex * k, b[1] - a[1] - ez * k];
    const d2 = x * x + z * z;
    if (d2 >= BALL_R * BALL_R) return;
    const d = Math.sqrt(d2);
    // sul filo della sponda, o contro lo spigolo
    const n: P2 = k === along || d < 1e-6 ? flat : [x / d, z / d];
    const deep = BALL_R - (x * n[0] + z * n[1]);
    b[0] += n[0] * deep;
    b[1] += n[1] * deep;
    const [v, w] = [this.v[i]!, this.spin[i]!];
    const into = v[0] * n[0] + v[1] * n[1];
    if (into >= 0) return;
    this.thud = Math.max(this.thud, -into);
    const kick = this.twist[i]! * 0.22;
    v[0] += -(1 + SPRING) * into * n[0] + kick * n[1];
    v[1] += -(1 + SPRING) * into * n[1] - kick * n[0];
    this.twist[i]! *= 0.55;
    // il giro si rovescia, ma ne resta poco
    const turn = w[0] * n[0] + w[1] * n[1];
    if (turn < 0) {
      w[0] -= 1.4 * turn * n[0];
      w[1] -= 1.4 * turn * n[1];
    }
  }

  private hit(i: number, j: number) {
    const [a, b] = [this.balls[i], this.balls[j]];
    if (!a || !b) return;
    let [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    let d2 = dx * dx + dz * dz;
    const reach = 4 * BALL_R * BALL_R;
    if (d2 >= reach || !d2) return;
    const [va, vb] = [this.v[i]!, this.v[j]!];
    const [rx, rz] = [va[0] - vb[0], va[1] - vb[1]];
    // si torna indietro al momento in cui si sono toccate: da lì dipende dove vanno
    const near = rx * dx + rz * dz;
    const fast = rx * rx + rz * rz;
    let back = 0;
    if (near > 0 && fast > 1e-9) {
      back = Math.min(STEP, (Math.sqrt(near * near + fast * (reach - d2)) - near) / fast);
      dx += rx * back;
      dz += rz * back;
      d2 = dx * dx + dz * dz;
    }
    const d = Math.sqrt(d2);
    const [nx, nz] = [dx / d, dz / d];
    const close = rx * nx + rz * nz;
    // quello che manca se lo dividono a metà
    const push = Math.max(0, (2 * BALL_R - d) / 2);
    a[0] -= va[0] * back + nx * push;
    a[1] -= va[1] * back + nz * push;
    b[0] += nx * push - vb[0] * back;
    b[1] += nz * push - vb[1] * back;
    if (close > 0) {
      if (!i) this.touched = true;
      this.knock = Math.max(this.knock, close);
      const p = (close * (1 + BOUNCE)) / 2;
      va[0] -= p * nx;
      va[1] -= p * nz;
      vb[0] += p * nx;
      vb[1] += p * nz;
    }
    a[0] += va[0] * back;
    a[1] += va[1] * back;
    b[0] += vb[0] * back;
    b[1] += vb[1] * back;
  }
}

/** dove va a finire la battente tirata dritta */
export interface Aim {
  /** quanta strada fa, e dov'è quando tocca */
  length: number;
  at: P2;
  /** la palla che prende: verso dove la manda, e quanto piena (0 di striscio, 1 in faccia) */
  ball: number | null;
  push: P2;
  full: number;
  /** la battente dopo: di lato alla palla presa, o rimbalzata */
  next: P2;
  /** finisce dritta in buca */
  lost: boolean;
}

/** la prima cosa sulla strada della battente */
export function aim(balls: readonly Ball[], dx: number, dz: number): Aim | null {
  const c = balls[0];
  if (!c) return null;
  let length = 4;
  let n: P2 = [0, 0];
  let ball: number | null = null;
  let lost = false;
  /** quanto manca a stare a r dal punto; Infinity: non ci passa */
  const reach = (x: number, z: number, r: number) => {
    const [px, pz] = [x - c[0], z - c[1]];
    const along = px * dx + pz * dz;
    const gap = r * r - (px * px + pz * pz - along * along);
    return along > 0 && gap > 0 ? Math.max(0, along - Math.sqrt(gap)) : Infinity;
  };
  const corner = ([x, z]: P2) => {
    const t = reach(x, z, BALL_R);
    if (t >= length) return;
    length = t;
    n = [(c[0] + dx * t - x) / BALL_R, (c[1] + dz * t - z) / BALL_R];
  };
  for (const r of RAILS) {
    corner(r.a);
    corner(r.b);
    const down = dx * r.n[0] + dz * r.n[1];
    if (down >= 0) continue;
    const t = (BALL_R - ((c[0] - r.a[0]) * r.n[0] + (c[1] - r.a[1]) * r.n[1])) / down;
    const [ex, ez] = [r.b[0] - r.a[0], r.b[1] - r.a[1]];
    const k = ((c[0] + dx * t - r.a[0]) * ex + (c[1] + dz * t - r.a[1]) * ez) / (ex * ex + ez * ez);
    if (t < -1e-6 || t >= length || k < 0 || k > 1) continue;
    length = Math.max(0, t);
    n = r.n;
  }
  for (const p of POCKETS) {
    const t = reach(p.x, p.z, p.r);
    if (t >= length) continue;
    length = t;
    lost = true;
  }
  for (let i = 1; i < balls.length; i++) {
    const b = balls[i];
    const t = b ? reach(b[0], b[1], BALL_R * 2) : Infinity;
    if (!b || t >= length) continue;
    length = t;
    ball = i;
    lost = false;
  }
  const at: P2 = [c[0] + dx * length, c[1] + dz * length];
  if (ball === null) {
    const into = dx * n[0] + dz * n[1];
    const next: P2 = lost ? [0, 0] : [dx - 2 * into * n[0], dz - 2 * into * n[1]];
    return { length, at, ball, push: [0, 0], full: 0, next, lost };
  }
  const b = balls[ball]!;
  const push: P2 = [(b[0] - at[0]) / (2 * BALL_R), (b[1] - at[1]) / (2 * BALL_R)];
  const full = dx * push[0] + dz * push[1];
  return {
    length,
    at,
    ball,
    push,
    full,
    next: [dx - full * push[0], dz - full * push[1]],
    lost,
  };
}
