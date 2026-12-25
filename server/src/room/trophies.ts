import { type TrophyId, TROPHIES, type TrophyTally } from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

/** Gli achievement della banda (shared/src/trophies.ts): uno sblocca, sbloccano tutti. */
export class Trophies {
  constructor(private readonly room: Room) {}

  // ---- achievement della banda (shared/src/trophies.ts): uno sblocca, sbloccano tutti ----

  /** la banda prende un achievement (se non ce l'ha già): salvato e annunciato a tutti */
  give(id: TrophyId, userId: string) {
    if (TROPHIES[id].soon || this.room.gang.trophies?.[id]) return;
    const by = this.room.names.get(userId) ?? this.room.clients.get(userId)?.state.name ?? '';
    (this.room.gang.trophies ??= {})[id] = { at: Date.now(), by };
    saveGangs();
    this.room.broadcast({ t: 'trophy', id, by });
    this.room.broadcastLobby();
  }

  /** conta una cosa «in tutto» (fra le notti) e dà l'achievement quando arriva a quanto serve */
  tally(what: keyof TrophyTally, need: number, id: TrophyId, userId: string, n = 1) {
    const t = (this.room.gang.tally ??= {});
    t[what] = (t[what] ?? 0) + n;
    if (t[what]! >= need) this.give(id, userId);
    else saveGangs();
  }
}
