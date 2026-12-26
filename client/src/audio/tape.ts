import { L } from '@game/shared';
import { toast } from '../ui/screens';
import { getVolume, listenerPos } from './sfx';
import { createYouTube } from './youtube';

// La «cassetta» dell'autoradio: una canzone da YouTube (youtube.ts). Si vede in un angolo finché la si sente, come chiedono
// le regole di YouTube, e quindi mai nascosta. Dove non può suonare, U la apre nel browser.

/** fuori dalla macchina si sente fino a qui (m), coi finestrini giù */
const RANGE = 26;

export function createTape() {
  const box = document.createElement('div');
  box.id = 'tape';
  box.className = 'hidden';
  box.innerHTML = '<p>♫ <span></span></p><div></div>';
  document.body.append(box);
  const title = box.querySelector('span')!;
  const tube = createYouTube(box.querySelector('div')!, 256, 200);
  /** la canzone che gira adesso, se sono a portata d'orecchio */
  let now: { id: string; t: number } | null = null;
  let warned = '';

  return {
    /** qui YouTube non può suonare: si ascolta nel browser */
    get blocked() {
      return tube.broken;
    },
    /** apre la canzone su YouTube, al punto dove sono gli altri */
    openOutside(id = now?.id, t = now?.t ?? 0) {
      if (id) tube.openOutside(id, t);
    },
    /** ogni fotogramma. song null = radio spenta o su un'altra stazione; open = finestrini giù (0..1) */
    update(
      song: { id: string; t: number } | null,
      inside: boolean,
      at: { x: number; y: number; z: number },
      open: number,
    ) {
      const l = listenerPos();
      const dist = inside ? 0 : Math.hypot(at.x - l.x, at.y - l.y, at.z - l.z);
      const on = !!song && dist < RANGE;
      now = on ? song : null;
      box.classList.toggle('hidden', !on || (tube.broken && !inside));
      const near = Math.pow(1 - Math.min(1, dist / RANGE), 2);
      tube.update(now, 100 * getVolume('radio') * (inside ? 0.8 : near * (0.25 + 0.6 * open)));
      if (!tube.broken) {
        const name = tube.title || L('cassetta…', 'tape…', 'cinta…');
        if (on && title.textContent !== name) title.textContent = name;
        return;
      }
      if (!on || !inside || warned === song.id) return;
      warned = song.id;
      title.textContent = L(
        'U · ascoltala su YouTube',
        'U · listen on YouTube',
        'U · escúchala en YouTube',
      );
      toast(
        L(
          'Qui YouTube non può suonare nel gioco: premi U per aprire la canzone nel browser.',
          'YouTube can’t play inside the game here: press U to open the song in the browser.',
          'Aquí YouTube no puede sonar dentro del juego: pulsa U para abrir la canción en el navegador.',
        ),
      );
    },
    debug: tube.debug,
  };
}
