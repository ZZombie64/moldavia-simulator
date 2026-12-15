import * as THREE from 'three';
import { TROPHY_IDS, type GangState } from '@game/shared';
import { assetMesh } from '../assets';
import { POINTS, toWorld } from '../world/garage/layout';

/**
 * La bacheca dei trofei nel garage (parete est, fra i cavi e il bancone dello Zio Tolea): una medaglia per ogni achievement
 * preso dalla banda. Si ridisegna quando ne arriva uno; di giorno, con E, si apre la lista (ui/trophies.ts).
 */
export class TrophyBoard {
  /** quello che si guarda per aprirla */
  readonly point = toWorld(...POINTS.trophies);
  private obj: THREE.Group | null = null;
  private mask = -1;

  constructor(private readonly scene: THREE.Scene) {}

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
    const [x, , z] = POINTS.trophyWall;
    const g = assetMesh('bacheca-trofei', { n: mask }).group;
    g.position.copy(toWorld(x, 0, z));
    // guarda verso ovest, dentro il garage
    g.rotation.y = Math.PI;
    this.scene.add(g);
    this.obj = g;
  }
}
