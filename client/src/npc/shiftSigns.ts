import * as THREE from 'three';
import { isShiftHome, rollApartment } from '@game/shared';
import { assetMesh } from '../assets';
import { clayMaterial } from '../render/clay';
import type { ApartmentInfo } from '../world/apartments/apartment';
import type { Stairwell } from '../world/city/building';
import { PALETTE } from '../world/context';
import { flatCommute } from './commute';
import type { Residents } from './residents';

// Come si capisce da fuori chi c'è nelle case dei portuali di Navi (docs/turni-navi.md): la finestra accesa (qualcuno è
// in piedi adesso), la bicicletta al portone (l'operaio è in casa), la tuta stesa (stanotte riposa), le scarpe sul
// pianerottolo (scarponi: è in casa; ciabatte: è al lavoro). Sempre vero, e uguale per tutti: lo dice l'orologio.

/** i telai: chiari, che al buio si vedano da lontano */
const FRAMES: [number, number, number][] = [
  [0.75, 0.24, 0.16],
  [0.85, 0.7, 0.25],
  [0.45, 0.68, 0.72],
  [0.8, 0.78, 0.7],
];

export function createShiftSigns(
  scene: THREE.Scene,
  homes: ApartmentInfo[],
  wells: Stairwell[],
  lootSeed: number,
  residents: Pick<Residents, 'litIn' | 'homeIn'>,
  heightAt: (x: number, z: number) => number,
) {
  const root = new THREE.Group();
  scene.add(root);
  const glass = clayMaterial({ color: PALETTE.litWindow, unlit: true, amp: 0 });
  const pane = new THREE.BoxGeometry(1, 1, 1);
  interface Sign {
    apt: string;
    lit: THREE.Group;
    work: { shoes: THREE.Object3D[]; bike: THREE.Object3D } | null;
  }
  const list = homes
    .filter((a) => isShiftHome(a.id))
    .flatMap((apt, i): Sign[] => {
      const [, bi, fl, side] = /^a(\d+)-(\d+)-([LR])$/.exec(apt.id) ?? [];
      const well = wells.find((w) => w.bi === Number(bi));
      if (!well) return [];
      const roll = rollApartment(lootSeed, apt.id);
      const mine = (well.windows ?? []).filter(
        (w) => w.floor === Number(fl) && w.side === (side === 'L' ? -1 : 1),
      );
      const lit = new THREE.Group();
      for (const w of mine) {
        const m = new THREE.Mesh(pane, glass);
        // un velo sopra il vetro spento
        m.scale.copy(w.size).add(new THREE.Vector3(0, 0, 0.03));
        m.position.copy(w.at);
        lit.add(m);
      }
      lit.visible = false;
      root.add(lit);
      const put = (o: THREE.Object3D, p: THREE.Vector3, yaw: number) => {
        o.position.copy(p);
        o.rotation.y = yaw;
        root.add(o);
        return o;
      };
      if (!roll.shift) {
        // riposa: la tuta è stesa sotto la sua finestra, sulla strada
        const w = roll.resident && mine.find((x) => x.out > 0);
        if (w)
          put(
            assetMesh('tuta-stesa').group,
            // accanto alla finestra, verso il portone
            w.at.clone().add(new THREE.Vector3(-apt.side * (w.size.x / 2 + 0.75), 0.55, 0.02)),
            -Math.PI / 2,
          );
        return [{ apt: apt.id, lit, work: null }];
      }
      const door = apt.doorCenter;
      const step = new THREE.Vector3(door.x - apt.side * 0.3, apt.hinge.y, door.z + 0.2);
      const yaw = apt.side < 0 ? 0 : Math.PI;
      const shoes = (['scarponi', 'ciabatte'] as const).map((variant) =>
        put(assetMesh('scarpe-porta', { variant }).group, step, yaw),
      );
      const telaio = FRAMES[i % FRAMES.length]!;
      const { bike } = flatCommute(apt, well, heightAt);
      return [
        {
          apt: apt.id,
          lit,
          work: {
            shoes,
            bike: put(assetMesh('bicicletta', { colors: { telaio } }).group, bike!.at, bike!.yaw),
          },
        },
      ];
    });
  const update = () => {
    for (const x of list) {
      x.lit.visible = residents.litIn(x.apt);
      if (!x.work) continue;
      const home = residents.homeIn(x.apt);
      x.work.bike.visible = home;
      x.work.shoes[0]!.visible = home;
      x.work.shoes[1]!.visible = !home;
    }
  };
  update();
  return { update, dispose: () => scene.remove(root) };
}
