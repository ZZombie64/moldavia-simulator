import { GARAGE_INFO, L, RANKS, SAVE_SLOTS, type LobbyState, type SaveAct } from '@game/shared';
import { $ } from './dom';
import type { SaveInfo } from '@game/shared';

// I salvataggi (dalla pausa): ognuno ha i suoi, e la partita sta su uno di quelli di chi l'ha aperta. Il capo li
// cambia di giorno; gli altri leggono solo di chi è la partita.

/** la riga di un salvataggio, uguale qui e alla porta */
export const saveLine = (s: SaveInfo | undefined) =>
  s
    ? [
        `${L('notte', 'night', 'noche')} ${s.nights}`,
        `${s.money} L`,
        RANKS[s.rank]?.name,
        GARAGE_INFO[s.garage].name,
        new Date(s.at).toLocaleDateString(),
      ].join(' · ')
    : L('vuoto', 'empty', 'vacía');

export interface SavesDeps {
  lobby(): LobbyState | undefined;
  selfId(): string;
  send(act: SaveAct, slot?: number): void;
}

const button = (text: string, cb: () => void) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = text;
  b.addEventListener('click', cb);
  return b;
};

export function bindSaves(d: SavesDeps) {
  let saves: SaveInfo[] = [];
  /** il posto che si sta per cancellare: ci vuole un secondo clic */
  let sure = 0;

  const row = (slot: number, lobby: LobbyState) => {
    const s = saves.find((x) => x.slot === slot);
    const on = lobby.save.owner === d.selfId() && lobby.save.slot === slot;
    const div = document.createElement('div');
    div.className = 'setting save';
    div.classList.toggle('on', on);
    const what = document.createElement('p');
    const title = document.createElement('b');
    title.textContent = `${L('SALVATAGGIO', 'SAVE', 'PARTIDA')} ${slot}${on ? L(' · in uso', ' · in use', ' · en uso') : ''}`;
    const info = document.createElement('small');
    info.textContent = saveLine(s);
    what.append(title, info);
    const acts = document.createElement('div');
    acts.className = 'choice';
    if (!on) {
      const load = button(
        s ? L('CARICA', 'LOAD', 'CARGAR') : L('NUOVA BANDA', 'NEW GANG', 'BANDA NUEVA'),
        () => d.send('load', slot),
      );
      load.disabled = lobby.phase !== 'lobby';
      acts.append(load);
      if (s)
        acts.append(
          button(
            sure === slot
              ? L('SICURO? PER SEMPRE', 'SURE? IT’S FOREVER', '¿SEGURO? ES PARA SIEMPRE')
              : L('CANCELLA', 'DELETE', 'BORRAR'),
            () => {
              if (sure === slot) {
                sure = 0;
                d.send('delete', slot);
              } else sure = slot;
              draw(slot);
            },
          ),
        );
    }
    div.append(what, acts);
    return div;
  };

  /** focus: la riga su cui si era, che ridisegnando si perderebbe (tasti e controller) */
  const draw = (focus?: number) => {
    const lobby = d.lobby();
    if (!lobby) return;
    const boss = lobby.hostId === d.selfId();
    const mine = lobby.save.owner === d.selfId();
    const { slot } = lobby.save;
    const name = lobby.gang.save?.name ?? '';
    $('saves-who').textContent = mine
      ? L(
          'La partita si salva da sola, sul tuo profilo.',
          'The game saves itself, on your profile.',
          'La partida se guarda sola, en tu perfil.',
        )
      : L(
          `Si gioca sul salvataggio ${slot} di ${name}: resta sul suo profilo.`,
          `You’re playing on ${name}’s save ${slot}: it stays on their profile.`,
          `Se juega en la partida ${slot} de ${name}: se queda en su perfil.`,
        );
    $('saves-help').textContent = !boss
      ? L(
          'Il salvataggio lo cambia solo il capo.',
          'Only the boss can switch saves.',
          'Solo el jefe puede cambiar de partida.',
        )
      : lobby.phase === 'lobby'
        ? L(
            'Se ne carichi un altro, tutta la banda ci passa insieme a te. Quello di adesso resta salvato.',
            'Load another and the whole gang moves there with you. The current one stays saved.',
            'Si cargas otra, toda la banda pasa contigo. La de ahora se queda guardada.',
          )
        : L(
            'Il salvataggio si cambia di giorno.',
            'You can only switch saves by day.',
            'La partida guardada se cambia de día.',
          );
    const rows = boss ? Array.from({ length: SAVE_SLOTS }, (_, i) => row(i + 1, lobby)) : [];
    $('saves-page').replaceChildren(...rows);
    if (focus) rows[focus - 1]!.querySelector<HTMLElement>('button:last-child')?.focus();
  };

  $('btn-saves').addEventListener('click', () => {
    sure = 0;
    saves = [];
    d.send('list');
    draw();
  });
  return {
    draw: () => draw(),
    set(list: SaveInfo[]) {
      saves = list;
      draw();
    },
  };
}
