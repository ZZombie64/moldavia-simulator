import * as THREE from 'three';
import { L, wrapAngle } from '@game/shared';
import { sfx } from '../../../audio/sfx';
import { toast } from '../../../ui/screens';
import { couchSeats } from '../../../world/garage/layout';
import type { NightParts } from '../parts';

/** per quanto resta scritto come alzarsi (ms): poi si guarda la tv in pace */
const TOLD = 7000;
/** quanto ci si gira da seduti (rad): oltre si vedrebbe il proprio corpo da dietro */
const TURN = 1.7;

/** Seduti sul divano o sulla poltrona del garage (garage/couch.ts). */
export function createCouch(n: NightParts) {
  const { st, net, garage, grab, lift, player, feetPos } = n;
  garage.couch.attach(() => st.others.filter((p) => p.id !== net.selfId));
  let since = 0;
  /** da dove ci si è seduti: ci si rialza lì, che è libero di sicuro */
  let from = player.feet.clone();
  let seats = couchSeats();

  function leave() {
    if (st.couch === null) return;
    st.couch = null;
    garage.couch.hide();
    player.setRide(null);
    const to = seats === couchSeats() ? from : garage.couch.door;
    player.teleport(to.x, to.y, to.z, player.yaw, player.pitch);
    sfx.creak(feetPos());
  }

  return {
    sit(i: number) {
      const seat = couchSeats()[i];
      if (!seat || player.riding || st.down || st.arrested) return;
      if (grab.held || lift.held)
        return toast(
          L(
            'Prima posa quello che hai in mano.',
            'Put that down first.',
            'Antes suelta lo que llevas.',
          ),
        );
      st.couch = i;
      since = performance.now();
      from = player.feet.clone();
      seats = couchSeats();
      const ahead = seat.yaw - Math.PI / 2;
      player.teleport(seat.feet.x, seat.feet.y, seat.feet.z, ahead, -0.04);
      player.setRide(() => {
        const turn = wrapAngle(player.yaw - ahead);
        const dYaw = THREE.MathUtils.clamp(turn, -TURN, TURN) - turn;
        return { seat: seat.feet, eye: seat.eye, dYaw };
      });
      garage.couch.show(
        i,
        net.lobby.players.find((p) => p.id === net.selfId),
      );
      sfx.creak(feetPos());
    },
    leave,
    /** ogni fotogramma: il garage è cambiato, o in due sullo stesso posto si alza uno */
    update() {
      if (st.couch === null) return;
      if (seats !== couchSeats() || garage.couch.taken(st.couch, net.selfId)) leave();
    },
    prompt() {
      if (performance.now() - since > TOLD) return '';
      return st.focus?.type === 'garage'
        ? L(
            'E · telecomando  ·  SPAZIO · alzati',
            'E · remote  ·  SPACE · stand up',
            'E · mando  ·  ESPACIO · levántate',
          )
        : L('E o SPAZIO · alzati', 'E or SPACE · stand up', 'E o ESPACIO · levántate');
    },
  };
}
export type CouchActions = ReturnType<typeof createCouch>;
