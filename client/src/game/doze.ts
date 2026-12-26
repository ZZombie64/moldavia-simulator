import * as THREE from 'three';
import { lids } from '../assets/gente';

// Il sonno di chi fa la guardia a turni (porters.ts: la portinaia, i custodi di Navi, il vignaiolo), da leggere a colpo
// d'occhio. Un giro di 75 secondi, dall'ora della notte, uguale per tutti: qui si dice solo com'è messo e che verso fa
// in ogni momento.
//
//   0–20   sveglia, si guarda attorno (la muove porters.ts)
//   20–25  le viene sonno: sbadiglia con la mano davanti, la testa cala a colpi, gli occhi a mezz'asta. Ci vede ancora
//   25–69  dorme: a ogni russata si alzano petto, spalle e testa; ogni tanto un sobbalzo, e il respiro riprende uguale
//   69–75  sta per svegliarsi, sempre di più: il russare si strozza, si agita, un grugnito con la testa che risale a
//          scatti, un colpo di tosse, un occhio aperto, si stiracchia. Non ci vede ancora

/** un giro: sveglia per AWAKE secondi, poi sonnecchia fino a CYCLE [proposta] */
export const CYCLE = 75;
export const AWAKE = 25;
/** gli ultimi secondi da sveglia, che le viene sonno, e gli ultimi di sonno, che si sta svegliando [proposta] */
const DROWSY = 5;
const STIR = 6;
/** ogni quanto russa (secondi): il petto va con lo stesso tempo */
const SNORE_EVERY = 3.2;
/** quanto dura una russata (audio/sfx.ts, «russa») */
const SNORE_LEN = 2.4;
/** quante ne fa: l'arrotondamento non deve mangiarsi l'ultima, che finisce giusto quando comincia il preavviso */
const SNORES = Math.floor((CYCLE - STIR - SNORE_LEN - AWAKE) / SNORE_EVERY + 1e-6) + 1;
/** in una russata, fin quando tira il fiato: è lì che il campione raschia (1,15 s) */
const INHALE = 1.2;

export type DozeSound = 'snore' | 'snort' | 'grunt' | 'cough' | 'stretch' | 'yawn';

/** a che secondo del giro fa cosa, in ordine */
const SOUNDS: readonly { at: number; kind: DozeSound }[] = [
  { at: AWAKE - DROWSY + 0.3, kind: 'yawn' },
  ...Array.from({ length: SNORES }, (_, i) => ({
    at: AWAKE + i * SNORE_EVERY,
    kind: 'snore' as const,
  })),
  { at: CYCLE - STIR + 0.05, kind: 'snort' },
  { at: CYCLE - STIR + 1.65, kind: 'grunt' },
  { at: CYCLE - STIR + 3.25, kind: 'cough' },
  { at: CYCLE - STIR + 4.7, kind: 'stretch' },
];
/** i versi fra due istanti dello stesso giro (il secondo compreso) */
export const dozeSounds = (from: number, to: number) =>
  SOUNDS.filter((s) => s.at > from && s.at <= to).map((s) => s.kind);

const ease = (x: number) => {
  const k = THREE.MathUtils.clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};
/** un valore che passa per dei punti [secondo, valore] */
type Track = readonly (readonly [number, number])[];
function along(points: Track, t: number) {
  if (t <= points[0]![0]) return points[0]![1];
  for (let i = 1; i < points.length; i++) {
    const [t1, v1] = points[i]!;
    if (t >= t1) continue;
    const [t0, v0] = points[i - 1]!;
    return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
  }
  return points.at(-1)![1];
}

/** com'è messa: angoli in radianti; dove non è detto altro, da 0 (come da sveglia) a 1 */
export interface Pose {
  /** la testa: giù (negativo) o indietro, di lato, voltata */
  nod: number;
  tilt: number;
  turn: number;
  /** la schiena: in avanti (negativo) o indietro, di lato */
  lean: number;
  slump: number;
  /** il fiato: petto e spalle su */
  breath: number;
  /** le braccia abbandonate */
  limp: number;
  /** gli occhi chiusi: il destro, e il sinistro, che è il primo che si apre */
  right: number;
  left: number;
  /** la mano alla bocca che sbadiglia, le braccia in alto che si stiracchia */
  yawn: number;
  stretch: number;
}

const NOD = -0.62;
const LEAN = -0.17;
const TILT = 0.17;

