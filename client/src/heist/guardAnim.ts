import * as THREE from 'three';
import type { GuardKind, GuardMode, GuardNet } from '@game/shared';
import { assetMesh } from '../assets';
import { HAND } from '../assets/gente';
import { createWobble, spring, type Spring } from '../characters/wobble';

// Come si muovono le guardie della banca. Il passo lo fa wobble.ts; qui sopra ci vanno le mani, l'arma, il busto e la
// testa. Ogni modo è una posa scritta a numeri (dove sta la mano, dove guarda la canna, quanto si piega il busto): la
// posa vera insegue quei numeri, così da una all'altra si passa sempre morbidi. I gomiti si trovano da soli.
// Le misure sono in metri dal mezzo delle spalle: x destra, y su, z indietro (davanti = −z). Angoli in radianti.

type V3 = [number, number, number];
type Tags = Record<string, THREE.Object3D>;

/** la canna è lunga e si tiene con due mani */
export const longGun = (kind: GuardKind) =>
  kind === 'milite' || kind === 'assalto' || kind === 'tank';

/** quanto dura, a vederla, la ricarica di una guardia (s) */
const RELOAD = 2.1;
/** sotto questa vita lo scudo si vede crepato */
const CRACKED = 0.6;
/** quanto girano le canne a pieno regime (rad/s) */
const SPIN = 34;

interface Pose {
  /** mano destra (con l'arma), e quanto comanda lei invece del passo */
  dx: number;
  dy: number;
  dz: number;
  dw: number;
  /** mano sinistra; hold: quanto sta sull'arma invece che lì */
  sx: number;
  sy: number;
  sz: number;
  sw: number;
  hold: number;
  /** dove guarda la canna: su, a sinistra, coricata */
  up: number;
  left: number;
  roll: number;
  /** busto e testa: x negativa si piega avanti, y positiva si gira a sinistra */
  bx: number;
  by: number;
  bz: number;
  tx: number;
  ty: number;
  tz: number;
  /** lo scudo: su, a sinistra, coricato */
  su: number;
  sl: number;
  sr: number;
}
const REST: Pose = {
  dx: 0.3,
  dy: -0.5,
  dz: -0.1,
  dw: 0,
  sx: -0.3,
  sy: -0.5,
  sz: -0.1,
  sw: 0,
  hold: 0,
  up: -1.2,
  left: 0,
  roll: 0,
  bx: 0,
  by: 0,
  bz: 0,
  tx: 0,
  ty: 0,
  tz: 0,
  su: 0,
  sl: 0,
  sr: 0,
};
const KEYS = Object.keys(REST) as (keyof Pose)[];

/** quanto è più grande del modello lo scudo in braccio [chiesto da Phil, 25 dicembre] */
export const SHIELD_BIG = 1.18;

const ease = THREE.MathUtils.smoothstep;
/** una gobba da 0 a 1 e ritorno, fra a e b */
const bump = (p: number, a: number, b: number) =>
  p <= a || p >= b ? 0 : Math.sin(((p - a) / (b - a)) * Math.PI);

export interface GuardAnimOpts {
  tags: Tags;
  kind: GuardKind;
  /** il primo della squadra: entra di spalla */
  first?: boolean;
  /** quello che si tiene nella destra: origine sull'impugnatura, canna −z */
  gun: { group: THREE.Object3D; tags: Tags; anchors: Record<string, THREE.Vector3> };
  /** lo scudo si è spaccato: dov'era */
  onBreak(at: THREE.Vector3): void;
  /** la visiera è saltata */
  onBare(): void;
  /** le canne cominciano a girare */
  onSpin(): void;
}

