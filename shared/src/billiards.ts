import { GARAGE_AT } from './garage';
import type { Vec3 } from './index';

// Il biliardo del capannone [chiesto da Phil, 25 dicembre]: piramide russa, quella che si giocava lì. Quindici palle bianche
// e la battente rossa: si imbuca con qualunque, ogni palla è un punto, chi arriva a otto ha vinto. Il tiro lo decide il
// server; il rotolare si calcola qui a passi fissi, solo con somme, prodotti e radici, così viene uguale per tutti.

/** centro del tavolo nel mondo; è girato di un quarto: il lungo (z del tavolo) va da est a ovest */
export const BILLIARD = { x: GARAGE_AT.x - 12.3, z: GARAGE_AT.z - 2.9 };
/** da quanto lontano si gioca (m dal centro) */
export const BILLIARD_REACH = 3.2;
export const nearBilliard = (p: Vec3) =>
  Math.hypot(p[0] - BILLIARD.x, p[2] - BILLIARD.z) < BILLIARD_REACH;

export const BALL_R = 0.034;
/** fin dove arriva il centro di una palla: le sponde (misure del modello in assets/catalog/citta/lusso.ts) */
const EDGE = { x: 0.526, z: 1.106 };
/** le buche: centro e quanto tirano */
const POCKETS = [-1, 1].flatMap((s) => [
  { x: s * 0.59, z: -1.17, r: 0.115 },
  { x: s * 0.59, z: 1.17, r: 0.115 },
  { x: s * 0.64, z: 0, r: 0.13 },
]);
const STEP = 1 / 240;
/** quanto frena il panno (m/s²), e quanto resta della velocità dopo una sponda e dopo un urto */
const CLOTH = 0.42;
const CUSHION = 0.78;
const BOUNCE = 0.95;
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
}
export interface TableShot {
  by: string;
  /** direzione lunga 1, e forza 0–1 */
  dx: number;
  dz: number;
  power: number;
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
export const newTable = (): TableState => ({ balls: rack(), score: {}, turn: null });

/** rimette una palla sul panno, il più vicino possibile a z sulla riga di mezzo */
export function respot(balls: Ball[], i: number, z: number) {
  const free = (at: number) =>
    balls.every((b, j) => j === i || !b || Math.hypot(b[0], b[1] - at) > BALL_R * 2 + 0.001);
  for (let k = 0; k < 60; k++)
    for (const s of [1, -1]) {
      const at = z + s * k * 0.035;
      if (Math.abs(at) < EDGE.z - 0.05 && free(at)) return void (balls[i] = [0, at]);
    }
}

/** Le palle che rotolano dopo un tiro */
export class Rolling {
  readonly balls: Ball[];
  /** imbucate finora, in ordine */
  readonly potted: number[] = [];
  /** l'urto più forte dell'ultimo giro (m/s), per il rumore */
  knock = 0;
  private readonly v: [number, number][];
  private rest = 0;
  private left = 25 / STEP;

  constructor(from: readonly Ball[], shot: TableShot) {
    this.balls = from.map((b) => b && [...b]);
    this.v = from.map(() => [0, 0]);
    const speed = 0.35 + shot.power * 4.6;
    this.v[0] = [shot.dx * speed, shot.dz * speed];
  }

  get still() {
    return this.left <= 0 || this.v.every((v) => !v[0] && !v[1]);
  }

  /** va avanti di dt secondi, a passi fissi */
  advance(dt: number) {
    this.knock = 0;
    for (this.rest += dt; this.rest >= STEP && !this.still; this.rest -= STEP) this.step();
  }
  /** da quanto rotolano (s) */
  get seconds() {
    return 25 - this.left * STEP;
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
      if (POCKETS.some((p) => (b[0] - p.x) ** 2 + (b[1] - p.z) ** 2 < p.r * p.r)) {
        balls[i] = null;
        v[i] = [0, 0];
        this.potted.push(i);
        continue;
      }
      ([EDGE.x, EDGE.z] as const).forEach((edge, k) => {
        if (Math.abs(b[k]!) <= edge) return;
        const side = b[k]! > 0 ? 1 : -1;
        b[k] = side * edge;
        this.knock = Math.max(this.knock, Math.abs(s[k]!) * 0.4);
        s[k] = -side * Math.abs(s[k]!) * CUSHION;
      });
      const speed = Math.sqrt(s[0] * s[0] + s[1] * s[1]);
      const k = Math.max(0, speed - CLOTH * STEP) / (speed || 1);
      s[0] *= k;
      s[1] *= k;
    }
    for (let i = 0; i < balls.length; i++)
      for (let j = i + 1; j < balls.length; j++) this.hit(i, j);
  }

  private hit(i: number, j: number) {
    const [a, b] = [this.balls[i], this.balls[j]];
    if (!a || !b) return;
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const d2 = dx * dx + dz * dz;
    if (d2 >= 4 * BALL_R * BALL_R || !d2) return;
    const d = Math.sqrt(d2);
    const [nx, nz] = [dx / d, dz / d];
    // si staccano a metà strada
    const push = (2 * BALL_R - d) / 2;
    a[0] -= nx * push;
    a[1] -= nz * push;
    b[0] += nx * push;
    b[1] += nz * push;
    const [va, vb] = [this.v[i]!, this.v[j]!];
    const close = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz;
    if (close <= 0) return;
    this.knock = Math.max(this.knock, close);
    const p = (close * (1 + BOUNCE)) / 2;
    va[0] -= p * nx;
    va[1] -= p * nz;
    vb[0] += p * nx;
    vb[1] += p * nz;
  }
}

/** la prima palla sulla strada della battente: a che distanza dal centro la tocca, o la sponda */
export function aimLength(balls: readonly Ball[], dx: number, dz: number) {
  const c = balls[0];
  if (!c) return 0;
  let best = Math.min(
    dx ? (Math.sign(dx) * EDGE.x - c[0]) / dx : Infinity,
    dz ? (Math.sign(dz) * EDGE.z - c[1]) / dz : Infinity,
  );
  for (const b of balls.slice(1)) {
    if (!b) continue;
    const [x, z] = [b[0] - c[0], b[1] - c[1]];
    const along = x * dx + z * dz;
    const off2 = x * x + z * z - along * along;
    const gap = 4 * BALL_R * BALL_R - off2;
    if (along > 0 && gap > 0) best = Math.min(best, along - Math.sqrt(gap));
  }
  return Math.max(0, best);
}
