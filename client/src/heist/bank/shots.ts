import * as THREE from 'three';
import {
  type DoorId,
  L,
  type ServerMessage,
  type Vec3,
  bankWorld,
  doorOf,
  roomOf,
} from '@game/shared';
import { sfx } from '../../audio/sfx';
import { longGun } from '../guardAnim';
import type { Guards } from './guards';
import { type BankDeps, V } from './kit';
import type { Stage } from './stage';

/** Dal server: porte che si aprono, guardie che sparano, colpi fermati, ondate. */
export function createShots(d: BankDeps, stage: Stage, guards: Guards) {
  const { st, men, feel } = stage;
  const { jolt } = guards;

  /** una porta che si apre: come suona dipende da quale e da come */
  function doorOpened(msg: Extract<ServerMessage, { t: 'heistDoor' }>) {
    if (!st.inside) return;
    const o = doorOf(st.inside.plan, msg.d as DoorId);
    const at = bankWorld({ x: o.x, y: 1.2, z: o.z });
    if (msg.d === 'blindata') {
      sfx.shutter(at);
      d.toast(
        L(
          'La porta corazzata è aperta. Smontate il trapano: serve anche per il caveau.',
          'The armoured door is open. Take the drill down: you need it for the vault too.',
          'La puerta acorazada está abierta. Desmontad el taladro: también hace falta para la cámara.',
        ),
      );
    } else if (msg.d === 'caveau') {
      sfx.shutter(at);
      d.toast(L('IL CAVEAU È APERTO.', 'THE VAULT IS OPEN.', 'LA CÁMARA ACORAZADA ESTÁ ABIERTA.'));
    } else if (msg.how === 'forza') sfx.doorKick(at);
    else if (msg.d === 'cancello') sfx.shutter(at);
    else sfx.doorOpen(at);
  }

  /** una guardia che spara: canna, scia, bossolo, e quanto ci è passata vicina */
  function guardShot(msg: Extract<ServerMessage, { t: 'heistShot' }>) {
    const m = men.get(msg.k);
    const who =
      st.me?.id === msg.target ? st.me.feet : d.others().find((p) => p.id === msg.target)?.pos;
    if (!m || !who) return;
    const aim = who instanceof THREE.Vector3 ? who.clone() : V(who);
    aim.y += 1.1;
    const from = m.muzzle.getWorldPosition(new THREE.Vector3());
    m.anim.fire();
    m.pitch = THREE.MathUtils.clamp(
      Math.atan2(aim.y - (m.pos.y + 1.25), Math.hypot(aim.x - m.pos.x, aim.z - m.pos.z)),
      -0.5,
      0.5,
    );
    if (!msg.hit)
      aim.add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5));
    const end = msg.hit
      ? aim
      : from.clone().add(aim.clone().sub(from).normalize().multiplyScalar(25));
    sfx.nine(
      m.net.kind === 'tank' ? 'tank' : longGun(m.net.kind) ? 'mitra' : 'pistola',
      from.toArray() as Vec3,
      true,
    );
    d.gunfx.shot(
      longGun(m.net.kind) ? 'mitra9' : 'pistola9',
      from,
      end,
      () => m.muzzle.getWorldPosition(new THREE.Vector3()),
      // i bossoli saltano fuori anche a loro
      st.me && m.pos.distanceTo(st.me.feet) < 12 ? m.gun.localToWorld(m.window.clone()) : null,
    );
    if (msg.hit) d.gunfx.blood(aim, aim.clone().sub(from).normalize(), 0.7);
    if (!st.me) return;
    // quelli che passano vicino si sentono, anche se erano per un altro
    const near = new THREE.Line3(from, end).closestPointToPoint(
      st.me.eye,
      true,
      new THREE.Vector3(),
    );
    const took = msg.hit && msg.target === st.me.id;
    if (!took && !st.me.out && near.distanceTo(st.me.eye) < 1.6) {
      sfx.whizz(near.toArray() as Vec3);
      near.sub(st.me.eye);
      feel?.near(Math.sign(near.x * Math.cos(st.me.yaw) - near.z * Math.sin(st.me.yaw)) || 1);
    }
    if (took) {
      sfx.flesh(st.me.feet.toArray() as Vec3);
      feel?.hurt(from, 0.1);
      d.glitch(0.35);
    }
  }

  /** fermato dallo scudo o dalla corazza: il server dice chi ha sparato, il resto si ricava da dov’è */
  function shotBlocked(msg: Extract<ServerMessage, { t: 'heistBlock' }>) {
    // fermato dallo scudo o dalla corazza: il server dice chi ha sparato, il resto si ricava da dov'è
    const m = men.get(msg.k);
    if (!m) return;
    const own = msg.by === st.me?.id;
    const chest = m.pos.clone().setY(m.pos.y + 1.2);
    const other = own ? null : d.others().find((p) => p.id === msg.by)?.pos;
    const eye = own ? st.me!.eye : other ? V(other).setY(other[1] + 1.5) : null;
    const dir = own
      ? st.me!.look.clone()
      : eye
        ? chest.clone().sub(eye).normalize()
        : new THREE.Vector3(Math.sin(m.yaw), 0, Math.cos(m.yaw));
    const at = chest.clone();
    if (own) {
      // dove il mirino passa più vicino a lui
      const far = chest.clone().sub(st.me!.eye).dot(dir);
      const aim = st.me!.eye.clone().addScaledVector(dir, far);
      const off = aim.sub(chest);
      off.y = THREE.MathUtils.clamp(off.y, -0.9, 0.65);
      at.add(off.clampLength(0, 0.9));
      const lateral = Math.hypot(at.x - chest.x, at.z - chest.z);
      if (lateral > 0.28) at.lerp(chest.clone().setY(at.y), 1 - 0.28 / lateral);
    }
    const head = msg.what === 'corazza' && at.y > m.pos.y + 1.5;
    at.addScaledVector(dir, msg.what === 'scudo' ? -0.45 : -0.27);
    d.gunfx.blocked(at, dir, msg.what);
    jolt(m, dir, at, head, true);
    if (own) feel?.hit(msg.what);
    // la crepa e lo spacco si vedono subito, senza aspettare la prossima fotografia
    if (msg.what === 'scudo') m.net = { ...m.net, shield: msg.broke ? undefined : msg.left };
    else if (msg.broke) m.net = { ...m.net, bare: true };
    if (msg.broke && st.me && m.pos.distanceTo(st.me.feet) < 9) feel?.quake(0.45);
  }

  /** un’ondata che entra da una porta */
  function wave(msg: Extract<ServerMessage, { t: 'heistWave' }>) {
    if (!st.inside) return;
    const o = doorOf(st.inside.plan, msg.gate);
    sfx.doorKick(bankWorld({ ...o, y: 1 }));
    st.inside.openGate(msg.gate, 1.4, true);
    // l'urto: polvere che si stacca dallo stipite, e la botta sotto i piedi a chi è vicino
    const r = roomOf(st.inside.plan, o.a);
    const [ix, iz] =
      o.axis === 'x'
        ? [0, Math.sign((r.z0 + r.z1) / 2 - o.z)]
        : [Math.sign((r.x0 + r.x1) / 2 - o.x), 0];
    for (let k = 0; k < 10; k++) {
      const u = (k % 2 ? 1 : -1) * (o.w / 2 + 0.05 + Math.random() * 0.2);
      const y = k < 8 ? 0.15 + (k / 8) * 2 : 2.2;
      const at = { x: o.x + ix * 0.25 + (ix ? 0 : u), y, z: o.z + iz * 0.25 + (iz ? 0 : u) };
      d.gunfx.smoke.puff(V(bankWorld(at)), {
        from: 0.2,
        to: 1.1,
        life: 1,
        vel: new THREE.Vector3(ix * 0.7, -0.15, iz * 0.7),
        color: [0.7, 0.67, 0.6],
        thick: 0.2,
      });
    }
    if (st.me) feel?.quake(0.6 * (1 - V(bankWorld(o)).distanceTo(st.me.feet) / 10));
    // la radio di chi sta entrando, e il primo che carica l'arma
    sfx.chatter(bankWorld({ ...o, y: 1.4 }));
    sfx.rack(bankWorld({ ...o, y: 1.2 }));
    if (!msg.first) return;
    sfx.whistle(bankWorld({ ...doorOf(st.inside!.plan, msg.gate), y: 1.5 }));
    return d.toast(
      L(`Ondata ${msg.n}: `, `Wave ${msg.n}: `, `Oleada ${msg.n}: `) +
        (msg.gate === 'strada'
          ? L(
              'la milizia entra dall’atrio!',
              'police coming in through the lobby!',
              '¡la milicia entra por el vestíbulo!',
            )
          : L(
              'la milizia entra dal retro!',
              'police coming in from the back!',
              '¡la milicia entra por detrás!',
            )) +
        (msg.kinds?.includes('tank')
          ? L(
              ' C’è il TANK: mirate alla testa.',
              ' The TANK is here: aim for the head.',
              ' Viene el TANQUE: apuntad a la cabeza.',
            )
          : msg.kinds?.includes('scudo')
            ? L(
                ' Hanno gli scudi: prendeteli di lato.',
                ' They have shields: hit them from the side.',
                ' Llevan escudos: dadles de lado.',
              )
            : ''),
    );
  }

  return { doorOpened, guardShot, shotBlocked, wave };
}

export type Shots = ReturnType<typeof createShots>;
