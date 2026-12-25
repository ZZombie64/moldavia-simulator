import { $, esc } from './dom';
import {
  BRIDGE_RANK,
  EXTRAS,
  HEIST_EXTRAS,
  extraLeft,
  extraPaid,
  type HeistExtra,
  heistNeeds,
  HEIST_PHOTOS,
  HEIST_ROLES,
  HEIST_ROLE_INFO,
  HEIST_SETUPS,
  L,
  PHOTO_NAME,
  RANKS,
  SETUP_CARD,
  pick,
  rankOf,
  setupRumor,
  silencersReady,
  type HeistRole,
  type HeistSetup,
  type LobbyState,
} from '@game/shared';
import { tracking } from '../heist/jobs';

// La lavagna del colpo in banca, aperta (docs/colpo-banca.md): per ogni setup le strade possibili e le voci di stanotte, quello
// da tenere a mente, i ruoli e il via. Dice cosa si può fare, non dove andare passo per passo: quello si scopre in giro.

let shown: HeistSetup | null = null;

/** a che punto siamo, cosa si dice in giro, e se la prossima notte (o adesso) si può fare qualcosa */
function status(s: HeistSetup, lobby: LobbyState, seed: number): { text: string; hot: boolean } {
  const g = lobby.gang;
  const p = g.heist!;
  if (p.done.includes(s)) {
    const way =
      s === 'van' && p.how?.includes('cassa')
        ? L(
            ' Dalla cassa: poche munizioni di scorta.',
            ' From the crate: little spare ammo.',
            ' De la caja: poca munición de reserva.',
          )
        : s === 'trapano' && p.how?.includes('vecchio')
          ? L(
              ' Quello vecchio: mettete in conto più tempo.',
              ' The old one: allow more time.',
              ' El viejo: contad con más tiempo.',
            )
          : '';
    return { text: L('Fatto.', 'Done.', 'Hecho.') + way, hot: false };
  }
  if (s === 'recon') {
    const left = HEIST_PHOTOS.filter((x) => !p.photos.includes(x));
    return {
      text:
        L('Da fotografare restano: ', 'Still to photograph: ', 'Falta por fotografiar: ') +
        left.map((x) => pick(PHOTO_NAME[x])).join(', ') +
        '.',
      hot: true,
    };
  }
  if (s === 'silenziatori') {
    if (silencersReady(p, g.nights))
      return {
        text: L('Il tornitore ha finito.', 'The turner is done.', 'El tornero ha terminado.'),
        hot: true,
      };
    if (p.parts !== undefined)
      return {
        text: L(
          'Il tornitore ci sta lavorando.',
          'The turner is on it.',
          'El tornero está en ello.',
        ),
        hot: false,
      };
    return g.bridge
      ? {
          text: L(
            'Il ponte stanotte è pagato.',
            'The bridge is paid for tonight.',
            'El puente de esta noche está pagado.',
          ),
          hot: true,
        }
      : {
          text: L(
            'Sta di là dal lago, e il ponte non è pagato.',
            'He’s across the lake, and the bridge isn’t paid for.',
            'Está al otro lado del lago, y el puente no está pagado.',
          ),
          hot: false,
        };
  }
  return { text: setupRumor(s, seed) ?? '', hot: true };
}

export interface HeistBoardActions {
  role(r: HeistRole | null): void;
  start(): void;
  extra(id: HeistExtra): void;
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
  for (const id of [
    'heist-setups',
    'heist-card',
    'heist-roles',
    'heist-roles-label',
    'heist-extras',
    'heist-extras-label',
  ])
    $(id).classList.toggle('hidden', !open);
  const start = $('btn-heist') as HTMLButtonElement;
  start.classList.toggle('hidden', !open || !isHost);
  if (!open || !p) {
    $('heist-sub').textContent = L(
      `Una foto della banca di Navi, un filo rosso, e nient’altro. Se ne parla quando sarete «${RANKS[BRIDGE_RANK]!.name}».`,
      `A photo of the Navi bank, some red string, and nothing else. We’ll talk once you’re “${RANKS[BRIDGE_RANK]!.name}”.`,
      `Una foto del banco de Navi, un hilo rojo y nada más. Ya hablaremos cuando seáis «${RANKS[BRIDGE_RANK]!.name}».`,
    );
    $('heist-foot').textContent = '';
    return;
  }
  const needs = heistNeeds(lobby.players.length);
  const missing = needs.filter((s) => !p.done.includes(s));
  $('heist-sub').textContent =
    L(
      'Armi, auto e trapano, nell’ordine e nel modo che volete. Poi il colpo.',
      'Guns, car and drill, in any order and any way you like. Then the heist.',
      'Armas, coche y taladro, en el orden y del modo que queráis. Después, el golpe.',
    ) +
    (p.wins
      ? L(
          ` Colpi riusciti: ${p.wins}.`,
          ` Heists pulled off: ${p.wins}.`,
          ` Golpes conseguidos: ${p.wins}.`,
        )
      : '');

