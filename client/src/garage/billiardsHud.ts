import { BILLIARD_WIN, L } from '@game/shared';
import { pad } from '../base/gamepad';
import { keyLabel, padWords } from '../ui/keys';

/** chi gioca, sulla lavagnetta */
interface Row {
  name: string;
  n: number;
  on: boolean;
}
interface Say {
  small?: string;
  kind?: 'good' | 'bad';
  secs?: number;
}

/** Quello che si vede a schermo con la stecca in mano: la lavagnetta dei punti, la forza, l'effetto, i tasti. */
export class BilliardsHud {
  private readonly root = document.createElement('div');
  private readonly $ = (s: string) => this.root.querySelector<HTMLElement>(s)!;
  private left = 0;

  constructor() {
    this.root.id = 'billiards';
    this.root.className = 'hidden';
    document.body.appendChild(this.root);
    addEventListener('padchange', () => {
      const ul = this.root.querySelector('.keys');
      if (ul) ul.innerHTML = this.keys();
    });
  }

  private keys() {
    const key = (k: string | null, what: string) => (k ? `<li><kbd>${k}</kbd>${what}</li>` : '');
    // col controller: l'effetto è sulla levetta sinistra, e la mira fine non serve
    const pick = (keys: string, button: string | null) => (pad.active ? button : keys);
    return `
        ${key(keyLabel('MOUSE'), L('mira', 'aim', 'apunta'))}
        ${key(keyLabel(L('CLIC', 'CLICK', 'CLIC')), L('tieni e tira indietro, poi lascia', 'hold and pull back, then let go', 'mantén y tira atrás, luego suelta'))}
        ${key(pick(L('DESTRO', 'RIGHT', 'DERECHO'), '◐ L'), L('effetto', 'spin', 'efecto'))}
        ${key(pick('SHIFT', null), L('mira fine', 'fine aim', 'puntería fina'))}
        ${key(keyLabel(L('SPAZIO', 'SPACE', 'ESPACIO')), L('dall’alto', 'from above', 'desde arriba'))}
        ${key(keyLabel('R'), L('rifai la piramide', 'rack again', 'rehaz el triángulo'))}
        ${key(keyLabel('E'), L('posa la stecca', 'put the cue down', 'deja el taco'))}`;
  }

  show(on: boolean) {
    this.root.classList.toggle('hidden', !on);
    if (!on) return;
    this.left = 0;
    const ticks = '<i></i>'.repeat(20);
    this.root.innerHTML = `
      <div class="slate">
        <h3>${L('PIRAMIDE', 'PYRAMID', 'PIRÁMIDE')}</h3>
        <ol></ol>
        <p></p>
      </div>
      <div class="say"><b></b><small></small></div>
      <div class="shot">
        <div class="spin"><i></i></div>
        <div class="force">
          <span>${L('FORZA', 'POWER', 'FUERZA')}<b></b></span>
          <div class="bar">${ticks}</div>
        </div>
      </div>
      <ul class="keys">${this.keys()}</ul>`;
  }

  score(rows: Row[], shots: number) {
    this.$('.slate ol').replaceChildren(
      ...rows.map(({ name, n, on }) => {
        const li = document.createElement('li');
        li.classList.toggle('on', on);
        const who = document.createElement('span');
        who.textContent = name;
        const pips = document.createElement('div');
        for (let i = 0; i < BILLIARD_WIN; i++) {
          const pip = document.createElement('i');
          pip.classList.toggle('in', i < n);
          pips.append(pip);
        }
        const total = document.createElement('b');
        total.textContent = String(n);
        li.append(who, pips, total);
        return li;
      }),
    );
    this.$('.slate p').textContent = L(
      `si vince a ${BILLIARD_WIN} · tiri ${shots}`,
      `first to ${BILLIARD_WIN} · shots ${shots}`,
      `gana quien llega a ${BILLIARD_WIN} · tiros ${shots}`,
    );
  }

  /** una scritta grande in mezzo, che poi se ne va */
  say(text: string, { small = '', kind, secs = 2.4 }: Say = {}) {
    const box = this.$('.say');
    box.className = `say on ${kind ?? ''}`;
    this.$('.say b').textContent = text;
    this.$('.say small').textContent = padWords(small);
    this.left = secs;
  }

  /** via la scritta che c'è */
  hush() {
    this.left = 0;
    this.$('.say').classList.remove('on');
  }

  update(dt: number, o: { mine: boolean; power: number | null; side: number; top: number }) {
    if (this.left > 0 && (this.left -= dt) <= 0) this.$('.say').classList.remove('on');
    this.$('.shot').classList.toggle('off', !o.mine);
    this.$('.force').classList.toggle('on', o.power !== null);
    const k = o.power ?? 0;
    this.$('.force b').textContent = `${Math.round(k * 100)}%`;
    const ticks = this.$('.bar').children;
    for (let i = 0; i < ticks.length; i++)
      ticks[i]!.classList.toggle('in', k > 0 && i < Math.ceil(k * ticks.length));
    const dot = this.$('.spin i');
    dot.style.left = `${50 + o.side * 34}%`;
    dot.style.top = `${50 - o.top * 34}%`;
  }
}
