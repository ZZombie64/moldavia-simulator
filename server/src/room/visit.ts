import { FILIPP_WAITS, WISH_NIGHTS, type FilippVisit } from '@game/shared';
import type { Room } from '../room.js';

/**
 * Filipp che porta il biglietto al garage (shared/src/wish.ts). La scenetta ognuno la vede quando chiude il resoconto; poi
 * lui aspetta fuori dal portone finché l'hanno vista tutti, e torna allo Sputnik a piedi: a che punto è lo dice l'ora in
 * cui è partito, uguale per tutti.
 */
export class Visit {
  state: FilippVisit | undefined;
  private readonly seen = new Set<string>();

  constructor(private readonly room: Room) {}

  /** comincia il giorno: è venuto solo se il biglietto è di stamattina */
  begin() {
    const { gang, lastNight } = this.room;
    const fresh = gang.wish?.nights === WISH_NIGHTS && lastNight?.wish === gang.wish.kind;
    this.state = fresh ? {} : undefined;
    this.seen.clear();
  }

  saw(userId: string) {
    const { room, state } = this;
    if (room.phase !== 'lobby' || !state || this.seen.has(userId)) return;
    this.seen.add(userId);
    const now = Date.now();
    const all = [...room.clients].every(([id, c]) => c.away || this.seen.has(id));
    const leaves = Math.min(state.leaves ?? Infinity, all ? now : now + FILIPP_WAITS);
    if (leaves === state.leaves) return;
    this.state = { leaves };
    room.broadcastLobby();
  }
}
