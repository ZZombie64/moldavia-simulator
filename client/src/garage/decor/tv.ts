import * as THREE from 'three';
import { L, LUXURY_MODES } from '@game/shared';
import { antenna } from '../../audio/antenna';
import { sfx } from '../../audio/sfx';
import { dimmer, type Animate } from './live';
import { chance, H, noAerial, SHOWS, snow, W } from './tvShows';
import { tvVideo } from './tvVideo';

// Il televisore: i programmi stanno in tvShows/, disegnati a sbalzi come i cartoni di una volta e ingranditi. Vanno a
// orologio, così tutta la banda vede la stessa cosa. Col telecomando (garage/tvRemote.ts) si mette un video di YouTube:
// lo stende tvVideo.ts, e qui sotto resta il nero.

const OFF = LUXURY_MODES.tv! - 1;

export const tv: Animate = (b) => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const g = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  // da vicino i quadretti, da lontano le scritte intere
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  const glass = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.92), glass);
  /** le immagini dell'antenna: un tubo vecchio, meno acceso di uno schermo di oggi */
  let air: THREE.CanvasTexture | null = null;
  let drawn = 0;
  screen.position.copy(b.anchors['schermo']!);
  screen.rotation.y = Math.PI / 2;
  b.group.add(screen);
  const dim = dimmer(b);
  let frame = -1;
  /** un attimo di neve a ogni cambio di canale */
  let zap = 0;
  return {
    look: [0.21, 1.2, 0],
    prompt: () =>
      L(
        'E · telecomando (anche YouTube)',
        'E · remote (YouTube too)',
        'E · mando (también YouTube)',
      ),
    panel: 'tv',
    off: () => tvVideo().off(),
    update(t, dt, n, { state, now }) {
      const video = tvVideo();
      const playing = video.update(state.tv, screen, now);
      const fromAir = playing === 'air';
      if (fromAir && !air) {
        air = new THREE.CanvasTexture(antenna.canvas);
        air.colorSpace = THREE.SRGBColorSpace;
        air.minFilter = THREE.LinearFilter;
        air.generateMipmaps = false;
      }
      glass.map = fromAir ? air : map;
      glass.color.setScalar(fromAir ? 0.8 : 1);
      if (fromAir && drawn !== antenna.drawn) {
        drawn = antenna.drawn;
        air!.needsUpdate = true;
      }
      zap = Math.max(0, zap - dt);
      const f = Math.floor(t * 12);
      if (f === frame) return;
      frame = f;
      if (playing || (n === OFF && !state.tv)) {
        g.fillStyle = playing ? '#000' : '#0a0b0e';
        g.fillRect(0, 0, W, H);
      } else if (state.tv) (video.broken && antenna.up === false ? noAerial : snow)(g, f / 12);
      else (zap > 0 ? snow : SHOWS[n]![0])(g, f / 12);
      const bright = state.tv ? 0.85 : n === OFF ? 0 : SHOWS[n]![1];
      dim(bright * (0.88 + 0.12 * chance(f % 97)));
      map.needsUpdate = true;
    },
    used(p, n) {
      zap = n === OFF ? 0 : 0.3;
      sfx.pickClick();
      if (zap) sfx.chatter(p);
    },
  };
};
