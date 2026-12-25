import {
  type ElevatorState,
  ELEVATOR_FLOORS,
  elevatorDuration,
  ELEVATOR_FLOOR_H,
} from '@game/shared';
import type { Room } from '../room.js';

/** L’ascensore del palazzo 19. */
export class Elevator {
  constructor(private readonly room: Room) {}

  /** l'ascensore del palazzo 19 (shared/src/elevator.ts): l'ultimo viaggio e quando è partito (ms) */
  private trip = { from: 0, to: 0, at: 0 };
  now(): ElevatorState {
    const e = this.trip;
    return { from: e.from, to: e.to, t: (Date.now() - e.at) / 1000 };
  }

  /** chiamato da un pianerottolo o mandato da dentro: parte solo se è fermo; se è già lì riapre le porte */
  call(userId: string, floor: number, items?: unknown) {
    const c = this.room.clients.get(userId);
    if (!c || c.state.arrested) return;
    if (!Number.isInteger(floor) || floor < 0 || floor >= ELEVATOR_FLOORS) return;
    const now = this.now();
    if (now.t < elevatorDuration(now.from, now.to)) return;
    const from = this.trip.to;
    this.trip = { from, to: floor, at: Date.now() };
    this.room.broadcast({ t: 'elevator', elevator: this.now(), by: userId });
    // la roba posata in cabina parte con lei (prima non la portava: restava al piano, sospesa nel vano). Quale
    // sia lo dice chi chiama; qui si controlla che sia per terra a quel piano. I client la disegnano in cabina
    // finché arriva (world/elevator.ts)
    if (floor === from || !Array.isArray(items)) return;
    const dy = (floor - from) * ELEVATOR_FLOOR_H;
    for (const id of items.slice(0, 40)) {
      const s = typeof id === 'string' ? this.room.world.items[id] : undefined;
      if (s?.at !== 'world' || Math.abs(s.pos[1] - from * ELEVATOR_FLOOR_H) > 1.2) continue;
      this.room.loot.set(
        id as string,
        { at: 'world', pos: [s.pos[0], s.pos[1] + dy, s.pos[2]] },
        userId,
      );
    }
  }
}
