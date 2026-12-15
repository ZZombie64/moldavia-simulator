import { defineAssets } from '../../kit';

// La nuvola di fumo rosso in cui spariscono i bambini colpiti o investiti (deciso da Phil, 15 dicembre: prima nera,
// poi rossa): nessuno si fa male, il bambino non c'è più. Uno sbuffo fatto di palle rosse; npc/streetBodies.ts ne
// lancia una decina, che salgono, si gonfiano e svaniscono.

export const FUMO = defineAssets([
  {
    id: 'fumo-rosso',
    name: 'Sbuffo di fumo rosso, denso (un pezzo della nuvola in cui spariscono i bambini)',
    cat: 'garage',
    build(k) {
      // origine al centro, largo circa mezzo metro
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = 0.09 + k.rnd() * 0.06;
        k.blob(Math.cos(a) * 0.12, (i % 3) * 0.06 - 0.06, Math.sin(a) * 0.12, r, r * 0.9, r, [
          0.75 + k.rnd() * 0.2,
          0.08 + k.rnd() * 0.06,
          0.07,
        ]);
      }
      k.blob(0, 0.02, 0, 0.16, 0.14, 0.16, [0.55, 0.05, 0.05]);
    },
  },
]);
