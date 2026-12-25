import {
  BRIDGE_RANK,
  DEV_PASSWORD,
  type DevAct,
  HEIST_PHOTOS,
  HEIST_SETUPS,
  L,
  RANKS,
  T,
  rankOf,
} from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

/** Gli aiuti della dev hour [chiesti da Phil, 25 dicembre]: valgono per tutta la stanza, da qualunque punto della mappa. */
export class Dev {
  constructor(private readonly room: Room) {}

  act(userId: string, pass: unknown, act: DevAct) {
    if (pass !== DEV_PASSWORD || !this.room.clients.has(userId)) return;
    if (act === 'tempo') this.skip();
    else if (act === 'colpo') this.prepare(userId);
  }

  private skip() {
    const { room } = this;
    if (room.phase !== 'night') {
      // niente «pronti»: chi non ha un ruolo ne prende uno libero
      for (const c of room.clients.values()) c.state.role ??= room.freeRole();
      return room.beginNight();
    }
    // a metà del colpo si torna di giorno e basta: non è né riuscito né fallito, e le preparazioni restano
    if (room.heist) room.backToDay();
    else room.dawn.finish();
  }

  /** tutto pronto per il colpo, facoltativi compresi; se la banda non ci è ancora arrivata, anche il grado che serve */
  private prepare(userId: string) {
    const { room } = this;
    if (room.phase === 'night' && room.heist)
      return room.refuse(room.clients.get(userId)!, () =>
        L(
          'Dev: il colpo è già cominciato',
          'Dev: the heist has already started',
          'Dev: el golpe ya ha empezado',
        ),
      );
    const { gang } = room;
    const { prep } = room.job;
    prep.done = [...HEIST_SETUPS];
    prep.photos = [...HEIST_PHOTOS];
    delete prep.parts;
    // nessuna scorciatoia da pagare durante il colpo
    delete prep.how;
    const up = rankOf(gang) < BRIDGE_RANK;
    if (up) gang.earned = RANKS[BRIDGE_RANK]!.at;
    saveGangs();
    room.broadcastLobby();
    room.toast(
      T(() => {
        const rank = RANKS[BRIDGE_RANK]!.name;
        return up
          ? L(
              `Dev: colpo pronto, e la banda sale a «${rank}».`,
              `Dev: heist ready, and the gang moves up to “${rank}”.`,
              `Dev: golpe listo, y la banda sube a «${rank}».`,
            )
          : L(
              'Dev: tutte le preparazioni del colpo sono fatte.',
              'Dev: all heist setups are done.',
              'Dev: todos los preparativos del golpe están hechos.',
            );
      }),
    );
  }
}
