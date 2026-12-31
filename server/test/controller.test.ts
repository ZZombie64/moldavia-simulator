/// <reference types="vite/client" />
// Il controller (client/src/base/gamepad.ts) senza browser: i controller li finge questa prova, e si guarda quali tasti
// arrivano al gioco.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

/** quello che il gioco chiede al browser, per finta */
const listeners = new Map<string, ((e: unknown) => void)[]>();
/** i tasti e i clic arrivati al gioco: '+KeyE' giù, '-KeyE' su */
let sent: string[] = [];
let pads: (Gamepad | null)[] = [];
class FakeKeyboardEvent extends Event {
  code: string;
  constructor(type: string, init: KeyboardEventInit) {
    super(type, init);
    this.code = init.code ?? '';
  }
}
class FakeMouseEvent extends Event {
  button: number;
  constructor(type: string, init: MouseEventInit) {
    super(type, init);
    this.button = init.button ?? 0;
  }
}
const fakes: Record<string, unknown> = {
  // in node `navigator` c'è già e non si lascia assegnare
  navigator: { languages: ['it'], language: 'it', getGamepads: () => pads },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  document: { body: { classList: { toggle: () => false } } },
  KeyboardEvent: FakeKeyboardEvent,
  MouseEvent: FakeMouseEvent,
  addEventListener: (t: string, f: (e: unknown) => void) =>
    listeners.set(t, [...(listeners.get(t) ?? []), f]),
  dispatchEvent: (e: Event) => {
    if (e instanceof FakeKeyboardEvent) sent.push((e.type === 'keydown' ? '+' : '-') + e.code);
    if (e instanceof FakeMouseEvent)
      sent.push((e.type === 'mousedown' ? '+' : '-') + (e.button === 2 ? 'aim' : 'click'));
    return true;
  },
};
for (const [k, value] of Object.entries(fakes))
  Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });

// dopo i finti: gamepad.ts e settings.ts li vogliono già all'avvio
const { pad, padButton, pollPad, readPad } = await import('../../client/src/base/gamepad.js');

const A = 0,
  B = 1,
  X = 2,
  LB = 4,
  RB = 5,
  LT = 6,
  RT = 7,
  START = 9,
  L3 = 10,
  UP = 12,
  DOWN = 13,
  RIGHT = 15;

type Held = Record<number, number>;
const buttons = (n: number, held: Held = {}) =>
  Array.from({ length: n }, (_, i) => {
    const value = held[i] ?? 0;
    return { value, pressed: value > 0.5, touched: value > 0 };
  });
const fakePad = (index: number, held: Held = {}, axes = [0, 0, 0, 0]) =>
  ({
    index,
    id: `finto ${index}`,
    connected: true,
    mapping: 'standard',
    buttons: buttons(17, held),
    axes,
  }) as unknown as Gamepad;
/** com'esce da Linux: 11 pulsanti e 8 assi, `axes` solo quelli diversi da `rest` */
const linux = (held: Held = {}, axes: Held = {}, rest = -1) =>
  readPad({
    mapping: '',
    buttons: buttons(11, held),
    axes: [0, 0, rest, 0, 0, rest, 0, 0].map((v, i) => axes[i] ?? v),
  });

type Opts = Parameters<typeof pollPad>[0];
let navs: string[] = [];
let closed = 0;
let resumed = 0;
let cursor: Parameters<NonNullable<Opts['point']>>[0] = null;
/** un fotogramma del gioco; dice i tasti arrivati in questo fotogramma */
function frame(opts: Partial<Opts> = {}) {
  sent = [];
  pollPad({
    inCar: false,
    inMenu: () => false,
    navigate: (n) => navs.push(n),
    resume: () => resumed++,
    close: () => closed++,
    point: (c) => (cursor = c),
    ...opts,
  });
  return sent;
}
/** un fotogramma con questi pulsanti premuti, su un controller solo */
const hold = (held: number[], opts?: Partial<Opts>, axes?: number[]) => {
  pads = [fakePad(0, Object.fromEntries(held.map((i) => [i, 1])), axes)];
  return frame(opts);
};
const pointing = { pointing: () => true };
const inMenu = { inMenu: () => true };

