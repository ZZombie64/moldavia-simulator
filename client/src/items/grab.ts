import * as THREE from 'three';
import type RAPIER from '@dimforge/rapier3d-compat';
import { ITEMS, inBank, type ItemKind } from '@game/shared';
import type { Physics } from '../world/physics';
import { makeItemModel } from './itemModels';

// La roba pesante (televisori, tappeti…) non va in tasca: si trascina con la fisica.
// L'oggetto è un corpo rigido che una molla tira verso un punto davanti alla videocamera:
// pesa, ondeggia, sbatte contro muri e porte (e fa rumore). Se resta incastrato, si molla la presa.
// Solo il client di chi trascina lo simula; quando si ferma, il server riceve la posizione (drop).

/** massa in kg dei pezzi grossi; gli altri pesano quanto il loro ingombro */
const MASS: Partial<Record<ItemKind, number>> = {
  televisore: 22,
  tappeto: 14,
  termosifone: 30,
  motocoltivatore: 45,
  // la damigiana piena: lanciata non vola più come un palloncino (Davide, 19 dicembre)
  damigiana: 30,
  // il server dell'ufficio NAVI
  server: 25,
  motoreAuto: 45,
  generatore: 32,
  samovarOro: 26,
  cassaArmi: 24,
  cassaSigarette: 14,
  cassaVodka: 20,
  cassaVino: 18,
  maialeArrosto: 26,
  bussola: 18,
  timone: 12,
};
/** rimasto indietro di tanto (m) con lo spazio libero davanti: si sfila dallo stipite e torna in mano */
const UNSTUCK = 1.4;
/** dopo una botta che si sente, lo stesso oggetto tace per questo tempo (ms) */
const BUMP_QUIET_MS = 1000;

interface Body {
  id: string;
  kind: ItemKind;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  mesh: THREE.Object3D;
  prevVel: THREE.Vector3;
  hitVel: THREE.Vector3;
  /** centro dell'ingombro rispetto all'origine (alla base) del modello */
  center: THREE.Vector3;
  /** secondi da quando è stato mollato */
  loose: number;
  /** quando ha fatto rumore l'ultima volta (performance.now) */
  lastBump: number;
}

export interface GrabEvents {
  /** urto abbastanza forte da sentirsi: speed in m/s */
  impact(pos: THREE.Vector3, speed: number): void;
  /** l'oggetto mollato si è fermato: è di nuovo a terra nel mondo */
  settled(id: string, pos: THREE.Vector3, rot: THREE.Quaternion): void;
  /** la presa è saltata (incastrato o troppo lontano) */
  lost(id: string): void;
}

/** quanto pesa la roba grossa, per chi la porta e per il motorino che la carica */
export const heavyMass = (kind: ItemKind) =>
  MASS[kind] ?? 1 + ITEMS[kind].shape.join('').replace(/\./g, '').length * 1.5;

export const isHeavy = (kind: ItemKind) => !!ITEMS[kind].hands;

