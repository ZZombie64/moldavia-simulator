import * as THREE from 'three';
import { L, TOOLS, isMarketTool, pick } from '@game/shared';
import { sfx } from '../../../audio/sfx';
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
    barca,
    van,
    moto,
    jobs,
    player,
    view,
    car,
    city,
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
    foundTool({ tool, belt }) {
      const { name } = TOOLS[tool];
      sfx.pickup();
      toast(
        belt
          ? L(
              `${name}: trovato! È tuo, l’hai alla cintura.`,
              `${name}: lucky find! It’s yours, on your belt.`,
              `${name}: ¡vaya hallazgo! Es para ti, en el cinturón.`,
            )
          : L(
              `${name}: trovato! Cintura piena: lo ritrovi all’armadio.`,
              `${name}: lucky find! Your belt is full: it’ll be at the wardrobe.`,
              `${name}: ¡vaya hallazgo! Cinturón lleno: lo tendrás en el armario.`,
            ),
      );
    },
    worn({ tool, left }) {
      const name = TOOLS[tool].name;
      const food = tool === 'salame' || tool === 'scotch';
      const where = isMarketTool(tool)
        ? L('allo Sputnik', 'at the Sputnik', 'en el Sputnik')
        : L('all’armadio', 'at the wardrobe', 'en el armario');
      if (!left) {
        if (!food) sfx.thud(player.feet.toArray(), 0.5);
        toast(
          food
            ? L(
                `${name}: finito. Si ricompra ${where}, di giorno.`,
                `${name}: all gone. Buy more ${where}, by day.`,
                `${name}: se acabó. Se vuelve a comprar ${where}, de día.`,
              )
            : L(
                `${name}: in pezzi, si butta. Si ricompra ${where}, di giorno.`,
                `${name}: broken, bin it. Buy another ${where}, by day.`,
                `${name}: se ha roto, a la basura. Se vuelve a comprar ${where}, de día.`,
              ),
        );
      } else if (left === 1)
        toast(
          L(
            `${name}: ancora un uso e basta.`,
            `${name}: one use left.`,
            `${name}: queda un solo uso.`,
          ),
        );
    },
    snapshot(msg) {
      st.others = msg.players;
      remotes.apply(
        msg.players.filter(
          (p) =>
            !p.arrested &&
            !p.hidden &&
            !msg.car.seats.includes(p.id) &&
            msg.moped.rider !== p.id &&
            ![msg.sidecar, msg.moto, msg.boat, ...(msg.rides ?? [])].some(
              (r) => r?.rider === p.id || r?.crew?.includes(p.id),
            ),
        ),
      );
      if (sidecar && msg.sidecar?.apt === sidecar.apt)
        sidecar.apply(msg.sidecar, msg.players, msg.now);
      if (msg.boat) barca.apply(msg.boat, msg.players, msg.now);
      jobs.snapshot(msg.rides, msg.players, msg.now);
      van.snapshot(msg.van, msg.players, msg.now);
      moto.snapshot(msg.moto, msg.players, msg.now);
      militia.applySnapshot(msg.npcs);
      office.setClock(msg.now);
      office.apply(msg.office);
      bank.snapshot(msg.bank);
      lift.applySnapshot(msg.players);
      st.blocks = msg.alarm;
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
    devTp({ x, z, yaw }) {
      if (car.seatOf(net.selfId) >= 0) rides.exitCar();
      rides.leaveMoped(true);
      rides.leaveSidecar(true);
      player.setRide(null);
      view.visible = true;
      // il server ha già fatto scendere: lo snapshot che lo dice arriva fra un attimo
      st.ride.exitUntil = performance.now() + 1500;
      player.teleport(x, city.heightAt(x, z) + 0.05, z, yaw);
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