beforeEach(() => {
  // gamepad.ts ricorda da un fotogramma all'altro: si stacca, e si riparte a piedi con le mani ferme
  pads = [];
  frame();
  hold([]);
  hold([]);
  pads = [];
  frame();
  navs = [];
  closed = resumed = 0;
});

test('readPad: il controller standard passa com’è', () => {
  const r = readPad(fakePad(0, { [A]: 1, [LT]: 0.5, [RIGHT]: 1 }, [0.1, 0.2, 0.3, 0.4]))!;
  assert.equal(r.b.length, 17);
  assert.deepEqual([r.b[A], r.b[B], r.b[LT], r.b[RIGHT]], [1, 0, 0.5, 1]);
  assert.deepEqual(r.axes, [0.1, 0.2, 0.3, 0.4]);
  // premuto ma senza valore: vale 1
  const odd = [{ pressed: true, touched: true, value: 0 }];
  assert.equal(readPad({ mapping: 'standard', buttons: odd, axes: [] })!.b[A], 1);
  // non riconosciuto, ma con la forma giusta
  assert.ok(readPad({ mapping: '', buttons: buttons(16), axes: [0, 0, 0, 0] }));
});

test('readPad: Linux grezzo, grilletti e croce fra gli assi', () => {
  // a riposo a -1, oppure mai toccati a 0: niente di premuto
  for (const rest of [-1, 0]) assert.deepEqual(linux({}, {}, rest)!.b, Array(16).fill(0));
  assert.deepEqual([linux({}, { 2: 1 })!.b[LT], linux({}, { 2: 1 })!.b[RT]], [1, 0]);
  assert.deepEqual([linux({}, { 5: 0.5 })!.b[LT], linux({}, { 5: 0.5 })!.b[RT]], [0, 0.75]);
  // la croce: su, giù, sinistra, destra
  for (const [axis, v, i] of [
    [7, -1, 12],
    [7, 1, 13],
    [6, -1, 14],
    [6, 1, 15],
  ] as const)
    assert.deepEqual(
      linux({}, { [axis]: v })!.b.flatMap((x, k) => (x ? [k] : [])),
      [i],
    );
  // i pulsanti: dopo LB e RB vengono Back, Start, (Xbox), L3, R3
  const order = [0, 1, 2, 3, 4, 5, 8, 9, null, 10, 11];
  for (const [raw, i] of order.entries())
    assert.deepEqual(
      linux({ [raw]: 1 })!.b.flatMap((x, k) => (x ? [k] : [])),
      i === null ? [] : [i],
      `pulsante grezzo ${raw}`,
    );
  // la levetta destra sta sugli assi 3 e 4
  assert.deepEqual(linux({}, { 0: 0.1, 1: 0.2, 3: 0.3, 4: 0.4 })!.axes, [0.1, 0.2, 0.3, 0.4]);
});

test('readPad: quello che non è un controller', () => {
  for (const [b, a] of [
    [0, 0],
    [1, 6],
    [12, 2],
    [10, 8],
    [11, 6],
    [11, 4],
  ] as const)
    assert.equal(
      readPad({ mapping: '', buttons: buttons(b), axes: Array(a).fill(0) }),
      null,
      `${b} pulsanti, ${a} assi`,
    );
});

test('due controller: vale quello toccato, anche se il primo è muto', () => {
  pads = [fakePad(0), fakePad(1)];
  assert.deepEqual(frame(), []);
  pads = [fakePad(0), fakePad(1, { [X]: 1 })];
  assert.deepEqual(frame(), ['+KeyE']);
  pads = [fakePad(0), fakePad(1)];
  assert.deepEqual(frame(), ['-KeyE']);
  // resta il suo: una spinta piccola, che da sola non lo farebbe scegliere, si sente
  pads = [fakePad(0), fakePad(1, {}, [0.4, 0, 0, 0])];
  frame();
  assert.ok(pad.move.x > 0.2);
  // e si torna al primo quando si tocca quello
  pads = [fakePad(0, { [X]: 1 }), fakePad(1)];
  assert.deepEqual(frame(), ['+KeyE']);
});

