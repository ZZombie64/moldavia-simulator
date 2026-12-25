import * as THREE from 'three';
import { BANK_H, BANK_Y } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { clayMaterial } from '../../render/clay';
import type { BankDeps } from './kit';
import type { Stage } from './stage';

/** quanto resta appesa dopo l'ultimo (s), e quanto ci mette a cadere giù srotolandosi */
const STAY = 1.6;
const UNROLL = 0.22;
const LONG = BANK_H - 0.12;

/** Le corde da cui la milizia scende dalle grate: una per grata, finché qualcuno la usa. */
export function createRopes(d: BankDeps, stage: Stage) {
  const { st } = stage;
  // l'origine in cima: allungandola si srotola verso il basso
  const shape = new THREE.CylinderGeometry(0.022, 0.026, 1, 6, 8).translate(0, -0.5, 0);
  const look = clayMaterial({ color: [0.36, 0.29, 0.18], amp: 0.004 });
  const ropes = new Map<string, { o: THREE.Mesh; t: number; left: number }>();

  return {
    /** qualcuno scende qui (posizione nel mondo): la corda c'è */
    hold(at: THREE.Vector3) {
      const vent = st.inside?.holes.find(
        (h) => h.vent && Math.hypot(h.home.x - at.x, h.home.z - at.z) < 0.6,
      );
      const x = vent?.home.x ?? at.x,
        z = vent?.home.z ?? at.z;
      const key = `${x.toFixed(1)},${z.toFixed(1)}`;
      let r = ropes.get(key);
      if (!r) {
        r = { o: new THREE.Mesh(shape, look), t: 0, left: STAY };
        r.o.position.set(x, BANK_Y + BANK_H, z);
        r.o.scale.y = 0.01;
        d.scene.add(r.o);
        ropes.set(key, r);
        sfx.thud([x, BANK_Y + 1, z], 0.2);
      }
      r.left = STAY;
    },
    update(dt: number) {
      for (const [key, r] of ropes) {
        r.t += dt;
        r.left -= dt;
        // tirata su in fretta quando non serve più
        const k = Math.min(1, r.t / UNROLL, r.left / 0.35);
        if (r.left <= 0 || !st.inside) {
          d.scene.remove(r.o);
          ropes.delete(key);
          continue;
        }
        r.o.scale.y = Math.max(0.01, k * LONG);
        // chi la lascia la fa dondolare
        r.o.rotation.z = r.left < STAY ? Math.sin(r.t * 9) * 0.03 * r.left : 0;
      }
    },
    dispose() {
      for (const r of ropes.values()) d.scene.remove(r.o);
      ropes.clear();
      shape.dispose();
      look.dispose();
    },
  };
}
