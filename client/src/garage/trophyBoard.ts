import * as THREE from 'three';
import { TROPHY_IDS, type GangState } from '@game/shared';
import { assetMesh } from '../assets';
import { GARAGES, SPOT, onGarage } from '../world/garage/layout';

/**
 * La bacheca dei trofei nel garage: una medaglia per ogni achievement
 * preso dalla banda. Si ridisegna quando ne arriva uno; di giorno, con E, si apre la lista (ui/trophies.ts).
 */
export class TrophyBoard {
  /** quello che si guarda per aprirla */
  readonly point = SPOT.trophies;
  private obj: THREE.Group | null = null;
  private mask = -1;

  private yaw = GARAGES[1].yaw.trophies;

  constructor(private readonly scene: THREE.Scene) {
    onGarage(({ yaw }) => {
      this.yaw = yaw.trophies;
      this.place();
    });
  }

  /** al muro, verso l'interno */
  private place() {
    this.obj?.position.copy(SPOT.trophyWall);
    if (this.obj) this.obj.rotation.y = this.yaw;
  }

  /** i presi, un bit per achievement nell'ordine di TROPHY_IDS (k.n del modello) */
  sync(gang: GangState) {
    const got = gang.trophies ?? {};
    const mask = TROPHY_IDS.reduce((m, id, i) => (got[id] ? m | (1 << i) : m), 0);
    if (mask === this.mask) return;
    this.mask = mask;
    if (this.obj) {
      this.obj.removeFromParent();
      this.obj.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    const g = assetMesh('bacheca-trofei', { n: mask }).group;
    this.scene.add(g);
    this.obj = g;
    this.place();
  }
}
