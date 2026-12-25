import { $ } from './dom';
import { type ClientMessage, DEV_PASSWORD, L } from '@game/shared';

/**
 * La «dev hour»: un tasto in basso a destra del menu iniziale chiede una password e, se è giusta, accende
 * gli aiuti per chi sviluppa: il noclip (N, characters/player.ts), dalla notte al giorno e viceversa (F8) e le
 * preparazioni del colpo tutte fatte (F9). Questi due li fa il server (server/src/room/dev.ts), per tutta la stanza.
 * La password sta nel codice del client: chiunque apra il gioco la può leggere. È un cancello leggero, non una
 * protezione; e il movimento lo decide il client, quindi gli altri vedono chi la usa passare nei muri.
 */

export const devHour = {
  on: false,
  /** la partita in corso: c'è solo quando si è collegati (main.ts) */
  send: undefined as ((msg: ClientMessage) => void) | undefined,
};
const KEYS = { F8: 'tempo', F9: 'colpo' } as const;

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
      'dev hour · N noclip · F8 giorno/notte · F9 colpo pronto',
      'dev hour · N noclip · F8 day/night · F9 heist ready',
      'dev hour · N noclip · F8 día/noche · F9 golpe listo',
    );
  });
  addEventListener('keydown', (e) => {
    const act = KEYS[e.code as keyof typeof KEYS];
    if (!act || !devHour.on) return;
    e.preventDefault();
    if (!e.repeat) devHour.send?.({ t: 'dev', pass: DEV_PASSWORD, act });
  });
}
