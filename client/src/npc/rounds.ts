import * as THREE from 'three';
import { wrapAngle } from '@game/shared';
import { createWobble, type Gait } from '../characters/wobble';
import { headTo, mix, pulse, speak, type createIdler } from './acting';

// Chi lavora in un posto solo (Ponchutov, i commessi dei negozi): fa un giro di soste, e a ogni sosta ha il suo lavoro.
// Il giro viene dall'ora del server, così tutti lo vedono allo stesso posto; se qualcuno gli va vicino smette, lo guarda e
// parla (i commessi tornano prima al bancone), poi riprende.

export type Tags = Record<string, THREE.Group>;
export interface Stop<J extends string> {
  job: J;
  at: readonly [number, number];
  /** cosa guarda */
  to: readonly [number, number];
  secs: number;
}
export interface Moves {
  tags: Tags;
  at: THREE.Vector3;
  /** quanto è preso dal lavoro (0…1) */
  k: number;
  /** il suo tempo */
  t: number;
}
export interface Rounds<J extends string> {
  /** in ordine: fra una sosta e la dopo si va dritti senza toccare niente */
  stops: readonly Stop<J>[];
  /** dalle coordinate delle soste a quelle del mondo */
  world(p: readonly [number, number]): readonly [number, number];
  gait: Gait;
  speed?: number;
  /** la sua testa, che si sposta con lui: lì si guarda per parlargli */
  head: THREE.Vector3;
  tall: number;
  /** da quanto vicino si accorge di chi arriva, e fin dove gli dà retta (m) */
  notice: number;
  leave: number;
  /** dove si mette quando arriva qualcuno; senza, resta dov'è */
  desk?: readonly [number, number];
  act: Record<J, (m: Moves) => void>;
  /** cosa fa con le mani mentre dà retta a qualcuno, sopra alle chiacchiere */
  near?(m: Moves & { dt: number }): void;
}

export function createRounds<J extends string>(
  tags: Tags,
  d: Rounds<J>,
): ReturnType<typeof createIdler> {
  const wobble = createWobble(tags, undefined, { ...d.gait, idle: true });
  const stops = d.stops.map((s) => ({ ...s, at: d.world(s.at), to: d.world(s.to) }));
  const lap = stops.reduce((s, r) => s + r.secs, 0);
  const desk = d.desk && d.world(d.desk);
  const speed = d.speed ?? 1.1;
  let yaw: number | null = null;
  let k = 0;
  let talking = 0;
  let guest = false;
  let look = 0;
  return (dt, t, own, a) => {
    const o = a.me!;
    let u = t % lap;
    let i = 0;
    while (u >= stops[i]!.secs) u -= stops[i++]!.secs;
    const stop = stops[i]!;
    const face = Math.atan2(stop.at[0] - stop.to[0], stop.at[1] - stop.to[1]);
    if (yaw === null) {
      o.position.set(stop.at[0], o.position.y, stop.at[1]);
      yaw = face;
    }
    const [cx, cz] = desk ?? [o.position.x, o.position.z];
    let near: { x: number; z: number } | null = null;
    let best = guest ? d.leave : d.notice;
    for (const p of a.near ?? []) {
      const far = Math.hypot(p.x - cx, p.z - cz);
      if (far < best) [near, best] = [p, far];
    }
    guest = !!near;
    // ---- dove va
    const [ax, az] = near ? [cx, cz] : stop.at;
    const [dx, dz] = [ax - o.position.x, az - o.position.z];
    const left = Math.hypot(dx, dz);
    const walk = left > 0.05;
    const want = walk
      ? Math.atan2(-dx, -dz)
      : near
        ? Math.atan2(o.position.x - near.x, o.position.z - near.z)
        : face;
    const off = wrapAngle(want - yaw);
    yaw += off * (1 - Math.exp(-dt * 6));
    // chi rientra da lontano lo trova già al suo posto
    if (left > 25) o.position.set(ax, o.position.y, az);
    else if (walk && Math.abs(off) < 0.9) {
      const go = Math.min(left, speed * dt);
      o.position.x += (dx / left) * go;
      o.position.z += (dz / left) * go;
    }
    o.rotation.y = yaw;
    wobble.update(dt, o.position, yaw);
    d.head.set(o.position.x, o.position.y + d.tall, o.position.z);
    // ---- cosa fa
    k += ((near || walk ? 0 : 1) - k) * Math.min(1, dt * 4);
    talking += ((near && !walk ? 1 : 0) - talking) * Math.min(1, dt * 4);
    const w = t + own;
    if (k > 0.01) d.act[stop.job]({ tags, at: o.position, k, t: w });
    if (talking > 0.01) speak(tags, talking * (0.35 + 0.65 * pulse(w, 6, 3.6)), w);
    if (talking > 0.01) d.near?.({ tags, at: o.position, k: talking, t: w, dt });
    const see = near ? (headTo(o.position, yaw, near) ?? 0) : 0;
    look += (see - look) * Math.min(1, dt * 5);
    if (tags.testa) tags.testa.rotation.y += look;
  };
}

/** le quattro ossa delle braccia: [spalla x, spalla z, gomito x, gomito z], a destra e a sinistra */
export function arms(
  tags: Tags,
  k: number,
  d: readonly [number, number, number, number],
  s: readonly [number, number, number, number],
) {
  mix(tags['braccio-d'], k, d[0], 0, d[1]);
  mix(tags['avambraccio-d'], k, d[2], 0, d[3]);
  mix(tags['braccio-s'], k, s[0], 0, s[1]);
  mix(tags['avambraccio-s'], k, s[2], 0, s[3]);
}
/** china il busto e la testa (positivo: in avanti) */
export function bow(tags: Tags, body: number, head = 0) {
  if (tags.busto) tags.busto.rotation.x -= body;
  if (tags.testa) tags.testa.rotation.x -= head;
}
