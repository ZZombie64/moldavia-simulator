import * as THREE from 'three';
import { assetMesh } from '../../assets';
import { sfx } from '../../audio/sfx';
import { createRagdoll } from '../../characters/ragdoll';
import { createWobble } from '../../characters/wobble';
import { STANDING, type ShotTarget, placed } from '../../combat/shooting';
import type { PointLight } from '../../render/lights';
import { type MilitiaDeps, PARTNER, UP, type Visual, crewOf } from './kit';
import { LINES, pickLine } from './lines';
import type { Patrols } from './patrols';
import type { Squad } from './squad';

/** a terra cade come le persone, con la sua divisa (persona «milite», blender/persona/milite.py) */
export const UNIFORM = { person: 'milite' };

/** Il milite della libreria: guarda verso -z come i pupazzi. */
export const makeOfficer = () => assetMesh('milite');

/** Gli agenti come si vedono: pupazzo o ragdoll, torcia, battute, radio addosso. */
export function createPuppets(d: MilitiaDeps, squad: Squad, patrols: Patrols) {
  const { st } = squad;
  const { lights, cars } = patrols;
  const { scene, phys } = d;

  const visuals = new Map<string, Visual>();

  function visual(id: string): Visual {
    let v = visuals.get(id);
    if (!v) {
      const obj = new THREE.Group();
      const rig = makeOfficer();
      const body = rig.group;
      obj.add(body);
      scene.add(obj);
      const light: PointLight = {
        pos: new THREE.Vector3(),
        col: new THREE.Vector3(1.9, 1.8, 1.55),
        range: 17,
        dir: new THREE.Vector3(0, -0.1, -1),
        cone: 0.8,
      };
      lights.push(light);
      v = {
        obj,
        body,
        jolt: new THREE.Vector3(),
        light,
        target: new THREE.Vector3(),
        yaw: 0,
        wobble: createWobble(rig.tags),
        mode: 'arrive',
        said: null,
        doubt: null,
        spot: null,
        sayT: 0,
        radioIn: 2 + Math.random() * 8,
        rag: null,
        out: false,
        push: null,
        seat: null,
        lost: false,
        bar: 0,
        prey: null,
      };
      visuals.set(id, v);
    }
    return v;
  }

  function dropVisual(id: string) {
    const v = visuals.get(id);
    if (!v) return;
    scene.remove(v.obj);
    v.rag?.dispose();
    lights.splice(lights.indexOf(v.light), 1);
    visuals.delete(id);
  }

  /** il pupazzo dell'agente lascia il posto al ragdoll finché è a terra (tutti i client) */
  function syncDown(v: Visual) {
    if (v.mode === 'down' && !v.rag) {
      const back = new THREE.Vector3(Math.sin(v.yaw), 0, Math.cos(v.yaw)).multiplyScalar(4).setY(3);
      v.rag = createRagdoll(phys, scene, v.obj.position.clone(), v.yaw, UNIFORM, v.push ?? back);
      v.push = null;
      v.obj.visible = false;
      sfx.drop([v.obj.position.x, v.obj.position.y + 1, v.obj.position.z]);
    } else if (v.mode !== 'down' && v.rag) {
      v.rag.dispose();
      v.rag = null;
      v.obj.visible = true;
    }
    v.rag?.update();
  }

  /** i pupazzi: battute, passo uno a 12 fps come tutti, torcia davanti */
  function animate(dt: number) {
    const stepNow = Math.floor(st.clock * 12) !== Math.floor((st.clock - dt) * 12);
    for (const [id, v] of visuals) {
      // le battute: a ogni cambio di stato (su tutti i client, dallo stato che vedono)
      v.sayT -= dt;
      // «Chi è là?»: appena comincia a guardare, non a ogni ombra
      if (v.doubt && v.doubt.n > 0.1 && v.seat === null && v.sayT <= 0) {
        d.say(pickLine('doubt'), v.obj.position);
        v.sayT = 6;
      }
      if (v.mode !== v.said && !(v.seat !== null && v.mode !== 'chase')) {
        const key = v.mode === 'search' && v.said === 'chase' ? 'lost' : v.mode;
        const crew = id.endsWith(PARTNER) ? 'partner' : 'lead';
        if (LINES[key] && v.sayT <= 0 && !(key === 'arrive' && crew === 'partner')) {
          d.say(pickLine(key), v.obj.position);
          v.sayT = 4;
        }
        v.said = v.mode;
      }
      const c = cars.get(crewOf(id));
      if (v.seat !== null && c) {
        // in macchina: il pupazzo non si vede
        v.obj.visible = false;
        v.obj.position.copy(c.obj.position);
        // i fari al posto della torcia di chi guida
        v.light.pos.set(
          c.obj.position.x - Math.sin(c.yaw) * 2.2,
          v.seat === 0 ? c.obj.position.y + 0.8 : -50,
          c.obj.position.z - Math.cos(c.yaw) * 2.2,
        );
        v.light.dir!.set(-Math.sin(c.yaw), -0.06, -Math.cos(c.yaw)).normalize();
        v.light.range = 30;
        // la sirena suona mentre arrivano e mentre vi stanno dietro
        if (v.seat === 0 && (v.mode === 'arrive' || (v.mode === 'chase' && !v.lost))) {
          c.sirenIn -= dt;
          if (c.sirenIn <= 0) {
            c.sirenIn = 3;
            sfx.siren([c.obj.position.x, 1, c.obj.position.z]);
          }
        }
        continue;
      }
      syncDown(v);
      if (!v.rag) v.obj.visible = true;
      // la radio addosso gracchia ogni tanto: si sente dov'è prima di vederlo
      v.radioIn -= dt;
      if (v.radioIn <= 0) {
        v.radioIn = 10 + Math.random() * 14;
        if (!v.rag && !v.out)
          sfx.chatter([v.obj.position.x, v.obj.position.y + 1.3, v.obj.position.z]);
      }
      if (v.rag) {
        // la torcia è finita per terra
        v.light.pos.copy(v.rag.head.position).y += 0.3;
        v.light.range = 9;
        continue;
      }
      v.jolt.multiplyScalar(Math.exp(-7 * dt));
      v.body.position.copy(v.jolt).applyAxisAngle(UP, -v.obj.rotation.y);
      v.body.rotation.x = -v.jolt.length() * 1.6;
      if (stepNow) {
        v.obj.position.lerp(v.target, d.isHost() ? 1 : 0.6);
        v.obj.rotation.y = v.yaw;
        v.wobble.update(1 / 12, v.obj.position, v.yaw);
      }
      v.light.pos.set(
        v.obj.position.x - Math.sin(v.yaw) * 0.45,
        v.obj.position.y + 1.15,
        v.obj.position.z - Math.cos(v.yaw) * 0.45,
      );
      v.light.dir!.set(-Math.sin(v.yaw), -0.16, -Math.cos(v.yaw)).normalize();
      v.light.range = 17;
    }
  }

  /** gli agenti: in piedi, al volante, o a terra */
  const officers = (): ShotTarget[] =>
    [...visuals.entries()]
      .filter(([, v]) => !v.out)
      .map(([id, v]) => {
        const hit = { who: 'cop' as const, id };
        const c = cars.get(crewOf(id));
        if (v.seat !== null && c) {
          const side = v.seat ? 0.5 : -0.5;
          const at = c.obj.position;
          // in macchina: busto e testa dietro al vetro (la carrozzeria ferma il raggio, non la pallottola)
          const x = at.x + Math.cos(c.yaw) * side,
            z = at.z - Math.sin(c.yaw) * side;
          return {
            hit,
            parts: [
              {
                a: new THREE.Vector3(x, at.y + 0.8, z),
                b: new THREE.Vector3(x, at.y + 1.35, z),
                r: 0.42,
              },
            ],
            slack: 2.4,
          };
        }
        if (v.rag) return { hit, parts: v.rag.capsules(), slack: 0.25 };
        return { hit, parts: placed(STANDING, v.obj.position, v.obj.rotation.y), slack: 0.25 };
      });

  return { visual, visuals, dropVisual, animate, officers };
}

export type Puppets = ReturnType<typeof createPuppets>;
