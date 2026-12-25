import * as THREE from 'three';
import type { RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import { MovedBatch, type StaticBatch } from './batch';
import type { Physics } from './physics';

export const FLOOR_H = 2.8;

export const PALETTE = {
  snow: [0.86, 0.88, 0.92] as RGB,
  slush: [0.3, 0.29, 0.29] as RGB,
  concrete: [0.56, 0.54, 0.5] as RGB,
  wallGreen: [0.3, 0.47, 0.38] as RGB,
  whitewash: [0.8, 0.77, 0.68] as RGB,
  rust: [0.45, 0.3, 0.2] as RGB,
  darkWood: [0.3, 0.18, 0.11] as RGB,
  metal: [0.45, 0.45, 0.42] as RGB,
  sodium: [1.0, 0.55, 0.15] as RGB,
  bulb: [1.0, 0.78, 0.45] as RGB,
  litWindow: [1.0, 0.72, 0.38] as RGB,
  darkWindow: [0.05, 0.06, 0.09] as RGB,
};

/** Tutto ciò che serve per costruire un pezzo di città. */
export interface BuildContext {
  /** geometria in plastilina illuminata */
  clay: StaticBatch;
  /** geometria che emette luce (finestre accese, lampadine) */
  glow: StaticBatch;
  /** strati sottili appoggiati sopra altro (strisce, macchie): disegnati sempre sopra, niente sfarfallio */
  decal: StaticBatch;
  /** i corpi dei palazzi: plastilina ferma, perché la crosta (skin) ci sta sopra di un centimetro; se manca, in clay */
  wall?: StaticBatch;
  /** la crosta delle facciate (city/facciata.ts): fogli coi colori sui vertici, fra il muro e tutto il resto */
  skin?: StaticBatch;
  /** dettagli piccoli della facciata, che da lontano non si disegnano (city.see); se manca, in clay */
  detail?: StaticBatch;
  phys: Physics;
  lights: PointLight[];
  /** quota del terreno (world/city/terrain.ts): zero su strade e palazzi */
  heightAt(x: number, z: number): number;
}

/** Box visibile e solido insieme. */
export function solid(
  ctx: BuildContext,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  color: RGB,
) {
  ctx.clay.box(cx, cy, cz, sx, sy, sz, color);
  ctx.phys.still(cx, cy, cz, sx / 2, sy / 2, sz / 2);
}

export function addLight(
  ctx: BuildContext,
  x: number,
  y: number,
  z: number,
  color: RGB,
  intensity: number,
  range: number,
) {
  ctx.lights.push({
    pos: new THREE.Vector3(x, y, z),
    col: new THREE.Vector3(...color).multiplyScalar(intensity),
    range,
  });
}

const UP = new THREE.Vector3(0, 1, 0);
/**
 * Un contesto che sposta in (x, z) e gira di `angle` attorno a y (radianti, come `rotation.y` di
 * Three.js) tutto quello che riceve: forme, urti, luci, e le quote che chiede al terreno. Dentro si
 * costruisce come se il pezzo fosse dritto e centrato in zero. Le luci arrivano in `ctx.lights`
 * quando si chiama `done()`.
 */
export function movedContext(ctx: BuildContext, x: number, z: number, angle: number, y = 0) {
  const place = new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z);
  const turn = new THREE.Quaternion().setFromAxisAngle(UP, angle);
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const r = new THREE.Quaternion();
  const e = new THREE.Euler();
  const lights: PointLight[] = [];
  /** centro e rotazione di una scatola, portati nel mondo */
  const turned = (...[cx, cy, cz, rot]: [number, number, number, [number, number, number]?]) => {
    p.set(cx, cy, cz).applyMatrix4(place);
    // prima la rotazione del pezzo, poi quella di tutto il contesto
    r.setFromEuler(e.set(rot?.[0] ?? 0, rot?.[1] ?? 0, rot?.[2] ?? 0));
    e.setFromQuaternion(q.copy(turn).multiply(r), 'XYZ');
    return [e.x, e.y, e.z] as [number, number, number];
  };
  const moved: BuildContext = {
    clay: new MovedBatch(ctx.clay, place),
    glow: new MovedBatch(ctx.glow, place),
    decal: new MovedBatch(ctx.decal, place),
    detail: ctx.detail && new MovedBatch(ctx.detail, place),
    wall: ctx.wall && new MovedBatch(ctx.wall, place),
    skin: ctx.skin && new MovedBatch(ctx.skin, place),
    phys: {
      ...ctx.phys,
      box(cx, cy, cz, hx, hy, hz, rot) {
        const to = turned(cx, cy, cz, rot);
        return ctx.phys.box(p.x, p.y, p.z, hx, hy, hz, to);
      },
      still(cx, cy, cz, hx, hy, hz, rot) {
        const to = turned(cx, cy, cz, rot);
        ctx.phys.still(p.x, p.y, p.z, hx, hy, hz, to);
      },
    },
    lights,
    heightAt(lx, lz) {
      p.set(lx, 0, lz).applyMatrix4(place);
      return ctx.heightAt(p.x, p.z) - y;
    },
  };
  const done = () => {
    for (const l of lights) ctx.lights.push({ ...l, pos: l.pos.clone().applyMatrix4(place) });
  };
  return { ctx: moved, done };
}
