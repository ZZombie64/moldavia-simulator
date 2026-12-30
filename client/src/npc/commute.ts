import * as THREE from 'three';
import { NAVI_SHORE_X, type Outing } from '@game/shared';
import { assetMesh } from '../assets';
import { sitOn } from '../characters/sit';
import type { ApartmentInfo } from '../world/apartments/apartment';
import type { Stairwell } from '../world/city/building';
import { FLOOR_H } from '../world/context';
import { roadNet } from '../world/city/plan';
import { naviRoads } from '../world/navi/layout';
import { toWork } from './navi';

// La strada fra casa e fabbrica di chi ha un turno (docs/turni-navi.md): una linea sola, dall'ingresso di casa al
// cancello, fatta con l'orologio della notte. Tutti lo vedono nello stesso punto senza messaggi. Chi viene disturbato per
// strada resta su questa linea: ci cammina verso casa (npc/residents.ts).

/** a piedi per le scale, e in bicicletta (m/s) */
const FOOT = 1.15;
const BIKE = 4.2;

/** una linea nello spazio, a tratti dritti */
export class Way {
  private readonly from: number[] = [0];
  constructor(readonly p: THREE.Vector3[]) {
    for (let i = 1; i < p.length; i++)
      this.from.push(this.from[i - 1]! + p[i - 1]!.distanceTo(p[i]!));
  }
  get len() {
    return this.from.at(-1)!;
  }
  /** a che metro sta il punto i */
  mark(i: number) {
    return this.from[i]!;
  }
  at(s: number, out = new THREE.Vector3()) {
    const i = this.leg(s);
    const l = this.from[i + 1]! - this.from[i]!;
    const k = l ? THREE.MathUtils.clamp((s - this.from[i]!) / l, 0, 1) : 0;
    return out.lerpVectors(this.p[i]!, this.p[i + 1]!, k);
  }
  /** il verso di chi la percorre in avanti, come rotation.y di chi guarda verso −z */
  yaw(s: number) {
    let i = this.leg(s);
    // un tratto in verticale non ha verso: vale quello dopo
    while (i < this.p.length - 2 && this.flat(i) < 0.01) i++;
    const [a, b] = [this.p[i]!, this.p[i + 1]!];
    return Math.atan2(-(b.x - a.x), -(b.z - a.z));
  }
  /** il metro più vicino a un punto */
  near(p: THREE.Vector3) {
    let best = 0;
    let far = Infinity;
    const q = new THREE.Vector3();
    for (let i = 0; i < this.p.length - 1; i++) {
      const [a, b] = [this.p[i]!, this.p[i + 1]!];
      const l = a.distanceTo(b);
      if (!l) continue;
      const k = THREE.MathUtils.clamp(q.copy(p).sub(a).dot(b.clone().sub(a)) / (l * l), 0, 1);
      const d = q.lerpVectors(a, b, k).distanceTo(p);
      if (d < far) [far, best] = [d, this.from[i]! + k * l];
    }
    return best;
  }
  private leg(s: number) {
    let i = 0;
    while (i < this.p.length - 2 && s > this.from[i + 1]!) i++;
    return i;
  }
  private flat(i: number) {
    return Math.hypot(this.p[i + 1]!.x - this.p[i]!.x, this.p[i + 1]!.z - this.p[i]!.z);
  }
}

export interface Commute {
  way: Way;
  /** fin qui si va a piedi; poi, se c'è, in bicicletta */
  foot: number;
  walk: number;
  /** a che metro sono la porta di casa e il portone */
  door: number;
  gate: number;
  /** dove sta la bicicletta quando lui è in casa, e com'è girata */
  bike?: { at: THREE.Vector3; yaw: number };
}

export interface OnTheWay {
  /** a che metro della strada, da casa */
  s: number;
  yaw: number;
  riding: boolean;
}

/** quanto ci mette per la parte a piedi (s) */
export const footTime = (c: Commute) => c.foot / c.walk;

/** dov'è lungo la strada a quel secondo, o null se è già arrivato (o non è ancora partito) */
export function commuteAt(c: Commute, o: Outing, secs: number): OnTheWay | null {
  const out = o.leaves !== undefined;
  const t = out ? secs - o.leaves! : (o.returns ?? 0) - secs;
  if (t < 0) return null;
  const onFoot = footTime(c);
  const s = t < onFoot ? t * c.walk : c.foot + (t - onFoot) * BIKE;
  if (s >= c.way.len) return null;
  return { s, yaw: c.way.yaw(s) + (out ? 0 : Math.PI), riding: s > c.foot };
}

