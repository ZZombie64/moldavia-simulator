import { L } from '@game/shared';
import { settings } from './settings';

// Il controller (Gamepad API del browser, niente librerie). Ogni fotogramma main.ts chiama `poll`:
// i tasti diventano gli stessi eventi della tastiera e del mouse (così il resto del gioco non sa niente
// del controller), le levette e i grilletti restano numeri che leggono il giocatore (camminare,
// guardare) e la macchina (gas, freno, sterzo). Tasti scelti: docs/design.md, «Controller».
// Layout «standard» del browser: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 Back, 9 Start,
// 10 levetta sinistra premuta, 11 destra premuta, 12–15 croce su, giù, sinistra, destra.

/** i passi nei menu, da tastiera o da controller (ui/menuNav.ts li esegue) */
export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'prev' | 'next';

/** un grilletto conta come premuto da qui */
const TRIGGER = 0.35;

const A = 0,
  B = 1,
  X = 2,
  Y = 3,
  LB = 4,
  RB = 5,
  LT = 6,
  RT = 7,
  BACK = 8,
  START = 9,
  L3 = 10,
  R3 = 11,
  UP = 12,
  DOWN = 13,
  LEFT = 14,
  RIGHT = 15;

/** il clic sinistro del mouse: spara, lancia */
const CLICK = 'click';
/** il clic destro: mira, durante il colpo in banca */
const AIM = 'aim';
/** a piedi: tasto del controller → tasto della tastiera (o il clic) */
const ON_FOOT: Record<number, string> = {
  [A]: 'Space', // salta
  [B]: 'ControlLeft', // accucciati: un colpetto e ci resti, oppure tienilo, come CTRL
  [X]: 'KeyE', // prendi, usa (tenuto: scassina, apre, disarma); con la 9mm e niente davanti ricarica
  [Y]: 'Tab', // inventario
  [LB]: 'KeyR', // il Forte solleva, posa; nel colpo ricarica
  [RB]: 'KeyQ', // tira fuori l'arma
  [LT]: 'KeyG', // posa ciò che hai in mano; con la 9mm mira
  [RT]: CLICK, // spara, lancia
  [BACK]: 'KeyM', // mappa
  [START]: 'Escape', // pausa
  [R3]: 'KeyF',
  [UP]: 'KeyF', // torcia
  [LEFT]: 'KeyZ', // buttati a terra
  [RIGHT]: 'KeyC', // nel colpo: un fischio alle guardie
};
/** in macchina: gas, freno e sterzo sono analogici e non passano da qui */
const IN_CAR: Record<number, string> = {
  [A]: 'Space', // freno a mano
  [B]: 'KeyH', // clacson
  [X]: 'KeyE', // scendi: lo stesso con cui si sale
  [Y]: 'KeyV', // visuale
  [LB]: 'KeyZ', // marcia giù
  [RB]: 'KeyX', // marcia su
  [BACK]: 'KeyM',
  [START]: 'Escape',
  [L3]: 'KeyR', // raddrizza
  [UP]: 'KeyL', // fari: a piedi lì c'è la torcia
  [LEFT]: 'KeyF', // finestrino, tenuto
  [RIGHT]: 'KeyT', // radio
};
/** quello che si fa dalla ruota (croce giù, in tutti e due i modi) */
const ON_WHEEL = new Set([
  ...['KeyB', 'KeyY', 'KeyK', 'KeyJ'],
  ...['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'],
]);

/** nei menu */
const IN_MENU: [number, Nav][] = [
  [UP, 'up'],
  [DOWN, 'down'],
  [LEFT, 'left'],
  [RIGHT, 'right'],
  [A, 'ok'],
  [B, 'back'],
  [LB, 'prev'],
  [RB, 'next'],
];

/** cosa c'è scritto sui pulsanti (nomi Xbox) */
const NAMES: Record<number, string> = {
  [A]: 'A',
  [B]: 'B',
  [X]: 'X',
  [Y]: 'Y',
  [LB]: 'LB',
  [RB]: 'RB',
  [LT]: 'LT',
  [RT]: 'RT',
  [BACK]: 'BACK',
  [START]: 'START',
  [L3]: 'L3',
  [R3]: 'R3',
  [UP]: '▲',
  [DOWN]: '▼',
  [LEFT]: '◀',
  [RIGHT]: '▶',
};

