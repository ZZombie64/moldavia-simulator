import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

export type Physics = Awaited<ReturnType<typeof createPhysics>>;

const q = new THREE.Quaternion();
const e = new THREE.Euler();
/** lato dei riquadri in cui si raccolgono le scatole ferme (m) */
const CELL = 16;
/** i vetri: chi cammina ci sbatte, sguardi e colpi passano (il gruppo 0x10 non è fra quelli che i raggi vedono) */
export const PANE = 0x0010_ffff;
const THROUGH = 0xffff_ffef;

type BoxArgs = [
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
  rot?: [number, number, number],
];

export async function createPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });

  // chi tocca solo certi corpi (le volanti, npc/militia/carBody.ts): Rapier lo chiede per ogni coppia, e lo fa solo se gli
  // si dà anche la coda degli eventi
  const picky = new Map<number, (body: number) => boolean>();
  const queue = new RAPIER.EventQueue(true);
  const hooks: RAPIER.PhysicsHooks = {
    filterContactPair(c1, c2, b1, b2) {
      const ok = (picky.get(c1)?.(b2) ?? true) && (picky.get(c2)?.(b1) ?? true);
      return ok ? RAPIER.SolverFlags.COMPUTE_IMPULSE : null;
    },
    filterIntersectionPair: () => true,
  };
  const step = world.step.bind(world);
  world.step = () => (picky.size ? step(queue, hooks) : step());

  /** le scatole che non si toccheranno più, da raccogliere con settle */
  let loose: RAPIER.Collider[] = [];
  const box = (...[cx, cy, cz, hx, hy, hz, rot]: BoxArgs) => {
    const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(cx, cy, cz);
    if (rot) {
      q.setFromEuler(e.set(rot[0], rot[1], rot[2]));
      desc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    }
    return world.createCollider(desc);
  };

  return {
    RAPIER,
    world,
    /**
     * Collisore statico a forma di box (centro, mezze dimensioni, rotazione XYZ opzionale). Per quelli da spegnere,
     * togliere o riconoscere dopo; per tutti gli altri c'è `still`
     */
    box,
    /** come box, ma di vetro: ferma chi cammina e non gli sguardi né i colpi */
    pane(...a: BoxArgs) {
      const c = box(...a);
      c.setCollisionGroups(PANE);
      return c;
    },
    /** come box, per muri e mobili che restano lì per sempre */
    still(...a: BoxArgs) {
      loose.push(box(...a));
    },
    /** questo collider tocca solo i corpi che passano `ok` (handle del corpo: i muri non ne hanno); null: via la regola */
    only(c: RAPIER.Collider, ok: ((body: number) => boolean) | null) {
      if (ok) picky.set(c.handle, ok);
      else picky.delete(c.handle);
      c.setActiveHooks(ok ? RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS : 0);
    },
    /**
     * Finita di costruire la città: le scatole di `still` si raccolgono in poche forme composte, una per riquadro.
     * Rapier a ogni passo guarda tutti i pezzi che esistono, anche fermi: 18.000 costavano 2,5 ms a fotogramma, così
     * 0,1, e gli urti sono gli stessi. Dopo, `forEachCollider` non le vede più una per una
     */
    settle() {
      const cells = new Map<string, [RAPIER.Shape[], RAPIER.Vector[], RAPIER.Rotation[]]>();
      for (const c of loose) {
        const t = c.translation();
        const key = `${Math.floor(t.x / CELL)},${Math.floor(t.z / CELL)}`;
        let cell = cells.get(key);
        if (!cell) cells.set(key, (cell = [[], [], []]));
        cell[0].push(c.shape);
        cell[1].push(t);
        cell[2].push(c.rotation());
        world.removeCollider(c, false);
      }
      loose = [];
      for (const c of cells.values()) world.createCollider(RAPIER.ColliderDesc.compound(...c));
    },
    /** true se fra due punti c'è un ostacolo (escluso un margine finale e un collider da ignorare). */
    blocked(
      from: THREE.Vector3,
      to: THREE.Vector3,
      margin = 0.2,
      exclude?: RAPIER.Collider,
      /** collider da ignorare (la propria macchina, la roba trascinata) */
      skip?: (c: RAPIER.Collider) => boolean,
    ) {
      const d = to.clone().sub(from);
      const len = d.length();
      if (len < 1e-3) return false;
      d.divideScalar(len);
      const ray = new RAPIER.Ray(from, d);
      const hit = world.castRay(
        ray,
        len,
        true,
        undefined,
        THROUGH,
        exclude,
        undefined,
        skip ? (c: RAPIER.Collider) => !skip(c) : undefined,
      );
      return !!hit && hit.timeOfImpact < len - margin;
    },
    /** distanza del primo ostacolo lungo dir (normalizzata), o max se non c'è niente */
    ray(from: THREE.Vector3, dir: THREE.Vector3, max: number, exclude?: RAPIER.Collider) {
      const hit = world.castRay(new RAPIER.Ray(from, dir), max, true, undefined, THROUGH, exclude);
      return hit ? hit.timeOfImpact : max;
    },
    /** dove arriva un colpo: punto, verso della superficie, e se è una cosa ferma (muri e mobili; still: solo quelle) */
    rayHit(
      from: THREE.Vector3,
      dir: THREE.Vector3,
      max: number,
      exclude?: RAPIER.Collider,
      still = false,
    ) {
      // muri e mobili non hanno un corpo: per ONLY_FIXED di Rapier non sarebbero fermi
      const fixed = (c: RAPIER.Collider) => !c.parent() || c.parent()!.isFixed();
      const hit = world.castRayAndGetNormal(
        new RAPIER.Ray(from, dir),
        max,
        true,
        undefined,
        THROUGH,
        exclude,
        undefined,
        still ? fixed : undefined,
      );
      if (!hit) return null;
      return {
        point: from.clone().addScaledVector(dir, hit.timeOfImpact),
        normal: new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z),
        fixed: fixed(hit.collider),
      };
    },
  };
}