test('un dispositivo che non è un controller, o staccato, non copre quello vero', () => {
  const mouse = { ...fakePad(0), mapping: '', buttons: buttons(3), axes: [0, 0] } as Gamepad;
  const gone = { ...fakePad(1, { [B]: 1 }), connected: false } as Gamepad;
  pads = [mouse, gone, null, fakePad(3, { [X]: 1 })];
  assert.deepEqual(frame(), ['+KeyE']);
});

test('pad.active: acceso col controller, spento con la tastiera vera o staccandolo', () => {
  assert.equal(pad.active, false);
  hold([]);
  assert.equal(pad.active, false, 'collegato ma non toccato');
  hold([], {}, [0.1, 0, 0, 0]);
  assert.equal(pad.active, false, 'levetta usata, che non torna a zero');
  hold([A]);
  assert.equal(pad.active, true);
  hold([]);
  assert.equal(pad.active, true, 'resta acceso');
  const key = (isTrusted: boolean) => listeners.get('keydown')!.forEach((f) => f({ isTrusted }));
  key(false);
  assert.equal(pad.active, true, 'i tasti finti non contano');
  key(true);
  assert.equal(pad.active, false);
  hold([], {}, [0, -1, 0, 0]);
  assert.equal(pad.active, true, 'basta la levetta');
  pads = [];
  frame();
  assert.equal(pad.active, false);
});

test('staccandolo si lasciano i tasti e si fermano le levette', () => {
  assert.deepEqual(hold([X, RT], {}, [1, 0, 0, 0]).sort(), ['+KeyE', '+click']);
  pads = [];
  assert.deepEqual(frame().sort(), ['-KeyE', '-click']);
  assert.deepEqual([pad.move.x, pad.gas], [0, 0]);
});

test('nei menu: passi, conferma e Start, e nessun tasto al gioco', () => {
  hold([], inMenu);
  for (const i of [UP, A, B, X, START]) {
    assert.deepEqual(hold([i], inMenu), []);
    assert.deepEqual(hold([i], inMenu), [], 'tenuto non si ripete');
    hold([], inMenu);
  }
  assert.deepEqual(navs, ['up', 'ok', 'back']);
  assert.equal(resumed, 1);
});

for (const [name, place] of [
  ['un menu', inMenu],
  ['un pannello', pointing],
] as const)
  test(`chiudendo ${name}, un pulsante ancora giù non arriva al gioco finché non lo si lascia`, () => {
    hold([], place);
    hold([B], place);
    assert.deepEqual(hold([B]), []);
    assert.deepEqual(hold([B]), []);
    // un altro, premuto intanto, sì
    assert.deepEqual(hold([B, X]), ['+KeyE']);
    assert.deepEqual(hold([]), ['-KeyE']);
    assert.deepEqual(hold([B]), ['+ControlLeft']);
  });

test('aprendo un pannello si lascia quello che si teneva', () => {
  hold([X]);
  assert.deepEqual(hold([X], pointing), ['-KeyE']);
});

test('col puntatore: solo R, A e D al gioco, e B chiude', () => {
  hold([], pointing);
  const got: Record<number, string[]> = {};
  for (let i = 0; i < 17; i++) {
    const on = hold([i], pointing);
    if (i === A) assert.equal(cursor?.down, true);
    if (on.length) got[i] = on;
    hold([], pointing);
  }
  assert.deepEqual(got, { [X]: ['+KeyR'], [LB]: ['+KeyA'], [RB]: ['+KeyD'] });
  assert.equal(cursor?.down, false);
  // B e Start, una volta l'uno
  assert.equal(closed, 2);
  closed = 0;
  hold([B], pointing);
  hold([B], pointing);
  assert.equal(closed, 1);
});

