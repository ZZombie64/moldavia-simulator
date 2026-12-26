import type { HeistRole } from '@game/shared';

// Le icone della grafica del colpo (heist/hud.ts): disegnate a mano su una griglia di 24, piene; `cut` è quello scavato.

const ICONS = {
  // dove andare
  goal: '<path d="M12 3l8 9-8 9-8-9z"/>',
  car: '<path d="M3 13l2-6q1-2 3-2h8q2 0 3 2l2 6v6h-4v-2H7v2H3z"/><path class="cut" d="M6.500 11l1.300-4h8.400l1.300 4zM5.500 13h3v2h-3zM15.500 13h3v2h-3z"/>',
  door: '<path d="M5 2h14v20H5z"/><path class="cut" d="M7.500 4.500h9v15h-9z"/><path d="M9 6h6v12H9z"/><path class="cut" d="M13 11h1.500v3H13z"/>',
  gate: '<path d="M3 3h18v3H3zM3 18h18v3H3zM5 6h2.500v12H5zM10.800 6h2.500v12h-2.500zM16.500 6H19v12h-2.500z"/>',
  drill: '<path d="M2 7h12v8H9l1 6H5l-1-6H2zM14 9h3v4h-3zM17 10h5v2h-5z"/>',
  gold: '<path d="M8 5h8l2 6H6zM3 13h8l2 6H1zM14 13h7l2 6h-8z"/>',
  samovar: '<path d="M10 2h4v3h-4zM7 6h10l1 8-3 4H9l-3-4zM3 8h3v4H3zM18 8h3v4h-3zM8 19h8v3H8z"/>',
  box: '<path d="M3 4h18v16H3z"/><path class="cut" d="M5 6h6v5H5zM13 6h6v5h-6zM5 13h6v5H5zM13 13h6v5h-6z"/><path d="M7.300 7.500h1.500v2H7.300zM15.300 7.500h1.500v2h-1.500zM7.300 14.500h1.500v2H7.300zM15.300 14.500h1.500v2h-1.500z"/>',
  camera: '<path d="M2 6l14-2 1 7-14 2zM17 6l5-2v7l-5-1zM7 13h4v5h5v3H7z"/>',
  bell: '<path d="M12 2q7 1 7 9v5l2 3H3l2-3v-5q0-8 7-9zM9 20h6q-1 3-3 3t-3-3z"/>',
  code: '<path d="M4 2h16v20H4z"/><path class="cut" d="M7 5h10v4H7zM7 11h2.500v2.500H7zM10.800 11h2.500v2.500h-2.500zM14.500 11H17v2.500h-2.500zM7 15.500h2.500V18H7zM10.800 15.500h2.500V18h-2.500zM14.500 15.500H17V18h-2.500z"/>',
  phone: '<path d="M2 9q10-8 20 0l-1 5-5-1-1-3H9l-1 3-5 1zM7 14h10l3 7H4z"/>',
  lever: '<path d="M4 17h16v5H4zM10.500 8h3v9h-3z"/><circle cx="12" cy="6" r="4"/>',
  home: '<path d="M12 2l11 9h-3v11H4V11H1z"/><path class="cut" d="M8 13h8v9H8z"/>',
  // scorte
  medkit:
    '<path d="M8 3h8v4h6v14H2V7h6zM10 5v2h4V5z"/><path class="cut" d="M10.500 9h3v3.500H17v3h-3.500V19h-3v-3.500H7v-3h3.500z"/>',
  ammo: '<path d="M3 9q0-5 2.500-7Q8 4 8 9v9H3zM9.500 9q0-5 2.500-7 2.500 2 2.500 7v9h-5zM16 9q0-5 2.500-7Q21 4 21 9v9h-5zM3 19.500h5V22H3zM9.500 19.500h5V22h-5zM16 19.500h5V22h-5z"/>',
  help: '<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/>',
  // addosso
  silencer:
    '<path d="M1 8h15v8H1zM16 10h7v4h-7z"/><path class="cut" d="M4 9.500h1.500v5H4zM8 9.500h1.500v5H8zM12 9.500h1.500v5H12z"/>',
  sight:
    '<path fill-rule="evenodd" d="M3 3h18v18H3zM6 6v12h12V6z"/><circle cx="12" cy="12" r="2.500"/>',
  sack: '<path d="M6 2h12l-2 4q5 5 5 11 0 5-5 5H8q-5 0-5-5Q3 11 8 6z"/>',
  pager:
    '<path d="M3 6h18v13H3z"/><path class="cut" d="M5.500 8.500h13v5h-13z"/><path d="M7 10h7v2H7z"/>',
  photo:
    '<path d="M2 6h5l2-3h6l2 3h5v14H2z"/><circle class="cut" cx="12" cy="13" r="5"/><circle cx="12" cy="13" r="2.500"/>',
  // chi fa cosa
  autista:
    '<path fill-rule="evenodd" d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a7 7 0 016.700 5H5.300A7 7 0 0112 5zM5 13h4l1.500 5.800A7 7 0 015 13zm8.500 5.800L15 13h4a7 7 0 01-5.500 5.800z"/>',
  hacker:
    '<path d="M2 4h20v13H2zM8 18h8v3H8z"/><path class="cut" d="M4 6h16v9H4z"/><path d="M6 8l3 2.500L6 13zM11 12h5v1.500h-5z"/>',
  scassinatore:
    '<path fill-rule="evenodd" d="M7 7a5 5 0 014.600 3H22v4h-2v3h-3v-3h-5.400A5 5 0 117 7zm0 3.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3z"/>',
  armato:
    '<path d="M10.800 1h2.400v6h-2.400zM10.800 17h2.400v6h-2.400zM1 10.800h6v2.400H1zM17 10.800h6v2.400h-6z"/><path fill-rule="evenodd" d="M12 4a8 8 0 100 16 8 8 0 000-16zm0 2.500a5.500 5.500 0 110 11 5.500 5.500 0 010-11z"/><circle cx="12" cy="12" r="1.800"/>',
  forte: '<path d="M1 9h3V6h4v4.500h8V6h4v3h3v6h-3v3h-4v-4.500H8V18H4v-3H1z"/>',
} satisfies Record<HeistRole, string> & Record<string, string>;
export type HeistIcon = keyof typeof ICONS;

export const icon = (id: HeistIcon) => `<svg viewBox="0 0 24 24">${ICONS[id]}</svg>`;

/** il disegno di ogni obiettivo (gli id di heistMission) */
const GOAL: Record<string, HeistIcon> = {
  viaggio: 'car',
  entra: 'door',
  cercapersone: 'pager',
  telefono: 'phone',
  telecamere: 'camera',
  allarme: 'bell',
  cancello: 'gate',
  raggi: 'lever',
  attrezzo: 'drill',
  blindata: 'drill',
  codice: 'code',
  cassette: 'box',
  riva: 'gold',
  garage: 'home',
  oro: 'gold',
  samovar: 'samovar',
  fuga: 'car',
};
export const goalIcon = (id: string): HeistIcon => GOAL[id] ?? 'goal';
