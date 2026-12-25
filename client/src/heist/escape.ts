import * as THREE from 'three';
import { stillRide } from '../vehicles/sidecar';
import type RAPIER from '@dimforge/rapier3d-compat';
import {
  CHASE_PHASES,
  HEAVY_BLOCK,
  L,
  SMASH_SPEED,
  SPARE_SPOTS,
  STREET_CARS,
  carPull,
  escapePlan,
  isStreetMan,
  onSpot,
  spikeV,
  streetPost,
  streetUp,
  type ChasePhase,
  type HeistChase,
  type HeistState,
  type RoadSpot,
  type Vec3,
  wrapAngle,
} from '@game/shared';
import { assetMesh } from '../assets';
import { inHand, raiseArm } from '../assets/gente';
import { sfx } from '../audio/sfx';
import { createRagdoll, type Ragdoll } from '../characters/ragdoll';
import { createWobble, type Wobble } from '../characters/wobble';
import { CROUCHED, STANDING, placed, type ShotTarget } from '../combat/shooting';
import type { GunFx } from '../combat/gunfx';
import type { Militia } from '../npc/militia';
import type { GangCar } from '../vehicles/car';
import type { Physics } from '../world/physics';

// La fuga dalla banca come si vede (shared/src/heistEscape.ts; decide server/src/fuga.ts): le volanti di traverso in
// piazza coi militi dietro, il blocco prima del ponte, quelli da sfondare, le strisce chiodate, l'auto che fuma e
// quella di riserva. Qui si guarda anche se un colpo partito verso di me mi arriva: lo sa solo chi è mirato.

export interface EscapeDeps {
  /** la moto del quinto, se la guido io */
  moto(): { position: THREE.Vector3; speed: number; collider: RAPIER.Collider } | null;
  scene: THREE.Scene;
  phys: Physics;
  selfId: string;
  car: GangCar;
  militia: Militia;
  gunfx: () => GunFx;
  heightAt(x: number, z: number): number;
  now(): number;
  state(): HeistState | undefined;
  /** io: piedi, occhi, il mio corpo */
  me(): { feet: THREE.Vector3; eye: THREE.Vector3; body: RAPIER.Collider; out: boolean };
  others(): { id: string; pos: Vec3 }[];
  answer(k: string, hit: boolean): void;
  toast(text: string): void;
  glitch(k: number): void;
}

interface Man {
  mesh: ReturnType<typeof assetMesh>;
  wobble: Wobble;
  muzzle: THREE.Object3D;
  at: THREE.Vector3;
  yaw: number;
  up: boolean;
  rag: Ragdoll | null;
}

/** piena al centro e niente al bordo (in somma, il nero non si vede) */
function fading(g: THREE.BufferGeometry) {
  const n = g.getAttribute('position').count;
  const c = new Float32Array(n * 3);
  c.fill(1, 0, 3);
  return g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
/** la torcia rossa a terra accanto a una striscia chiodata: di notte, se no, non la si vede in tempo */
const FLARE = {
  stick: new THREE.BoxGeometry(0.26, 0.06, 0.06),
  pool: fading(new THREE.CircleGeometry(2, 18).rotateX(-Math.PI / 2)),
  red: new THREE.MeshBasicMaterial({ color: 0xff4a2a }),
  glow: new THREE.MeshBasicMaterial({
    color: 0xff2a10,
    transparent: true,
    opacity: 0.6,
    vertexColors: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }),
};
function flare() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(FLARE.stick, FLARE.red), new THREE.Mesh(FLARE.pool, FLARE.glow));
  return g;
}

