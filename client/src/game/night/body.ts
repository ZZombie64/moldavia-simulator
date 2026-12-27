import * as THREE from 'three';
import { L, type Role, type Vec3, bodyKey, tl } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { createRagdoll } from '../../characters/ragdoll';
import { createCarWatch, createCooldown } from '../../combat/knock';
import { toast } from '../../ui/screens';
import { pickLine } from './lines';
import type { NightParts } from './parts';

/** Il mio corpo quando qualcosa va storto: inciampi, cadute, botte, mine, chi resta per terra; e il fiatone. */
export function createBody(n: NightParts) {
  const {
    d,
    st,
    net,
    loot,
    makeNoise,
    militia,
    lift,
    lookOf,
    inv,
    grab,
    setInv,
    gunfx,
    car,
    role,
    isDay,
    isHost,
    player,
    torchOn,
    view,
  } = n;
  const carWatch = createCarWatch();
  const canHit = createCooldown(1.5);
  /** dov'è saltata l'ultima mina: chi ci è sopra vola via da lì */
  let lastBlast: THREE.Vector3 | null = null;
  /** la mina: botto, fiammata, e chi è lì vicino va a gambe all'aria (chi l'ha pestata lo toglie il server) */
  const blast = (at: THREE.Vector3 | null, by: string) => {
    if (!at) return;
    lastBlast = at;
    gunfx.boom(at);
    const dist = player.feet.distanceTo(at);
    d.glitch(dist < 12 ? 1 : 0.3);
    if (by === net.selfId || st.arrested) return;
    toast(
      L(
        'BOOM. Qualcuno ha pestato una mina.',
        'BOOM. Someone stepped on a mine.',
        'BUM. Alguien ha pisado una mina.',
      ),
    );
    if (dist > 3.8 || Math.abs(player.feet.y - at.y) > 1.5) return;
    fallMe(
      player.feet
        .clone()
        .sub(at)
        .setY(0)
        .normalize()
        .multiplyScalar(9 - dist * 1.4)
        .setY(5),
    );
  };
  const ragdollFor = (id: string, pos: Vec3, yaw: number, r: Role | null, dead = false) => {
    const cop = dead ? lastBlast : militia.positions()[0];
    const push = cop
      ? new THREE.Vector3(pos[0] - cop.x, 0, pos[2] - cop.z).normalize()
      : new THREE.Vector3(0, 0, 1);
    push.multiplyScalar(6).setY(dead ? 9 : 3);
    const rag = createRagdoll(d.phys, d.scene, new THREE.Vector3(...pos), yaw, lookOf(id, r), push);
    st.ragdolls.push({ r: rag, t: 0, id });
    return rag;
  };
  /**
   * vado a terra; restituisce quanta roba mi è uscita dalle borse (più sono piene, più è facile).
   * on purpose: mi butto io (tasto Z), e allora le borse restano chiuse
   */
  const fallMe = (push: THREE.Vector3, onPurpose = false): number => {
    if (st.arrested || st.down || player.riding || car.seatOf(net.selfId) >= 0) return 0;
    st.snared = false;
    st.glued = st.bucket = 0;
    if (grab.held) grab.release(push.clone().multiplyScalar(0.3));
    lift.hurl();
    setInv(false);
    player.setDown(true);
    view.visible = false;
    const f = player.feet.clone();
    st.down = {
      rag: createRagdoll(d.phys, d.scene, f, player.yaw, lookOf(net.selfId, role), push),
      t: 0,
      from: f,
    };
    net.send({ t: 'fall', pos: [f.x, f.y, f.z], yaw: player.yaw, push: [push.x, push.y, push.z] });
    sfx.drop();
    d.glitch(0.6);
    if (!isDay) makeNoise(2, 'caduta');
    if (onPurpose) return 0;
    return inv.spill(Math.min(1.5, 0.7 + push.length() / 12));
  };
  /**
   * Inciampi: di corsa contro un mobile, sopra la roba per terra, giù per le scale carichi.
   * Più veloci, più carichi, più buio: più facile. Il Forte inciampa meno. Dopo, 4 s di respiro.
   */
  let tripCool = 0;
  const trip = (why: string, chance: number) => {
    if (tripCool > 0 || st.down || player.riding) return;
    const load = 1 + (grab.held ? 0.8 : 0) + Math.min(1, inv.count() / 8) * 0.5;
    const dark = !isDay && !torchOn() ? 1.4 : 1;
    const sturdy = role === 'forte' ? 0.55 : role === 'fred' ? 1.3 : 1;
    if (Math.random() > Math.min(0.9, chance * load * dark * sturdy)) return;
    tripCool = 4;
    const fw = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const spilled = fallMe(fw.multiplyScalar(2 + player.speed * 0.6).setY(1.5));
    toast(
      spilled
        ? L(
            `${why} Ti è caduta della roba.`,
            `${why} You dropped some stuff.`,
            `${why} Se te han caído cosas.`,
          )
        : why,
    );
  };
  const checkTrips = (dt: number) => {
    tripCool = Math.max(0, tripCool - dt);
    if (st.down || player.riding || st.arrested) return;
    const b = player.takeBump();
    if (b > 3.5) trip(pickLine(TRIP_LINES), 0.25 + (b - 3.5) * 0.12);
    if (player.running && player.speed > 3) {
      const under = loot.underfoot(player.feet);
      if (under)
        trip(
          L(
            'Hai pestato la roba per terra.',
            'You stepped on the stuff on the floor.',
            'Has pisado las cosas del suelo.',
          ),
          dt * 6,
        );
      // di corsa giù per le scale: con qualcosa in mano è facile volare
      if (player.descending > 1.2)
        trip(
          L('Le scale, di corsa.', 'Running down the stairs.', 'Corriendo por las escaleras.'),
          dt * (grab.held ? 0.9 : 0.12),
        );
    }
  };
  const getUp = () => {
    if (!st.down) return;
    let t = st.down.rag.torso;
    // se il colpo l'ha spinto oltre un muro, ci si rialza dove si è caduti (se l'ha lanciato il Forte, dove capita)
    const from = st.down.from?.clone().setY(st.down.from.y + 0.6);
    if (from && d.phys.blocked(from, t.clone().setY(t.y + 0.3), 0.1)) t = from.setY(from.y - 0.3);
    st.down.rag.dispose();
    st.down = null;
    player.setDown(false);
    player.teleport(t.x, t.y - 0.3, t.z, player.yaw, 0);
    view.visible = !player.riding;
  };
  /** chi viene investito dalla macchina o colpito dalla roba che vola */
  const checkHits = () => {
    const hit = carWatch.hit(player.feet);
    if (hit) fallMe(hit);
    const land = player.takeLanding();
    if (land > 12) fallMe(new THREE.Vector3(-Math.sin(player.yaw), 1, -Math.cos(player.yaw)));
    const cops = militia.targets();
    if (isHost())
      for (const c of cops) {
        const p = carWatch.hit(c.pos);
        if (p) {
          militia.knock(c.id, p);
          car.bump(p, 85);
        }
      }
    const movers = [...grab.movers(), ...lift.movers()].filter((m) => m.vel.length() > 4.5);
    if (!movers.length) return;
    const people = [
      ...cops.map((c) => ({ ...c, cop: true })),
      ...st.others
        .filter((p) => p.id !== net.selfId && !p.arrested && p.pos[1] > -50)
        .map((p) => ({ id: p.id, pos: new THREE.Vector3(...p.pos), cop: false })),
    ];
    for (const m of movers)
      for (const p of people) {
        const dy = m.pos.y - p.pos.y;
        if (dy < -0.2 || dy > 2.1 || Math.hypot(m.pos.x - p.pos.x, m.pos.z - p.pos.z) > 1.05)
          continue;
        if (m.id === bodyKey(p.cop ? 'milite' : 'compagno', p.id) || !canHit(p.id)) continue;
        const push = m.vel
          .clone()
          .multiplyScalar(Math.min(1.2, m.mass / 10))
          .setY(2.5);
        if (p.cop && isHost()) militia.knock(p.id, push);
        else net.send({ t: 'whack', target: p.id, push: [push.x, push.y, push.z] });
      }
  };

  const TRIP_LINES = tl(
    [
      'Sei inciampato.',
      'Lo spigolo del mobile ha vinto.',
      'Per terra. Con stile.',
      'Hai pestato qualcosa.',
    ],
    [
      'You tripped.',
      'The corner of the furniture won.',
      'On the floor. With style.',
      'You stepped on something.',
    ],
    [
      'Has tropezado.',
      'La esquina del mueble ha ganado.',
      'Al suelo. Con estilo.',
      'Has pisado algo.',
    ],
  );

  /** da quanto si corre (s, cala da fermi) e fra quanto il prossimo respiro e il prossimo battito */
  let effort = 0;
  let breathIn = 0;
  let heartIn = 0;
  /** il fiatone dopo una corsa lunga, e il cuore in gola con un agente alle calcagna: li sente solo chi gioca */
  function breathe(dt: number) {
    effort = Math.max(0, Math.min(16, effort + (player.running ? dt : -dt * 1.4)));
    breathIn -= dt;
    if (effort > 6 && breathIn <= 0) {
      breathIn = 2.5;
      sfx.breath(0.5 + (effort - 6) / 10);
    }
    heartIn -= dt;
    if (heartIn > 0 || st.arrested) return;
    const near = militia.closest(player.feet);
    if (near > 22) return;
    heartIn = 0.5 + near / 40;
    sfx.heart(1 - near / 30);
  }
  /** i pupazzi di chi è a terra: restano un po', poi se li portano via */
  function updateRagdolls(dt: number) {
    for (const g of st.ragdolls) {
      // finché è ancora a terra (in braccio, o lanciato) il suo ragdoll resta
      const lying = st.others.some((p) => p.id === g.id && p.down && !p.arrested);
      if (!lying || g.t < (g.life ?? 8) - 0.3) g.t += dt;
      g.r.update(dt);
    }
  }
  function clearRagdolls() {
    for (const g of [...st.ragdolls]) {
      if (g.id !== net.selfId && g.t > (g.life ?? 8)) {
        g.r.dispose();
        st.ragdolls.splice(st.ragdolls.indexOf(g), 1);
      }
    }
  }
  return {
    blast,
    /** la macchina, per sapere se mi investe */
    trackCar: (dt: number) => carWatch.track(dt, car.position, car.quaternion, car.spec.half),
    ragdollFor,
    fall: fallMe,
    /** una trappola: si cade anche appena rialzati */
    trap() {
      tripCool = 0;
    },
    checkTrips,
    checkHits,
    getUp,
    breathe,
    updateRagdolls,
    clearRagdolls,
  };
}
export type Body = ReturnType<typeof createBody>;
