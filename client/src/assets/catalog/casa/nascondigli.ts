import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// I nascondigli dei soldi delle villette (docs/design.md, «Le villette»): si frugano come i cassetti
// (items/drawers.ts), chiusi o aperti. Fatti in codice. Origine a terra, davanti = +x.
// - il materasso della nonna: la toppa ricucita sul fianco del materasso (il letto è `letto-singolo`, alto 0,48);
// - la scatola di latta dei bottoni, sul tavolo della cucina;
// - l'icona appesa che copre un buco nel muro (la schiena contro il muro a x = 0).

const GOLD: RGB = [0.8, 0.62, 0.25];
const TIN: RGB = [0.22, 0.34, 0.58];
const HOLE: RGB = [0.07, 0.06, 0.05];
const WOOL: RGB = [0.86, 0.84, 0.76];
const FLAT: [number, number, number] = [0, 0, Math.PI / 2];

export const NASCONDIGLI = defineAssets([
  {
    id: 'materasso-nonna',
    name: 'Toppa ricucita nel materasso della nonna (aperta: la lana fuori)',
    cat: 'camera',
    variants: ['chiuso', 'aperto'],
    build(k) {
      const open = k.variant === 'aperto';
      // la toppa sul fianco del materasso, di un'altra stoffa, coi punti grossi
      if (!open) {
        k.box(0.006, 0.48, 0, 0.01, 0.1, 0.3, [0.62, 0.5, 0.42]);
        for (const z of [-0.12, -0.04, 0.04, 0.12])
          k.box(0.012, 0.48, z, 0.004, 0.11, 0.008, [0.3, 0.2, 0.16], { layer: 'decal' });
        return;
      }
      // scucita: lo strappo scuro, la toppa che pende, la lana che esce
      k.box(0.004, 0.48, 0, 0.008, 0.08, 0.28, HOLE, { layer: 'decal' });
      k.box(0.02, 0.37, 0.05, 0.01, 0.12, 0.3, [0.62, 0.5, 0.42], { rot: [0.5, 0, 0.2] });
      k.blob(0.03, 0.49, -0.06, 0.03, 0.04, 0.06, WOOL);
      k.blob(0.035, 0.47, 0.07, 0.025, 0.035, 0.05, WOOL);
    },
  },
  {
    id: 'scatola-bottoni',
    name: 'Scatola di latta dei bottoni (aperta: i bottoni)',
    cat: 'cucina',
    variants: ['chiuso', 'aperto'],
    build(k) {
      const open = k.variant === 'aperto';
      k.post(0, 0, 0, 0.11, 0.07, TIN);
      k.post(0, 0.068, 0, 0.1, 0.004, [0.85, 0.78, 0.5]);
      if (!open) {
        // il coperchio coi fiori dipinti
        k.post(0, 0.07, 0, 0.115, 0.02, TIN);
        k.cyl(0, 0.091, 0, 0.07, 0.002, [0.8, 0.3, 0.3], { layer: 'decal' });
        return;
      }
      // il coperchio appoggiato di fianco, in piedi, e i bottoni
      k.cyl(0, 0.12, 0.15, 0.115, 0.02, TIN, { rot: [Math.PI / 2, 0, 0] });
      const BUTTONS: RGB[] = [C.black, [0.8, 0.2, 0.2], [0.9, 0.9, 0.85], [0.3, 0.5, 0.3]];
      BUTTONS.forEach((c, i) =>
        k.cyl(-0.05 + i * 0.03, 0.073, (i % 2) * 0.05 - 0.06, 0.012, 0.004, c),
      );
    },
  },
  {
    id: 'icona-nascondiglio',
    name: 'Icona col lumino che copre un buco nel muro (aperta: spostata, il buco in vista)',
    cat: 'camera',
    variants: ['chiuso', 'aperto'],
    build(k) {
      const open = k.variant === 'aperto';
      // aperta: l'icona è staccata dal chiodo e appoggiata di lato, il buco nel muro si vede
      const dz = open ? 0.36 : 0;
      const dy = open ? -0.08 : 0;
      if (open) k.box(0.004, 1.78, 0, 0.008, 0.24, 0.2, HOLE, { layer: 'decal' });
      k.box(0.02, 1.78 + dy, dz, 0.035, 0.42, 0.32, GOLD);
      k.box(0.041, 1.78 + dy, dz, 0.008, 0.34, 0.24, [0.42, 0.16, 0.12], { layer: 'decal' });
      k.cyl(0.046, 1.85 + dy, dz, 0.07, 0.008, [0.9, 0.72, 0.3], { rot: FLAT });
      k.blob(0.05, 1.84 + dy, dz, 0.01, 0.05, 0.04, [0.72, 0.5, 0.36]);
      // l'asciugamano ricamato sopra, e la mensolina col lumino sotto (quella resta al muro)
      k.box(0.03, 2.02 + dy, dz, 0.02, 0.05, 0.48, C.linen);
      k.block(0, 0.12, 1.48, 1.5, -0.1, 0.1, C.darkWood);
      k.post(0.06, 1.5, 0, 0.025, 0.06, [0.7, 0.12, 0.1]);
      k.post(0.06, 1.56, 0, 0.008, 0.02, [1, 0.75, 0.35], { layer: 'glow' });
    },
  },
]);
