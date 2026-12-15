import { defineAssets } from '../../kit';

// La nebbiolina rossa in cui spariscono i bambini colpiti o investiti (deciso da Phil, 15 dicembre: prima fumo nero,
// poi rosso, poi più leggero, «a mo' di nebbiolina»): nessuno si fa male, il bambino non c'è più. Un batuffolo
// largo e schiacciato, trasparente; npc/streetBodies.ts ne sparge una ventina che si allargano piano e sfumano.

export const FUMO = defineAssets([
  {
    id: 'fumo-rosso',
    name: 'Batuffolo di nebbiolina rossa, trasparente (un pezzo della nebbia in cui spariscono i bambini)',
    cat: 'garage',
    build(k) {
      // origine al centro, largo circa mezzo metro e basso: la nebbia sta giù
      const glass = { layer: 'glass' as const };
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + k.rnd();
        const r = 0.12 + k.rnd() * 0.06;
        k.blob(
          Math.cos(a) * 0.14,
          k.rnd() * 0.05,
          Math.sin(a) * 0.14,
          r,
          r * 0.55,
          r,
          [0.95, 0.25 + k.rnd() * 0.12, 0.25 + k.rnd() * 0.08],
          glass,
        );
      }
      k.blob(0, 0.02, 0, 0.2, 0.1, 0.2, [0.9, 0.2, 0.2], glass);
    },
  },
]);
