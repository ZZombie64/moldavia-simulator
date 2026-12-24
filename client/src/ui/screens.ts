import {
  BAIL,
  ITEMS,
  upgradeLevel,
  ROLES,
  ROLE_INFO,
  UPGRADES,
  BRIDGE_PRICE,
  BRIDGE_RANK,
  type GangState,
  type LobbyState,
  type NightSummary,
  type Role,
  type UpgradeId,
  RANKS,
  rankOf,
  L,
  setLang,
  type Lang,
} from '@game/shared';
import { applyPageLang } from './lang';
import { saveSettings, settings } from './settings';

export type ScreenId =
  | 'menu'
  | 'lobby'
  | 'shop-screen'
  | 'trophy-screen'
  | 'heist-screen'
  | 'settings'
  | 'controls'
  | 'pause'
  | 'summary'
  | 'none';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let current: ScreenId = 'menu';
let previous: ScreenId = 'menu';

export function showScreen(id: ScreenId) {
  if (id !== current) previous = current;
  current = id;
  document
    .querySelectorAll<HTMLElement>('.screen')
    .forEach((el) => el.classList.toggle('hidden', el.id !== id));
}
export const currentScreen = () => current;

// navigazione semplice: data-goto apre una schermata, data-back torna alla precedente
document
  .querySelectorAll<HTMLElement>('[data-goto]')
  .forEach((b) => b.addEventListener('click', () => showScreen(b.dataset.goto as ScreenId)));
document
  .querySelectorAll<HTMLElement>('[data-back]')
  .forEach((b) => b.addEventListener('click', () => showScreen(previous)));

/** Cursori delle impostazioni: salvano subito e avvisano chi deve applicarle. */
export function bindSettings(onChange: () => void) {
  type NumKey = {
    [K in keyof typeof settings]: (typeof settings)[K] extends number ? K : never;
  }[keyof typeof settings];
  const bind = (id: string, key: NumKey, fmt: (v: number) => string) => {
    const input = $<HTMLInputElement>(id);
    const out = input.nextElementSibling as HTMLElement;
    input.value = String(settings[key]);
    out.textContent = fmt(settings[key]);
    input.addEventListener('input', () => {
      settings[key] = Number(input.value);
      out.textContent = fmt(settings[key]);
      saveSettings();
      onChange();
    });
  };
  bind('set-sens', 'sensitivity', (v) => v.toFixed(1));
  bind('set-fov', 'fov', (v) => `${v}°`);
  bind('set-bright', 'brightness', (v) => `${Math.round(v * 100)}%`);
  bind('set-vol', 'volume', (v) => `${Math.round(v * 100)}%`);
  bind('set-view', 'view', (v) => `${v}m`);
  const levels = document.querySelectorAll<HTMLButtonElement>('#set-quality [data-quality]');
  const showLevel = () =>
    levels.forEach((b) => b.classList.toggle('on', b.dataset.quality === settings.quality));
  levels.forEach((b) =>
    b.addEventListener('click', () => {
      settings.quality = b.dataset.quality as typeof settings.quality;
      saveSettings();
      showLevel();
      onChange();
    }),
  );
  showLevel();
  const guides = document.querySelectorAll<HTMLButtonElement>('#set-guide [data-guide]');
  const showGuide = () =>
    guides.forEach((b) => b.classList.toggle('on', !!b.dataset.guide === settings.guide));
  guides.forEach((b) =>
    b.addEventListener('click', () => {
      settings.guide = !!b.dataset.guide;
      saveSettings();
      showGuide();
    }),
  );
  addEventListener('guidechange', showGuide);
  showGuide();
  // la lingua: i testi fissi cambiano subito, quelli del gioco al prossimo aggiornamento
  const langs = document.querySelectorAll<HTMLButtonElement>('#set-lang [data-lang]');
  const showLang = () =>
    langs.forEach((b) => b.classList.toggle('on', b.dataset.lang === settings.lang));
  langs.forEach((b) =>
    b.addEventListener('click', () => {
      settings.lang = b.dataset.lang as Lang;
      setLang(settings.lang);
      saveSettings();
      applyPageLang();
      showLang();
      onChange();
      dispatchEvent(new Event('langchange'));
    }),
  );
  applyPageLang();
  showLang();
}