export function createGuardAnim(o: GuardAnimOpts) {
  const { tags, kind, gun } = o;
  const long = longGun(kind);
  const tank = kind === 'tank';
  const wobble = createWobble(
    tags as Record<string, THREE.Group>,
    undefined,
    tank ? { bend: 0.07, arms: 0.4, sway: 2.2 } : kind === 'vecchio' ? { bend: 0.1 } : {},
  );
  /** ognuno col suo tempo: due guardie nella stessa posa non si muovono insieme */
  const own = Math.random() * 10;
  const lean = Math.random() < 0.5 ? -1 : 1;

  const now: Pose = { ...REST };
  const want: Pose = { ...REST };
  let mode: GuardMode | null = null;
  let before: GuardMode | null = null;
  /** da quanto è in questo modo, e il suo orologio (s) */
  let t = 0;
  let clock = own;
  let low = false;
  let first = true;

  // ---- molle: rinculo, colpo preso, braccio che ha appena lanciato
  const kick: Spring = { x: 0, v: 0 };
  const hitX: Spring = { x: 0, v: 0 };
  const hitY: Spring = { x: 0, v: 0 };
  const hitZ: Spring = { x: 0, v: 0 };
  const headX: Spring = { x: 0, v: 0 };
  const block: Spring = { x: 0, v: 0 };
  let threw = 9;
  /** da quanto è atterrato dalla corda (s) */
  let landed = 9;
  let turning = 0;
  /** dove sta la seconda mano sull'arma */
  const second: V3 = tank
    ? ((gun.anchors['mano']?.toArray() as V3 | undefined) ?? [-0.09, 0.1, -0.24])
    : long
      ? [0, -0.01, -0.17]
      : [-0.035, -0.03, 0.01];
  const lastPos = new THREE.Vector3();
  let speed = 0;

  // ---- lo scudo
  let shield: THREE.Object3D | null = null;
  let shieldLook = '';
  let hadShield = false;
  const setShield = (left: number | undefined) => {
    const look = left === undefined ? '' : left > CRACKED ? 'intero' : 'crepato';
    if (look === shieldLook) return;
    if (!look && hadShield && shield) {
      hadShield = false;
      o.onBreak(shield.getWorldPosition(new THREE.Vector3()));
    }
    shieldLook = look;
    shield?.removeFromParent();
    shield = null;
    if (!look) return;
    hadShield = true;
    shield = assetMesh('scudo-antisommossa', { variant: look }).group;
    shield.position.set(-HAND[0], HAND[1], HAND[2]);
    shield.scale.setScalar(SHIELD_BIG);
    tags['avambraccio-s']?.add(shield);
  };
  let bare = false;

  const set = (p: Partial<Pose>) => Object.assign(want, p);
  const right = (d: V3, up: number, left = 0, roll = 0) =>
    set({ dx: d[0], dy: d[1], dz: d[2], dw: 1, up, left, roll });
  const leftHand = (s: V3) => set({ sx: s[0], sy: s[1], sz: s[2], sw: 1, hold: 0 });
  /** la sinistra sull'arma: sotto la canna, o attorno all'impugnatura della pistola */
  const both = () => set({ sw: 1, hold: 1 });

  /** l'arma pronta ma bassa */
  const ready = () => {
    if (tank) {
      right([0.17, -0.36, -0.2], -0.12);
      both();
      return set({ by: -0.25, ty: 0.2 });
    }
    right(long ? [0.17, -0.24, -0.2] : [0.12, -0.3, -0.3], -0.65, long ? 0.35 : 0.1);
    if (!shield) both();
    set({ by: long ? -0.25 : 0, ty: long ? 0.2 : 0 });
  };
  /** lo scudo davanti, il corpo rannicchiato dietro */
  const behindShield = () => {
    leftHand([-0.1, -0.03 + Math.sin(clock * 7) * 0.008, -0.34]);
    right([0.27, -0.12, -0.24], 0.35, 0.1);
    set({ bx: -0.16, by: 0.12, tx: 0.1, su: 0.06, sl: 0.05 });
  };
  /** mira: la canna sale alla linea degli occhi e segue chi ha davanti */
  const aimed = (pitch: number) => {
    const c = Math.cos(pitch),
      s = Math.sin(pitch);
    const about = (x: number, y: number, z: number): V3 => [x, y * c - z * s, y * s + z * c];
    if (tank) {
      right(about(0.17, -0.33, -0.2), pitch);
      both();
      return set({ bx: 0.06, by: -0.3, ty: 0.28, tx: pitch * 0.4 });
    }
    if (shield) {
      // spara di lato allo scudo: lo apre, e resta scoperto
      right(about(0.12, 0.2, -0.44), pitch);
      leftHand([-0.38, -0.12, -0.26]);
      return set({ by: 0.22, ty: -0.2, sl: 0.75, bx: -0.08 });
    }
    if (long) {
      // la spalla destra indietro, il calcio contro
      right(about(0.17, 0.13, -0.18), pitch);
      both();
      return set({ bx: -0.1, by: -0.5, ty: 0.46, tz: -0.12, tx: pitch * 0.5 });
    }
    right(about(0.04, 0.22, -0.43), pitch);
    both();
    set({ bx: -0.06, by: -0.12, ty: 0.1, tx: pitch * 0.5 });
  };

  /** la posa di adesso, scritta in want */
  const choose = (m: GuardMode, pitch: number, loud: boolean, speed: number) => {
    Object.assign(want, REST);
    const step = Math.sin(clock * 11) * Math.min(1, speed / 3);
    switch (m) {
      case 'giro':
      case 'fermo':
        if (shield) behindShield();
        else if (loud || tank) ready();
        // annoiato: guarda un po' in giro
        want.ty += Math.sin(clock * 0.5) * 0.25;
        return;
      case 'controlla':
        if (loud) ready();
        else {
          // la destra sul fianco, vicino alla fondina, e la testa che cerca
          right([0.33, -0.42, 0.02], -1.4);
        }
        want.bx = -0.12;
        want.ty = Math.sin(clock * 2.1) * 0.55;
        return;
      case 'sospetta':
        // si ferma, si sporge e strizza gli occhi con la mano sulla fronte
        right([0.33, -0.42, 0.02], -1.4);
        leftHand([-0.1, 0.42, -0.22]);
        return set({ bx: -0.14, bz: 0.06, tx: -0.05, tz: 0.12 });
      case 'chiama': {
        // la radio alla bocca, l'altra mano che gesticola
        const talk = Math.sin(clock * 9) * 0.02;
        if (loud) {
          ready();
          want.hold = 0;
          leftHand([-0.1, 0.26 + talk, -0.2]);
          return set({ tx: -0.1, ty: 0.15, tz: 0.14 });
        }
        right([0.13, 0.27 + talk, -0.2], 0);
        leftHand([-0.3, -0.12 + Math.sin(clock * 4) * 0.07, -0.26]);
        return set({ tx: -0.12, ty: -0.12, tz: -0.12 });
      }
      case 'preso': {
        // si dimena con le mani al collo
        const s = Math.sin(clock * 14);
        right([0.09, 0.15 + s * 0.02, -0.17], 0);
        leftHand([-0.09, 0.15 - s * 0.02, -0.17]);
        return set({ bx: 0.22, by: s * 0.12, bz: s * 0.06, tx: 0.35 });
      }
      case 'sabota': {
        const s = Math.sin(clock * 11);
        right([0.1 + s * 0.03, -0.12, -0.36], 0);
        leftHand([-0.1, -0.1 + s * 0.03, -0.36]);
        return set({ bx: -0.08, tx: -0.2, tz: s * 0.04 });
      }
      case 'corre':
        if (shield) {
          behindShield();
          return set({ bx: -0.24, sy: want.sy + step * 0.03 });
        }
        if (tank) {
          ready();
          return set({ bx: -0.1 });
        }
        // l'arma di traverso sul petto, che balla coi passi
        right(
          long ? [0.17, -0.2 + step * 0.03, -0.2] : [0.2, -0.16 + step * 0.03, -0.26],
          long ? 0.55 : 0.9,
          long ? 0.85 : 0.2,
          -0.15,
        );
        if (long) both();
        return set({ bx: -0.2, by: -0.12 + step * 0.08, tx: 0.16 });
      case 'entra': {
        choose('corre', pitch, loud, speed);
        const k = o.first && !tank ? 1 - ease(t, 0.3, 0.6) : 0;
        if (shield) want.bx -= 0.1;
        else if (k > 0) {
          // la spalla destra avanti, la testa girata via, l'arma stretta al petto
          want.bx -= 0.2 * k;
          want.by += 0.85 * k;
          want.ty -= 0.6 * k;
          want.tx += 0.15 * k;
          want.bz -= 0.12 * k;
        }
        // appena atterrato: una mano a terra davanti a sé
        if (landed < 0.4) {
          leftHand([-0.22, -0.5, -0.34]);
          want.bx -= 0.25;
        }
        return;
      }
      case 'cala': {
        // le mani una sopra l'altra sulla corda, che le scorrono dentro; il corpo dondola appena
        const s = Math.sin(clock * 6);
        right([0.03, 0.36 + s * 0.03, -0.2], 0);
        leftHand([-0.03, 0.47 - s * 0.03, -0.2]);
        return set({ bx: -0.06, bz: s * 0.05, tx: -0.25, ty: lean * 0.25 });
      }
      case 'scappa': {
        // si gira a guardare indietro, l'arma stretta, e riprende
        const back = Math.max(0, Math.sin(clock * 1.9)) ** 2 * lean;
        right(long ? [0.17, -0.24 + step * 0.03, -0.18] : [0.2, -0.24, -0.24], -0.3, 0.6);
        if (shield) leftHand([-0.32, -0.16, -0.18]);
        else if (long) both();
        return set({ bx: -0.22, by: back * 0.55, ty: back * 0.8, tx: 0.1, sl: 0.7 });
      }
      case 'avanza':
        if (tank) {
          // marcia: tutto il peso su una gamba alla volta
          ready();
          return set({ bx: -0.08, bz: Math.sin(clock * 3) * 0.05, tx: 0.06 });
        }
        if (shield) return behindShield();
        // in coda, con l'arma già su
        aimed(pitch);
        return set({ bx: -0.2, dy: want.dy - 0.06 });
      case 'coperto': {
        // giù col capo, l'arma contro il petto; ogni tanto sbircia
        const peek = Math.max(0, Math.sin(clock * 1.3)) ** 6;
        right(long ? [0.15, -0.14, -0.2] : [0.12, -0.05, -0.24], 0.95, 0.15);
        both();
        return set({ tx: -0.22 + peek * 0.4, ty: peek * 0.5 * lean, bz: -peek * 0.14 * lean });
      }
      case 'spara':
        aimed(pitch);
        // appena uscito dal riparo: si sporge di lato, col busto fuori e i piedi dentro
        if (before === 'coperto' || before === 'ricarica') {
          want.bz += -0.24 * lean;
          want.tz += 0.16 * lean;
          want.bx -= 0.08;
        }
        return;
      case 'scalda': {
        // pianta i piedi e punta: le canne girano, l'arma trema sempre di più
        const k = Math.min(1, t);
        aimed(pitch * 0.6);
        want.dy += Math.sin(clock * 47) * 0.006 * k;
        want.up += Math.sin(clock * 39) * 0.012 * k - 0.1 * (1 - k);
        return set({ bx: 0.1, tx: -0.08 });
      }
      case 'ricarica': {
        const p = Math.min(1, t / RELOAD);
        if (tank) {
          ready();
          return set({ bx: -0.14, tx: -0.3 });
        }
        // l'arma si corica verso di lui, la sinistra sfila, va alla cintura, rimette e tira l'otturatore
        const g: V3 = long ? [0.14, -0.1, -0.24] : [0.09, -0.02, -0.3];
        right(g, 0.45, 0.35, p < 0.9 ? 0.55 : 0);
        const mag: V3 = [g[0] - 0.05, g[1] - 0.16, g[2] - (long ? 0.09 : 0)];
        const belt: V3 = [-0.24, -0.46, -0.1];
        const bolt: V3 = [g[0] + 0.02, g[1] + 0.09, g[2] - (long ? 0.06 : -0.02)];
        if (shield) {
          // lo scudo resta davanti: se l'aggiusta col ginocchio
          leftHand([-0.08, -0.16, -0.3]);
        } else if (p < 0.16) leftHand(mag);
        else if (p < 0.42) leftHand(belt);
        else if (p < 0.7) leftHand(mag);
        else if (p < 0.88) leftHand([bolt[0], bolt[1], bolt[2] + ease(p, 0.78, 0.84) * 0.08]);
        else both();
        return set({ bx: -0.1, tx: -0.3, ty: 0.08 });
      }
      case 'lancia': {
        // il braccio dietro la testa, il busto che si carica
        ready();
        const k = ease(t, 0, 0.35);
        leftHand([-0.36, 0.1 + 0.26 * k, 0.16 * k - 0.1]);
        return set({ bx: 0.16 * k, by: 0.55 * k, ty: -0.45 * k, sl: 0.8 });
      }
      case 'ordina': {
        // indica dove andare, due volte, e grida
        ready();
        const beat = Math.abs(Math.sin(t * 5));
        leftHand([-0.3 + beat * 0.06, 0.08 + beat * 0.26, -0.4 + beat * 0.16]);
        return set({ bx: -0.06, by: -0.22, tx: 0.12, ty: 0.3 * lean, sl: 0.7 });
      }
      case 'stordito': {
        const s = Math.sin(clock * 3.4),
          c = Math.cos(clock * 2.6);
        right([0.3, -0.42, -0.14 + c * 0.03], -1.1);
        // la sinistra davanti agli occhi
        if (tank) leftHand([-0.06, 0.32, -0.26]);
        else leftHand([-0.22 + s * 0.04, 0.06, -0.3]);
        return set({ bx: -0.22 + c * 0.12, by: s * 0.18, bz: s * 0.16, tx: -0.3, tz: s * 0.25 });
      }
    }
  };

  // ---- le ossa: il busto porta con sé spalle e testa, e ogni braccio arriva dove deve
  const S = new THREE.Vector3();
  const D = new THREE.Vector3();
  const goal = new THREE.Vector3();
  const aim = new THREE.Vector3();
  const u = new THREE.Vector3();
  const f = new THREE.Vector3();
  const bend = new THREE.Vector3();
  const ax = new THREE.Vector3();
  const ay = new THREE.Vector3();
  const az = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const q0 = new THREE.Quaternion();
  const q1 = new THREE.Quaternion();
  const q2 = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const twist = new THREE.Euler();
  const mid = new THREE.Vector3();
  const elbowAt = new THREE.Vector3();
  const palm = new THREE.Vector3();
  const LOWER = Math.hypot(HAND[1], HAND[2]);
  const TILT = Math.atan2(-HAND[2], -HAND[1]);

  /** la mano chiusa, nel sistema del corpo */
  const handAt = (side: 's' | 'd', out: THREE.Vector3) => {
    const arm = tags[`braccio-${side}`]!,
      elbow = tags[`avambraccio-${side}`]!;
    return out
      .set(side === 'd' ? HAND[0] : -HAND[0], HAND[1], HAND[2])
      .applyQuaternion(elbow.quaternion)
      .add(elbow.position)
      .applyQuaternion(arm.quaternion)
      .add(arm.position);
  };
  /** porta la mano in `to` (sistema del corpo); w: quanto conta rispetto a come dondolava */
  const reach = (side: 's' | 'd', to: THREE.Vector3, w: number) => {
    const arm = tags[`braccio-${side}`],
      elbow = tags[`avambraccio-${side}`];
    if (!arm || !elbow || w < 0.01) return;
    q0.copy(arm.quaternion);
    q1.copy(elbow.quaternion);
    const UPPER = elbowAt.copy(elbow.position).length();
    S.copy(arm.position);
    aim.copy(to);
    // il gomito non sta proprio sotto la spalla: due correzioni e la mano è al suo posto
    for (let i = 0; i < 3; i++) {
      D.subVectors(aim, S);
      const far = THREE.MathUtils.clamp(D.length(), 0.12, UPPER + LOWER - 0.004);
      D.normalize();
      // i gomiti vanno in giù e un po' in fuori
      bend.set(side === 'd' ? 0.55 : -0.55, -1, 0.25);
      bend.addScaledVector(D, -bend.dot(D)).normalize();
      const a = Math.acos(
        THREE.MathUtils.clamp(
          (UPPER * UPPER + far * far - LOWER * LOWER) / (2 * UPPER * far),
          -1,
          1,
        ),
      );
      u.copy(D).multiplyScalar(Math.cos(a)).addScaledVector(bend, Math.sin(a));
      f.copy(D).multiplyScalar(far).addScaledVector(u, -UPPER).normalize();
      const fold = Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1));
      ay.copy(u).negate();
      az.copy(f).addScaledVector(u, -f.dot(u));
      if (az.lengthSq() < 1e-6) az.copy(bend).negate();
      az.normalize().negate();
      ax.crossVectors(ay, az);
      arm.quaternion.setFromRotationMatrix(basis.makeBasis(ax, ay, az));
      elbow.rotation.set(fold - TILT, 0, 0);
      aim.add(to).sub(handAt(side, palm));
    }
    if (w < 0.99) {
      arm.quaternion.slerpQuaternions(q0, q2.copy(arm.quaternion), w);
      elbow.quaternion.slerpQuaternions(q1, q2.copy(elbow.quaternion), w);
    }
  };
  /** gira quello che si tiene in mano così che guardi `e` nel sistema del corpo; w: quanto, rispetto al braccio */
  const point = (obj: THREE.Object3D, side: 's' | 'd', e: THREE.Euler, w: number) => {
    const arm = tags[`braccio-${side}`],
      elbow = tags[`avambraccio-${side}`];
    if (!arm || !elbow) return;
    q0.copy(arm.quaternion).multiply(elbow.quaternion).invert();
    q1.setFromEuler(e);
    q0.multiply(q1);
    // col braccio che dondola la canna gli va dietro
    q2.setFromEuler(eu.set(-Math.PI / 2, 0, 0));
    obj.quaternion.slerpQuaternions(q2, q0, w);
  };
  const lug = (o: THREE.Object3D | undefined, h: number, x: number, r: V3) => {
    if (!o) return;
    // un punto a h sopra il bacino e x di lato, quando il busto si piega
    mid.set(x, h, 0).applyEuler(twist.set(r[0], r[1], r[2]));
    o.position.x += mid.x - x;
    o.position.y += mid.y - h;
    o.position.z += mid.z;
  };

  return {
    /** sta basso: le capsule di chi gli spara lo seguono */
    get low() {
      return low;
    },
    /** ha lo scudo intero o crepato */
    get shield() {
      return !!shieldLook;
    },
    /** quanto girano le canne (0–1) */
    get spin() {
      return turning;
    },
    /** ha appena sparato */
    fire() {
      kick.v += tank ? 5 : long ? 7 : 13;
    },
    /** è arrivato in fondo alla corda */
    land() {
      landed = 0;
    },
    /** ha lasciato andare il lacrimogeno */
    release() {
      threw = 0;
    },
    /**
     * preso: dir è il verso del colpo nel suo sistema (davanti −z), side dove è entrato (−1 sinistra … 1 destra).
     * stop: si è fermato sullo scudo o sulla corazza
     */
    struck(dir: THREE.Vector3, side: number, head: boolean, stop: boolean) {
      const k = (tank ? 0.35 : 1) * (stop ? 0.4 : 1);
      if (stop && shieldLook) block.v += 5;
      if (head) {
        headX.v += (dir.z >= 0 ? 15 : -13) * k;
        hitX.v += 1.6 * Math.sign(dir.z || 1) * k;
      } else {
        // da davanti si piega in due, da dietro s'inarca
        hitX.v += (dir.z >= 0 ? -7 : 6) * k;
        headX.v -= 3 * k;
      }
      hitZ.v += -dir.x * 6 * k;
      hitY.v += -side * (dir.z >= 0 ? 7 : -7) * k;
    },
    /** la mano sinistra nel mondo: di lì parte il lacrimogeno */
    hand(out: THREE.Vector3) {
      const e = tags['avambraccio-s'];
      return e ? e.localToWorld(out.set(-HAND[0], HAND[1], HAND[2])) : null;
    },
    dropShield() {
      const s = shield;
      shield = null;
      return s;
    },
    update(
      dt: number,
      net: GuardNet,
      pos: THREE.Vector3,
      yaw: number,
      pitch: number,
      loud: boolean,
    ) {
      if (dt <= 0) return;
      setShield(net.shield);
      if (net.bare && !bare) {
        bare = true;
        o.onBare();
      }
      const m = net.mode;
      if (m !== mode) {
        // chi ricarica dietro un riparo resta giù
        if (m !== 'ricarica') low = m === 'coperto' || m === 'sabota' || m === 'cala';
        else low = mode === 'coperto';
        before = mode;
        mode = m;
        t = 0;
        if (m === 'scalda' && !first) o.onSpin();
      }
      t += dt;
      clock += dt;
      threw += dt;
      landed += dt;
      const was = D.copy(pos).sub(lastPos).setY(0).length() / dt;
      lastPos.copy(pos);
      speed += (Math.min(8, first ? 0 : was) - speed) * Math.min(1, dt * 8);
      wobble.update(dt, pos, yaw, undefined, low || landed < 0.35);
      // dopo un po' che spara non si sporge più: è uscito
      if (m === 'spara' && t > 4) before = null;
      choose(m, pitch, loud, speed);
      if (threw < 0.5) {
        // il lancio: la mano frusta in avanti e il busto la segue
        const k = ease(threw, 0, 0.12);
        set({ sx: -0.26, sy: 0.34 - k * 0.34, sz: 0.1 - k * 0.6, sw: 1, hold: 0, bx: -0.3 * k });
        want.by = -0.4 * k;
      }
      // svelto a mirare e a lanciare, più lento a rilassarsi
      const rate = threw < 0.5 ? 26 : m === 'spara' || m === 'ricarica' ? 13 : 9;
      const k = first ? 1 : 1 - Math.exp(-rate * dt);
      for (const key of KEYS) now[key] += (want[key] - now[key]) * k;
      first = false;

      const kk = spring(kick, 0, dt, 320, 22);
      const hx = spring(hitX, 0, dt, 110, 11);
      const hy = spring(hitY, 0, dt, 110, 10);
      const hz = spring(hitZ, 0, dt, 110, 11);
      const nod = spring(headX, 0, dt, 150, 11);
      const bk = spring(block, 0, dt, 260, 18);

      const r: V3 = [now.bx + hx + kk * 0.12 + bk * 0.2, now.by + hy, now.bz + hz];
      const { busto, testa } = tags;
      if (busto) {
        busto.rotation.x += r[0];
        busto.rotation.y += r[1];
        busto.rotation.z += r[2];
      }
      lug(testa, 0.65, 0, r);
      lug(tags['braccio-s'], 0.56, -0.265, r);
      lug(tags['braccio-d'], 0.56, 0.265, r);
      if (testa) {
        // la testa resta dritta quando il busto si piega: tiene gli occhi davanti
        testa.rotation.x += now.tx + nod + r[0] * 0.3;
        testa.rotation.y += now.ty + r[1] * 0.4;
        testa.rotation.z += now.tz + r[2] * 0.4;
      }
      const bs = tags['braccio-s'],
        bd = tags['braccio-d'];
      if (!bs || !bd) return;
      mid.addVectors(bs.position, bd.position).multiplyScalar(0.5);
      const cx = mid.x,
        cy = mid.y,
        cz = mid.z;
      goal.set(cx + now.dx, cy + now.dy + kk * 0.05, cz + now.dz + kk * (long ? 0.09 : 0.13));
      reach('d', goal, now.dw);
      eu.set(now.up + kk * (tank ? 0.05 : long ? 0.3 : 0.6), now.left, now.roll, 'YXZ');
      twist.copy(eu);
      point(gun.group, 'd', twist, now.dw);
      eu.order = 'XYZ';
      if (now.hold > 0.01) {
        // dove finisce la canna, lì sta la sinistra
        handAt('d', palm);
        D.set(...second);
        twist.set(now.up + kk * (tank ? 0.05 : long ? 0.3 : 0.6), now.left, now.roll, 'YXZ');
        D.applyEuler(twist).add(palm);
        goal.set(cx + now.sx, cy + now.sy, cz + now.sz).lerp(D, now.hold);
      } else goal.set(cx + now.sx, cy + now.sy, cz + now.sz + bk * 0.12);
      twist.order = 'XYZ';
      const gx = goal.x,
        gy = goal.y,
        gz = goal.z;
      reach('s', goal.set(gx, gy, gz), now.sw);
      if (shield) {
        twist.set(now.su + bk * 0.25, now.sl, now.sr, 'YXZ');
        point(shield, 's', twist, now.sw);
        twist.order = 'XYZ';
      }

      // ---- i pezzi dell'arma
      const clip = gun.tags['caricatore'];
      if (clip) {
        const p = m === 'ricarica' ? t / RELOAD : 1;
        clip.visible = p < 0.16 || p > 0.44;
      }
      const bolt = gun.tags['otturatore'] ?? gun.tags['carrello'];
      if (bolt) {
        const p = m === 'ricarica' ? t / RELOAD : 1;
        const home = (bolt.userData.home ??= bolt.position.z) as number;
        bolt.position.z = home + Math.max(kk > 0.12 ? 0.03 : 0, bump(p, 0.74, 0.88) * 0.045);
      }
      const fast = m === 'scalda' || (tank && m === 'spara');
      turning += ((fast ? 1 : 0) - turning) * (1 - Math.exp(-(fast ? 2.4 : 1.1) * dt));
      const barrels = gun.tags['canne'];
      if (barrels && turning > 0.01) barrels.rotation.z += turning * SPIN * dt;
    },
  };
}
export type GuardAnim = ReturnType<typeof createGuardAnim>;
