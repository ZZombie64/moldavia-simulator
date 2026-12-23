import {
  BRIDGE_RANK,
  HEIST_NEEDS,
  HEIST_PHOTOS,
  HEIST_ROLES,
  HEIST_ROLE_INFO,
  HEIST_SETUPS,
  L,
  PHOTO_NAME,
  RANKS,
  SETUP_CARD,
  autoSpot,
  drillSpot,
  pick,
  rankOf,
  silencersReady,
  vanTonight,
  type HeistRole,
  type HeistSetup,
  type LobbyState,
} from '@game/shared';
import { tracking } from '../heist/jobs';

// La lavagna del colpo in banca, aperta (docs/colpo-banca.md): le schede dei setup con dove, come e un consiglio, quello che si
// può fare stanotte, il setup da seguire, i ruoli e il via. Mai alla cieca: ogni scheda dice cosa fare adesso.

const $ = (id: string) => document.getElementById(id)!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

let shown: HeistSetup | null = null;

/** a che punto siamo e cosa si può fare la prossima notte */
function status(s: HeistSetup, lobby: LobbyState, seed: number): { text: string; hot: boolean } {
  const g = lobby.gang;
  const p = g.heist!;
  if (p.done.includes(s)) return { text: L('Fatto.', 'Done.'), hot: false };
  if (s === 'van')
    return vanTonight(seed)
      ? {
          text: L(
            'Stanotte gira: lo hanno visto caricare sul viale.',
            'It’s out tonight: it was seen loading on the avenue.',
          ),
          hot: true,
        }
      : {
          text: L('Stanotte non c’è. Riprovate la prossima.', 'Not tonight. Try the next one.'),
          hot: false,
        };
  if (s === 'auto')
    return { text: L('Stanotte è ', 'Tonight it’s ') + pick(autoSpot(seed).name) + '.', hot: true };
  if (s === 'trapano')
    return {
      text: L('Stanotte è ', 'Tonight it’s ') + pick(drillSpot(seed).name) + '.',
      hot: true,
    };
  if (s === 'sacchi')
    return {
      text: L('Stanotte, sul retro della farmacia.', 'Tonight, behind the pharmacy.'),
      hot: true,
    };
  if (s === 'recon') {
    const left = HEIST_PHOTOS.filter((x) => !p.photos.includes(x));
    return {
      text:
        L('Adesso, di giorno. Mancano: ', 'Now, by day. Still missing: ') +
        left.map((x) => pick(PHOTO_NAME[x])).join(', ') +
        '.',
      hot: true,
    };
  }
  if (silencersReady(p, g.nights))
    return {
      text: L('Pronti: ritirateli stanotte.', 'Ready: pick them up tonight.'),
      hot: true,
    };
  return p.parts !== undefined
    ? { text: L('Il tornitore ci sta lavorando.', 'The turner is working on them.'), hot: false }
    : {
        text: g.bridge
          ? L(
              'Il ponte stanotte è pagato: si può andare.',
              'The bridge is paid for tonight: you can go.',
            )
          : L(
              'Prima pagate il ponte dallo Zio Tolea.',
              'Pay for the bridge at Uncle Tolea’s first.',
            ),
        hot: !!g.bridge,
      };
}

export interface HeistBoardActions {
  role(r: HeistRole | null): void;
  start(): void;
}

