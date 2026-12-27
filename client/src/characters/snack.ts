import * as THREE from 'three';
import type { GroceryId, Vec3 } from '@game/shared';
import { assetMesh } from '../assets';
import type { Arm, Pose } from './gestures';

// Quello che si mangia e si beve dallo Sputnik, in mano (Phil, 27 dicembre): che oggetto è, come si porta alla bocca, a che
// secondo si morde. Vale per tutti: per le proprie mani (viewmodel.ts), per i compagni (remotePlayers.ts) e per chi è
// seduto su un mezzo (driverHands.ts). I modelli sono in blender/spesa/: a ogni morso sparisce un pezzo.

type V3 = [number, number, number];
interface Prop {
  variant: string;
  /** dove lo si impugna, nel suo sistema (m) */
  grip: V3;
  /** come sta girato nel pugno */
  turn?: V3;
  scale?: number;
  /** si vede solo questo pezzo */
  only?: string;
}
type Sound = 'crunch' | 'juicy' | 'gulp' | 'cap' | 'cork';
/** il rumore lo fa chi chiama (sfx.munch): così le pose si provano anche senza audio */
export type Munch = (what: Sound, pos?: Vec3) => void;
interface Snack {
  /** quanto dura tutto (s) */
  secs: number;
  main: Prop;
  /** nell'altra mano: il cartoccio, il pacco, il tappo appena tolto */
  side?: Prop;
  /** quando sta alla bocca: da, a (s) */
  ups: readonly (readonly [number, number])[];
  /** quando l'altra mano toglie il tappo (s) */
  uncap?: number;
  beats: readonly { at: number; sound: Sound; hide?: string }[];
  /** la mano in prima persona, davanti a sé e alla bocca */
  hold: Pose;
  mouth: Pose;
  /** l'altra mano: ferma, e quando va al tappo */
  other: Pose;
  otherUp?: Pose;
}

const HALF = Math.PI / 2;
/** di piatto verso chi mangia */
const FLAT: V3 = [0, -HALF, 0];
const TRAY: Pose = [0.17, -0.24, -0.47, 0.15, 0.2, 0];
const bottle = (cork: boolean): Pick<Snack, 'hold' | 'mouth' | 'other' | 'otherUp'> => ({
  hold: [0.1, cork ? -0.26 : -0.23, -0.5, 0.12, 0.1, 0.06],
  mouth: [0.05, cork ? -0.2 : -0.17, -0.36, 1.35, 0.1, 0.1],
  other: [0.2, -0.36, -0.44, 0.2, 0.2, -0.2],
  otherUp: [-0.075, cork ? -0.115 : -0.145, -0.47, 0.1, 0.55, -0.35],
});

const SNACKS: Record<GroceryId, Snack> = {
  alette: {
    secs: 3.5,
    main: { variant: 'ala', grip: [0, 0.006, 0], turn: [0, 0.6, 0], scale: 1.35 },
    side: { variant: 'alette', grip: [0, -0.035, 0.02], turn: [0, 0.5, 0] },
    ups: [
      [0.55, 1.25],
      [1.75, 2.45],
    ],
    beats: [
      { at: 0.95, sound: 'crunch', hide: 'morso1' },
      { at: 2.15, sound: 'crunch', hide: 'morso2' },
    ],
    hold: [0.1, -0.23, -0.43, 0.25, 0.1, 0.25],
    mouth: [0.05, -0.215, -0.29, 0.75, 0.2, 0.2],
    other: TRAY,
  },
  acqua: {
    secs: 3.6,
    main: { variant: 'acqua', grip: [0, 0.07, 0], turn: FLAT, scale: 1.1 },
    side: { variant: 'acqua', grip: [0, 0.185, 0], only: 'tappo', scale: 1.1 },
    ups: [[1, 3]],
    uncap: 0.7,
    beats: [
      { at: 0.7, sound: 'cap', hide: 'tappo' },
      { at: 1.45, sound: 'gulp' },
      { at: 1.95, sound: 'gulp' },
      { at: 2.45, sound: 'gulp' },
    ],
    ...bottle(false),
  },
  acquamelone: {
    secs: 3.3,
    main: { variant: 'fetta', grip: [0, 0.004, 0], turn: FLAT },
    ups: [
      [0.45, 1.15],
      [1.6, 2.3],
    ],
    beats: [
      { at: 0.85, sound: 'juicy', hide: 'morso1' },
      { at: 2, sound: 'juicy', hide: 'morso2' },
    ],
    hold: [0.07, -0.24, -0.45, 0.1, 0.12, 0.1],
    mouth: [0.03, -0.23, -0.3, 0.6, 0.1, 0.08],
    other: TRAY,
  },
  vino: {
    secs: 4,
    main: { variant: 'vino', grip: [0, 0.1, 0], turn: FLAT },
    side: { variant: 'vino', grip: [0, 0.29, 0], only: 'tappo' },
    ups: [[1.1, 3.4]],
    uncap: 0.8,
    beats: [
      { at: 0.8, sound: 'cork', hide: 'tappo' },
      { at: 1.6, sound: 'gulp' },
      { at: 2.1, sound: 'gulp' },
      { at: 2.6, sound: 'gulp' },
      { at: 3, sound: 'gulp' },
    ],
    ...bottle(true),
  },
  biscotti: {
    secs: 3.2,
    main: { variant: 'biscotto', grip: [0, 0.012, 0], turn: FLAT, scale: 1.2 },
    side: { variant: 'biscotti', grip: [0, 0.05, 0], turn: FLAT },
    ups: [
      [0.5, 1.15],
      [1.6, 2.25],
    ],
    beats: [
      { at: 0.88, sound: 'crunch', hide: 'morso1' },
      { at: 1.98, sound: 'crunch', hide: 'morso2' },
    ],
    hold: [0.09, -0.23, -0.43, 0.15, 0.15, 0.1],
    mouth: [0.04, -0.2, -0.3, 0.7, 0.15, 0.1],
    other: [0.17, -0.26, -0.47, 0.1, 0.15, 0.05],
  },
};

