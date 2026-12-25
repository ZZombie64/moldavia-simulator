import * as THREE from 'three';
import { L, pick } from '@game/shared';
import { toast } from '../../../ui/screens';
import type { Body } from '../body';
import type { NightParts } from '../parts';
import type { Rides } from '../rides';
import type { Handlers } from './types';

/** La partita: lo stato di tutti venti volte al secondo, il colpo in banca, gli avvisi. */
export function sessionMessages(n: NightParts, body: Body, rides: Rides) {
  const {
    st,
    net,
    militia,
    lift,
    bank,
    escape,
    heistDown,
    office,
    sidecar,
    jobs,
    player,
    remotes,
  } = n;
  const onHeist = (msg: Parameters<typeof bank.message>[0]) => {
    bank.message(msg);
    if (heistDown() && !st.down) {
      // colpito in sella: la moto resta lì
      if (st.ride.sidecar) rides.leaveSidecar(true);
      player.setRide(null);
      body.fall(new THREE.Vector3(Math.sin(player.yaw) * 2, 1.5, Math.cos(player.yaw) * 2), true);
    }
  };
  return {
    snapshot(msg) {
      st.others = msg.players;
      remotes.apply(
        msg.players.filter(
          (p) =>
            !p.arrested &&
            !p.hidden &&
            !msg.car.seats.includes(p.id) &&
            msg.moped.rider !== p.id &&
            msg.sidecar?.rider !== p.id &&
            !msg.rides?.some((r) => r.rider === p.id),
        ),
      );
      if (sidecar && msg.sidecar?.apt === sidecar.apt)
        sidecar.apply(msg.sidecar, msg.players, msg.now);
      jobs.snapshot(msg.rides, msg.players, msg.now);
      militia.applySnapshot(msg.npcs);
      office.setClock(msg.now);
      office.apply(msg.office);
      bank.snapshot(msg.bank);
      lift.applySnapshot(msg.players);
      st.alarm = msg.alarm;
    },
    heistSetup(msg) {
      toast(
        jobs.message(
          msg,
          msg.by === net.selfId
            ? L('Tu', 'You', 'Tú')
            : (st.others.find((p) => p.id === msg.by)?.name ?? L('Qualcuno', 'Someone', 'Alguien')),
        ),
      );
    },
    toast(msg) {
      toast(pick(msg.text));
    },
    error(msg) {
      toast(pick(msg.message));
    },
    heist: onHeist,
    heistDoor: onHeist,
    heistShot(msg) {
      // per strada: i militi in piazza e quelli delle volanti
      if (!escape?.shot(msg)) onHeist(msg);
    },
    heistWave: onHeist,
    heistGas: onHeist,
    heistPhoto: onHeist,
    heistOut: onHeist,
  } satisfies Handlers;
}
