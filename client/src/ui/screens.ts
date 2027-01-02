import { quotaLine, renderQuota } from './quota';
import { $, esc } from './dom';
import {
  BAIL,
  FENCE_CUT,
  ITEMS,
  upgradeLevel,
  ROLES,
  ROLE_INFO,
  UPGRADES,
  BRIDGE_PRICE,
  BRIDGE_RANK,
  CITY_SEED,
  SHIFT_TIP_PRICE,
  gangSeed,
  payNight,
  wishPrice,
  type GangState,
  type LobbyState,
  type NightSummary,
  type Role,
  type UpgradeId,
  RANKS,
  EXTRAS,
  GARAGE_INFO,
  GARAGE_LEVELS,
  garageOf,
  lockOf,
  upgradeGarage,
  LUXURY,
  LUXURY_IDS,
  type LuxuryId,
  type ExtraId,
  TOOL_USES,
  usesLeft,
  type Gear,
  type ToolId,
  rankOf,
  L,
} from '@game/shared';
import { priceAndLock } from './price';
import { keysText, padWords } from './keys';

export type ScreenId =
  | 'door'
  | 'menu'
  | 'lobby'
  | 'shop-screen'
  | 'trophy-screen'
  | 'heist-screen'
  | 'settings'
  | 'controls'
  | 'saves'
  | 'pause'
  | 'summary'
  | 'none';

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
  .forEach((b) => b.addEventListener('click', () => goBack()));

/** da impostazioni, comandi e salvataggi si torna dove si era: menu o pausa */
export const canGoBack = () => ['settings', 'controls', 'saves', 'door'].includes(current);
export function goBack() {
  if (canGoBack()) showScreen(previous);
}

export function setMenuFoot(text: string) {
  $('menu-foot').textContent = text;
}
export function setMenuError(text: string) {
  $('menu-error').textContent = text;
}
/** il nastro del caricamento, sotto ai bottoni del menu: da 0 a 1 */
export function setMenuLoad(part: number) {
  $('menu-load').firstElementChild!.setAttribute('style', `width: ${Math.round(part * 100)}%`);
}
/** il gioco è pronto: il bottone per entrare si accende */
export function onJoinClick(cb: () => void) {
  const b = $<HTMLButtonElement>('btn-join');
  b.addEventListener('click', cb);
  b.disabled = false;
  $('menu-load').classList.add('hidden');
  if (current === 'menu') b.focus({ preventScroll: true });
}

export interface LobbyActions {
  role(role: Role | null): void;
  ready(ready: boolean): void;
  start(): void;
  buy(id: UpgradeId): void;
  bridge(): void;
  /** si versa una parte della quota */
  quota(amount: number): void;
  /** la soffiata sui turni di Navi */
  shiftTip(): void;
  extra(id: ExtraId): void;
  /** il garage più grande */
  grow(): void;
  /** il furgone: rimetterlo in piedi, o un suo pezzo */
  luxury(id: LuxuryId): void;
  close(): void;
}

