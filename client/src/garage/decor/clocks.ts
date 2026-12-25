import type * as THREE from 'three';
import { L } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { ease, type Animate } from './live';

/** le lancette sull'ora vera di chi gioca, più `fast` minuti */
const hands = (tags: Record<string, THREE.Object3D>, fast: number) => {
  const now = new Date();
  const m = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + fast;
  // davanti +x: girare in senso orario è girare all'indietro attorno a x
  tags['ore']!.rotation.x = -(m / 720) * Math.PI * 2;
  tags['minuti']!.rotation.x = -(m / 60) * Math.PI * 2;
};

/** tre canti, uno ogni 1,1 s (sfx.cuckoo) */
const SONGS = 3;
export const cuckoo: Animate = ({ tags }) => {
  const [bird, door, bob] = [tags['uccello']!, tags['sportello']!, tags['pendolo']!];
  const home = bird.position.x;
  const total = SONGS * 1.1 + 0.7;
  let left = 0;
  return {
    look: [0.12, 1.72, 0],
    prompt: () =>
      L('E · fai cantare il cucù', 'E · make the cuckoo sing', 'E · haz cantar al cuco'),
    update(t, dt) {
      left = Math.max(0, left - dt);
      const on = total - left;
      hands(tags, 20);
      bob.rotation.x = Math.sin(t * 5.2) * 0.2;
      // lo sportello si apre, e l'uccellino si affaccia a ogni canto
      const open = left > 0 ? ease(Math.min(on / 0.18, left / 0.25)) : 0;
      door.rotation.y = -open * 2;
      const beat = (on - 0.25) % 1.1;
      const peck =
        left > 0.4 && on > 0.25 ? 0.75 + 0.25 * Math.cos((beat / 0.34) * Math.PI * 2) : 0;
      bird.position.x = home + 0.13 * open * (beat < 0.68 ? peck || 1 : 0.8);
      bird.rotation.z = left > 0 && beat < 0.68 ? -0.25 * Math.abs(Math.sin(beat * 9.2)) : 0;
    },
    used(p) {
      if (left > 0) return;
      left = total;
      sfx.cuckoo(p, SONGS);
    },
  };
};

export const grandfather: Animate = ({ tags }) => {
  let busy = 0;
  let last = 0;
  return {
    look: [0.15, 1.45, 0],
    prompt: () => L('E · carica la pendola', 'E · wind the clock', 'E · da cuerda al reloj'),
    update(t, dt) {
      busy = Math.max(0, busy - dt);
      hands(tags, 0);
      // un battito al secondo, col tic tac di chi ci sta vicino
      tags['pendolo']!.rotation.x = Math.sin(t * Math.PI) * (0.075 + 0.025 * Math.min(1, busy));
      last = t;
    },
    used(p) {
      if (busy > 0) return;
      const h = new Date(last * 1000).getHours() % 12 || 12;
      // non più di quattro rintocchi: chi la carica a mezzogiorno non ferma la partita
      const times = Math.min(4, h);
      busy = times * 1.5;
      sfx.chime(p, times);
    },
  };
};
