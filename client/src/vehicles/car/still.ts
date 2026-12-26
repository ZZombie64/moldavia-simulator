import * as THREE from 'three';
import { carStats, type CarParts } from '@game/shared';
import { GETAWAY_REAR, STEERING } from '../../assets/catalog/veicoli/veicoli';
import { BODY_Y, FUGA, HUB, RADIUS, SEATS, WHEELS } from './data';
import { buildBody, piece } from './shell';

/**
 * L'auto della banda ferma, solo da vedere (quella che non si usa, nel garage): la stessa scocca di quella che si guida
 * (shell.ts), con la sua vernice e i pezzi che ha montati. Origine a terra.
 */
export function stillCar(parts: CarParts, paint: number, mattress: boolean) {
  const fuga = parts.car === 'fuga';
  const { looks, lower } = carStats(parts);
  const shell = buildBody();
  shell.setGetaway(fuga);
  shell.setPaint(paint);
  shell.setMattress(mattress);
  shell.setLooks(looks);
  // tutto spento: fari, stop, quadro e radio (l'auto della fuga ha i suoi, con gli stessi nomi)
  shell.lamps.visible = shell.stops.visible = shell.radioLight.visible = false;
  for (const s of shell.gearSigns) s.obj.visible = false;
  for (const [name, o] of Object.entries(shell.getaway ?? {}))
    if (/^(fari|stop|radio-luce|marcia-.*|assetto-.*)$/.test(name)) o.visible = false;

  const o = new THREE.Group();
  const radius = fuga ? FUGA.radius : RADIUS;
  const up = radius - HUB - lower;
  shell.g.position.y = BODY_Y + up;
  o.add(shell.g);
  for (const w of WHEELS) {
    const side = Math.sign(w.z);
    const x = fuga && !w.front ? GETAWAY_REAR : w.x;
    const rim = looks.ruote || 'serie';
    const wheel = (
      fuga ? piece('auto-fuga-ruota', rim === 'serie' ? undefined : rim) : piece('ruota', rim)
    ).group;
    wheel.position.set(x, radius, fuga ? side * FUGA.track : w.z);
    if (side < 0) wheel.rotation.y = Math.PI;
    // la molla, fra il mozzo e la scocca, come in looks.ts
    const spring = piece('molla', looks.ammortizzatori || 'serie').group;
    const wide = w.front ? 0.9 : 0.4;
    spring.position.set(x, radius - (w.front ? 0.02 : 0.05), side * (w.front ? 0.37 : 0.575));
    spring.scale.set(wide, 0.43 - lower, wide);
    o.add(wheel, spring);
  }
  const ring = piece(fuga ? 'auto-fuga-volante' : 'volante').group;
  const column = new THREE.Group();
  column.position.set(STEERING.x, STEERING.y + up, SEATS[0]!.z);
  column.rotation.z = STEERING.tilt;
  o.add(column.add(ring));
  return o;
}