export function setMenuFoot(text: string) {
  $('menu-foot').textContent = text;
}
export function setMenuError(text: string) {
  $('menu-error').textContent = text;
}
export function onJoinClick(cb: () => void) {
  $('btn-join').addEventListener('click', cb);
}

export interface LobbyActions {
  role(role: Role | null): void;
  ready(ready: boolean): void;
  start(): void;
  buy(id: UpgradeId): void;
  bridge(): void;
  close(): void;
}

/** Disegna la lobby: chi c'è, chi ha preso quale ruolo, chi è pronto. */
export function renderLobby(lobby: LobbyState, selfId: string, room: string, act: LobbyActions) {
  const me = lobby.players.find((p) => p.id === selfId);
  const isHost = lobby.hostId === selfId;
  $('lobby-sub').textContent = L(
    `stanza ${room} · ${lobby.players.length}/5 in banda`,
    `room ${room} · ${lobby.players.length}/5 in the gang`,
  );

  const list = $('lobby-players');
  list.replaceChildren(
    ...lobby.players.map((p) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = `${p.id === lobby.hostId ? '★ ' : ''}${p.name}${p.id === selfId ? L(' (tu)', ' (you)') : ''}`;
      const role = document.createElement('span');
      role.textContent = p.role ? ROLE_INFO[p.role].name.toUpperCase() : '—';
      const state = document.createElement('span');
      const ready = p.ready || (p.id === lobby.hostId && !!p.role);
      state.className = ready ? 'ready' : 'wait';
      state.textContent = ready ? L('PRONTO', 'READY') : L('IN ATTESA', 'WAITING');
      li.append(name, role, state);
      return li;
    }),
  );

  const roles = $('roles');
  roles.replaceChildren(
    ...ROLES.map((r) => {
      const owner = lobby.players.find((p) => p.role === r);
      const b = document.createElement('button');
      b.dataset.role = r;
      const mine = owner?.id === selfId;
      b.className = mine ? 'mine' : '';
      b.disabled = !!owner && !mine;
      b.innerHTML = `<span>${ROLE_INFO[r].name.toUpperCase()}</span><small>${ROLE_INFO[r].bonus}</small>`;
      if (owner && !mine) {
        const who = document.createElement('small');
        who.className = 'who';
        who.textContent = owner.name;
        b.append(who);
      }
      b.onclick = () => act.role(mine ? null : r);
      return b;
    }),
  );

  const readyBtn = $<HTMLButtonElement>('btn-ready');
  readyBtn.style.display = isHost ? 'none' : '';
  readyBtn.disabled = !me?.role;
  readyBtn.classList.toggle('on', !!me?.ready);
  readyBtn.textContent = me?.ready ? L('✔ PRONTO', '✔ READY') : L('PRONTO', 'READY');
  readyBtn.onclick = () => act.ready(!me?.ready);

  const others = lobby.players.filter((p) => p.id !== lobby.hostId);
  const canStart = !!me?.role && others.every((p) => p.role && p.ready);
  const startBtn = $<HTMLButtonElement>('btn-start');
  startBtn.style.display = isHost ? '' : 'none';
  startBtn.disabled = !canStart;
  startBtn.onclick = () => act.start();

  // il negozio sta al bancone del ricettatore
  const g = lobby.gang;
  $('gang-line').textContent = L(
    `CASSA DELLA BANDA: ${g.money} LEI · NOTTI: ${g.nights} · ${RANKS[rankOf(g)]!.name.toUpperCase()}`,
    `GANG CASH: ${g.money} LEI · NIGHTS: ${g.nights} · ${RANKS[rankOf(g)]!.name.toUpperCase()}`,
  );
  $('shop').replaceChildren(
    ...(Object.keys(UPGRADES) as UpgradeId[]).map((id) => {
      const u = UPGRADES[id];
      const lv = upgradeLevel(g, id);
      const price = u.prices[lv];
      const max = price === undefined;
      const b = document.createElement('button');
      b.className = lv ? 'owned' : '';
      b.disabled = max || g.money < price;
      const stars = '★'.repeat(lv) + '☆'.repeat(u.prices.length - lv);
      b.innerHTML = `<span>${u.name.toUpperCase()}</span><small class="lv">${stars}</small><small>${max ? u.levels[lv - 1] : u.levels[lv]}</small><small>${max ? L('✔ AL MASSIMO', '✔ MAXED OUT') : `${price} lei`}</small>`;
      b.onclick = () => act.buy(id);
      return b;
    }),
    bridgeButton(g, act),
  );
  document
    .querySelectorAll<HTMLElement>('.panel-close')
    .forEach((b) => (b.onclick = () => act.close()));

  $('lobby-hint').textContent = isHost
    ? canStart
      ? L(
          'Tutti pronti: quando volete, si esce. Si parte tutti dal garage.',
          'Everyone’s ready: head out whenever you like. You all leave from the garage.',
        )
      : L(
          'Sei il capo: scegli un ruolo e aspetta che tutti siano pronti.',
          'You’re the boss: pick a role and wait until everyone is ready.',
        )
    : L(
        'Scegli un ruolo libero e premi PRONTO. Il capo (★) decide quando si esce.',
        'Pick a free role and press READY. The boss (★) decides when you head out.',
      );
}

