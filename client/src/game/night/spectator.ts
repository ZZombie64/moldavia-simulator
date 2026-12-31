import * as THREE from 'three';
import { keyLabel } from '../../ui/keys';
import { BAIL, FUNERAL, L } from '@game/shared';
import { setListener } from '../../audio/sfx';
import { $ } from '../../ui/dom';
import type { NightParts } from './parts';
import type { Screen } from './screen';

/** quanto si guarda il proprio pupazzo, con la scritta grande (s) */
const MINE = 4;
/** da dove lo si guarda, dal primo che va bene */
const SIDES = [
  [1.8, 1.8],
  [-1.8, 1.8],
  [1.8, -1.8],
  [-1.8, -1.8],
  [0.3, 0.3],
] as const;

/** Preso: si guarda il proprio pupazzo, poi gli altri che continuano. */
export function createSpectator(n: NightParts, screen: Screen) {
  const { d, st, net, camera, player } = n;
  return function updateSpectator(dt: number) {
    st.arrestT += dt;
    // poi la scritta si fa piccola e va in basso: davanti restano i compagni
    $('arrest').classList.toggle('small', st.arrestT >= MINE);
    screen.hud.update(null);
    const mine = st.ragdolls.find((g) => g.id === net.selfId);
    const alive = st.others.filter((p) => !p.arrested && p.id !== net.selfId && p.pos[1] > -50);
    if (st.arrestT < MINE || !alive.length) {
      // guardi il tuo pupazzo a terra
      const h = mine?.r.head.position ?? player.feet;
      const from = new THREE.Vector3(h.x, h.y + 0.3, h.z);
      // da un lato senza un muro in mezzo
      const spot = SIDES.map(([x, z]) => new THREE.Vector3(h.x + x, h.y + 2.2, h.z + z));
      camera.position.copy(spot.find((at) => !d.phys.blocked(from, at, 0)) ?? spot[0]!);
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
        `Guardi ${p.name} · ${keyLabel('SPAZIO')} cambia · all'alba: ${st.deadMe ? `funerale, ${FUNERAL}` : `cauzione, ${BAIL}`} lei`,
        `Watching ${p.name} · ${keyLabel('SPACE')} switches · at dawn: ${st.deadMe ? `funeral, ${FUNERAL}` : `bail, ${BAIL}`} lei`,
        `Miras a ${p.name} · ${keyLabel('ESPACIO')} cambia · al amanecer: ${st.deadMe ? `funeral, ${FUNERAL}` : `fianza, ${BAIL}`} lei`,
      );
    }
    setListener(camera.position.x, camera.position.y, camera.position.z, 0);
    screen.prompt('');
    screen.bare();
  };
}
