import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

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
    build(k) {
      // ---- canna, con la costola sopra e il mirino ----
      k.cyl(0, 0.071, -0.142, 0.0095, 0.11, STEEL, { rot: ALONG });
      k.cyl(0, 0.071, -0.1975, 0.0055, 0.004, HOLE, { rot: ALONG });
      k.box(0, 0.082, -0.142, 0.006, 0.006, 0.108, STEEL_L); // costola
      k.box(0, 0.089, -0.19, 0.004, 0.012, 0.012, STEEL_L, { rot: [-0.3, 0, 0] }); // mirino
      k.box(0, 0.059, -0.122, 0.008, 0.01, 0.07, STEEL); // l'astina dell'estrattore sotto la canna
      k.box(0.0098, 0.071, -0.15, 0.0012, 0.005, 0.05, WORN, { layer: 'decal' }); // scritta consumata
      // ---- telaio attorno al tamburo ----
      k.box(0, 0.088, -0.046, 0.018, 0.008, 0.062, STEEL); // ponte sopra il tamburo
      k.box(0, 0.032, -0.046, 0.02, 0.01, 0.062, STEEL); // sotto
      k.box(0, 0.06, -0.08, 0.02, 0.062, 0.012, STEEL); // davanti, dove si attacca la canna
      k.box(0, 0.06, -0.008, 0.024, 0.062, 0.018, STEEL); // dietro, il castello
      k.box(0, 0.093, -0.003, 0.012, 0.006, 0.012, STEEL_L); // tacca di mira, una scanalatura
      k.cyl(-0.0125, 0.06, -0.03, 0.0045, 0.003, WORN, { rot: ACROSS }); // la leva che apre il tamburo
      // ---- tamburo: cinque camere, gira attorno alla canna ----
      const t = { tag: 'tamburo' };
      k.anchor('tamburo', 0, 0.06, -0.046);
      k.cyl(0, 0.06, -0.046, 0.0205, 0.052, STEEL_L, { ...t, rot: ALONG });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const x = Math.sin(a) * 0.0125,
          y = 0.06 + Math.cos(a) * 0.0125;
        k.cyl(x, y, -0.0725, 0.0045, 0.002, HOLE, { ...t, rot: ALONG }); // la camera, davanti
        k.cyl(x, y, -0.0195, 0.0042, 0.002, BRASS, { ...t, rot: ALONG }); // il fondello del colpo, dietro
        const b = a + Math.PI / 5;
        k.box(
          Math.sin(b) * 0.0205,
          0.06 + Math.cos(b) * 0.0205,
          -0.046,
          0.004,
          0.004,
          0.034,
          STEEL,
          {
            ...t,
            rot: [0, 0, -b],
          },
        ); // scanalatura fra due camere
      }
      // ---- cane e grilletto ----
      k.anchor('cane', 0, 0.072, 0.004);
      k.box(0, 0.083, 0.012, 0.007, 0.024, 0.008, WORN, { tag: 'cane', rot: [-0.4, 0, 0] });
      k.box(0, 0.095, 0.021, 0.008, 0.005, 0.012, WORN, { tag: 'cane' }); // la cresta zigrinata
      k.anchor('grilletto', 0, 0.03, -0.03);
      k.box(0, 0.015, -0.03, 0.006, 0.026, 0.006, WORN, { tag: 'grilletto', rot: [0.3, 0, 0] });
      k.part('torus', 0, 0.012, -0.034, 0.022, 0.02, 0.034, STEEL, {
        rot: [0, Math.PI / 2, 0],
      }); // ponticello
      // ---- calcio di noce, curvo, con la vite e il medaglione ----
      const g: [number, number, number] = [-0.38, 0, 0];
      k.box(0, 0.006, 0.02, 0.02, 0.07, 0.03, STEEL, { rot: g });
      for (const x of [-1, 1]) {
        k.box(x * 0.0115, -0.004, 0.024, 0.007, 0.082, 0.036, WALNUT, { rot: g });
        for (let i = 0; i < 5; i++)
          k.box(
            x * 0.0152,
            0.022 - i * 0.012,
            0.012 + i * 0.0046,
            0.0012,
            0.003,
            0.028,
            [0.3, 0.15, 0.07],
            {
              layer: 'decal',
              rot: g,
            },
          ); // zigrinatura
        k.cyl(x * 0.0152, -0.006, 0.027, 0.006, 0.002, [0.55, 0.45, 0.2], { rot: ACROSS }); // medaglione
      }
      k.box(0, -0.045, 0.042, 0.022, 0.012, 0.038, STEEL_L, { rot: g }); // il tappo in fondo al calcio
      k.anchor('bocca', 0, 0.071, -0.2);
      k.anchor('finestra', 0.02, 0.06, -0.046);
    },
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
