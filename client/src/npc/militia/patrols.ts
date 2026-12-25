import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { wrapAngle } from '@game/shared';
import { assetMesh } from '../../assets';
import type { ShotTarget } from '../../combat/shooting';
import type { PointLight } from '../../render/lights';
import { type MilitiaDeps, TYRE, UP } from './kit';
import type { Squad } from './squad';

/** le macchine della milizia in giro, come si vedono qui: il traffico (npc/life.ts) le fa passare */
export const PATROLS = new Set<{ pos: THREE.Vector3; yaw: number; speed: number }>();

export function makeCar() {
  // l'asset ha il muso su +x; qui la macchina era lunga lungo z: lo giro dentro un gruppo
  const m = assetMesh('fuoristrada-milizia');
  m.group.rotation.y = Math.PI / 2;
  const g = new THREE.Group();
  g.add(m.group);
  return { g, lampA: m.tags.lampA!, lampB: m.tags.lampB! };
}

/** Le volanti come si vedono: carrozzeria, corpo che ferma, lampeggianti, gomme a cui sparare. */
export function createPatrols(d: MilitiaDeps, squad: Squad) {
  const { st } = squad;
  const { scene, phys, nav } = d;

  const cars = new Map<
    string,
    {
      obj: THREE.Group;
      lampA: THREE.Object3D;
      lampB: THREE.Object3D;
      light: PointLight;
      /** corpo cinematico: la macchina della banda ci sbatte contro */
      body: RAPIER.RigidBody;
      yaw: number;
      /** dove deve stare (dalla simulazione o dagli snapshot) */
      to: THREE.Vector3;
      toYaw: number;
      sirenIn: number;
      patrol: { pos: THREE.Vector3; yaw: number; speed: number };
    }
  >();

  const lights: PointLight[] = [];

  /** la macchina di un equipaggio sta qui: la crea se non c'è */
  function placeCar(id: string, at: THREE.Vector3, yaw: number) {
    const old = cars.get(id);
    if (old) {
      old.to.copy(at);
      old.toYaw = yaw;
      return;
    }
    const c = makeCar();
    c.g.position.copy(at);
    c.g.rotation.y = yaw;
    c.g.userData.vehicle = true;
    scene.add(c.g);
    const body = phys.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(at.x, at.y + 0.8, at.z)
        .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }),
    );
    phys.world.createCollider(RAPIER.ColliderDesc.cuboid(1.0, 0.75, 2.2), body);
    const light: PointLight = {
      pos: at.clone().setY(2.3),
      col: new THREE.Vector3(0.3, 0.5, 1.6),
      range: 14,
    };
    lights.push(light);
    const patrol = { pos: c.g.position, yaw, speed: 0 };
    cars.set(id, {
      obj: c.g,
      lampA: c.lampA,
      lampB: c.lampB,
      light,
      body,
      yaw,
      to: at.clone(),
      toYaw: yaw,
      sirenIn: 0,
      patrol,
    });
    PATROLS.add(patrol);
  }

  function removeCar(id: string) {
    const c = cars.get(id);
    if (!c) return;
    scene.remove(c.obj);
    PATROLS.delete(c.patrol);
    phys.world.removeRigidBody(c.body);
    lights.splice(lights.indexOf(c.light), 1);
    cars.delete(id);
  }

  /** le gomme delle volanti */
  const tyres = () =>
    [...cars.entries()].map(([id, c]): ShotTarget => {
      const at = (side: number, along: number) =>
        new THREE.Vector3(side, 0.38, along).applyAxisAngle(UP, c.yaw).add(c.obj.position);
      return {
        hit: { who: 'cop', id: id + TYRE },
        parts: [-1.35, 1.35].flatMap((z) =>
          [-0.95, 0.95].map((x) => ({ a: at(x, z), b: at(x * 0.85, z), r: 0.4 })),
        ),
        // la carrozzeria ferma il raggio appena prima della ruota
        slack: 0.6,
      };
    });

  /** dove vanno le macchine, un po' per volta (gli spostamenti arrivano a scatti dalla rete) */
  function rollCars(dt: number) {
    for (const c of cars.values()) {
      const k = d.isHost() ? 1 : Math.min(1, dt * 8);
      const [x, z] = [c.obj.position.x, c.obj.position.z];
      c.obj.position.lerp(c.to, k);
      c.yaw += wrapAngle(c.toYaw - c.yaw) * k;
      // quanto va, smussato: gli spostamenti arrivano a scatti dalla rete
      const v = Math.hypot(c.obj.position.x - x, c.obj.position.z - z) / Math.max(dt, 1e-3);
      c.patrol.speed += (Math.min(v, 25) - c.patrol.speed) * Math.min(1, dt * 6);
      c.patrol.yaw = c.yaw;
      // il muso segue la pendenza (la macchina guarda verso -z)
      const hAt = (f: number) =>
        nav.heightAt(
          c.obj.position.x - Math.sin(c.yaw) * f,
          c.obj.position.z - Math.cos(c.yaw) * f,
        );
      c.obj.rotation.set(Math.atan2(hAt(1.4) - hAt(-1.4), 2.8), c.yaw, 0, 'YXZ');
    }
  }

  /** lampeggianti, e il corpo che ferma la macchina della banda segue quello che si vede */
  function flash() {
    const on = Math.floor(st.clock * 3) % 2 === 0;
    for (const c of cars.values()) {
      // il corpo che ferma la macchina della banda segue quello che si vede
      c.body.setNextKinematicTranslation({
        x: c.obj.position.x,
        y: c.obj.position.y + 0.8,
        z: c.obj.position.z,
      });
      c.body.setNextKinematicRotation({
        x: 0,
        y: Math.sin(c.yaw / 2),
        z: 0,
        w: Math.cos(c.yaw / 2),
      });
      c.light.pos.set(c.obj.position.x, 2.3, c.obj.position.z);
      c.lampA.visible = on;
      c.lampB.visible = !on;
      c.light.col.set(on ? 0.3 : 0.1, on ? 0.5 : 0.2, on ? 1.8 : 0.6);
    }
  }

  return { removeCar, placeCar, lights, cars, rollCars, flash, tyres };
}

export type Patrols = ReturnType<typeof createPatrols>;
