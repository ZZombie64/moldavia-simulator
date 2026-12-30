import { L } from '@game/shared';
import { sfx } from '../../../audio/sfx';
import type { Act } from '../../../characters/gestures';
import { isHeavy } from '../../../items/grab';
import { toast } from '../../../ui/screens';
import type { Focus } from '../aim';
import type { NightParts } from '../parts';
import type { Rides } from '../rides';
import { baseActions } from './base';
import { createCouch } from './couch';
import { createHide } from './hide';
import { homeActions } from './homes';
import { createRidingPrompt } from './riding';
import { createSpots } from './spots';
import type { Action, Actions, Hold } from './types';
import { vehicleActions } from './vehicles';

/** il gesto della mano per quello che si usa con E (gli altri aprono un pannello, o ti nascondono, o ti fanno salire) */
const GESTURE: Partial<Record<Focus['type'], Act>> = {
  item: 'take',
  elevator: 'press',
  villa: 'push',
  trunk: 'push',
  ko: 'hit',
  garage: 'press',
  mechanic: 'press',
  turner: 'press',
};
/** chi striscia o si arrampica è già dall'altra parte: la mano spingerebbe a vuoto */
const gestureOf = (f: Focus): Act | undefined =>
  f.type === 'villa' && f.what !== 'chiavistello' && f.what !== 'calendario'
    ? undefined
    : GESTURE[f.type];

/** Il tasto E: cosa si legge, cosa succede premendolo e cosa tenendolo premuto. L'ordine dei controlli è la precedenza. */
export function createActions(n: NightParts, rides: Rides) {
  const {
    st,
    lift,
    feetPos,
    grab,
    refreshCarry,
    bank,
    galleries,
    harbour,
    role,
    gear,
    isDay,
    player,
    view,
    bolted,
    buckets,
  } = n;
  const hide = createHide(n);
  const couch = createCouch(n);
  const actions: Actions = {
    ...baseActions(n, couch.sit),
    ...vehicleActions(n),
    ...homeActions(n, hide),
  };
  const actionOf = (f: Focus) => actions[f.type] as Action<Focus>;
  const spots = createSpots(n);
  const riding = createRidingPrompt(n);

  /** alla ringhiera del ballatoio: la roba che si trascina si cala in strada, a mani vuote si scavalca e si salta */
  const atRail = () => !isDay && !lift.held && (!!grab.held || !st.focus);
  /** le scalette e le reti del porto: si sale e si scende, e la roba che si trascina viene dietro */
  function useLadder() {
    if (!atRail() || !harbour.use(player.feet)) return false;
    sfx.heave(feetPos());
    return true;
  }
  function useRail() {
    const rail = atRail() ? galleries.over(player.feet, player.yaw) : null;
    if (!rail) return false;
    if (!grab.held) {
      player.teleport(rail.jump.x, rail.jump.y, rail.jump.z, player.yaw, player.pitch);
      return true;
    }
    grab.carryTo(rail.ground.clone().setY(rail.ground.y + 0.5));
    grab.release();
    view.act('drop');
    refreshCarry();
    sfx.heave(feetPos());
    toast(
      rail.shaft
        ? L(
            'Giù per la corda, piano piano: la roba è in fondo alla tromba delle scale.',
            'Down on the rope, nice and slow: the loot is at the bottom of the stairwell.',
            'Por la cuerda, despacito: el botín está al fondo del hueco de la escalera.',
          )
        : L(
            'Giù per la corda, piano piano: la roba è in strada.',
            'Down on the rope, nice and slow: the loot is in the street.',
            'Por la cuerda, despacito: el botín está en la calle.',
          ),
    );
    return true;
  }

  return {
    hide,
    couch,
    /** la scritta sotto il mirino: che tasto premere, su che cosa, e perché magari non si può */
    prompt(): string {
      if (st.hideout)
        return L('E · esci dall’armadio', 'E · get out of the wardrobe', 'E · sal del armario');
      if (st.couch !== null) return couch.prompt();
      if (st.snared)
        return L(
          'TIENI E · apri la tagliola',
          'HOLD E · open the bear trap',
          'MANTÉN E · abre el cepo',
        );
      if (st.bucket)
        return L('E · togliti il secchio', 'E · take the bucket off', 'E · quítate el cubo');
      if (player.riding) return riding.text();
      riding.off();
      if (bank.job) return bank.job.text;
      return (
        spots.barricade.prompt() ||
        (atRail() ? galleries.prompt(player.feet, player.yaw, !!grab.held) : '') ||
        (atRail() && st.focus?.type !== 'barca' ? harbour.prompt(player.feet) : '') ||
        spots.officeDoor.prompt() ||
        spots.shed.prompt() ||
        spots.place.prompt() ||
        spots.gate.prompt() ||
        (st.focus ? actionOf(st.focus).prompt(st.focus) : '')
      );
    },
    press() {
      if (st.hideout) return hide.leave();
      if (st.couch !== null && st.focus?.type !== 'garage') return couch.leave();
      if (st.snared) return;
      if (st.bucket) return buckets.off();
      if (st.ride.moped) return rides.leaveMoped();
      if (st.ride.sidecar) return rides.leaveSidecar();
      if (player.riding && st.couch === null) return rides.exitCar();
      // la banca: porte, chiavi, oro (heist/bank.ts); quello che si tiene premuto lo fa il giro
      if (bank.job) {
        if (bank.job.time) return;
        view.act('press');
        return bank.job.done();
      }
      if (lift.hurl()) {
        view.act('drop');
        return refreshCarry();
      }
      const f = st.focus;
      const act = f && actionOf(f);
      const gesture = f && gestureOf(f);
      if (f && act?.early?.(f)) {
        if (gesture && !grab.held) view.act(gesture);
        return;
      }
      if (useRail()) return;
      if (f?.type !== 'barca' && useLadder()) return;
      if (f && act?.hands?.(f)) return;
      // con qualcosa di pesante in mano, E lo molla (tranne al banco, dove si deposita): sopra il baule
      // aperto ci cade dentro
      if (grab.held && f?.type !== 'stash') {
        grab.release();
        view.act('drop');
        return refreshCarry();
      }
      if (!f || st.mapOn || !act?.press) return;
      // quello che non si può prendere (avvitato al muro, mani già piene) non muove la mano
      const cant = f.type === 'item' && (bolted(f) || (!!grab.held && isHeavy(f.kind)));
      if (gesture && !cant) view.act(gesture);
      act.press(f);
    },
    /** cosa si sta facendo tenendo E premuto */
    hold(): Hold | null {
      if (st.snared)
        return {
          key: 'tagliola',
          time: () => (role === 'forte' || gear.equip.includes('pinze') ? 1.8 : 4.5),
          noise: 2.5,
          why: 'tagliola',
          done() {
            st.snared = false;
            st.limp = 18;
            sfx.snap();
            toast(
              L(
                'Libero. Ma la gamba fa un male cane.',
                'Free. But your leg hurts like hell.',
                'Libre. Pero la pierna duele horrores.',
              ),
            );
          },
        };
      const f = st.focus;
      return (
        spots.barricade.hold() ??
        spots.gate.hold() ??
        spots.officeDoor.hold() ??
        spots.shed.hold() ??
        spots.place.hold() ??
        (f ? (actionOf(f).hold?.(f) ?? null) : null)
      );
    },
  };
}
export type ActionKeys = ReturnType<typeof createActions>;
