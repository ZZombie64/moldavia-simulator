import * as THREE from 'three';
import { GUARD_AIM_MS, L, shedGuard } from '@game/shared';
import { assetMesh } from '../assets';
import { lieDown } from '../assets/gente';
import { civilGun, type CivilGun } from '../npc/civilGun';
import { yawTo } from '../npc/patrol';
import type { VillaInfo } from '../world/apartments/villa';

// Il nonno di guardia (docs/design.md, «Le villette», colpo 3): in qualche villetta, d'estate, il nonno dorme sulla
// branda del capanno per fare la guardia all'orto (shedGuard in shared/items.ts, uguale per tutti), e in casa non
// c'è. Ha il sonno leggero: chi gli gira attorno al capanno, o la macchina che entra in cortile, lo sveglia. Lo
// dice al server chi l'ha svegliato (come la portinaia); da sveglio esce sulla porta del capanno e grida, e la
// casa si sveglia. Col fucile prende la mira su chi l'ha svegliato e spara due colpi: chi è mirato dice se l'ha
// preso (vicino e in vista), il server decide (room.guard, room.guardShot).

/** il capanno nelle coordinate della casa (world/apartments/villa.ts), la branda e la porta (cortile.py) */
const SHED = { x: -6.2, z: 5.9 };
const BED = { x: -6.9, z: 5.8 };
const DOOR = { x: -4.6, z: 5.9 };
/** quanto vicino lo sveglia chi passa (m), in piedi e accucciato, e in quanto (s) [proposta] */
const HEAR = 5.5,
  HEAR_CROUCH = 2.2,
  WAKE = 3;
/** la macchina che si muove in cortile lo sveglia prima */
const HEAR_CAR = 12;
/** fin dove arriva la doppietta (m) */
const RANGE = 18;

interface Guard {
  apt: string;
  armed: boolean;
  gun: CivilGun | null;
  sleeper: THREE.Object3D;
  standing: THREE.Object3D;
  tags: Record<string, THREE.Group>;
  shed: THREE.Vector3;
  door: THREE.Vector3;
  face: number;
  awake: boolean;
  heard: number;
  sent: boolean;
  aim: string | null;
  aimAt: number;
  fired: boolean;
}

export interface ShedGuardDeps {
  scene: THREE.Scene;
  villas: VillaInfo[];
  seed: number;
  heightAt(x: number, z: number): number;
  /** c'è un muro fra due punti */
  blocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
}

