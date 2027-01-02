import * as THREE from 'three';
import {
  WEAPONS,
  wrapAngle,
  type GroceryId,
  type Held,
  type ItemKind,
  type PlayerState,
  type Weapon,
} from '@game/shared';
import { makeItemModel } from '../items/itemModels';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import { HAND } from '../assets/gente';
import { RELOAD9, othersReload } from './reload9';
import { ACTS, CARRYING, bodyAct, bodyWork, type Act, type Arm, type Work } from './gestures';
import { handGun } from './handGun';
import { makePuppetRig } from './puppet';
import { sitOn, type Seated } from './sit';
import { salameInFist, startSnack, toForearm, type Snacking } from './snack';
import { createWobble, type Wobble } from './wobble';
import { couchSeats, type CouchSeat } from '../world/garage/layout';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const tilt = new THREE.Quaternion();
const STEP = 1 / 12; // i pupazzi si muovono a passo uno, come lo stop-motion

interface Puppet {
  obj: THREE.Group;
  body: THREE.Group;
  target: THREE.Vector3;
  yaw: number;
  role: string | null;
  /** ruolo e vestiti con cui è stato fatto il pupazzo: se cambiano, si rifà */
  look: string;
  carry: ItemKind | null;
  carryObj: THREE.Object3D | null;
  /** la roba trascinata: nel mondo, dove la tiene davvero (null = in mano al pupazzo) */
  held: { pos: THREE.Vector3; rot: THREE.Quaternion } | null;
  wobble: Wobble;
  arms: { s?: THREE.Object3D; d?: THREE.Object3D };
  elbows: (THREE.Object3D | undefined)[];
  /** angolo della bocca (dalla testa) e palmo della destra (dalla spalla) */
  mouth: THREE.Vector3;
  palm: THREE.Vector3;
  /** sigaretta in bocca */
  cig: THREE.Object3D | null;
  /** il secchio preso in testa (game/night/bucket.ts), e quando se lo leva */
  bucket: { obj: THREE.Object3D; until: number } | null;
  head?: THREE.Object3D;
  weapon: Weapon | null;
  weaponObj: THREE.Object3D | null;
  /** bocca dell'arma, nel suo sistema */
  muzzle: THREE.Vector3;
  /** dove punta (rad in su), rinculo, sta ricaricando */
  pitch: number;
  kick: number;
  reload: boolean;
  /** quando ha cominciato a ricaricare (ms), e i pezzi della 9mm che si muovono */
  reloadAt: number;
  parts: Record<string, THREE.Object3D> | null;
  crouch: boolean;
  /** il gesto che sta facendo e da quando (ms); il lavoro tenendo E */
  act: { kind: Act; at: number } | null;
  work: Work | null;
  /** quello che sta mangiando o bevendo, e il salame che offre al cane */
  snack: Snacking | null;
  lure: THREE.Object3D | null;
  /** il Forte che tiene qualcuno: braccia in avanti */
  lifting: boolean;
  /** seduto nel garage: dove, e la testa com'è da dritta */
  couch: { seat: CouchSeat; pose: Seated; head: THREE.Quaternion } | null;
  /** finché è a terra (caduta) il pupazzo non si vede: c'è il suo ragdoll */
  downUntil: number;
}

