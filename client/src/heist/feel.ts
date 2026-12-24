import * as THREE from 'three';
import { sfx } from '../audio/sfx';

// Quello che si sente addosso in una sparatoria del colpo: il bordo rosso e la freccia verso chi ti ha preso, lo scossone,
// la croce quando il tuo colpo va a segno (rossa se lo stendi), lo schermo che pulsa quando la vita è poca.
// Solo da vedere: chi prende e quanto lo decide il server.

/** quanto resta una freccia, un segno di colpo a segno (s) */
const ARROW = 1.3;
const MARK = 0.22;

export function createFeel() {
  const el = document.getElementById('heist-feel')!;
  el.innerHTML =
    '<div class="red"></div><div class="low"></div><div class="gas"></div><i class="mark"></i>';
  const [red, low, gas, mark] = [...el.children] as HTMLElement[];
  const arrows: { e: HTMLElement; from: THREE.Vector3; t: number }[] = [];
  let pain = 0;
  let marked = 0;
  let choke = 0;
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
    hit(dead: boolean, head = false) {
      sfx.mark(dead, head);
      marked = dead ? MARK * 1.8 : MARK;
      mark!.className = `mark${dead ? ' dead' : ''}${head ? ' head' : ''}`;
    },
    /** nel fumo del lacrimogeno */
    choke(on: boolean, dt: number) {
      choke = Math.max(0, Math.min(1, choke + (on ? dt * 3 : -dt * 0.7)));
    },
    /** di quanto trema la videocamera adesso (rad) */
    shake() {
      const k = pain * pain * 0.03;
      return shake.set((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, 0);
    },
    /** life: 0–1; alive: in piedi */
    update(dt: number, feet: THREE.Vector3, yaw: number, life: number, alive: boolean) {
      pain = Math.max(0, pain - dt * 1.5);
      marked = Math.max(0, marked - dt);
      red!.style.opacity = String(Math.min(1, pain));
      const weak = alive && life < 0.35 ? (0.35 - life) / 0.35 : 0;
      low!.style.opacity = String(
        weak ? weak * (0.55 + 0.45 * Math.sin(performance.now() / 190)) : 0,
      );
      gas!.style.opacity = String(choke * 0.75);
      mark!.style.opacity = marked > 0 ? '1' : '0';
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
