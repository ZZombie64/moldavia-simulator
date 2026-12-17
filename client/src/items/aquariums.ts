import * as THREE from 'three';
import { buildingOf } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import type { ApartmentInfo } from '../world/apartments/apartment';

// Gli acquari delle case (al massimo uno per casa, lo mette world/apartments/furnish.ts): non sono cotti nella casa
// ma disegnati a parte, interi o spaccati. Si spaccano con una botta (tenendo E) o con uno sparo; non si guadagna
// niente, si fa solo rumore. Quali sono rotti stanotte lo tiene il server (`world.tanks`, gli id delle case), così
// li vedono uguali tutti, anche chi entra dopo. Il mobiletto sotto resta cotto nella casa, col suo collisore.

/** centro della vasca (davanti = +x): lì si guarda per colpirla, e da lì passa lo sparo */
const GLASS: [number, number, number] = [0, 0.86, 0];
/** quanto vicino alla vasca deve passare un colpo per spaccarla */
const HIT_R = 0.42;

export type Aquariums = ReturnType<typeof createAquariums>;

export function createAquariums(
  scene: THREE.Scene,
  apartments: ApartmentInfo[],
  isOpen: (building: number) => boolean,
) {
  const UP = new THREE.Vector3(0, 1, 0);
  const list = apartments.flatMap((apt) =>
    apt.aquarium
      ? [
          {
            apt: apt.id,
            at: apt.aquarium,
            broken: false,
            obj: null as THREE.Group | null,
            point: new THREE.Vector3(...GLASS)
              .applyAxisAngle(UP, apt.aquarium.yaw)
              .add(apt.aquarium.pos),
          },
        ]
      : [],
  );
  type Tank = (typeof list)[number];
  const draw = (t: Tank) => {
    if (t.obj) {
      t.obj.removeFromParent();
      t.obj.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    const g = assetMesh('acquario', { ...t.at.opts, variant: t.broken ? 'rotto' : 'intero' }).group;
    g.position.copy(t.at.pos);
    g.rotation.y = t.at.yaw;
    g.visible = isOpen(buildingOf(t.apt));
    scene.add(g);
    t.obj = g;
  };
  for (const t of list) draw(t);
  const byApt = new Map(list.map((t) => [t.apt, t]));
  const p = new THREE.Vector3();
  const seg = new THREE.Line3();

  return {
    /** quelli ancora interi delle case aperte, col punto in cui si guarda */
    intact: () => list.filter((t) => !t.broken && t.obj?.visible),
    /** il primo acquario intero che lo sparo da from a to attraversa (null se nessuno) */
    struck(from: THREE.Vector3, to: THREE.Vector3) {
      seg.set(from, to);
      let best: Tank | null = null;
      let bestD = Infinity;
      for (const t of list) {
        if (t.broken || !t.obj?.visible) continue;
        seg.closestPointToPoint(t.point, true, p);
        if (p.distanceTo(t.point) > HIT_R) continue;
        const d = from.distanceTo(p);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
      return best?.apt ?? null;
    },
    /** il server dice che l'acquario della casa è spaccato: vetri, acqua per terra, pesci; torna il punto */
    smash(apt: string, sound = true) {
      const t = byApt.get(apt);
      if (!t || t.broken) return;
      t.broken = true;
      draw(t);
      if (sound) {
        const at: [number, number, number] = [t.point.x, t.point.y, t.point.z];
        sfx.shatter(at, 1);
        sfx.splash(at);
      }
      return t.point;
    },
    /** nuova sessione (giorno o notte): tutti interi, poi spaccati quelli che dice il server */
    reset(broken: string[]) {
      for (const t of list)
        if (t.broken) {
          t.broken = false;
          draw(t);
        }
      for (const apt of broken) this.smash(apt, false);
    },
    /** sono cambiati i palazzi aperti */
    syncOpen() {
      for (const t of list) if (t.obj) t.obj.visible = isOpen(buildingOf(t.apt));
    },
    /** per le prove */
    debug: () => list.map((t) => ({ apt: t.apt, broken: t.broken, point: t.point.toArray() })),
    dispose() {
      for (const t of list) t.obj?.removeFromParent();
      list.length = 0;
    },
  };
}
