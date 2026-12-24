import * as THREE from 'three';
import { L } from '@game/shared';
import type { GarageState } from '@game/shared';
import { assetMesh } from '../assets';
import { sfx } from '../audio/sfx';
import type { PointLight } from '../render/lights';
import { GARAGE_LAMPS, POINTS, toWorld } from '../world/garage/layout';
import type { Act, Device } from './device';

const TINT = {
  neon: new THREE.Vector3(0.86, 0.98, 0.88),
  'lampadina-filo': new THREE.Vector3(1, 0.78, 0.45),
};

interface Lamp {
  light: PointLight;
  /** colore da accesa */
  full: THREE.Vector3;
  on: THREE.Object3D;
  off: THREE.Object3D;
  neon: boolean;
}

/** Le lampade del garage e il loro interruttore. La lampada della lavagna resta sempre accesa. */
export class CeilingLights implements Device {
  readonly points = [toWorld(...POINTS.lightSwitch)];
  readonly lights: PointLight[];
  private readonly lamps: Lamp[];
  private was: boolean | null = null;
  /** secondi da quando si è accesa: il neon ci mette un po' */
  private since = 9;

  constructor(
    scene: THREE.Scene,
    private readonly act: Act,
  ) {
    this.lamps = GARAGE_LAMPS.map((l) => {
      const { group, tags } = assetMesh(l.id);
      group.position.copy(toWorld(...l.at));
      scene.add(group);
      const full = TINT[l.id].clone().multiplyScalar(l.power);
      const pos = toWorld(l.at[0], l.at[1] - 0.15, l.at[2]);
      return {
        light: { pos, col: full.clone(), range: l.range },
        full,
        on: tags['acceso']!,
        off: tags['spento']!,
        neon: l.id === 'neon',
      };
    });
    this.lights = this.lamps.map((l) => l.light);
    const s = assetMesh('interruttore').group;
    s.position.copy(this.points[0]!);
    s.rotation.y = Math.PI / 2;
    scene.add(s);
  }

  prompt(s: GarageState) {
    return s.light
      ? L('E · spegni la luce', 'E · turn off the light', 'E · apaga la luz')
      : L('E · accendi la luce', 'E · turn on the light', 'E · enciende la luz');
  }

  use(s: GarageState) {
    this.act({ do: 'light', on: !s.light });
  }

  update(dt: number, s: GarageState) {
    this.since += dt;
    if (s.light !== this.was) {
      if (this.was !== null) {
        sfx.pickClick();
        if (s.light) this.since = 0;
      }
      this.was = s.light;
    }
    this.lamps.forEach((l, i) => {
      // il neon sfarfalla due volte prima di prendere
      const t = this.since - i * 0.12;
      const lit = s.light && (!l.neon || t > 0.7 || (t > 0.1 && t < 0.18) || (t > 0.4 && t < 0.52));
      l.on.visible = lit;
      l.off.visible = !lit;
      l.light.col.copy(l.full).multiplyScalar(lit ? 1 : 0);
    });
  }
}
