import type { ClientMessage, PlayerState } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { ArmsShop } from '../../market/arms';
import { createBooth } from '../../market/booth';
import { ClothesShop } from '../../market/clothes';
import { Market } from '../../market/market';
import type { NightDeps } from '../night';
import type { Kit } from './kit';

/** I pannelli che si aprono in mezzo al gioco (armadio, officina, i tre negozi): mentre uno è aperto si sta fermi. */
export function createPanels({
  d,
  kit,
  sendPlace,
  others,
  signal,
}: {
  d: NightDeps;
  kit: Kit;
  sendPlace(): void;
  others(): readonly PlayerState[];
  signal: AbortSignal;
}) {
  const { net, garage } = d;
  const { isDay, player, view, wardrobe } = kit;
  /** la cassa dei negozi, che vendono solo di giorno: l'armadio del covo ha solo la roba già comprata */
  const till = (t: 'grocery' | 'gear') => ({
    selfId: net.selfId,
    gang: () => net.lobby.gang,
    buy(id: string) {
      sendPlace();
      sfx.markPurchase();
      net.send({ t, buy: id } as ClientMessage);
    },
  });
  // lo Sputnik (il minimarket sul viale), i vestiti di Franciscu, le armi del garage aperto nel palazzo 12 (Davide)
  const market = isDay
    ? new Market(
        {
          ...till('grocery'),
          scene: d.scene,
          camera: d.camera,
          players: others,
        },
        signal,
      )
    : null;
  const clothes = isDay
    ? new ClothesShop(
        { ...till('gear'), scene: d.scene, camera: d.camera, role: kit.roleNow },
        signal,
      )
    : null;
  const booth = isDay
    ? createBooth(d.scene, () => others().filter((p) => p.id !== net.selfId), signal)
    : null;
  const arms = isDay
    ? new ArmsShop(
        {
          ...till('gear'),
          role: kit.roleNow,
        },
        signal,
      )
    : null;
  /** i pannelli che tengono la videocamera e il mouse: mentre uno è aperto, chi gioca sta fermo */
  const panels = [
    wardrobe,
    garage.workshop,
    garage.billiards,
    garage.remote,
    market,
    clothes,
    arms,
  ];
  const atPanel = () => panels.some((p) => p?.isOpen);
  const openPanel = (p: { isOpen: boolean } | null, show: () => void) => {
    if (!p || p.isOpen) return;
    show();
    player.setEnabled(false);
    view.visible = false;
  };
  const closePanels = () => {
    for (const p of panels) {
      if (!p?.isOpen) continue;
      p.close();
      d.canvas.requestPointerLock?.()?.catch?.(() => {});
      player.setEnabled(true);
      view.visible = true;
    }
  };
  garage.remote.leave = closePanels;
  // al biliardo il mouse resta preso: con Esc se ne va, e si posa la stecca
  document.addEventListener(
    'pointerlockchange',
    () => {
      if (!document.pointerLockElement && garage.billiards.isOpen) closePanels();
    },
    { signal },
  );

  return { market, clothes, booth, arms, atPanel, openPanel, closePanels };
}
