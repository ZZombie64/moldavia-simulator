import * as THREE from 'three';
import { wrapAngle } from '@game/shared';
import { assetMesh } from '../../assets';
import type { ShotTarget } from '../../combat/shooting';
import type { PointLight } from '../../render/lights';
import { sfx } from '../../audio/sfx';
import { type CarBody, type Knock, createCarBody, stepSkid, takeKnock } from './carBody';
import { type Crew, DENTS, FLAT, type MilitiaDeps, TYRE, UP } from './kit';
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

/** quanto può rientrare la lamiera in tutto, e quanto è larga un'ammaccatura (m) */
const BEND = { most: 0.34, wide: 1.15 };

/**
 * Ammacca la carrozzeria dove ha preso la botta (`dx`, `dz`: verso il colpo, nel sistema della macchina che guarda -z).
 * La lamiera è di quella macchina sola: si spostano i suoi vertici
 */
function dent(obj: THREE.Object3D, dx: number, dz: number, hit: number) {
  const k = Math.min(0.95 / Math.max(Math.abs(dx), 1e-3), 2 / Math.max(Math.abs(dz), 1e-3));
  const at = new THREE.Vector3(dx * k, 0.8, dz * k);
  const deep = Math.min(0.24, 0.028 * hit);
  const rel = new THREE.Matrix4();
  const un = new THREE.Matrix4();
  const v = new THREE.Vector3();
  const was = new THREE.Vector3();
  obj.updateMatrixWorld(true);
  const back = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    const pos = m.geometry?.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!pos) return;
    const first = (m.userData.whole ??= (pos.array as Float32Array).slice()) as Float32Array;
    rel.multiplyMatrices(back, m.matrixWorld);
    un.copy(rel).invert();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(rel);
      const l = Math.hypot(v.x - at.x, (v.y - at.y) * 0.7, v.z - at.z);
      if (l > BEND.wide) continue;
      // pieghe, non una conca liscia: lo stesso punto si piega sempre uguale, così i pezzi non si aprono
      const fold = 0.65 + 0.35 * Math.sin(v.x * 9 + v.y * 13 + v.z * 7);
      const push = deep * (1 - l / BEND.wide) * fold;
      v.x -= dx * push;
      v.z -= dz * push;
      was.fromArray(first, i * 3).applyMatrix4(rel);
      v.sub(was).clampLength(0, BEND.most).add(was).applyMatrix4(un);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
  });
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
      /** ha un peso: la macchina della banda ci sbatte contro, e si spostano tutte e due */
      solid: CarBody;
      /** per tanto dopo una botta va per conto suo, prima di rimettersi dov'è per il capo (s) */
      loose: number;
      /** quanto è ammaccata, e quando si è sentita l'ultima botta */
      dents: number;
      bangAt: number;
      yaw: number;
      /** dove deve stare (dalla simulazione o dagli snapshot) */
      to: THREE.Vector3;
      toYaw: number;
      sirenIn: number;
      patrol: { pos: THREE.Vector3; yaw: number; speed: number };
    }
  >();

  const lights: PointLight[] = [];

  /** i corpi che le volanti toccano in questo passo, per handle */
  const touch = new Set<number>();
  const around = new phys.RAPIER.Ball(5);
  const upright = { x: 0, y: 0, z: 0, w: 1 };
  /**
   * I mezzi a quattro ruote della banda, pieni o vuoti, le altre volanti, e la roba per terra. Moto e motorini con
   * qualcuno in sella si scansano da soli (vehicles/probe.ts). La gente no: la investirebbero i muri, non la macchina
   */
  function touching() {
    touch.clear();
    for (const r of d.rides())
      if (r.body !== undefined && (r.key === 'auto' || r.key === 'furgone' || !r.occupants.length))
        touch.add(r.body);
    const F = phys.RAPIER.QueryFilterFlags;
    for (const c of cars.values()) {
      touch.add(c.solid.body.handle);
      phys.world.intersectionsWithShape(
        c.obj.position,
        upright,
        around,
        (o) => {
          const b = o.parent();
          if (b?.isDynamic()) touch.add(b.handle);
          return true;
        },
        F.EXCLUDE_FIXED | F.EXCLUDE_KINEMATIC | F.EXCLUDE_SENSORS,
      );
    }
  }

  /** la botta come si vede e si sente, su ogni schermo: lamiera, lampeggianti spenti se è da buttare */
  function bang(c: NonNullable<ReturnType<typeof cars.get>>, k: Knock) {
    const hit = Math.hypot(k.x, k.z);
    if (hit < DENTS.soft) return 0;
    const more = hit - DENTS.soft;
    c.dents += more;
    // il colpo viene da dove la spinta la manda via
    const [s, o] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    dent(c.obj, -(k.x * o - k.z * s) / hit, -(k.x * s + k.z * o) / hit, hit);
    // chi è al volante della banda la sente già dalla sua (vehicles/car/sound.ts)
    if (st.clock - c.bangAt > 0.4)
      sfx.carCrash([c.obj.position.x, c.obj.position.y + 0.8, c.obj.position.z], hit / 12);
    c.bangAt = st.clock;
    return more;
  }

  /** solo il capo, a inizio passo: le macchine sono dove le ha lasciate la fisica, con le botte che hanno preso */
  function feel(crews: Iterable<Crew>) {
    for (const c of crews) {
      const v = cars.get(c.id);
      if (!v || c.gone) continue;
      const wheel = c.drive?.wheel ?? null;
      const was = at.copy(c.pos);
      v.solid.at(now);
      const k = v.solid.knock();
      // mai dentro a un muro: lì resta dov'era
      if (now.distanceToSquared(was) < 1e-8 || nav.walkClear(was, now))
        [c.pos.x, c.pos.z] = [now.x, now.z];
      c.yaw = v.solid.yaw;
      takeKnock(c.skid, k, c.yaw, wheel);
      c.dents += bang(v, k);
      if (c.dents > DENTS.stop) c.flats = Math.max(c.flats, FLAT.stop);
      if (wheel) Object.assign(wheel, { x: c.pos.x, z: c.pos.z, yaw: c.yaw });
    }
  }
  const at = new THREE.Vector3();
  const now = new THREE.Vector3();

  /** solo il capo: le sbandate vanno avanti un passo (contro un muro finiscono) */
  function skid(crews: Iterable<Crew>, dt: number) {
    for (const c of crews) {
      if (c.gone || (!c.skid.x && !c.skid.z && !c.skid.spin)) continue;
      const s = stepSkid(c.skid, dt);
      now.set(c.pos.x + s.x, c.pos.y, c.pos.z + s.z);
      if (nav.walkClear(c.pos, now)) c.pos.set(now.x, nav.heightAt(now.x, now.z), now.z);
      else c.skid.x = c.skid.z = 0;
      c.yaw += s.yaw;
      if (c.drive) Object.assign(c.drive.wheel, { x: c.pos.x, z: c.pos.z, yaw: c.yaw });
    }
  }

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
    const solid = createCarBody(phys, at, yaw, (b) => touch.has(b));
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
      solid,
      loose: 0,
      dents: 0,
      bangAt: -9,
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
    c.solid.dispose();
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
  const goal = new THREE.Vector3();
  function rollCars(dt: number) {
    touching();
    for (const c of cars.values()) {
      const host = d.isHost();
      if (!host) {
        const k = c.solid.knock();
        if (Math.hypot(k.x, k.z) > 0.3) c.loose = 0.6;
        bang(c, k);
      }
      c.loose -= dt;
      const [x, z] = [c.obj.position.x, c.obj.position.z];
      c.solid.at(c.obj.position);
      c.yaw = c.solid.yaw;
      // dal capo arriva a scatti: ci va un po' per volta. Appena urtata, prima finisce di sbandare
      const ease = host ? 1 : Math.min(1, dt * 8);
      goal.copy(c.obj.position).lerp(c.to, ease);
      goal.y = nav.heightAt(c.obj.position.x, c.obj.position.z);
      c.solid.go(
        c.obj.position.distanceTo(c.to) > 8 ? c.to : goal,
        c.yaw + wrapAngle(c.toYaw - c.yaw) * ease,
        dt,
        !host && c.loose > 0 ? Math.min(1, dt * 4) : 1,
      );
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

  /** lampeggianti: su una da buttare non girano più */
  function flash() {
    const on = Math.floor(st.clock * 3) % 2 === 0;
    for (const c of cars.values()) {
      c.light.pos.set(c.obj.position.x, 2.3, c.obj.position.z);
      const dead = c.dents > DENTS.stop;
      c.lampA.visible = on && !dead;
      c.lampB.visible = !on && !dead;
      if (dead) c.light.col.set(0, 0, 0);
      else c.light.col.set(on ? 0.3 : 0.1, on ? 0.5 : 0.2, on ? 1.8 : 0.6);
    }
  }

  return { removeCar, placeCar, feel, skid, lights, cars, rollCars, flash, tyres };
}

export type Patrols = ReturnType<typeof createPatrols>;
