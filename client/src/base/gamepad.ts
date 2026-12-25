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
  [X]: 'KeyG', // posa ciò che hai in mano
  [Y]: 'Tab', // inventario
  [LB]: 'KeyR', // il Forte solleva, lancia, posa
  [RB]: 'KeyQ', // l'Armato tira fuori l'arma
  [LT]: 'KeyE', // prendi, usa (tenuto: scassina, apre, disarma)
  [RT]: CLICK, // spara, lancia
  [BACK]: 'KeyM', // mappa
  [START]: 'Escape', // pausa
  [R3]: 'KeyF', // torcia
  [UP]: 'KeyM',
  [DOWN]: 'KeyB', // sigaretta
  [LEFT]: 'KeyZ', // buttati a terra
  [RIGHT]: 'KeyC', // nel colpo: un fischio alle guardie
};
/** in macchina: gas, freno e sterzo sono analogici e non passano da qui */
const IN_CAR: Record<number, string> = {
  [A]: 'Space', // freno a mano
  [B]: 'KeyH', // clacson
  [X]: 'KeyE', // scendi
  [Y]: 'KeyY', // una canzone (posti davanti)
  [LB]: 'KeyZ', // marcia giù
  [RB]: 'KeyX', // marcia su
  [BACK]: 'KeyM',
  [START]: 'Escape',
  [L3]: 'KeyR', // raddrizza
  [R3]: 'KeyF', // finestrino
  [UP]: 'KeyK', // sospensioni dell'auto della fuga: più alta, e da tutta alta torna bassa
  [DOWN]: 'KeyB',
  [LEFT]: 'KeyV', // visuale
  [RIGHT]: 'KeyT', // radio
};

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

/** Gli eventi finti mandati dal controller: chi vuole il mouse catturato li lascia passare lo stesso. */
const fake = new WeakSet<Event>();
export const fromPad = (e: Event) => fake.has(e);

const stick = (x: number, y: number) => {
  const m = Math.hypot(x, y);
  const dead = settings.deadzone;
  if (m < dead) return { x: 0, y: 0 };
  // fuori dalla zona morta si riparte da zero, fino a 1
  const k = Math.min(1, (m - dead) / (1 - dead)) / m;
  return { x: x * k, y: y * k };
};

export interface PadView {
  /** levetta sinistra: x a destra, y in giù (avanti è y < 0) */
  move: { x: number; y: number };
  /** levetta destra */
  look: { x: number; y: number };
  /** grilletti, da 0 a 1: in macchina gas (RT) e freno (LT) */
  gas: number;
  brake: number;
  /** c'è un controller e lo si sta usando */
  active: boolean;
}

/** Quello che il controller dice in questo fotogramma (tutto a zero se non c'è). */
export const pad: PadView = {
  move: { x: 0, y: 0 },
  look: { x: 0, y: 0 },
  gas: 0,
  brake: 0,
  active: false,
};

/** i tasti finti ancora giù: vanno rilasciati quando si cambia modo o si stacca il controller */
const down = new Set<string>();
let was: boolean[] = [];
let mode: 'foot' | 'car' = 'foot';
/** di corsa finché la levetta non torna in mezzo (levetta sinistra premuta, come SHIFT tenuto) */
let sprint = false;
/** il grilletto sinistro premuto adesso serve a mirare, non a prendere: si decide quando lo si preme */
let aimPull = false;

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

function releaseAll() {
  for (const code of [...down]) send(code, false);
  sprint = false;
}

function firstPad(): Gamepad | null {
  let list: (Gamepad | null)[] = [];
  try {
    // dentro un iframe che non lo permette il browser dice di no: allora niente controller
    list = navigator.getGamepads?.() ?? [];
  } catch {
    return null;
  }
  return list.find((g) => g?.connected && g.mapping === 'standard') ?? null;
}

/**
 * Legge il controller e manda i tasti. `inCar`: si sta in macchina (cambiano i tasti); `inMenu`: si è
 * in un menu, dove croce, A e B muovono, scelgono e tornano indietro e Start rientra nel gioco.
 */
export function pollPad(opts: {
  inCar: boolean;
  /** con la 9mm in mano e niente da prendere davanti, LT mira */
  canAim?: () => boolean;
  inMenu: () => boolean;
  navigate: (n: Nav) => void;
  resume: () => void;
}) {
  const g = firstPad();
  if (!g) {
    if (pad.active) releaseAll();
    pad.active = false;
    pad.move = pad.look = { x: 0, y: 0 };
    pad.gas = pad.brake = 0;
    was = [];
    return;
  }
  const now = g.buttons.map((b, i) => (i === LT || i === RT ? b.value > TRIGGER : b.pressed));
  const pressed = (i: number) => !!now[i] && !was[i];
  pad.move = stick(g.axes[0] ?? 0, g.axes[1] ?? 0);
  pad.look = stick(g.axes[2] ?? 0, g.axes[3] ?? 0);
  pad.gas = g.buttons[RT]?.value ?? 0;
  pad.brake = g.buttons[LT]?.value ?? 0;
  pad.active ||= now.some(Boolean) || !!(pad.move.x || pad.move.y || pad.look.x || pad.look.y);

  if (opts.inMenu()) {
    // qui niente tasti al gioco
    if (pressed(START)) opts.resume();
    else for (const [i, n] of IN_MENU) if (pressed(i)) opts.navigate(n);
    was = now;
    return;
  }
  const want = opts.inCar ? 'car' : 'foot';
  if (want !== mode) {
    releaseAll();
    mode = want;
  }
  const map = mode === 'car' ? IN_CAR : ON_FOOT;
  // più tasti possono fare la stessa cosa (Back e croce su: mappa): giù se ce n'è almeno uno
  const codes = new Map<string, boolean>();
  for (const [i, code] of Object.entries(map)) codes.set(code, !!codes.get(code) || !!now[+i]);
  if (mode === 'foot') {
    if (pressed(LT)) aimPull = !!opts.canAim?.();
    codes.set(AIM, aimPull && !!now[LT]);
    if (aimPull) codes.set('KeyE', false);
  }
  for (const [code, on] of codes) send(code, on);
  if (mode === 'foot') {
    if (pressed(L3)) sprint = true;
    if (!pad.move.x && !pad.move.y) sprint = false;
    send('ShiftLeft', sprint);
  }
  was = now;
}
