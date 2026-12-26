import { WORKSHOP, inWorkshop } from '@game/shared';
import { stampAsset } from '../../assets';
import { FIGURES } from '../../npc/acting';
import { roadNet } from './plan';
import { addLight, movedContext, type BuildContext } from '../context';

// L'officina di Ponchutov [chiesta da Phil, 26 dicembre], sul viale dietro la villetta 136: il capannone aperto col ponte e
// l'auto di un cliente, e nel muro di dietro quella che un giorno non ha frenato. Modelli: blender/ponchutov/ponchutov.py.
// Le coordinate qui sono dell'officina (shared/src/mechanic.ts): origine a terra in mezzo alla porta, +x il piazzale.
// Quello che ci si compra: shared/src/mechanic.ts; come si muove lui: npc/ponchutov.ts.

/** il terreno in piano attorno: [x da, x a, z da, z a] */
export const WORKSHOP_FLAT = [-13, 9, -6, 7] as const;
/** l'auto nel muro di dietro */
const CRASH = { x: -8.5, z: -1.3, yaw: -0.55 };

/** dal mondo alle coordinate dell'officina */
export function workshopLocal(x: number, z: number): [number, number] {
  const [dx, dz] = [x - WORKSHOP.x, z - WORKSHOP.z];
  const [c, s] = [Math.cos(WORKSHOP.yaw), Math.sin(WORKSHOP.yaw)];
  return [dx * c - dz * s, dx * s + dz * c];
}
/** c'è l'officina? (`r`: quanto posto serve attorno) */
export function atWorkshop(x: number, z: number, r = 0) {
  const [lx, lz] = workshopLocal(x, z);
  const [x0, x1, z0, z1] = WORKSHOP_FLAT;
  return lx > x0 - r && lx < x1 + r && lz > z0 - r && lz < z1 + r;
}

/** sul cemento, dentro o sul piazzale: niente erba */
export function onConcrete(x: number, z: number) {
  const [lx, lz] = workshopLocal(x, z);
  return lx > -8.6 && lx < 7.5 && Math.abs(lz) < 3.85;
}

export function buildWorkshop(outer: BuildContext) {
  const { ctx, done } = movedContext(outer, WORKSHOP.x, WORKSHOP.z, WORKSHOP.yaw);
  stampAsset(ctx, 'officina-ponchutov', 0, 0, 0);
  stampAsset(ctx, 'berlina', -3.45, 1.4, -1.35, 0, {
    variant: 'parcheggiata',
    colors: { carrozzeria: [0.72, 0.56, 0.2] },
  });
  stampAsset(ctx, 'auto-schiantata', CRASH.x, 0.02, CRASH.z, CRASH.yaw);
  stampAsset(ctx, 'carrello-attrezzi', -6.3, 0.03, -3.1, -Math.PI / 2);
  stampAsset(ctx, 'compressore', -1.5, 0.03, -3.05, -Math.PI / 2);
  // la frenata: due strisce dal viale fino al muro, più storte che dritte
  const N = 14;
  for (const side of [-0.7, 0.7]) {
    let last: [number, number] | null = null;
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      // dalla strada (−z) gira verso il muro
      const x = -17.5 + 6 * k + Math.sin(k * 9) * 0.1;
      const z = -6.9 + 3.6 * k ** 2.2 + side * (1 - 0.15 * k);
      if (last) {
        const [px, pz] = last;
        const [mx, mz] = [(x + px) / 2, (z + pz) / 2];
        // sopra il marciapiede (suolo.ts, WALK_Y) un gradino più su
        const [gx, , gz] = inWorkshop(mx, mz);
        const walk = roadNet.fromEdge(gx, gz) < 0 ? 0.12 : 0;
        ctx.clay.box(
          mx,
          ctx.heightAt(mx, mz) + walk + 0.02,
          mz,
          Math.hypot(x - px, z - pz) + 0.02,
          0.02,
          0.19,
          [0.14, 0.13, 0.12],
          [0, -Math.atan2(z - pz, x - px), 0],
        );
      }
      last = [x, z];
    }
  }
  for (const [x, y, z] of [
    [-2.2, 2.75, 1.5],
    [-6.2, 2.5, 0.6],
  ] as const)
    addLight(ctx, x, y, z, [0.92, 0.95, 0.85], 1.2, 8);
  done();
  FIGURES.push({ id: 'ponchutov', x: WORKSHOP.x, y: 0.03, z: WORKSHOP.z, yaw: 0 });
}
