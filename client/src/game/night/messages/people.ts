import * as THREE from 'three';
import { L, STUN_MS, bodyKey, bodyOfKey, rollApartment } from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { createRagdoll } from '../../../characters/ragdoll';
import { clayShared } from '../../../render/clay';
import { $ } from '../../../ui/dom';
import { toast } from '../../../ui/screens';
import { blameText } from '../../blame';
import type { Body } from '../body';
import { SHOUTS, pickLine } from '../lines';
import type { NightParts } from '../parts';
import type { Rides } from '../rides';
import { DOWN_TIME } from '../state';
import { createEnemyShot } from './shots';
import type { Handlers } from './types';

/** Le persone: chi spara, chi cade, chi viene preso, corpi, passanti, la milizia che arriva. */
export function peopleMessages(n: NightParts, body: Body, rides: Rides) {
  const {
    d,
    st,
    net,
    militia,
    lift,
    lookOf,
    feetPos,
    inv,
    grab,
    setInv,
    tapeAsk,
    guns,
    gunfx,
    bank,
    garage,
    moped,
    residents,
    office,
    guards,
    role,
    heist,
    isHost,
    player,
    view,
    remotes,
  } = n;
  const enemyShot = createEnemyShot(n);
  return {
    /** un gesto lo fa solo chi l'ha fatto davvero: il mio l'ho già visto */
    gesture({ act, by }) {
      if (act === 'radio') return n.d.car.touchRadio(by);
      if (by === net.selfId) return;
      if (act !== 'eat' || !rides.mouthOf(by)) remotes.act(by, act);
    },
    shot(msg) {
      guns.onShot(
        msg.weapon,
        new THREE.Vector3(...msg.from),
        new THREE.Vector3(...msg.to),
        msg.hits,
        msg.by,
        msg.quiet,
      );
    },
    officeShot(msg) {
      enemyShot(
        office.muzzle(msg.g),
        msg,
        'pistola',
        L(
          'La guardia ti ha mancato! Via, via!',
          'The guard missed you! Move, move!',
          '¡El guardia ha fallado! ¡Corre, corre!',
        ),
      );
    },
    guardShot(msg) {
      guards?.shot(msg.apt);
      enemyShot(guards?.muzzle(msg.apt), msg, 'fucile');
    },
    resShot(msg) {
      // l'abitante armato: chi è preso è morto (lo dice 'arrested')
      const rifle = rollApartment(net.world.lootSeed, msg.apt).armed === 'fucileCaccia';
      enemyShot(residents.muzzle(msg.apt), msg, rifle ? 'fucile' : 'pistola');
    },
    officeOut(msg) {
      // di giorno nessuno va in cella: giù, e poi ci si risveglia alla base (il server ha già detto quanto costa)
      if (msg.id !== net.selfId) return;
      view.weapon = null;
      const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      body.fall(f.multiplyScalar(msg.why === 'sparato' ? -3 : 1).setY(1.5));
      d.glitch(0.8);
      st.officeHome = performance.now() + 4000;
    },
    fall(msg) {
      if (msg.id === net.selfId) return;
      const who = st.others.find((p) => p.id === msg.id);
      const rag = createRagdoll(
        d.phys,
        d.scene,
        new THREE.Vector3(...msg.pos),
        msg.yaw,
        lookOf(msg.id, who?.role ?? null),
        new THREE.Vector3(...msg.push),
        undefined,
        // nel colpo i compagni a terra non bloccano la porta
        heist,
      );
      st.ragdolls.push({ r: rag, t: 0, id: msg.id, life: DOWN_TIME + 0.2 });
      remotes.knockDown(msg.id, DOWN_TIME);
      sfx.drop(msg.pos);
    },
    whack(msg) {
      const push = new THREE.Vector3(...msg.push);
      if (msg.target === net.selfId) body.fall(push);
      else if (isHost()) militia.knock(msg.target, push);
    },
    arrested(msg) {
      const who = st.others.find((p) => p.id === msg.id);
      if (msg.id === net.selfId) {
        st.arrested = true;
        if (st.down) {
          st.down.rag.dispose();
          st.down = null;
        }
        st.arrestT = 0;
        st.holdE = false;
        setInv(false);
        tapeAsk.set(false);
        document.exitPointerLock?.();
        st.hideout = st.couch = null;
        garage.couch.hide();
        $('closet').classList.remove('on');
        $('stealth').classList.remove('on');
        if (player.riding) player.setRide(null);
        // preso in sella: qui non si scende più dopo (il corpo non c'è, e toccarlo ferma tutta la fisica)
        st.ride.moped = st.ride.sidecar = st.ride.chase = false;
        moped.showSelf = false;
        if (st.ride.which) st.ride.which.showSelf = false;
        moped.controls = false;
        player.dispose();
        inv.clear();
        grab.clear();
        view.dispose();
        clayShared.uSpotCol.value.set(0, 0, 0);
        body.ragdollFor(msg.id, feetPos(), player.yaw, role, msg.dead);
        st.deadMe = !!msg.dead;
        const shot = st.deadMe && msg.by.startsWith('abitante:');
        // rimasto a terra durante il colpo in banca
        const fell = st.deadMe && heist;
        $('arrest').querySelector('h2')!.textContent = fell
          ? L('SEI FUORI', 'YOU’RE OUT', 'ESTÁS FUERA')
          : shot
            ? L('SPARATO', 'SHOT', 'TIROTEADO')
            : st.deadMe
              ? L('SALTATO IN ARIA', 'BLOWN UP', 'POR LOS AIRES')
              : L('ARRESTATO', 'ARRESTED', 'DETENIDO');
        $('arrest-sub').textContent = fell
          ? L(
              'Nessuno ti ha rialzato in tempo. Ora tocca agli altri.',
              'Nobody got you up in time. It’s down to the others now.',
              'Nadie te ha levantado a tiempo. Ahora les toca a los demás.',
            )
          : shot
            ? L(
                'Chi abitava lì aveva un’arma, e la mira buona. Aspetta l’alba.',
                'Whoever lived there had a gun, and good aim. Wait for dawn.',
                'Quien vivía ahí tenía un arma, y buena puntería. Espera al amanecer.',
              )
            : st.deadMe
              ? L(
                  'Di te resta una scarpa. Aspetta l’alba.',
                  'All that’s left of you is a shoe. Wait for dawn.',
                  'De ti queda un zapato. Espera al amanecer.',
                )
              : L(
                  'La milizia ti ha preso. Aspetta l’alba.',
                  'The police got you. Wait for dawn.',
                  'La milicia te ha pillado. Espera al amanecer.',
                );
        d.glitch(1);
        sfx.drop();
        if (!msg.dead) sfx.cuffs();
        $('arrest').classList.remove('hidden');
      } else {
        body.ragdollFor(msg.id, msg.pos, who?.yaw ?? 0, who?.role ?? null, msg.dead);
        sfx.drop(msg.pos);
        if (!msg.dead) sfx.cuffs(msg.pos);
      }
    },
    body(msg) {
      lift.onBody(msg.body, msg.state, msg.by);
      if (msg.state?.dead) {
        const { kind, id } = bodyOfKey(msg.body);
        if (kind === 'milite') militia.stun(id, 1, true);
        guns.bleedOut(msg.body, msg.state.pos);
      }
    },
    hurl(msg) {
      lift.onHurl(msg);
      if (msg.body === bodyKey('compagno', net.selfId) && st.down) {
        st.down.t = 0;
        st.down.from = null;
      }
      if (msg.body.startsWith('milite:')) militia.stun(bodyOfKey(msg.body).id, STUN_MS / 1000);
    },
    walker(msg) {
      // un passante o un randagio investito: sangue, dove è finito il suo corpo (lo mette giù main.ts, qui dopo)
      const push = new THREE.Vector3(...msg.push);
      const key = bodyKey(msg.stray ? 'randagio' : 'passante', msg.i);
      queueMicrotask(() => {
        const rag = d.street.get(key);
        if (rag) gunfx.runOver(rag.torso.clone(), push);
      });
    },
    shout(msg) {
      sfx.shout(msg.pos);
      const dist = Math.hypot(msg.pos[0] - player.feet.x, msg.pos[2] - player.feet.z);
      if (dist < 45) toast(pickLine(SHOUTS));
    },
    call(msg) {
      militia.onCall(msg.id, msg.pos, msg.backup);
      if ((heist && bank.state?.loud) || msg.backup) {
        toast(
          L(
            'Arriva un’altra volante!',
            'Another police car is coming!',
            '¡Viene otro coche patrulla!',
          ),
        );
        return;
      }
      st.calledUntil = performance.now() + 12000;
      toast(
        L(
          'Qualcuno ha chiamato la milizia! Arriva tra poco.',
          'Someone called the police! They’ll be here soon.',
          '¡Alguien ha llamado a la milicia! Llegará pronto.',
        ),
      );
      d.glitch(0.3);
    },
    blame(msg) {
      // di chi è la colpa: lo leggono tutti, col nome di chi è stato
      const name =
        st.others.find((p) => p.id === msg.by)?.name ?? L('Qualcuno', 'Someone', 'Alguien');
      toast(blameText(name, msg.what, msg.who));
    },
  } satisfies Handlers;
}
