// I gesti delle mani in prima persona (viewmodel.ts li mette sulle mani). Una posa è della destra: posizione davanti alla
// videocamera e rotazione [x, y, z, rx, ry, rz]; la sinistra è la stessa allo specchio. Senza three: solo numeri.
// In fondo gli stessi gesti come li vedono gli altri, con le braccia intere del pupazzo (remotePlayers.ts).
import type { Act, Work } from '@game/shared';

export type { Act, Work };

export type Pose = readonly [number, number, number, number, number, number];

/** mani giù, fuori dall'inquadratura */
export const LOW: Pose = [0.27, -0.8, -0.36, -0.7, 0.1, 0];
/** ai lati della roba pesante, col palmo in dentro */
export const HOLD: Pose = [0.27, -0.24, -0.52, 0.3, 0.25, -0.9];

const HEAVE =
  /^(tagliola|barricata|rialza|spalla|sacco|carica|leva|moto|ruba|esci|cancello|ponte|baule:chiudi)\b/;
/** che lavoro è, dalla chiave di quello che si sta facendo */
export function workOf(key: string): Work {
  if (/^(ko|scotch):/.test(key)) return 'grab';
  if (key.startsWith('cane:')) return 'feed';
  return HEAVE.test(key) ? 'heave' : 'pick';
}
/** il gesto con cui finisce un lavoro */
export function endOf(key: string, why: string): Act {
  return why === 'porta' || /^(porta|cancello|accosta|baule:chiudi|barricata)\b/.test(key)
    ? 'push'
    : 'take';
}

/** la posa mentre si lavora: `t` sono secondi */
export function workPose(work: Work, t: number, side: 1 | -1): Pose {
  // a scatti, come il resto: la mano salta da una posizione all'altra
  const shake = Math.sin(t * 34) * 0.007;
  // il salame davanti al cane: una mano sola, bassa, che lo fa annusare
  if (work === 'feed')
    return side < 0
      ? LOW
      : [0.09 + Math.sin(t * 5) * 0.012, -0.27, -0.6, -0.15 + Math.sin(t * 9) * 0.05, 0.15, 0.1];
  if (work === 'grab') return [0.13 + shake * side, -0.18, -0.51, 0.35, 0.55, 0];
  if (work === 'heave') {
    const pull = 0.5 + 0.5 * Math.sin(t * 4.2);
    return [
      0.17 + shake * side,
      -0.27 + pull * 0.05,
      -0.56 + pull * 0.09,
      0.25 + pull * 0.25,
      0.3,
      -0.7,
    ];
  }
  // il grimaldello: una mano gira, l'altra tiene ferma la serratura
  const turn = side > 0 ? Math.sin(t * 7) : 0;
  return [0.115 + turn * 0.012, -0.2, -0.47 - side * 0.02, 0.2, 0.4, turn * 0.28 - 0.35];
}

interface Move {
  /** secondi */
  time: number;
  both?: boolean;
  /** pose a metà strada, da 0 a 1: in mezzo si va dolci */
  keys: readonly (readonly [number, Pose])[];
}
export const ACTS: Record<Act, Move> = {
  take: {
    time: 0.55,
    keys: [
      [0.4, [0.1, -0.19, -0.7, 0.1, 0.15, 0]],
      [0.55, [0.1, -0.2, -0.7, -0.15, 0.15, 0]],
      [1, [0.18, -0.34, -0.42, 0.3, 0.3, -0.5]],
    ],
  },
  push: {
    time: 0.6,
    keys: [
      [0.2, [0.17, -0.22, -0.42, 1, 0.1, 0]],
      [0.55, [0.12, -0.14, -0.68, 1.15, 0.1, 0]],
      [1, [0.16, -0.24, -0.5, 0.9, 0.1, 0]],
    ],
  },
  press: {
    time: 0.45,
    keys: [
      [0.3, [0.11, -0.18, -0.52, 0.2, 0.15, 0]],
      [0.5, [0.08, -0.14, -0.66, 0.2, 0.15, 0]],
      [1, [0.13, -0.24, -0.5, 0.2, 0.15, 0]],
    ],
  },
  // la botta in testa: su, e giù di colpo
  hit: {
    time: 0.5,
    keys: [
      [0.3, [0.2, 0.06, -0.42, 1.35, 0.1, 0.1]],
      [0.42, [0.19, 0.07, -0.42, 1.4, 0.1, 0.1]],
      [0.58, [0.07, -0.12, -0.72, 0.6, 0.1, 0]],
      [1, [0.12, -0.3, -0.6, 0.55, 0.15, 0]],
    ],
  },
  eat: {
    time: 1.3,
    keys: [
      [0.2, [0.1, -0.24, -0.4, 0.4, 0.8, -0.3]],
      [0.4, [0.05, -0.17, -0.3, 0.6, 1, -0.4]],
      [0.55, [0.06, -0.2, -0.32, 0.5, 1, -0.4]],
      [0.7, [0.05, -0.17, -0.3, 0.6, 1, -0.4]],
      [1, [0.12, -0.3, -0.4, 0.4, 0.8, -0.3]],
    ],
  },
  throw: {
    time: 0.5,
    both: true,
    keys: [
      [0.2, [0.22, -0.2, -0.36, 0.7, 0.2, -0.7]],
      [0.5, [0.16, -0.1, -0.74, 0.35, 0, -0.3]],
      [1, [0.2, -0.22, -0.6, 0, 0, -0.2]],
    ],
  },
  drop: {
    time: 0.5,
    both: true,
    keys: [
      [0.2, HOLD],
      [0.6, [0.3, -0.34, -0.58, -0.2, 0, -0.4]],
      [1, [0.33, -0.4, -0.5, -0.4, 0, -0.2]],
    ],
  },
};

