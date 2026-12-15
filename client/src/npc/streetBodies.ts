import * as THREE from 'three';
import { bodyKey, bodyOfKey } from '@game/shared';
import { sfx } from '../audio/sfx';
import type { Life } from './life';
import type { Physics } from '../world/physics';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import { assetMesh } from '../assets';
import { clayMaterial } from '../render/clay';
import { DOG_UP, KID, placed, STANDING, type ShotTarget } from '../combat/shooting';

// Passanti e randagi a terra: investiti (si rialzano dopo un po'), impallinati o volati giù da un balcone
// (restano lì tutta la notte), sollevati dal Forte. Chi è steso e per quanto lo dice il server
// (WorldState.bodies); qui c'è il loro ragdoll, al posto del modello che cammina (npc/life.ts).

/** investito dalla macchina: quanto resta a terra (s) */
const RUN_OVER = 9;

export function createStreetBodies(life: Life, phys: Physics, scene: THREE.Scene) {
  const bodies = new Map<string, { rag: Ragdoll; left: number }>();
  /** i batuffoli della nebbiolina rossa dei bambini spariti: si allargano piano, bassi, e sfumano */
  const smoke: {
    o: THREE.Object3D;
    mat: THREE.ShaderMaterial;
    vel: THREE.Vector3;
    t: number;
    life: number;
    size: number;
  }[] = [];
  const redCloud = (at: THREE.Vector3) => {
    for (let n = 0; n < 22; n++) {
      const o = assetMesh('fumo-rosso', { rnd: Math.random }).group;
      // ogni batuffolo ha il suo materiale: sfuma per conto suo
      const mat = clayMaterial({ vertexColors: true, amp: 0, freq: 1, opacity: 0.3 });
      o.traverse((m) => {
        if (m instanceof THREE.Mesh) m.material = mat;
      });
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.5;
      const size = 1.6 + Math.random() * 1.4;
      o.position.set(
        at.x + Math.cos(a) * r,
        at.y + 0.1 + Math.random() * 1.1,
        at.z + Math.sin(a) * r,
      );
      o.rotation.y = Math.random() * 6;
      o.scale.setScalar(size * 0.5);
      scene.add(o);
      const out = 0.25 + Math.random() * 0.45;
      const vel = new THREE.Vector3(
        Math.cos(a) * out,
        0.05 + Math.random() * 0.2,
        Math.sin(a) * out,
      );
      smoke.push({ o, mat, vel, t: 0, life: 2.8 + Math.random() * 1.8, size });
    }
    sfx.puff([at.x, at.y + 0.8, at.z]);
  };
  /** i bambini a terra spariti nel fumo rosso (colpiti): restano via fino al giorno o alla notte dopo */
  const goneKids = new Set<string>();
  const drop = (key: string) => {
    bodies.get(key)?.rag.dispose();
    bodies.delete(key);
    const { kind, id } = bodyOfKey(key);
    if (kind === 'passante' || kind === 'bimbo') life.raise(Number(id));
    else life.raiseStray(Number(id));
  };

  return {
    get: (key: string) => bodies.get(key)?.rag ?? null,
    /** va a terra (se non c'è già): left = secondi, o Infinity finché il server non dice altro */
    /** fly: quanto più della gente vola un cane (investito no: la spinta la decide già chi guida) */
    fell(key: string, push: (at: THREE.Vector3) => THREE.Vector3, left = Infinity, fly = DOG_FLY) {
      const was = bodies.get(key);
      if (was) {
        was.left = Math.max(was.left, left);
        return was.rag;
      }
      const { kind, id } = bodyOfKey(key);
      const w =
        kind === 'randagio' ? life.fellStray(Number(id)) : life.fell(Number(id), kind === 'bimbo');
      if (!w) return null;
      const v = push(w.feet);
      if (kind === 'randagio') {
        // i cani volano più della gente
        v.multiplyScalar(fly);
        sfx.yelp([w.feet.x, w.feet.y + 0.5, w.feet.z]);
      } else sfx.drop([w.feet.x, w.feet.y + 1, w.feet.z]);
      const rag = createRagdoll(phys, scene, w.feet, w.yaw, w.look, v);
      bodies.set(key, { rag, left });
      return rag;
    },
    runOver(i: number, push: THREE.Vector3) {
      this.fell(bodyKey('passante', i), () => push, RUN_OVER);
    },
    /** un randagio sotto la macchina: sparato via (la spinta è già più forte di quella dei passanti) */
    runOverStray(i: number, push: THREE.Vector3) {
      this.fell(bodyKey('randagio', i), () => push, RUN_OVER, 1);
    },
    /** un bambino colpito o investito: sparisce in una nebbiolina rossa, senza farsi niente */
    vanishKid(i: number) {
      const at = life.vanishKid(i);
      if (at) redCloud(at);
    },
    /** il fumo rosso dei bambini spariti, dove si vuole (anche per quelli delle culle) */
    mist: redCloud,
    /**
     * un bambino a terra colpito sparisce (lo dice il server): niente ragdoll, e non torna a camminare fino al giorno o
     * alla notte dopo. Torna dov'era, o null se non c'era (chi arriva dopo: lo si nasconde e basta)
     */
    vanishBody(key: string): THREE.Vector3 | null {
      goneKids.add(key);
      const b = bodies.get(key);
      if (!b) {
        life.fell(Number(bodyOfKey(key).id), true);
        return null;
      }
      const at = b.rag.torso.clone();
      b.rag.dispose();
      bodies.delete(key);
      return at;
    },
    /** si rialza (lo dice il server) */
    rise(key: string) {
      if (bodies.has(key)) drop(key);
    },
    update(dt: number, lifted: (key: string) => boolean) {
      for (const s of [...smoke]) {
        s.t += dt;
        const k = s.t / s.life;
        s.o.position.addScaledVector(s.vel, dt);
        s.vel.multiplyScalar(Math.max(0, 1 - dt * 0.4));
        s.o.rotation.y += dt * 0.3;
        // si allarga piano; compare in un attimo e poi si dirada fino a sparire
        s.o.scale.setScalar(s.size * (0.5 + k * 0.9));
        s.mat.uniforms.uAlpha!.value = 0.3 * Math.min(1, k * 8) * (1 - k) ** 1.5;
        if (k < 1) continue;
        scene.remove(s.o);
        s.mat.dispose();
        smoke.splice(smoke.indexOf(s), 1);
      }
      for (const [key, b] of [...bodies]) {
        b.rag.update(dt);
        if (!lifted(key)) b.left -= dt;
        if (b.left <= 0) drop(key);
      }
    },
    /** chi si può colpire: in piedi, o a terra ma ancora vivo */
    targets: (dead: (key: string) => boolean): ShotTarget[] => [
      ...life.standing().map((w) => ({
        hit: { who: 'walker' as const, i: w.i },
        parts: placed(STANDING, w.feet, w.yaw),
      })),
      ...life.kids().map((k) => ({
        hit: { who: 'kid' as const, i: k.i },
        parts: placed(KID, k.feet, k.yaw),
      })),
      ...life.strays().map((g) => ({
        hit: { who: 'stray' as const, i: g.i },
        parts: placed(DOG_UP, g.feet, g.yaw),
      })),
      // i bambini a terra: colpiti spariscono anche loro (lyingKid)
      ...[...bodies]
        .filter(([key]) => bodyOfKey(key).kind === 'bimbo')
        .map(([key, b]) => ({
          hit: { who: 'lyingKid' as const, key },
          parts: b.rag.capsules(),
          slack: 0.25,
        })),
      ...[...bodies]
        .filter(([key]) => !dead(key) && bodyOfKey(key).kind !== 'bimbo')
        .map(([key, b]) => {
          const { kind, id } = bodyOfKey(key);
          return {
            hit: {
              who: kind === 'passante' ? ('walker' as const) : ('stray' as const),
              i: Number(id),
            },
            parts: b.rag.capsules(),
            slack: 0.25,
          };
        }),
    ],
    /** chi il Forte può tirare su, in piedi o a terra */
    liftable: () => [
      ...life
        .standing()
        .map((w) => ({ key: bodyKey('passante', w.i), pos: w.feet.clone().setY(w.feet.y + 1.1) })),
      ...life
        .strays()
        .map((g) => ({ key: bodyKey('randagio', g.i), pos: g.feet.clone().setY(g.feet.y + 0.4) })),
      ...[...bodies]
        .filter(([key]) => bodyOfKey(key).kind !== 'bimbo')
        .map(([key, b]) => ({ key, pos: b.rag.torso })),
    ],
    /** i bambini, in piedi o a terra: chiunque li prende in braccio */
    kids: () => [
      ...life
        .walkingKids()
        .map((w) => ({ key: bodyKey('bimbo', w.i), pos: w.feet.clone().setY(w.feet.y + 0.7) })),
      ...[...bodies]
        .filter(([key]) => bodyOfKey(key).kind === 'bimbo')
        .map(([key, b]) => ({ key, pos: b.rag.torso })),
    ],
    /** i passanti in piedi: non ci si passa attraverso */
    standing: () => life.standing().map((w) => w.feet),
    /** si ricomincia (giorno o notte nuova): tutti in piedi */
    clear() {
      for (const key of [...bodies.keys()]) drop(key);
      for (const key of goneKids) life.raise(Number(bodyOfKey(key).id));
      goneKids.clear();
      life.bringBackKids();
    },
  };
}

/** quanto più forte della gente volano i cani (Phil: «tirati in giro con più forza») */
export const DOG_FLY = 1.8;

export type StreetBodies = ReturnType<typeof createStreetBodies>;
