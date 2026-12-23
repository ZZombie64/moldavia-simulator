import * as THREE from 'three';
import { settings } from '../ui/settings';
import { clayShared } from './clay';

// Ora del giorno → luce della plastilina: ambiente, sole o luna, nebbia e cielo, quanto brillano
// finestre e lampioni. Solo uniform dei materiali plastilina (niente luci di Three.js).

type C = [number, number, number];

/** chiavi della giornata: ora, ambiente, sole/luna, nebbia e cielo, notte (0 giorno pieno, 1 notte fonda) */
const KEYS: { h: number; amb: C; sun: C; fog: C; night: number }[] = [
  { h: 0, amb: [0.11, 0.11, 0.15], sun: [0.24, 0.27, 0.4], fog: [0.035, 0.045, 0.085], night: 1 },
  { h: 5, amb: [0.11, 0.11, 0.15], sun: [0.24, 0.27, 0.4], fog: [0.035, 0.045, 0.085], night: 1 },
  { h: 6.1, amb: [0.3, 0.26, 0.3], sun: [0.55, 0.38, 0.32], fog: [0.45, 0.32, 0.35], night: 0.6 },
  { h: 7.5, amb: [0.42, 0.42, 0.44], sun: [0.75, 0.66, 0.5], fog: [0.55, 0.62, 0.72], night: 0.1 },
  { h: 12, amb: [0.48, 0.5, 0.52], sun: [0.85, 0.8, 0.66], fog: [0.6, 0.7, 0.82], night: 0 },
  { h: 17.5, amb: [0.45, 0.44, 0.44], sun: [0.85, 0.7, 0.5], fog: [0.62, 0.64, 0.7], night: 0 },
  { h: 20, amb: [0.3, 0.22, 0.25], sun: [0.75, 0.42, 0.28], fog: [0.6, 0.38, 0.32], night: 0.45 },
  { h: 21.5, amb: [0.16, 0.14, 0.2], sun: [0.32, 0.27, 0.42], fog: [0.12, 0.1, 0.2], night: 0.85 },
  { h: 23, amb: [0.11, 0.11, 0.15], sun: [0.24, 0.27, 0.4], fog: [0.035, 0.045, 0.085], night: 1 },
  { h: 24, amb: [0.11, 0.11, 0.15], sun: [0.24, 0.27, 0.4], fog: [0.035, 0.045, 0.085], night: 1 },
];

const lerp3 = (a: C, b: C, t: number) => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * t) as C;

export function createSky(scene: THREE.Scene) {
  scene.background = new THREE.Color();
  let night = 1;
  return {
    /** 0 = giorno pieno, 1 = notte fonda */
    get night() {
      return night;
    },
    /** ora decimale (0–24), luminosità dalle impostazioni */
    set(hour: number, brightness: number) {
      const h = ((hour % 24) + 24) % 24;
      let i = 0;
      while (i < KEYS.length - 2 && KEYS[i + 1]!.h <= h) i++;
      const a = KEYS[i]!,
        b = KEYS[i + 1]!;
      const t = THREE.MathUtils.smoothstep(h, a.h, b.h);
      night = a.night + (b.night - a.night) * t;
      clayShared.uAmbient.value.set(...lerp3(a.amb, b.amb, t)).multiplyScalar(brightness);
      clayShared.uMoonCol.value.set(...lerp3(a.sun, b.sun, t)).multiplyScalar(brightness);
      const fog = lerp3(a.fog, b.fog, t);
      clayShared.uFogColor.value.set(...fog);
      scene.background = (scene.background as THREE.Color).setRGB(...fog);
      // di giorno l'aria è limpida, di notte la foschia chiude la vista
      clayShared.uFogNear.value = 50 + (1 - night) * 70;
      clayShared.uFogFar.value = 160 + (1 - night) * 90;
      // chi vede meno lontano (impostazioni): la foschia si chiude prima, e nasconde dove finisce la città
      if (settings.view < clayShared.uFogFar.value) {
        clayShared.uFogNear.value *= settings.view / clayShared.uFogFar.value;
        clayShared.uFogFar.value = settings.view;
      }
      // il sole gira da est a ovest; di notte la luna sta alta
      const sunA = ((h - 6) / 12) * Math.PI;
      if (night < 0.7)
        clayShared.uMoonDir.value
          .set(Math.cos(sunA), Math.max(0.25, Math.sin(sunA)), 0.35)
          .normalize();
      else clayShared.uMoonDir.value.set(0.4, 0.8, 0.3).normalize();
      clayShared.uNight.value = night;
    },
    /** dopo set(), solo per questo fotogramma: fumo attorno alla videocamera (0..1) */
    smoke(k: number) {
      const grey = new THREE.Vector3(0.7, 0.69, 0.64).multiplyScalar(1 - night * 0.62);
      const m = Math.min(1, k * 1.5);
      clayShared.uFogColor.value.lerp(grey, m);
      (scene.background as THREE.Color).lerp(new THREE.Color(grey.x, grey.y, grey.z), m);
      // da trenta metri di visibilità a un palmo dal naso
      clayShared.uFogFar.value = 30 * (1 / 30) ** k;
      clayShared.uFogNear.value = clayShared.uFogFar.value * 0.12;
    },
  };
}

export type Sky = ReturnType<typeof createSky>;