test('col puntatore le levette muovono quello e non il giocatore', () => {
  hold([], pointing, [1, 0, 0, 1]);
  assert.deepEqual(cursor, { x: 1, y: 0, scroll: 1, down: false });
  assert.deepEqual([pad.move, pad.look].map((s) => [s.x, s.y]).flat(), [0, 0, 0, 0]);
  hold([]);
  assert.equal(cursor, null);
});

test('▶: di giorno «sono pronto», di notte il fischio', () => {
  assert.deepEqual(hold([RIGHT], { day: true }), ['+KeyP']);
  assert.deepEqual(hold([], { day: true }), ['-KeyP']);
  assert.deepEqual(hold([RIGHT], { day: false }), ['+KeyC']);
});

test('LT posa, ma con la 9mm in mano mira', () => {
  assert.deepEqual(hold([LT]), ['+KeyG']);
  hold([]);
  const canAim = () => true;
  assert.deepEqual(hold([LT], { canAim }), ['+aim']);
  assert.deepEqual(hold([], { canAim }), ['-aim']);
});

test('X prende, ma con la 9mm e niente davanti ricarica', () => {
  const canReload = () => true;
  assert.deepEqual(hold([X], { canReload }), ['+KeyR']);
  // se intanto davanti arriva qualcosa resta quello che si era deciso
  assert.deepEqual(hold([X]), []);
  assert.deepEqual(hold([]), ['-KeyR']);
  assert.deepEqual(hold([X]), ['+KeyE']);
});

const wheel = () => [
  { name: 'su', key: 'KeyB' },
  { name: 'destra', key: 'Digit1' },
  { name: 'giù', key: 'KeyM' },
  { name: 'sinistra', key: 'KeyZ' },
];
test('ruota: ▼ tenuto, si sceglie con la levetta destra e si lascia', () => {
  let shown: Parameters<NonNullable<Opts['drawWheel']>>[0] = null;
  const o = { wheel, drawWheel: (w: typeof shown) => (shown = w) };
  assert.deepEqual(hold([DOWN], o), []);
  assert.equal(shown!.at, -1);
  assert.deepEqual(hold([DOWN], o, [0, 0, 1, 0]), []);
  assert.equal(shown!.at, 1);
  assert.equal(pad.look.x, 0, 'la testa sta ferma');
  assert.deepEqual(hold([DOWN], o), [], 'la levetta torna in mezzo e la scelta resta');
  assert.deepEqual(hold([], o), ['+Digit1']);
  assert.equal(shown, null);
  assert.deepEqual(hold([], o), ['-Digit1']);
});

test('ruota: con un colpetto resta aperta, A fa e B chiude senza saltare né accucciarsi', () => {
  const open = () => {
    hold([DOWN], { wheel });
    assert.deepEqual(hold([], { wheel }), []);
  };
  open();
  hold([], { wheel }, [0, 0, 0, 1]);
  assert.deepEqual(hold([A], { wheel }), ['+KeyM']);
  assert.deepEqual(hold([A], { wheel }), ['-KeyM']);
  hold([], { wheel });
  open();
  assert.deepEqual(hold([B], { wheel }), []);
  assert.deepEqual(hold([B], { wheel }), []);
  hold([], { wheel });
  assert.deepEqual(hold([B], { wheel }), ['+ControlLeft']);
});

test('ruota: aprendo un menu si chiude', () => {
  hold([DOWN], { wheel });
  hold([DOWN], { wheel }, [0, 0, 1, 0]);
  hold([], inMenu);
  assert.deepEqual([...hold([], { wheel }), ...hold([], { wheel })], []);
});

test('levetta sinistra premuta: di corsa finché non ci si ferma', () => {
  assert.deepEqual(hold([L3], {}, [0, -1, 0, 0]), ['+ShiftLeft']);
  assert.deepEqual(hold([], {}, [0, -1, 0, 0]), []);
  // ripremendola si torna al passo
  assert.deepEqual(hold([L3], {}, [0, -1, 0, 0]), ['-ShiftLeft']);
  hold([], {}, [0, -1, 0, 0]);
  assert.deepEqual(hold([L3], {}, [0, -1, 0, 0]), ['+ShiftLeft']);
  assert.deepEqual(hold([]), ['-ShiftLeft']);
});

