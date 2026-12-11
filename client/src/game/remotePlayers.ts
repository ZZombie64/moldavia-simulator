import * as THREE from 'three';
import type { ItemKind, PlayerState } from '@game/shared';
import { makeItemModel } from './itemModels';
import { makePuppet } from './puppet';

const STEP = 1 / 12; // i pupazzi si muovono a passo uno, come lo stop-motion

interface Puppet {
  obj: THREE.Group;
  body: THREE.Group;
  target: THREE.Vector3;
  yaw: number;
  role: string | null;
  carry: ItemKind | null;
  carryObj: THREE.Object3D | null;
  phase: number;
}

/** Gli altri giocatori come pupazzi di plastilina, con il colore della tuta del loro ruolo. */
export function createRemotePlayers(scene: THREE.Scene, selfId: string) {
  const puppets = new Map<string, Puppet>();
  let acc = 0;

  const setCarry = (e: Puppet, kind: ItemKind | null) => {
    if (e.carry === kind) return;
    if (e.carryObj) e.body.remove(e.carryObj);
    e.carry = kind;
    e.carryObj = null;
    if (!kind) return;
    const m = makeItemModel(kind);
    m.position.set(0, 0.75, -0.45);
    e.body.add(m);
    e.carryObj = m;
  };

  return {
    apply(players: PlayerState[]) {
      const seen = new Set<string>();
      for (const p of players) {
        if (p.id === selfId || p.pos[1] < -50) continue;
        seen.add(p.id);
        let e = puppets.get(p.id);
        if (e && e.role !== p.role) {
          scene.remove(e.obj);
          e = undefined;
        }
        if (!e) {
          const obj = new THREE.Group();
          const body = makePuppet(p.role);
          obj.add(body);
          obj.position.set(...p.pos);
          scene.add(obj);
          e = {
            obj,
            body,
            target: new THREE.Vector3(),
            yaw: 0,
            role: p.role,
            carry: null,
            carryObj: null,
            phase: 0,
          };
          puppets.set(p.id, e);
        }
        e.target.set(...p.pos);
        e.yaw = p.yaw;
        setCarry(e, p.carry);
      }
      for (const [id, e] of puppets) {
        if (seen.has(id)) continue;
        scene.remove(e.obj);
        puppets.delete(id);
      }
    },
    update(dt: number) {
      acc += dt;
      if (acc < STEP) return;
      acc %= STEP;
      for (const e of puppets.values()) {
        const moving = e.obj.position.distanceToSquared(e.target) > 0.0004;
        e.obj.position.lerp(e.target, 0.6);
        e.obj.rotation.y = e.yaw;
        // camminata a scatti: ondeggia e saltella
        e.phase += moving ? 1 : 0;
        e.body.rotation.z = moving ? Math.sin(e.phase * 1.6) * 0.09 : 0;
        e.body.position.y = moving ? Math.abs(Math.sin(e.phase * 1.6)) * 0.06 : 0;
      }
    },
    get count() {
      return puppets.size;
    },
    positions() {
      return [...puppets.values()].map((e) => e.obj.position);
    },
    dispose() {
      for (const e of puppets.values()) scene.remove(e.obj);
      puppets.clear();
    },
  };
}
