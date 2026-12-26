import * as THREE from 'three';
import { BRIDGE_RANK, HEIST_SETUPS, rankOf, type GangState } from '@game/shared';
import { assetMesh } from '../assets';
import { SPOT, onGarage } from '../world/garage/layout';

/**
 * La lavagna del colpo in banca nel garage (docs/colpo-banca.md): una foto col timbro per ogni setup fatto. Con E, di giorno, si
 * apre il pannello (ui/heistBoard.ts). Quando il samovar d'oro è della banda sta in mostra lì sotto.
 */
export function createHeistBoard(scene: THREE.Scene) {
  const m = assetMesh('lavagna-colpo');
  scene.add(m.group);
  // i mirini del tornitore: appuntati veri sul cartoncino dei silenziatori (se ne ha uno solo dei due)
  const sight = assetMesh('mirino9', { fine: true, scale: 4 }).group;
  const card = m.tags['foto-silenziatori'];
  if (card) sight.position.copy(card.position);
  sight.position.x += 0.04;
  sight.position.y -= 0.05;
  sight.rotation.y = -Math.PI / 2;
  m.group.add(sight);
  let samovar: THREE.Group | null = null;
  const place = () => samovar?.position.copy(SPOT.samovar);
  onGarage(({ yaw }) => {
    m.group.position.copy(SPOT.heistWall);
    m.group.rotation.y = yaw.heist;
    place();
  });
  return {
    sync(gang: GangState) {
      const p = gang.heist;
      const on = rankOf(gang) >= BRIDGE_RANK;
      for (const s of HEIST_SETUPS) {
        const o = m.tags[`foto-${s}`];
        if (o) o.visible = on && !!p?.done.includes(s);
      }
      sight.visible = on && !!p?.done.includes('mirini');
      if (p?.samovar && !samovar) {
        samovar = assetMesh('samovar-oro').group;
        place();
        samovar.rotation.y = Math.PI;
        scene.add(samovar);
      }
      if (samovar) samovar.visible = !!p?.samovar;
    },
  };
}