/** Gli eventi finti mandati dal controller: chi vuole il mouse catturato li lascia passare lo stesso. */
const fake = new WeakSet<Event>();
export const fromPad = (e: Event) => fake.has(e);

/** curve: sopra 1 la levetta è dolce vicino al centro (si mira) e svelta in fondo */
const stick = (x: number, y: number, curve = 1) => {
  const m = Math.hypot(x, y);
  const dead = settings.deadzone;
  if (m < dead) return { x: 0, y: 0 };
  // fuori dalla zona morta si riparte da zero, fino a 1
  const k = Math.min(1, (m - dead) / (1 - dead)) ** curve / m;
  return { x: x * k, y: y * k };
};

/** un grilletto appena sfiorato non conta; da lì in poi sale da zero, senza scatti */
const pull = (v: number) => Math.max(0, (v - 0.06) / 0.94);

export interface PadView {
  /** levetta sinistra: x a destra, y in giù (avanti è y < 0) */
  move: { x: number; y: number };
  /** levetta destra */
  look: { x: number; y: number };
  /** la levetta sinistra come volante: solo da lato, dolce vicino al centro; a destra è > 0 */
  steer: number;
  /** grilletti, da 0 a 1: in macchina gas (RT) e freno (LT) */
  gas: number;
  brake: number;
  /** si sta usando il controller, e non la tastiera o il mouse: lo dicono anche le scritte dei tasti */
  active: boolean;
}

/** Quello che il controller dice in questo fotogramma (tutto a zero se non c'è). */
export const pad: PadView = {
  move: { x: 0, y: 0 },
  look: { x: 0, y: 0 },
  steer: 0,
  gas: 0,
  brake: 0,
  active: false,
};

/** i tasti finti ancora giù: vanno rilasciati quando si cambia modo o si stacca il controller */
const down = new Set<string>();
let was: boolean[] = [];
let mode: 'foot' | 'car' = 'foot';
/** i pulsanti di adesso: quelli del modo, più quelli che valgono solo qui (P di giorno, sparare dal finestrino) */
let layout: Record<number, string> = ON_FOOT;
/** dove finiscono i pulsanti: al gioco, a un menu, al puntatore */
let place: 'play' | 'menu' | 'point' = 'play';
/** premuti prima di cambiare posto e non ancora lasciati: chiudere un menu con B non deve far accucciare */
let stale: boolean[] = [];
/** di corsa finché la levetta non torna in mezzo o non la si preme ancora (come SHIFT tenuto) */
let sprint = false;
/** il grilletto sinistro premuto adesso serve a mirare, non a posare: si decide quando lo si preme */
let aimPull = false;
/** e X a ricaricare, non a prendere */
let reloadPull = false;

export interface WheelItem {
  name: string;
  /** il tasto della tastiera che fa la stessa cosa */
  key: string;
}
export interface WheelView {
  items: WheelItem[];
  /** quella scelta, -1 = nessuna */
  at: number;
  /** aperta con un colpetto: resta lì, si sceglie con A */
  stay: boolean;
  hint: string;
}
let wheel: (WheelView & { since: number }) | null = null;
/** croce giù lasciata prima di così (ms) è un colpetto */
const TAP = 300;

function send(code: string, on: boolean) {
  if (on === down.has(code)) return;
  if (on) down.add(code);
  else down.delete(code);
  const e =
    code === CLICK || code === AIM
      ? new MouseEvent(on ? 'mousedown' : 'mouseup', {
          button: code === AIM ? 2 : 0,
          bubbles: true,
        })
      : new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true });
  fake.add(e);
  dispatchEvent(e);
}

/** aperto un menu, sotto non si guida e non si cammina */
function idle() {
  pad.move = pad.look = { x: 0, y: 0 };
  pad.steer = pad.gas = pad.brake = 0;
}

function releaseAll() {
  for (const code of [...down]) send(code, false);
  sprint = false;
  wheel = null;
}

