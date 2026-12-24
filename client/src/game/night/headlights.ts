import * as THREE from 'three';
import { L } from '@game/shared';
import type { Net } from '../../net/net';
import { toast } from '../../ui/screens';
import type { GangCar } from '../../vehicles/car';
import { VILLA } from '../../world/apartments/villa';
import type { City } from '../../world/city/city';

/**
 * I fari accesi puntati sulle finestre di una villetta (docs/design.md, «Le villette», colpo 3): per un secondo e
 * mezzo entro 16 m e il padre si sveglia (lo decide il server, room.headlights). Lo controlla chi guida
 */
export function createHeadlights({
  net,
  city,
  car,
  sightBlocked,
  partyApt,
}: {
  net: Net;
  city: City;
  car: GangCar;
  sightBlocked(a: THREE.Vector3, b: THREE.Vector3): boolean;
  /** la villetta della festa: lì sono già tutti svegli */
  partyApt: string | null;
}) {
  const litVilla = new Map<string, number>();
  const litSent = new Set<string>();
  const LIT_RANGE = 16,
    LIT_TIME = 1.5,
    LIT_COS = Math.cos(0.45);
  return function headlightsOnVillas(dt: number) {
    const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(car.quaternion).setY(0).normalize();
    const from = car.position.clone();
    from.y += 1.2;
    for (const v of city.villas) {
      if (litSent.has(v.apt) || v.apt === partyApt) continue;
      // la facciata davanti, con le finestre: basta che un punto sia illuminato e in vista
      let ok = false;
      for (const z of [-3, 0, 3]) {
        const p = v.world(VILLA.dx + 0.3, z);
        p.y = city.heightAt(p.x, p.z) + VILLA.floor + 1.1;
        const to = p.clone().sub(from);
        const dist = to.length();
        if (dist > LIT_RANGE || to.setY(0).normalize().dot(fwd) < LIT_COS) continue;
        if (!sightBlocked(from, p)) {
          ok = true;
          break;
        }
      }
      const t = Math.max(0, (litVilla.get(v.apt) ?? 0) + (ok ? dt : -dt));
      litVilla.set(v.apt, t);
      if (t < LIT_TIME) continue;
      litSent.add(v.apt);
      net.send({ t: 'headlights', apt: v.apt });
      toast(
        L(
          'I fari sulle finestre: in casa si accende la luce. Il padre si è svegliato.',
          'Headlights on the windows: a light goes on inside. The father is awake.',
          'Los faros en las ventanas: se enciende una luz en la casa. El padre se ha despertado.',
        ),
      );
    }
  };
}
