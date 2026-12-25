import * as THREE from 'three';
import { L } from '@game/shared';
import { assetMesh } from '../../assets';
import { sfx } from '../../audio/sfx';
import { ease, type Animate } from './live';

/** quanto dura una manciata di mangime (s) */
const FEED = 14;
const SURFACE = 1.14;
const FISH = ['rosso', 'rosso', 'scalare', 'neon', 'neon', 'neon', 'neon', 'neon', 'scalare'];
const add = (parent: THREE.Object3D, id: string, variant: string) => {
  const m = assetMesh(id, { variant });
  parent.add(m.group);
  return m;
};

/** L'acquario: i pesci girano ognuno per la sua strada, e quando qualcuno dà da mangiare salgono tutti. */
export const aquarium: Animate = ({ group, tags }) => {
  const fish = FISH.map((v) => add(group, 'pesce-acquario', v));
  const bubbles = Array.from({ length: 12 }, () => add(group, 'bollicina', 'aria').group);
  const flakes = Array.from({ length: 14 }, () => add(group, 'bollicina', 'mangime').group);
  const weeds = Object.entries(tags).filter(([id]) => id.startsWith('alga'));
  let food = 0;
  const here = new THREE.Vector3();
  const soon = new THREE.Vector3();
  const meal = new THREE.Vector3();
  /** la strada del pesce i: giri lenti che non tornano mai uguali; i neon stanno in branco */
  const swim = (i: number, t: number, out: THREE.Vector3) => {
    const school = FISH[i] === 'neon';
    const p = school ? 2 : i * 2.4;
    const w = school ? 0.42 : 0.2 + (i % 3) * 0.05;
    out.set(
      Math.sin(t * w * 1.7 + p) * 0.07 + 0.045,
      0.94 + Math.sin(t * w * 0.63 + p * 1.3) * 0.12,
      Math.sin(t * w + p) * 0.29,
    );
    if (school)
      out.add({
        x: Math.sin(i * 2.1 + t * 0.9) * 0.022,
        y: Math.cos(i * 1.7 + t * 0.7) * 0.04,
        z: Math.sin(i * 1.3 + t * 0.5) * 0.06,
      });
    // tutti in cima dove cade il mangime, a spintoni
    const k = ease(Math.min((FEED - food) / 1.6, food / 2.5)) * (food > 0 ? 1 : 0);
    meal.set(
      0.04 + Math.sin(t * 2.3 + i * 1.9) * 0.05,
      SURFACE - 0.05 - Math.abs(Math.sin(t * 1.9 + i)) * 0.06,
      0.05 + Math.sin(t * 1.4 + i * 0.9) * 0.16,
    );
    return out.lerp(meal, k);
  };
  return {
    look: [0.19, 0.95, 0],
    prompt: () =>
      food > 0
        ? L('I pesci mangiano', 'The fish are eating', 'Los peces comen')
        : L('E · dai da mangiare ai pesci', 'E · feed the fish', 'E · da de comer a los peces'),
    update(t, dt) {
      food = Math.max(0, food - dt);
      fish.forEach(({ group: g, tags: parts }, i) => {
        g.scale.setScalar(FISH[i] === 'rosso' ? 1.35 : FISH[i] === 'neon' ? 1.5 : 1.25);
        swim(i, t, here);
        swim(i, t + 0.08, soon).sub(here);
        g.position.copy(here);
        const fast = soon.length() / 0.08;
        g.rotation.set(0, Math.atan2(-soon.z, soon.x), 0);
        // il muso segue la strada, ma un pesce non nuota in verticale
        g.rotateZ(Math.max(-0.5, Math.min(0.5, Math.atan2(soon.y, Math.hypot(soon.x, soon.z)))));
        parts['coda']!.rotation.y = Math.sin(t * (7 + Math.min(9, fast * 30)) + i) * 0.5;
      });
      bubbles.forEach((b, i) => {
        const k = (t * (0.3 + (i % 4) * 0.03) + i / 12) % 1;
        // due colonnine: il filtro in fondo e il tetto del condominio
        const [x, y, z] = i % 3 ? [-0.1, 0.72, -0.24] : [-0.05, 0.99, 0.2];
        b.position.set(
          x + Math.sin(k * 14 + i) * 0.008,
          y + (SURFACE - y) * k,
          z + Math.cos(k * 11 + i) * 0.01,
        );
        b.scale.setScalar(0.45 + 0.65 * k);
      });
      const age = FEED - food;
      flakes.forEach((f, i) => {
        const left = food > 0 ? 1 - (age - 2 - i * 0.7) / 1.2 : 0;
        f.visible = left > 0;
        if (!f.visible) return;
        f.position.set(
          0.04 + Math.sin(i * 2.7) * 0.07,
          SURFACE - Math.min(0.13, age * 0.011 * (1 + (i % 3) * 0.4)),
          0.05 + Math.sin(i * 1.9 + age * 0.15) * 0.2,
        );
        f.rotation.set(age + i, i, 0);
        f.scale.setScalar(Math.min(1, left));
      });
      weeds.forEach(([, w], i) => {
        w.rotation.x = Math.sin(t * 0.8 + i * 1.7) * 0.09;
        w.rotation.z = Math.sin(t * 0.61 + i) * 0.06;
      });
    },
    used(p) {
      food = FEED;
      sfx.blub(p);
    },
  };
};
