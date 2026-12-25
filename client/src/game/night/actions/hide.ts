import { L } from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { $ } from '../../../ui/dom';
import { toast } from '../../../ui/screens';
import type { ApartmentInfo } from '../../../world/apartments/apartment';
import type { NightParts } from '../parts';

/** Nascosti nell'armadio di una casa. */
export function createHide(n: NightParts) {
  const { st, feetPos, grab, residents, player, view } = n;
  function enterHide(apt: ApartmentInfo) {
    if (grab.held)
      return toast(
        L(
          'Con questa roba in braccio non ci entri.',
          'You won’t fit in there carrying that.',
          'Con eso en brazos no cabes.',
        ),
      );
    if (residents.sees(player.feet))
      return toast(
        L(
          'Ti sta guardando: lì dentro ti trova subito!',
          'They’re watching you: they’d find you in there right away!',
          'Te está mirando: ¡ahí dentro te encuentra enseguida!',
        ),
      );
    st.hideout = apt;
    const { eye, yaw } = apt.hide;
    const seat = eye.clone().setY(apt.bounds.min.y + 0.1);
    player.teleport(seat.x, seat.y, seat.z, yaw, 0);
    player.setRide(() => ({ seat, eye, dYaw: 0 }));
    player.torch = false;
    view.visible = false;
    st.holdE = false;
    $('closet').classList.add('on');
    sfx.creak(feetPos());
    toast(
      L(
        'Chiuso nell’armadio. Non respirare.',
        'Shut in the wardrobe. Don’t breathe.',
        'Dentro del armario. No respires.',
      ),
    );
  }
  function leaveHide() {
    if (!st.hideout) return;
    const { out, yaw } = st.hideout.hide;
    st.hideout = null;
    player.setRide(null);
    player.teleport(out.x, out.y, out.z, yaw, 0);
    view.visible = true;
    $('closet').classList.remove('on');
    sfx.creak([out.x, out.y, out.z]);
  }

  return { enter: enterHide, leave: leaveHide };
}
export type Hide = ReturnType<typeof createHide>;
