import { ART_INKS, ART_SIZE, L, packArt, unpackArt } from '@game/shared';

// Il foglio dove si disegna sul fianco del furgone, dentro il pannello dell'officina (workshop.ts). Ogni pennellata si vede
// subito sul furgone lì accanto, ma solo per chi disegna: agli altri arriva quando si preme DIPINGI.

type Tool = 'pennello' | 'gomma' | 'secchio' | 'scritta';
const TOOLS: [Tool, () => string][] = [
  ['pennello', () => L('PENNELLO', 'BRUSH', 'PINCEL')],
  ['gomma', () => L('GOMMA', 'RUBBER', 'GOMA')],
  ['secchio', () => L('SECCHIO', 'FILL', 'CUBO')],
  ['scritta', () => L('SCRITTA', 'TEXT', 'TEXTO')],
];
/** le tre misure: quanti quadretti è largo il pennello, quanto è alta la scritta */
const BRUSH = [1, 3, 6];
const LETTERS = [11, 17, 26];
/** quanti passi si possono annullare */
const UNDOS = 40;
/** quanti pixel dello schermo per quadretto, sul foglio */
const ZOOM = 6;
/** un quadretto di scritta c'è se la lettera lo copre almeno così (0–255) */
const COVER = 105;

const css = (i: number) => `rgb(${ART_INKS[i]!.map((c) => Math.round(c * 255)).join(' ')})`;

export class VanArtSheet {
  readonly el = document.createElement('div');
  private readonly canvas = document.createElement('canvas');
  private readonly bar = document.createElement('div');
  private readonly text = document.createElement('input');
  private cells: Uint8Array = new Uint8Array(ART_SIZE * ART_SIZE);
  /** quello salvato con la banda */
  private saved = '';
  private past: Uint8Array[] = [];
  private tool: Tool = 'pennello';
  private ink = 4;
  private size = 1;
  private body = 'gray';
  /** dov'è il pennello mentre si tira la riga, e dove sta il mouse */
  private last: [number, number] | null = null;
  private over: [number, number] | null = null;

