import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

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
    build(k) {
      k.cyl(0, 0, -0.015, 0.0115, 0.035, [0.82, 0.56, 0.28], { rot: ALONG });
      k.cyl(0, 0, -0.07, 0.011, 0.078, [0.95, 0.94, 0.9], { rot: ALONG });
      k.cyl(0, 0, -0.114, 0.0105, 0.014, [0.45, 0.44, 0.42], { rot: ALONG }); // cenere
      k.blob(0, 0, -0.121, 0.01, 0.01, 0.008, [1, 0.42, 0.1], { layer: 'glow', tag: 'brace' });
    },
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
    name: 'Lampo alla bocca (guarda verso +z): pistola, vampa della doppietta, fumo',
    cat: 'garage',
    variants: ['lampo', 'vampa', 'fumo'],
    build(k) {
      const g = { layer: 'glow' as const };
      if (k.variant === 'fumo') {
        for (let i = 0; i < 4; i++)
          k.blob(
            (i % 2) * 0.08 - 0.04,
            0.05 * i,
            (i >> 1) * 0.08 - 0.04,
            0.09,
            0.09,
            0.09,
            [0.75, 0.73, 0.7],
          );
        return;
      }
      if (k.variant === 'vampa') {
        // una palla di fuoco a strati e lingue storte: più larga che lunga
        k.blob(0, 0, 0.1, 0.1, 0.1, 0.16, [1, 0.97, 0.8], g);
        k.blob(0, 0, 0.26, 0.17, 0.16, 0.2, [1, 0.8, 0.3], g);
        k.blob(0.03, 0.02, 0.46, 0.13, 0.12, 0.2, [1, 0.5, 0.12], g);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + k.rnd() * 0.4;
          const l = 0.16 + k.rnd() * 0.16;
          k.box(
            Math.cos(a) * 0.15,
            Math.sin(a) * 0.15,
            0.24 + k.rnd() * 0.14,
            l,
            0.045,
            0.07,
            i % 2 ? [1, 0.62, 0.15] : [1, 0.85, 0.4],
            { ...g, rot: [0, -0.6, a] },
          );
        }
        for (let i = 0; i < 6; i++) {
          const a = i * 2.4;
          k.blob(
            Math.cos(a) * 0.2,
            Math.sin(a) * 0.2,
            0.5 + i * 0.05,
            0.016,
            0.016,
            0.03,
            [1, 0.75, 0.3],
            g,
          ); // scintille
        }
        return;
      }
      // stella storta a cinque punte con il cuore bianco
      k.blob(0, 0, 0.07, 0.05, 0.05, 0.09, [1, 0.98, 0.85], g);
      k.blob(0, 0, 0.16, 0.06, 0.06, 0.13, [1, 0.8, 0.3], g);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const l = 0.1 + (i % 3) * 0.035;
        k.box(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.07, l, 0.026, 0.035, [1, 0.62, 0.16], {
          ...g,
          rot: [0, -0.35, a],
        });
      }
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
    name: 'Segno sul muro: buco della pallottola o di un pallino (schiena al muro a x = 0)',
    cat: 'garage',
    variants: ['pistola', 'fucile'],
    build(k) {
      const r = k.variant === 'fucile' ? 0.034 : 0.05;
      const P: RGB = [0.78, 0.75, 0.68];
      // intonaco saltato a scaglie, il bordo in rilievo, il buco
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + k.rnd();
        k.blob(
          0.001,
          Math.cos(a) * r * 0.55,
          Math.sin(a) * r * 0.55,
          0.004,
          r * (0.6 + k.rnd() * 0.5),
          r * (0.5 + k.rnd() * 0.5),
          P,
        );
      }
      k.cyl(0.005, 0, 0, r * 0.62, 0.004, [0.42, 0.39, 0.35], { rot: ACROSS });
      k.cyl(0.0075, 0, 0, r * 0.36, 0.004, HOLE, { rot: ACROSS });
      if (k.variant === 'pistola')
        for (let i = 0; i < 4; i++) {
          const a = i * 1.7 + k.rnd();
          k.box(
            0.003,
            Math.cos(a) * r * 1.6,
            Math.sin(a) * r * 1.6,
            0.003,
            r * 1.7,
            0.005,
            [0.3, 0.28, 0.26],
            { rot: [a, 0, 0] },
          ); // crepe
        }
    },
  },
  {
    id: 'sangue',
    name: 'Sangue di plastilina: goccia che vola, schizzo su muro e pavimento, pozza (schiena a x = 0)',
    cat: 'garage',
    variants: ['goccia', 'schizzo', 'pozza'],
    build(k) {
      const RED: RGB = [0.5, 0.03, 0.03];
      const DEEP: RGB = [0.34, 0.015, 0.02];
      const WET: RGB = [0.72, 0.12, 0.1];
      if (k.variant === 'goccia') {
        // allungata lungo z (gunfx la gira nel verso in cui vola), con un puntino lucido
        k.blob(0, 0, 0, 0.022, 0.022, 0.034, RED);
        k.blob(0.008, 0.012, 0.008, 0.008, 0.007, 0.01, WET);
        return;
      }
      const pool = k.variant === 'pozza';
      const R = pool ? 0.42 : 0.1;
      // una macchia in mezzo, lobi attorno, gocce staccate
      k.blob(0.002, 0, 0, pool ? 0.012 : 0.007, R * 0.75, R * 0.8, DEEP);
      for (let i = 0; i < (pool ? 8 : 6); i++) {
        const a = (i / (pool ? 8 : 6)) * Math.PI * 2 + k.rnd();
        const d = R * (0.5 + k.rnd() * 0.35);
        const s = R * (0.3 + k.rnd() * 0.25);
        k.blob(
          0.001,
          Math.cos(a) * d,
          Math.sin(a) * d,
          pool ? 0.011 : 0.006,
          s,
          s * (0.7 + k.rnd() * 0.5),
          i % 3 ? DEEP : RED,
        );
      }
      for (let i = 0; i < (pool ? 5 : 7); i++) {
        const a = k.rnd() * Math.PI * 2;
        const d = R * (1.2 + k.rnd() * 1.1);
        const s = R * (0.07 + k.rnd() * 0.1);
        k.blob(0.002, Math.cos(a) * d, Math.sin(a) * d, 0.005, s, s, RED);
      }
      // le code a raggiera: le gocce partite di lato, sottili e lunghe
      if (!pool)
        for (let i = 0; i < 5; i++) {
          const a = k.rnd() * Math.PI * 2;
          const d = R * (1 + k.rnd() * 0.5);
          k.blob(0.0015, Math.cos(a) * d, Math.sin(a) * d, 0.004, R * 0.06, R * 0.35, DEEP, {
            rot: [a - Math.PI / 2, 0, 0],
          });
        }
      // la pozza ha il riflesso bagnato
      if (pool)
        k.blob(0.006, R * 0.15, -R * 0.1, 0.004, R * 0.25, R * 0.12, WET, { rot: [0.5, 0, 0] });
      // sul muro cola
      if (!pool)
        for (let i = 0; i < 2; i++)
          k.blob(
            0.003,
            -R * (0.8 + k.rnd() * 0.9),
            (k.rnd() - 0.5) * R,
            0.005,
            R * 0.6,
            R * 0.09,
            DEEP,
          );
    },
  },
  {
    id: 'scheggia',
    name: 'Scheggia che salta: intonaco, legno, scintilla',
    cat: 'garage',
    variants: ['intonaco', 'legno', 'scintilla'],
    build(k) {
      if (k.variant === 'scintilla')
        k.box(0, 0, 0, 0.012, 0.012, 0.05, [1, 0.8, 0.35], { layer: 'glow' });
      else if (k.variant === 'legno')
        k.box(0, 0, 0, 0.014, 0.012, 0.07, C.lightWood, { rot: [0, 0.3, 0.2] });
      else k.box(0, 0, 0, 0.034, 0.016, 0.028, [0.82, 0.79, 0.72], { rot: [0.3, 0.2, 0.5] });
    },
  },
  {
    id: 'scia-colpo',
    name: 'La scia della pallottola (lunga 1 m verso -z, si stira)',
    cat: 'garage',
    front: '-z',
    build(k) {
      k.box(0, 0, -0.5, 0.008, 0.008, 1, [1, 0.88, 0.55], { layer: 'glow' });
    },
  },
]);
