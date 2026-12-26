import * as THREE from 'three';
import { PATROLS } from '../../npc/militia/patrols';
import { createWake } from '../../vehicles/wake';
import { groundKind, waterAt } from '../../world/city/ground';
import type { NightParts } from './parts';

/** Marmitte, polvere e sgommate di tutto quello che guida la banda, delle volanti e del traffico. */
export function createWakes(n: NightParts) {
  const { d, net, city, car, moped, sidecar, jobs, van, moto, player } = n;
  const wake = createWake({
    smoke: d.smoke,
    wreck: d.wreck,
    heightAt: city.heightAt,
    ground: (x, z) => groundKind(x, z, city.inBuilding),
    water: waterAt,
  });

  /** marmitte, polvere e sgommate di tutto quello che guida la banda */
  function updateWakes(dt: number) {
    for (const h of car.takeHits()) d.wreck.hit('berlina', h);
    d.wreck.steam('berlina', dt, () =>
      new THREE.Vector3(1.6, 0.35, (Math.random() - 0.5) * 0.8)
        .applyQuaternion(car.quaternion)
        .add(car.position),
    );
    if (car.smoke > 0.12 && !car.seats.includes(net.selfId) && Math.abs(car.speed) < 3)
      wake.cabin(dt, car.smoke, car.position, car.quaternion);
    for (const c of d.traffic(player.feet))
      wake.ride(`traffico${c.i}`, dt, {
        pos: c.pos,
        turn: c.yaw,
        on: true,
        revs: 0.3,
        pipe: [-2.1, 0.25, 0.45],
        wheels: [
          [-1.25, 0.07, -0.65],
          [-1.25, 0.07, 0.65],
        ],
      });
    let k = 0;
    // le volanti in giro: anche loro fumano, alzano polvere e schizzano
    for (const c of PATROLS)
      wake.ride(`volante${k++}`, dt, {
        pos: c.pos,
        // le volanti hanno il muso verso -z
        turn: c.yaw + Math.PI / 2,
        on: Math.abs(c.speed) > 0.3,
        revs: Math.min(1, Math.abs(c.speed) / 18),
        pipe: [-2.2, 0.22, 0.45],
        wheels: [
          [-1.3, 0.07, -0.68],
          [-1.3, 0.07, 0.68],
        ],
      });
    const big = n.onVan();
    if (car.position.y > -20)
      // «auto» è già il nome dell'auto da rubare per il colpo (jobs.rides)
      wake.ride('berlina', dt, {
        pos: car.position,
        turn: car.quaternion,
        on: !!car.seats[0],
        revs: car.revs,
        slip: car.skidding,
        flat: car.flat,
        // il furgone è più lungo, e i portelloni arrivano in fondo
        pipe: big ? [-2.4, -0.3, 0.5] : [-2.2, -0.34, 0.45],
        wheels: [-0.68, 0.68].map((z): [number, number, number] => [big ? -1.5 : -1.3, -0.5, z]),
      });
    wake.ride('motorino', dt, {
      pos: moped.position,
      turn: moped.yaw,
      on: !!moped.rider,
      revs: Math.min(1, Math.abs(moped.speed) / 14),
      pipe: [-0.75, 0.2, 0.1],
      wheels: [[-0.6, 0.05, 0]],
      oily: true,
    });
    for (const [id, r] of [
      ['moto', sidecar] as const,
      ['motobanda', moto.ride] as const,
      ['furgone', van.ride] as const,
      ...jobs.rides,
    ]) {
      const isVan = id === 'van' || id === 'furgone';
      if (r)
        wake.ride(id, dt, {
          pos: r.position,
          turn: r.yaw,
          on: !!r.rider,
          revs: Math.min(1, Math.abs(r.speed) / 18),
          pipe: isVan ? [-2.4, 0.3, 0.5] : id === 'auto' ? [-2.1, 0.25, 0.45] : [-1.1, 0.3, -0.25],
          wheels:
            isVan || id === 'auto'
              ? [-0.68, 0.68].map((z): [number, number, number] => [isVan ? -1.5 : -1.2, 0.1, z])
              : [[-0.72, 0.1, 0]],
        });
    }
  }

  return { update: updateWakes, step: wake.step };
}