/** il giro delle scale di una casa dei portuali, il portone, la bicicletta e la strada fino in fabbrica */
export function flatCommute(
  apt: ApartmentInfo,
  well: Stairwell,
  heightAt: (x: number, z: number) => number,
): Commute {
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const floor = Math.round(apt.hinge.y / FLOOR_H);
  const y = floor * FLOOR_H;
  const { x, z, fz } = well;
  const p = [
    apt.marks.entry.pos.clone().setY(y),
    v(apt.doorCenter.x + apt.side * 0.4, y, z + 5),
    v(x + apt.side * 0.85, y, z + 5),
  ];
  // giù per le rampe: gli stessi punti della milizia (world/nav.ts)
  for (let k = floor; k > 0; k--) {
    const up = k * FLOOR_H;
    p.push(
      v(x + 0.7, up, z + 4.4),
      v(x + 0.7, up - FLOOR_H / 2, z + 0.6),
      v(x - 0.7, up - FLOOR_H / 2, z + 0.6),
      v(x - 0.7, up - FLOOR_H, z + 4),
    );
  }
  // ognuno il suo posto per la bicicletta: a sinistra del portone le case di sinistra, i piani in fila
  const slot = v(x + apt.side * (2.3 + floor * 0.75), 0, z + fz + 1.05);
  p.push(v(x, 0, z + 5), v(x, 0, z + fz + 1.5), slot.clone());
  const foot = p.length - 1;
  const street = toWork(slot.x, slot.z, z + fz + 2.4);
  for (const [sx, sz] of street.p.slice(1)) p.push(v(sx, 0, sz));
  for (const q of p.slice(foot - 1)) q.y = heightAt(q.x, q.z);
  const way = new Way(p);
  return {
    way,
    foot: way.mark(foot),
    walk: FOOT,
    door: way.mark(1) + 0.4,
    gate: way.mark(foot - 1) - 1.5,
    bike: { at: slot.setY(heightAt(slot.x, slot.z)), yaw: Math.PI / 2 },
  };
}

/** il figlio grande delle villette: a piedi, ubriaco (m/s), e da quanto lontano lo si vede arrivare (m) */
const DRUNK = 0.95;
const FROM_BAR = 50;

/** dal bar a casa: lungo il bordo della strada, il cancello, il cortile, la porta */
export function villaCommute(
  walkIn: readonly THREE.Vector3[],
  heightAt: (x: number, z: number) => number,
): Commute {
  const p = walkIn.map((q) => q.clone());
  const out = p.at(-1)!;
  const net = out.x > NAVI_SHORE_X ? naviRoads : roadNet;
  // dalla parte dove la strada è più lunga, sul bordo dalla parte di casa; se finisce, su quella dove sbocca
  let left = FROM_BAR;
  let road = net.nearest(out.x, out.z).road;
  let from: { x: number; z: number } = out;
  for (let hop = 0; hop < 3 && left > 3; hop++) {
    const line = net.lines[road]!;
    const near = line.nearest(from.x, from.z);
    const way = near.s > line.len / 2 ? -1 : 1;
    const edge = (hop ? way : near.side) * Math.max(0, net.roads[road]!.w / 2 - 0.7);
    const room = Math.min(left, way > 0 ? line.len - near.s : near.s);
    for (let s = hop ? 3 : 0; s <= room; s += 3) {
      const q = line.at(near.s + way * s, edge);
      p.push(new THREE.Vector3(q.x, heightAt(q.x, q.z), q.z));
    }
    left -= room;
    from = line.at(way > 0 ? line.len : 0);
    const next = net.lines.findIndex((l, i) => i !== road && l.nearest(from.x, from.z).d < 2);
    if (next < 0) break;
    road = next;
  }
  const w = new Way(p);
  return { way: w, foot: w.len, walk: DRUNK, door: w.mark(1) - 0.7, gate: w.mark(3) };
}

/** Lui in sella: un pupazzo a parte, che si vede solo mentre pedala. Davanti +x, origine a terra */
export function createRider(scene: THREE.Scene, look: { id: string; person: string }) {
  const g = new THREE.Group();
  g.add(assetMesh('bicicletta').group);
  const m = assetMesh(look.id, { variant: look.person || undefined, n: -1 });
  sitOn({ group: m.group, tags: m.tags }, 'bici');
  g.add(m.group);
  g.visible = false;
  scene.add(g);
  const legs = (['s', 'd'] as const).map((k, i) => {
    const thigh = m.tags[`gamba-${k}`]!;
    const shin = m.tags[`stinco-${k}`]!;
    return {
      thigh,
      shin,
      a: thigh.quaternion.clone(),
      b: shin.quaternion.clone(),
      ph: i * Math.PI,
    };
  });
  const X = new THREE.Vector3(1, 0, 0);
  const q = new THREE.Quaternion();
  return {
    show(pos: THREE.Vector3, yaw: number, s: number) {
      g.visible = true;
      g.position.copy(pos);
      g.rotation.y = yaw + Math.PI / 2;
      // pedala
      for (const l of legs) {
        const k = Math.sin(s * 1.3 + l.ph);
        l.thigh.quaternion.copy(q.setFromAxisAngle(X, k * 0.22)).multiply(l.a);
        l.shin.quaternion.copy(l.b).multiply(q.setFromAxisAngle(X, -k * 0.25));
      }
    },
    hide() {
      g.visible = false;
    },
    dispose: () => scene.remove(g),
  };
}