/** il ponte di Navi per stanotte (shared/src/bridge.ts): si paga ogni volta, non è un livello */
function bridgeButton(g: GangState, act: LobbyActions) {
  const b = document.createElement('button');
  const known = rankOf(g) >= BRIDGE_RANK;
  b.className = g.bridge ? 'owned' : '';
  b.disabled = !!g.bridge || !known || g.money < BRIDGE_PRICE;
  const what = L(
    'Stanotte il ponte resta giù fino alle 4:30. Dopo si torna solo a nuoto, senza la roba',
    'Tonight the bridge stays down until 4:30. After that you can only swim back, without the loot',
  );
  const price = g.bridge
    ? L('✔ PAGATO PER STANOTTE', '✔ PAID FOR TONIGHT')
    : known
      ? `${BRIDGE_PRICE} lei`
      : L(`Solo per «${RANKS[BRIDGE_RANK].name}»`, `Only for “${RANKS[BRIDGE_RANK].name}”`);
  b.innerHTML = `<span>${L('IL PONTE DI NAVI', 'THE NAVI BRIDGE')}</span><small>${what}</small><small>${price}</small>`;
  b.onclick = () => act.bridge();
  return b;
}

export function setLobbyError(text: string) {
  $('lobby-error').textContent = text;
}

export function setupPause(title: string, sub: string, resumeLabel: string, onResume: () => void) {
  $('pause-title').textContent = title;
  $('pause-sub').textContent = sub;
  const b = $('btn-resume');
  b.textContent = resumeLabel;
  b.onclick = onResume;
  $('btn-quit').onclick = () => location.reload();
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Resoconto dell'alba: cosa è arrivato alla base, cosa si è perso, quanto ha pagato il ricettatore. */
export function renderSummary(sum: NightSummary, onOk: () => void) {
  $('sum-title').textContent = sum.gameOver
    ? 'GAME OVER'
    : L(`ALBA · NOTTE ${sum.night}`, `DAWN · NIGHT ${sum.night}`);
  $('sum-sub').textContent = sum.allOut
    ? L(
        `${sum.dead.length ? 'Della banda non è rimasto in piedi nessuno' : 'La milizia ha preso tutta la banda'}. La roba della base è sequestrata${sum.gameOver || !sum.arrested.length ? '' : ', ma i soldi da parte bastano per la cauzione'}.`,
        `${sum.dead.length ? 'Nobody in the gang is left standing' : 'The police caught the whole gang'}. The stuff at the base is seized${sum.gameOver || !sum.arrested.length ? '' : ', but the savings cover the bail'}.`,
      )
    : sum.stashed.length
      ? L('Il ricettatore è passato a ritirare la roba.', 'The fence came by to pick up the stuff.')
      : L(
          'Nemmeno un calzino. Il ricettatore ride di voi.',
          'Not even a sock. The fence laughs at you.',
        );
  const rows = sum.stashed
    .filter((s) => ITEMS[s.kind].value)
    .map(
      (s) =>
        `<tr><td>${esc(ITEMS[s.kind].name)}</td><td>${esc(s.by)}</td><td>${ITEMS[s.kind].value} lei</td></tr>`,
    )
    .join('');
  const lost = sum.lost
    .map(
      (s) =>
        `<tr class="lost"><td>${esc(ITEMS[s.kind].name)} ${L('(perso)', '(lost)')}</td><td>${esc(s.by)}</td><td>—</td></tr>`,
    )
    .join('');
  const jail = sum.arrested.length
    ? `<p class="lost">${L('Arrestati', 'Arrested')}: ${sum.arrested.map(esc).join(', ')}${sum.gameOver ? '' : ` · ${L('cauzione pagata', 'bail paid')}: ${sum.bail} lei${sum.bail < sum.arrested.length * BAIL ? L(' (tutta la cassa, non c’era altro)', ' (all the cash, there was nothing else)') : ''}`}</p>`
    : '';
  const dead = sum.dead.length
    ? `<p class="lost">${L('Morti', 'Dead')}: ${sum.dead.map(esc).join(', ')}${sum.gameOver || sum.heist ? '' : ` · ${L('funerale', 'funeral')}: ${sum.funerals} lei`}</p>`
    : '';
  const up = sum.promoted
    ? `<p class="total">${L('ORA SIETE', 'NOW YOU ARE')}: ${RANKS[sum.promoted]!.name.toUpperCase()}</p>`
    : '';
  const tow =
    sum.tow === undefined
      ? ''
      : `<p class="lost">${L('La macchina era rimasta a Navi: lo Zio Tolea l’ha riportata', 'The car was left in Navi: Uncle Tolea brought it back')} · ${sum.tow} lei</p>`;
  const net = sum.earned - sum.bail - sum.funerals - (sum.tow ?? 0);
  const total = sum.gameOver
    ? L(
        '<p class="total lost">NESSUNO PAGA LA CAUZIONE.<br>LA BANDA SI SCIOGLIE: SI RICOMINCIA DA ZERO.</p><p class="lost">Tutti perdono tutto: soldi, grado, acquisti della banda, attrezzi, armi, borse e vestiti.</p>',
        '<p class="total lost">NOBODY PAYS THE BAIL.<br>THE GANG BREAKS UP: BACK TO SQUARE ONE.</p><p class="lost">Everyone loses everything: money, rank, gang upgrades, tools, weapons, bags and clothes.</p>',
      )
    : `<p class="total${net < 0 ? ' minus' : ''}">${net >= 0 ? '+' : ''}${net} ${L('LEI ALLA BANDA', 'LEI FOR THE GANG')}</p>`;
  const h = sum.heist;
  if (h) {
    $('sum-title').textContent = h.won
      ? L('COLPO RIUSCITO', 'HEIST PULLED OFF')
      : L('COLPO FALLITO', 'HEIST FAILED');
    $('sum-sub').textContent = h.won
      ? h.loud
        ? L(
            'Vi ha sentiti tutta Navi. Ma l’oro è a casa.',
            'All of Navi heard you. But the gold is home.',
          )
        : L('Dentro e fuori, e nessuno si è svegliato.', 'In and out, and nobody woke up.')
      : L(
          'Armi, auto della fuga e trapano sono persi: per riprovarci bisogna procurarseli di nuovo. Le foto, i silenziatori e i sacchi restano.',
          'The weapons, the getaway car and the drill are gone: get them again to have another go. The photos, the silencers and the body bags stay.',
        );
  }
  const heist = h?.won
    ? `<p style="text-align:center">${L('Carichi d’oro', 'Loads of gold')}: ${h.loads}${h.samovar ? L(' · e il samovar d’oro, in mostra nel garage', ' · and the golden samovar, on show in the garage') : ''}</p>` +
      (h.bonus
        ? `<p style="text-align:center">${L('Bonus dalle cassette', 'Bonus from the deposit boxes')}: ${h.bonus}</p>`
        : '')
    : '';
  $('sum-body').innerHTML =
    `<table>${rows}${lost}</table>${heist}${jail}${dead}${tow}${total}${up}`;
  $('btn-sum-ok').onclick = onOk;
}

export function toast(text: string) {
  const p = document.createElement('p');
  p.textContent = text;
  $('toasts').append(p);
  setTimeout(() => p.remove(), 4000);
}
