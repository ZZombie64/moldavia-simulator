import * as THREE from 'three';
import { type HeistState, type Vec3, bankWorld, freshHeist } from '@game/shared';
import { sfx } from '../../audio/sfx';
import type { Ragdoll } from '../../characters/ragdoll';
import { createFeel } from '../feel';
import { type BankInterior, buildInterior } from '../interior';
import type { BankDeps, BankJob, BankMe, Man } from './kit';

/** Quello che c’è in banca adesso: il colpo, l’interno, le guardie in piedi e a terra, i sacchi, la roba caduta. */
export function createStage(d: BankDeps) {
  const st = {
    /** il colpo com'è adesso, dal server */
    h: d.state ?? (null as HeistState | null),
    /** l'interno, quando è costruito */
    inside: null as BankInterior | null,
    /** chi gioca qui, com'è in questo fotogramma */
    me: null as BankMe | null,
    /** quello che si può fare adesso guardando lì */
    job: null as BankJob | null,
    /** l'ultimo posto dove mordeva la punta del trapano */
    lastTip: null as ReturnType<BankInterior['drillTip']>,
  };

  const men = new Map<string, Man>();
  const bodies = new Map<string, Ragdoll>();
  const pushes = new Map<string, THREE.Vector3>();
  /** le guardie chiuse nei sacchi */
  const sacks = new Map<string, THREE.Object3D>();
  const floorY = bankWorld({ x: 0, z: 0 })[1];
  /** l'oro caduto a terra, per posizione */
  const dropped = new Map<string, THREE.Object3D>();
  const feel = d.isDay ? null : createFeel();
  const mine = () => (st.h && st.me ? st.h.men[st.me.id] : undefined);

  const day = () => {
    const p = d.prep();
    return p ? freshHeist(p, true) : null;
  };

  const build = () => {
    if (st.inside || !st.h) return;
    st.inside = buildInterior(d.scene, d.phys, st.h.seed);
    st.inside.apply(st.h);
  };

  const clearMen = () => {
    for (const m of men.values()) d.scene.remove(m.mesh.group);
    men.clear();
    for (const b of bodies.values()) b.dispose();
    bodies.clear();
    for (const o of dropped.values()) d.scene.remove(o);
    dropped.clear();
    for (const o of sacks.values()) d.scene.remove(o);
    sacks.clear();
  };

  const drop = () => {
    st.inside?.dispose();
    st.inside = null;
    clearMen();
  };

  const clang = (at: Vec3) => sfx.crash(at, 0.15);

  /** qualcosa che gli cade di mano, da dov'è adesso */
  const letGo = (o: THREE.Object3D, vel: THREE.Vector3) => {
    if (!o.parent) return;
    o.updateWorldMatrix(true, false);
    o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
    o.removeFromParent();
    d.gunfx.toss(o, vel, clang);
  };

  /** su e un po' da una parte */
  const fling = (up: number) => new THREE.Vector3(Math.random() - 0.5, up, Math.random() - 0.5);
  const to = new THREE.Vector3();

  return {
    st,
    drop,
    build,
    bodies,
    feel,
    men,
    to,
    mine,
    pushes,
    day,
    sacks,
    fling,
    clang,
    letGo,
    floorY,
    dropped,
  };
}

export type Stage = ReturnType<typeof createStage>;
