import * as THREE from 'three';
import { inBase, tvTime, type TvVideo } from '@game/shared';
import { getVolume, listenerPos } from '../../audio/sfx';
import { createYouTube } from '../../audio/youtube';
import { pane } from '../../render/pane';

// Il video di YouTube sul televisore: il riquadro di YouTube sta sotto al gioco, steso con una matrice CSS proprio dove si
// vede lo schermo, e il disegno del gioco lì è bucato (render/pane.ts).

/** il riquadro, in punti: le proporzioni dello schermo (1,4 × 0,92) */
const [PX, PY] = [912, 600];
/** fin dove si sente (m); da fuori, attraverso i muri, molto meno */
const RANGE = 24;

/** uno solo per tutta la partita: cambiando garage resta lui */
let shared: ReturnType<typeof create> | null = null;
export const tvVideo = () => (shared ??= create());

function create() {
  const box = document.createElement('div');
  box.id = 'tv-video';
  box.className = 'hidden';
  box.innerHTML = '<div></div>';
  document.body.prepend(box);
  box.style.width = `${PX}px`;
  box.style.height = `${PY}px`;
  const tube = createYouTube(box.querySelector('div')!, PX, PY);

  // dai punti del riquadro (y in giù) ai metri dello schermo
  const toMetres = new THREE.Matrix4();
  const all = new THREE.Matrix4();
  const view = new THREE.Matrix4();
  const at = new THREE.Vector3();
  let glass: THREE.Object3D | null = null;
  let now: { id: string; t: number } | null = null;

  /** stende il riquadro sullo schermo com'è visto adesso */
  function lay(camera: THREE.PerspectiveCamera) {
    if (!glass) return;
    pane.toGlass.copy(glass.matrixWorld).invert();
    // di spalle o dietro allo schermo non si stende: verrebbe a rovescio
    const seen = at.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(pane.toGlass).z > 0.02;
    box.style.visibility = seen ? '' : 'hidden';
    if (!seen) return;
    const { x: hx, y: hy } = pane.half;
    toMetres.makeScale((2 * hx) / PX, (-2 * hy) / PY, 1).setPosition(-hx, hy, 0);
    const [w, h] = [innerWidth / 2, innerHeight / 2];
    view.set(w, 0, 0, w, 0, -h, 0, h, 0, 0, 1, 0, 0, 0, 0, 1);
    all
      .multiplyMatrices(view, camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(glass.matrixWorld)
      .multiply(toMetres);
    const e = all.elements;
    // la profondità non serve, ma una matrice schiacciata il browser non la disegna
    [e[2], e[6], e[10], e[14]] = [0, 0, 1, 0];
    box.style.transform = `matrix3d(${e.map((n) => +n.toPrecision(9)).join()})`;
  }
  pane.lay = lay;

  return {
    /** qui YouTube non arriva: si guarda nel browser */
    get broken() {
      return tube.broken;
    },
    get title() {
      return tube.title;
    },
    openOutside() {
      if (now) tube.openOutside(now.id, now.t);
    },
    /** ogni fotogramma. serverNow: l'ora del server (ms). Vero se sullo schermo c'è il video, e il disegno non serve */
    update(video: TvVideo | null | undefined, screen: THREE.Object3D, serverNow: number) {
      glass = screen;
      screen.getWorldPosition(at);
      const l = listenerPos();
      const far = Math.hypot(at.x - l.x, at.y - l.y, at.z - l.z);
      now = video ? { id: video.id, t: tvTime(video, serverNow) } : null;
      const heard = !!now && far < RANGE;
      const inside = inBase([l.x, l.y, l.z]);
      const loud = Math.pow(1 - Math.min(1, far / RANGE), 1.5) * (inside ? 0.9 : 0.16);
      tube.update(
        heard ? { ...now!, stop: video!.stop !== undefined } : null,
        100 * getVolume('radio') * loud,
      );
      box.classList.toggle('hidden', !heard || tube.broken);
      // finché non parte resta la neve
      pane.on = heard && !tube.broken && tube.shown;
      return pane.on;
    },
    /** il televisore non c'è (più) */
    off() {
      now = glass = null;
      pane.on = false;
      box.classList.add('hidden');
      tube.update(null, 0);
    },
    debug: tube.debug,
  };
}
