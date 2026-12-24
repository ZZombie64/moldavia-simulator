import { L } from '@game/shared';

/**
 * La «dev hour»: un tasto in basso a destra del menu iniziale chiede una password e, se è giusta, accende
 * gli aiuti per chi sviluppa. Per ora uno solo: il noclip (N, characters/player.ts).
 * La password sta nel codice del client: chiunque apra il gioco la può leggere. È un cancello leggero, non una
 * protezione; e il movimento lo decide il client, quindi gli altri vedono chi la usa passare nei muri.
 */
const PASSWORD = '1996_dev';

export const devHour = { on: false };

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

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
    if (input.value !== PASSWORD) {
      msg.textContent = L('Password sbagliata', 'Wrong password', 'Contraseña incorrecta');
      input.select();
      return;
    }
    devHour.on = true;
    form.classList.add('hidden');
    btn.classList.add('on');
    btn.textContent = L('dev hour · N noclip', 'dev hour · N noclip', 'dev hour · N noclip');
  });
}
