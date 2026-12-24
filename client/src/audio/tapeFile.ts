import { L } from '@game/shared';
import { toast } from '../ui/screens';
import { listenerPos, speaker } from './sfx';

// La cassetta da file: la canzone caricata da uno della banda, presa dal nostro server. Esce
// dall'altoparlante della macchina come le stazioni (da fuori si sente da che parte sta, e ovattata coi
// finestrini chiusi), e sta a tempo con gli altri come fa quella di YouTube (tape.ts).

const RANGE = 26;

export function createTapeFile() {
  let el: HTMLAudioElement | null = null;
  let out: ReturnType<typeof speaker> = null;
  let loaded = '';
  let url = '';
  let ready = false;
  let checkAt = 0;

  /** si scarica tutta prima di suonare: così si può saltare al punto giusto */
  const load = async (id: string) => {
    loaded = id;
    ready = false;
    el!.pause();
    try {
      const r = await fetch(`/api/tape/${id}`);
      if (!r.ok) throw new Error(String(r.status));
      const blob = await r.blob();
      if (loaded !== id) return; // intanto ne hanno messa un'altra
      URL.revokeObjectURL(url);
      el!.src = url = URL.createObjectURL(blob);
      ready = true;
      checkAt = 0;
    } catch {
      if (loaded === id)
        toast(
          L(
            'La cassetta si è inceppata: rimettetela.',
            'The tape got jammed: put it back in.',
            'La cinta se ha atascado: volved a ponerla.',
          ),
        );
    }
  };

  return {
    update(
      song: { id: string; t: number } | null,
      inside: boolean,
      at: { x: number; y: number; z: number },
      open: number,
    ) {
      const l = listenerPos();
      const dist = inside ? 0 : Math.hypot(at.x - l.x, at.y - l.y, at.z - l.z);
      if (!song || dist >= RANGE) {
        if (el && !el.paused) el.pause();
        return;
      }
      if (!el) {
        const a = new Audio();
        out = speaker(a);
        if (!out) return; // l'audio parte col primo clic
        el = a;
        el.loop = true;
        el.onerror = () =>
          toast(
            L(
              'Questo file non si riesce a suonare: prova con un MP3.',
              'This file can’t be played: try an MP3.',
              'Este archivo no se puede reproducir: prueba con un MP3.',
            ),
          );
      }
      if (song.id !== loaded) void load(song.id);
      out!.set(inside ? null : [at.x, at.y, at.z], RANGE, open);
      const now = performance.now();
      if (!ready || now < checkAt || el.error || !el.duration) return;
      if (song.t < 0) return; // il server dà a tutti un attimo per scaricarla
      checkAt = now + 1000;
      // finita, ricomincia da capo: per tutti nello stesso momento
      const len = el.duration;
      const want = song.t % len;
      const off = Math.abs(el.currentTime - want);
      if (off > 0.4 && len - off > 0.4) el.currentTime = want;
      if (el.paused) void el.play().catch(() => {});
    },
    /** per le prove */
    debug: () => ({
      loaded,
      ready,
      playing: !!el && !el.paused,
      t: el?.currentTime,
      len: el?.duration,
      err: el?.error?.message,
    }),
  };
}
