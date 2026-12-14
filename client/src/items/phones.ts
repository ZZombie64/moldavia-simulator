import * as THREE from 'three';
import { rollApartment } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import type { ApartmentInfo } from '../world/apartments/apartment';

// Il telefono a muro dell'ingresso, in ogni casa dove stanotte c'è qualcuno: chi vi ha visti ci va a
// chiamare la milizia. Spaccarlo è l'unico modo sicuro di impedirglielo; quali sono rotti lo tiene il server.

const COLORS = [
  [0.66, 0.16, 0.13],
  [0.2, 0.36, 0.3],
  [0.78, 0.72, 0.58],
  [0.16, 0.16, 0.18],
] as const;
/** altezza a cui lo si guarda */
const HANDLE = 1.42;

export function createPhones(
  scene: THREE.Scene,
  apartments: ApartmentInfo[],
  lootSeed: number,
  broken: string[],
) {
  const list = apartments
    .filter((apt) => rollApartment(lootSeed, apt.id).resident)
    .map((apt, i) => {
      const at = apt.marks.phone;
      const make = (variant: string) => {
        const g = assetMesh('telefono-muro', {
          variant,
          colors: { colore: [...COLORS[i % COLORS.length]!] },
        }).group;
        g.position.copy(at.pos);
        g.rotation.y = at.yaw;
        scene.add(g);
        return g;
      };
      const out = broken.includes(apt.id);
      return {
        apt: apt.id,
        broken: out,
        obj: make(out ? 'rotto' : 'intero'),
        point: at.pos.clone().setY(at.pos.y + HANDLE),
        make,
      };
    });
  return {
    /** quelli che funzionano ancora */
    working: () => list.filter((p) => !p.broken),
    smash(apt: string) {
      const p = list.find((x) => x.apt === apt);
      if (!p || p.broken) return;
      p.broken = true;
      scene.remove(p.obj);
      p.obj = p.make('rotto');
      sfx.crash([p.point.x, p.point.y, p.point.z], 0.5);
      return p.point;
    },
    dispose() {
      for (const p of list) scene.remove(p.obj);
      list.length = 0;
    },
  };
}
