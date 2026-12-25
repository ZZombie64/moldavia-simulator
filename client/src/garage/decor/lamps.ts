import { L } from '@game/shared';
import { sfx } from '../../audio/sfx';
import { dimmer, type Animate } from './live';

/** le lucine: tutte accese, a gruppi alterni, a rincorrersi, spente */
export const fairy: Animate = (b) => {
  const sets = [0, 1, 2, 3].map((i) => b.tags[`l${i}`]!);
  const dim = dimmer(b);
  return {
    // un po' più in basso di dove sono: ci si arriva anche col soffitto alto
    look: [0.03, -0.45, 0],
    prompt: (n) =>
      n === 3
        ? L('E · accendi le lucine', 'E · turn on the lights', 'E · enciende las luces')
        : n === 2
          ? L('E · spegni le lucine', 'E · turn off the lights', 'E · apaga las luces')
          : L(
              'E · cambia gioco di luci',
              'E · change light pattern',
              'E · cambia el juego de luces',
            ),
    update(t, _, n) {
      let on = 0;
      sets.forEach((s, i) => {
        s.visible =
          n === 0
            ? true
            : n === 1
              ? i % 2 === Math.floor(t * 1.4) % 2
              : n === 2 && Math.floor(t * 4) % 4 === i;
        if (s.visible) on++;
      });
      dim(n === 0 ? 1 : on * 0.35);
    },
    used: () => sfx.pickClick(),
  };
};

/** l'insegna: fissa (con una lettera che ogni tanto cede), una lettera per volta, a lampi, spenta */
export const neon: Animate = (b) => {
  const parts = [0, 1, 2, 3, 4, 5].map((i) => b.tags[`n${i}`]!);
  const dim = dimmer(b);
  return {
    look: [0.1, -0.4, 0],
    prompt: (n) =>
      n === 3
        ? L('E · accendi l’insegna', 'E · turn on the sign', 'E · enciende el letrero')
        : n === 2
          ? L('E · spegni l’insegna', 'E · turn off the sign', 'E · apaga el letrero')
          : L('E · cambia l’insegna', 'E · change the sign', 'E · cambia el letrero'),
    update(t, _, n) {
      const step = Math.floor(t * 2.5) % 9;
      // la penultima lettera frigge: tre secondi ogni undici
      const bad = t % 11 < 3 && Math.sin(t * 41) + Math.sin(t * 23) > 0.25;
      let on = 0;
      parts.forEach((p, i) => {
        p.visible =
          n === 0
            ? !(i === 3 && bad)
            : n === 1
              ? step >= i || step === 8
              : n === 2 && Math.floor(t * 1.6) % 2 === (i === 5 ? 1 : 0);
        if (p.visible) on++;
      });
      dim(on / parts.length);
    },
    used: () => sfx.pickClick(),
  };
};