export function renderHeistBoard(
  lobby: LobbyState,
  selfId: string,
  seed: number,
  act: HeistBoardActions,
) {
  const again = () => renderHeistBoard(lobby, selfId, seed, act);
  const g = lobby.gang;
  const p = g.heist;
  const open = rankOf(g) >= BRIDGE_RANK && !!p;
  const isHost = lobby.hostId === selfId;
  const roles = lobby.heistRoles ?? {};
  $('heist-error').textContent = '';
  for (const id of ['heist-setups', 'heist-card', 'heist-roles', 'heist-roles-label'])
    $(id).classList.toggle('hidden', !open);
  const start = $('btn-heist') as HTMLButtonElement;
  start.classList.toggle('hidden', !open || !isHost);
  if (!open || !p) {
    $('heist-sub').textContent = L(
      `Una foto della banca di Navi, un filo rosso, e nient’altro. Se ne parla quando sarete «${RANKS[BRIDGE_RANK]!.name}».`,
      `A photo of the Navi bank, some red string, and nothing else. We’ll talk once you’re “${RANKS[BRIDGE_RANK]!.name}”.`,
    );
    $('heist-foot').textContent = '';
    return;
  }
  const missing = HEIST_NEEDS.filter((s) => !p.done.includes(s));
  $('heist-sub').textContent =
    L(
      'La banca di Navi. Prima i setup, nelle notti normali. Poi il colpo.',
      'The Navi bank. First the setups, on normal nights. Then the heist.',
    ) + (p.wins ? L(` Colpi riusciti: ${p.wins}.`, ` Heists pulled off: ${p.wins}.`) : '');

  shown ??= tracking.what ?? missing[0] ?? 'recon';
  $('heist-setups').replaceChildren(
    ...HEIST_SETUPS.map((s) => {
      const b = document.createElement('button');
      const done = p.done.includes(s);
      const st = status(s, lobby, seed);
      b.className = `${shown === s ? 'mine' : ''} ${done ? 'done' : ''}`;
      const kind = HEIST_NEEDS.includes(s) ? L('serve', 'needed') : L('facoltativo', 'optional');
      b.innerHTML = `<span>${pick(SETUP_CARD[s].name).toUpperCase()}</span><small class="${st.hot && !done ? 'can' : ''}">${done ? L('✔ FATTO', '✔ DONE') : st.hot ? L('● SI PUÒ FARE', '● AVAILABLE') : L('○ NON STANOTTE', '○ NOT TONIGHT')}</small><small>${kind}</small>`;
      b.onclick = () => {
        shown = s;
        again();
      };
      return b;
    }),
  );
  const c = SETUP_CARD[shown];
  const st = status(shown, lobby, seed);
  const done = p.done.includes(shown);
  const card = $('heist-card');
  card.innerHTML =
    `<h3>${esc(pick(c.name))}</h3><p>${esc(pick(c.what))}</p>` +
    `<p><b>${L('COME', 'HOW')}</b> ${esc(pick(c.steps))}</p>` +
    `<p><b>${L('CONSIGLIO', 'TIP')}</b> ${esc(pick(c.tip))}</p>` +
    `<p class="now"><b>${L('ADESSO', 'NOW')}</b> ${esc(st.text)}</p>`;
  if (!done) {
    const follow = document.createElement('button');
    const on = tracking.what === shown;
    follow.className = on ? 'on' : '';
    follow.textContent = on
      ? L('✔ LO STAI SEGUENDO', '✔ TRACKING')
      : L('SEGUI: SEGNALO E PASSI A SCHERMO', 'TRACK: MARKER AND STEPS ON SCREEN');
    follow.onclick = () => {
      tracking.what = on ? null : shown;
      again();
    };
    card.append(follow);
  }

  $('heist-roles').replaceChildren(
    ...HEIST_ROLES.map((r) => {
      const owner = lobby.players.find((q) => roles[q.id] === r);
      const mine = owner?.id === selfId;
      const b = document.createElement('button');
      b.className = mine ? 'mine' : '';
      b.disabled = !!owner && !mine;
      b.innerHTML =
        `<span>${pick(HEIST_ROLE_INFO[r].name).toUpperCase()}</span><small>${esc(pick(HEIST_ROLE_INFO[r].does))}</small>` +
        (owner && !mine ? `<small class="who">${esc(owner.name)}</small>` : '');
      b.onclick = () => act.role(mine ? null : r);
      return b;
    }),
  );
  const without = lobby.players.filter((q) => !roles[q.id]);
  start.disabled = missing.length > 0 || without.length > 0;
  start.onclick = () => act.start();
  $('heist-foot').textContent = missing.length
    ? L('Per partire mancano: ', 'Still needed to start: ') +
      missing.map((s) => pick(SETUP_CARD[s].name)).join(', ') +
      '.'
    : without.length
      ? L('Devono ancora scegliere il ruolo: ', 'Still have to pick a role: ') +
        without.map((q) => q.name).join(', ') +
        '.'
      : isHost
        ? L(
            'C’è tutto. Il tempo è fermo: il colpo finisce quando tornate, o quando cadete tutti.',
            'All set. There’s no clock: the heist ends when you’re back, or when you’re all down.',
          )
        : L(
            'C’è tutto. Il capo (★) fa partire il colpo.',
            'All set. The boss (★) starts the heist.',
          );
}
