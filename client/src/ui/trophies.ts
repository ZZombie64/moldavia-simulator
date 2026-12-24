import { ICON_COLORS, L, TROPHIES, TROPHY_IDS, type GangState, type TrophyId } from '@game/shared';
import { sfx } from '../audio/sfx';

// Gli achievement della banda a schermo (shared/src/trophies.ts): il cartellino in basso a destra quando ne arriva
// uno (per tutti, col suo suono; se ne arrivano due, uno dopo l'altro) e la lista della bacheca nel garage.

/** l'icona a quadretti, disegnata su una tela (px: quanto è grande un quadretto) */
export function trophyIcon(id: TrophyId, px = 5, grey = false) {
  const c = document.createElement('canvas');
  const rows = TROPHIES[id].icon;
  c.width = c.height = 8 * px;
  c.className = 'trophy-icon';
  const g = c.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const col = ICON_COLORS[ch];
      if (!col) return;
      g.fillStyle = grey ? '#6d6a66' : col;
      g.fillRect(x * px, y * px, px, px);
    }),
  );
  return c;
}

/** quanto resta a schermo un cartellino (ms) */
const SHOW_MS = 7000;

export function createTrophyCards() {
  const box = document.getElementById('trophy-cards')!;
  const queue: { id: TrophyId; by: string }[] = [];
  let busy = false;
  const next = () => {
    const t = queue.shift();
    if (!t) {
      busy = false;
      return;
    }
    busy = true;
    const card = document.createElement('div');
    card.className = 'trophy-card';
    const text = document.createElement('div');
    const head = document.createElement('small');
    head.textContent = L('ACHIEVEMENT DELLA BANDA', 'GANG ACHIEVEMENT', 'LOGRO DE LA BANDA');
    const name = document.createElement('b');
    name.textContent = TROPHIES[t.id].name;
    // cosa si è fatto per prenderlo, sotto il nome (Phil, 16 dicembre)
    const desc = document.createElement('span');
    desc.className = 'desc';
    desc.textContent = TROPHIES[t.id].desc;
    const by = document.createElement('small');
    by.textContent = t.by
      ? L(`sbloccato da ${t.by}`, `unlocked by ${t.by}`, `desbloqueado por ${t.by}`)
      : '';
    text.append(head, name, desc, by);
    card.append(trophyIcon(t.id, 5), text);
    box.append(card);
    sfx.trophy();
    setTimeout(() => {
      card.remove();
      next();
    }, SHOW_MS);
  };
  return {
    show(id: TrophyId, by: string) {
      queue.push({ id, by });
      if (!busy) next();
    },
  };
}

/** la lista della bacheca: quelli presi (icona, nome, data e chi) e quelli da prendere, in grigio */
export function renderTrophyBoard(gang: GangState) {
  const list = document.getElementById('trophy-list');
  if (!list) return;
  const got = gang.trophies ?? {};
  const n = TROPHY_IDS.filter((id) => got[id]).length;
  document.getElementById('trophy-count')!.textContent = L(
    `${n} su ${TROPHY_IDS.length}`,
    `${n} of ${TROPHY_IDS.length}`,
    `${n} de ${TROPHY_IDS.length}`,
  );
  list.replaceChildren(
    ...TROPHY_IDS.map((id) => {
      const t = TROPHIES[id];
      const g = got[id];
      const row = document.createElement('div');
      row.className = 'trophy-row' + (g ? '' : ' locked');
      const text = document.createElement('div');
      const name = document.createElement('b');
      name.textContent = t.name;
      const desc = document.createElement('small');
      desc.textContent = t.desc;
      const when = document.createElement('small');
      when.className = 'when';
      when.textContent = g
        ? `${new Date(g.at).toLocaleDateString()} · ${g.by}`
        : t.soon
          ? L('non ancora nel gioco', 'not in the game yet', 'aún no está en el juego')
          : L('da prendere', 'still to get', 'por conseguir');
      text.append(name, desc, when);
      row.append(trophyIcon(id, 4, !g), text);
      return row;
    }),
  );
}
