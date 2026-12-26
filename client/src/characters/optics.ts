import * as THREE from 'three';
import { assetMesh } from '../assets';

// I mirini del tornitore (docs/colpo-banca.md, blender/banca/mirini.py): il punto rosso sul carrello della pistola e
// l'olografico sulla slitta della mitraglietta. Chi ha i mirini ha anche il freno di bocca, che è solo da vedere
// (blender/banca/armi.py). Li montano le mani (viewmodel.ts) e i compagni (remotePlayers.ts).

type Nine = 'pistola9' | 'mitra9';
type Gun = ReturnType<typeof assetMesh>;

/** id del modello, dove si appoggia sull'arma, e mezza lente (larga, alta) */
export const OPTIC = {
  pistola9: { id: 'mirino9', at: [0, 0.082, -0.022], half: [0.019, 0.015] },
  mitra9: { id: 'olografico9', at: [0, 0.1033, -0.05], half: [0.022, 0.0165] },
} as const satisfies Record<Nine, { id: string; at: readonly number[]; half: readonly number[] }>;

/** monta il mirino: quello della pistola sta sul carrello e si muove con lui */
export function mountOptic(gun: Gun, w: Nine) {
  const { id, at } = OPTIC[w];
  const m = assetMesh(id, { fine: true });
  m.group.position.set(at[0], at[1], at[2]);
  const slide = w === 'pistola9' ? gun.tags['carrello'] : undefined;
  if (slide) m.group.position.sub(slide.position);
  (slide ?? gun.group).add(m.group);
  return m;
}

/** avvita qualcosa sul filetto della canna; torna anche da dove esce la fiammata, nelle misure dell'arma */
export function mountMuzzle(gun: Gun, id: 'silenziatore9' | 'freno9' | 'frenomitra9') {
  const m = assetMesh(id, { fine: true });
  m.group.position.copy(gun.anchors['filetto']!);
  gun.group.add(m.group);
  return { group: m.group, tip: m.anchors['bocca']!.clone().add(m.group.position) };
}
export const BRAKE = { pistola9: 'freno9', mitra9: 'frenomitra9' } as const;

/** le mire di ferro della mitraglietta si coricano sulla slitta quando c'è la lente */
export function foldSights(gun: Gun, on: boolean) {
  gun.tags['mirino']?.rotation.set(on ? 1.5 : 0, 0, 0);
  gun.tags['tacca']?.rotation.set(on ? -1.5 : 0, 0, 0);
}

/** l'altezza della lente sull'arma: è lì che va l'occhio mirando */
export const lensHeight = (w: Nine, m: Gun) => OPTIC[w].at[1] + m.anchors['reticolo']!.y;

const eye = new THREE.Vector3();
const ray = new THREE.Vector3();
/**
 * Il segno rosso sta sulla linea dello sguardo, non è dipinto sul vetro: col rinculo l'arma si muove e lui resta dove va il
 * colpo. Fuori dalla lente non si vede.
 */
export function aimReticle(w: Nine, m: Gun, camera: THREE.Camera) {
  const mark = m.tags['reticolo']!;
  const lens = m.anchors['reticolo']!;
  m.group.updateWorldMatrix(true, false);
  camera.updateWorldMatrix(true, false);
  m.group.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
  m.group.worldToLocal(ray.set(0, 0, -1).applyMatrix4(camera.matrixWorld)).sub(eye);
  const t = ray.z < 0 ? (lens.z - eye.z) / ray.z : 0;
  const x = eye.x + ray.x * t;
  const y = eye.y + ray.y * t;
  const [hx, hy] = OPTIC[w].half;
  mark.visible = t > 0 && Math.abs(x) < hx && Math.abs(y - lens.y) < hy;
  mark.position.set(x, y, lens.z);
}
