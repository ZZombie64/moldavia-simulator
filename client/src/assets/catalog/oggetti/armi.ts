import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// Le armi dell'Armato e tutto quello che succede quando spara (combat/gunfx.ts).
// Armi: canna verso -z, origine all'impugnatura, pezzi mobili con etichetta e perno:
//   pistola (una rivoltella): tamburo, cane, grilletto · doppietta: canne (si aprono sulla bascula), cani
// Punti: bocca (da dove escono lampo e fumo), finestra (da dove saltano i bossoli).

const STEEL: RGB = [0.2, 0.21, 0.24];
const STEEL_L: RGB = [0.33, 0.35, 0.39];
const WORN: RGB = [0.56, 0.57, 0.58];
const HOLE: RGB = [0.02, 0.02, 0.02];
const BRASS: RGB = [0.82, 0.62, 0.24];
const WALNUT: RGB = [0.42, 0.22, 0.1];
const TAPE: RGB = [0.09, 0.09, 0.1];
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
    build(k) {
      // ---- canne e astina: ruotano sul perno della bascula ----
      const b = { tag: 'canne' };
      k.anchor('canne', 0, 0.028, -0.085);
      for (const x of [-1, 1]) {
        k.cyl(x * 0.0205, 0.056, -0.255, 0.0195, 0.35, STEEL, { ...b, rot: ALONG });
        k.cyl(x * 0.0205, 0.056, -0.428, 0.0212, 0.012, WORN, { ...b, rot: ALONG }); // bocca segata, ancora lucida
        k.cyl(x * 0.0205, 0.056, -0.4355, 0.0155, 0.005, HOLE, { ...b, rot: ALONG });
        k.cyl(x * 0.0205, 0.056, -0.0785, 0.0135, 0.004, BRASS, { ...b, rot: ALONG }); // fondelli delle cartucce
        k.cyl(x * 0.0205, 0.056, -0.0762, 0.004, 0.003, WORN, { ...b, rot: ALONG }); // inneschi
      }
      k.box(0, 0.074, -0.255, 0.009, 0.006, 0.345, STEEL_L, b); // bindella
      for (let i = 0; i < 9; i++)
        k.box(0, 0.0775, -0.11 - i * 0.036, 0.008, 0.0016, 0.004, STEEL, b);
      k.blob(0, 0.081, -0.418, 0.0045, 0.0045, 0.0045, BRASS, b); // mirino
      k.box(0, 0.054, -0.34, 0.083, 0.044, 0.012, STEEL_L, b); // fascetta
      k.box(0, 0.028, -0.195, 0.05, 0.026, 0.17, WALNUT, b);
      k.blob(0, 0.026, -0.282, 0.025, 0.014, 0.02, WALNUT, b);
      for (const x of [-1, 1])
        for (let i = 0; i < 6; i++)
          k.box(x * 0.0258, 0.027, -0.135 - i * 0.024, 0.0016, 0.022, 0.003, [0.22, 0.11, 0.05], {
            ...b,
            layer: 'decal',
            rot: [0.6, 0, 0],
          });
      // ---- bascula incisa ----
      k.box(0, 0.046, -0.042, 0.06, 0.056, 0.07, WORN);
      k.box(0, 0.074, -0.03, 0.03, 0.01, 0.06, STEEL_L);
      for (const x of [-1, 1]) {
        k.box(x * 0.0305, 0.042, -0.035, 0.003, 0.04, 0.074, [0.48, 0.49, 0.5]); // cartella
        k.blob(x * 0.032, 0.047, -0.044, 0.0018, 0.008, 0.015, STEEL_L); // l'anatra incisa, più o meno
        k.blob(x * 0.032, 0.054, -0.057, 0.0018, 0.005, 0.005, STEEL_L);
        for (const [y, z] of [
          [0.03, -0.062],
          [0.032, -0.008],
        ] as const)
          k.cyl(x * 0.0322, y, z, 0.0036, 0.002, STEEL, { rot: ACROSS });
        // cani esterni, come quelli di una volta
        k.box(x * 0.019, 0.083, -0.005, 0.009, 0.03, 0.01, STEEL, {
          tag: 'cani',
          rot: [-0.45, 0, 0],
        });
        k.cyl(x * 0.019, 0.096, 0.004, 0.006, 0.012, STEEL_L, { tag: 'cani', rot: ACROSS });
      }
      k.anchor('cani', 0, 0.07, -0.008);
      k.box(0.003, 0.083, 0.012, 0.01, 0.006, 0.036, STEEL_L, { rot: [0, 0.25, 0] }); // chiave d'apertura
      // ---- due grilletti e ponticello ----
      for (const z of [-0.045, -0.024])
        k.box(0, 0.008, z, 0.006, 0.024, 0.005, WORN, { rot: [0.35, 0, 0] });
      k.part('torus', 0, 0.006, -0.034, 0.031, 0.021, 0.03, STEEL_L, { rot: [0, Math.PI / 2, 0] });
      // ---- calcio segato: noce, nastro isolante, tacche ----
      const g: [number, number, number] = [0.52, 0, 0];
      k.box(0, 0.032, 0.018, 0.04, 0.046, 0.06, WALNUT, { rot: [0.25, 0, 0] });
      k.box(0, 0.002, 0.058, 0.038, 0.056, 0.09, WALNUT, { rot: g });
      k.blob(0, -0.024, 0.1, 0.023, 0.032, 0.026, [0.55, 0.36, 0.2], { rot: g }); // il taglio della sega, chiaro
      for (const z of [0.052, 0.064, 0.077])
        k.box(0, 0.006 - (z - 0.052) * 0.6, z, 0.043, 0.06, 0.0105, TAPE, { rot: g });
      k.box(0.0215, -0.012, 0.072, 0.006, 0.014, 0.02, TAPE, { rot: [0.9, 0, 0.2] }); // il nastro che si scolla
      for (let i = 0; i < 4; i++)
        k.box(
          -0.0202,
          0.03 - i * 0.002,
          0.012 + i * 0.007,
          0.002,
          0.014,
          0.002,
          [0.75, 0.55, 0.35],
          { layer: 'decal', rot: [0.25, 0, 0] },
        );
      // tre cartucce di scorta infilate in un elastico sul fianco
      k.box(-0.034, 0.048, -0.034, 0.003, 0.012, 0.062, TAPE);
      for (let i = 0; i < 3; i++) {
        k.cyl(-0.042, 0.048, -0.054 + i * 0.02, 0.0082, 0.036, SHELL);
        k.cyl(-0.042, 0.0275, -0.054 + i * 0.02, 0.0088, 0.008, BRASS);
      }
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
