import * as THREE from 'three';
import {
  GAS,
  type HeistState,
  L,
  PAGER,
  type ServerMessage,
  type Vec3,
  bankWorld,
  inBank,
} from '@game/shared';
import { assetMesh } from '../../assets';
import { sfx } from '../../audio/sfx';
import type { BankInterior } from '../interior';
import type { Guards } from './guards';
import { type BankDeps, V } from './kit';
import type { Stage } from './stage';

/** Quello che si rompe, fuma e suona: scintille, gas, grate e muri che cedono, campana, trapano, telefoni. */
export function createEffects(d: BankDeps, stage: Stage, guards: Guards) {
  const { st, feel, clang, men } = stage;
  const { lies } = guards;

  const gases: {
    at: THREE.Vector3;
    from: THREE.Vector3;
    t: number;
    can: THREE.Object3D;
    /** sbuffi già usciti, e fra quanto il prossimo */
    n: number;
    next: number;
  }[] = [];

  /** le bombolette in volo e il fumo che si allarga */
  const drawGas = (dt: number) => {
    let inIt = false;
    for (let i = gases.length - 1; i >= 0; i--) {
      const g = gases[i]!;
      const was = g.t;
      g.t += dt;
      const fly = Math.min(1, g.t / 1.1);
      g.can.position
        .lerpVectors(g.from, g.at, fly)
        .setY(THREE.MathUtils.lerp(g.from.y, g.at.y, fly) + Math.sin(fly * Math.PI) * 1.1);
      if (fly < 1) g.can.rotation.set(g.t * 9, 0, g.t * 7);
      if (was < 1.1 && fly >= 1) sfx.crash(g.at.toArray() as Vec3, 0.1);
      const life = g.t - 1.4;
      if (life > 0 && was - 1.4 <= 0) sfx.hiss(g.at.toArray() as Vec3, GAS.ms / 1000);
      const end = GAS.ms / 1000;
      const k = Math.max(0, Math.min(1, life / 1.4, (end - life) / 1.2));
      // il fumo copre giusto il cerchio che fa male (GAS.r): sbuffi larghi a girasole, dal basso fino agli occhi.
      // Smette di uscire un po' prima, così finisce quando finisce il gas
      g.next -= dt;
      if (life > 0 && life < end - 1.1 && g.next <= 0) {
        g.next = 0.07;
        const i = g.n++;
        const far = Math.sqrt(((i * 7) % 24) / 24) * (GAS.r - 0.6) * Math.max(0.2, k);
        const a = i * 2.4;
        d.gunfx.smoke.puff(
          new THREE.Vector3(
            g.at.x + Math.cos(a) * far,
            g.at.y + 0.3 + (i % 4) * 0.42,
            g.at.z + Math.sin(a) * far,
          ),
          {
            from: 0.9,
            to: 2,
            life: 2.4,
            vel: new THREE.Vector3(Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15),
            color: [0.8, 0.82, 0.72],
            thick: 0.62,
            whole: 0.75,
            lift: 0,
            floor: g.at.y,
            flat: 0.8,
            must: true,
          },
        );
      }
      if (
        k > 0.3 &&
        st.me &&
        Math.hypot(st.me.feet.x - g.at.x, st.me.feet.z - g.at.z) < GAS.r &&
        inBank(st.me.feet.toArray())
      )
        inIt = true;
      if (life < end) continue;
      d.scene.remove(g.can);
      gases.splice(i, 1);
    }
    feel?.choke(inIt && !st.me?.out, dt);
  };

  /** quello che si rompe o cede, da vedere: telecamere, porta forata dal trapano, trapano che si inceppa */
  const sparksOf = (was: HeistState, next: HeistState) => {
    if (!st.inside) return;
    for (const i of next.camsBroken) {
      const s = st.inside.cams[i]?.s;
      if (!s || was.camsBroken.includes(i)) continue;
      const out = new THREE.Vector3(Math.cos(s.yaw), 0, -Math.sin(s.yaw));
      d.gunfx.sparks(V(bankWorld(s)).addScaledVector(out, 0.25), out, 14, { smoke: 4, dark: true });
    }
    // la porta che cede si porta via anche il trapano: vale l'ultimo posto dove stava
    const tip = (st.lastTip = st.inside.drillTip() ?? st.lastTip);
    if (!tip) return;
    if (next.drill?.jam && !was.drill?.jam)
      d.gunfx.sparks(tip.at, tip.out, 18, { smoke: 7, dark: true });
    // la porta cede: la serratura sputa scintille e fumo
    if (was.drill && !next.drill && next.open.includes(was.drill.door))
      d.gunfx.sparks(tip.at, tip.out, 26, { smoke: 9 });
  };

  /** la campana (fitta appena scatta l'allarme, poi ogni tanto) e il trapano che lavora */
  let rung = 0;
  let nextBell = 0;
  let nextDrill = 0;
  let nextSpark = 0;
  let nextRing = 0;
  let nextPhone = 0;

  const noises = (dt: number) => {
    if (!st.h || !st.inside || d.isDay) return;
    if (st.h.loud && (nextBell -= dt) <= 0) {
      nextBell = ++rung < 8 ? 1.55 : 9;
      sfx.bell(bankWorld({ x: 0, y: 3, z: 0 }));
    }
    if ((nextRing -= dt) <= 0) {
      nextRing = 1.5;
      for (const [k, t] of Object.entries(st.h.pagers)) {
        const at = t - d.now() < PAGER.ms && lies(k);
        if (at) sfx.pager(at.toArray() as Vec3);
      }
    }
    if (st.h.event?.what === 'telefono' && (nextPhone -= dt) <= 0) {
      nextPhone = 3;
      sfx.phone(bankWorld(st.inside.plan.telefono));
    }
    // la punta che morde: scintille a sprazzi e un filo di fumo; inceppato, solo il motore che frigge
    if (st.h.drill && (nextSpark -= dt) <= 0) {
      const tip = (st.lastTip = st.inside.drillTip());
      const { jam } = st.h.drill;
      nextSpark = jam ? 0.5 : 0.09 + Math.random() * 0.16;
      if (tip && jam) d.gunfx.sparks(tip.at, tip.out, 0, { smoke: 1, dark: true });
      else if (tip) d.gunfx.sparks(tip.at, tip.out, 3, { smoke: Math.random() < 0.35 ? 1 : 0 });
    }
    if (st.h.drill && !st.h.drill.jam && (nextDrill -= dt) <= 0) {
      nextDrill = 1.1;
      sfx.vaultDrill(bankWorld({ ...st.inside.plan.trapani[st.h.drill.door], y: 1.1 }));
    }
  };

  /** grate che tremano e muri che stanno per saltare: rumore e polvere prima, poi i pezzi */
  const breaking: { o: BankInterior['holes'][number]; at: number; next: number; fresh: boolean }[] =
    [];

  function drawBreaches(dt: number) {
    for (let i = breaking.length - 1; i >= 0; i--) {
      const q = breaking[i]!;
      const { o } = q;
      const out = new THREE.Vector3(Math.cos(o.b.yaw), 0, -Math.sin(o.b.yaw));
      const mid = o.home.clone();
      if (!o.vent) mid.y += 1.2;
      const dust = (n: number, wide: number, to: number, speed: number) => {
        for (let k = 0; k < n; k++)
          d.gunfx.smoke.puff(
            mid
              .clone()
              .add(
                new THREE.Vector3(
                  (Math.random() - 0.5) * wide * (o.vent ? 1 : Math.abs(out.z) + 0.1),
                  o.vent ? -0.1 : (Math.random() - 0.5) * wide,
                  (Math.random() - 0.5) * wide * (o.vent ? 1 : Math.abs(out.x) + 0.1),
                ),
              )
              .addScaledVector(out, o.vent ? 0 : 0.15),
            {
              from: 0.15,
              to,
              life: 1.4,
              vel: o.vent
                ? new THREE.Vector3(0, -speed, 0)
                : out.clone().multiplyScalar(speed * (0.5 + Math.random())),
              color: [0.7, 0.67, 0.6],
              thick: 0.45,
            },
          );
      };
      if (d.now() < q.at) {
        if ((q.next -= dt) > 0) continue;
        q.next = 0.28;
        dust(2, o.vent ? 0.8 : 1.6, 0.6, 0.7);
        const p = mid.toArray() as Vec3;
        if (o.vent) sfx.crash(p, 0.12);
        else sfx.thud(p, 0.8);
        continue;
      }
      breaking.splice(i, 1);
      dust(o.vent ? 6 : 14, o.vent ? 0.9 : 1.9, o.vent ? 1 : 1.9, o.vent ? 1.6 : 2.6);
      if (!q.fresh) continue;
      const near = st.me ? 1 - mid.distanceTo(st.me.feet) / 16 : 0;
      if (o.vent) {
        sfx.crash(mid.toArray() as Vec3, 0.5);
        const g = assetMesh('grata-soffitto', { variant: 'grata' }).group;
        g.position.copy(mid).setY(mid.y - 0.1);
        d.gunfx.toss(g, new THREE.Vector3(Math.random() - 0.5, -1, Math.random() - 0.5), clang);
      } else {
        sfx.explosion(mid.toArray() as Vec3);
        d.gunfx.blast(mid.clone().addScaledVector(out, 0.2), out);
        if (near > 0) feel?.quake(near);
        for (let k = 0; k < 6; k++) {
          const g = assetMesh('varco-muro', { variant: 'coccio' }).group;
          g.position
            .copy(mid)
            .addScaledVector(out, 0.4)
            .add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5));
          d.gunfx.toss(
            g,
            out
              .clone()
              .multiplyScalar(2 + Math.random() * 3)
              .add(new THREE.Vector3(Math.random() - 0.5, 1 + Math.random() * 2, 0)),
            (at) => sfx.thud(at, 0.3),
          );
        }
      }
    }
  }

  /** una grata o un muro che sta per cedere */
  function breach(msg: Extract<ServerMessage, { t: 'heistBreach' }>) {
    if (!st.inside) return;
    const o = st.inside.holes[msg.i];
    if (!o) return;
    o.warn = msg.at;
    breaking.push({ o, at: msg.at, next: 0, fresh: !o.gone });
    if (msg.first) sfx.whistle(o.shut.position.toArray() as Vec3);
    const close = !!st.me && o.home.distanceTo(st.me.feet) < 14;
    if (!msg.first && !close) return;
    return d.toast(
      (msg.first ? L(`Ondata ${msg.n}: `, `Wave ${msg.n}: `, `Oleada ${msg.n}: `) : '') +
        (o.vent
          ? L(
              'si calano dalle grate del soffitto!',
              'they’re dropping from the ceiling vents!',
              '¡bajan por las rejillas del techo!',
            )
          : L(
              'stanno facendo saltare il muro!',
              'they’re blowing the wall!',
              '¡están volando la pared!',
            )),
    );
  }

  /** il lacrimogeno parte dalla mano di chi lo lancia */
  function gasThrown(msg: Extract<ServerMessage, { t: 'heistGas' }>) {
    const at = V(bankWorld({ x: msg.x, z: msg.z }));
    const thrower = men.get(msg.k)?.anim;
    thrower?.release();
    const from = thrower?.hand(new THREE.Vector3()) ?? at.clone().setY(at.y + 2);
    const can = assetMesh('lacrimogeno').group;
    d.scene.add(can);
    gases.push({ at, from, t: 0, can, n: 0, next: 0 });
    if (st.me && Math.hypot(st.me.feet.x - at.x, st.me.feet.z - at.z) < GAS.r + 1)
      d.toast(L('LACRIMOGENO! Spostati!', 'TEAR GAS! Move!', '¡GAS LACRIMÓGENO! ¡Muévete!'));
  }

  return { sparksOf, breach, gasThrown, drawGas, drawBreaches, noises, gases };
}

export type Effects = ReturnType<typeof createEffects>;