export function createGrab(phys: Physics, scene: THREE.Scene, ev: GrabEvents) {
  const { RAPIER: R, world } = phys;
  let held: Body | null = null;
  const loose: Body[] = [];
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const want = new THREE.Vector3();
  const tmp2 = new THREE.Vector3();
  const tmp3 = new THREE.Vector3();
  const rq = new THREE.Quaternion();

  const make = (id: string, kind: ItemKind, at: THREE.Vector3, yaw: number): Body => {
    const mesh = makeItemModel(kind);
    mesh.updateMatrixWorld(true);
    box.setFromObject(mesh);
    box.getSize(size);
    box.getCenter(center);
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(at.x, at.y + 0.05, at.z)
        .setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw))
        .setLinearDamping(0.6)
        .setAngularDamping(2.5)
        .setCcdEnabled(true),
    );
    const collider = world.createCollider(
      R.ColliderDesc.cuboid(
        Math.max(size.x / 2, 0.04),
        Math.max(size.y / 2, 0.03),
        Math.max(size.z / 2, 0.04),
      )
        .setTranslation(center.x, center.y, center.z)
        .setMass(heavyMass(kind))
        .setFriction(0.8)
        .setRestitution(0.15)
        // urta tutto tranne il personaggio che la trascina
        .setCollisionGroups((0x0004 << 16) | 0xfff7),
      body,
    );
    scene.add(mesh);
    return {
      id,
      kind,
      body,
      collider,
      mesh,
      prevVel: new THREE.Vector3(),
      hitVel: new THREE.Vector3(),
      center: center.clone(),
      loose: 0,
      lastBump: -Infinity,
    };
  };

  const sync = (b: Body) => {
    const t = b.body.translation();
    const r = b.body.rotation();
    b.mesh.position.set(t.x, t.y, t.z);
    b.mesh.quaternion.set(r.x, r.y, r.z, r.w);
  };

  /** controlla gli urti: un cambio brusco di velocità è una botta */
  const knock = (b: Body) => {
    const v = b.body.linvel();
    tmp.set(v.x, v.y, v.z);
    const dv = tmp.distanceTo(b.prevVel);
    // una botta al secondo per oggetto: strisciarlo contro il muro non fa una raffica di rumori
    if (dv > 2.5) {
      const now = performance.now();
      if (now - b.lastBump >= BUMP_QUIET_MS) {
        b.lastBump = now;
        ev.impact(b.mesh.position, dv);
      }
    }
    // la velocità più alta degli ultimi istanti: chi è stato colpito l'ha presa prima dell'urto
    b.hitVel.multiplyScalar(0.85);
    if (tmp.lengthSq() > b.hitVel.lengthSq()) b.hitVel.copy(tmp);
    b.prevVel.copy(tmp);
  };

  const remove = (b: Body) => {
    world.removeRigidBody(b.body);
    scene.remove(b.mesh);
  };

  return {
    get held() {
      return held ? { id: held.id, kind: held.kind } : null;
    },
    /** handle del collider tenuto, che il personaggio deve attraversare */
    get colliderHandle() {
      return held?.collider.handle ?? null;
    },
    /** tutto ciò che si muove (tenuto o appena lanciato), per vedere chi colpisce */
    movers() {
      const out: { id: string; pos: THREE.Vector3; vel: THREE.Vector3; mass: number }[] = [];
      for (const b of held ? [held, ...loose] : loose) {
        out.push({ id: b.id, pos: b.mesh.position, vel: b.hitVel.clone(), mass: b.body.mass() });
      }
      return out;
    },
    /** posizione e rotazione di ciò che si trascina, per gli altri giocatori */
    get heldPose() {
      if (!held) return undefined;
      const p = held.mesh.position,
        q = held.mesh.quaternion;
      return {
        pos: [p.x, p.y, p.z] as [number, number, number],
        rot: [q.x, q.y, q.z, q.w] as [number, number, number, number],
      };
    },
    /** posizione attuale di ciò che si trascina */
    get heldPos() {
      return held?.mesh.position ?? null;
    },
    grab(id: string, kind: ItemKind, at: THREE.Vector3, yaw: number) {
      if (held) return;
      held = make(id, kind, at, yaw);
      sync(held);
    },
    /** porta ciò che si tiene in un altro punto (il centro lì), fermo: chi sale dalla botola se lo porta dietro */
    carryTo(p: THREE.Vector3) {
      if (!held) return;
      const r = held.body.rotation();
      const c = tmp2.copy(held.center).applyQuaternion(rq.set(r.x, r.y, r.z, r.w));
      held.body.setTranslation({ x: p.x - c.x, y: p.y - c.y, z: p.z - c.z }, true);
      held.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      held.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      sync(held);
    },
    /**
     * L'ascensore si è mosso di `dy`: la roba che sta in cabina (tenuta o appena mollata) sale e scende con lei, e non
     * si considera ferma a terra finché non è arrivata
     */
    ride(aboard: (p: THREE.Vector3) => boolean, dy: number) {
      for (const b of held ? [held, ...loose] : loose) {
        if (!aboard(b.mesh.position)) continue;
        const t = b.body.translation();
        b.body.setTranslation({ x: t.x, y: t.y + dy, z: t.z }, true);
        b.loose = 0;
        sync(b);
      }
    },
    /** molla la presa: l\'oggetto cade dove si trova; con una spinta lo si lancia */
    release(push?: THREE.Vector3) {
      if (!held) return;
      const b = held;
      held = null;
      if (push) b.body.applyImpulse({ x: push.x, y: push.y, z: push.z }, true);
      b.loose = 0;
      loose.push(b);
    },
    /** l'oggetto non è più di chi trascina (depositato, preso da altri): sparisce senza avvisare */
    forget(id: string) {
      if (held?.id === id) {
        remove(held);
        held = null;
      }
      const i = loose.findIndex((b) => b.id === id);
      if (i >= 0) remove(loose.splice(i, 1)[0]!);
    },
    /** toglie tutto senza avvisare (arresto, fine della notte) */
    clear() {
      if (held) remove(held);
      held = null;
      for (const b of loose) remove(b);
      loose.length = 0;
    },
    /**
     * Prima del passo della fisica: la molla tira l\'oggetto verso \`hold\` (davanti alla videocamera).
     * \`grip\`: 1 normale, meno per chi è debole e l\'oggetto è pesante.
     */
    update(dt: number, hold: THREE.Vector3, grip = 1, clear?: () => boolean) {
      if (held) {
        const b = held;
        // si tira il centro dell'oggetto, non la sua base
        const r = b.body.rotation();
        const t = b.body.translation();
        const p = tmp2
          .copy(b.center)
          .applyQuaternion(rq.set(r.x, r.y, r.z, r.w))
          .add(tmp3.set(t.x, t.y, t.z));
        const mass = b.body.mass();
        // i pesi stanno più in basso e arrivano in ritardo
        want.copy(hold);
        want.y -= Math.min(0.5, mass * 0.015) / grip;
        tmp.set(want.x - p.x, want.y - p.y, want.z - p.z);
        const dist = tmp.length();
        if (dist > UNSTUCK && dist <= 3.2 && clear?.()) {
          // rimasto incastrato nello stipite di una porta mentre chi lo tiene è già passato (fra gli occhi e la mano
          // non c'è muro: clear): si sfila e torna in mano, invece di cadere a 3 metri (le damigiane non passavano)
          b.body.setTranslation({ x: t.x + tmp.x, y: t.y + tmp.y, z: t.z + tmp.z }, true);
          b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        } else if (dist > 3.2) {
          const id = b.id;
          this.release();
          ev.lost(id);
        } else {
          const gain = (9 * grip) / Math.max(1, mass * 0.08);
          const max = 7 * grip;
          tmp.multiplyScalar(gain);
          if (tmp.length() > max) tmp.setLength(max);
          const v = b.body.linvel();
          const k = Math.min(1, dt * 12);
          b.body.setLinvel(
            { x: v.x + (tmp.x - v.x) * k, y: v.y + (tmp.y - v.y) * k, z: v.z + (tmp.z - v.z) * k },
            true,
          );
          // si raddrizza piano (chi lo tiene lo tiene dritto), senza smettere di oscillare
          const up = tmp2.set(0, 1, 0).applyQuaternion(rq);
          const fix = tmp3.set(-up.z, 0, up.x).multiplyScalar(4 * grip);
          const w = b.body.angvel();
          b.body.setAngvel(
            { x: w.x * 0.9 + fix.x * k, y: w.y * 0.9, z: w.z * 0.9 + fix.z * k },
            true,
          );
        }
      }
    },
    /** Dopo il passo della fisica: modelli al loro posto, urti, oggetti mollati che si fermano. */
    afterStep(dt: number) {
      if (held) {
        sync(held);
        knock(held);
      }
      for (let i = loose.length - 1; i >= 0; i--) {
        const b = loose[i]!;
        sync(b);
        knock(b);
        b.loose += dt;
        const v = b.body.linvel();
        const still = Math.hypot(v.x, v.y, v.z) < 0.05;
        // l'interno della banca sta sotto la mappa: lì non è caduta nel vuoto
        const lost = b.mesh.position.y < -5 && !inBank(b.mesh.position.toArray());
        if ((still && b.loose > 0.4) || b.loose > 5 || lost) {
          loose.splice(i, 1);
          const pos = b.mesh.position.clone();
          if (lost) pos.y = 0;
          const rot = b.mesh.quaternion.clone();
          remove(b);
          ev.settled(b.id, pos, rot);
        }
      }
    },
  };
}

export type Grab = ReturnType<typeof createGrab>;