/** La ruota per un fotogramma; dà il tasto scelto, quando si sceglie. La gira la levetta destra: la sinistra cammina. */
function turnWheel(pressed: (i: number) => boolean, now: boolean[], items?: () => WheelItem[]) {
  const t = performance.now();
  if (!wheel) {
    const list = pressed(DOWN) && !stale[DOWN] ? (items?.() ?? []) : [];
    if (list.length)
      wheel = {
        items: list,
        at: -1,
        stay: false,
        since: t,
        hint: L(
          '◐ R sceglie, poi lascia ▼',
          '◐ R picks, then let go of ▼',
          '◐ R elige, y suelta ▼',
        ),
      };
    return null;
  }
  const { x, y } = pad.look;
  const n = wheel.items.length;
  if (Math.hypot(x, y) > 0.3)
    wheel.at = (Math.round((Math.atan2(x, -y) / (Math.PI * 2)) * n) + n) % n;
  // la testa intanto sta ferma, e i pulsanti che servono qui non saltano e non accucciano
  pad.look = { x: 0, y: 0 };
  for (const i of wheel.stay ? [A, B, START] : [B, START]) if (now[i]) stale[i] = true;
  if (pressed(B) || pressed(START)) wheel = null;
  else if (wheel.stay ? pressed(A) || pressed(DOWN) : !now[DOWN]) {
    if (!wheel.stay && wheel.at < 0 && t - wheel.since < TAP) {
      wheel.stay = true;
      wheel.hint = L(
        '◐ R sceglie · A fa · B chiude',
        '◐ R picks · A does it · B closes',
        '◐ R elige · A hace · B cierra',
      );
      return null;
    }
    const key = wheel.items[wheel.at]?.key ?? null;
    wheel = null;
    return key;
  }
  return null;
}

/**
 * Il pulsante che fa quello che fa un tasto (`KeyE`, `Space`, 'click', 'MouseMove'), in questo momento del gioco;
 * null se dal controller non si può. `on`: a piedi o in macchina, se la scritta non parla di adesso.
 */
export function padButton(code: string, on = mode): string | null {
  const map = on === mode ? layout : on === 'car' ? IN_CAR : ON_FOOT;
  if (code === 'MouseMove') return '◐ R';
  if (code === 'ShiftLeft') return on === 'car' ? 'RB' : 'L3';
  if (on === 'car' && code === 'KeyW') return 'RT';
  if (on === 'car' && code === 'KeyS') return 'LT';
  if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(code)) return '◐ L';
  if (ON_WHEEL.has(code)) return NAMES[DOWN]!;
  // dal fondo: per la torcia la croce si capisce meglio di R3
  const i = Object.keys(map)
    .reverse()
    .find((k) => map[+k] === code);
  return i === undefined ? null : NAMES[+i]!;
}

/** dal controller alla tastiera e viceversa: le scritte coi tasti si rifanno (evento 'padchange') */
function use(on: boolean) {
  if (pad.active === on) return;
  pad.active = on;
  document.body.classList.toggle('pad', on);
  dispatchEvent(new Event('padchange'));
}
if (typeof addEventListener === 'function') {
  // solo quelli veri: i tasti finti del controller non contano
  for (const t of ['keydown', 'mousedown'] as const)
    addEventListener(t, (e) => e.isTrusted && use(false), true);
  for (const t of ['gamepadconnected', 'gamepaddisconnected'] as const)
    addEventListener(t, () => dispatchEvent(new Event('padchange')));
}

export interface RawPad {
  /** quanto è premuto ogni pulsante, 0..1, nell'ordine «standard» */
  b: number[];
  axes: number[];
}
/**
 * Un controller nell'ordine «standard», anche quando il browser non lo riconosce: su Linux (Steam Deck) può arrivare
 * così come esce dal sistema, coi grilletti e la croce fra gli assi delle levette. null = non è un controller.
 */
export function readPad(g: Pick<Gamepad, 'mapping' | 'buttons' | 'axes'>): RawPad | null {
  const v = (i: number) => {
    const b = g.buttons[i];
    return b ? Math.max(b.value, b.pressed ? 1 : 0) : 0;
  };
  const a = (i: number) => g.axes[i] ?? 0;
  if (g.mapping === 'standard' || (g.axes.length === 4 && g.buttons.length >= 16))
    return { b: g.buttons.map((_, i) => v(i)), axes: [a(0), a(1), a(2), a(3)] };
  if (g.axes.length !== 8 || g.buttons.length < 11) return null;
  // A B X Y LB RB Back Start (Xbox) L3 R3; assi: levetta, LT, levetta, RT, croce. Un grilletto mai toccato dice 0
  const trigger = (i: number) => (a(i) === 0 ? 0 : (a(i) + 1) / 2);
  const on = (yes: boolean) => (yes ? 1 : 0);
  return {
    b: [
      ...[0, 1, 2, 3, 4, 5].map(v),
      trigger(2),
      trigger(5),
      ...[6, 7, 9, 10].map(v),
      on(a(7) < -0.5),
      on(a(7) > 0.5),
      on(a(6) < -0.5),
      on(a(6) > 0.5),
    ],
    axes: [a(0), a(1), a(3), a(4)],
  };
}

