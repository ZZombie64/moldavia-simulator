import * as THREE from 'three';
import { BRIDGE_RANK, HEIST_SETUPS, rankOf, type GangState } from '@game/shared';
import { assetMesh } from '../assets';
import { POINTS, toWorld } from '../world/garage/layout';

/**
 * La lavagna del colpo in banca nel garage (docs/colpo-banca.md): una foto col timbro per ogni setup fatto. Con E, di giorno, si
 * apre il pannello (ui/heistBoard.ts). Quando il samovar d'oro è della banda sta in mostra lì sotto.
 */
export function createHeistBoard(scene: THREE.Scene) {
  const m = assetMesh('lavagna-colpo');
  m.group.position.copy(toWorld(...POINTS.heistWall));
  m.group.rotation.y = Math.PI; // guarda verso ovest, dentro il garage
  scene.add(m.group);
  let samovar: THREE.Group | null = null;
  return {
    sync(gang: GangState) {
      const p = gang.heist;
      const on = rankOf(gang) >= BRIDGE_RANK;
      for (const s of HEIST_SETUPS) {
        const o = m.tags[`foto-${s}`];
        if (o) o.visible = on && !!p?.done.includes(s);
      }
      if (p?.samovar && !samovar) {
        samovar = assetMesh('samovar-oro').group;
        samovar.position.copy(toWorld(POINTS.persian[0], POINTS.persian[1], 0.95));
        samovar.rotation.y = Math.PI;
        scene.add(samovar);
      }
      if (samovar) samovar.visible = !!p?.samovar;
    },
  };
}
