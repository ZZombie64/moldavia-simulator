import { defineAssets } from '../../kit';

// La nuvola di fumo nero in cui spariscono i bambini colpiti o investiti (deciso da Phil, 15 dicembre): nessuno si
// fa male, il bambino non c'è più. Uno sbuffo fatto di palle scure; npc/streetBodies.ts ne lancia una decina, che
// salgono, si gonfiano e svaniscono.

export const FUMO = defineAssets([
  {
    id: 'fumo-nero',
    name: 'Sbuffo di fumo nero, denso (un pezzo della nuvola in cui spariscono i bambini)',
    cat: 'garage',
    build(k) {
      // origine al centro, largo circa mezzo metro
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = 0.09 + k.rnd() * 0.06;
        k.blob(Math.cos(a) * 0.12, (i % 3) * 0.06 - 0.06, Math.sin(a) * 0.12, r, r * 0.9, r, [
          0.04 + k.rnd() * 0.03,
          0.035,
          0.05,
        ]);
      }
      k.blob(0, 0.02, 0, 0.16, 0.14, 0.16, [0.02, 0.02, 0.025]);
    },
  },
]);
