import {
  FRESHENERS,
  ICON_COLORS,
  L,
  OUTFIT,
  TROPHIES,
  TROPHY_GROUPS,
  TROPHY_IDS,
  pick,
  type GangState,
  type TrophyGroup,
  type TrophyId,
} from '@game/shared';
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

/** i vestiti che si cominciano a vendere (locks.ts; se sono tanti, i primi e quanti altri) e il profumino per la macchina */
function unlocks(id: TrophyId) {
  const all = Object.values(OUTFIT)
    .flat()
    .filter((c) => c.trophy === id)
    .map((c) => c.name);
  const smell = Object.values(FRESHENERS).find((f) => f.trophy === id);
  const hang = smell
    ? L(
        `Per lo specchietto: ${smell.name}`,
        `For the mirror: ${smell.name}`,
        `Para el retrovisor: ${smell.name}`,
      )
    : '';
  if (!all.length) return hang;
  const list = all.slice(0, 2).join(', ') + (all.length > 2 ? ` +${all.length - 2}` : '');
  const sold = L(`Da Franciscu: ${list}`, `At Franciscu’s: ${list}`, `Con Franciscu: ${list}`);
  return hang ? `${sold} · ${hang}` : sold;
}
const small = (text: string, cls = '') => {
  const el = document.createElement('small');
  el.className = cls;
  el.textContent = text;
  return el;
};

/** quanto resta a schermo un cartellino (ms) */
const SHOW_MS = 7000;
const TICK_MS = 200;
/** cartina in mano o borse aperte: il cartellino le coprirebbe, aspetta (style.css lo nasconde e lo ferma) */
const reading = () =>
  document.body.classList.contains('bags') ||
  !document.getElementById('map-notes')!.classList.contains('hidden');

export function createTrophyCards() {
  const box = document.getElementById('trophy-cards')!;
  const queue: { id: TrophyId; by: string }[] = [];
  let busy = false;
  const next = () => {
    if (queue.length && reading()) {
      busy = true;
      setTimeout(next, TICK_MS);
      return;
    }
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
    const prize = unlocks(t.id);
    text.append(head, name, desc, ...(prize ? [small(prize, 'prize')] : []), by);
    card.append(trophyIcon(t.id, 5), text);
    box.append(card);
    sfx.trophy();
    let left = SHOW_MS;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      if (!reading()) left -= now - last;
      last = now;
      if (left > 0) return;
      clearInterval(timer);
      card.remove();
      next();
    }, TICK_MS);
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
  const row = (id: TrophyId) => {
    const t = TROPHIES[id];
    const g = got[id];
    const el = document.createElement('div');
    el.className = `trophy-row ${t.medal}${g ? '' : ' locked'}`;
    const text = document.createElement('div');
    const name = document.createElement('b');
    name.textContent = t.name;
    const now = t.goal && Math.min(t.goal.now(gang), t.goal.need);
    const todo =
      L('da prendere', 'still to get', 'por conseguir') +
      (t.goal && t.goal.need > 1 ? ` · ${now}/${t.goal.need}` : '');
    const when =
      g && [new Date(g.at).toLocaleDateString(), g.by].filter((part) => part !== '').join(' · ');
    const prize = unlocks(id);
    text.append(
      name,
      small(t.desc),
      ...(prize ? [small(prize, 'prize')] : []),
      small(when ?? todo, 'when'),
    );
    el.append(trophyIcon(id, 4, !g), text);
    return el;
  };
  list.replaceChildren(
    ...(Object.keys(TROPHY_GROUPS) as TrophyGroup[]).flatMap((group) => {
      const ids = TROPHY_IDS.filter((id) => TROPHIES[id].group === group);
      const title = document.createElement('h3');
      title.textContent = `${pick(TROPHY_GROUPS[group])} · ${ids.filter((id) => got[id]).length}/${ids.length}`;
      return [title, ...ids.map(row)];
    }),
  );
}
