import { L, gearOf, upgradeLevel } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { createPlayer } from '../../characters/player';
import { createRemotePlayers } from '../../characters/remotePlayers';
import { createViewmodel } from '../../characters/viewmodel';
import { createWardrobe } from '../../items/wardrobe';
import { perks } from '../../market/perks';
import { clayShared } from '../../render/clay';
import { toast } from '../../ui/screens';
import type { NightDeps } from '../night';
import type { NightState } from './state';

/** Chi gioca e quello che ha addosso in questa fase: ruolo, attrezzi, corpo, mani, armadio. E gli altri della banda. */
export function createKit(d: NightDeps, st: NightState, signal: AbortSignal) {
  const { net, city, camera } = d;
  const players = d.lobby.players;
  const index = Math.max(
    0,
    players.findIndex((p) => p.id === net.selfId),
  );
  const me = players[index];
  const role = me?.role ?? null;
  /** il ruolo di adesso: di giorno si sceglie e si cambia dopo che la partita è partita */
  const roleNow = () => net.lobby.players.find((p) => p.id === net.selfId)?.role ?? null;
  const isStrong = () => roleNow() === 'forte';
  const gang = d.lobby.gang;
  /** borse, attrezzi e armi comprati all'armadio */
  const gear = gearOf(gang, net.selfId);
  // gli attrezzi si consumano e si rompono di notte: chi tiene da parte `gear` li vede sempre com'è adesso
  signal.addEventListener(
    'abort',
    net.on((msg) => {
      if (msg.t !== 'lobby') return;
      const { tools, equip, wear } = gearOf(msg.lobby.gang, net.selfId);
      Object.assign(gear, { tools, equip, wear });
    }),
  );
  const lv = (id: Parameters<typeof upgradeLevel>[1]) => upgradeLevel(gang, id);
  const isDay = d.phase === 'day';
  /** stanotte è il colpo in banca (client/src/heist/): niente vicini, case chiuse, orologio fermo */
  const heist = !isDay && !!net.world.heist;
  // lo Sputnik apre di giorno; di notte è chiuso a chiave, senza Filipp e con le luci spente
  d.city.setMarketOpen(isDay);
  const isHost = () => net.lobby.hostId === net.selfId;
  /** chiude la notte il capo, o chiunque sia libero se il capo è in cella */
  const canClose = () => isHost() || !!st.others.find((p) => p.id === net.lobby.hostId)?.arrested;
  const player = createPlayer(
    d.phys,
    camera,
    d.canvas,
    city.spawns[index % city.spawns.length]!,
    city.spawnYaw,
    signal,
  );
  // la spesa dello Sputnik consumata (alette, anguria, vino): vale anche fra il giorno e la notte
  perks.attach(player.mods);
  player.onSwallowed = () => {
    player.onSwallowed = null; // basta dirlo una volta
    toast(
      L(
        'Discord si tiene W e A finché CTRL è giù: lascia CTRL e ripremi il tasto, resti accovacciato. Un altro CTRL e ti alzi.',
        'Discord keeps W and A while CTRL is down: let go of CTRL and press the key again, you stay crouched. Another CTRL and you stand up.',
        'Discord se queda con W y A mientras CTRL está pulsado: suelta CTRL y vuelve a pulsar la tecla, sigues agachado. Otro CTRL y te levantas.',
      ),
    );
  };
  if (role === 'autista') player.mods.run = 1.15;
  // pile e torce: più forte e più larga a ogni livello (quella di partenza è fiacca: corta e gialla, così
  // comprarne una si sente); di giorno la torcia resta spenta
  player.mods.torch = [0.55, 1.15, 1.7, 2.3][lv('pile')] ?? 0.55;
  clayShared.uSpotRange.value = [13, 24, 31, 38][lv('pile')] ?? 13;
  clayShared.uSpotCos.value.set(0.97, lv('pile') >= 2 ? 0.8 : 0.86);
  if (isDay) player.torch = false;
  /** la torcia è accesa davvero: in macchina si spegne da sola (per la milizia e per chi dorme vale questo) */
  const torchOn = () => player.torch && !player.riding;
  const view = createViewmodel(d.scene, camera, role, net.lobby.gang.outfits?.[net.selfId]);
  view.onAct = (act) => net.send({ t: 'gesture', act });
  // l'armadio del garage, solo di giorno: i vestiti cambiati vanno al server e si vedono subito in mano
  const wardrobe = isDay
    ? createWardrobe(
        d.scene,
        camera,
        {
          selfId: net.selfId,
          role: roleNow,
          gang: () => net.lobby.gang,
          wear(o) {
            net.send({ t: 'outfit', outfit: o });
            view.restyle(o);
          },
          buy: (id) => {
            sfx.markPurchase();
            net.send({ t: 'gear', buy: id });
          },
          equip: (tools) => net.send({ t: 'equip', tools }),
          arm: (weapon) => net.send({ t: 'arm', weapon }),
          room: (from, dir, max) => d.phys.ray(from, dir, max, player.collider),
        },
        signal,
      )
    : null;
  const remotes = createRemotePlayers(d.scene, net.selfId);

  return {
    me,
    role,
    roleNow,
    isStrong,
    gang,
    gear,
    lv,
    isDay,
    heist,
    isHost,
    canClose,
    player,
    torchOn,
    view,
    wardrobe,
    remotes,
  };
}
export type Kit = ReturnType<typeof createKit>;