/** Gli altri giocatori come pupazzi di plastilina, con il colore della tuta del loro ruolo. */
export function createRemotePlayers(scene: THREE.Scene, selfId: string) {
  const puppets = new Map<string, Puppet>();
  let acc = 0;
  /** la banda ha i mirini montati sulle 9mm */
  let optics = false;

  const setCarry = (e: Puppet, kind: ItemKind | null) => {
    if (e.carry === kind) return;
    e.carryObj?.removeFromParent();
    e.carry = kind;
    e.carryObj = null;
    // la posa era di quello di prima: se resta, setHeld crede il nuovo già nel mondo e lo lascia attaccato al pupazzo
    e.held = null;
    if (!kind) return;
    const m = makeItemModel(kind);
    m.position.set(0, 0.75, -0.45);
    e.body.add(m);
    e.carryObj = m;
  };

  /** l'arma che l'Armato ha in mano, puntata davanti */
  const setWeapon = (e: Puppet, w: Weapon | null) => {
    if (e.weapon === w) return;
    e.weaponObj?.removeFromParent();
    e.weapon = w;
    const gun = w ? handGun(w, optics) : null;
    e.weaponObj = gun?.group ?? null;
    e.parts = gun?.parts ?? null;
    if (gun) e.muzzle.copy(gun.muzzle);
    if (!e.weaponObj) {
      // le braccia tornano a dondolare (il fianco lo rimette characters/wobble.ts)
      for (const a of [e.arms.s, e.arms.d]) a?.rotation.set(0, 0, 0);
      return;
    }
    // l'impugnatura nel palmo della destra
    e.weaponObj.position.copy(e.palm);
    e.arms.d?.add(e.weaponObj);
    aim(e);
  };
  /** braccia tese in avanti: una per la pistola, tutt'e due (che si incontrano) per la doppietta */
  const aim = (e: Puppet) => {
    if (!e.weapon || !e.weaponObj) return;
    const both = e.weapon === 'fucile' || e.weapon === 'mitra9';
    // l'arma segue lo sguardo e scatta in su a ogni colpo; ricaricando si abbassa e la sinistra lavora sotto
    const nine = e.weapon === 'pistola9' || e.weapon === 'mitra9' ? e.weapon : null;
    // non si sa se era vuoto: la durata è una via di mezzo
    const p =
      e.reload && nine
        ? Math.min(1, (performance.now() - e.reloadAt) / (WEAPONS[nine].reload * 900))
        : 1;
    const at = p < 1 ? othersReload(p) : null;
    const clip = e.parts?.['caricatore'];
    if (clip && nine) clip.visible = p >= 1 || p < RELOAD9[nine].out || p > 0.56;
    const up = at
      ? THREE.MathUtils.clamp(e.pitch, -0.5, 0.5) + at[2]!
      : e.reload && !nine
        ? -0.35
        : THREE.MathUtils.clamp(e.pitch, -1.1, 1.1) +
          e.kick * (e.weapon === 'fucile' ? 0.6 : e.weapon === 'mitra9' ? 0.12 : 0.35);
    for (const b of e.elbows) b?.rotation.set(0, 0, 0);
    e.arms.d?.rotation.set(1.42 + up, both ? 0.45 : 0.05, 0, 'YXZ');
    if (at) e.arms.s?.rotation.set(at[0]! + e.pitch * 0.5, at[1]!, 0, 'YXZ');
    else if (e.reload && !nine)
      e.arms.s?.rotation.set(0.85 + Math.sin(performance.now() / 130) * 0.3, -0.6, 0, 'YXZ');
    else if (both) e.arms.s?.rotation.set(1.36 + up, -0.6, 0, 'YXZ');
    if (e.arms.d)
      e.weaponObj.quaternion
        .copy(e.arms.d.quaternion)
        .invert()
        .multiply(tilt.setFromAxisAngle(X, up))
        .multiply(tilt.setFromAxisAngle(Z, -(at?.[3] ?? 0)));
  };

  /** con la posa la roba va nel mondo e la si insegue piano; senza, torna in mano al pupazzo */
  const setHeld = (e: Puppet, h: Held | undefined) => {
    const m = e.carryObj;
    if (!m) return;
    if (!h) {
      if (e.held) {
        e.held = null;
        e.body.add(m);
        m.position.set(0, 0.75, -0.45);
        m.quaternion.identity();
      }
      return;
    }
    if (!e.held) {
      e.held = { pos: new THREE.Vector3(...h.pos), rot: new THREE.Quaternion(...h.rot) };
      scene.add(m);
      m.position.copy(e.held.pos);
      m.quaternion.copy(e.held.rot);
    } else {
      e.held.pos.set(...h.pos);
      e.held.rot.set(...h.rot);
    }
  };

  /** un braccio verso una posa: 0 sinistro, 1 destro */
  const bend = (e: Puppet, side: 0 | 1, [x, y, elbow]: Arm, k: number) => {
    const arm = side ? e.arms.d : e.arms.s;
    const fore = e.elbows[side];
    const to = (from: number, v: number) => from + (v - from) * k;
    if (arm)
      arm.rotation.set(
        to(arm.rotation.x, x),
        to(arm.rotation.y, side ? y : -y),
        to(arm.rotation.z, 0),
        'YXZ',
      );
    if (fore) fore.rotation.set(to(fore.rotation.x, elbow), 0, 0);
  };
  /** quello che fa con le mani: la roba portata, il lavoro tenendo E, un gesto. Con un'arma la destra resta lì */
  const useHands = (e: Puppet, now: number) => {
    const sides = e.weapon ? ([0] as const) : ([0, 1] as const);
    if (e.carry && !e.weapon) for (const s of sides) bend(e, s, CARRYING, 1);
    if (e.work) for (const s of sides) bend(e, s, bodyWork(e.work, now / 1000, s ? 1 : -1), 1);
    if (e.snack) {
      const { snack } = e;
      const pos = e.obj.position;
      if (snack.tick(STEP, [pos.x, pos.y + 1.4, pos.z]) || e.work) {
        snack.drop();
        e.snack = null;
        // chi cammina rimette giù le braccia da sé, ma non i gomiti
        for (const b of e.elbows) b?.rotation.set(0, 0, 0);
        return;
      }
      const main = e.weapon ? 0 : 1;
      bend(e, main, snack.arm(), snack.weight());
      if (!e.weapon && snack.side) bend(e, 0, snack.otherArm(), snack.weight());
      return;
    }
    if (!e.act) return;
    const { time, both } = ACTS[e.act.kind];
    const t = (now - e.act.at) / 1000 / time;
    if (t >= 1) return void (e.act = null);
    const { arm, weight } = bodyAct(e.act.kind, t);
    for (const s of both ? sides : [sides.at(-1)!]) bend(e, s, arm, weight);
  };

  /** seduto: il corpo sta sul cuscino, e la testa va dove guarda lui */
  const sitStill = (e: Puppet, { seat, pose, head }: NonNullable<Puppet['couch']>) => {
    e.obj.position.copy(seat.at);
    e.obj.rotation.y = seat.yaw;
    pose.hands(...pose.rest);
    const turn = THREE.MathUtils.clamp(wrapAngle(e.yaw - seat.yaw + Math.PI / 2), -1.2, 1.2);
    e.head?.quaternion.copy(head).multiply(tilt.setFromAxisAngle(Y, turn));
  };

  return {
    /** durante una scenetta nel garage (game/filippVisit.ts) gli altri non stanno davanti alla telecamera */
    hidden: false,
    /** da qui in poi le 9mm in mano agli altri hanno il mirino */
    set optics(on: boolean) {
      if (on === optics) return;
      optics = on;
      for (const e of puppets.values()) {
        const w = e.weapon;
        setWeapon(e, null);
        setWeapon(e, w);
      }
    },
    apply(players: PlayerState[]) {
      const seen = new Set<string>();
      for (const p of players) {
        if (p.id === selfId || p.pos[1] < -50) continue;
        seen.add(p.id);
        let e = puppets.get(p.id);
        const look = `${p.role}:${JSON.stringify(p.outfit ?? null)}:${p.sit ?? ''}`;
        if (e && e.look !== look) {
          scene.remove(e.obj);
          e.carryObj?.removeFromParent();
          e = undefined;
        }
        if (!e) {
          const obj = new THREE.Group();
          const rig = makePuppetRig(p.role, true, p.outfit);
          const body = rig.group;
          obj.add(body);
          const seat = p.sit === undefined ? undefined : couchSeats()[p.sit];
          obj.position.set(...p.pos);
          scene.add(obj);
          e = {
            obj,
            body,
            target: new THREE.Vector3(),
            yaw: 0,
            role: p.role,
            look,
            carry: null,
            carryObj: null,
            held: null,
            wobble: createWobble(rig.tags),
            arms: { s: rig.tags['braccio-s'], d: rig.tags['braccio-d'] },
            elbows: [rig.tags['avambraccio-s'], rig.tags['avambraccio-d']],
            mouth: rig.mouth,
            palm: rig.palm,
            cig: null,
            bucket: null,
            head: rig.tags['testa'],
            weapon: null,
            weaponObj: null,
            muzzle: new THREE.Vector3(),
            pitch: 0,
            kick: 0,
            reload: false,
            reloadAt: 0,
            parts: null,
            crouch: false,
            lifting: false,
            couch: seat
              ? {
                  seat,
                  pose: sitOn(rig, seat.kind, seat.n),
                  head: rig.tags['testa']!.quaternion.clone(),
                }
              : null,
            act: null,
            work: null,
            snack: null,
            lure: null,
            downUntil: 0,
          };
          puppets.set(p.id, e);
        }
        e.target.set(...p.pos);
        e.yaw = p.yaw;
        e.crouch = !!p.crouch;
        e.pitch = p.pitch ?? 0;
        if (p.reload && !e.reload) e.reloadAt = performance.now();
        e.reload = !!p.reload;
        if (e.lifting && !p.lift) for (const a of [e.arms.s, e.arms.d]) a?.rotation.set(0, 0, 0);
        e.lifting = !!p.lift;
        e.work = p.work ?? null;
        if ((e.work === 'feed' && p.role !== 'fred') !== !!e.lure) {
          e.lure?.removeFromParent();
          e.lure = e.lure ? null : toForearm(salameInFist(), HAND);
          if (e.lure) e.elbows[1]?.add(e.lure);
        }
        setCarry(e, p.carry);
        setHeld(e, p.held);
        setWeapon(e, p.weapon ?? null);
        if (!!p.smoke !== !!e.cig) {
          e.cig?.removeFromParent();
          e.cig = p.smoke ? assetMesh('sigaretta', { fine: true }).group : null;
          e.cig?.position.copy(e.mouth);
          e.cig?.rotation.set(0.1, -0.5, 0);
          e.cig?.scale.setScalar(1.7);
          if (e.cig) e.head?.add(e.cig);
        }
        // a terra: resta nascosto finché lo dice lui, poi ricompare subito in piedi
        if (p.down) e.downUntil = Math.max(e.downUntil, performance.now() + 250);
      }
      for (const [id, e] of puppets) {
        if (seen.has(id)) continue;
        scene.remove(e.obj);
        e.carryObj?.removeFromParent();
        puppets.delete(id);
      }
    },
    update(dt: number) {
      // la roba trascinata si muove liscia, non a scatti come i pupazzi
      for (const e of puppets.values())
        if (e.held && e.carryObj) {
          const k = Math.min(1, dt * 12);
          e.carryObj.position.lerp(e.held.pos, k);
          e.carryObj.quaternion.slerp(e.held.rot, k);
        }
      acc += dt;
      if (acc < STEP) return;
      acc %= STEP;
      const now = performance.now();
      for (const e of puppets.values()) {
        const up = now > e.downUntil;
        if (e.bucket && now > e.bucket.until) {
          e.bucket.obj.removeFromParent();
          e.bucket = null;
        }
        // si rialza dove è finito, non dove era caduto
        if (up && !e.obj.visible) e.obj.position.copy(e.target);
        e.obj.visible = up && !this.hidden;
        if (e.couch) {
          sitStill(e, e.couch);
          useHands(e, now);
          continue;
        }
        e.obj.position.lerp(e.target, 0.6);
        e.obj.rotation.y = e.yaw;
        // camminata a scatti (passo uno), ma con i pezzi che dondolano sulle molle
        e.wobble.update(STEP, e.obj.position, e.yaw, undefined, e.crouch);
        if (e.carryObj && !e.held) e.carryObj.position.y = e.crouch ? 0.48 : 0.75;
        aim(e);
        if (e.weapon && e.head) e.head.rotation.x += e.pitch * 0.5;
        e.kick *= 0.45;
        useHands(e, now);
        if (e.lifting) {
          for (const b of e.elbows) b?.rotation.set(0, 0, 0);
          e.arms.s?.rotation.set(1.7, -0.3, 0, 'YXZ');
          e.arms.d?.rotation.set(1.7, 0.1, 0, 'YXZ');
        }
      }
    },
    /** i compagni in piedi (piedi) */
    standing: () => [...puppets.values()].filter((e) => e.obj.visible).map((e) => e.obj.position),
    /** ha fatto un gesto con le mani */
    act(id: string, kind: Act) {
      const e = puppets.get(id);
      if (e) e.act = { kind, at: performance.now() };
    },
    /** mangia o beve qualcosa dello Sputnik */
    snack(id: string, what: GroceryId) {
      const e = puppets.get(id);
      if (!e) return;
      e.snack?.drop();
      e.act = null;
      e.snack = startSnack(what, (k, pos) => sfx.munch(k, pos));
      e.elbows[e.weapon ? 0 : 1]?.add(toForearm(e.snack.main, HAND));
      if (e.snack.side && !e.weapon) e.elbows[0]?.add(toForearm(e.snack.side, HAND));
    },
    /** ha sparato: l'arma gli scatta in su */
    shot(id: string) {
      const e = puppets.get(id);
      if (!e) return;
      e.kick = 1;
      aim(e);
    },
    /** la bocca dell'arma di un compagno, nel mondo (null se non si vede) */
    muzzle(id: string) {
      const e = puppets.get(id);
      if (!e?.weaponObj || !e.obj.visible) return null;
      e.weaponObj.updateWorldMatrix(true, false);
      return e.weaponObj.localToWorld(e.muzzle.clone());
    },
    /** la bocca di un compagno che fuma, nel mondo (null se non si vede) */
    mouth(id: string) {
      const e = puppets.get(id);
      if (!e?.cig || !e.obj.visible) return null;
      return e.cig.getWorldPosition(new THREE.Vector3());
    },
    /** un secchio in testa per qualche secondo */
    bucket(id: string, seconds: number) {
      const e = puppets.get(id);
      if (!e?.head) return;
      e.bucket?.obj.removeFromParent();
      const obj = assetMesh('trappola-secchio', { variant: 'testa', fine: true }).group;
      obj.scale.set(1.9, 1.5, 1.9); // le teste sono grosse, col cappello di più
      obj.position.set(0, e.mouth.y + 0.43, 0);
      obj.rotation.set(0.05, Math.PI / 2, -0.07);
      e.head.add(obj);
      e.bucket = { obj, until: performance.now() + seconds * 1000 };
    },
    /** è caduto: per un po' al suo posto c'è il ragdoll */
    knockDown(id: string, seconds: number) {
      const e = puppets.get(id);
      if (e) e.downUntil = performance.now() + seconds * 1000;
    },
    get count() {
      return puppets.size;
    },
    positions() {
      return [...puppets.values()].map((e) => e.obj.position);
    },
    dispose() {
      for (const e of puppets.values()) {
        scene.remove(e.obj);
        e.carryObj?.removeFromParent();
      }
      puppets.clear();
    },
  };
}
