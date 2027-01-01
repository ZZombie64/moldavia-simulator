import { ITEMS, L } from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { isHeavy } from '../../../items/grab';
import { perks } from '../../../market/perks';
import { toast } from '../../../ui/screens';
import type { NightParts } from '../parts';
import type { Rides } from '../rides';
import type { Handlers } from './types';

/** La roba: chi la prende, chi la posa, chi la mangia; armadio e negozi quando la banda cambia; l’ascensore. */
export function thingMessages(n: NightParts, rides: Rides) {
  const {
    st,
    net,
    loot,
    makeNoise,
    feetPos,
    inv,
    grab,
    refreshCarry,
    setInv,
    reaching,
    market,
    clothes,
    arms,
    elevator,
    isDay,
    player,
    wardrobe,
    remotes,
    syncDepot,
  } = n;
  return {
    item(msg) {
      loot.onItem(msg.item, msg.state);
      if (msg.by !== net.selfId) return;
      const kind = loot.kindOf(msg.item);
      if (msg.state?.at === 'held' && kind) {
        const at = reaching.get(msg.item) ?? player.feet.clone();
        reaching.delete(msg.item);
        sfx.pickup();
        if (isHeavy(kind)) {
          // si trascina: niente tasche
          grab.grab(msg.item, kind, at, player.yaw);
          toast(
            L(
              `${ITEMS[kind].name}: trascinalo · E molla · click lo lancia`,
              `${ITEMS[kind].name}: drag it · E let go · click throws it`,
              `${ITEMS[kind].name}: arrástralo · E suelta · clic lo lanza`,
            ),
          );
        } else {
          // si mette a mano in una borsa
          inv.offer(msg.item, kind);
          if (!st.invOpen) setInv(true);
        }
        refreshCarry();
      } else if (msg.state?.at !== 'held') {
        // di giorno: venduta allo Sputnik
        if (isDay && msg.state?.at === 'stash') sfx.stash();
        if (msg.state?.at === 'trunk') sfx.heave(feetPos());
        if (msg.state?.at === 'barca' || msg.state?.at === 'sidecar') sfx.heave(feetPos());
        if (msg.state?.at === 'moped' && kind) {
          sfx.heave(feetPos());
          toast(
            L(
              `${ITEMS[kind].name}: legato con gli elastici. Se Fred cade, vola via.`,
              `${ITEMS[kind].name}: strapped down. If Fred crashes, it flies off.`,
              `${ITEMS[kind].name}: atado con pulpos. Si Fred se cae, sale volando.`,
            ),
          );
        }
        if (msg.state?.at === 'world') {
          if (kind && !isHeavy(kind)) sfx.place(msg.state.pos);
          else sfx.drop(msg.state.pos);
          if (kind && !isHeavy(kind)) makeNoise(1, 'roba');
        }
        inv.remove(msg.item);
        grab.forget(msg.item);
        refreshCarry();
      }
    },
    ate(msg) {
      if (msg.id === net.selfId) perks.apply(msg.what);
      else {
        perks.heard(msg.what, msg.pos);
        if (!rides.mouthOf(msg.id, msg.what)) remotes.snack(msg.id, msg.what);
      }
    },
    stashValue(msg) {
      sfx.stash();
      toast(
        L(
          `Nella base: ${msg.value} lei di roba`,
          `At the base: ${msg.value} lei of stuff`,
          `En la base: ${msg.value} lei de botín`,
        ),
      );
    },
    lobby() {
      syncDepot();
      wardrobe?.refresh();
      market?.refresh();
      clothes?.refresh();
      arms?.refresh();
    },
    elevator(msg) {
      elevator?.set(msg.elevator);
      // il motore e le porte di ferro si sentono per tutte le scale: la colpa è di chi l'ha chiamato
      if (msg.by === net.selfId && !isDay) makeNoise(6, 'ascensore');
    },
  } satisfies Handlers;
}
