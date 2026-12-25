import * as THREE from 'three';
import { BAIL, FUNERAL, L } from '@game/shared';
import { setListener } from '../../audio/sfx';
import { $ } from '../../ui/dom';
import type { NightParts } from './parts';
import type { Screen } from './screen';

/** Preso: si guarda il proprio pupazzo, poi gli altri che continuano. */
export function createSpectator(n: NightParts, screen: Screen) {
  const { d, st, net, camera, player } = n;
  return function updateSpectator(dt: number) {
    st.arrestT += dt;
    screen.hud.update(null);
    const mine = st.ragdolls.find((g) => g.id === net.selfId);
    const alive = st.others.filter((p) => !p.arrested && p.id !== net.selfId && p.pos[1] > -50);
    if (st.arrestT < 4 || !alive.length) {
      // guardi il tuo pupazzo a terra
      const h = mine?.r.head.position ?? player.feet;
      camera.position.set(h.x + 1.8, h.y + 2.2, h.z + 1.8);
      camera.lookAt(h);
    } else {
      const p = alive[((st.watching % alive.length) + alive.length) % alive.length]!;
      // dietro le spalle, più vicino se c'è un muro
      const head = new THREE.Vector3(p.pos[0], p.pos[1] + 1.7, p.pos[2]);
      let want = head;
      for (const dist of [2.6, 1.8, 1.1, 0.5]) {
        want = head
          .clone()
          .add(new THREE.Vector3(Math.sin(p.yaw) * dist, 0.4, Math.cos(p.yaw) * dist));
        if (!d.phys.blocked(head, want, 0)) break;
      }
      camera.position.lerp(want, Math.min(1, dt * 4));
      camera.lookAt(p.pos[0], p.pos[1] + 1.2, p.pos[2]);
      $('arrest-sub').textContent = L(
        `Guardi ${p.name} · SPAZIO cambia · all'alba: ${st.deadMe ? `funerale, ${FUNERAL}` : `cauzione, ${BAIL}`} lei`,
        `Watching ${p.name} · SPACE switches · at dawn: ${st.deadMe ? `funeral, ${FUNERAL}` : `bail, ${BAIL}`} lei`,
        `Miras a ${p.name} · ESPACIO cambia · al amanecer: ${st.deadMe ? `funeral, ${FUNERAL}` : `fianza, ${BAIL}`} lei`,
      );
    }
    setListener(camera.position.x, camera.position.y, camera.position.z, 0);
    screen.prompt('');
    screen.bare();
  };
}