/** i pezzi del preavviso, dal suo inizio; gli ultimi punti sono già nel giro dopo, da sveglia */
const STIRRING = {
  nod: [
    [0, NOD],
    [0.2, -0.36],
    [0.75, NOD],
    [1.6, NOD],
    [1.85, -0.2],
    [2.6, -0.46],
    [3.2, -0.4],
    [3.4, -0.08],
    [3.6, -0.34],
    [3.8, -0.06],
    [4.05, -0.26],
    [4.5, -0.04],
    [4.9, -0.08],
    [5.4, 0.2],
    [6, 0.16],
    [6.8, 0],
  ],
  lean: [
    [0, LEAN],
    [0.2, LEAN + 0.07],
    [0.75, LEAN],
    [1.6, LEAN],
    [1.9, -0.06],
    [2.6, -0.13],
    [3.4, -0.01],
    [3.6, -0.11],
    [3.8, 0],
    [4.05, -0.08],
    [4.6, 0],
    [5.4, 0.08],
    [6, 0.07],
    [6.8, 0],
  ],
  limp: [
    [1.6, 1],
    [3.2, 0.7],
    [4.4, 0.2],
    [4.8, 0],
  ],
  left: [
    [3.9, 1],
    [4.2, 0.15],
    [4.4, 0.6],
    [4.6, 0.05],
    [5.3, 0.5],
    [6, 0],
  ],
  right: [
    [4.9, 1],
    [6, 0],
  ],
  stretch: [
    [4.6, 0],
    [5.3, 1],
    [6, 0.9],
    [6.8, 0],
  ],
  /** quanto si agita */
  fuss: [
    [0, 0],
    [0.4, 1],
    [1.4, 0.4],
    [1.7, 1],
    [3.9, 0.6],
    [4.6, 0],
  ],
} satisfies Record<string, Track>;

/** quando le viene sonno, dal primo sbadiglio */
const NODDING = {
  nod: [
    [0, 0],
    [0.6, 0.2],
    [1.6, 0.18],
    [2.3, 0],
    [3, -0.32],
    [3.2, -0.08],
    [3.9, -0.45],
    [4.1, -0.2],
    [5, -0.52],
  ],
  lids: [
    [0, 0],
    [0.6, 0.8],
    [1.7, 0.7],
    [2.2, 0.3],
    [3, 0.7],
    [3.2, 0.25],
    [3.9, 0.75],
    [4.1, 0.4],
    [5, 0.85],
  ],
  lean: [
    [0, 0],
    [0.6, 0.05],
    [1.7, 0.04],
    [5, -0.12],
  ],
  limp: [
    [2.4, 0],
    [5, 0.7],
  ],
  yawn: [
    [0, 0],
    [0.5, 1],
    [1.7, 1],
    [2.3, 0],
  ],
  tilt: [
    [2.3, 0],
    [5, 0.1],
  ],
} satisfies Record<string, Track>;

/** da che parte le cade la testa in questo giro */
const sideOf = (turn: number) => (turn % 2 ? -1 : 1);

/** com'è messa al secondo `u` (0…CYCLE) del giro numero `turn`; null: del tutto sveglia */
export function dozeAt(u: number, turn: number): Pose | null {
  const p: Pose = {
    nod: 0,
    tilt: 0,
    turn: 0,
    lean: 0,
    slump: 0,
    breath: 0,
    limp: 0,
    right: 0,
    left: 0,
    yawn: 0,
    stretch: 0,
  };
  const side = sideOf(turn);
  const w = u < 1 ? u + STIR : u - (CYCLE - STIR);
  if (w >= 0) {
    // si sta svegliando (e nel primo secondo del giro dopo finisce di stiracchiarsi: lì è già sveglia). Nel preavviso
    // il giro è ancora quello di prima: la testa resta dalla sua parte
    const s = u < 1 ? -side : side;
    const fuss = along(STIRRING.fuss, w);
    const up = 1 - Math.min(1, along(STIRRING.nod, w) / NOD);
    p.nod = along(STIRRING.nod, w);
    p.lean = along(STIRRING.lean, w);
    p.tilt = s * TILT * Math.max(0, 1 - up) + Math.sin(w * 11) * 0.05 * fuss;
    p.turn = Math.sin(w * 6.5) * 0.2 * fuss;
    p.slump = s * 0.06 * Math.max(0, 1 - up) + Math.sin(w * 5) * 0.035 * fuss;
    // il fiato corto, poi il petto pieno mentre si stiracchia
    p.stretch = along(STIRRING.stretch, w);
    p.breath = Math.max(p.stretch, (0.5 + 0.5 * Math.sin(w * 7)) * 0.7 * fuss);
    p.limp = along(STIRRING.limp, w);
    p.left = along(STIRRING.left, w);
    p.right = along(STIRRING.right, w);
    return p;
  }
  const d = u - (AWAKE - DROWSY);
  if (d < 0) return null;
  if (d < DROWSY) {
    p.nod = along(NODDING.nod, d);
    p.lean = along(NODDING.lean, d);
    p.limp = along(NODDING.limp, d);
    p.yawn = along(NODDING.yawn, d);
    p.left = p.right = along(NODDING.lids, d);
    p.tilt = side * along(NODDING.tilt, d);
    p.breath = p.yawn;
    return p;
  }
  // dorme: il petto sale mentre raschia, scende con lo sbuffo
  const s = u - AWAKE;
  const n = Math.floor(s / SNORE_EVERY);
  const b = s - n * SNORE_EVERY;
  const deep = ease(s / 1.5);
  p.breath = b < INHALE ? ease(b / INHALE) : 1 - ease((b - INHALE) / 1.3);
  p.nod = -0.52 + (NOD + 0.52) * deep + p.breath * 0.1;
  p.lean = -0.12 + (LEAN + 0.12) * deep + p.breath * 0.035;
  p.tilt = side * (0.1 + (TILT - 0.1) * deep + Math.sin(s * 0.5) * 0.05 * deep);
  p.slump = side * 0.06 * deep;
  p.limp = 0.7 + 0.3 * deep;
  p.left = p.right = 0.85 + 0.15 * deep;
  // il sobbalzo: due per giro, mai gli stessi; la testa scatta su, ricade, e non fa nessun verso
  const first = 2 + (turn % 3);
  if (n === first || n === first + 5) {
    const j = b - 2.5;
    const jerk = j > 0 ? ease(j / 0.1) * (1 - ease((j - 0.12) / 0.5)) : 0;
    p.nod += 0.26 * jerk;
    p.lean += 0.06 * jerk;
    p.limp -= 0.25 * jerk;
  }
  return p;
}

