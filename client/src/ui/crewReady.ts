import { $, esc } from './dom';
import { L, ROLE_INFO, type LobbyState } from '@game/shared';
import { sfx } from '../audio/sfx';
import { keyLabel } from './keys';

// Di giorno, in alto a destra: chi della banda è pronto a uscire e chi no. Con P ci si segna pronti da dove si è, senza
// tornare alla lavagna; chi comanda, quando lo sono tutti, tiene premuto P e si esce.

/** quanto il capo tiene premuto P per uscire (ms; la stessa misura sta in style.css, #ready-osd.hold) */
const HOLD = 900;

export function createCrewReady(d: {
  selfId(): string;
  /** la banda, se adesso è giorno; niente = il riquadro non c'è */
  lobby(): LobbyState | null;
  /** il tasto si ascolta: si gioca, o si ha davanti la lavagna */
  listening(): boolean;
  ready(on: boolean): void;
  start(): void;
  /** la lavagna: per chi non ha ancora un ruolo */
  board(): void;
}) {
  const box = $('ready-osd');
  /** il capo tiene premuto: allo scadere si esce */
  let timer = 0;
  /** chi era pronto l'ultima volta: quando si aggiunge uno si sente */
  let was = new Set<string>();

  const look = (lobby: LobbyState) => {
    const me = lobby.players.find((p) => p.id === d.selfId());
    const boss = lobby.hostId === d.selfId();
    const isReady = (p: LobbyState['players'][number]) =>
      !!p.role && (p.ready || p.id === lobby.hostId);
    return { me, boss, isReady, all: lobby.players.every(isReady) && lobby.waiting === undefined };
  };

  const draw = () => {
    const lobby = d.lobby();
    box.classList.toggle('hidden', !lobby);
    if (!lobby) {
      was = new Set();
      return release();
    }
    const { me, boss, isReady, all } = look(lobby);
    const now = new Set(lobby.players.filter(isReady).map((p) => p.id));
    if (was.size && [...now].some((id) => !was.has(id))) sfx.pickClick();
    was = now;
    if (!boss || !all) release();
    const hint = !me?.role
      ? L('scegli il ruolo', 'pick your role', 'elige tu papel')
      : boss
        ? all
          ? L('tieni premuto: si esce', 'hold: we go out', 'mantén: salimos')
          : ''
        : me.ready
          ? L('non sono più pronto', 'I’m not ready after all', 'ya no estoy listo')
          : L('sono pronto', 'I’m ready', 'estoy listo');
    box.classList.toggle('all', all);
    box.innerHTML =
      `<h4>${all ? L('TUTTI PRONTI', 'ALL READY', 'TODOS LISTOS') : L('PRONTI', 'READY', 'LISTOS')} ${now.size}/${lobby.players.length}</h4>` +
      lobby.players
        .map(
          (p) =>
            `<p class="${now.has(p.id) ? 'yes' : ''}"><span>${p.id === lobby.hostId ? '★ ' : ''}${esc(p.name)}</span><small>${p.role ? ROLE_INFO[p.role].name.toUpperCase() : L('SENZA RUOLO', 'NO ROLE', 'SIN PAPEL')}</small><b></b></p>`,
        )
        .join('') +
      (hint
        ? `<p class="key"><kbd>${keyLabel('P')}</kbd>${hint}</p>`
        : `<p class="key">${
            lobby.waiting === undefined
              ? L('si aspettano gli altri', 'waiting for the others', 'faltan los demás')
              : esc(
                  L(
                    `si aspetta ${lobby.waiting}`,
                    `waiting for ${lobby.waiting}`,
                    `falta ${lobby.waiting}`,
                  ),
                )
          }</p>`) +
      '<i></i>';
  };

  function release() {
    clearTimeout(timer);
    box.classList.remove('hold');
  }

  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyP' || e.repeat || e.ctrlKey || e.target instanceof HTMLInputElement) return;
    const lobby = d.lobby();
    if (!lobby || !d.listening()) return;
    const { me, boss, all } = look(lobby);
    if (!me?.role) return d.board();
    if (!boss) return d.ready(!me.ready);
    if (!all) return sfx.gearGrind();
    // la barra la riempie il CSS, nello stesso tempo
    box.classList.add('hold');
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      release();
      d.start();
    }, HOLD);
  });
  addEventListener('keyup', (e) => {
    if (e.code === 'KeyP') release();
  });
  addEventListener('blur', release);
  addEventListener('langchange', draw);
  addEventListener('padchange', draw);
  return { draw };
}
