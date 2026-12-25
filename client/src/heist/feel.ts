import * as THREE from 'three';
import { settings } from '../base/settings';
import { sfx } from '../audio/sfx';

// Quello che si sente addosso in una sparatoria del colpo: il bordo rosso e la freccia verso chi ti ha preso, lo scossone,
// il segno quando il tuo colpo va a segno (uno per corpo, testa, corazza, scudo, e per chi va giù), lo schermo che pulsa
// quando la vita è poca, il pavimento che trema sotto il tank.
// Solo da vedere: chi prende e quanto lo decide il server.

/** quanto resta una freccia, un segno di colpo a segno (s) */
const ARROW = 1.3;
const MARK = 0.22;
/** dove è andato il mio colpo */
export type Struck = 'corpo' | 'testa' | 'corazza' | 'scudo';

export function createFeel() {
  const el = document.getElementById('heist-feel')!;
  el.innerHTML =
    '<div class="red"></div><div class="low"></div><div class="gas"></div><i class="mark"></i>';
  const [red, low, gas, mark] = [...el.children] as HTMLElement[];
  const arrows: { e: HTMLElement; from: THREE.Vector3; t: number }[] = [];
  let pain = 0;
  let marked = 0;
  let choke = 0;
  /** quanto trema il pavimento, e il colpo passato vicino: da che parte (−1…1) */
  let quake = 0;
  let near = 0;
  let nearSide = 0;
  const shake = new THREE.Vector3();
  return {
    /** preso: da dove, quanto (0–1 della vita) */
    hurt(from: THREE.Vector3, k: number) {
      pain = Math.min(1, pain + 0.45 + k * 2);
      const same = arrows.find((a) => a.from.distanceTo(from) < 1.5);
      if (same) {
        same.t = ARROW;
        same.from.copy(from);
        return;
      }
      const e = document.createElement('b');
      el.append(e);
      arrows.push({ e, from: from.clone(), t: ARROW });
      if (arrows.length > 5) arrows.shift()!.e.remove();
    },
    /** il mio colpo ha preso qualcuno */
    hit(on: Struck, dead = false) {
      sfx.mark(on, dead);
      marked = dead ? MARK * 1.8 : MARK;
      mark!.className = `mark ${on}${dead ? ' dead' : ''}`;
    },
    /** un passo del tank, o qualcosa di grosso che cade: k 0–1 */
    quake(k: number) {
      quake = Math.max(quake, Math.min(1, k));
    },
    /** un colpo che fischia accanto: side −1 a sinistra, 1 a destra */
    near(side: number) {
      near = 1;
      nearSide = side;
    },
    /** nel fumo del lacrimogeno */
    choke(on: boolean, dt: number) {
      choke = Math.max(0, Math.min(1, choke + (on ? dt * 3 : -dt * 0.7)));
    },
    /** di quanto trema la videocamera adesso (rad) */
    shake() {
      const hand = settings.shake;
      const k = pain * pain * 0.03 * hand;
      const q = quake * quake * 0.014 * hand * Math.sin(performance.now() / 24);
      const whiz = near * near * hand;
      return shake.set(
        (Math.random() - 0.5) * k + q - whiz * 0.004,
        (Math.random() - 0.5) * k - whiz * 0.006 * nearSide,
        0,
      );
    },
    /** life: 0–1; alive: in piedi */
    update(dt: number, feet: THREE.Vector3, yaw: number, life: number, alive: boolean) {
      pain = Math.max(0, pain - dt * 1.5);
      marked = Math.max(0, marked - dt);
      quake = Math.max(0, quake - dt * 3.2);
      near = Math.max(0, near - dt * 6);
      red!.style.opacity = String(Math.min(1, pain));
      const weak = alive && life < 0.35 ? (0.35 - life) / 0.35 : 0;
      low!.style.opacity = String(
        weak ? weak * (0.55 + 0.45 * Math.sin(performance.now() / 190)) : 0,
      );
      gas!.style.opacity = String(choke * 0.75);
      mark!.style.opacity = marked > 0 ? String(Math.min(1, marked / 0.08)) : '0';
      // si apre di scatto e si richiude
      mark!.style.transform = `scale(${(1 + Math.max(0, marked - MARK * 0.5) * 3).toFixed(3)})`;
      for (let i = arrows.length - 1; i >= 0; i--) {
        const a = arrows[i]!;
        a.t -= dt;
        if (a.t <= 0) {
          a.e.remove();
          arrows.splice(i, 1);
          continue;
        }
        const turn = Math.atan2(a.from.x - feet.x, -(a.from.z - feet.z)) + yaw;
        a.e.style.transform = `rotate(${turn}rad)`;
        a.e.style.opacity = String(Math.min(1, a.t * 1.6));
      }
    },
    dispose() {
      el.innerHTML = '';
    },
  };
}
