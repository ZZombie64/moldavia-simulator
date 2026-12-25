import * as THREE from 'three';
import { clayMaterial } from './clay';
import type { PointLight } from './lights';

// Notte d'estate: falene che girano attorno ai lampioni al sodio e lucciole nei cortili.
// Istanze di plastilina: un solo disegno per tipo. Le falene le illumina la lampada, le lucciole fanno luce loro.

const MOTHS_PER_LAMP = 5;
const LAMPS = 6;
const FIREFLIES = 40;

export function createCritters(
  scene: THREE.Scene,
  lights: PointLight[],
  inBuilding: (x: number, z: number) => boolean,
  /** spenta: negozio chiuso, corrente staccata */
  isDark: (l: PointLight) => boolean,
) {
  // fuori attorno ai lampioni; in casa al massimo una, attorno a una lampadina accesa lì vicino
  const inside = (l: PointLight) => inBuilding(l.pos.x, l.pos.z);
  // (i lampioni di strada arrivano a 22 metri, quelli dei cortili a 12: insegne e fari sui muri no)
  const lamps = lights.filter((l) => (l.range === 22 || l.range === 12) && !inside(l));
  const bulbs = lights.filter((l) => inside(l));
  // due ali storte attaccate al corpo (naso, coda, punta avanti, punta dietro): sbattono piegandosi in su
  const [nose, tail] = [
    [0, 0, 0.013],
    [0, 0, -0.016],
  ];
  const [fore, hind] = [
    [0.028, 0.006, 0.018],
    [0.021, 0.004, -0.015],
  ];
  const left = (v: number[]) => [-v[0]!, v[1]!, v[2]!];
  const mothGeo = new THREE.BufferGeometry();
  mothGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        nose,
        fore,
        hind,
        nose,
        hind,
        tail,
        nose,
        left(hind),
        left(fore),
        nose,
        tail,
        left(hind),
      ].flat(),
      3,
    ),
  );
  mothGeo.computeVertexNormals();
  const mothMat = clayMaterial({ color: [0.62, 0.53, 0.4], amp: 0, freq: 1 });
  mothMat.side = THREE.DoubleSide;
  const moths = new THREE.InstancedMesh(mothGeo, mothMat, MOTHS_PER_LAMP * LAMPS + 1);
  moths.userData.backdrop = true;
  const flyGeo = new THREE.SphereGeometry(0.03, 6, 4);
  const flies = new THREE.InstancedMesh(
    flyGeo,
    clayMaterial({ color: [0.75, 1, 0.35], unlit: true, amp: 0, freq: 1 }),
    FIREFLIES,
  );
  moths.frustumCulled = false;
  flies.frustumCulled = false;
  scene.add(moths, flies);

  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const turn = new THREE.Euler();
  const near: PointLight[] = [];
  const fly = Array.from({ length: FIREFLIES }, () => ({
    base: new THREE.Vector3(0, -100, 0),
    phase: Math.random() * 10,
  }));

  return {
    /** solo di notte */
    set visible(on: boolean) {
      moths.visible = on;
      flies.visible = on;
    },
    update(t: number, cam: THREE.Vector3) {
      // le falene: solo attorno ai lampioni più vicini
      near.length = 0;
      near.push(
        ...lamps
          .sort((a, b) => a.pos.distanceToSquared(cam) - b.pos.distanceToSquared(cam))
          .slice(0, LAMPS),
      );
      let i = 0;
      /** la falena numero k attorno a una lampada: gira storta, sbanda, ogni tanto sbatte contro il vetro */
      const moth = (l: PointLight, k: number, wide: number) => {
        const a = t * (2.1 + k * 0.33) + k * 2.1 + Math.sin(t * 5.3 + k * 4) * 0.5;
        const r = wide * (1 + 0.65 * Math.sin(t * 1.7 + k) + 0.18 * Math.sin(t * 11 + k * 7));
        p.set(
          l.pos.x + Math.cos(a) * r,
          l.pos.y - 0.05 + (Math.sin(a * 1.3 + k) * 0.7 + Math.sin(t * 8.7 + k * 3) * 0.12) * wide,
          l.pos.z + Math.sin(a) * r,
        );
        q.setFromEuler(turn.set(Math.sin(t * 3 + k) * 0.6, -a, Math.sin(t * 4.1 + k * 2) * 0.5));
        // quattro battiti e mezzo al secondo: aperte, poi quasi chiuse sopra la schiena
        const open = 0.2 + 0.8 * Math.abs(Math.sin(t * 14 + k * 1.9));
        moths.setMatrixAt(i++, m.compose(p, q, s.set(open, 1 + (1 - open) * 4, 1)));
      };
      for (const l of near) for (let k = 0; k < MOTHS_PER_LAMP; k++) moth(l, k, 0.4);
      let bulb: PointLight | null = null;
      for (const l of bulbs) {
        const up = l.pos.y - cam.y;
        // la lampadina al soffitto della stanza dove si è: non il televisore, non il piano di sopra
        if (up < 0.1 || up > 2 || l.col.x < 0.2 || l.pos.distanceTo(cam) > 4 || isDark(l)) continue;
        if (!bulb || l.pos.distanceToSquared(cam) < bulb.pos.distanceToSquared(cam)) bulb = l;
      }
      if (bulb) moth(bulb, 3, 0.22);
      for (; i < moths.count; i++) moths.setMatrixAt(i, m.makeTranslation(0, -100, 0));
      moths.instanceMatrix.needsUpdate = true;

      // lucciole: nascono vicino a chi guarda, vagano, si accendono e spengono
      fly.forEach((f, j) => {
        if (f.base.distanceToSquared(cam) > 30 * 30 || Math.random() < 0.0008) {
          f.base.set(
            cam.x + (Math.random() - 0.5) * 50,
            0.4 + Math.random() * 1.6,
            cam.z + (Math.random() - 0.5) * 50,
          );
          if (inBuilding(f.base.x, f.base.z)) f.base.y = -100; // niente lucciole in casa
        }
        const blink = Math.max(0, Math.sin(t * 1.3 + f.phase * 3)) ** 6;
        p.set(
          f.base.x + Math.sin(t * 0.4 + f.phase) * 1.2,
          f.base.y + Math.sin(t * 0.7 + f.phase * 2) * 0.3,
          f.base.z + Math.cos(t * 0.33 + f.phase) * 1.2,
        );
        m.compose(p, q.identity(), s.setScalar(blink < 0.05 ? 0.0001 : blink));
        flies.setMatrixAt(j, m);
      });
      flies.instanceMatrix.needsUpdate = true;
    },
  };
}