  /** `show`: fa vedere il disegno sul furgone, solo qui */
  constructor(private readonly show: (art: string) => void) {
    this.el.className = 'fianco';
    this.bar.className = 'attrezzi';
    this.canvas.width = this.canvas.height = ART_SIZE * ZOOM;
    this.text.maxLength = 18;
    this.text.type = 'text';
    this.text.autocomplete = 'off';
    // mentre si scrive, A, D ed E sono lettere: il pannello non le deve sentire
    for (const ev of ['keydown', 'keyup'] as const)
      this.text.addEventListener(ev, (e) => {
        if (e.code !== 'Escape') e.stopPropagation();
      });
    this.text.addEventListener('input', () => this.draw());
    this.bar.addEventListener('click', (e) => this.onBar(e));
    this.el.append(this.canvas, this.bar, this.text);

    const { canvas } = this;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      // il puntatore del controller non è un mouse vero: non si può catturare, e tiene lui il punto
      if (e.isTrusted) canvas.setPointerCapture(e.pointerId);
      this.press(this.at(e), e.button === 2);
    });
    canvas.addEventListener('pointermove', (e) => {
      this.over = this.at(e);
      if (this.last) this.stroke(this.over);
      this.draw();
    });
    const up = () => {
      if (this.last) this.show(packArt(this.cells));
      this.last = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => {
      this.over = null;
      this.draw();
    });
  }

  get art() {
    return packArt(this.cells);
  }
  get dirty() {
    return this.art !== this.saved;
  }

  /** il foglio si apre, o la banda ha un disegno nuovo: quello che si stava facendo resta, anche dopo aver chiuso */
  load(art: string, body: string) {
    this.body = body;
    const mine = this.dirty;
    this.saved = art;
    if (!mine) this.cells = unpackArt(art);
    if (!mine) this.past = [];
    this.render();
    this.show(this.art);
  }

  private at(e: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    const k = (v: number, from: number, size: number) => Math.floor(((v - from) / size) * ART_SIZE);
    return [k(e.clientX, r.left, r.width), k(e.clientY, r.top, r.height)];
  }

  private remember() {
    this.past.push(this.cells.slice());
    if (this.past.length > UNDOS) this.past.shift();
  }

  private erasing = false;
  private press(p: [number, number], erase: boolean) {
    this.erasing = erase || this.tool === 'gomma';
    if (this.tool === 'scritta' && !erase) {
      const word = this.word(p);
      if (!word.length) return void this.text.focus();
      this.remember();
      for (const i of word) this.cells[i] = this.ink;
    } else if (this.tool === 'secchio' && !erase) {
      this.remember();
      this.fill(p);
    } else {
      this.remember();
      this.last = p;
      this.stroke(p);
      return this.draw();
    }
    this.draw();
    this.show(packArt(this.cells));
  }

  /** la pennellata fino a qui, senza buchi anche se la mano corre */
  private stroke(to: [number, number]) {
    const [x0, y0] = this.last!;
    const steps = Math.max(1, Math.abs(to[0] - x0), Math.abs(to[1] - y0));
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      for (const c of this.dab([
        Math.round(x0 + (to[0] - x0) * k),
        Math.round(y0 + (to[1] - y0) * k),
      ]))
        this.cells[c] = this.erasing ? 0 : this.ink;
    }
    this.last = to;
  }

  /** i quadretti sotto il pennello: tondo, quando è grosso */
  private dab([x, y]: [number, number]) {
    const d = BRUSH[this.size]!;
    const out: number[] = [];
    const from = -Math.floor((d - 1) / 2);
    const mid = from + (d - 1) / 2;
    for (let j = 0; j < d; j++)
      for (let i = 0; i < d; i++) {
        const [cx, cy] = [x + from + i, y + from + j];
        if (d > 3 && Math.hypot(from + i - mid, from + j - mid) > d / 2) continue;
        if (cx >= 0 && cy >= 0 && cx < ART_SIZE && cy < ART_SIZE) out.push(cy * ART_SIZE + cx);
      }
    return out;
  }

  private fill([x, y]: [number, number]) {
    if (x < 0 || y < 0 || x >= ART_SIZE || y >= ART_SIZE) return;
    const { cells, ink } = this;
    const was = cells[y * ART_SIZE + x]!;
    if (was === ink) return;
    const todo = [y * ART_SIZE + x];
    while (todo.length) {
      const i = todo.pop()!;
      if (cells[i] !== was) continue;
      cells[i] = ink;
      const cx = i % ART_SIZE;
      if (cx > 0) todo.push(i - 1);
      if (cx < ART_SIZE - 1) todo.push(i + 1);
      if (i >= ART_SIZE) todo.push(i - ART_SIZE);
      if (i < cells.length - ART_SIZE) todo.push(i + ART_SIZE);
    }
  }

  /** i quadretti della scritta, col centro sotto il mouse */
  private word([x, y]: [number, number]) {
    const text = this.text.value.trim();
    if (!text) return [];
    const c = document.createElement('canvas');
    c.width = c.height = ART_SIZE;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.font = `700 ${LETTERS[this.size]}px 'Arial Narrow', Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // se non ci sta si stringe: la scritta va sempre da un bordo all'altro al massimo
    g.fillText(text, x + 0.5, y + 1, ART_SIZE - 2);
    const { data } = g.getImageData(0, 0, ART_SIZE, ART_SIZE);
    const out: number[] = [];
    for (let i = 0; i < ART_SIZE * ART_SIZE; i++) if (data[i * 4 + 3]! > COVER) out.push(i);
    return out;
  }

  private onBar(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    e.stopPropagation();
    const { tool, ink, size, act } = b.dataset;
    if (tool) this.tool = tool as Tool;
    if (ink) {
      this.ink = Number(ink);
      if (this.tool === 'gomma') this.tool = 'pennello';
    }
    if (size) this.size = Number(size);
    if (act === 'indietro' && this.past.length) this.cells = this.past.pop()!;
    if (act === 'pulisci' && this.cells.some((c) => c)) {
      this.remember();
      this.cells = new Uint8Array(ART_SIZE * ART_SIZE);
    }
    this.render();
    if (act) this.show(this.art);
    if (tool === 'scritta') this.text.focus();
  }

  private render() {
    const on = (yes: boolean) => (yes ? ' class="on"' : '');
    const tools = TOOLS.map(
      ([id, name]) => `<button data-tool="${id}"${on(id === this.tool)}>${name()}</button>`,
    ).join('');
    const inks = ART_INKS.map((_, i) =>
      i
        ? `<button data-ink="${i}"${on(i === this.ink && this.tool !== 'gomma')} style="background:${css(i)}"></button>`
        : '',
    ).join('');
    const sizes = [6, 11, 17]
      .map(
        (d, i) =>
          `<button data-size="${i}"${on(i === this.size)}><i style="width:${d}px;height:${d}px"></i></button>`,
      )
      .join('');
    this.bar.innerHTML =
      `<div class="tipi">${tools}</div><div class="colori">${inks}</div>` +
      `<div class="misure">${sizes}<button data-act="indietro">${L('ANNULLA', 'UNDO', 'DESHACER')}</button>` +
      `<button data-act="pulisci">${L('PULISCI TUTTO', 'CLEAR ALL', 'BORRAR TODO')}</button></div>`;
    this.text.placeholder = L(
      'Scrivi qui, poi clicca sul foglio',
      'Type here, then click on the sheet',
      'Escribe aquí y haz clic en la hoja',
    );
    this.text.classList.toggle('hidden', this.tool !== 'scritta');
    this.draw();
  }

  private draw() {
    const g = this.canvas.getContext('2d')!;
    const px = ART_SIZE * ZOOM;
    g.fillStyle = this.body;
    g.fillRect(0, 0, px, px);
    const dot = (i: number, color: string) => {
      g.fillStyle = color;
      g.fillRect((i % ART_SIZE) * ZOOM, Math.floor(i / ART_SIZE) * ZOOM, ZOOM, ZOOM);
    };
    this.cells.forEach((c, i) => c && dot(i, css(c)));
    // la quadrettatura, larga: aiuta a centrare
    g.fillStyle = 'rgb(0 0 0 / 0.14)';
    for (let i = 8; i < ART_SIZE; i += 8) {
      const w = i === ART_SIZE / 2 ? 2 : 1;
      g.fillRect(i * ZOOM, 0, w, px);
      g.fillRect(0, i * ZOOM, px, w);
    }
    // cosa verrebbe, cliccando qui
    if (!this.over || this.last || this.tool === 'secchio') return;
    g.globalAlpha = 0.6;
    const word = this.tool === 'scritta';
    for (const i of word ? this.word(this.over) : this.dab(this.over))
      dot(i, this.tool === 'gomma' ? this.body : css(this.ink));
    g.globalAlpha = 1;
  }
}
