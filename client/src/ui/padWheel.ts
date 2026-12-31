import type { WheelView } from '../base/gamepad';

// La ruota del controller (croce giù): quello che sulla tastiera ha un tasto suo e sul controller non ci starebbe.
// Qui si disegna soltanto; chi la gira e cosa sceglie sta in base/gamepad.ts, cosa c'è dentro in game/night.ts.

/** quanto stanno lontane dal centro le voci, in % della ruota */
const R = 39;

export function createPadWheel() {
  const el = document.createElement('div');
  el.id = 'pad-wheel';
  el.className = 'hidden';
  document.body.append(el);
  let shown: WheelView['items'] | null = null;
  let at = -1;
  let stay = false;

  return (w: WheelView | null) => {
    el.classList.toggle('hidden', !w);
    if (!w) {
      shown = null;
      return;
    }
    if (w.items === shown && w.at === at && w.stay === stay) return;
    if (w.items !== shown) {
      el.replaceChildren(
        ...w.items.map((item, i) => {
          const b = document.createElement('span');
          const a = (i / w.items.length) * Math.PI * 2;
          b.style.left = `${50 + Math.sin(a) * R}%`;
          b.style.top = `${50 - Math.cos(a) * R}%`;
          b.textContent = item.name;
          return b;
        }),
        document.createElement('p'),
      );
      shown = w.items;
    }
    ({ at, stay } = w);
    [...el.querySelectorAll('span')].forEach((b, i) => b.classList.toggle('on', i === at));
    el.querySelector('p')!.textContent = w.hint;
  };
}
