import * as THREE from 'three';
import { clayDecal, clayMaterial, type RGB } from '../render/clay';
import { quality } from '../render/quality';
import type { Smoke } from '../render/smoke';

// Quello che un mezzo lascia per strada quando va male: i cocci di una botta (blender/cocci-mezzi), il vapore dal cofano,
// le strisciate nere delle gomme; e gli schizzi di chi finisce in acqua. Solo da vedere: ognuno per conto suo.

/** i pezzi, in tre forme ciascuno; la coppa è una sola */
const KINDS = ['faro', 'freccia', 'stop', 'scaglia'] as const;
type Kind = (typeof KINDS)[number] | 'coppa';
/** quanti ne restano in giro per forma, e per quanto (s) */
const KEEP = 10;
const STAY = 40;

/** strisciate: quanti pezzi in tutto, larghezza, e quanto può essere lungo un pezzo (m) */
const MARKS = 700;
const WIDE = 0.17;
const REACH = 1.6;

const STEAM: RGB = [0.86, 0.87, 0.88];
const DIRT: RGB = [0.6, 0.55, 0.47];
const WATER: RGB = [0.72, 0.82, 0.88];

interface Bit {
  at: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  spin: THREE.Vector3;
  t: number;
  size: number;
  /** fermo per terra */
  still: boolean;
}

/** una botta: dove, verso cosa, quanto forte (m/s persi) e come andava il mezzo */
export interface Hit {
  at: THREE.Vector3;
  /** dal mezzo verso quello che ha preso */
  out: THREE.Vector3;
  strength: number;
  vel: THREE.Vector3;
  /** quale parte ha preso il colpo */
  side: 'davanti' | 'dietro' | 'fianco';
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function createWreck(d: {
  scene: THREE.Scene;
  smoke: Smoke;
  heightAt(x: number, z: number): number;
  /** quanto strada e marciapiede stanno sopra la terra */
  lift(x: number, z: number): number;
  shape(variant: string): THREE.BufferGeometry;
}) {
  const mat = clayMaterial({ vertexColors: true, amp: 0 });
  mat.side = THREE.DoubleSide;
  const pool = new Map<string, { mesh: THREE.InstancedMesh; bits: Bit[] }>();
  for (const v of [...KINDS.flatMap((k) => [1, 2, 3].map((n) => `${k}${n}`)), 'coppa']) {
    const mesh = new THREE.InstancedMesh(d.shape(v), mat, KEEP);
    mesh.name = `cocci ${v}`;
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    // spessi mezzo centimetro: la loro ombra non si vede
    mesh.userData.backdrop = true;
    d.scene.add(mesh);
    pool.set(v, { mesh, bits: [] });
  }

  // ---- le strisciate: un solo disegno, i pezzi più vecchi si riusano
  const pos = new Float32Array(MARKS * 12);
  const nor = new Float32Array(MARKS * 12);
  for (let i = 1; i < nor.length; i += 3) nor[i] = 1;
  const index = new Uint16Array(MARKS * 6);
  for (let i = 0; i < MARKS; i++)
    index.set(
      [0, 2, 1, 1, 2, 3].map((k) => i * 4 + k),
      i * 6,
    );
  const geo = new THREE.BufferGeometry();
  const posA = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posA);
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.setDrawRange(0, 0);
  const rubber = clayDecal({ color: [0.07, 0.07, 0.08], opacity: 0.6 });
  rubber.side = THREE.DoubleSide;
  const marks = new THREE.Mesh(geo, rubber);
  marks.name = 'strisciate';
  marks.frustumCulled = false;
  marks.userData.backdrop = true;
  marks.renderOrder = 1;
  marks.visible = false;
  d.scene.add(marks);
  let next = 0;
  let used = 0;
  /** per ogni ruota l'ultimo punto, coi suoi due bordi */
  const wheels = new Map<string, { at: THREE.Vector3; t: number; edge: number[] | null }>();

  /** cofani che fumano ancora: quanto resta (s) e quanto forte */
  const steaming = new Map<string, { left: number; k: number; next: number }>();
  let clock = 0;
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const m = new THREE.Matrix4();

