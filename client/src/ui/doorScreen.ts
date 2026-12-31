import { L, MAX_PLAYERS, SAVE_SLOTS, WS_PATH, pick } from '@game/shared';
import type { ClientMessage, GameInfo, SaveInfo, ServerMessage } from '@game/shared';
import type { Choice } from '../net/net';
import type { Session } from '../net/session';
import { $, esc } from './dom';
import { saveLine } from './savesScreen';
import { currentScreen, showScreen } from './screens';

// La porta, fra il menu e il garage: si entra in una partita già aperta nella stessa chiamata, o se ne ospita una
// scegliendo prima il proprio salvataggio (Phil, 31 dicembre). Le regole stanno in server/src/game.ts.

/** ogni quanto si richiede chi c'è (ms) */
const EVERY = 2000;

export function bindDoor(d: { session: Session; enter(how: Choice): Promise<string | null> }) {
  const page = $('door-page');
  const error = $('door-error');
  let ws: WebSocket | undefined;
  let timer = 0;
  let seen: { games: GameInfo[]; saves: SaveInfo[]; busy: number[] } | undefined;
  /** il salvataggio che si sta per cancellare: ci vuole un secondo clic */
  let sure = 0;
  let entering = false;

  const send = (m: ClientMessage) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
  };
  const stop = () => {
    clearInterval(timer);
    if (!ws) return;
    ws.onclose = ws.onmessage = null;
    ws.close();
    ws = undefined;
  };

  const button = (key: string, text: string, cb: () => void, off = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.key = key;
    b.textContent = text;
    b.disabled = off || entering;
    b.addEventListener('click', cb);
    return b;
  };
  const row = (title: string, info: string, ...acts: HTMLElement[]) => {
    const div = document.createElement('div');
    div.className = 'setting save';
    div.innerHTML = `<p><b>${esc(title)}</b><small>${esc(info)}</small></p><div class="choice"></div>`;
    div.lastElementChild!.append(...acts);
    return div;
  };
  const head = (text: string) => {
    const h = document.createElement('h3');
    h.textContent = text;
    return h;
  };

  const enter = async (how: Choice) => {
    if (entering) return;
    entering = true;
    error.textContent = '';
    draw();
    const why = await d.enter(how);
    entering = false;
    if (why === null) return stop();
    error.textContent = why;
    draw();
  };

  const gameRow = (g: GameInfo) => {
    const me = d.session.user.id;
    const mine = g.owner.id === me;
    const inside = g.players.some((p) => p.id === me);
    const full = !inside && g.players.length >= MAX_PLAYERS;
    const here = g.players.some((p) => p.id === g.owner.id);
    return row(
      mine
        ? L('LA TUA PARTITA', 'YOUR GAME', 'TU PARTIDA')
        : L(
            `PARTITA DI ${g.owner.name}`,
            `${g.owner.name}’S GAME`,
            `PARTIDA DE ${g.owner.name}`,
          ).toUpperCase(),
      [
        g.phase === 'night'
          ? L('fuori, di notte', 'out, at night', 'fuera, de noche')
          : L('in garage', 'in the garage', 'en el garaje'),
        `${L('notte', 'night', 'noche')} ${g.nights}`,
        `${g.players.length}/${MAX_PLAYERS}: ${g.players.map((p) => p.name).join(', ')}`,
        here || mine
          ? ''
          : L(`${g.owner.name} non c’è`, `${g.owner.name} is away`, `${g.owner.name} no está`),
      ]
        .filter(Boolean)
        .join(' · '),
      button(
        `g${g.id}`,
        full
          ? L('PIENA', 'FULL', 'LLENA')
          : mine || inside
            ? L('RIENTRA', 'REJOIN', 'VOLVER')
            : L('ENTRA', 'JOIN', 'ENTRAR'),
        () => void enter({ game: g.id }),
        full,
      ),
    );
  };

  const saveRow = (slot: number) => {
    const s = seen!.saves.find((x) => x.slot === slot);
    const busy = seen!.busy.includes(slot);
    const acts = [
      button(
        `h${slot}`,
        busy
          ? L('IN CORSO', 'IN PROGRESS', 'EN CURSO')
          : s
            ? L('OSPITA', 'HOST', 'ALOJAR')
            : L('NUOVA BANDA', 'NEW GANG', 'BANDA NUEVA'),
        () => void enter({ host: slot }),
        busy,
      ),
    ];
    if (s && !busy)
      acts.push(
        button(
          `d${slot}`,
          sure === slot
            ? L('SICURO? PER SEMPRE', 'SURE? IT’S FOREVER', '¿SEGURO? ES PARA SIEMPRE')
            : L('CANCELLA', 'DELETE', 'BORRAR'),
          () => {
            if (sure === slot) {
              sure = 0;
              send({ t: 'games', drop: slot });
            } else sure = slot;
            draw();
          },
        ),
      );
    return row(`${L('SALVATAGGIO', 'SAVE', 'PARTIDA')} ${slot}`, saveLine(s), ...acts);
  };

  function draw() {
    if (!seen) {
      page.textContent = L('Guardo chi c’è…', 'Seeing who’s around…', 'Mirando quién hay…');
      return;
    }
    // ridisegnando non si perde il bottone su cui si era (tasti e controller)
    const at = (document.activeElement as HTMLElement | null)?.dataset.key;
    const { games } = seen;
    const none = document.createElement('p');
    none.textContent = L(
      'Nessuna, per ora. Se qualcuno ne ospita una compare qui.',
      'None yet. If someone hosts one it shows up here.',
      'Ninguna, por ahora. Si alguien aloja una aparece aquí.',
    );
    page.replaceChildren(
      head(L('ENTRA IN UNA PARTITA', 'JOIN A GAME', 'ENTRA EN UNA PARTIDA')),
      ...(games.length ? games.map(gameRow) : [none]),
      head(L('OSPITA TU', 'HOST YOUR OWN', 'ALOJA TÚ')),
      ...Array.from({ length: SAVE_SLOTS }, (_, i) => saveRow(i + 1)),
    );
    const all = [...page.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    (all.find((b) => b.dataset.key === at) ?? (at === undefined ? undefined : all[0]))?.focus();
  }
  addEventListener('langchange', () => currentScreen() === 'door' && draw());

  const link = () => {
    const { session } = d;
    const sock = (ws = new WebSocket(
      `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${WS_PATH}`,
    ));
    sock.onopen = () =>
      send({
        t: 'games',
        room: session.room,
        gang: session.gang,
        accessToken: session.accessToken,
        mockUser: session.mode === 'mock' ? session.user : undefined,
      });
    sock.onmessage = (e) => {
      const msg = JSON.parse(e.data as string) as ServerMessage;
      if (msg.t === 'error') error.textContent = pick(msg.message);
      if (msg.t !== 'games') return;
      const first = !seen;
      if (!first && JSON.stringify(msg) === JSON.stringify({ t: 'games', ...seen })) return;
      seen = { games: msg.games, saves: msg.saves, busy: msg.busy };
      error.textContent = '';
      draw();
      if (first) page.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
    };
    // caduta: il giro qui sotto la riapre
    sock.onclose = () => (ws = undefined);
  };

  return {
    open() {
      stop();
      seen = undefined;
      sure = 0;
      error.textContent = '';
      showScreen('door');
      draw();
      link();
      timer = window.setInterval(() => {
        if (currentScreen() !== 'door') return stop();
        if (!ws) link();
        else send({ t: 'games' });
      }, EVERY);
    },
  };
}
