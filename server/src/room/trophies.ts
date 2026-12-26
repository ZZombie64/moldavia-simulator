import { type TrophyId, TROPHIES, TROPHY_IDS, type TrophyTally } from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

/** Gli achievement della banda (shared/src/trophies.ts): uno sblocca, sbloccano tutti. */
export class Trophies {
  constructor(private readonly room: Room) {}

  /** la banda prende un achievement (se non ce l'ha già): salvato e annunciato a tutti */
  give(id: TrophyId, userId = '') {
    if (this.room.gang.trophies?.[id]) return;
    const by = this.room.names.get(userId) ?? this.room.clients.get(userId)?.state.name ?? '';
    (this.room.gang.trophies ??= {})[id] = { at: Date.now(), by };
    saveGangs();
    this.room.broadcast({ t: 'trophy', id, by });
    this.room.broadcastLobby();
  }

  /** tutti in un colpo e senza cartellini, per provare (dev.ts) */
  giveAll(by: string) {
    const got = (this.room.gang.trophies ??= {});
    for (const id of TROPHY_IDS) got[id] ??= { at: Date.now(), by };
  }

  /** quelli col traguardo: si danno da soli appena la banda ci arriva */
  check(userId = '') {
    const { gang } = this.room;
    for (const id of TROPHY_IDS) {
      const { goal } = TROPHIES[id];
      if (goal && goal.now(gang) >= goal.need) this.give(id, userId);
    }
  }

  /** conta una cosa «in tutto» (fra le notti) */
  tally(what: keyof TrophyTally, userId: string, n = 1) {
    const t = (this.room.gang.tally ??= {});
    t[what] = (t[what] ?? 0) + n;
    saveGangs();
    this.check(userId);
  }
}
