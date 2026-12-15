import * as THREE from 'three';
import { bodyKey, bodyOfKey, buildingOf, hashSeed, mulberry32 } from '@game/shared';
import { assetMesh } from '../assets';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import type { ApartmentInfo } from '../world/apartments/apartment';
import type { Physics } from '../world/physics';

// Le culle delle case (le mette world/apartments/furnish.ts nelle camere): non sono cotte nella casa ma disegnate a
// parte, come gli acquari, perché ognuno dei tre bambini dentro si può prendere in braccio (chiunque, con R) e
// lanciare (solo il Forte). Il bambino preso diventa un ragdoll piccolo; la culla si ridisegna senza di lui (k.n
// dell'asset `culla`: i bambini che mancano, un bit per uno). Chi manca lo dice il server (`world.bodies`,
// chiavi `neonato:<casa>.<n>`): restano fuori per tutta la notte, e la notte dopo sono di nuovo tutti nella culla.

/** i bambini in una culla, e dove sta ognuno (davanti = +x, come l'asset) */
const BABIES = 3;
const babyAt = (i: number) => new THREE.Vector3(0, 0.95, -0.25 + i * 0.26);
/** quanto è piccolo il ragdoll del bambino della culla, rispetto a uno che cammina */
const BABY_SCALE = 0.5;

export type Cribs = ReturnType<typeof createCribs>;

export function createCribs(
  scene: THREE.Scene,
  phys: Physics,
  apartments: ApartmentInfo[],
  isOpen: (building: number) => boolean,
) {
  const UP = new THREE.Vector3(0, 1, 0);
  const list = apartments.flatMap((apt) =>
    apt.cribs.map((at, c) => ({
      apt: apt.id,
      c,
      at,
      /** i bambini che mancano: un bit per uno */
      gone: 0,
      obj: null as THREE.Group | null,
    })),
  );
  type Crib = (typeof list)[number];
  const keyOf = (t: Crib, i: number) => bodyKey('neonato', `${t.apt}.${t.c * BABIES + i}`);
  const find = (key: string) => {
    const { kind, id } = bodyOfKey(key);
    const m = kind === 'neonato' ? /^(.+)\.(\d+)$/.exec(id) : null;
    if (!m) return null;
    const n = Number(m[2]);
    const t = list.find((x) => x.apt === m[1] && x.c === Math.floor(n / BABIES));
    return t ? { t, i: n % BABIES } : null;
  };
  const worldAt = (t: Crib, i: number) => babyAt(i).applyAxisAngle(UP, t.at.yaw).add(t.at.pos);
  const draw = (t: Crib) => {
    if (t.obj) {
      t.obj.removeFromParent();
      t.obj.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    const g = assetMesh('culla', { ...t.at.opts, n: t.gone }).group;
    g.position.copy(t.at.pos);
    g.rotation.y = t.at.yaw;
    g.visible = isOpen(buildingOf(t.apt));
    scene.add(g);
    t.obj = g;
  };
  for (const t of list) draw(t);
  /** i bambini fuori dalla culla */
  const out = new Map<string, Ragdoll>();

  return {
    /** quelli ancora nella culla, nelle case aperte: chiave e dove guardare */
    liftable: () =>
      list.flatMap((t) =>
        t.obj?.visible
          ? Array.from({ length: BABIES }, (_, i) => i)
              .filter((i) => !(t.gone & (1 << i)))
              .map((i) => ({ key: keyOf(t, i), pos: worldAt(t, i) }))
          : [],
      ),
    rag: (key: string) => out.get(key) ?? null,
    /** esce dalla culla (se non è già fuori): il ragdoll piccolo, uguale per tutti */
    take(key: string, push: (at: THREE.Vector3) => THREE.Vector3) {
      const was = out.get(key);
      if (was) return was;
      const f = find(key);
      if (!f) return null;
      f.t.gone |= 1 << f.i;
      draw(f.t);
      // un po' sopra la culla: dentro il suo collisore schizzerebbe via
      const feet = worldAt(f.t, f.i).setY(f.t.at.pos.y + 1);
      const rnd = mulberry32(hashSeed(7, key));
      const rag = createRagdoll(
        phys,
        scene,
        feet,
        f.t.at.yaw,
        { person: 'bimbo', rnd, scale: BABY_SCALE },
        push(feet),
      );
      out.set(key, rag);
      return rag;
    },
    update(dt: number) {
      for (const r of out.values()) r.update(dt);
    },
    /** nuova sessione (giorno o notte): tutti di nuovo nella culla; chi è fuori lo dice poi il server */
    reset() {
      for (const r of out.values()) r.dispose();
      out.clear();
      for (const t of list)
        if (t.gone) {
          t.gone = 0;
          draw(t);
        }
    },
    /** sono cambiati i palazzi aperti */
    syncOpen() {
      for (const t of list) if (t.obj) t.obj.visible = isOpen(buildingOf(t.apt));
    },
    /** per le prove */
    debug: () => list.map((t) => ({ apt: t.apt, c: t.c, gone: t.gone, pos: t.at.pos.toArray() })),
  };
}
