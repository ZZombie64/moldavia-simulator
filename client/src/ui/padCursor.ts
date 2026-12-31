import type { CursorPad } from '../base/gamepad';

// Il puntatore del controller: lavagna, armadio, negozi, officina e borse sono fatti per il mouse, e qui lo fa la
// levetta. Manda alla pagina gli stessi eventi del mouse, così i pannelli non sanno niente del controller.

/** px al secondo con la levetta in fondo, su uno schermo alto 800 */
const SPEED = 900;
/** sopra un bottone va più piano: si centra meglio */
const OVER = 0.55;
const SCROLL = 1100;
const HOT = 'button:not(:disabled), a, input, [data-buy]';

export function createPadCursor() {
  const el = document.createElement('div');
  el.id = 'pad-cursor';
  el.className = 'hidden';
  document.body.append(el);
  let on = false;
  let down = false;
  let x = 0;
  let y = 0;
  let last = 0;
  /** dove si è premuto: finché si tiene, gli eventi vanno lì (disegnare, trascinare) */
  let held: Element | null = null;
  let hot: Element | null = null;

  const fire = (to: Element, kind: 'move' | 'down' | 'up') => {
    const init = {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX: x,
      clientY: y,
      button: 0,
      buttons: down ? 1 : 0,
      view: window,
    };
    to.dispatchEvent(
      new PointerEvent(`pointer${kind}`, { ...init, pointerId: 1, isPrimary: true }),
    );
    to.dispatchEvent(new MouseEvent(`mouse${kind}`, init));
  };
  const under = () => document.elementFromPoint(x, y) ?? document.body;
  const light = (to: Element | null) => {
    if (to === hot) return;
    hot?.classList.remove('pad-hot');
    hot = to;
    hot?.classList.add('pad-hot');
  };
  const release = () => {
    if (!down) return;
    down = false;
    fire(held?.isConnected ? held : document.body, 'up');
    held = null;
  };

  return (c: CursorPad | null) => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!c) {
      if (!on) return;
      on = false;
      release();
      light(null);
      el.classList.add('hidden');
      return;
    }
    if (!on) {
      on = true;
      x = innerWidth / 2;
      y = innerHeight / 2;
      el.classList.remove('hidden');
    }
    const speed = SPEED * (innerHeight / 800) * (hot && !down ? OVER : 1) * dt;
    // piano al centro della levetta, svelta in fondo
    const k = speed * Math.min(1, 0.25 + Math.hypot(c.x, c.y));
    const to = {
      x: Math.min(innerWidth - 2, Math.max(1, x + c.x * k)),
      y: Math.min(innerHeight - 2, Math.max(1, y + c.y * k)),
    };
    const moved = to.x !== x || to.y !== y;
    ({ x, y } = to);
    el.style.transform = `translate(${x}px, ${y}px)`;
    const at = under();
    light(at.closest(HOT));
    if (moved) fire(held ?? at, 'move');
    if (c.scroll) {
      let box: Element | null = at;
      while (
        box &&
        (box.scrollHeight <= box.clientHeight + 1 ||
          !/auto|scroll/.test(getComputedStyle(box).overflowY))
      )
        box = box.parentElement;
      box?.scrollBy(0, c.scroll * SCROLL * dt);
    }
    if (c.down && !down) {
      down = true;
      held = at;
      fire(at, 'down');
      if (at instanceof HTMLInputElement) at.focus();
    } else if (!c.down && down) {
      const from = held;
      release();
      // il clic vale se si lascia dove si è premuto
      const same = from?.isConnected ? (from.closest(HOT) ?? from) : null;
      if (same?.contains(at))
        at.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            clientX: x,
            clientY: y,
            view: window,
          }),
        );
    }
  };
}
