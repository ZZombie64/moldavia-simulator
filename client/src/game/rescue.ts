import * as THREE from 'three';
import { L } from '@game/shared';
import { PLAYER_GROUPS, type createPlayer } from '../characters/player';
import { toast } from '../ui/screens';
import type { City } from '../world/city/city';
import type { Physics } from '../world/physics';

// Chi cade sotto la mappa [deciso da Phil, 22 dicembre]: si cerca in verticale sopra di lui il primo posto dove sta in
// piedi (un pavimento sotto i piedi, niente addosso) e lo si rimette lì. Se sopra non c'è niente, torna dov'era l'ultima
// volta che stava in piedi sulla mappa. I buchi vanno chiusi lo stesso: questa è la rete.

/** sotto il terreno di così tanto non c'è più niente di vero: le cantine arrivano a 2 m */
const DEEP = 2.3;
/** la rete di sicurezza del quartiere sta a −2,5 (terrain.ts): dove il terreno è già basso (il fosso) DEEP non basta */
const NET = -2.4;
/** fin dove si cerca sopra, e a che passo */
const REACH = 45;
const STEP = 0.15;
/** la capsula di chi gioca (characters/player.ts), un filo più stretta: appoggiata a un muro va bene */
const HALF = 0.55;
const RADIUS = 0.28;

export function createRescue(d: {
  phys: Physics;
  city: City;
  player: ReturnType<typeof createPlayer>;
  /** posti veri sotto terra (le cantine) */
  below(p: THREE.Vector3): boolean;
}) {
  const { RAPIER, world } = d.phys;
  const capsule = new RAPIER.Capsule(HALF, RADIUS);
  const flat = { x: 0, y: 0, z: 0, w: 1 };
  const down = new THREE.Vector3(0, -1, 0);
  const safe = new THREE.Vector3();
  let known = false;
  let wait = 0;

  const under = (p: THREE.Vector3) => {
    const h = d.city.heightAt(p.x, p.z);
    return (p.y < h - DEEP || (p.y < NET && p.y < h - 0.5)) && !d.below(p);
  };
  /** il pavimento più vicino sopra p dove si sta in piedi, o null */
  const above = (p: THREE.Vector3) => {
    const at = new THREE.Vector3(p.x, 0, p.z);
    for (let y = p.y + 0.5; y < p.y + REACH; y += STEP) {
      at.y = y;
      const hit = d.phys.rayHit(at, down, STEP * 1.5, d.player.collider, true);
      if (!hit || hit.normal.y < 0.7) continue;
      const floor = hit.point.y;
      if (under(at.setY(floor + 0.01))) continue;
      const c = { x: p.x, y: floor + 0.06 + HALF + RADIUS, z: p.z };
      if (
        !world.intersectionWithShape(c, flat, capsule, undefined, PLAYER_GROUPS, d.player.collider)
      )
        return new THREE.Vector3(p.x, floor, p.z);
    }
    return null;
  };

  return {
    under,
    above,
    /** a ogni fotogramma, dopo che chi gioca si è mosso; false quando non è lui a muoversi (in macchina, a terra) */
    update(dt: number, walking: boolean) {
      if (!walking) return;
      const { player } = d;
      if (!under(player.feet)) {
        wait += dt;
        if (wait < 0.5 || !player.grounded) return;
        wait = 0;
        known = true;
        safe.copy(player.feet);
        return;
      }
      const to = above(player.feet) ?? (known ? safe : null);
      if (!to) return;
      player.teleport(to.x, to.y, to.z, player.yaw, player.pitch);
      toast(
        L(
          'Eri finito sotto la mappa: rieccoti su.',
          'You fell under the map: back up you go.',
          'Te habías caído debajo del mapa: ya estás arriba otra vez.',
        ),
      );
    },
  };
}
