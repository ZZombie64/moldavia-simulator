import * as THREE from 'three';
import { L, type Vec3 } from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { toast } from '../../../ui/screens';
import type { NightParts } from '../parts';

/** qualcuno che non è un giocatore ha sparato (abitante, nonno del capanno, guardia dell'ufficio): lampo e botto per tutti */
export function createEnemyShot(n: NightParts) {
  const { d, st, net, camera, gunfx, player } = n;
  return (
    from: THREE.Vector3 | null | undefined,
    msg: { target: string; hit: boolean },
    weapon: 'fucile' | 'pistola',
    missed = L(
      'Ti ha mancato! Via, via!',
      'Missed you! Move, move!',
      '¡Ha fallado! ¡Corre, corre!',
    ),
  ) => {
    const pos =
      msg.target === net.selfId
        ? player.feet.toArray()
        : st.others.find((p) => p.id === msg.target)?.pos;
    if (from && pos) {
      const aim = new THREE.Vector3(...pos);
      aim.y += 1.1;
      if (!msg.hit)
        aim.add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5));
      const dir = aim.clone().sub(from).normalize();
      const far = from.clone().addScaledVector(dir, 30);
      if (weapon === 'fucile') sfx.shotgun(from.toArray() as Vec3, true);
      else sfx.gunshot(from.toArray() as Vec3, true);
      gunfx.shot(weapon, from, msg.hit ? aim : far, () => from, null);
      if (msg.hit) gunfx.blood(aim, dir, weapon === 'fucile' ? 1.5 : 1);
      if (from.distanceTo(camera.position) < 12) d.glitch(0.35);
    }
    if (msg.target === net.selfId && !msg.hit) toast(missed);
  };
}
