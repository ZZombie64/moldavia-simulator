import { L, youtubeId, type GarageState } from '@game/shared';
import { $ } from '../ui/dom';
import { antenna } from '../audio/antenna';
import { sfx } from '../audio/sfx';
import type { Act } from './device';
import { tvVideo } from './decor/tvVideo';

/** Il telecomando del televisore: il link di YouTube, pausa, avanti e indietro, i canali di sempre. Vale per tutti. */
export class TvRemote {
  isOpen = false;
  /** torna al gioco (lo mette game/night/panels.ts) */
  leave = () => {};
  private readonly form = $('tv-ask') as HTMLFormElement;
  private readonly link = $('tv-link') as HTMLInputElement;
  private readonly error = $('tv-error');
  /** la E che l'ha aperto è ancora giù: non deve finire scritta nel campo */
  private held = false;

  constructor(
    private readonly act: Act,
    private readonly state: () => GarageState,
  ) {
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = youtubeId(this.link.value);
      if (!id)
        return void (this.error.textContent = L(
          'Non sembra un link di YouTube.',
          'That doesn’t look like a YouTube link.',
          'No parece un enlace de YouTube.',
        ));
      this.act({ do: 'tv', id });
      if (tvVideo().broken) void antenna.open();
      this.leave();
    });
    this.form.addEventListener('click', (e) => {
      const what = (e.target as HTMLElement).closest<HTMLElement>('[data-tv]')?.dataset.tv;
      if (!what) return;
      sfx.pickClick();
      const { tv } = this.state();
      if (what === 'pausa') this.act({ do: 'tv', play: tv?.stop !== undefined });
      if (what === 'prima') this.act({ do: 'tv', skip: -15 });
      if (what === 'dopo') this.act({ do: 'tv', skip: 15 });
      if (what === 'canale') this.act({ do: 'deco', id: 'tv' });
      if (what === 'spegni') this.act({ do: 'tv', off: true });
      if (what === 'antenna') void antenna.open(true);
      if (what === 'via' || what === 'spegni') this.leave();
    });
    // mentre si scrive i tasti restano qui; ESC chiude
    this.form.addEventListener('keydown', (e) => {
      if (this.held && e.code === 'KeyE') e.preventDefault();
      if (e.target !== this.link) return;
      e.stopPropagation();
      if (e.code === 'Escape') this.leave();
    });
    addEventListener('keyup', (e) => {
      if (e.code === 'KeyE') this.held = false;
    });
    addEventListener('langchange', () => this.refresh());
  }

  open() {
    this.isOpen = this.held = true;
    this.error.textContent = '';
    this.link.value = '';
    this.form.classList.remove('hidden');
    document.exitPointerLock?.();
    this.refresh();
    setTimeout(() => this.link.focus());
  }

  close() {
    this.isOpen = false;
    this.link.blur();
    this.form.classList.add('hidden');
  }

  /** i bottoni che servono adesso */
  refresh() {
    if (!this.isOpen) return;
    const { tv } = this.state();
    const show = (what: string, on: boolean) =>
      this.form.querySelector(`[data-tv="${what}"]`)!.classList.toggle('hidden', !on);
    for (const b of ['pausa', 'prima', 'dopo']) show(b, !!tv);
    show('antenna', !!tv && tvVideo().broken && !antenna.up);
    this.form.querySelector('[data-tv="pausa"]')!.textContent =
      tv?.stop !== undefined
        ? L('▶ RIPRENDI', '▶ RESUME', '▶ SEGUIR')
        : L('▮▮ PAUSA', '▮▮ PAUSE', '▮▮ PAUSA');
    $('tv-now').textContent = tv
      ? `▶ ${tvVideo().title || `youtu.be/${tv.id}`}`
      : L('Adesso non c’è nessun video.', 'No video on right now.', 'Ahora no hay ningún vídeo.');
  }
}
