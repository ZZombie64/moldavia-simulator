import * as THREE from 'three';
import { GARAGE_DOOR, MARKET, MARKET_CASHIER, wrapAngle, type FilippVisit } from '@game/shared';
import { sfx } from '../audio/sfx';
import { createWobble, type Gait } from '../characters/wobble';
import { gesture, headTo, mix, pulse } from './acting';
import { FILIPP_HEAD } from './clerks';
import { bow, type Tags } from './rounds';

// Filipp fuori dal suo negozio [chiesto da Phil, 2 gennaio]: è scazzato e pigro. Portato il biglietto al garage (la scenetta:
// game/filippVisit.ts) aspetta fuori dal portone che l'abbiano visto tutti, poi torna a piedi allo Sputnik, piano e con le
// sue soste. Dov'è lo dice l'ora in cui è partito (server/src/room/visit.ts): tutti lo vedono nello stesso punto.

/** strascica i piedi, le braccia penzolano */
export const TIRED: Gait = { bend: 0.15, arms: 0.45, sway: 2, idle: true };
/** quanto va piano (m/s) */
export const SLOW = 0.95;

/** la testa bassa di chi vorrebbe essere altrove; `k`: quanto */
export const slump = (tags: Tags, k: number, t: number) =>
  bow(tags, 0.03 * k, (0.24 + Math.sin(t * 0.7) * 0.05) * k);
/** uno sbadiglio con la mano davanti */
export function yawn(tags: Tags, k: number) {
  if (k <= 0) return;
  mix(tags['braccio-d'], k, 1.35, 0, -0.3);
  mix(tags['avambraccio-d'], k, 1.75, 0, -0.25);
  bow(tags, -0.14 * k, -0.42 * k);
}
/** le spalle che salgono e ricadono: uno sbuffo */
export function sigh(tags: Tags, k: number) {
  for (const b of ['testa', 'braccio-s', 'braccio-d']) if (tags[b]) tags[b].position.y += 0.035 * k;
  bow(tags, -0.05 * k, 0.1 * k);
}

type P2 = readonly [number, number];
const { x: DX, z: DZ } = GARAGE_DOOR;
/** dove aspetta: appena fuori, di lato al portone */
const WAIT: P2 = [DX - 2.2, DZ + 1.5];
/** davanti al negozio, sul marciapiede, e dentro fin dietro al banco */
const [DOOR_X, FRONT] = [MARKET.x - 2.4, MARKET.z - 5.4];
const ROUTE: P2[] = [
  WAIT,
  [DX - 6.1, DZ + 1.3],
  [DX - 6.3, MARKET.z + 7.5],
  [MARKET.x - 9.3, MARKET.z + 6],
  [MARKET.x - 9.3, FRONT],
  [DOOR_X, FRONT],
  [DOOR_X, MARKET_CASHIER[2] + 1.6],
  [MARKET_CASHIER[0], MARKET_CASHIER[2] + 1.5],
  [MARKET_CASHIER[0] + 0.1, MARKET_CASHIER[2]],
];
const legs = ROUTE.slice(1).map((b, i) => {
  const a = ROUTE[i]!;
  return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
});
const LENGTH = legs.reduce((s, l) => s + l.len, 0);
type Rest = 'sbadiglia' | 'schiena' | 'orologio';
/** dove si ferma a riprendere fiato: a che punto della strada, quanti secondi, cosa fa */
const RESTS: [part: number, secs: number, act: Rest][] = [
  [0, 3.5, 'sbadiglia'],
  [0.36, 5, 'schiena'],
  [0.68, 4, 'orologio'],
];
/** quanto ci mette in tutto (s) */
export const WALK_SECS = LENGTH / SLOW + RESTS.reduce((s, r) => s + r[1], 0);