export function createShedGuards(d: ShedGuardDeps) {
  const list: Guard[] = [];
  const ground = (v: VillaInfo, x: number, z: number) => {
    const p = v.world(x, z);
    p.y = d.heightAt(p.x, p.z);
    return p;
  };
  for (const v of d.villas) {
    const roll = shedGuard(d.seed, v.apt);
    if (!roll) continue;
    // a letto la testa va a -x: girato di un quarto la testa va verso z +, lungo la branda
    const s = assetMesh('abitante', { variant: 'nonno' });
    lieDown(s, 'letto');
    s.group.add(assetMesh('coperta', { variant: 'letto' }).group);
    s.group.position.copy(ground(v, BED.x, BED.z)).add(new THREE.Vector3(0, -0.12, 0));
    s.group.rotation.y = v.turn + Math.PI / 2;
    d.scene.add(s.group);
    const st = assetMesh('abitante', { variant: 'nonno' });
    const gun = roll.armed ? civilGun(st.tags, 'fucileCaccia') : null;
    const door = ground(v, DOOR.x, DOOR.z);
    st.group.position.copy(door);
    st.group.rotation.y = v.turn;
    st.group.visible = false;
    d.scene.add(st.group);
    list.push({
      apt: v.apt,
      armed: roll.armed,
      gun,
      sleeper: s.group,
      standing: st.group,
      tags: st.tags,
      shed: ground(v, SHED.x, SHED.z),
      door,
      face: v.turn,
      awake: false,
      heard: 0,
      sent: false,
      aim: null,
      aimAt: 0,
      fired: false,
    });
  }
  const byApt = new Map(list.map((g) => [g.apt, g]));
  const eye = new THREE.Vector3();
  const head = new THREE.Vector3();

  return {
    list,
    /** il server: è sveglio (e mira a `aim`, se ha il fucile) */
    wake(apt: string, aim: string | undefined) {
      const g = byApt.get(apt);
      if (!g) return;
      g.awake = true;
      g.sleeper.visible = false;
      g.standing.visible = true;
      g.aim = aim ?? null;
      g.aimAt = performance.now();
      g.fired = false;
    },
    /** ha sparato: abbassa il fucile finché il server non gli dà un altro bersaglio */
    shot(apt: string) {
      const g = byApt.get(apt);
      if (g) g.aim = null;
    },
    /** da dove parte il colpo */
    muzzle(apt: string) {
      const g = byApt.get(apt);
      if (g?.gun) return g.gun.muzzle();
      return g ? g.door.clone().add(new THREE.Vector3(0, 1.4, 0)) : null;
    },
    /**
     * Ogni fotogramma: chi è vicino al capanno lo sveglia (lo dico io, per me), la mira. Torna la villetta del
     * nonno da svegliare e, se mi mirava e il tempo è finito, il colpo (preso o no).
     */
    update(
      dt: number,
      me: { id: string; feet: THREE.Vector3; crouching: boolean; out: boolean },
      car: { pos: THREE.Vector3; speed: number } | null,
      where: (id: string) => THREE.Vector3 | null,
    ) {
      let woke: string | null = null;
      let fire: { apt: string; hit: boolean } | null = null;
      for (const g of list) {
        if (!g.awake) {
          if (g.sent || me.out) continue;
          const dist = Math.hypot(me.feet.x - g.shed.x, me.feet.z - g.shed.z);
          const near =
            Math.abs(me.feet.y - g.shed.y) < 2 && dist < (me.crouching ? HEAR_CROUCH : HEAR);
          const engine =
            !!car &&
            car.speed > 0.5 &&
            Math.hypot(car.pos.x - g.shed.x, car.pos.z - g.shed.z) < HEAR_CAR;
          g.heard = Math.max(0, g.heard + (near || engine ? dt * (engine ? 1.5 : 1) : -dt * 0.5));
          if (g.heard >= WAKE) {
            g.sent = true;
            woke = g.apt;
          }
          continue;
        }
        // in piedi sulla porta: guarda chi mira, o verso la casa
        const target = g.aim ? where(g.aim) : null;
        if (target) g.face = yawTo(g.door, target);
        g.standing.rotation.y = g.face;
        const aiming = !!g.aim && g.armed;
        if (aiming && target)
          g.gun?.aim(
            Math.atan2(target.y - g.door.y - 0.2, Math.max(1, target.distanceTo(g.door))),
            Math.min(1, (performance.now() - g.aimAt) / GUARD_AIM_MS),
          );
        else g.gun?.carry();
        if (g.aim === me.id && !g.fired && performance.now() - g.aimAt >= GUARD_AIM_MS) {
          g.fired = true;
          eye.copy(g.door).setY(g.door.y + 1.5);
          head.copy(me.feet).setY(me.feet.y + 1.5);
          const hit = !me.out && eye.distanceTo(head) < RANGE && !d.blocked(eye, head);
          fire = { apt: g.apt, hit };
        }
      }
      return { woke, fire };
    },
    /** mira me: la scritta per chi ha la doppietta puntata addosso */
    aimingAt(id: string) {
      return list.some((g) => g.awake && g.armed && g.aim === id);
    },
    warning() {
      return L(
        'Il nonno del capanno ti punta la doppietta: via dalla sua vista!',
        'The grandpa in the shed is aiming his shotgun at you: get out of sight!',
        'El abuelo del cobertizo te apunta con la escopeta: ¡fuera de su vista!',
      );
    },
    dispose() {
      for (const g of list) d.scene.remove(g.sleeper, g.standing);
    },
  };
}