/** quello in uso (indice del browser): se ce n'è più d'uno vale l'ultimo toccato */
let current = -1;
const moved = (r: RawPad) => r.b.some((x) => x > TRIGGER) || r.axes.some((x) => Math.abs(x) > 0.5);

function firstPad(): RawPad | null {
  let list: (Gamepad | null)[] = [];
  try {
    // dentro un iframe che non lo permette il browser dice di no: allora niente controller
    list = navigator.getGamepads?.() ?? [];
  } catch {
    return null;
  }
  const seen = new Map<number, RawPad>();
  for (const g of list) {
    const r = g?.connected ? readPad(g) : null;
    if (g && r) seen.set(g.index, r);
  }
  // lo Steam Deck può mostrarne due, il suo e quello virtuale di Steam, e uno resta muto
  const mine = seen.get(current);
  if (mine && moved(mine)) return mine;
  const other = [...seen].find(([, r]) => moved(r)) ?? (mine ? undefined : [...seen][0]);
  if (!other) return mine ?? null;
  current = other[0];
  return other[1];
}

/** Il controller che vede il browser, per la schermata dei comandi; `ok` falso: lo vede ma non si sa leggere. */
export function padSeen(): { name: string; ok: boolean } | null {
  try {
    const list = [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g?.connected);
    const g = list.find(readPad) ?? list[0];
    return g ? { name: g.id.replace(/\s*\(.*$/, ''), ok: !!readPad(g) } : null;
  } catch {
    return null;
  }
}

/** la levetta sinistra nei menu: un passo, e tenendola giù si ripete */
let stickNav: Nav | null = null;
let stickAt = 0;
function menuStick(navigate: (n: Nav) => void) {
  const { x, y } = pad.move;
  let n: Nav | null = null;
  if (Math.max(Math.abs(x), Math.abs(y)) > 0.5)
    n = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
  const t = performance.now();
  if (n && (n !== stickNav || t > stickAt)) {
    stickAt = t + (n === stickNav ? 130 : 400);
    navigate(n);
  }
  stickNav = n;
}

/** quello che il puntatore (ui/padCursor.ts) legge a ogni fotogramma */
export interface CursorPad {
  /** dove va, da -1 a 1 */
  x: number;
  y: number;
  /** la rotellina, dalla levetta destra: in giù è > 0 */
  scroll: number;
  /** il tasto sinistro del mouse */
  down: boolean;
}

/**
 * Legge il controller e manda i tasti. `inCar`: si sta in macchina (cambiano i tasti); `inMenu`: si è
 * in un menu, dove croce, A e B muovono, scelgono e tornano indietro e Start rientra nel gioco.
 */
export function pollPad(opts: {
  inCar: boolean;
  /** con la 9mm in mano, LT mira */
  canAim?: () => boolean;
  /** e X ricarica: davanti non c'è niente da prendere o da usare */
  canReload?: () => boolean;
  /** cosa c'è nella ruota adesso */
  wheel?: () => WheelItem[];
  /** a ogni fotogramma; null = chiusa */
  drawWheel?: (w: WheelView | null) => void;
  inMenu: () => boolean;
  /** è giorno: ▶ fa «sono pronto» (P) al posto del fischio del colpo */
  day?: boolean;
  /** passeggero che adesso può sparare dal finestrino */
  window?: () => boolean;
  /** c'è davanti qualcosa da usare col mouse (lavagna, negozi, borse): la levetta muove un puntatore */
  pointing?: () => boolean;
  /** a ogni fotogramma; null = niente puntatore */
  point?: (c: CursorPad | null) => void;
  /** B o Start col puntatore: chiude quello che c'è aperto */
  close?: () => void;
  navigate: (n: Nav) => void;
  resume: () => void;
}) {
  const g = firstPad();
  if (!g) {
    releaseAll();
    opts.point?.(null);
    opts.drawWheel?.(null);
    use(false);
    current = -1;
    idle();
    was = [];
    return;
  }
  const now = g.b.map((v) => v > TRIGGER);
  const pressed = (i: number) => !!now[i] && !was[i];
  pad.move = stick(g.axes[0] ?? 0, g.axes[1] ?? 0);
  pad.look = stick(g.axes[2] ?? 0, g.axes[3] ?? 0, 1.7);
  pad.steer = stick(g.axes[0] ?? 0, 0, 1.5).x;
  pad.gas = pull(g.b[RT] ?? 0);
  pad.brake = pull(g.b[LT] ?? 0);
  if (now.some(Boolean) || pad.move.x || pad.move.y || pad.look.x || pad.look.y) use(true);

  const to = opts.inMenu() ? 'menu' : opts.pointing?.() ? 'point' : 'play';
  if (to !== place) {
    releaseAll();
    place = to;
    stale = [...now];
  }
  stale = stale.map((s, i) => s && !!now[i]);
  const held = (i: number) => !!now[i] && !stale[i];
  if (to !== 'point') opts.point?.(null);
  if (to !== 'play') opts.drawWheel?.(null);

  if (to === 'menu') {
    // qui niente tasti al gioco
    menuStick(opts.navigate);
    idle();
    if (pressed(START)) opts.resume();
    else for (const [i, n] of IN_MENU) if (pressed(i)) opts.navigate(n);
    was = now;
    return;
  }
  if (to === 'point') {
    // la croce lo sposta piano, per i bottoni piccoli
    const step = (plus: number, minus: number) => (+held(plus) - +held(minus)) * 0.3;
    opts.point?.({
      x: pad.move.x + step(RIGHT, LEFT),
      y: pad.move.y + step(DOWN, UP),
      scroll: pad.look.y,
      down: held(A),
    });
    // le levette non devono guidare né girare la testa, sotto
    idle();
    // X gira la roba nelle borse; LB e RB girano il manichino e i mezzi in mostra
    send('KeyR', held(X));
    send('KeyA', held(LB));
    send('KeyD', held(RB));
    if (pressed(B) || pressed(START)) opts.close?.();
    was = now;
    return;
  }
  const want = opts.inCar ? 'car' : 'foot';
  if (want !== mode) {
    releaseAll();
    mode = want;
    // X sale e scende: tenuto, non deve fare tutte e due le cose
    stale = [...now];
  }
  const before = layout;
  if (mode === 'car') layout = opts.window?.() ? { ...IN_CAR, [RB]: 'KeyQ', [RT]: CLICK } : IN_CAR;
  else layout = opts.day ? { ...ON_FOOT, [RIGHT]: 'KeyP' } : ON_FOOT;
  const chosen = turnWheel(pressed, now, opts.wheel);
  opts.drawWheel?.(wheel);
  // un pulsante tenuto giù mentre cambia significato vale dalla prossima volta
  now.forEach((on, k) => on && was[k] && before[k] !== layout[k] && (stale[k] = true));
  // più tasti possono fare la stessa cosa (Back e croce su: mappa): giù se ce n'è almeno uno
  const codes = new Map<string, boolean>();
  // quelli che la disposizione nuova non ha più si lasciano
  for (const code of down) if (code !== 'ShiftLeft') codes.set(code, false);
  for (const [k, code] of Object.entries(layout)) codes.set(code, !!codes.get(code) || held(+k));
  if (mode === 'foot') {
    if (pressed(LT)) aimPull = !!opts.canAim?.();
    codes.set(AIM, aimPull && held(LT));
    if (aimPull) codes.set('KeyG', false);
    if (pressed(X)) reloadPull = !!opts.canReload?.();
    if (reloadPull && held(X)) {
      codes.set('KeyE', false);
      codes.set('KeyR', true);
    }
  }
  for (const [code, on] of codes) send(code, on);
  // al fotogramma dopo si lascia da solo: non è nella disposizione
  if (chosen) send(chosen, true);
  if (mode === 'foot') {
    if (pressed(L3)) sprint = !sprint;
    if (!pad.move.x && !pad.move.y) sprint = false;
    send('ShiftLeft', sprint);
  }
  was = now;
}
