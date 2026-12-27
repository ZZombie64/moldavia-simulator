import { L } from '@game/shared';
import { toast } from '../ui/screens';
import { antenna } from './antenna';
import { getVolume, listenerPos } from './sfx';
import { createYouTube } from './youtube';

// La «cassetta» dell'autoradio: una canzone da YouTube (youtube.ts). Si vede in un angolo finché la si sente, come chiedono
// le regole di YouTube, e quindi mai nascosta. Dove non può suonare (dentro Discord) arriva dall'antenna (antenna.ts), e U
// apre la pagina che la accende.

/** fuori dalla macchina si sente fino a qui (m), coi finestrini giù */
const RANGE = 26;

export function createTape() {
  const box = document.createElement('div');
  box.id = 'tape';
  box.className = 'hidden';
  box.innerHTML = '<p>♫ <span></span></p><div></div>';
  document.body.append(box);
  const title = box.querySelector('span')!;
  const tube = createYouTube(box.querySelector('div')!, 256, 200, toast);
  antenna.canvas.classList.add('air');
  box.append(antenna.canvas);
  /** la canzone che gira adesso, se sono a portata d'orecchio */
  let now: { id: string; t: number } | null = null;
  let warned = '';

  return {
    /** qui YouTube non può suonare: serve l'antenna */
    get blocked() {
      return tube.broken;
    },
    /** apre la canzone nel browser: su YouTube al punto dove sono gli altri, o la pagina dell'antenna */
    openOutside() {
      if (!now) return;
      if (tube.broken) void antenna.open(true);
      else tube.openOutside(now.id, now.t);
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
      const here = antenna.listen(
        'tape',
        on ? { pos: inside ? null : [at.x, at.y, at.z], range: RANGE, open } : null,
      );
      antenna.canvas.classList.toggle('hidden', !here);
      if (!on) return;
      // finché non si sa se un'antenna c'è, non si dice che manca
      const missing = antenna.up === false;
      const text = here
        ? L('dall’antenna', 'from the aerial', 'desde la antena')
        : missing
          ? L('U · accendi l’antenna', 'U · turn the aerial on', 'U · enciende la antena')
          : L('si sintonizza…', 'tuning in…', 'sintonizando…');
      if (title.textContent !== text) title.textContent = text;
      if (!missing || !inside || warned === song.id) return;
      warned = song.id;
      toast(
        L(
          'Per sentirla qui serve l’antenna: premi U e accendila nel browser. Basta uno, la sentite tutti.',
          'You need the aerial to hear it here: press U and turn it on in the browser. One is enough for everyone.',
          'Para oírla aquí hace falta la antena: pulsa U y enciéndela en el navegador. Con uno basta para todos.',
        ),
      );
    },
    debug: tube.debug,
  };
}