const soft = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** la posa di un gesto a metà strada t (0..1), e quanto pesa su quella che la mano avrebbe */
export function actPose(act: Act, t: number): { pose: Pose; weight: number } {
  return { pose: along(ACTS[act].keys, t), weight: weightAt(t) };
}
const weightAt = (t: number) => soft(t / 0.25) * (1 - soft((t - 0.7) / 0.3));
/** a che punto è fra una posa e l'altra */
function along<P extends readonly number[]>(keys: readonly (readonly [number, P])[], t: number): P {
  const i = keys.findIndex(([at]) => t <= at);
  const [b, to] = keys[i < 0 ? keys.length - 1 : i]!;
  const [a, from] = keys[Math.max(0, (i < 0 ? keys.length : i) - 1)]!;
  return mix(from, to, b > a ? soft((t - a) / (b - a)) : 1);
}

export const mix = <P extends readonly number[]>(a: P, b: P, k: number) =>
  a.map((v, i) => v + (b[i]! - v) * k) as unknown as P;
/** la stessa posa per l'altra mano */
export const mirror = ([x, y, z, rx, ry, rz]: Pose): Pose => [-x, y, z, rx, -ry, -rz];

// ---------------------------------------------------------------- visti dagli altri
/** un braccio del pupazzo: spalla in avanti, spalla verso il centro, gomito piegato (rad) */
export type Arm = readonly [number, number, number];
const BODY_ACTS: Record<Act, readonly (readonly [number, Arm])[]> = {
  take: [
    [0.4, [1.35, 0.25, 0.1]],
    [0.55, [1.35, 0.25, 0.1]],
    [1, [0.7, 0.3, 1.5]],
  ],
  push: [
    [0.2, [0.9, 0.1, 1.3]],
    [0.55, [1.45, 0.1, 0.05]],
    [1, [1, 0.1, 0.8]],
  ],
  press: [
    [0.3, [1, 0.2, 0.9]],
    [0.5, [1.4, 0.2, 0.1]],
    [1, [0.9, 0.2, 0.8]],
  ],
  hit: [
    [0.3, [2.5, 0, 0.6]],
    [0.42, [2.6, 0, 0.6]],
    [0.58, [1.1, 0.2, 0.1]],
    [1, [0.7, 0.2, 0.2]],
  ],
  eat: [
    [0.2, [0.9, 0.4, 1.4]],
    [0.4, [1.2, 0.45, 1.85]],
    [0.55, [1.1, 0.45, 1.65]],
    [0.7, [1.2, 0.45, 1.85]],
    [1, [0.7, 0.3, 1.2]],
  ],
  throw: [
    [0.2, [0.7, 0.1, 1.7]],
    [0.5, [1.65, 0, 0.05]],
    [1, [1, 0, 0.1]],
  ],
  drop: [
    [0.2, [1.1, 0.1, 0.7]],
    [0.6, [0.6, -0.2, 0.3]],
    [1, [0.3, -0.2, 0.2]],
  ],
};
/** il gesto a metà strada t (0..1), e quanto pesa sul braccio che dondola */
export const bodyAct = (act: Act, t: number) => ({
  arm: along(BODY_ACTS[act], t),
  weight: weightAt(t),
});
/** il lavoro tenendo E, a due mani; `t` sono secondi */
export function bodyWork(work: Work, t: number, side: 1 | -1): Arm {
  if (work === 'feed') return side < 0 ? [0.15, 0, 0.3] : [1 + Math.sin(t * 5) * 0.05, 0.1, 0.25];
  if (work === 'grab') return [1.45, 0.4, 0.45];
  if (work === 'heave') {
    const pull = 0.5 + 0.5 * Math.sin(t * 4.2);
    return [0.95 + pull * 0.35, 0.15, 0.3 + pull * 0.7];
  }
  const turn = side > 0 ? Math.sin(t * 7) : 0;
  return [1 + turn * 0.08, 0.4 + turn * 0.08, 0.75];
}
/** le braccia attorno alla roba grossa portata davanti */
export const CARRYING: Arm = [0.85, 0.12, 0.6];
