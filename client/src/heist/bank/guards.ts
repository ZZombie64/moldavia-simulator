import * as THREE from 'three';
import {
  BANK_H,
  type GuardNet,
  type HeistState,
  PAGER,
  type Vec3,
  bankWorld,
  inBank,
  mulberry32,
  wrapAngle,
} from '@game/shared';
import { assetMesh } from '../../assets';
import { inHand } from '../../assets/gente';
import { sfx } from '../../audio/sfx';
import { createRagdoll } from '../../characters/ragdoll';
import { createGuardAnim, longGun } from '../guardAnim';
import { BIG, type BankDeps, type Man, UP, V } from './kit';
import type { Stage } from './stage';

/** Le guardie: compaiono, camminano, prendono i colpi, cadono, finiscono nei sacchi. */
export function createGuards(d: BankDeps, stage: Stage) {
  const { fling, clang, letGo, st, bodies, men, pushes, feel, sacks, floorY, to } = stage;

  /** il cercapersone che lampeggia accanto a chi è a terra */
  const pagers = new Map<string, THREE.Object3D>();

  const look = (k: string, kind: GuardNet['kind']) => {
    const n = [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    return {
      id: `guardia-banca-${kind}`,
      rnd: () => mulberry32(n),
    };
  };

  const spawn = (net: GuardNet): Man => {
    const l = look(net.k, net.kind);
    const mesh = assetMesh(l.id, { rnd: l.rnd() });
    const tank = net.kind === 'tank';
    const gun = assetMesh(
      tank ? 'mitragliatrice-tank' : longGun(net.kind) ? 'mitraglietta9' : 'pistola9',
    );
    if (tank) mesh.group.scale.setScalar(BIG);
    const visor = tank && !net.bare ? assetMesh('visiera-tank').group : null;
    if (visor) mesh.tags['testa']!.add(visor);
    // la canna lungo il braccio
    gun.group.rotation.set(-Math.PI / 2, 0, 0);
    inHand(mesh.tags, gun.group, [0, 0, 0]);
    const muzzle = new THREE.Object3D();
    if (gun.anchors['bocca']) muzzle.position.copy(gun.anchors['bocca']);
    gun.group.add(muzzle);
    const at = V(bankWorld({ x: net.x, z: net.z }));
    mesh.group.position.copy(at);
    d.scene.add(mesh.group);
    const man: Man = {
      net,
      mesh,
      visor,
      anim: createGuardAnim({
        tags: mesh.tags,
        kind: net.kind,
        gun,
        onBreak(p) {
          d.gunfx.burst(p, 'scudo');
          // quello che resta gli cade davanti ai piedi
          const o = assetMesh('scudo-antisommossa', { variant: 'rotto' }).group;
          o.position.copy(p);
          d.gunfx.toss(o, fling(1.2), clang);
        },
        onBare() {
          if (!man.visor) return;
          d.gunfx.burst(
            man.visor.getWorldPosition(new THREE.Vector3()).setY(man.pos.y + 1.75),
            'corazza',
          );
          letGo(man.visor, fling(3.4));
          man.visor = null;
        },
        onSpin: () => sfx.spin(man.pos.toArray() as Vec3, 1),
      }),
      gun: gun.group,
      muzzle,
      window: gun.anchors['finestra'] ?? new THREE.Vector3(),
      pos: at,
      to: at.clone(),
      yaw: net.yaw,
      pitch: 0,
      shove: new THREE.Vector3(),
      walked: 0,
      drop: fromAbove(net) ? BANK_H - 1.6 : 0,
      fallV: 0,
    };
    return man;
  };

  /** è appena comparso sotto una grata aperta da poco: si è calato da lì */
  const fromAbove = (n: GuardNet) =>
    !!st.inside?.holes.some(
      (o) =>
        o.vent &&
        d.now() - Math.max(o.warn, st.h?.breaches[st.inside!.holes.indexOf(o)] ?? 0) < 5000 &&
        Math.hypot(o.b.x - n.x, o.b.z - n.z) < 1.3,
    );

  const kinds = new Map<string, GuardNet['kind']>();

  /** a terra: dal modello al ragdoll, con la spinta del colpo */
  const fall = (k: string, f: { at: Vec3; yaw: number }) => {
    if (bodies.has(k)) return;
    const m = men.get(k);
    const l = look(k, m?.net.kind ?? kinds.get(k) ?? 'giovane');
    if (m) {
      // l'arma, lo scudo e la visiera cadono per conto loro
      const away = (pushes.get(k)?.clone() ?? new THREE.Vector3()).clampLength(0, 2).setY(1.4);
      if (m.gun.visible) letGo(m.gun, away.clone());
      const shield = m.anim.dropShield();
      if (shield) letGo(shield, away.clone());
      if (m.visor) letGo(m.visor, away.clone().setY(2.6));
      if (m.net.kind === 'tank' && st.me) feel?.quake(1 - m.pos.distanceTo(st.me.feet) / 14);
      d.scene.remove(m.mesh.group);
      men.delete(k);
    }
    bodies.set(
      k,
      createRagdoll(
        d.phys,
        d.scene,
        m ? m.pos.clone() : V(f.at),
        m?.yaw ?? f.yaw,
        { id: l.id, person: '', rnd: l.rnd(), scale: l.id.endsWith('-tank') ? BIG : undefined },
        pushes.get(k) ?? new THREE.Vector3(0, 1, 0),
        undefined,
        // ci si cammina attraverso: in un corridoio pieno di caduti non si resta incastrati
        true,
      ),
    );
  };

  /** il corpo sparisce lì dove si era fermato, e resta il sacco */
  const sack = (k: string, f: { at: Vec3; yaw: number }) => {
    if (sacks.has(k)) return;
    const o = assetMesh('sacco-cadavere').group;
    const body = bodies.get(k);
    // dove dice il server: lì lo cercano anche guardie e telecamere
    o.position.set(f.at[0], floorY, f.at[2]);
    o.rotation.y = f.yaw;
    d.scene.add(o);
    sacks.set(k, o);
    body?.dispose();
    bodies.delete(k);
    sfx.tape(o.position.toArray() as Vec3);
  };

  /** i sacchi si spostano: in spalla e nei cassoni non si vedono, posati stanno dove li hanno lasciati */
  const placeSacks = (was: HeistState | null) => {
    for (const [k, o] of sacks) {
      const f = st.h?.fallen[k];
      if (!f) continue;
      o.visible = !f.by && f.hid === undefined;
      if (was?.fallen[k]?.by && !f.by) {
        o.position.set(f.at[0], floorY, f.at[2]);
        sfx.thud(o.position.toArray() as Vec3, 0.4);
      }
    }
  };

  /** dov'è una guardia a terra, corpo o sacco */
  const lies = (k: string) => {
    const by = st.h?.fallen[k]?.by;
    if (by) {
      const o = by === st.me?.id ? null : d.others().find((q) => q.id === by);
      return o ? V(o.pos).setY(o.pos[1] + 1) : (st.me?.feet.clone().setY(st.me.feet.y + 1) ?? null);
    }
    return (
      bodies.get(k)?.torso.clone() ??
      sacks
        .get(k)
        ?.position.clone()
        .setY(floorY + 0.25)
    );
  };

  /** la botta di un colpo: da che parte arriva (dir) e dove entra (at), visti da lui */
  function jolt(m: Man, dir: THREE.Vector3, at: THREE.Vector3, head: boolean, stop: boolean) {
    const side = at.clone().sub(m.pos).applyAxisAngle(UP, -m.yaw).x / 0.27;
    m.anim.struck(
      dir.clone().applyAxisAngle(UP, -m.yaw),
      THREE.MathUtils.clamp(side, -1, 1),
      head,
      stop,
    );
    const k = m.net.kind === 'tank' ? 0.2 : stop ? 0.5 : 1;
    m.shove
      .addScaledVector(dir, 0.07 * k)
      .setY(0)
      .clampLength(0, 0.16);
  }

  function drawMan(m: Man, dt: number) {
    to.copy(m.pos);
    m.pos.lerp(m.to, Math.min(1, dt * 11));
    // i loro passi si sentono anche di là dal muro: si capisce dove sono
    m.walked += to.distanceTo(m.pos);
    if (m.walked > 0.72) {
      m.walked = 0;
      const fast = ['corre', 'controlla', 'scappa'].includes(m.net.mode);
      if (st.me && inBank(st.me.feet.toArray())) {
        const at = m.pos.toArray() as Vec3;
        sfx.step(true, at, fast);
        if (m.net.kind === 'tank') {
          // sotto il tank il pavimento trema, da vicino
          sfx.stomp(at);
          feel?.quake(0.75 * (1 - m.pos.distanceTo(st.me.feet) / 9));
        }
      }
    }
    m.yaw += wrapAngle(m.net.yaw - m.yaw) * Math.min(1, dt * 11);
    // chi è preso fa mezzo passo indietro e torna al suo posto
    m.shove.multiplyScalar(Math.exp(-7 * dt));
    if (m.drop > 0) {
      m.fallV += 14 * dt;
      m.drop = Math.max(0, m.drop - m.fallV * dt);
      if (!m.drop) sfx.thud(m.pos.toArray() as Vec3, 0.7);
    }
    m.mesh.group.position.copy(m.pos).add(m.shove);
    m.mesh.group.position.y += m.drop;
    m.mesh.group.rotation.y = m.yaw;
    const { mode, kind } = m.net;
    const loud = !!st.h?.loud;
    m.anim.update(dt, m.net, m.pos, m.yaw, m.pitch, loud);
    // chi ha le mani occupate l'arma ce l'ha nella fondina
    const busy = mode === 'preso' || mode === 'sabota';
    m.gun.visible = !busy && (loud || mode === 'spara' || mode === 'corre' || kind === 'tank');
  }

  /** il cercapersone per terra accanto al corpo, finché suona */
  function drawPagers() {
    const on = st.h?.loud ? {} : (st.h?.pagers ?? {});
    for (const [k, t] of Object.entries(on)) {
      const at = lies(k);
      if (!at) continue;
      let o = pagers.get(k);
      if (!o) {
        o = assetMesh('cercapersone').group;
        o.scale.setScalar(1.6);
        d.scene.add(o);
        pagers.set(k, o);
      }
      const ring = t - d.now() < PAGER.ms;
      const hop = ring ? Math.abs(Math.sin(performance.now() / 55)) * 0.02 : 0;
      o.position.set(at.x + 0.35, Math.max(floorY + 0.01, at.y - 0.25) + hop, at.z + 0.3);
      o.rotation.y = ring ? Math.sin(performance.now() / 40) * 0.2 : 0;
    }
    for (const [k, o] of pagers)
      if (!on[k]) {
        d.scene.remove(o);
        pagers.delete(k);
      }
  }

  return { sack, fall, placeSacks, kinds, spawn, jolt, drawMan, drawPagers, pagers, lies };
}

export type Guards = ReturnType<typeof createGuards>;
