import { C, defineAssets } from '../../kit';
import type { RGB } from '../../../render/clay';

// La scala con la portinaia (docs/design.md, «Tipi di scala»; docs/persone-nuove.md punto 7), in Blender:
// la guardiola in blender/scale/guardiola.py, la portinaia in blender/gente/gente.py. Solo i modelli: nel
// gioco la scala la monta Phil.

/** i colori della portinaia: golf di lana marrone, vestaglia blu a fiori, fazzoletto rosso */
const PORTINAIA: Record<string, RGB> = {
  pelle: [0.86, 0.66, 0.56],
  maglia: [0.42, 0.3, 0.2],
  sotto: [0.32, 0.42, 0.62],
  fazzoletto: [0.62, 0.16, 0.16],
  capelli: [0.75, 0.74, 0.72],
};

export const SCALA_PORTINAIA = defineAssets([
  {
    // larga 1,2 (z), profonda 1 (x), alta 2,2; davanti (+x) il vetro con lo sportello, porta a vetri sul fianco -z
    // (pezzo porta, perno sul cardine). Punti: sedia (a terra sotto il sedile: l'origine della portinaia seduta, che
    // guarda +x) e telefono (sulla cornetta). Gli urti chiudono tutto tranne la porta. I vetri sono il pezzo `vetri`:
    // in città si lascia fuori (skip) e si mette guardiola-vetri, se no diventano scuri
    id: 'guardiola-portinaia',
    name: 'Guardiola a vetri della portinaia, col banco, il telefono e la lampada',
    cat: 'palazzo',
    variants: ['luce-accesa', 'luce-spenta'],
    build(k) {
      k.model('guardiola-portinaia');
      // il piatto di smalto sopra il banco: la luce le cade davanti, sulla faccia e sulle mani
      if (k.variant !== 'luce-spenta') k.light(0.4, 1.7, -0.27, C.bulb, 1.9, 2.6);
    },
  },
  {
    // solo le lastre della guardiola, trasparenti: un oggetto a parte, messo da game/booths.ts
    id: 'guardiola-vetri',
    name: 'I vetri della guardiola, da soli',
    cat: 'palazzo',
    build(k) {
      k.model('guardiola-portinaia', 'luce-accesa');
      const panes = k.parts.filter((p) => p.tag === 'vetri');
      k.parts.splice(0, k.parts.length, ...panes);
      k.anchors.length = 0;
    },
  },
  {
    // una persona come le altre (assets/gente.ts): n = altezza del sedile, o −1 in piedi. La testa sta dritta da
    // sveglia e va giù quando sonnecchia (game/porters.ts)
    id: 'portinaia',
    name: 'La portinaia: fazzoletto, golf lungo sulla vestaglia, occhiali sul naso',
    cat: 'persone',
    front: '-z',
    n: 0.45,
    build(k) {
      Object.assign(k.c, PORTINAIA);
      k.model('portinaia');
    },
  },
]);