/** Disegna la lobby: chi c'è, chi ha preso quale ruolo, chi è pronto. */
export function renderLobby(lobby: LobbyState, selfId: string, act: LobbyActions) {
  const me = lobby.players.find((p) => p.id === selfId);
  const isHost = lobby.hostId === selfId;
  const owner = lobby.gang.save?.name ?? '';
  const n = `${lobby.players.length}/5`;
  $('lobby-sub').textContent =
    L(
      `partita di ${owner} · ${n} in banda`,
      `${owner}’s game · ${n} in the gang`,
      `partida de ${owner} · ${n} en la banda`,
    ) +
    (lobby.waiting === undefined
      ? ''
      : L(
          ' · per la prossima notte si aspetta che rientri',
          ' · the next night waits until they’re back',
          ' · para la próxima noche hay que esperar a que vuelva',
        ));

  const list = $('lobby-players');
  list.replaceChildren(
    ...lobby.players.map((p) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = `${p.id === lobby.hostId ? '★ ' : ''}${p.name}${p.id === selfId ? L(' (tu)', ' (you)', ' (tú)') : ''}`;
      const role = document.createElement('span');
      role.textContent = p.role ? ROLE_INFO[p.role].name.toUpperCase() : '—';
      const state = document.createElement('span');
      const ready = p.ready || (p.id === lobby.hostId && !!p.role);
      state.className = ready ? 'ready' : 'wait';
      state.textContent = ready
        ? L('PRONTO', 'READY', 'LISTO')
        : L('IN ATTESA', 'WAITING', 'ESPERANDO');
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
      b.innerHTML = `<span>${ROLE_INFO[r].name.toUpperCase()}</span><small>${keysText(ROLE_INFO[r].bonus)}</small>`;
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
  readyBtn.textContent = me?.ready
    ? L('✔ PRONTO', '✔ READY', '✔ LISTO')
    : L('PRONTO', 'READY', 'LISTO');
  readyBtn.onclick = () => act.ready(!me?.ready);

  const others = lobby.players.filter((p) => p.id !== lobby.hostId);
  const canStart = !!me?.role && others.every((p) => p.role && p.ready);
  const startBtn = $<HTMLButtonElement>('btn-start');
  startBtn.style.display = isHost ? '' : 'none';
  startBtn.disabled = !canStart || lobby.waiting !== undefined;
  startBtn.onclick = () => act.start();

  // il negozio sta al bancone del ricettatore
  const g = lobby.gang;
  $('gang-line').textContent = L(
    `CASSA DELLA BANDA: ${g.money} LEI · NOTTI: ${g.nights} · ${RANKS[rankOf(g)]!.name.toUpperCase()}`,
    `GANG CASH: ${g.money} LEI · NIGHTS: ${g.nights} · ${RANKS[rankOf(g)]!.name.toUpperCase()}`,
    `CAJA DE LA BANDA: ${g.money} LEI · NOCHES: ${g.nights} · ${RANKS[rankOf(g)]!.name.toUpperCase()}`,
  );
  renderQuota($('quota'), lobby, act.quota);
  $('shop').replaceChildren(
    ...(Object.keys(UPGRADES) as UpgradeId[]).map((id) => {
      const u = UPGRADES[id];
      const lv = upgradeLevel(g, id);
      const price = u.prices[lv];
      const max = price === undefined;
      const locked = max ? null : lockOf(g, { garage: upgradeGarage(lv) });
      const b = document.createElement('button');
      b.className = max ? 'max' : locked ? 'locked' : g.money < price ? 'poor' : '';
      b.disabled = max || !!locked || g.money < price;
      const stars = '★'.repeat(lv) + '☆'.repeat(u.prices.length - lv);
      b.innerHTML = `<span>${u.name.toUpperCase()}</span><small class="lv">${stars}</small><small>${max ? u.levels[lv - 1] : u.levels[lv]}</small><small>${max ? L('✔ AL MASSIMO', '✔ MAXED OUT', '✔ AL MÁXIMO') : locked ? priceAndLock(price, locked) : `${price} lei`}</small>`;
      b.onclick = () => act.buy(id);
      return b;
    }),
    bridgeButton(g, act),
    shiftTipButton(g, act),
    bribeButton(g, act),
    garageButton(g, act),
    ...luxuryButtons(g, act),
  );
  document
    .querySelectorAll<HTMLElement>('.panel-close')
    .forEach((b) => (b.onclick = () => act.close()));

  const hint = isHost
    ? canStart
      ? L(
          'Tutti pronti: quando volete, si esce. Si parte tutti dal garage.',
          'Everyone’s ready: head out whenever you like. You all leave from the garage.',
          'Todos listos: cuando queráis, salimos. Se sale desde el garaje.',
        )
      : L(
          'Sei il capo: scegli un ruolo e aspetta che tutti siano pronti.',
          'You’re the boss: pick a role and wait until everyone is ready.',
          'Llevas la banda: elige un papel y espera a que todos estén listos.',
        )
    : L(
        'Scegli un ruolo libero e premi PRONTO (o P, da dove sei). Il capo (★) decide quando si esce.',
        'Pick a free role and press READY (or P, wherever you are). The boss (★) decides when you head out.',
        'Elige un papel libre y pulsa LISTO (o P, donde estés). El jefe (★) decide cuándo se sale.',
      );
  $('lobby-hint').innerHTML = keysText(hint);
}

/** il ponte di Navi per stanotte (shared/src/bridge.ts): si paga ogni volta, non è un livello */
function bridgeButton(g: GangState, act: LobbyActions) {
  const b = document.createElement('button');
  const known = rankOf(g) >= BRIDGE_RANK;
  b.className = g.bridge ? 'max' : !known || g.money < BRIDGE_PRICE ? 'poor' : '';
  b.disabled = !!g.bridge || !known || g.money < BRIDGE_PRICE;
  const what = L(
    'Stanotte il ponte resta giù fino alle 5:15. Dopo si torna solo a nuoto, senza la roba',
    'Tonight the bridge stays down until 5:15. After that you can only swim back, without the loot',
    'Esta noche el puente se queda bajado hasta las 5:15. Después solo se vuelve a nado, sin el botín',
  );
  // la notte della paga lo sanno tutti, a Navi: lo Zio Tolea lo dice gratis
  const pay = payNight(gangSeed(CITY_SEED, g))
    ? `<small>${L('«Stanotte in fabbrica si paga: buste nei cassetti, ma va a letto tardi mezza Navi»', '“It’s payday at the factory tonight: pay packets in the drawers, but half of Navi will be up late”', '«Esta noche la fábrica paga: sobres en los cajones, pero media Navi se acuesta tarde»')}</small>`
    : '';
  const price = g.bridge
    ? L('✔ PAGATO PER STANOTTE', '✔ PAID FOR TONIGHT', '✔ PAGADO POR ESTA NOCHE')
    : known
      ? `${BRIDGE_PRICE} lei`
      : priceAndLock(BRIDGE_PRICE, lockOf(g, { rank: BRIDGE_RANK })!);
  b.innerHTML = `<span>${L('IL PONTE DI NAVI', 'THE NAVI BRIDGE', 'EL PUENTE DE NAVI')}</span><small>${what}</small>${pay}<small>${price}</small>`;
  b.onclick = () => act.bridge();
  return b;
}

/** chi fa la notte a Navi (shared/src/shifts.ts): lo Zio Tolea lo dice a chi ha già pagato il ponte, per stanotte */
function shiftTipButton(g: GangState, act: LobbyActions) {
  const b = document.createElement('button');
  const off = !g.bridge || g.money < SHIFT_TIP_PRICE;
  b.className = g.shiftTip ? 'max' : off ? 'poor' : '';
  b.disabled = !!g.shiftTip || off;
  const what = L(
    'Tre case di operai segnate sulla carta di Navi, con l’ora in cui sono vuote',
    'Three workers’ homes marked on the Navi map, with the hours they’re empty',
    'Tres casas de obreros marcadas en el mapa de Navi, con la hora en que están vacías',
  );
  const price = g.shiftTip
    ? L('✔ PAGATO PER STANOTTE', '✔ PAID FOR TONIGHT', '✔ PAGADO POR ESTA NOCHE')
    : g.bridge
      ? `${SHIFT_TIP_PRICE} lei`
      : L('SOLO COL PONTE PAGATO', 'ONLY ONCE THE BRIDGE IS PAID', 'SOLO CON EL PUENTE PAGADO');
  b.innerHTML = `<span>${L('CHI FA LA NOTTE', 'WHO WORKS NIGHTS', 'QUIÉN TRABAJA DE NOCHE')}</span><small>${what}</small><small>${price}</small>`;
  b.onclick = () => act.shiftTip();
  return b;
}

/** la mazzetta alla pattuglia per la notte che viene (shared/src/extras.ts) */
function bribeButton(g: GangState, act: LobbyActions) {
  const b = document.createElement('button');
  const { name, desc, price } = EXTRAS.mazzetta;
  b.className = g.bribe ? 'max' : g.money < price ? 'poor' : '';
  b.disabled = !!g.bribe || g.money < price;
  b.innerHTML = `<span>${name.toUpperCase()}</span><small>${desc}</small><small>${g.bribe ? L('✔ PAGATA PER STANOTTE', '✔ PAID FOR TONIGHT', '✔ PAGADA POR ESTA NOCHE') : `${price} lei`}</small>`;
  b.onclick = () => act.extra('mazzetta');
  return b;
}

/** il garage più grande (shared/src/garage.ts): i muratori li conosce lo Zio Tolea */
function garageButton(g: GangState, act: LobbyActions) {
  const b = document.createElement('button');
  const next = GARAGE_LEVELS[garageOf(g)];
  const { name, desc, opens, price, rank } = GARAGE_INFO[next ?? garageOf(g)];
  const locked = next && lockOf(g, { rank });
  b.className = !next ? 'max' : locked ? 'locked' : g.money < price ? 'poor' : '';
  b.disabled = !next || !!locked || g.money < price;
  const cost = !next
    ? L('✔ PIÙ GRANDE DI COSÌ NON SI PUÒ', '✔ AS BIG AS IT GETS', '✔ MÁS GRANDE NO SE PUEDE')
    : locked
      ? priceAndLock(price, locked)
      : `${price} lei`;
  b.innerHTML = `<span>${L('GARAGE', 'GARAGE', 'GARAJE')}: ${name.toUpperCase()}</span><small>${desc}</small>${next ? `<small>${opens}</small>` : ''}<small>${cost}</small>`;
  b.onclick = () => act.grow();
  return b;
}

/** un cartellino del negozio. `off`: perché non si può comprare ('locked', 'poor', 'max'), o niente */
function card(name: string, desc: string, cost: string, off: string, buy?: () => void) {
  const b = document.createElement('button');
  b.className = off;
  b.disabled = !!off;
  b.innerHTML = `<span>${name.toUpperCase()}</span><small>${desc}</small><small>${cost}</small>`;
  if (buy) b.onclick = buy;
  return b;
}

/** gli abbellimenti (LUXURY): anche quelli per cui ci vuole un garage più grande, così si sa che ci sono */
function luxuryButtons(g: GangState, act: LobbyActions) {
  return LUXURY_IDS.map((id) => {
    const { name, desc, price } = LUXURY[id];
    const got = !!g.luxury?.includes(id);
    const locked = got ? null : lockOf(g, LUXURY[id]);
    return card(
      name,
      keysText(desc),
      got
        ? L('✔ IN MOSTRA', '✔ ON SHOW', '✔ A LA VISTA')
        : locked
          ? priceAndLock(price, locked)
          : `${price} lei`,
      got ? 'max' : locked ? 'locked' : g.money < price ? 'poor' : '',
      () => act.luxury(id),
    );
  });
}

export function setLobbyError(text: string) {
  $('lobby-error').textContent = text;
}

let pauseText: () => [title: string, sub: string, resume: string] = () => ['', '', ''];
const writePause = () => {
  const [title, sub, resume] = pauseText();
  $('pause-title').textContent = title;
  $('pause-sub').textContent = sub;
  $('btn-resume').textContent = resume;
};
// la lingua si cambia proprio da qui dentro
addEventListener('langchange', writePause);
/** «esci dalla partita»: si torna al menu senza ricaricare la pagina (dentro Discord, ricaricata, non finisce più) */
export const onQuitClick = (cb: () => void) => ($('btn-quit').onclick = cb);
export function setupPause(text: typeof pauseText, onResume: () => void) {
  pauseText = text;
  writePause();
  $('btn-resume').onclick = onResume;
}

/** Resoconto dell'alba: cosa è arrivato alla base, cosa si è perso, quanto ha pagato il ricettatore. */
/** il conto col ricettatore: quanto valeva la roba, quanto toglie per quella già vista e quanto si tiene lui */
function shareHtml(sum: NightSummary) {
  if (!sum.worth || sum.gameOver) return '';
  const full = sum.stashed.reduce((n, s) => n + s.value, 0);
  const cut = Math.round((1 - FENCE_CUT) * 100);
  const rows: [string, string][] = [
    [L('Valore della roba', 'What the stuff is worth', 'Valor del botín'), `${full} lei`],
  ];
  if (full > sum.worth)
    rows.push([
      L(
        'Roba che Tolea ha già visto, vale meno',
        'Stuff Tolea has seen before, worth less',
        'Cosas que Tolea ya ha visto, valen menos',
      ),
      `−${full - sum.worth} lei`,
    ]);
  rows.push([
    L(
      `La parte dello Zio Tolea (${cut}%)`,
      `Uncle Tolea’s share (${cut}%)`,
      `La parte del tío Tolea (${cut}%)`,
    ),
    `−${sum.worth - sum.earned} lei`,
  ]);
  return `<ul class="share">${rows.map(([a, b]) => `<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>`;
}

export function renderSummary(sum: NightSummary, onOk: () => void) {
  $('sum-title').textContent = sum.gameOver
    ? 'GAME OVER'
    : L(`ALBA · NOTTE ${sum.night}`, `DAWN · NIGHT ${sum.night}`, `AMANECER · NOCHE ${sum.night}`);
  $('sum-sub').textContent = sum.allOut
    ? L(
        `${sum.dead.length ? 'Della banda non è rimasto in piedi nessuno' : 'La milizia ha preso tutta la banda'}. La roba della base è sequestrata${sum.gameOver || !sum.arrested.length ? '' : ', ma i soldi da parte bastano per la cauzione'}.`,
        `${sum.dead.length ? 'Nobody in the gang is left standing' : 'The police caught the whole gang'}. The stuff at the base is seized${sum.gameOver || !sum.arrested.length ? '' : ', but the savings cover the bail'}.`,
        `${sum.dead.length ? 'De la banda no queda nadie en pie' : 'La milicia ha pillado a toda la banda'}. El botín de la base queda incautado${sum.gameOver || !sum.arrested.length ? '' : ', pero los ahorros llegan para la fianza'}.`,
      )
    : sum.quota?.end === 'fine'
      ? L(
          '«Vi avevo avvisati.» Lo Zio Tolea cambia la serratura.',
          '“I warned you.” Uncle Tolea changes the lock.',
          '«Os avisé.» El tío Tolea cambia la cerradura.',
        )
      : sum.stashed.length
        ? L(
            'Il ricettatore è passato a ritirare la roba.',
            'The fence came by to pick up the stuff.',
            'El perista ha pasado a recoger el botín.',
          )
        : sum.kept
          ? L(
              'La roba pesante è nella stash: di giorno portatela allo Sputnik.',
              'The heavy stuff is in the stash: take it to the Sputnik by day.',
              'Lo pesado está en el alijo: llevadlo de día al Sputnik.',
            )
          : L(
              'Nemmeno un calzino. Il ricettatore ride di voi.',
              'Not even a sock. The fence laughs at you.',
              'Ni un calcetín. El perista se ríe de vosotros.',
            );
  const rows = sum.stashed
    .filter((s) => s.value)
    .map(
      (s) =>
        `<tr><td>${esc(ITEMS[s.kind].name)}</td><td>${esc(s.by)}</td><td>${s.value} lei</td></tr>`,
    )
    .join('');
  const kept = (sum.kept ?? [])
    .map(
      (s) =>
        `<tr><td>${esc(ITEMS[s.kind].name)}</td><td>${esc(s.by)}</td><td>${L('NELLA STASH', 'IN THE STASH', 'EN EL ALIJO')}</td></tr>`,
    )
    .join('');
  const lost = sum.lost
    .map(
      (s) =>
        `<tr class="lost"><td>${esc(ITEMS[s.kind].name)} ${L('(perso)', '(lost)', '(perdido)')}</td><td>${esc(s.by)}</td><td>—</td></tr>`,
    )
    .join('');
  const jail = sum.arrested.length
    ? `<p class="lost">${L('Arrestati', 'Arrested', 'Detenidos')}: ${sum.arrested.map(esc).join(', ')}${sum.gameOver ? '' : ` · ${L('cauzione pagata', 'bail paid', 'fianza pagada')}: ${sum.bail} lei${sum.bail < sum.arrested.length * BAIL ? L(' (tutta la cassa, non c’era altro)', ' (all the cash, there was nothing else)', ' (toda la caja, no había más)') : ''}`}</p>`
    : '';
  const dead = sum.dead.length
    ? `<p class="lost">${L('Morti', 'Dead', 'Muertos')}: ${sum.dead.map(esc).join(', ')}${sum.gameOver || sum.heist ? '' : ` · ${L('funerale', 'funeral', 'funeral')}: ${sum.funerals} lei`}</p>`
    : '';
  const up = sum.promoted
    ? `<p class="total">${L('ORA SIETE', 'NOW YOU ARE', 'AHORA SOIS')}: ${RANKS[sum.promoted]!.name.toUpperCase()}</p>`
    : '';
  const tow =
    sum.tow === undefined
      ? ''
      : `<p class="lost">${L('La macchina era rimasta a Navi: lo Zio Tolea l’ha riportata', 'The car was left in Navi: Uncle Tolea brought it back', 'El coche se había quedado en Navi: el tío Tolea lo ha traído')} · ${sum.tow} lei</p>`;
  const net = sum.earned - sum.bail - sum.funerals - (sum.tow ?? 0);
  const why =
    sum.quota?.end === 'fine'
      ? L('DUE QUOTE MANCATE.', 'TWO QUOTAS MISSED.', 'DOS CUOTAS FALLIDAS.')
      : L('NESSUNO PAGA LA CAUZIONE.', 'NOBODY PAYS THE BAIL.', 'NADIE PAGA LA FIANZA.');
  const total = sum.gameOver
    ? L(
        `<p class="total lost">${why}<br>LA BANDA SI SCIOGLIE: SI RICOMINCIA DA ZERO.</p><p class="lost">Tutti perdono tutto: soldi, grado, acquisti della banda, attrezzi, armi, borse e vestiti.</p>`,
        `<p class="total lost">${why}<br>THE GANG BREAKS UP: BACK TO SQUARE ONE.</p><p class="lost">Everyone loses everything: money, rank, gang upgrades, tools, weapons, bags and clothes.</p>`,
        `<p class="total lost">${why}<br>LA BANDA SE DISUELVE: SE EMPIEZA DE CERO.</p><p class="lost">Todos lo pierden todo: dinero, rango, compras de la banda, herramientas, armas, bolsas y ropa.</p>`,
      )
    : `<p class="total${net < 0 ? ' minus' : ''}">${net >= 0 ? '+' : ''}${net} ${L('LEI ALLA BANDA', 'LEI FOR THE GANG', 'LEI PARA LA BANDA')}</p>`;
  const h = sum.heist;
  if (h && !sum.gameOver) {
    $('sum-title').textContent = h.won
      ? L('COLPO RIUSCITO', 'HEIST PULLED OFF', 'GOLPE CONSEGUIDO')
      : L('COLPO FALLITO', 'HEIST FAILED', 'GOLPE FALLIDO');
    $('sum-sub').textContent = h.won
      ? h.loud
        ? L(
            'Vi ha sentiti tutta Navi. Ma l’oro è a casa.',
            'All of Navi heard you. But the gold is home.',
            'Os ha oído todo Navi. Pero el oro está en casa.',
          )
        : L(
            'Dentro e fuori, e nessuno si è svegliato.',
            'In and out, and nobody woke up.',
            'Entrar y salir, y nadie se ha despertado.',
          )
      : L(
          'Armi, auto della fuga e trapano sono persi: per riprovarci bisogna procurarseli di nuovo. Le foto, silenziatori o mirini e i sacchi restano.',
          'The weapons, the getaway car and the drill are gone: get them again to have another go. The photos, the silencers or sights and the body bags stay.',
          'Armas, coche de la fuga y taladro se han perdido: para volver a intentarlo hay que conseguirlos otra vez. Las fotos, silenciadores o miras y las bolsas se quedan.',
        );
  }
  const heist = h?.won
    ? `<p style="text-align:center">${L('Carichi d’oro', 'Loads of gold', 'Cargas de oro')}: ${h.loads}${h.samovar ? L(' · e il samovar d’oro, in mostra nel garage', ' · and the golden samovar, on show in the garage', ' · y el samovar de oro, expuesto en el garaje') : ''}</p>` +
      (h.bonus
        ? `<p style="text-align:center">${L('Bonus dalle cassette', 'Bonus from the deposit boxes', 'Extra de las cajas de seguridad')}: ${h.bonus}</p>`
        : '') +
      (h.unpaid
        ? `<p style="text-align:center">${L('Non pagati, erano la parte di chi non è tornato', 'Not paid, they were the share of those who didn’t make it back', 'Sin pagar, eran la parte de los que no han vuelto')}: ${h.unpaid}</p>`
        : '')
    : '';
  const wish = sum.wish
    ? `<p style="text-align:center">${L('Filipp, allo Sputnik, cerca', 'Filipp, at the Sputnik, wants', 'Filipp, en el Sputnik, busca')}: ${esc(ITEMS[sum.wish].name)} (${wishPrice(sum.wish)} lei)</p>`
    : '';
  // arresti, funerali e quota prima della roba: in fondo a un bottino lungo non li vedeva nessuno
  $('sum-body').innerHTML =
    `${heist}${jail}${dead}${tow}${quotaLine(sum)}${wish}<table>${rows}${kept}${lost}</table>`;
  // il totale sta fuori dalla lista: si vede anche quando il bottino è lungo e scorre
  $('sum-total').innerHTML = shareHtml(sum) + total + up;
  $('btn-sum-ok').onclick = onOk;
}

/** quanto resta di un attrezzo, per l'armadio e lo Sputnik: la barra e gli usi. Senza `g` si dice quanto dura da nuovo */
export function wearBar(t: ToolId, g?: Gear) {
  const all = TOOL_USES[t];
  if (all === undefined)
    return `<small class="uses">${L('Dura per sempre', 'Lasts forever', 'Dura para siempre')}</small>`;
  if (!g)
    return `<small class="uses">${L(`Dura ${all} usi`, `Lasts ${all} uses`, `Dura ${all} usos`)}</small>`;
  const left = usesLeft(g, t)!;
  return (
    `<small class="uses"><i class="wear ${left / all <= 0.25 ? 'low' : ''}" style="--p:${(left / all) * 100}%"></i>` +
    `${L(`Usi: ${left} su ${all}`, `Uses: ${left} of ${all}`, `Usos: ${left} de ${all}`)}</small>`
  );
}

export function toast(text: string) {
  const p = document.createElement('p');
  p.textContent = padWords(text);
  $('toasts').append(p);
  setTimeout(() => p.remove(), 4000);
}
