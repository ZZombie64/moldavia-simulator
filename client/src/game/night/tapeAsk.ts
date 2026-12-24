import { L, TAPE_MAX_MB, pick, youtubeId, type Txt } from '@game/shared';
import type { Player } from '../../characters/player';
import type { Net } from '../../net/net';

const $ = (id: string) => document.getElementById(id)!;

/** L'autoradio: il foglietto per la canzone, da file o da YouTube (dai posti davanti). */
export function createTapeAsk(n: {
  net: Net;
  player: Player;
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  /** fa partire una canzone di YouTube */
  play(id: string): void;
}) {
  const opts = { signal: n.signal };
  let askOpen = false;
  const ask = $('tape-ask') as HTMLFormElement;
  const link = $('tape-link') as HTMLInputElement;
  const setAsk = (on: boolean) => {
    if (on === askOpen) return;
    askOpen = on;
    ask.classList.toggle('hidden', !on);
    n.player.setEnabled(!on);
    $('tape-error').textContent = '';
    if (on) {
      link.value = '';
      document.exitPointerLock?.();
      // il tasto che l'ha aperto non deve finire scritto nel campo
      setTimeout(() => link.focus());
    } else {
      link.blur();
      n.canvas.requestPointerLock?.()?.catch?.(() => {});
    }
  };
  ask.addEventListener(
    'submit',
    (e) => {
      e.preventDefault();
      const id = youtubeId(link.value);
      if (!id) {
        $('tape-error').textContent = L(
          'Non sembra un link di YouTube.',
          'That doesn’t look like a YouTube link.',
          'No parece un enlace de YouTube.',
        );
        return;
      }
      n.play(id);
      setAsk(false);
    },
    opts,
  );
  // la canzone da file: si carica sul server, che la fa partire per tutti
  const pickFile = $('tape-file') as HTMLInputElement;
  const pickBtn = $('tape-pick') as HTMLButtonElement;
  pickBtn.addEventListener('click', () => pickFile.click(), opts);
  pickFile.addEventListener(
    'change',
    async () => {
      const f = pickFile.files?.[0];
      pickFile.value = ''; // così si può riscegliere lo stesso
      if (!f) return;
      const say = (t: string) => ($('tape-error').textContent = t);
      if (f.size > TAPE_MAX_MB * 1024 * 1024)
        return say(
          L(
            `Troppo grande: al massimo ${TAPE_MAX_MB} MB.`,
            `Too big: ${TAPE_MAX_MB} MB at most.`,
            `Demasiado grande: ${TAPE_MAX_MB} MB como mucho.`,
          ),
        );
      say('');
      pickBtn.disabled = true;
      pickBtn.textContent = L(
        'RIAVVOLGO IL NASTRO…',
        'REWINDING THE TAPE…',
        'REBOBINANDO LA CINTA…',
      );
      try {
        const r = await fetch('/api/tape', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/octet-stream',
            'X-Key': n.net.key,
            'X-Name': encodeURIComponent(f.name),
          },
          body: f,
          signal: n.signal,
        });
        if (r.ok) setAsk(false);
        else
          say(
            pick(
              ((await r.json().catch(() => null)) as { error?: Txt | string } | null)?.error ??
                L(
                  'Il file non è arrivato: riprova.',
                  'The file didn’t arrive: try again.',
                  'El archivo no ha llegado: vuelve a probar.',
                ),
            ),
          );
      } catch {
        say(
          L(
            'Il file non è arrivato: riprova.',
            'The file didn’t arrive: try again.',
            'El archivo no ha llegado: vuelve a probar.',
          ),
        );
      }
      pickBtn.disabled = false;
      pickBtn.textContent = L('♫ SCEGLI UN FILE', '♫ PICK A FILE', '♫ ELIGE UN ARCHIVO');
    },
    opts,
  );
  $('tape-no').addEventListener('click', () => setAsk(false), opts);
  // mentre si scrive, i tasti restano nel foglietto: niente clacson né marce
  for (const t of ['keydown', 'keyup'] as const)
    ask.addEventListener(
      t,
      (e) => {
        e.stopPropagation();
        if ((e as KeyboardEvent).code === 'Escape') setAsk(false);
      },
      opts,
    );
  return {
    get open() {
      return askOpen;
    },
    set: setAsk,
    dispose() {
      askOpen = false;
      ask.classList.add('hidden');
    },
  };
}
