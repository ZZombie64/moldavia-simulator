import * as THREE from 'three';
import { ITEMS, rollApartment, type GangState, upgradeLevel } from '@game/shared';
import { clayMaterial, type RGB } from '../render/clay';
import { StaticBatch } from '../world/batch';
import type { City } from '../world/city';
import type { ApartmentInfo } from '../world/apartment';

// La mappa del quartiere disegnata a mano: la stessa pianta sta sulla lavagna del garage e sulla
// mappa di carta che si tira fuori con M. Pianta fissa (viali, palazzi, garage) e segni che
// cambiano: dove sei, i compagni, le case delle soffiate, la milizia.
// Piano locale XY: x = est, y = nord (−z del mondo); la mappa è larga `size`.

const PAPER: RGB = [0.86, 0.8, 0.62];
const PENCIL: RGB = [0.66, 0.63, 0.56];
const BLOCK: RGB = [0.42, 0.37, 0.3];
const OPEN: RGB = [0.24, 0.2, 0.17];
const RED: RGB = [0.75, 0.15, 0.12];
const BLUE: RGB = [0.15, 0.25, 0.7];

export interface MapMarks {
  self?: { x: number; z: number; yaw: number };
  mates: { x: number; z: number; color: RGB }[];
  cops: { x: number; z: number }[];
  /** appartamenti segnati dalle soffiate */
  tips: THREE.Vector3[];
}