  const toss = (kind: Kind, from: Hit) => {
    const v = kind === 'coppa' ? 'coppa' : `${kind}${1 + Math.floor(Math.random() * 3)}`;
    const { bits } = pool.get(v)!;
    if (bits.length >= KEEP) bits.shift();
    const power = 1 + from.strength * 0.22;
    bits.push({
      at: from.at.clone().add(new THREE.Vector3(rand(-0.4, 0.4), rand(-0.1, 0.3), rand(-0.4, 0.4))),
      // rimbalzano indietro da quello che si è preso, e un po' vanno avanti con lo slancio
      vel: new THREE.Vector3(rand(-1, 1), rand(0.8, 2), rand(-1, 1))
        .multiplyScalar(power)
        .addScaledVector(from.out, -rand(0.3, 1.2) * power)
        .addScaledVector(from.vel, 0.18),
      rot: new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6)),
      spin: new THREE.Vector3(rand(-14, 14), rand(-9, 9), rand(-14, 14)),
      t: 0,
      size: rand(0.9, 1.5),
      still: false,
    });
  };

  return {
    /** una botta: cocci, polvere, e se è forte il cofano fuma */
    hit(id: string, h: Hit) {
      const k = Math.min(1, (h.strength - 3) / 11);
      const n = Math.round((quality().grain ? 7 : 4) + k * 14);
      const from: Kind[] =
        h.side === 'davanti'
          ? ['faro', 'faro', 'freccia', 'scaglia']
          : h.side === 'dietro'
            ? ['stop', 'stop', 'freccia', 'scaglia']
            : ['scaglia', 'scaglia', 'scaglia', 'freccia'];
      for (let i = 0; i < n; i++) toss(from[i % from.length]!, h);
      if (k > 0.35 && Math.random() < 0.7) toss('coppa', h);
      for (let i = 0; i < 3 + k * 5; i++)
        d.smoke.puff(p.copy(h.at).setY(h.at.y + rand(-0.2, 0.3)), {
          from: 0.25,
          to: 0.9 + 0.9 * k,
          life: rand(0.7, 1.4),
          vel: new THREE.Vector3(rand(-1.4, 1.4), rand(0.2, 1.2), rand(-1.4, 1.4)).addScaledVector(
            h.out,
            -1.2,
          ),
          color: DIRT,
          thick: 0.55,
          lift: -0.1,
          drag: 2.6,
        });
      if (h.side === 'davanti' && k > 0.3) steaming.set(id, { left: 5 + 9 * k, k, next: 0 });
    },
    /** il vapore del radiatore esce dal cofano per un po'; `bonnet`: dove sta il cofano adesso */
    steam(id: string, dt: number, bonnet: () => THREE.Vector3) {
      const st = steaming.get(id);
      if (!st) return;
      st.left -= dt;
      if (st.left <= 0) return void steaming.delete(id);
      if ((st.next -= dt) > 0) return;
      const k = st.k * Math.min(1, st.left / 4);
      st.next = 0.22 - 0.12 * k;
      d.smoke.puff(bonnet(), {
        from: 0.2,
        to: 0.8 + 0.8 * k,
        life: rand(1.1, 1.9),
        vel: new THREE.Vector3(rand(-0.4, 0.4), rand(0.9, 1.5), rand(-0.4, 0.4)),
        color: STEAM,
        thick: 0.3 + 0.35 * k,
        lift: 0.5,
        drag: 1.6,
      });
    },
    /** una ruota che striscia in `at` (a ogni fotogramma): dal punto di prima fin qui resta il nero */
    mark(key: string, at: THREE.Vector3) {
      const w = wheels.get(key);
      const y = d.heightAt(at.x, at.z) + d.lift(at.x, at.z) + 0.012;
      if (!w || clock - w.t > 0.25 || w.at.distanceTo(p.set(at.x, y, at.z)) > REACH) {
        wheels.set(key, { at: new THREE.Vector3(at.x, y, at.z), t: clock, edge: null });
        return;
      }
      w.t = clock;
      const [dx, dz] = [at.x - w.at.x, at.z - w.at.z];
      const l = Math.hypot(dx, dz);
      if (l < 0.18) return;
      const [sx, sz] = [(-dz / l) * (WIDE / 2), (dx / l) * (WIDE / 2)];
      const edge = [at.x + sx, y, at.z + sz, at.x - sx, y, at.z - sz];
      const old = w.edge ?? [w.at.x + sx, w.at.y, w.at.z + sz, w.at.x - sx, w.at.y, w.at.z - sz];
      pos.set([...old, ...edge], next * 12);
      next = (next + 1) % MARKS;
      used = Math.min(MARKS, used + 1);
      w.edge = edge;
      w.at.set(at.x, y, at.z);
      geo.setDrawRange(0, used * 6);
      posA.needsUpdate = true;
      marks.visible = true;
    },
    /** qualcosa entra in acqua o ci corre dentro (k: 0,2 un passo, 1 un mezzo in corsa); `y`: il pelo dell'acqua */
    splash(x: number, y: number, z: number, k: number, vel?: THREE.Vector3) {
      const n = Math.round(4 + 14 * k);
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2);
        const out = rand(0.6, 1.4) * (0.6 + 1.7 * k);
        const v = new THREE.Vector3(
          Math.cos(a) * out,
          rand(1.6, 3.2) * (0.6 + k),
          Math.sin(a) * out,
        );
        if (vel) v.addScaledVector(vel, 0.35);
        d.smoke.puff(p.set(x + Math.cos(a) * 0.2 * k, y + 0.05, z + Math.sin(a) * 0.2 * k), {
          from: 0.07 + 0.07 * k,
          to: 0.14 + 0.22 * k,
          life: rand(0.45, 0.85) * (0.8 + 0.5 * k),
          vel: v,
          color: WATER,
          thick: 0.85,
          whole: 0.9,
          lift: -8,
          drag: 0.5,
        });
      }
      // la schiuma che si allarga sul pelo
      d.smoke.puff(p.set(x, y + 0.03, z), {
        from: 0.3 + 0.3 * k,
        to: 1 + 1.8 * k,
        life: 0.9 + 0.5 * k,
        vel: new THREE.Vector3(),
        color: WATER,
        thick: 0.4,
        lift: 0,
        floor: y,
        flat: 0.12,
      });
    },
    update(dt: number) {
      clock += dt;
      for (const { mesh, bits } of pool.values()) {
        for (let i = bits.length - 1; i >= 0; i--) if ((bits[i]!.t += dt) > STAY) bits.splice(i, 1);
        if (!bits.length) {
          mesh.visible = false;
          mesh.count = 0;
          continue;
        }
        bits.forEach((b, i) => {
          if (!b.still) {
            b.vel.y -= 9.8 * dt;
            b.at.addScaledVector(b.vel, dt);
            b.rot.x += b.spin.x * dt;
            b.rot.y += b.spin.y * dt;
            b.rot.z += b.spin.z * dt;
            const floor = d.heightAt(b.at.x, b.at.z) + d.lift(b.at.x, b.at.z) + 0.02;
            if (b.at.y < floor) {
              b.at.y = floor;
              if (Math.abs(b.vel.y) < 1.1) {
                // posato di piatto
                b.still = true;
                b.rot.set(0, b.rot.y, b.rot.z % Math.PI > Math.PI / 2 ? Math.PI : 0);
              } else {
                b.vel.set(b.vel.x * 0.55, -b.vel.y * 0.32, b.vel.z * 0.55);
                b.spin.multiplyScalar(0.6);
              }
            }
          }
          // gli ultimi secondi rimpicciolisce, invece di sparire di colpo
          s.setScalar(b.size * Math.min(1, (STAY - b.t) / 2));
          mesh.setMatrixAt(i, m.compose(b.at, q.setFromEuler(b.rot), s));
        });
        mesh.count = bits.length;
        mesh.visible = true;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    /** notte nuova: strada pulita */
    clear() {
      for (const o of pool.values()) o.bits.length = 0;
      wheels.clear();
      steaming.clear();
      next = used = 0;
      geo.setDrawRange(0, 0);
      marks.visible = false;
    },
    /** per le prove */
    debug: () => ({
      bits: [...pool.values()].reduce((a, o) => a + o.bits.length, 0),
      marks: used,
      steaming: steaming.size,
    }),
  };
}

export type Wreck = ReturnType<typeof createWreck>;