test('padButton: a piedi e in macchina', () => {
  const names = (codes: string[]) => codes.map((code) => padButton(code));
  hold([], { day: true });
  assert.equal(padButton('KeyP'), '▶');
  assert.equal(padButton('KeyC'), null);
  hold([]);
  assert.deepEqual(
    names(['Space', 'KeyE', 'KeyG', 'KeyM', 'KeyF', 'click', 'ShiftLeft', 'KeyW', 'KeyC']),
    ['A', 'X', 'LT', 'BACK', '▲', 'RT', 'L3', '◐ L', '▶'],
  );
  assert.deepEqual(names(['KeyB', 'Digit3', 'KeyP', 'KeyH']), ['▼', '▼', null, null]);
  hold([], { inCar: true });
  assert.deepEqual(
    names(['KeyW', 'KeyS', 'KeyA', 'KeyE', 'KeyH', 'KeyX', 'KeyL', 'KeyV', 'KeyF', 'KeyJ']),
    ['RT', 'LT', '◐ L', 'X', 'B', 'RB', '▲', 'Y', '◀', '▼'],
  );
  assert.deepEqual(names(['click', 'KeyG']), [null, null]);
  hold([], { inCar: true, window: () => true });
  assert.deepEqual(names(['KeyQ', 'click', 'KeyX']), ['RB', 'RT', null]);
});

// ---- pulsanti tenuti giù mentre cambia il posto o il modo

test('salendo e scendendo con X ancora giù non si fa due volte', () => {
  for (const inCar of [true, false]) {
    hold([], { inCar });
    assert.deepEqual(hold([X], { inCar }), ['+KeyE']);
    assert.deepEqual(hold([X], { inCar: !inCar }), ['-KeyE']);
    assert.deepEqual(hold([X], { inCar: !inCar }), []);
    hold([], { inCar: !inCar });
    assert.deepEqual(hold([X], { inCar: !inCar }), ['+KeyE']);
    hold([], { inCar: !inCar });
  }
});

test('il passeggero che non può più sparare lascia il grilletto', () => {
  hold([], { inCar: true, window: () => true });
  assert.deepEqual(hold([RT], { inCar: true, window: () => true }), ['+click']);
  const after = [...hold([RT], { inCar: true }), ...hold([], { inCar: true })];
  assert.deepEqual(after, ['-click']);
});

test('▶ tenuto mentre finisce il giorno: P si lascia, e niente fischio', () => {
  assert.deepEqual(hold([RIGHT], { day: true }), ['+KeyP']);
  const after = [...hold([RIGHT]), ...hold([])];
  assert.deepEqual(after, ['-KeyP']);
});

test('in un menu o su un pannello i grilletti non danno gas', () => {
  for (const place of [inMenu, pointing]) {
    hold([RT], { inCar: true, ...place });
    assert.equal(pad.gas, 0);
  }
});

test('guida: i grilletti salgono senza scatti, e il volante è dolce al centro', () => {
  const drive = (rt: number, x: number, y = 0) => {
    pads = [fakePad(0, { [RT]: rt }, [x, y, 0, 0])];
    frame({ inCar: true });
    return [pad.gas, pad.steer] as const;
  };
  assert.equal(drive(0.04, 0)[0], 0, 'sfiorato');
  const light = drive(0.15, 0)[0];
  assert.ok(light > 0.05 && light < 0.15, 'poco premuto dà poco gas');
  assert.deepEqual(drive(1, 1), [1, 1]);
  assert.ok(drive(0, 0.5)[1] < 0.35, 'a metà sterza meno di metà');
  assert.ok(drive(0, -0.5)[1] < 0);
  assert.equal(drive(0, 0.5)[1], drive(0, 0.5, -0.8)[1], 'su e giù non contano');
});