/** Le case più ricche della prossima notte (o di quella in corso): quante ne dice il portinaio. */
export function tipsFor(gang: GangState, lootSeed: number, apartments: ApartmentInfo[]) {
  const n = [1, 3, 5, 8][upgradeLevel(gang, 'soffiate')] ?? 1;
  return apartments
    .map((a) => {
      const roll = rollApartment(lootSeed, a.id);
      const value = roll.items.reduce((s, i) => s + ITEMS[i.kind].value, 0);
      return { apt: a, value, kinds: roll.items.map((i) => i.kind) };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, n);
}

/** «a4-2-L» → «palazzo 4, 3° piano, a sinistra» */
export function aptName(id: string) {
  const [, b, f, s] = /^a(\d+)-(\d+)-([LR])$/.exec(id) ?? [];
  return `palazzo ${b}, ${f === '0' ? 'piano terra' : `${Number(f) + 1}° piano`}, ${s === 'L' ? 'a sinistra' : 'a destra'}`;
}

export function createMapModel(city: City, size: number, opts: { overlay: boolean }) {
  const { plan } = city;
  const k = size / (plan.half * 2);
  const P = (x: number, z: number) => [x * k, -z * k] as const;
  const group = new THREE.Group();
  const depth = opts.overlay ? 0 : 0.003;

  const mat = clayMaterial({ vertexColors: true, amp: 0.0015, freq: 30, unlit: opts.overlay });
  if (opts.overlay) {
    // in mano: sempre leggibile e sopra tutto, niente oscuramento di giorno
    mat.depthTest = false;
    mat.depthWrite = false;
    mat.uniforms.uNight = { value: 1 };
  }
  const batch = new StaticBatch(1e6);
  /** rettangolo piatto sulla carta; `lay` = strato (un filo più sopra per ogni strato) */
  const rect = (x: number, z: number, w: number, d: number, c: RGB, lay: number, rot = 0) => {
    const [u, v] = P(x, z);
    batch.box(u, v, lay * depth, w * k, d * k, depth || 0.001, c, [0, 0, rot]);
  };

  // la carta, con un bordo un po' più scuro
  const [pw] = [size * 1.06];
  batch.box(0, 0, 0, pw + 0.02 * size, pw + 0.02 * size, depth || 0.001, [0.62, 0.55, 0.4]);
  batch.box(0, 0, depth, pw, pw, depth || 0.001, PAPER);
  for (const r of plan.roads) {
    rect(0, r, plan.half * 2, 10, PENCIL, 2);
    rect(r, 0, 10, plan.half * 2, PENCIL, 2);
  }
  for (const b of plan.buildings)
    rect(b.x, b.z, b.w, b.d, b.garage ? [0.6, 0.58, 0.55] : b.open ? OPEN : BLOCK, 3);
  // il garage della banda: un quadrato rosso con la croce
  const base = plan.buildings.find((b) => b.base)!;
  rect(city.baseDoor.out.x, base.z, 12, 12, RED, 4);
  rect(city.baseDoor.out.x, base.z, 8, 8, PAPER, 5);
  rect(city.baseDoor.out.x, base.z, 9, 2, RED, 6, Math.PI / 4);
  rect(city.baseDoor.out.x, base.z, 9, 2, RED, 6, -Math.PI / 4);
  // portoni da cui si entra: un trattino scuro
  for (const s of city.stairwells) rect(s.x, s.z + s.fz + 1.5, 3, 3, [0.2, 0.17, 0.15], 4);
  // il chiosco
  rect(plan.kiosk.x, plan.kiosk.z, 5, 5, [0.25, 0.5, 0.3], 4);
  if (opts.overlay) {
    // pollici che tengono la carta
    const skin: RGB = [0.85, 0.62, 0.5];
    batch.box(-size * 0.47, -size * 0.5, 0.01, size * 0.12, size * 0.08, 0.004, skin);
    batch.box(size * 0.47, -size * 0.5, 0.01, size * 0.12, size * 0.08, 0.004, skin);
  }
  const paper = batch.build(mat);
  group.add(paper);

  // segni che si muovono: un mazzo di piccoli pezzi riusati
  const markMat = clayMaterial({ color: [1, 1, 1], amp: 0.001, freq: 30, unlit: opts.overlay });
  if (opts.overlay) {
    markMat.depthTest = false;
    markMat.depthWrite = false;
    markMat.uniforms.uNight = { value: 1 };
  }
  const markGeo = new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2);
  const arrowGeo = new THREE.ConeGeometry(1, 2.2, 3).rotateZ(0);
  const MAX = 40;
  const marks = new THREE.InstancedMesh(markGeo, markMat, MAX);
  marks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  const arrow = new THREE.Mesh(
    arrowGeo,
    clayMaterial({ color: RED, amp: 0, freq: 1, unlit: opts.overlay }),
  );
  if (opts.overlay) {
    (arrow.material as THREE.ShaderMaterial).depthTest = false;
    (arrow.material as THREE.ShaderMaterial).uniforms.uNight = { value: 1 };
  }
  const mz = 8 * depth + 0.002;
  group.add(marks, arrow);
  const tmp = new THREE.Object3D();
  const col = new THREE.Color();

  if (opts.overlay) {
    // senza depth test conta l'ordine: la carta (primo pezzo) sotto, poi i segni nell'ordine in cui sono stati messi
    paper.children.forEach((o, i) => (o.renderOrder = 1000 + i));
    arrow.renderOrder = 1100;
    marks.renderOrder = 1099;
  }

  return {
    group,
    update(m: MapMarks, t: number) {
      let n = 0;
      const put = (x: number, z: number, r: number, c: RGB) => {
        if (n >= MAX) return;
        const [u, v] = P(x, z);
        tmp.position.set(u, v, mz);
        tmp.rotation.set(0, 0, 0);
        tmp.scale.set(r * k, r * k, 0.002);
        tmp.updateMatrix();
        marks.setMatrixAt(n, tmp.matrix);
        marks.setColorAt(n, col.setRGB(...c));
        n++;
      };
      // le soffiate: cerchiate a penna rossa (un anello: rosso e carta)
      for (const p of m.tips) {
        put(p.x, p.z, 5, RED);
        put(p.x, p.z, 3.4, PAPER);
        put(p.x, p.z, 1.6, RED);
      }
      for (const c of m.cops) put(c.x, c.z, 3 + Math.sin(t * 8) * 0.6, BLUE);
      for (const p of m.mates) put(p.x, p.z, 3.2, p.color);
      marks.count = n;
      marks.instanceMatrix.needsUpdate = true;
      if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
      arrow.visible = !!m.self;
      if (m.self) {
        const [u, v] = P(m.self.x, m.self.z);
        arrow.position.set(u, v, mz + 0.001);
        // la punta del cono indica dove guardi (yaw 0 = nord = +y sulla carta)
        arrow.rotation.set(0, 0, m.self.yaw);
        const s = 4 * k * (1 + Math.sin(t * 6) * 0.15);
        arrow.scale.set(s, s, 0.002);
      }
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    },
  };
}

export type MapModel = ReturnType<typeof createMapModel>;
