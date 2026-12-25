import * as THREE from 'three';
import {
  BANK_OUT,
  type CoverKind,
  type GuardNet,
  heistHp,
  type HeistState,
  L,
  PHOTO_NAME,
  STEP_RUN,
  STEP_WALK,
  type ServerMessage,
  type ShotHit,
  type Vec3,
  WHISTLE,
  bankLocal,
  bankWorld,
  inBank,
  pick,
  doorOf,
  vaultLeaf,
} from '@game/shared';
import { sfx } from '../audio/sfx';
import type { Surface } from '../combat/gunfx';
import { CROUCHED, STANDING, type ShotTarget, placed } from '../combat/shooting';
import type { PointLight } from '../render/lights';
import { createEffects } from './bank/effects';
import { createGuards } from './bank/guards';
import { BIG, type BankDeps, type BankMe, V } from './bank/kit';
import { createLoads } from './bank/loads';
import { createNews } from './bank/news';
import { createShots } from './bank/shots';
import { createStage } from './bank/stage';
import { createTasks } from './bank/tasks';
import { createWatch } from './bank/watch';
import { createGuardTalk } from './guardTalk';

// La banca di Navi viva (docs/colpo-banca.md): costruisce l'interno quando serve, ci mette le guardie che il server muove,
// e dice a chi gioca cosa può fare lì davanti. Nel colpo tutto; di giorno si entra da clienti e si fotografa.
// Le telecamere guardano ognuno per sé: chi si vede inquadrato lo dice al server.

/** di che cosa sono i mobili dietro cui ci si ripara: come suonano e cosa salta quando li si colpisce */
const MADE: Record<CoverKind, Surface> = {
  scrivania: 'legno',
  schedario: 'metallo',
  monitor: 'metallo',
  colonna: 'muro',
  moduli: 'legno',
  cassette: 'metallo',
  panche: 'legno',
  scaffali: 'metallo',
  banchi: 'legno',
  tavolo: 'legno',
  tavolino: 'legno',
  conta: 'legno',
  cassone: 'metallo',
  consulta: 'legno',
};
const AIM_COS = Math.cos((5 * Math.PI) / 180);
/** di giorno l'interno si costruisce quando si arriva qui vicino */
const NEAR = 45;
const FAR = 90;