/** quanto si guarda attorno al secondo `u` del giro (0…1): non mentre si stiracchia o le cala la testa */
export const alertness = (u: number) => ease((u - 0.8) / 1.2) * (1 - ease((u - 19) / 1.2));

type Tags = Record<string, THREE.Object3D>;
const mix = (o: THREE.Object3D | undefined, k: number, x: number, z: number) => {
  if (!o || k <= 0) return;
  o.rotation.x += (x - o.rotation.x) * k;
  o.rotation.z += (z - o.rotation.z) * k;
};

/**
 * Lega testa e braccia alla schiena (chi si piega in avanti le porta con sé) e torna la funzione che mette una posa,
 * sopra quella di chi sta seduto e fermo (npc/acting.ts, createIdler: va creato dopo questa). `desk`: ha un banco
 * davanti, dove resta il braccio destro; se no la mano le cade in grembo.
 */
export function createDozer(tags: Tags, desk = false) {
  const { busto, testa } = tags;
  const arms = [tags['braccio-s'], tags['braccio-d']];
  busto?.parent?.updateWorldMatrix(true, true);
  for (const o of [testa, ...arms]) if (o) busto?.attach(o);
  const shoulder = arms.map((a) => a?.position.y ?? 0);
  const neck = testa?.position.y ?? 0;
  return (p: Pose | null) => {
    const breath = p?.breath ?? 0;
    arms.forEach((a, i) => a && (a.position.y = shoulder[i]! + breath * 0.028));
    if (testa) testa.position.y = neck + breath * 0.012;
    lids(tags, p?.right ?? 0, p?.left ?? 0);
    if (busto) busto.scale.x = 1 + breath * 0.045;
    if (!p) return;
    if (testa) {
      testa.rotation.x += p.nod - p.lean * 0.5;
      testa.rotation.y += p.turn;
      testa.rotation.z += p.tilt;
    }
    if (busto) {
      busto.rotation.x += p.lean;
      busto.rotation.z += p.slump;
      busto.scale.z = 1 + breath * 0.11;
    }
    // un braccio penzola accanto alla sedia, l'altro è rimasto dove stava: pesano, non seguono la schiena che si piega
    mix(tags['braccio-s'], p.limp, 0.04 - p.lean, -0.1);
    mix(tags['avambraccio-s'], p.limp, 0.12, 0);
    mix(tags['braccio-d'], p.limp, (desk ? 0.24 : 0) - p.lean, 0.06);
    mix(tags['avambraccio-d'], p.limp, desk ? 0.95 : 0.6, -0.72);
    raise(tags, 'd', p.yawn, YAWNING);
    raise(tags, 's', p.stretch, STRETCHED);
    raise(tags, 'd', p.stretch, STRETCHED);
  };
}

/** [spalla in avanti, spalla in fuori, gomito, avambraccio in fuori]: la mano davanti alla bocca, e le braccia al soffitto */
type Arm = [number, number, number, number];
const YAWNING: Arm = [1.55, -0.62, 1.12, -0.34];
const STRETCHED: Arm = [2.5, 0.16, 0.1, 0];
/** porta un braccio lì, di `k`; per strada il gomito si piega: il vetro è a un palmo dal naso */
function raise(tags: Tags, side: 's' | 'd', k: number, [x, out, bend, twist]: Arm) {
  const s = side === 's' ? -1 : 1;
  const elbow = tags[`avambraccio-${side}`];
  mix(tags[`braccio-${side}`], k, x, s * out);
  mix(elbow, k, bend, s * twist);
  if (elbow) elbow.rotation.x += Math.sin(Math.PI * k) * 1.1;
}