/** dov'è dopo `t` secondi che è partito: i metri fatti, e cosa fa se è fermo (da quanto, e quanto gli resta) */
function along(t: number) {
  let s = 0;
  for (const [part, secs, act] of RESTS) {
    const walk = (part * LENGTH - s) / SLOW;
    if (t < walk) break;
    t -= walk;
    s = part * LENGTH;
    if (t < secs) return { s, act, since: t, left: secs - t };
    t -= secs;
  }
  return { s: Math.min(LENGTH, s + t * SLOW) };
}
function pointAt(s: number) {
  for (const l of legs) {
    if (s <= l.len || l === legs.at(-1)) {
      const k = Math.min(1, s / l.len);
      const [dx, dz] = [l.b[0] - l.a[0], l.b[1] - l.a[1]];
      return { x: l.a[0] + dx * k, z: l.a[1] + dz * k, yaw: Math.atan2(-dx, -dz) };
    }
    s -= l.len;
  }
  throw new Error('strada vuota');
}
/** il gradino e gli scalini dello Sputnik */
const climb = (x: number, z: number) =>
  Math.abs(x - MARKET.x) < MARKET.w / 2 && z < MARKET.z + MARKET.d / 2
    ? 0.3 * THREE.MathUtils.clamp((z - (MARKET.z - 4)) / 0.9, 0, 1)
    : 0;

export function createFilippWalk(
  body: THREE.Object3D,
  tags: Tags,
  ground: (x: number, z: number) => number,
) {
  const wobble = createWobble(tags as Record<string, THREE.Group>, undefined, TIRED);
  let visit: FilippVisit | undefined;
  let yaw: number | null = null;
  let look = 0;
  let heard: Rest | undefined;
  return {
    /** dal server: è al garage, o sta tornando; niente: è dietro al suo banco */
    set(v: FilippVisit | undefined) {
      visit = v;
      if (!v) yaw = null;
    },
    /** chi guarda la scenetta vede quello della scenetta */
    hidden: false,
    /** per le prove: il corpo e la strada */
    body,
    route: ROUTE,
    /** now: ora del server (ms). Falso: è al suo posto, ci pensa il suo giro di sempre (clerks.ts) */
    update(dt: number, now: number, people: readonly THREE.Vector3[]) {
      if (!visit) return false;
      const t = (now - (visit.leaves ?? Infinity)) / 1000;
      if (t > WALK_SECS) {
        visit = undefined;
        yaw = null;
        return false;
      }
      body.visible = !this.hidden;
      // fuori dal negozio non vende niente
      FILIPP_HEAD.y = -50;
      const waiting = t < 0;
      const at = waiting ? { s: 0, act: undefined } : along(t);
      const p = pointAt(at.s);
      const still = waiting || !!at.act;
      // fermo guarda la strada, se no dove va
      const want = waiting || at.s === 0 ? Math.PI : p.yaw;
      yaw = yaw === null ? want : yaw + wrapAngle(want - yaw) * (1 - Math.exp(-dt * 4));
      body.position.set(p.x, ground(p.x, p.z) + climb(p.x, p.z), p.z);
      body.rotation.y = yaw;
      wobble.update(dt, body.position, yaw, still ? 0 : SLOW);
      const clock = now / 1000;
      slump(tags, 1, clock % 1000);
      if (waiting) {
        gesture(tags, 'orologio', 1, clock % 700);
        yawn(tags, pulse(clock + 3.5, 14, 2.6));
      } else if (at.act) {
        const k = Math.min(1, at.since! * 2, at.left! * 2);
        if (at.act === 'sbadiglia') yawn(tags, k);
        else gesture(tags, at.act, k, at.since! + 0.6);
        sigh(tags, k * Math.max(0, Math.sin(at.since! * 2.2)));
        if (heard !== at.act && body.visible)
          sfx.doze(at.act === 'sbadiglia' ? 'yawn' : 'grunt', [p.x, 1.5, p.z], true);
      }
      heard = at.act;
      // un'occhiata di traverso a chi gli viene vicino
      const near = people.find((o) => Math.hypot(o.x - p.x, o.z - p.z) < 3 && Math.abs(o.y) < 2);
      const see = (near && headTo(body.position, yaw, near)) ?? 0;
      look += (see - look) * Math.min(1, dt * 3);
      if (tags.testa) tags.testa.rotation.y += look;
      return true;
    },
  };
}
