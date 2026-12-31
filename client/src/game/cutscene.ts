import * as THREE from 'three';
import { settings } from '../base/settings';

// Le scene con le bande nere: quella d'inizio (intro.ts) e la fine del colpo (finale.ts). Una fila di inquadrature con una
// scritta sotto; ognuno la vede per conto suo e si salta con un tasto (la fine del colpo
// solo se la si è già vista una volta). Il mondo intanto va avanti.

export interface Shot {
  secs: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  /** dove guarda; chi lo muove in `tick` se lo porta dietro */
  look: THREE.Vector3;
  /** dove guarda alla fine, se si gira */
  then?: THREE.Vector3;
  text: string;
  /** chi parla; niente: la voce fuori campo */
  who?: boolean;
  /** il nome sopra la scritta */
  name?: string;
  /** il timbro in mezzo allo schermo */
  stamp?: string;
  /** teleobiettivo (gradi); niente: come si gioca */
  fov?: number;
  /** appena comincia */
  sound?(): void;
  /** a ogni fotogramma: `t` secondi dall'inizio dell'inquadratura */
  tick?(t: number, dt: number): void;
}

/** done: finita o saltata, si torna a giocare */
export function createCutscene(camera: THREE.PerspectiveCamera, done: () => void) {
  const box = document.getElementById('intro')!;
  const line = box.querySelector('p')!;
  const name = box.querySelector('b')!;
  const stamp = box.querySelector('h2')!;
  const hint = box.querySelector('small')!;
  let list: Shot[] = [];
  let canSkip = true;
  let i = 0;
  let t = 0;
  const at = new THREE.Vector3();
  const zoom = (fov: number) => {
    if (camera.fov === fov) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  };
  const show = () => {
    const s = list[i]!;
    line.textContent = s.text;
    line.classList.toggle('voice', !s.who);
    name.textContent = s.name ?? '';
    stamp.textContent = s.stamp ?? '';
    s.sound?.();
  };
  const stop = () => {
    if (!list.length) return false;
    list = [];
    zoom(settings.fov);
    box.classList.add('hidden');
    document.body.classList.remove('intro');
    return true;
  };
  const skip = (e: Event) => {
    if (!list.length) return;
    // Esc libera il mouse: ci pensa la pausa (main.ts)
    if (e instanceof KeyboardEvent && !['Space', 'Enter', 'KeyE'].includes(e.code)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (!canSkip) return;
    stop();
    done();
  };
  addEventListener('keydown', skip, true);
  return {
    get on() {
      return list.length > 0;
    },
    /** `skippable` falso: va guardata fino in fondo */
    start(shots: Shot[], skippable = true) {
      list = shots;
      canSkip = skippable;
      hint.classList.toggle('hidden', !skippable);
      i = t = 0;
      box.classList.remove('hidden');
      document.body.classList.add('intro');
      show();
    },
    /** interrotta: si è aperta una schermata, o è cominciata la notte */
    stop,
    /** dopo il gioco, che ha già messo la telecamera negli occhi del giocatore */
    update(dt: number) {
      if (!list.length) return;
      t += dt;
      if (t >= list[i]!.secs) {
        t = 0;
        if (++i >= list.length) {
          stop();
          done();
          return;
        }
        show();
      }
      const s = list[i]!;
      s.tick?.(t, dt);
      const k = t / s.secs;
      const soft = k * k * (3 - 2 * k);
      zoom(s.fov ?? settings.fov);
      camera.position.lerpVectors(s.from, s.to, soft);
      camera.lookAt(s.then ? at.lerpVectors(s.look, s.then, soft) : s.look);
    },
  };
}
