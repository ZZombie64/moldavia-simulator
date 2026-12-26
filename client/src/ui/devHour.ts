import { $ } from './dom';
import { type ClientMessage, DEV_PASSWORD, type DevAct, L, T, type Txt, pick } from '@game/shared';

/**
 * La «dev hour»: un tasto in basso a destra del menu iniziale chiede una password e, se è giusta, accende
 * gli aiuti per chi sviluppa: il noclip (N, characters/player.ts) e il menu (F7), che si usa coi numeri senza lasciare il
 * mouse. Quello che c'è nel menu lo fa il server (server/src/room/dev.ts), per tutta la stanza.
 * La password sta nel codice del client: chiunque apra il gioco la può leggere. È un cancello leggero, non una
 * protezione; e il movimento lo decide il client, quindi gli altri vedono chi la usa passare nei muri.
 */

export const devHour = {
  on: false,
  /** la partita in corso: c'è solo quando si è collegati (main.ts) */
  send: undefined as ((msg: ClientMessage) => void) | undefined,
};
/** le voci del menu, nell'ordine dei numeri; key: il tasto che la fa anche a menu chiuso; more: il menu resta aperto */
const ITEMS: { act: DevAct; name: Txt; key?: string; more?: boolean }[] = [
  {
    act: 'banca',
    name: T(() =>
      L(
        'Davanti alla banca: tutti e l’auto',
        'To the bank: everyone and the car',
        'Delante del banco: todos y el coche',
      ),
    ),
  },
  {
    act: 'via',
    name: T(() =>
      L(
        'Comincia il colpo, già alla banca',
        'Start the heist, already at the bank',
        'Empieza el golpe, ya en el banco',
      ),
    ),
  },
  {
    act: 'colpo',
    name: T(() => L('Colpo pronto', 'Heist ready', 'Golpe listo')),
    key: 'F9',
  },
  {
    act: 'tempo',
    name: T(() => L('Giorno / notte', 'Day / night', 'Día / noche')),
    key: 'F8',
  },
  {
    act: 'soldi',
    more: true,
    name: T(() => L('+10.000 lei', '+10,000 lei', '+10.000 lei')),
  },
  {
    act: 'grado',
    more: true,
    name: T(() => L('Un grado in più', 'One rank up', 'Un rango más')),
  },
  {
    act: 'garage',
    more: true,
    name: T(() => L('Garage più grande', 'Bigger garage', 'Garaje más grande')),
  },
  {
    act: 'trofei',
    more: true,
    name: T(() => L('Tutti gli achievement', 'All achievements', 'Todos los logros')),
  },
  {
    act: 'tutto',
    more: true,
    name: T(() =>
      L(
        'Tutto sbloccato, 200.000 lei',
        'Everything unlocked, 200,000 lei',
        'Todo desbloqueado, 200.000 lei',
      ),
    ),
  },
];

/** il menu in partita: un elenco numerato sopra al gioco, che continua */
function createMenu(run: (act: DevAct) => void) {
  const el = $('dev-menu');
  const show = (on: boolean) => {
    el.classList.toggle('hidden', !on);
    if (!on) return;
    el.innerHTML =
      '<h3>DEV</h3>' +
      ITEMS.map(
        (q, i) =>
          `<button type="button" data-i="${i}"><b>${i + 1}</b>${pick(q.name)}${q.key ? `<small>${q.key}</small>` : ''}</button>`,
      ).join('') +
      `<p>${L('N noclip · F7 chiude', 'N noclip · F7 closes', 'N noclip · F7 cierra')}</p>`;
  };
  const choose = (i: number) => {
    const q = ITEMS[i];
    if (!q) return;
    if (!q.more) show(false);
    run(q.act);
  };
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
    if (b) choose(Number(b.dataset.i));
  });
  return {
    show,
    choose,
    get open() {
      return !el.classList.contains('hidden');
    },
  };
}

export function bindDevHour() {
  const btn = $<HTMLButtonElement>('btn-dev');
  const form = $<HTMLFormElement>('dev-form');
  const input = $<HTMLInputElement>('dev-pass');
  const msg = $('dev-msg');
  btn.addEventListener('click', () => {
    if (devHour.on) return;
    form.classList.toggle('hidden');
    msg.textContent = '';
    input.value = '';
    input.placeholder = L('password', 'password', 'contraseña');
    if (!form.classList.contains('hidden')) input.focus();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value !== DEV_PASSWORD) {
      msg.textContent = L('Password sbagliata', 'Wrong password', 'Contraseña incorrecta');
      input.select();
      return;
    }
    devHour.on = true;
    form.classList.add('hidden');
    btn.classList.add('on');
    btn.textContent = L(
      'dev hour · N noclip · F7 menu in partita',
      'dev hour · N noclip · F7 in-game menu',
      'dev hour · N noclip · F7 menú en la partida',
    );
  });
  const run = (act: DevAct) => devHour.send?.({ t: 'dev', pass: DEV_PASSWORD, act });
  const menu = createMenu(run);
  // in cattura, prima del gioco: col menu aperto i numeri scelgono la voce e non si mangia niente
  addEventListener(
    'keydown',
    (e) => {
      if (!devHour.on || !devHour.send) return menu.show(false);
      const act = ITEMS.find((q) => q.key === e.code)?.act;
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
      if (e.code === 'F7') {
        if (!e.repeat) menu.show(!menu.open);
      } else if (act) {
        if (!e.repeat) run(act);
      } else if (menu.open && n) menu.choose(Number(n) - 1);
      else {
        if (e.code === 'Escape') menu.show(false);
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    { capture: true },
  );
}