export function createEscape(d: EscapeDeps) {
  /** quello che si toglie tutto insieme a fine notte */
  const things: THREE.Object3D[] = [];
  const solids: RAPIER.Collider[] = [];
  const men = new Map<string, Man>();
  const lamps: THREE.Object3D[][] = [];
  let square: string | null = null;
  let heavy: { obj: THREE.Object3D; body: RAPIER.Collider; x: number }[] | null = null;
  let lights:
    { spot: RoadSpot; objs: THREE.Object3D[]; body: RAPIER.Collider; gone: boolean }[] | null =
    null;
  let spare: { i: number; obj: THREE.Object3D; body: RAPIER.Collider } | null = null;
  let wreck = false;
  let phase: ChasePhase | null = null;
  let seen: Pick<HeistChase, 'flat' | 'spare' | 'old'> & { points: number } = { points: 0 };
  let clock = 0;
  let smokeIn = 0;
  const v = new THREE.Vector3();

  const put = (
    id: string,
    x: number,
    z: number,
    yaw: number,
    o: Parameters<typeof assetMesh>[1] = {},
    m = assetMesh(id, o),
  ) => {
    m.group.position.set(x, d.heightAt(x, z), z);
    m.group.rotation.y = yaw;
    d.scene.add(m.group);
    things.push(m.group);
    if (m.tags.lampA && m.tags.lampB) lamps.push([m.tags.lampA, m.tags.lampB]);
    return m.group;
  };
  const take = (o: THREE.Object3D) => {
    d.scene.remove(o);
    const i = things.indexOf(o);
    if (i >= 0) things.splice(i, 1);
  };
  const solid = (x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw = 0) => {
    const c = d.phys.box(x, y, z, hx, hy, hz, [0, yaw, 0]);
    solids.push(c);
    return c;
  };
  const drop = (c: RAPIER.Collider) => {
    const i = solids.indexOf(c);
    if (i < 0) return;
    solids.splice(i, 1);
    d.phys.world.removeCollider(c, true);
  };
  /** i modelli dei blocchi sono larghi lungo z: su una strada lungo z si girano */
  const turn = (s: RoadSpot) => (s.along === 'x' ? 0 : Math.PI / 2);
  /** un punto a u metri lungo la strada e v di traverso */
  const from = (s: RoadSpot, u: number, w: number) =>
    s.along === 'x' ? { x: s.x + u, z: s.z + w } : { x: s.x + w, z: s.z + u };

  // ---- la piazza ----

  function buildSquare(c: HeistChase) {
    const key = c.cars.join();
    if (square === key) return;
    square = key;
    for (const i of c.cars) {
      const p = STREET_CARS[i]!;
      put('fuoristrada-milizia', p.x, p.z, 0);
      solid(p.x, 0.85, p.z, 2.2, 0.8, 1);
    }
  }
  function buildMan(k: string, c: HeistChase) {
    const post = streetPost(c.men[k]!);
    const at = new THREE.Vector3(post.x, d.heightAt(post.x, post.z), post.z);
    const mesh = assetMesh('milite');
    const gun = assetMesh('mitraglietta9');
    gun.group.rotation.set(-Math.PI / 2, 0, 0);
    if (!inHand(mesh.tags, gun.group)) {
      // il milite è a pezzi e non ha il gomito: la mano sta in fondo al braccio intero
      gun.group.position.set(0, -0.56, -0.03);
      mesh.tags['braccio-d']!.add(gun.group);
    }
    const muzzle = new THREE.Object3D();
    if (gun.anchors['bocca']) muzzle.position.copy(gun.anchors['bocca']);
    gun.group.add(muzzle);
    mesh.group.position.copy(at);
    d.scene.add(mesh.group);
    const man: Man = {
      mesh,
      wobble: createWobble(mesh.tags),
      muzzle,
      at,
      yaw: 0,
      up: false,
      rag: null,
    };
    men.set(k, man);
    return man;
  }
  /** il più vicino a lui, fra quelli fuori: lo guarda */
  function nearest(at: THREE.Vector3) {
    let best: Vec3 | null = null;
    let far = 60;
    for (const p of [...d.others(), { id: d.selfId, pos: d.me().feet.toArray() as Vec3 }]) {
      const k = Math.hypot(p.pos[0] - at.x, p.pos[2] - at.z);
      if (p.pos[1] > -10 && k < far) [best, far] = [p.pos, k];
    }
    return best;
  }
  function stepMen(c: HeistChase, dt: number) {
    for (const k of Object.keys(c.men)) {
      const alive = c.men[k]!.hp > 0;
      let m = men.get(k);
      if (!m && !alive) continue;
      m ??= buildMan(k, c);
      if (!alive) {
        if (!m.rag) {
          const push = new THREE.Vector3(0, 2, 2.6);
          m.rag = createRagdoll(
            d.phys,
            d.scene,
            m.at.clone(),
            m.yaw,
            { person: 'milite' },
            push,
            undefined,
            true,
          );
          m.mesh.group.visible = false;
          sfx.drop([m.at.x, m.at.y + 1, m.at.z]);
        }
        m.rag.update(dt);
        continue;
      }
      if (m.rag) {
        // il cambio: un altro al suo posto
        m.rag.dispose();
        m.rag = null;
        m.mesh.group.visible = true;
      }
      const to = nearest(m.at);
      if (to) {
        const want = Math.atan2(-(to[0] - m.at.x), -(to[2] - m.at.z));
        const dy = want - m.yaw;
        m.yaw += wrapAngle(dy) * Math.min(1, dt * 6);
      }
      m.up = streetUp(k, d.now()) && c.phase === 'piazza';
      const post = streetPost(c.men[k]!, m.up);
      v.set(post.x - m.at.x, 0, post.z - m.at.z);
      m.at.add(v.clampLength(0, dt * 3.5));
      m.mesh.group.position.copy(m.at);
      m.mesh.group.rotation.y = m.yaw;
      m.wobble.update(dt, m.at, m.yaw, undefined, !m.up);
      raiseArm(m.mesh.tags, 'd', m.up ? 1.5 : 0.6, 0, m.up);
      if (m.up) raiseArm(m.mesh.tags, 's', 1.35, -0.25, true);
    }
  }

  // ---- i blocchi ----

  const plan = () => escapePlan(d.state()!.seed);
  function buildRoads() {
    const h = HEAVY_BLOCK;
    // due camion affiancati: ai lati passa chi è a piedi, un'auto no
    heavy = [-3.6, 3.6].map((w) => {
      const p = from(h, 0, w);
      return {
        obj: put('blocco-pesante', p.x, p.z, turn(h)),
        body: solid(p.x, 1.4, p.z, 1.3, 1.4, 3.5),
        x: p.x,
      };
    });
    lights = plan().lights.map((spot) => {
      // su quella larga ce ne vogliono due
      const wide = spot.w > 9;
      const objs = (wide ? [-3, 3] : [0]).map((w) => {
        const p = from(spot, 0, w);
        return put('blocco-leggero', p.x, p.z, turn(spot));
      });
      const half = (wide ? 11.6 : 5.6) / 2;
      return {
        spot,
        objs,
        body: solid(spot.x, 0.6, spot.z, 0.35, 0.6, half, turn(spot)),
        gone: false,
      };
    });
    for (const s of plan().spikes) {
      const k = spikeV(s);
      const p = from(s, 0, k.at);
      put('striscia-chiodata', p.x, p.z, turn(s), { stretch: [1, 1, (k.half * 2) / 5.4] });
      for (const e of [-1, 1]) {
        const q = from(s, -0.7, k.at + e * k.half * 0.85);
        const f = flare();
        f.position.set(q.x, d.heightAt(q.x, q.z) + 0.06, q.z);
        d.scene.add(f);
        things.push(f);
      }
    }
  }
  function smash(i: number) {
    const b = lights![i]!;
    if (b.gone) return;
    b.gone = true;
    drop(b.body);
    for (const o of b.objs) {
      const { x, z } = o.position;
      take(o);
      put('blocco-leggero', x, z, o.rotation.y, { variant: 'rotto' });
    }
    sfx.crash([b.spot.x, 0.6, b.spot.z], 1);
    if (d.car.seatOf(d.selfId) >= 0) d.glitch(0.35);
  }
  function stepRoads(c: HeistChase, dt: number) {
    if (!heavy) buildRoads();
    // chi guida lo apre un attimo prima di toccarlo: il server conferma (broken) appena l'auto ci passa
    const m = d.car.driving ? d.car : d.moto();
    if (m && Math.abs(m.speed) > SMASH_SPEED + 0.5)
      lights!.forEach((b, i) => {
        const p = m.position;
        const { u, v: side } = onSpot(b.spot, p.x, p.z);
        if (Math.abs(u) < 3.4 && Math.abs(side) < b.spot.w / 2 + 1) smash(i);
      });
    for (const i of c.broken) smash(i);
    // aperto: i camion si fanno da parte, uno per lato
    const open = c.phase !== 'piazza' && c.phase !== 'caccia';
    heavy!.forEach((h, i) => {
      if (!open) return;
      if (h.body.isEnabled()) h.body.setEnabled(false);
      const side = i ? 1 : -1;
      const to = HEAVY_BLOCK.x + 9;
      h.obj.position.x = Math.min(to, h.obj.position.x + dt * 5);
      h.obj.position.z += (HEAVY_BLOCK.z + side * 13 - h.obj.position.z) * Math.min(1, dt * 0.9);
      h.obj.position.y = d.heightAt(h.obj.position.x, h.obj.position.z);
    });
  }

  // ---- l'auto ----

  function stepCar(c: HeistChase, dt: number) {
    d.car.setDamage(carPull(c.car), !!c.flat, !!c.old && !c.fine);
    // il fumo dal cofano: prima un filo grigio, alla fine una colonna
    if (c.car < 0.55) {
      smokeIn -= dt;
      if (smokeIn <= 0) {
        smokeIn = c.car <= 0 ? 0.12 : 0.12 + c.car * 0.7;
        v.set(1.75, 0.35, (Math.random() - 0.5) * 0.7).applyQuaternion(d.car.quaternion);
        v.add(d.car.position);
        const bad = 1 - c.car;
        const dark = 0.62 - 0.42 * bad;
        d.gunfx().smoke.puff(v, {
          from: 0.3,
          to: 0.8 + 1.4 * bad,
          life: 1.2 + 1.4 * bad * Math.random(),
          vel: new THREE.Vector3(Math.random() - 0.5, 1.6, Math.random() - 0.5),
          color: [dark, dark * 0.98, dark * 0.96],
          thick: 0.45 + 0.35 * bad,
          whole: 0.5 * bad,
          drag: 1.2,
          lift: 0.7,
        });
      }
    }
    if (c.spare !== undefined && spare?.i !== c.spare) {
      const p = SPARE_SPOTS[c.spare]!;
      const y = d.heightAt(p.x, p.z);
      spare = {
        i: c.spare,
        obj: put('berlina', p.x, p.z, p.yaw, {}, d.state()?.spare ? stillRide('auto') : undefined),
        body: solid(p.x, y + 0.7, p.z, 2.05, 0.6, 0.8, p.yaw),
      };
    } else if (c.spare === undefined && spare) {
      take(spare.obj);
      drop(spare.body);
      spare = null;
    }
    if (c.wreck && !wreck) {
      wreck = true;
      const { pos, rot } = c.wreck;
      const q = new THREE.Quaternion(...rot);
      const yaw = new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
      put('auto-fuga', pos[0], pos[2], yaw);
      solid(pos[0], pos[1] + 0.05, pos[2], 2.1, 0.5, 0.8, yaw);
    }
  }

  // ---- i colpi ----

  /** da dove spara: un milite in piazza o uno di una volante */
  function muzzleOf(k: string) {
    const m = men.get(k);
    if (m) return m.rag ? null : m.muzzle.getWorldPosition(new THREE.Vector3());
    return isStreetMan(k) ? null : d.militia.gunOf(k);
  }
  /** un muro, un'auto o una volante in mezzo? La mia auto non conta se ci sono dentro; la sua non ripara me */
  /** dove mirano a me: il petto. In auto e in moto si parte dal sedile, perché la visuale può stare fuori (V) */
  function chest() {
    const seat = d.car.seatOf(d.selfId);
    const m = d.moto();
    if (seat >= 0)
      return d.car
        .seatWorld(seat)
        .eye.clone()
        .setY(d.car.seatWorld(seat).eye.y - 0.25);
    if (m) return m.position.clone().setY(m.position.y + 1.25);
    const { eye } = d.me();
    return eye.clone().setY(eye.y - 0.25);
  }
  function covered(k: string, gun: THREE.Vector3) {
    const { body } = d.me();
    const inCar = d.car.seatOf(d.selfId) >= 0;
    const own = d.militia.bodyOf(k);
    // il mezzo su cui sto non mi fa da muro
    const mine = (inCar ? d.car.collider : d.moto()?.collider)?.parent()?.handle;
    const skip = (c: RAPIER.Collider) => {
      const p = c.parent()?.handle;
      return p !== undefined && (p === own || p === mine);
    };
    const to = chest();
    const at = isStreetMan(k) ? gun.clone().setY(gun.y + 0.1) : gun;
    if (!inCar) return d.phys.blocked(at, to, 0.3, body, skip);
    // in macchina mirano alla macchina: su un fianco il petto sta a filo d'asfalto e parrebbe sempre al
    // riparo, e i colleghi e le volanti che la accerchiano non le fanno da scudo
    const { x, y, z } = d.car.position;
    const men = (c: RAPIER.Collider) => skip(c) || d.militia.isTheirs(c);
    return [to, new THREE.Vector3(x, y + 0.7, z)].every((p) =>
      d.phys.blocked(at, p, 0.3, body, men),
    );
  }
  /** «heistShot»: se è uno per strada lo disegna, risponde se tocca a me, e dice di sì */
  function shot(msg: { k: string; target: string; hit: boolean }) {
    const gun = muzzleOf(msg.k);
    if (!gun && !isStreetMan(msg.k)) return false;
    if (!gun) return true;
    const mine = msg.target === d.selfId;
    const me = d.me();
    const other = d.others().find((p) => p.id === msg.target);
    const seat = d.car.seatOf(msg.target);
    const aim = mine
      ? chest()
      : seat >= 0
        ? d.car.seatWorld(seat).eye.clone()
        : other
          ? new THREE.Vector3(...other.pos).setY(other.pos[1] + 1.1)
          : null;
    const hit = msg.hit && mine && !me.out && !covered(msg.k, gun);
    if (msg.hit && mine) d.answer(msg.k, hit);
    if (!aim) return true;
    if (!msg.hit)
      aim.add(
        new THREE.Vector3(
          Math.random() - 0.5,
          Math.random() * 0.7,
          Math.random() - 0.5,
        ).multiplyScalar(2),
      );
    // chi manca va lungo
    const way = aim.sub(gun);
    if (!msg.hit) way.setLength(45);
    const end = gun.clone().add(way);
    sfx.gunshot(gun.toArray() as Vec3);
    d.gunfx().shot('mitra9', gun, end, () => muzzleOf(msg.k), null);
    if (hit) d.glitch(0.3);
    return true;
  }

  /** quello che si dice a ogni passaggio */
  function news(c: HeistChase) {
    if (phase !== c.phase) {
      const first = phase === null;
      phase = c.phase;
      if (c.phase === 'piazza' && first)
        d.toast(
          L(
            'La milizia è già qui fuori: state al riparo!',
            'The police are already outside: stay in cover!',
            'La milicia ya está fuera: ¡poneos a cubierto!',
          ),
        );
      if (c.phase === 'caccia')
        d.toast(
          L(
            'Prigozhin: «Hanno chiuso il ponte coi camion! Girate per Navi, ci penso io.»',
            'Prigozhin: “They’ve shut the bridge with trucks! Drive around Navi, I’ll sort it out.”',
            'Prigozhin: «¡Han cerrado el puente con camiones! Dad vueltas por Navi, yo me encargo.»',
          ),
        );
      if (c.phase === 'ponte')
        d.toast(
          L(
            'Prigozhin: «Il blocco è aperto! Al ponte, prima che lo alzino!»',
            'Prigozhin: “The block is open! Get to the bridge before they raise it!”',
            'Prigozhin: «¡El bloqueo está abierto! ¡Al puente, antes de que lo suban!»',
          ),
        );
      if (c.phase === 'quartiere')
        d.toast(
          L(
            'Di qua! Prima di rientrare seminate le ultime volanti.',
            'You’re across! Lose the last police cars before heading home.',
            '¡Habéis cruzado! Antes de volver, despistad a las últimas patrullas.',
          ),
        );
      if (c.phase === 'seminati')
        d.toast(
          L(
            'Seminati! Il garage è aperto.',
            'You lost them! The garage is open.',
            '¡Despistados! El garaje está abierto.',
          ),
        );
    }
    if (c.points.length > seen.points)
      d.toast(
        L(
          'Punto preso: il blocco si apre prima.',
          'Spot reached: the block will open sooner.',
          'Punto alcanzado: el bloqueo se abrirá antes.',
        ),
      );
    if (c.flat && !seen.flat)
      d.toast(
        L(
          'Gomme a terra: tiene poco e va piano.',
          'Flat tyres: less grip, less speed.',
          'Ruedas pinchadas: agarra poco y va despacio.',
        ),
      );
    if (c.spare !== undefined && seen.spare === undefined)
      d.toast(
        L(
          'L’auto è andata. Prendete il bottino e correte a quella di riserva.',
          'The car is done for. Grab the loot and run to the spare one.',
          'El coche está para el desguace. Coged el botín y corred al de reserva.',
        ),
      );
    if (c.old && !seen.old)
      d.toast(
        c.fine
          ? L(
              'Parte al primo colpo, come nuova. Il bottino è rimasto alla carcassa.',
              'It starts first time, good as new. The loot is still by the wreck.',
              'Arranca a la primera, como nuevo. El botín se ha quedado junto al otro.',
            )
          : L(
              'Parte! Va piano, ma va. Il bottino è rimasto alla carcassa.',
              'It starts! It’s slow, but it goes. The loot is still by the wreck.',
              '¡Arranca! Va lento, pero va. El botín se ha quedado junto al otro.',
            ),
      );
    seen = { flat: c.flat, spare: c.spare, old: c.old, points: c.points.length };
  }

  return {
    shot,
    /** i militi in piazza, da mirare */
    targets(): ShotTarget[] {
      return [...men.entries()]
        .filter(([, m]) => !m.rag)
        .map(([id, m]) => ({
          hit: { who: 'cop' as const, id },
          parts: placed(m.up ? STANDING : CROUCHED, m.at, m.yaw),
        }));
    },
    /** l'auto è ferma per sempre: ci si scende */
    get dead() {
      return d.state()?.chase?.car === 0;
    },
    update(dt: number) {
      const s = d.state();
      const c = s?.loud ? s.chase : undefined;
      if (!c) return;
      clock += dt;
      news(c);
      buildSquare(c);
      stepMen(c, dt);
      stepRoads(c, dt);
      stepCar(c, dt);
      const on = Math.floor(clock * 3) % 2 === 0;
      for (const [a, b] of lamps) {
        a!.visible = on;
        b!.visible = !on;
      }
    },
    /** solo in sviluppo: night.debug.escape.jump('caccia'); il server lo accetta solo coi nomi finti (ALLOW_MOCK_AUTH) */
    jump(to: ChasePhase) {
      if (import.meta.env.DEV && CHASE_PHASES.includes(to)) d.answer(`salta:${to}`, true);
    },
    dispose() {
      for (const o of things) d.scene.remove(o);
      for (const c of [...solids]) drop(c);
      for (const m of men.values()) {
        d.scene.remove(m.mesh.group);
        m.rag?.dispose();
      }
      men.clear();
      things.length = lamps.length = 0;
    },
  };
}
