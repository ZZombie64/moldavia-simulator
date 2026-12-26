import * as THREE from 'three';
import { inWorkshop } from '@game/shared';
import { sfx } from '../audio/sfx';
import { gaitOf, gesture, pulse } from './acting';
import { arms, bow, createRounds, type Moves, type Tags } from './rounds';

// Ponchutov, il meccanico (Phil, 26 dicembre): gira per la sua officina fra il motore sul cavalletto, il banco, la porta e
// l'auto nel muro, che usa come tavolino del tè (il giro: rounds.ts). Le coordinate sono dell'officina (shared/src/mechanic.ts).

/** la sua testa, per chi lo guarda (game/night/aim.ts) */
export const PONCHUTOV_HEAD = new THREE.Vector3(...inWorkshop(-2.3, 1.5, 1.6));

/** lo straccio fra le mani */
function wipe({ tags, k, t }: Moves) {
  const s = Math.sin(t * 6);
  arms(
    tags,
    k,
    [0.62 + s * 0.05, -0.18, 1.35 + s * 0.14, -0.42],
    [0.62 - s * 0.05, 0.18, 1.35 - s * 0.14, 0.42],
  );
  bow(tags, 0, 0.12 * k);
}

export function createPonchutov(tags: Tags) {
  let beat = 0;
  return createRounds(tags, {
    stops: [
      { job: 'motore', at: [-2.3, 1.5], to: [-2.3, 2.6], secs: 34 },
      { job: 'banco', at: [-5.3, 2.32], to: [-5.3, 3.2], secs: 28 },
      { job: 'te', at: [-6.85, -0.75], to: [-7.9, -1.05], secs: 30 },
      { job: 'motore', at: [-2.3, 1.5], to: [-2.3, 2.6], secs: 30 },
      { job: 'porta', at: [0.7, 1.1], to: [6, -3], secs: 18 },
    ],
    world(p) {
      const [x, , z] = inWorkshop(p[0], p[1], 0);
      return [x, z];
    },
    gait: { ...gaitOf('nonno'), bend: 0.05 },
    head: PONCHUTOV_HEAD,
    tall: 1.6,
    notice: 3.4,
    leave: 4.4,
    act: {
      motore({ at, k, t }) {
        // tre colpi di chiave e una stretta, chino sul motore; ogni tanto si raddrizza e si gratta la testa
        const up = pulse(t, 13, 3.2);
        const m = k * (1 - up);
        const c = t % 4;
        const hit = c < 1.8 ? Math.max(0, Math.sin((c / 0.6) * Math.PI * 2)) : 0;
        const turn = c < 1.8 ? 0 : Math.sin(t * 5) * 0.2;
        arms(tags, m, [0.95 + hit * 0.55, turn, 0.55 + hit * 0.5, 0], [0.95, -0.1, 0.45, 0.25]);
        const n = Math.floor(c / 0.6);
        if (c < 1.8 && c % 0.6 > 0.5 && n !== beat && m > 0.8) {
          beat = n;
          sfx.wrench(at.toArray());
        } else if (c >= 1.8) beat = -1;
        gesture(tags, 'gratta', k * up, 1.3);
        bow(tags, 0.34 * m, 0.18 * m);
      },
      banco(m) {
        // lima un pezzo nella morsa, poi si pulisce le mani
        if (m.t % 14 >= 9.5) return wipe(m);
        const s = Math.sin(m.t * 7);
        arms(
          tags,
          m.k,
          [0.95 + s * 0.16, -0.15, 0.75 - s * 0.24, -0.1],
          [0.9 + s * 0.1, 0.12, 0.85 - s * 0.14, 0.2],
        );
        bow(tags, (0.16 + s * 0.02) * m.k, 0.15 * m.k);
      },
      te({ k, t }) {
        gesture(tags, 'beve', k, t);
        // guarda l'auto nel muro e scuote la testa
        tags.testa!.rotation.y += Math.sin(t * 4) * 0.22 * k * pulse(t + 3, 9, 2.4);
      },
      porta(m) {
        wipe(m);
        tags.testa!.rotation.y += Math.sin(m.t * 0.8) * 0.6 * m.k;
      },
    },
  });
}
