import { heistPace } from '@game/shared';
import { ROLE_COLOR } from '../../characters/puppet';
import { perks } from '../../market/perks';
import type { NightParts } from './parts';

/** A che passo si va (roba in mano, gamba, mappa aperta, mira) e la mappa di carta. */
export function createPace(n: NightParts) {
  const {
    st,
    net,
    paperMap,
    militia,
    lift,
    grab,
    sturdyHands,
    guns,
    bank,
    car,
    party,
    lv,
    player,
  } = n;
  return function updatePace(dt: number, t: number) {
    paperMap.raise(st.mapOn, st.enabled, player.feet);
    // con la mappa aperta si cammina piano
    st.limp = Math.max(0, st.limp - dt);
    st.glued = Math.max(0, st.glued - dt);
    n.buckets.update(dt);
    perks.update(dt);
    player.mods.walk = st.snared
      ? 0
      : st.carryWalk *
        (st.mapOn ? 0.6 : 1) *
        (st.limp ? 0.6 : 1) *
        (st.glued ? 0.2 : 1) *
        (st.bucket ? 0.6 : 1) *
        perks.walk *
        heistPace(bank.me) *
        (1 - 0.45 * guns.aim);
    player.mods.canRun =
      !guns.aiming &&
      !st.limp &&
      !st.snared &&
      !st.glued &&
      !st.bucket &&
      !lift.held &&
      (!grab.held || sturdyHands());
    player.mods.jump = !st.snared && !st.glued && !party?.dancing;
    if (party?.dancing) player.mods.walk = 0;
    if (!paperMap.visible) return;
    const f = player.feet;
    const hears = lv('radio') >= 2;
    paperMap.draw(
      {
        self: { x: f.x, z: f.z, yaw: player.yaw },
        mates: st.others
          .filter((p) => p.id !== net.selfId && !p.arrested && p.pos[1] > -50)
          .map((p) => ({
            x: p.pos[0],
            z: p.pos[2],
            name: p.name,
            color: p.role ? ROLE_COLOR[p.role] : [0.5, 0.5, 0.5],
          })),
        cops: hears ? militia.positions().map((p) => ({ x: p.x, z: p.z })) : [],
        radio: hears,
        lost: militia.lastSpots(),
        car: { x: car.position.x, z: car.position.z, yaw: car.yaw },
      },
      t,
    );
  };
}