  shown ??= tracking.what ?? missing[0] ?? 'recon';
  $('heist-setups').replaceChildren(
    ...HEIST_SETUPS.map((s) => {
      const b = document.createElement('button');
      const done = p.done.includes(s);
      const st = status(s, lobby, seed);
      b.className = `${shown === s ? 'mine' : ''} ${done ? 'done' : ''}`;
      const kind = needs.includes(s)
        ? L('serve', 'needed', 'necesario')
        : s === 'moto'
          ? L('solo in cinque', 'only for five', 'solo si sois cinco')
          : L('facoltativo', 'optional', 'opcional');
      b.innerHTML = `<span>${pick(SETUP_CARD[s].name).toUpperCase()}</span><small class="${st.hot && !done ? 'can' : ''}">${done ? L('✔ FATTO', '✔ DONE', '✔ HECHO') : st.hot ? L('● SI PUÒ FARE', '● AVAILABLE', '● SE PUEDE HACER') : L('○ NON STANOTTE', '○ NOT TONIGHT', '○ ESTA NOCHE NO')}</small><small>${kind}</small>`;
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
    c.ways
      .map(
        (w, i) =>
          `<p>${i ? `<b>${L('OPPURE', 'OR', 'O BIEN')}</b> ` : c.ways.length > 1 ? `<b>${L('O COSÌ', 'EITHER', 'O ASÍ')}</b> ` : ''}${esc(pick(w))}</p>`,
      )
      .join('') +
    `<p class="now"><b>${
      done || shown === 'recon' || shown === 'silenziatori'
        ? L('A CHE PUNTO', 'STATUS', 'CÓMO VA')
        : L('SI DICE', 'WORD IS', 'SE DICE')
    }</b> ${esc(st.text)}</p>`;
  if (!done) {
    const follow = document.createElement('button');
    const on = tracking.what === shown;
    follow.className = on ? 'on' : '';
    follow.textContent = on
      ? L('✔ LO TIENI A MENTE', '✔ KEEPING IT IN MIND', '✔ LO TIENES EN MENTE')
      : L(
          'TIENILO A MENTE: LE VOCI A SCHERMO',
          'KEEP IT IN MIND: RUMOURS ON SCREEN',
          'TENLO EN MENTE: LOS RUMORES EN PANTALLA',
        );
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
  const n = lobby.players.length;
  $('heist-extras').replaceChildren(
    ...HEIST_EXTRAS.map((id) => {
      const { name, desc, price } = EXTRAS[id];
      const have = p.extras?.[id] ?? 0;
      const left = extraLeft(p.extras, id, n);
      const b = document.createElement('button');
      b.className = left ? '' : 'done';
      b.disabled = !left || g.money < price;
      const count = id === 'giubbotti' ? ` · ${Math.min(have, n)}/${n}` : '';
      b.innerHTML = `<span>${name.toUpperCase()}${count}</span><small>${desc}</small><small class="pay">${left ? `${price} lei` : extraPaid()}</small>`;
      b.onclick = () => act.extra(id);
      return b;
    }),
  );
  const without = lobby.players.filter((q) => !roles[q.id]);
  start.disabled = missing.length > 0 || without.length > 0;
  start.onclick = () => act.start();
  $('heist-foot').textContent = missing.length
    ? L('Per partire mancano: ', 'Still needed to start: ', 'Para salir faltan: ') +
      missing.map((s) => pick(SETUP_CARD[s].name)).join(', ') +
      '.'
    : without.length
      ? L(
          'Devono ancora scegliere il ruolo: ',
          'Still have to pick a role: ',
          'Aún tienen que elegir papel: ',
        ) +
        without.map((q) => q.name).join(', ') +
        '.'
      : isHost
        ? L(
            'C’è tutto. Il tempo è fermo: il colpo finisce quando tornate, o quando cadete tutti.',
            'All set. There’s no clock: the heist ends when you’re back, or when you’re all down.',
            'Está todo. El tiempo está parado: el golpe acaba cuando volváis, o cuando caigáis todos.',
          )
        : L(
            'C’è tutto. Il capo (★) fa partire il colpo.',
            'All set. The boss (★) starts the heist.',
            'Está todo. El jefe (★) pone en marcha el golpe.',
          );
}
