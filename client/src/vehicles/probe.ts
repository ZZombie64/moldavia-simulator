import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { wrapAngle } from '@game/shared';
import type { Physics } from '../world/physics';

// Cosa c'è attorno a un mezzo che si muove da sé (scooter, moto, furgone, auto da rubare): il terreno sotto le ruote, i
// muri contro cui si striscia, dove si scende.

/** la scatola solida di un mezzo: mezze misure e centro */
interface Box {
  half: [number, number, number];
  at: [number, number, number];
}

/** cosa c'è attorno a un mezzo: il terreno sotto e i muri davanti */
export function createProbe(
  phys: Physics,
  collider: RAPIER.Collider,
  heightAt: (x: number, z: number) => number,
) {
  const tmp = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  /** quota del terreno sotto un punto (marciapiedi e scale compresi), cercata da `from` in giù */
  const groundAt = (x: number, z: number, from: number) => {
    tmp.set(x, from, z);
    const max = 3;
    const toi = phys.ray(tmp, down, max, collider);
    return toi < max ? from - toi : heightAt(x, z);
  };
  const { RAPIER } = phys;
  const turned = new THREE.Quaternion();
  const facing = new THREE.Euler(0, 0, 0, 'YZX');
  /** quanto più su della strada comincia la scatola: più in basso sono gradini, e ci pensa footing */
  const CLEAR = 0.36;
  const shapes = new Map<Box, RAPIER.Cuboid>();
  const shapeOf = (box: Box) => {
    let s = shapes.get(box);
    if (!s) {
      const tall = box.at[1] + box.half[1] - CLEAR;
      shapes.set(box, (s = new RAPIER.Cuboid(box.half[0], tall / 2, box.half[2])));
    }
    return s;
  };
  /** quanto la scatola è dentro a qualcosa, al peggio (m), e da che parte se ne esce; null se è libera */
  const inside = (pos: THREE.Vector3, yaw: number, pitch: number, box: Box) => {
    const shape = shapeOf(box);
    turned.setFromEuler(facing.set(0, yaw, pitch));
    const at = tmp
      .set(box.at[0], CLEAR + shape.halfExtents.y, box.at[2])
      .applyQuaternion(turned)
      .add(pos);
    let deep = 0;
    let out: THREE.Vector3 | null = null;
    phys.world.intersectionsWithShape(
      at,
      turned,
      shape,
      (c) => {
        const hit = c.contactShape(shape, at, turned, 0);
        // pavimenti e rampe non sono muri
        if (!hit || -hit.distance <= deep || Math.abs(hit.normal1.y) > 0.6) return true;
        deep = -hit.distance;
        out = new THREE.Vector3(hit.normal1.x, 0, hit.normal1.z).normalize();
        return true;
      },
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      0xffff_ffef,
      collider,
    );
    return out ? { deep, out: out as THREE.Vector3 } : null;
  };
  /**
   * Sposta e gira il mezzo contro quello che c'è: si prova la scatola intera, e da quello che tocca viene spinta fuori.
   * Così contro un muro si striscia, e a `vel` si toglie solo quello che ci andava contro. Una posa dentro a qualcosa non
   * si accetta mai: da dov'è entrato si può sempre uscire (prima si guardava con qualche raggio, e fra due paletti o
   * girandosi in un vicolo ci si piantava). Rende la botta (m/s), 0 se la strada è libera
   */
  const sweep = (
    pos: THREE.Vector3,
    turn: { from: number; to: number; pitch: number },
    vel: THREE.Vector3,
    dt: number,
    box: Box,
  ): { yaw: number; into: number; blocked: boolean } => {
    let yaw = turn.from;
    let into = 0;
    let blocked = false;
    const steps = Math.max(1, Math.ceil((vel.length() * dt) / 0.25));
    const start = new THREE.Vector3();
    /** prova una posa: spinta fuori da quello che tocca, o niente */
    const settle = (to: number) => {
      const was = inside(start, yaw, turn.pitch, box)?.deep ?? 0;
      for (let k = 0; k < 6; k++) {
        const hit = inside(pos, to, turn.pitch, box);
        if (!hit || hit.deep < 0.004) return true;
        pos.addScaledVector(hit.out, hit.deep + 0.002);
        const v = -vel.dot(hit.out);
        if (v > 0) {
          into = Math.max(into, v);
          // un filo di rimbalzo solo nelle botte vere
          vel.addScaledVector(hit.out, v * (v > 2.5 ? 1.15 : 1));
        }
      }
      // chi c'era già dentro (una macchina gli è venuta addosso) si muove, purché non ci vada di più
      return (inside(pos, to, turn.pitch, box)?.deep ?? 0) <= Math.max(0.02, was);
    };
    for (let i = 0; i < steps; i++) {
      start.copy(pos);
      pos.addScaledVector(vel, dt / steps);
      const to = wrapAngle(yaw + wrapAngle(turn.to - turn.from) / steps);
      if (settle(to)) {
        yaw = to;
        continue;
      }
      // girando non ci sta: dritto
      blocked = true;
      pos.copy(start).addScaledVector(vel, dt / steps);
      if (settle(yaw)) continue;
      pos.copy(start);
      vel.set(0, 0, 0);
      break;
    }
    return { yaw, into, blocked };
  };
  /**
   * La quota sotto le due ruote andando in (x, z); null: c'è un gradino troppo alto. Ma chi ha già una ruota dentro a un
   * gradino (ci è girato sopra) si può sempre muovere: prima restava piantato lì, in avanti e indietro
   */
  const footing = (
    was: { x: number; z: number; yaw: number },
    x: number,
    z: number,
    yaw: number,
    axle: number,
    y: number,
    step: number,
  ) => {
    const under = (cx: number, cz: number, a: number) => {
      const [fx, fz] = [Math.cos(a) * axle, -Math.sin(a) * axle];
      return {
        front: groundAt(cx + fx, cz + fz, y + step + 0.05),
        rear: groundAt(cx - fx, cz - fz, y + step + 0.05),
      };
    };
    const now = under(x, z, yaw);
    const over = (g: number) => g > y + step;
    if (!over(now.front) && !over(now.rear)) return now;
    const then = under(was.x, was.z, was.yaw);
    if (!over(then.front) && !over(then.rear)) return null;
    // la ruota che è dentro non conta: si sta alla quota dell'altra, o a quella di prima
    return {
      front: over(now.front) ? (over(now.rear) ? y : now.rear) : now.front,
      rear: over(now.rear) ? (over(now.front) ? y : now.front) : now.rear,
    };
  };
  /**
   * Una barca che va in (x, z): sta sul pelo dell'acqua (`water`), e null dove il fondo è troppo vicino. Chi è già in
   * secca si può muovere verso il largo
   */
  const depth = (
    was: { x: number; z: number; yaw: number },
    x: number,
    z: number,
    yaw: number,
    axle: number,
    water: number,
    need: number,
  ) => {
    const bed = (cx: number, cz: number, a: number) => {
      const [fx, fz] = [Math.cos(a) * axle, -Math.sin(a) * axle];
      return Math.max(heightAt(cx + fx, cz + fz), heightAt(cx - fx, cz - fz));
    };
    const now = bed(x, z, yaw);
    if (now > water - need && now > bed(was.x, was.z, was.yaw) + 1e-4) return null;
    return { front: water, rear: water };
  };
  /** dove scendere: il primo lato libero (verso, e quanto lontano), se no in piedi sul mezzo */
  const exitSpot = (
    pos: THREE.Vector3,
    sides: readonly (readonly [THREE.Vector3, number])[],
    blocked: (from: THREE.Vector3, to: THREE.Vector3) => boolean,
  ) => {
    const from = pos.clone().setY(pos.y + 0.9);
    for (const [dir, far] of sides) {
      const to = from.clone().addScaledVector(dir, far);
      if (!blocked(from, to)) return to.setY(groundAt(to.x, to.z, pos.y + 1.2));
    }
    return pos.clone().setY(pos.y + 1);
  };
  return { groundAt, sweep, footing, depth, exitSpot };
}
export type Probe = ReturnType<typeof createProbe>;
