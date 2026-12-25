import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// Le armi dell'Armato e tutto quello che succede quando spara (combat/gunfx.ts).
// Armi: canna verso -z, origine all'impugnatura, pezzi mobili con etichetta e perno:
//   pistola (una rivoltella): tamburo, cane, grilletto · doppietta: canne (si aprono sulla bascula), cani
// Punti: bocca (da dove escono lampo e fumo), finestra (da dove saltano i bossoli).

const HOLE: RGB = [0.02, 0.02, 0.02];
const BRASS: RGB = [0.82, 0.62, 0.24];
const SHELL: RGB = [0.72, 0.13, 0.1];
/** cilindro coricato lungo z */
const ALONG: [number, number, number] = [Math.PI / 2, 0, 0];
/** cilindro coricato lungo x */
const ACROSS: [number, number, number] = [0, 0, Math.PI / 2];

export const ARMI = defineAssets([
  {
    // la rivoltella dell'Armato (Davide, 16 dicembre; prima una pistola col carrello): cinque colpi nel tamburo,
    // che gira di un quinto a ogni colpo. L'id resta 'pistola', come l'arma in shared/src/gear.ts
    id: 'pistola',
    name: 'Rivoltella dell’Armato: tamburo, cane e grilletto si muovono',
    cat: 'garage',
    front: '-z',
    // in Blender (fred, 16 dicembre): blender/arsenale/arsenale.py. Pezzi tamburo, cane e grilletto, ognuno col
    // suo perno; punti bocca e finestra
    build: (k) => k.model('pistola'),
  },
  {
    id: 'doppietta',
    name: 'Doppietta a canne mozze: si apre sulla bascula',
    cat: 'garage',
    front: '-z',
    // fatto in Blender (blender/casa/officina.py); i pezzi canne e cani girano sui loro perni
    build(k) {
      k.model('doppietta');
      k.anchor('bocca', 0, 0.056, -0.445);
      k.anchor('finestra', 0, 0.07, -0.07);
    },
  },

  // ---------------- quello che esce dalla canna ----------------
  {
    id: 'sigaretta',
    name: 'Sigaretta accesa (origine al filtro, punta verso -z)',
    cat: 'garage',
    front: '-z',
    build: (k) => k.model('sigaretta'),
  },
  {
    id: 'fumo-abitacolo',
    name: 'Fumo dentro la macchina, visto da fuori',
    cat: 'veicoli',
    build(k) {
      const g = { layer: 'glass' as const };
      for (const [x, y, z, r] of [
        [0.5, 0.95, -0.3, 0.3],
        [0.45, 1.0, 0.32, 0.28],
        [0, 1.02, 0, 0.36],
        [-0.45, 0.98, -0.32, 0.3],
        [-0.5, 1.02, 0.3, 0.29],
        [-0.1, 0.86, -0.36, 0.27],
        [0.05, 0.88, 0.37, 0.26],
        [-0.85, 0.94, 0, 0.27],
      ] as const)
        k.blob(x, y, z, r, r * 0.8, r, [0.78, 0.77, 0.73], g);
    },
  },
  {
    id: 'lampo-sparo',
    name: 'Lampo alla bocca (guarda verso +z): pistola, vampa della doppietta, lo sbuffo di fumo',
    cat: 'garage',
    variants: ['lampo', 'vampa', 'fumo'],
    // in Blender (blender/spari/spari.py): lampo e vampa in tre forme; il fumo lo disegna render/smoke.ts
    build(k) {
      if (k.variant === 'fumo') k.model('lampo-sparo', 'fumo');
      else k.model('lampo-sparo', `${k.variant}${k.pick([1, 2, 3])}`);
    },
  },
  {
    id: 'bossolo',
    name: 'Bossolo della pistola / cartuccia della doppietta',
    cat: 'garage',
    variants: ['pistola', 'fucile'],
    build(k) {
      if (k.variant === 'fucile') {
        k.cyl(0, 0.008, 0, 0.012, 0.048, SHELL, { rot: ALONG });
        k.cyl(0, 0.008, 0.026, 0.0132, 0.014, BRASS, { rot: ALONG });
        k.cyl(0, 0.008, -0.025, 0.009, 0.004, HOLE, { rot: ALONG });
        return;
      }
      k.cyl(0, 0.005, 0, 0.0062, 0.024, BRASS, { rot: ALONG });
      k.cyl(0, 0.005, -0.0125, 0.0042, 0.002, HOLE, { rot: ALONG });
    },
  },
  {
    id: 'foro-colpo',
    name: 'Segno del colpo (schiena a x = 0): nell’intonaco la pallottola e il pallino, nel legno, nel ferro',
    cat: 'garage',
    variants: ['pistola', 'fucile', 'legno', 'ferro'],
    // in Blender (blender/spari/spari.py); la vena del legno è in verticale
    build(k) {
      const shapes = { pistola: [1, 2, 3, 4], ferro: [1, 2] }[k.variant] ?? [1, 2, 3];
      k.model('foro-colpo', `${k.variant}${k.pick(shapes)}`);
    },
  },
  {
    id: 'sangue',
    name: 'Sangue di plastilina: goccia che vola, schizzo su muro e pavimento, pozza (schiena a x = 0)',
    cat: 'garage',
    variants: ['goccia', 'schizzo', 'pozza'],
    build(k) {
      // schizzo e pozza in Blender (blender/spari/spari.py); la goccia è un chicco che dura un attimo
      if (k.variant === 'schizzo') return k.model('sangue', `schizzo${k.pick([1, 2, 3, 4, 5])}`);
      if (k.variant === 'pozza') return k.model('sangue', `pozza${k.pick([1, 2, 3])}`);
      // allungata lungo z (gunfx la gira nel verso in cui vola), con un puntino lucido
      k.blob(0, 0, 0, 0.022, 0.022, 0.034, [0.5, 0.03, 0.03]);
      k.blob(0.008, 0.012, 0.008, 0.008, 0.007, 0.01, [0.72, 0.12, 0.1]);
    },
  },
  {
    id: 'scheggia',
    name: 'Scheggia che salta: intonaco, legno, scintilla, goccia d’acqua',
    cat: 'garage',
    variants: ['intonaco', 'legno', 'scintilla', 'acqua'],
    build(k) {
      // scintilla e goccia sono un paio di pixel lunghi z, che gunfx stira; i pezzi veri sono in Blender
      if (k.variant === 'scintilla')
        k.box(0, 0, 0, 0.006, 0.006, 0.06, [1, 0.8, 0.35], { layer: 'glow' });
      else if (k.variant === 'acqua') k.blob(0, 0, 0, 0.016, 0.016, 0.03, [0.66, 0.8, 0.82]);
      else k.model('scheggia', `${k.variant}${k.pick([1, 2, 3])}`);
    },
  },
  {
    id: 'foglia-vento',
    name: 'Foglia secca (o cartaccia, tinta di grigio) che gira nel vento (render/litter.ts)',
    cat: 'cortile',
    build: (k) => k.model('foglia-vento'),
  },
  {
    id: 'scia-colpo',
    name: 'La scia della pallottola (lunga 1 m verso -z, si stira)',
    cat: 'garage',
    front: '-z',
    build(k) {
      k.box(0, 0, -0.5, 0.005, 0.005, 1, [1, 0.88, 0.55], { layer: 'glow' });
    },
  },
]);
