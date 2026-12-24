import { currentScreen, goBack } from './screens';

// Menu, impostazioni, comandi e pausa senza mouse: frecce (o WASD) e INVIO dalla tastiera, croce e A dal controller
// (ui/gamepad.ts). Si muove il fuoco del browser: chi si accende lo decide il CSS.

export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'prev' | 'next';

const SCREENS = ['menu', 'pause', 'settings', 'controls'];
export const inMenu = () => SCREENS.includes(currentScreen());

/** le schede della schermata aperta, se ne ha */
const tabsOf: Record<string, { step(by: number): void }> = {};
export const setTabs = (screen: string, tabs: { step(by: number): void }) => {
  tabsOf[screen] = tabs;
};

const items = () =>
  [
    ...document
      .getElementById(currentScreen())!
      .querySelectorAll<HTMLElement>('button:not(:disabled), input[type="range"]'),
  ].filter((e) => e.offsetParent !== null);
/** i bottoni affiancati sono una riga sola: su e giù la saltano, destra e sinistra ci camminano dentro */
const rowOf = (e: HTMLElement) => e.closest('.choice, .tabs, .buttons.row, #menu-lang') ?? e;

export function navigate(n: Nav) {
  if (!inMenu()) return;
  if (n === 'back') return goBack();
  if (n === 'prev' || n === 'next') return tabsOf[currentScreen()]?.step(n === 'next' ? 1 : -1);
  const all = items();
  const at = document.activeElement as HTMLElement;
  const i = all.indexOf(at);
  if (i < 0) {
    const first = all.find((e) => e.dataset.first !== undefined) ?? all[0];
    if (n === 'ok') first?.click();
    else first?.focus();
    return;
  }
  if (n === 'ok') return at.click();
  if (n === 'up' || n === 'down') {
    const by = n === 'down' ? 1 : -1;
    const row = rowOf(at);
    let j = i;
    do j += by;
    while (all[j] && rowOf(all[j]!) === row);
    const next = all[j] ?? (by > 0 ? all[0] : all.at(-1));
    // si entra in una riga dal bottone acceso
    const lit = next && rowOf(next) !== next && rowOf(next).querySelector<HTMLElement>('.on');
    (lit || next)?.focus();
    (document.activeElement as HTMLElement).scrollIntoView({ block: 'nearest' });
    return;
  }
  const by = n === 'right' ? 1 : -1;
  if (at instanceof HTMLInputElement) {
    if (by > 0) at.stepUp();
    else at.stepDown();
    at.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const next = all[i + by];
  if (next && rowOf(next) === rowOf(at)) next.focus();
}

const KEYS: Record<string, Nav> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

export function bindMenuNav() {
  addEventListener('keydown', (e) => {
    if (!inMenu() || e.ctrlKey || e.altKey || e.metaKey) return;
    // la password della dev hour è testo vero
    const field = e.target instanceof HTMLInputElement && e.target.type !== 'range';
    if (field) return;
    const screen = currentScreen();
    if (e.code === 'Escape' && (screen === 'settings' || screen === 'controls')) {
      e.preventDefault();
      return navigate('back');
    }
    const n = KEYS[e.code];
    if (!n) return;
    e.preventDefault();
    navigate(n);
  });
}
