import { L, SAVE_SLOTS, T, type SaveAct } from '@game/shared';
import { deleteSave, inUse, savesOf } from '../gangs.js';
import type { Room } from '../room.js';
import { send } from './kit.js';

/** I salvataggi del capo: li guarda, ne carica un altro (di giorno), ne butta via uno. */
export class Saves {
  constructor(private readonly room: Room) {}

  act(userId: string, act: SaveAct, slot?: number) {
    const { room } = this;
    const c = room.clients.get(userId);
    if (!c) return;
    // gli altri vedono di chi è la partita (lobby.save), ma non i salvataggi del capo
    if (userId !== room.hostId) return;
    const list = () => send(c.ws, { t: 'saves', saves: savesOf(userId) });
    if (act === 'list') return list();
    if (act !== 'load' && act !== 'delete') return;
    if (!Number.isInteger(slot) || slot! < 1 || slot! > SAVE_SLOTS) return;
    const key = `${userId}/${slot}`;
    if (key === room.saveKey) return;
    if (inUse(key))
      return room.refuse(c, () =>
        L(
          'Quel salvataggio è aperto in un’altra partita.',
          'That save is open in another game.',
          'Esa partida guardada está abierta en otra partida.',
        ),
      );
    if (act === 'delete') {
      deleteSave(key);
      return list();
    }
    if (room.phase !== 'lobby')
      return room.refuse(c, () =>
        L(
          'Il salvataggio si cambia di giorno, in garage.',
          'You can only switch saves by day, in the garage.',
          'La partida guardada se cambia de día, en el garaje.',
        ),
      );
    room.load(key);
    list();
    const { name } = c.state;
    room.toast(
      T(() =>
        L(
          `Salvataggio ${slot} di ${name}.`,
          `${name}’s save ${slot}.`,
          `Partida guardada ${slot} de ${name}.`,
        ),
      ),
    );
  }
}
