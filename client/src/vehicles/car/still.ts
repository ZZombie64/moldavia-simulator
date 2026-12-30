import * as THREE from 'three';
import { carStats, type CarParts, type FreshenerId } from '@game/shared';
import { BODY_Y, WHEELS } from './data';
import { Freshener, UNDER_MIRROR } from './freshener';
import { CARS } from './kinds';
import { buildBody, piece, rimOf } from './shell';

const STILL = { speed: 0, quat: new THREE.Quaternion(), running: false, open: 0, van: false };

/**
 * L'auto della banda ferma, solo da vedere (quella che non si usa, nel garage): la stessa scocca di quella che si guida
 * (shell.ts), con la sua vernice e i pezzi che ha montati. Origine a terra.
 */
export function stillCar(
  parts: CarParts,
  paint: number,
  mattress: boolean,
  shelves = false,
  scent?: FreshenerId,
  art = '',
) {
  const kind = parts.car ?? 'berlina';
  const { axle, radius, hub, steering, seats, coilZ, model } = CARS[kind];
  const { looks, lower } = carStats(parts);
  const shell = buildBody();
  shell.setCar(kind);
  shell.setPaint(paint);
  shell.setMattress(mattress);
  shell.setLooks(looks);
  shell.setShelves(shelves);
  shell.setArt(art);
  // tutto spento: fari, stop, quadro e radio (gli altri mezzi hanno i loro, con gli stessi nomi)
  shell.lamps.visible = shell.stops.visible = shell.radioLight.visible = false;
  for (const s of shell.gearSigns) s.obj.visible = false;
  for (const [name, o] of Object.entries(shell.own ?? {}))
    if (/^(fari|stop|radio-luce|marcia-.*|assetto-.*)$/.test(name)) o.visible = false;

  const o = new THREE.Group();
  const up = radius - hub - lower;
  shell.g.position.y = BODY_Y + up;
  o.add(shell.g);
  for (const w of WHEELS) {
    const { side } = w;
    const x = w.front ? axle.front : axle.rear;
    const wheel = rimOf(kind, looks.ruote).group;
    wheel.position.set(x, radius, side * axle.track);
    if (side < 0) wheel.rotation.y = Math.PI;
    // la molla, fra il mozzo e la scocca, come in looks.ts
    const spring = piece('molla', looks.ammortizzatori || 'serie').group;
    const wide = w.front ? 0.9 : 0.4;
    spring.position.set(x, radius - (w.front ? 0.02 : 0.05), side * coilZ[w.front ? 0 : 1]);
    spring.scale.set(wide, 0.43 - lower, wide);
    o.add(wheel, spring);
  }
  // il profumino sotto lo specchietto, fermo
  const { mirrors } = CARS[kind];
  const mirror = (mirrors ? shell.anchors : shell.spots)['specchio-c']!;
  const smell = new Freshener();
  smell.look = scent ?? 'alberello';
  smell.update(0, STILL);
  smell.root.position.copy(mirror).add(UNDER_MIRROR);
  smell.root.position.y -= mirrors?.drop ?? 0;
  shell.shown.add(smell.root);
  const ring = piece(model.ring).group;
  const column = new THREE.Group();
  column.position.set(steering.x, steering.y + up, seats[0]!.z);
  column.rotation.z = steering.tilt;
  o.add(column.add(ring));
  return o;
}