export function createBank(d: BankDeps) {
  const stage = createStage(d);
  const { st, drop, build, bodies, feel, men, to, mine, pushes, day, sacks } = stage;
  const guards = createGuards(d, stage);
  const { sack, fall, placeSacks, kinds, spawn, jolt, drawMan, drawPagers, pagers } = guards;
  const loads = createLoads(d, stage);
  const { syncDrops, syncBoot, drawPacks, boot, packs } = loads;
  const effects = createEffects(d, stage, guards);
  const { sparksOf, breach, gasThrown, drawGas, drawBreaches, noises, gases } = effects;
  const news = createNews(d, stage);
  const { changes, warnings } = news;
  const watch = createWatch(d, stage);
  const { watcher, watchCams, watchBeams, drawFans, listen, fans } = watch;
  const tasks = createTasks(d, stage, guards);
  const { goOut, choose, goIn } = tasks;
  const shots = createShots(d, stage, guards);
  const { doorOpened, guardShot, shotBlocked, wave } = shots;
  const talk = createGuardTalk(d);
  /** chi ho colpito per ultimo, e quando: se cade, l'ho steso io */
  const struck = new Map<string, number>();
  const heads = new Map<string, boolean>();

  const set = (next: HeistState) => {
    const was = st.h;
    if (st.inside && st.inside.seed !== next.seed) drop();
    st.h = next;
    if (!d.isDay) build();
    st.inside?.apply(next);
    if (st.inside)
      for (const [k, f] of Object.entries(next.fallen)) f.sack ? sack(k, f) : fall(k, f);
    // portati via dalla milizia: il pavimento si libera
    for (const [k, b] of bodies)
      if (!next.fallen[k]) {
        b.dispose();
        bodies.delete(k);
      }
    syncDrops();
    placeSacks(was);
    if (d.isDay || !was) return;
    sparksOf(was, next);
    changes(was, next);
    for (const [k, t] of struck)
      if (next.fallen[k] && !was.fallen[k] && performance.now() - t < 700)
        feel?.hit(heads.get(k) ? 'testa' : 'corpo', true);
    warnings(was, next);
  };
  if (st.h) {
    build();
    for (const [k, f] of Object.entries(st.h.fallen)) f.sack ? sack(k, f) : fall(k, f);
    placeSacks(null);
    syncDrops();
  }

  // ---- di che cosa è fatto un punto della banca: lo chiedono gli spari
  d.gunfx.surface = (at) => {
    if (!st.inside || !inBank(at.toArray())) return null;
    const p = st.inside.plan;
    const [x, y, z] = bankLocal(at.toArray());
    if (y < 0.03) return 'muro';
    for (const c of p.covers)
      if (Math.abs(x - c.x) < c.hx + 0.08 && Math.abs(z - c.z) < c.hz + 0.08 && y < c.h + 0.1)
        return MADE[c.kind];
    const leaf = vaultLeaf(doorOf(p, 'caveau'));
    if (
      st.h?.open.includes('caveau') &&
      y < 2.3 &&
      x > leaf.x0 - 0.05 &&
      x < leaf.x1 + 0.05 &&
      z > leaf.z0 - 0.05 &&
      z < leaf.z1 + 0.05
    )
      return 'metallo';
    for (const o of p.doors) {
      const [along, off] = o.axis === 'x' ? [x - o.x, z - o.z] : [z - o.z, x - o.x];
      if (Math.abs(along) > o.w / 2 + 0.05 || Math.abs(off) > 0.3 || y > o.h) continue;
      if (o.id === 'bancone') return y > 1.25 ? 'vetro' : 'legno';
      return o.id === 'cancello' || o.id === 'blindata' || o.id === 'caveau' ? 'metallo' : 'legno';
    }
    return 'muro';
  };

  // ---- entrare e uscire: la porta fa lo stacco fra fuori e sotto la mappa ----

  // ---- guardie e telecamere ----
  let whistled = 0;
  let holdIn = 0;

  /** chi sto puntando se ne accorge: lo si dice al server ogni tanto */
  let aimIn = 0;
  function watchAim(dt: number) {
    if (!st.me) return;
    aimIn -= dt;
    if (st.me.gun && !st.me.out && st.h && !st.h.loud && !d.isDay && aimIn <= 0)
      for (const m of men.values()) {
        to.copy(m.pos)
          .setY(m.pos.y + 1.2)
          .sub(st.me.eye);
        const far = to.length();
        if (far > 8 || to.divideScalar(far).dot(st.me.look) < AIM_COS) continue;
        if (d.blocked(st.me.eye, m.pos.clone().setY(m.pos.y + 1.2))) continue;
        aimIn = 0.35;
        d.send({ a: 'aim', k: m.net.k });
        break;
      }
  }

  return {
    get state() {
      return st.h;
    },
    get me() {
      return mine();
    },
    get job() {
      return st.job;
    },
    /** di quanto trema la videocamera di chi è stato preso */
    shake: () => feel?.shake() ?? null,
    get lights(): PointLight[] {
      return st.inside?.lights ?? [];
    },
    get inside() {
      return !!st.me && inBank(st.me.feet.toArray());
    },
    get built() {
      return st.inside;
    },
    /** chi mi sta notando: una guardia o una telecamera, per il punto di domanda */
    watcher,
    /** quanto si sentono i miei passi, per la barra del rumore (0–1); null: fuori dal colpo in silenzio */
    heard(sole: number) {
      if (!st.me || !st.h || st.h.loud || d.isDay || !inBank(st.me.feet.toArray())) return null;
      if (!st.me.moving || st.me.crouching) return 0;
      return ((st.me.running ? STEP_RUN : STEP_WALK) / STEP_RUN) * (0.4 + 0.6 * sole);
    },
    /** le guardie che hanno visto o sentito qualcosa: un segno sopra la testa */
    alerts() {
      if (!st.me || !st.h || st.h.loud || d.isDay || !inBank(st.me.feet.toArray())) return [];
      const out: { pos: THREE.Vector3; cls: string; tag: string }[] = [];
      for (const m of men.values()) {
        const { mode, n = 0 } = m.net;
        if (m.pos.distanceTo(st.me.feet) > 16) continue;
        const pos = m.pos.clone().setY(m.pos.y + 2.05);
        if (mode === 'chiama')
          out.push({
            pos,
            cls: 'eye call',
            tag: `!<i style="--k:${n}"></i><em>${L('CHIAMA', 'CALLING', 'LLAMANDO')}</em>`,
          });
        else if (mode === 'controlla' || n > 0.08)
          out.push({ pos, cls: 'eye', tag: `?<i style="--k:${n}"></i>` });
      }
      return out;
    },
    /** un fischio piano: la guardia più vicina viene a vedere */
    whistle() {
      if (!st.me || st.me.out || !st.h || st.h.loud || d.isDay || !inBank(st.me.feet.toArray()))
        return;
      const now = performance.now();
      if (now < whistled) return;
      whistled = now + WHISTLE.ms;
      d.send({ a: 'whistle' });
    },
    snapshot(list: GuardNet[] | undefined) {
      if (!st.inside || !list) return;
      const seen = new Set<string>();
      for (const n of list) {
        seen.add(n.k);
        kinds.set(n.k, n.kind);
        if (bodies.has(n.k)) continue;
        let m = men.get(n.k);
        if (!m) men.set(n.k, (m = spawn(n)));
        m.net = n;
        m.to.copy(V(bankWorld({ x: n.x, z: n.z })));
      }
      for (const [k, m] of men)
        if (!seen.has(k) && !st.h?.fallen[k]) {
          d.scene.remove(m.mesh.group);
          men.delete(k);
        }
    },
    message(msg: ServerMessage) {
      switch (msg.t) {
        case 'heist':
          return set(msg.heist);
        case 'heistDoor':
          return doorOpened(msg);
        case 'heistShot':
          return guardShot(msg);
        case 'heistBlock':
          return shotBlocked(msg);
        case 'heistBreach':
          return breach(msg);
        case 'heistWave':
          return wave(msg);
        case 'heistGas':
          return gasThrown(msg);
        case 'heistWhistle':
          return sfx.psst(msg.pos);
        case 'heistPhoto': {
          const n = pick(PHOTO_NAME[msg.what]);
          return d.toast(
            L(
              `Fotografata: ${n}. È sulla lavagna del colpo.`,
              `Photographed: ${n}. It’s on the heist board.`,
              `Fotografiado: ${n}. Está en la pizarra del golpe.`,
            ),
          );
        }
        case 'heistOut':
          if (msg.id !== st.me?.id) return;
          goOut('strada');
          return d.toast(
            L(
              '«Lì non si può stare.» La guardia ti accompagna fuori.',
              '“You can’t be back there.” The guard walks you out.',
              '«Ahí no se puede estar.» El guardia te acompaña a la salida.',
            ),
          );
      }
    },
    targets(): ShotTarget[] {
      return [...men.values()].map((m) => ({
        hit: { who: 'banca' as const, k: m.net.k },
        // chi scende dalla corda si prende dov'è davvero
        parts: placed(
          m.anim.low && m.rope <= 0 ? CROUCHED : STANDING,
          m.high ? m.pos.clone().setY(m.pos.y + m.high) : m.pos,
          m.yaw,
        ).map((c) =>
          m.net.kind !== 'tank'
            ? c
            : {
                a: c.a.sub(m.pos).multiplyScalar(BIG).add(m.pos),
                b: c.b.sub(m.pos).multiplyScalar(BIG).add(m.pos),
                r: c.r * BIG,
              },
        ),
      }));
    },
    /** la spinta del colpo: se va a terra vola di lì */
    push(
      hit: ShotHit,
      push: (at: THREE.Vector3) => THREE.Vector3,
      own = false,
      how?: { dir: THREE.Vector3; at: THREE.Vector3 | null },
    ) {
      if (hit.who !== 'banca') return;
      if (own && men.has(hit.k)) {
        struck.set(hit.k, performance.now());
        heads.set(hit.k, !!hit.head);
        feel?.hit(hit.head ? 'testa' : 'corpo');
      }
      const m = men.get(hit.k);
      if (!m) return;
      if (how) jolt(m, how.dir, how.at ?? m.pos, !!hit.head, false);
      pushes.set(hit.k, push(m.pos.clone()));
    },
    /** il mio colpo è passato per una telecamera */
    struck(from: THREE.Vector3, end: THREE.Vector3) {
      if (!st.inside || !st.h || d.isDay) return;
      const line = new THREE.Line3(from, end);
      st.inside.cams.forEach(({ s }, i) => {
        const at = V(bankWorld(s));
        at.x += Math.cos(s.yaw) * 0.25;
        at.z -= Math.sin(s.yaw) * 0.25;
        if (st.h!.camsBroken.includes(i)) return;
        if (line.closestPointToPoint(at, true, to).distanceTo(at) > 0.3) return;
        sfx.crash(at.toArray() as Vec3, 0.3);
        d.send({ a: 'break', i });
      });
    },
    update(dt: number, now: BankMe) {
      st.me = now;
      if (feel && st.h) {
        const m = mine();
        feel.update(dt, st.me.feet, st.me.yaw, m ? m.hp / heistHp(m) : 1, !st.me.out);
        syncBoot();
        drawPacks(dt);
        drawGas(dt);
      }
      if (d.isDay) {
        const far = Math.hypot(st.me.feet.x - BANK_OUT.strada.x, st.me.feet.z - BANK_OUT.strada.z);
        if (!st.inside && far < NEAR) {
          st.h = day();
          build();
        } else if (st.inside && far > FAR) drop();
      }
      if (!st.inside) {
        choose();
        return;
      }
      st.inside.update(dt, d.now(), st.me.feet);
      guards.ropes.update(dt);
      // chi entra o se ne va tiene aperta la porta
      for (const m of men.values())
        if (m.net.mode === 'entra' || m.net.mode === 'scappa')
          for (const id of ['strada', 'retro'] as const) {
            const o = bankWorld(doorOf(st.inside.plan, id));
            if (Math.hypot(m.to.x - o[0], m.to.z - o[2]) < 2.6) st.inside.openGate(id, 0.6);
          }
      drawBreaches(dt);
      noises(dt);
      for (const [k, m] of men) {
        drawMan(m, dt);
        if (st.me && inBank(st.me.feet.toArray()))
          talk.hear(k, m.net.kind, m.net.mode, m.pos, st.me.eye);
      }
      talk.update();
      for (const b of bodies.values()) b.update(dt);
      watchCams(dt);
      watchBeams(dt);
      drawPagers();
      // il coperchio si alza a chi arriva col sacco in spalla
      const [mx, , mz] = bankLocal(st.me.feet.toArray());
      st.inside.lift(
        mine()?.body
          ? st.inside.plan.cassoni.findIndex((s) => Math.hypot(s.x - mx, s.z - mz) < 2.4)
          : -1,
      );
      drawFans(dt);
      listen();
      holdIn -= dt;
      if (st.me.doing?.startsWith('ko:') && holdIn <= 0) {
        holdIn = 0.2;
        d.send({ a: 'hold', k: st.me.doing.slice(3) });
      }
      watchAim(dt);
      choose();
    },
    dispose() {
      talk.dispose();
      guards.ropes.dispose();
      feel?.dispose();
      d.gunfx.surface = null;
      boot.removeFromParent();
      for (const f of fans) {
        d.scene.remove(f);
        f.geometry.dispose();
        f.material.dispose();
      }
      for (const p of packs.values()) d.scene.remove(p.obj);
      for (const o of pagers.values()) d.scene.remove(o);
      for (const g of gases) d.scene.remove(g.can);
      drop();
    },
    /** per le prove */
    men,
    bodies,
    sacks,
    goIn,
    goOut,
  };
}