// come lo vedono gli altri: le braccia del pupazzo
const ARM_HOLD: Arm = [0.85, 0.5, 1.3];
const ARM_MOUTH: Arm = [1.3, 1.1, 1.62];
const ARM_OTHER: Arm = [0.7, 0.2, 1.2];
const ARM_CAP: Arm = [0.95, 0.8, 1.45];

const { smoothstep, lerp } = THREE.MathUtils;
/** su da `a` a `b`, dolce ai due capi */
const between = (t: number, a: number, b: number) =>
  smoothstep(t, a, a + 0.3) * (1 - smoothstep(t, b - 0.3, b));
const blend = <P extends readonly number[]>(a: P, b: P, k: number) =>
  a.map((v, i) => lerp(v, b[i]!, k)) as unknown as P;

/** l'oggetto con l'origine nel pugno, in piedi (y in su) */
function inFist(p: Prop) {
  const m = assetMesh('spesa', { variant: p.variant, tiny: true });
  if (p.only) for (const c of m.group.children) c.visible = c === m.tags[p.only];
  m.group.position.set(-p.grip[0], -p.grip[1], -p.grip[2]);
  const turned = new THREE.Group();
  turned.add(m.group);
  if (p.turn) turned.rotation.set(...p.turn);
  turned.scale.setScalar(p.scale ?? 1);
  const fist = new THREE.Group();
  fist.add(turned);
  return { fist, tags: m.tags };
}

/** un boccone in corso: gli oggetti da mettere in mano e, secondo per secondo, dove vanno le mani */
export function startSnack(what: GroceryId, munch: Munch) {
  const s = SNACKS[what];
  const main = inFist(s.main);
  const side = s.side ? inFist(s.side) : null;
  // il tappo si vede in mano solo dopo averlo tolto
  if (side && s.uncap) side.fist.visible = false;
  let t = 0;
  let next = 0;
  const near = () => Math.max(...s.ups.map(([a, b]) => between(t, a, b)));
  const capping = () => (s.uncap ? between(t, s.uncap - 0.4, s.uncap + 0.35) : 0);
  return {
    main: main.fist,
    side: side?.fist ?? null,
    secs: s.secs,
    /** quanto è vicino alla bocca (0…1) */
    near,
    /** quanto pesa sulla posa che le mani avrebbero (0…1) */
    weight: () => between(t, 0, s.secs),
    hand: () => blend(s.hold, s.mouth, near()),
    other: () => blend(s.other, s.otherUp ?? s.other, capping()),
    arm: () => blend(ARM_HOLD, ARM_MOUTH, near()),
    otherArm: () => blend(ARM_OTHER, ARM_CAP, capping()),
    /** va avanti: morsi, sorsi, tappo. `pos`: da dove si sente (niente = è la mia bocca). Vero quando ha finito */
    tick(dt: number, pos?: Vec3) {
      t += dt;
      for (; next < s.beats.length && t >= s.beats[next]!.at; next++) {
        const b = s.beats[next]!;
        const o = b.hide && main.tags[b.hide];
        if (o) o.visible = false;
        if (side && s.uncap) side.fist.visible = true;
        munch(b.sound, pos);
      }
      return t >= s.secs;
    },
    drop() {
      main.fist.removeFromParent();
      side?.fist.removeFromParent();
    },
  };
}
export type Snacking = ReturnType<typeof startSnack>;

/** il salame offerto al cane: impugnato da una punta, la parte tagliata davanti */
export const salameInFist = () =>
  inFist({ variant: 'salame', grip: [0, 0.042, -0.1], turn: [0.12, Math.PI, 0] }).fist;

/** la mano chiusa del pupazzo, nel sistema dell'avambraccio, con l'oggetto dritto quando il braccio è in avanti */
export function toForearm(fist: THREE.Object3D, at: readonly number[]) {
  fist.position.set(at[0]!, at[1]!, at[2]!);
  fist.rotation.set(-HALF, 0, 0);
  return fist;
}
