import type { RGB } from '../../../render/clay';
import { digitRects, digitsWidth } from '../../digits';
import { C, defineAssets } from '../../kit';
import { LEAVES } from './esterni';

// Quello che city.ts mette in giro: pezzi dei palazzi, giostre dei cortili, mercato, strada.
// I muri, le finestre, i viali e le strisce restano generazione della città.
// Molti usano k.rnd: city.ts passa il generatore della città, così ogni cliente vede la stessa cosa.

const DARK_WINDOW: RGB = [0.05, 0.06, 0.09];
const LIT_WINDOW: RGB = [1.0, 0.72, 0.38];
const SODIUM: RGB = [1.0, 0.55, 0.15];
/** le lampade dei cortili: più bianche e più deboli di quelle del viale */
const COURT_LAMP: RGB = [1.0, 0.78, 0.5];
const RED: RGB = [0.6, 0.2, 0.15];
const BLUE: RGB = [0.2, 0.3, 0.55];
const YELLOW: RGB = [0.75, 0.6, 0.2];
const MELON: RGB = [0.2, 0.42, 0.2];
const FENCE: RGB = [0.75, 0.72, 0.62];
const RAIL: RGB = [0.25, 0.42, 0.3];
const CHALK: RGB = [0.9, 0.9, 0.88];
const BALCONY: RGB[] = [
  [0.55, 0.5, 0.45],
  [0.62, 0.6, 0.55],
  [0.4, 0.45, 0.5],
  [0.5, 0.36, 0.3],
];
const laundry = (r: () => number): RGB => [0.5 + r() * 0.45, 0.4 + r() * 0.5, 0.35 + r() * 0.5];

export const CITTA = defineAssets([
  // ---------------- palazzo ----------------
  {
    id: 'numero-palazzo',
    name: 'Targa luminosa col numero del palazzo',
    cat: 'palazzo',
    // n = il numero; origine sul muro al centro della targa. Si accende di notte: si legge da lontano
    n: 12,
    build(k) {
      const h = 0.72;
      const w = digitsWidth(k.n) * h + 0.5;
      k.box(0.05, 0, 0, 0.1, 1.16, w + 0.14, C.metal);
      k.box(0.11, 0, 0, 0.04, 1.06, w + 0.04, C.enamel, { layer: 'glow' });
      k.box(0.13, 0, 0, 0.04, 0.96, w - 0.06, [0.08, 0.16, 0.42], { layer: 'glow' });
      for (const r of digitRects(k.n))
        k.box(0.16, r.v * h, -r.u * h, 0.04, r.h * h, r.w * h, [1, 0.97, 0.85], { layer: 'glow' });
    },
  },
  {
    id: 'insegna-tetto',
    name: 'Numero del palazzo sul tetto',
    cat: 'palazzo',
    // cifre luminose alte quattro metri su un pannello scuro coi tralicci; origine sul bordo del tetto
    n: 12,
    build(k) {
      const h = 4;
      const w = digitsWidth(k.n) * h + 1.6;
      for (const s of [-1, 1]) {
        k.box(-0.15, 0.6, s * (w / 2 - 0.5), 0.14, 1.2, 0.14, C.metal);
        k.box(-0.75, 1.5, s * (w / 2 - 0.5), 0.1, 3.4, 0.1, C.metal, { rot: [0, 0, -0.4] });
      }
      k.box(0, 3.5, 0, 0.2, h + 1.2, w, [0.1, 0.13, 0.2]);
      for (const r of digitRects(k.n))
        k.box(0.18, 3.5 + r.v * h, -r.u * h, 0.2, r.h * h, r.w * h, [1, 0.94, 0.72], {
          layer: 'glow',
        });
    },
  },
  {
    id: 'numero-interno',
    name: 'Numero sopra la porta di casa',
    cat: 'palazzo',
    n: 5,
    build(k) {
      const h = 0.17;
      k.box(0.01, 0, 0, 0.02, 0.27, digitsWidth(k.n) * h + 0.14, C.enamel);
      for (const r of digitRects(k.n))
        k.box(0.025, r.v * h, -r.u * h, 0.012, r.h * h, r.w * h, [0.1, 0.14, 0.32]);
    },
  },
  {
    id: 'stemma-moldavo',
    name: 'Stemma dipinto sulla facciata: l’aquila con lo scudo del bue (otto metri)',
    cat: 'palazzo',
    // origine sul muro, al centro; u = destra di chi guarda, v = su
    build(k) {
      const GOLD: RGB = [0.95, 0.72, 0.18];
      const INK: RGB = [0.2, 0.11, 0.05];
      const B1: RGB = [0.5, 0.28, 0.08];
      const B2: RGB = [0.62, 0.37, 0.12];
      const RED2: RGB = [0.72, 0.1, 0.12];
      const BLUE2: RGB = [0.08, 0.2, 0.55];
      const blob = (
        u: number,
        v: number,
        ru: number,
        rv: number,
        c: RGB,
        x = 0.1,
        t = 0.07,
        a = 0,
      ) => k.blob(x, v, -u, t, rv, ru, c, { rot: [a, 0, 0] });
      const bar = (u: number, v: number, w: number, h: number, c: RGB, x = 0.1, t = 0.06, a = 0) =>
        k.box(x, v, -u, t, h, w, c, { rot: [a, 0, 0] });
      /** penna: parte da (u, v) e scende inclinata di a verso fuori, col bordo scuro sotto */
      const quill = (
        u: number,
        v: number,
        len: number,
        w: number,
        a: number,
        c: RGB,
        x: number,
      ) => {
        const cu = u + Math.sin(a) * (len / 2),
          cv = v - Math.cos(a) * (len / 2);
        blob(cu, cv, w + 0.07, len / 2 + 0.07, INK, x - 0.035, 0.05, a);
        blob(cu, cv, w, len / 2, c, x, 0.06, a);
      };
      for (const s of [-1, 1]) {
        for (let i = 6; i >= 0; i--)
          quill(
            s * (0.95 + i * 0.42),
            2.1 - i * i * 0.012,
            4.3 - i * 0.28,
            0.33,
            s * (0.06 + i * 0.115),
            i % 2 ? B1 : B2,
            0.07 + (6 - i) * 0.012,
          );
        for (let i = 4; i >= 0; i--)
          quill(
            s * (0.9 + i * 0.5),
            2.2,
            1.9 - i * 0.1,
            0.3,
            s * (0.08 + i * 0.14),
            i % 2 ? GOLD : B2,
            0.17 + (4 - i) * 0.008,
          );
        blob(s * 2.05, 2.25, 1.55, 0.42, INK, 0.2, 0.06, -s * 0.06);
        blob(s * 2.05, 2.28, 1.45, 0.34, B1, 0.23, 0.07, -s * 0.06);
      }
      for (const i of [-2, 2, -1, 1, 0])
        quill(
          i * 0.2,
          -2.0,
          2.3 - Math.abs(i) * 0.15,
          0.3,
          i * 0.17,
          i % 2 ? B1 : B2,
          0.1 + (2 - Math.abs(i)) * 0.012,
        );
      blob(0, 0.1, 1.28, 2.5, INK, 0.16, 0.08);
      blob(0, 0.1, 1.18, 2.4, B1, 0.2, 0.09);
      // collo e testa girata a sinistra di chi guarda
      blob(-0.05, 2.75, 0.62, 0.85, INK, 0.2, 0.08);
      blob(-0.05, 2.75, 0.53, 0.78, B2, 0.23, 0.09);
      blob(-0.2, 3.35, 0.62, 0.52, INK, 0.22, 0.08);
      blob(-0.2, 3.35, 0.54, 0.45, B2, 0.26, 0.09);
      blob(-0.82, 3.28, 0.34, 0.17, GOLD, 0.28, 0.08, -0.15);
      blob(-0.34, 3.45, 0.11, 0.11, [0.95, 0.93, 0.85], 0.34, 0.04);
      blob(-0.37, 3.45, 0.055, 0.055, INK, 0.38, 0.03);
      // la croce nel becco
      bar(-1.32, 3.35, 0.46, 1.6, INK, 0.24);
      bar(-1.32, 3.6, 1.08, 0.46, INK, 0.24);
      bar(-1.32, 3.35, 0.28, 1.42, GOLD, 0.28);
      bar(-1.32, 3.6, 0.9, 0.28, GOLD, 0.28);
      // zampe: il ramo d'ulivo e lo scettro
      for (const s of [-1, 1]) {
        blob(s * 1.15, -2.35, 0.3, 0.75, B1, 0.2, 0.08, s * 0.5);
        for (const i of [-1, 0, 1])
          blob(s * 1.55 + i * 0.17, -2.95, 0.09, 0.25, GOLD, 0.3, 0.06, i * 0.3);
      }
      bar(-2.3, -2.75, 2.5, 0.1, [0.3, 0.2, 0.1], 0.24, 0.05, -0.28);
      for (let i = 0; i < 11; i++) {
        const u = -1.25 - i * 0.22;
        const v = -2.98 + i * 0.062 + (i % 2 ? 0.22 : -0.2);
        blob(
          u,
          v,
          0.3,
          0.12,
          i % 3 ? [0.16, 0.42, 0.16] : [0.25, 0.55, 0.22],
          0.28,
          0.05,
          i % 2 ? -0.9 : 0.6,
        );
      }
      bar(2.2, -2.75, 2.9, 0.34, INK, 0.24, 0.05, 0.28);
      bar(2.2, -2.75, 2.8, 0.2, GOLD, 0.28, 0.05, 0.28);
      blob(3.55, -2.35, 0.26, 0.3, INK, 0.27, 0.06);
      blob(3.55, -2.35, 0.19, 0.23, GOLD, 0.31, 0.06);
      // lo scudo: rosso sopra, blu sotto
      const F = 0.38;
      blob(0, 0, 1.36, 1.86, GOLD, F - 0.06, 0.06);
      bar(0, 0.68, 2.72, 1.5, GOLD, F - 0.03, 0.08);
      blob(0, 0.02, 1.2, 1.68, BLUE2, F, 0.06);
      bar(0, 0.68, 2.4, 1.28, RED2, F + 0.02, 0.1);
      // la testa del bue con la stella fra le corna, la rosa e la mezzaluna
      const X = F + 0.1;
      blob(0, -0.45, 0.3, 0.62, GOLD, X, 0.06);
      blob(0, 0.02, 0.42, 0.36, GOLD, X, 0.07);
      for (const s of [-1, 1]) {
        blob(s * 0.56, 0.06, 0.2, 0.09, GOLD, X, 0.05, s * 0.3);
        for (const [u, v, r] of [
          [0.46, 0.34, 0.14],
          [0.64, 0.5, 0.13],
          [0.72, 0.7, 0.115],
          [0.68, 0.9, 0.1],
          [0.56, 1.05, 0.08],
        ] as const)
          blob(s * u, v, r, r * 1.2, GOLD, X, 0.06);
        blob(s * 0.17, 0.02, 0.06, 0.07, INK, X + 0.07, 0.03);
        blob(s * 0.1, -0.85, 0.045, 0.06, INK, X + 0.05, 0.03);
      }
      for (let i = 0; i < 4; i++) bar(0, 0.86, 0.11, 0.66, GOLD, X, 0.05, (i * Math.PI) / 4);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        blob(
          -0.72 + Math.sin(a) * 0.14,
          -0.5 + Math.cos(a) * 0.14,
          0.11,
          0.11,
          GOLD,
          X - 0.02,
          0.05,
        );
      }
      blob(-0.72, -0.5, 0.07, 0.07, RED2, X + 0.04, 0.03);
      blob(0.7, -0.5, 0.25, 0.25, GOLD, X - 0.02, 0.05);
      blob(0.6, -0.46, 0.2, 0.2, BLUE2, X + 0.02, 0.05);
      // i faretti che lo illuminano la notte
      for (const s of [-1, 1]) {
        k.box(0.55, -4.1, -s * 2.4, 1.1, 0.06, 0.06, C.metal);
        k.box(1.12, -4.02, -s * 2.4, 0.22, 0.2, 0.34, C.black, { rot: [0, 0, 0.6] });
        k.box(1.06, -3.92, -s * 2.4, 0.14, 0.03, 0.28, [1, 0.95, 0.8], {
          layer: 'glow',
          rot: [0, 0, 0.6],
        });
      }
      k.light(3.2, -1.6, 0, [1, 0.92, 0.78], 1.5, 15);
    },
  },
  {
    id: 'balcone',
    name: 'Balcone',
    cat: 'palazzo',
    // in Blender (blender/citta/palazzo.py); origine sul muro all'altezza del pavimento. "a-caso" prende dal
    // generatore gli stessi numeri di prima (colore dei pannelli, veranda, panni e i tre colori dei panni), e da
    // quelli sceglie anche quale veranda e quale balcone pieno di roba
    slots: {
      pannello: BALCONY[0]!,
      panno1: [0.8, 0.75, 0.6],
      panno2: [0.6, 0.7, 0.8],
      panno3: [0.85, 0.55, 0.5],
    },
    variants: ['a-caso', 'vuoto', 'roba', 'veranda', 'veranda-legno', 'panni'],
    build(k) {
      if (k.variant !== 'a-caso') return k.model('balcone');
      const bc = k.pick(BALCONY);
      const odd = BALCONY.indexOf(bc) % 2 === 1;
      const colors: Record<string, RGB> = { pannello: bc };
      let kind = odd ? 'roba' : 'vuoto';
      if (k.rnd() < 0.3) kind = odd ? 'veranda-legno' : 'veranda';
      else if (k.rnd() < 0.4) {
        kind = 'panni';
        for (const p of ['panno1', 'panno2', 'panno3']) colors[p] = laundry(k.rnd);
      }
      k.include('balcone', 0, 0, 0, 0, { variant: kind, colors });
    },
  },
  {
    id: 'balcone-agibile',
    name: 'Balcone in cui si esce dalla casa (portafinestra aperta, o chiusa coi palazzi chiusi)',
    cat: 'palazzo',
    // origine sul muro, al centro della porta, all'altezza del pavimento
    variants: ['aperto', 'chiuso'],
    build(k) {
      const D = 1.4,
        W = 2.6;
      const panel = k.pick(BALCONY);
      const iron: RGB = [0.3, 0.32, 0.33];
      k.box(D / 2, -0.1, 0, D, 0.2, W, C.concrete);
      // ringhiera di ferro coi pannelli ondulati: tre lati
      const side = (n: number, at: (t: number) => [number, number], yaw: number, len: number) => {
        for (let i = 0; i <= n; i++) {
          const [x, z] = at(i / n);
          k.box(x, 0.5, z, 0.035, 1, 0.035, iron);
        }
        const [mx, mz] = at(0.5);
        const r = { rot: [0, yaw, 0] as [number, number, number] };
        k.box(mx, 1.0, mz, 0.07, 0.05, len, iron, r);
        k.box(mx, 0.42, mz, 0.03, 0.62, len - 0.06, panel, r);
      };
      side(9, (t) => [D - 0.04, (t - 0.5) * (W - 0.08)], 0, W);
      for (const s of [-1, 1]) side(4, (t) => [t * (D - 0.04), s * (W / 2 - 0.04)], Math.PI / 2, D);
      // l'anta: aperta contro il muro, o chiusa nel vano
      const open = k.variant !== 'chiuso';
      const [lx, lz] = open ? [0.14, -0.98] : [0.06, 0];
      k.box(lx, 1.02, lz, 0.05, 2.04, 0.9, [0.8, 0.78, 0.7]);
      k.box(lx + 0.03, 1.38, lz, 0.02, 1.0, 0.64, DARK_WINDOW, { layer: 'glow' });
      // quel che si tiene sul balcone: i barattoli per l'inverno, o la bacinella
      if (k.rnd() < 0.6)
        for (let i = 0; i < 3; i++) {
          k.cyl(
            0.3 + i * 0.19,
            0,
            1.08,
            0.075,
            0.2,
            k.pick([
              [0.62, 0.15, 0.1],
              [0.35, 0.45, 0.18],
              [0.75, 0.5, 0.15],
            ]),
          );
          k.cyl(0.3 + i * 0.19, 0.2, 1.08, 0.08, 0.025, [0.75, 0.72, 0.62]);
        }
      else k.cyl(0.55, 0, 0.98, 0.21, 0.16, [0.3, 0.5, 0.62]);
      // il filo dei panni fuori dalla ringhiera
      if (k.rnd() < 0.6)
        for (let i = 0; i < 3; i++)
          k.box(D + 0.12, 0.66, (i - 1) * 0.72, 0.03, 0.55, 0.46, laundry(k.rnd));
    },
  },
  {
    id: 'portone',
    name: 'Portone con pensilina',
    cat: 'palazzo',
    // in Blender (blender/citta/palazzo.py): ante coi vetri, citofono, avvisi, gradini, lampada con la gabbia
    variants: ['luce-accesa', 'luce-spenta'],
    build(k) {
      k.model('portone');
      if (k.variant === 'luce-accesa') k.light(0.5, 2.3, 0, C.bulb, 1.2, 6);
    },
  },
  {
    id: 'saracinesca',
    name: 'Saracinesca del box',
    cat: 'palazzo',
    build(k) {
      const c: RGB = [0.3 + k.rnd() * 0.25, 0.25 + k.rnd() * 0.2, 0.2 + k.rnd() * 0.2];
      k.box(0.04, 1.05, 0, 0.08, 2.1, 2.8, c);
      // scritte col gesso e ruggine
      if (k.rnd() < 0.3) {
        const y = 0.5 + k.rnd(),
          z = k.rnd() - 0.5;
        k.box(0.09, y, z, 0.02, 0.25, 0.8, C.rust, { layer: 'decal' });
      }
    },
  },
  {
    id: 'antenna',
    name: 'Antenna sul tetto',
    cat: 'palazzo',
    // in Blender (blender/citta/palazzo.py): due pettini sul palo, i tiranti, il blocco di cemento
    build: (k) => k.model('antenna'),
  },
  {
    id: 'finestra-palazzo',
    name: 'Cornice della finestra sulla facciata',
    cat: 'palazzo',
    // in Blender (blender/citta/palazzo.py): davanzale, architrave e telaio; il vetro acceso o spento lo
    // disegna building.ts. Origine sul muro, al centro, all'altezza del pavimento del piano
    slots: { tenda: [0.9, 0.85, 0.7] },
    variants: ['cornice', 'tende', 'vasi', 'cartone', 'grata'],
    build: (k) => k.model('finestra-palazzo'),
  },
  {
    id: 'pluviale',
    name: 'Grondaia (un piano)',
    cat: 'palazzo',
    // in Blender (blender/citta/palazzo.py): un pezzo alto un piano; fondo con lo scarico, cima con l'imbuto
    variants: ['tratto', 'fondo', 'cima'],
    build: (k) => k.model('pluviale'),
  },
  {
    id: 'tubo-gas',
    name: 'Tubo giallo del gas (un metro)',
    cat: 'palazzo',
    // in Blender (blender/citta/palazzo.py): corre lungo il muro (z) a 2.55 m; la salita scende al contatore
    variants: ['tratto', 'salita'],
    build: (k) => k.model('tubo-gas'),
  },

  {
    id: 'porta-appartamento',
    name: "Porta d'appartamento",
    cat: 'palazzo',
    // legno: senza chiave · imbottita: finta pelle coi bottoni · blindata: lamiera e serratura grossa
    variants: ['legno', 'imbottita', 'blindata'],
    // origine sul cardine a terra, l'anta va da z 0 a z 0.9; n: lato dell'appartamento, la faccia verso la scala è -n
    n: 1,
    build(k) {
      const W = 0.9,
        H = 2.05,
        z = W / 2;
      const v = k.variant;
      const leaf: RGB =
        v === 'blindata'
          ? [0.42, 0.43, 0.42]
          : v === 'imbottita'
            ? [0.38, 0.19, 0.12]
            : [0.5, 0.35, 0.2];
      k.box(0, H / 2, z, 0.07, H - 0.02, W - 0.02, leaf);
      const face = -k.n * 0.045;
      if (v === 'imbottita')
        for (let r = 0; r < 5; r++)
          for (let c = 0; c < 3; c++)
            k.box(face, 0.3 + r * 0.38, 0.17 + c * 0.28, 0.02, 0.05, 0.05, [0.55, 0.45, 0.25]);
      if (v === 'blindata') {
        for (const y of [0.25, 1.0, 1.75]) k.box(face, y, z, 0.02, 0.06, W - 0.1, [0.3, 0.3, 0.3]);
        k.box(face * 1.2, 1.15, W - 0.15, 0.03, 0.12, 0.08, [0.75, 0.65, 0.3]);
      }
      k.box(face * 1.5, 1.0, W - 0.12, 0.1, 0.04, 0.14, [0.7, 0.7, 0.65]); // maniglia
      k.box(face * 1.1, 1.55, z, 0.02, 0.03, 0.03, [0.1, 0.1, 0.1]); // spioncino
    },
  },
  {
    id: 'sigilli',
    name: 'Sigilli della milizia sulla porta di una casa dove è morto qualcuno',
    cat: 'palazzo',
    build(k) {
      // due nastri bianchi e rossi in croce, e il foglio col timbro attaccato con la colla
      for (const s of [-1, 1]) {
        const a = s * 0.98;
        for (let i = -5; i <= 5; i++) {
          const t = i * 0.125;
          k.box(
            s * 0.004,
            1.12 + Math.cos(a) * t,
            Math.sin(a) * t,
            0.012,
            0.126,
            0.085,
            i % 2 ? [0.82, 0.12, 0.1] : [0.93, 0.92, 0.87],
            { rot: [a, 0, 0] },
          );
        }
        for (const e of [-1, 1])
          k.blob(
            0.005,
            1.12 + e * Math.cos(a) * 0.68,
            e * Math.sin(a) * 0.68,
            0.012,
            0.05,
            0.05,
            [0.6, 0.05, 0.06],
          ); // ceralacca
      }
      k.box(0.02, 1.14, 0, 0.01, 0.34, 0.26, [0.94, 0.92, 0.82], { rot: [0.04, 0, 0] });
      for (let i = 0; i < 5; i++)
        k.box(
          0.028,
          1.25 - i * 0.04,
          i === 4 ? 0.03 : 0,
          0.006,
          0.012,
          i === 4 ? 0.12 : 0.19,
          [0.25, 0.25, 0.32],
        );
      k.torus(0.03, 1.03, -0.05, 0.045, [0.25, 0.2, 0.65], { rot: [0, Math.PI / 2, 0] });
      k.blob(0.03, 1.03, -0.05, 0.004, 0.015, 0.015, [0.25, 0.2, 0.65]);
    },
  },

  // ---------------- strada ----------------
  {
    id: 'lampione',
    name: 'Lampione del viale',
    cat: 'strada',
    // in Blender (blender/lampione/); la luce vera si accende qui, sul punto «luce» della testa
    variants: ['acceso', 'rotto', 'storto'],
    build(k) {
      k.model('lampione');
      const at = k.anchors.find((a) => a.name === 'luce');
      if (at && k.variant !== 'rotto') k.light(...at.pos, SODIUM, 2.8, 22);
    },
  },
  {
    id: 'lampione-cortile',
    name: 'Lampione da cortile',
    cat: 'strada',
    // in Blender (blender/lampione-cortile/): palla di vetro e cappello di lamiera si accendono, gli altri no
    variants: ['palla', 'cappello', 'spento', 'senza-testa'],
    build(k) {
      k.model('lampione-cortile');
      const at = k.anchors.find((a) => a.name === 'luce');
      if (at) k.light(...at.pos, COURT_LAMP, 1.6, 12);
    },
  },
  {
    id: 'portale-filobus',
    name: 'Pali dei fili del filobus',
    cat: 'strada',
    // in Blender (blender/citta/citta.py): pali rastremati, cavo che pende, reggifili
    build: (k) => k.model('portale-filobus'),
  },
  {
    id: 'chiosco',
    name: 'Chiosco aperto tutta la notte',
    cat: 'strada',
    // in Blender (blender/citta/citta.py); chiuso: ante di lamiera col lucchetto, luce spenta
    variants: ['aperto', 'chiuso'],
    build(k) {
      k.model('chiosco');
      if (k.variant === 'aperto') k.light(2.0, 2.0, 0, LIT_WINDOW, 1.2, 7);
    },
  },
  {
    id: 'fermata-filobus',
    name: 'Fermata del filobus',
    cat: 'strada',
    // in Blender (blender/citta/citta.py): muro col mosaico del sole e dei girasoli, ali di vetro, panchina
    variants: ['mosaico', 'vetri-rotti'],
    build: (k) => k.model('fermata-filobus'),
  },
  {
    id: 'siepe',
    name: 'Siepe',
    cat: 'strada',
    // in Blender (blender/citta/citta.py), foglie del colore «foglie». "a-caso" prende dal generatore lo stesso
    // numero di prima (il verde), e da quello sceglie anche se è potata o coi buchi
    slots: { foglie: LEAVES[0]! },
    variants: ['a-caso', 'potata', 'coi-buchi'],
    build(k) {
      if (k.variant !== 'a-caso') return k.model('siepe');
      const leaf = k.pick(LEAVES);
      const kind = leaf === LEAVES[3] ? 'coi-buchi' : 'potata';
      k.include('siepe', 0, 0, 0, 0, { variant: kind, colors: { foglie: leaf } });
    },
  },
  {
    id: 'cespuglio',
    name: 'Cespuglio',
    cat: 'strada',
    // in Blender (blender/cespuglio/); "a-caso" prende dal generatore gli stessi due numeri di prima
    variants: ['a-caso', 'tondo', 'spelacchiato', 'lilla', 'rosa-canina'],
    build(k) {
      if (k.variant !== 'a-caso') return k.model('cespuglio');
      const s = k.rnd();
      k.pick(LEAVES);
      const kind =
        s < 0.55 ? 'tondo' : s < 0.75 ? 'spelacchiato' : s < 0.88 ? 'rosa-canina' : 'lilla';
      k.include('cespuglio', 0, 0, 0, s * 40, { variant: kind });
    },
  },
  {
    id: 'erba-alta',
    name: 'Erba alta',
    cat: 'strada',
    // in Blender (blender/erba-alta/): tre ciuffi da spargere girati a caso
    variants: ['ciuffo-1', 'ciuffo-2', 'ciuffo-3'],
    build: (k) => k.model('erba-alta'),
  },
  {
    id: 'canne',
    name: 'Canne del fosso',
    cat: 'strada',
    // in Blender (blender/canne/)
    variants: ['ciuffo-1', 'ciuffo-2'],
    build: (k) => k.model('canne'),
  },

  // ---------------- cortile ----------------
  {
    id: 'altalena',
    name: 'Altalena',
    cat: 'cortile',
    build(k) {
      for (const z of [-1.6, 1.6]) k.box(0, 1.25, z, 0.12, 2.5, 0.12, RED, { solid: true });
      k.box(0, 2.5, 0, 0.12, 0.12, 3.4, RED);
      k.box(0, 0.6, 0, 0.35, 0.06, 0.8, YELLOW);
      for (const z of [-0.35, 0.35]) k.box(0, 1.55, z, 0.02, 1.9, 0.02, C.metal);
    },
  },
  {
    id: 'castello-scivolo',
    name: 'Castello con lo scivolo',
    cat: 'cortile',
    build(k) {
      k.box(0, 1, 0, 2.4, 2, 2.4, BLUE, { solid: true });
      k.box(0, 2.1, 0, 2.6, 0.2, 2.6, YELLOW);
      k.box(2.4, 1.0, 0, 2.6, 0.08, 0.9, RED, { rot: [0, 0, -0.65] });
      for (let i = 0; i < 4; i++) k.box(-1.25, 0.4 + i * 0.45, 0, 0.06, 0.05, 0.6, RED);
    },
  },
  {
    id: 'sabbiera',
    name: 'Sabbiera',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.15, 0, 3, 0.3, 3, C.darkWood);
      k.box(0, 0.25, 0, 2.6, 0.1, 2.6, [0.75, 0.66, 0.45]);
      k.post(0.6, 0.3, -0.5, 0.08, 0.12, RED); // il secchiello dimenticato
    },
  },
  {
    id: 'tavolo-domino',
    name: 'Tavolo del domino',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.4, 0, 1.6, 0.8, 1.0, C.darkWood, { solid: true });
      for (const z of [-0.9, 0.9]) k.box(0, 0.25, z, 1.6, 0.06, 0.35, C.darkWood);
      for (let i = 0; i < 6; i++)
        k.box(-0.5 + i * 0.2, 0.805, (i % 2) * 0.12 - 0.06, 0.05, 0.01, 0.1, [0.9, 0.88, 0.8], {
          layer: 'decal',
        });
    },
  },
  {
    id: 'battitappeti',
    name: 'Telaio per battere i tappeti',
    cat: 'cortile',
    build(k) {
      for (const z of [-1.5, 1.5]) k.box(0, 1.1, z, 0.1, 2.2, 0.1, C.metal, { solid: true });
      k.box(0, 1.9, 0, 0.06, 0.06, 3.0, C.metal);
    },
  },
  {
    id: 'stendipanni',
    name: 'Fili per i panni',
    cat: 'cortile',
    build(k) {
      for (const z of [-4, 4]) k.box(0, 1.1, z, 0.1, 2.2, 0.1, C.metal, { solid: true });
      k.box(0, 2.0, 0, 0.02, 0.02, 8, [0.8, 0.8, 0.8]);
      for (let i = 0; i < 6; i++) {
        if (k.rnd() < 0.3) continue;
        k.box(0, 1.65, -3 + i * 1.2, 0.03, 0.7, 0.8, laundry(k.rnd));
      }
    },
  },
  {
    id: 'girasole',
    name: 'Girasole',
    cat: 'cortile',
    // n = altezza
    n: 2,
    build(k) {
      const h = k.n;
      k.post(0, 0, 0, 0.04, h, [0.3, 0.45, 0.2]);
      k.blob(0.08, h, 0, 0.07, 0.26, 0.26, [0.9, 0.7, 0.1]);
      k.blob(0.12, h, 0, 0.04, 0.13, 0.13, [0.3, 0.2, 0.1]);
    },
  },
  {
    id: 'pianta-pomodori',
    name: 'Pianta di pomodori',
    cat: 'cortile',
    build(k) {
      k.post(0, 0, 0, 0.025, 1, [0.5, 0.4, 0.3]);
      k.blob(0, 0.4, 0, 0.3, 0.35, 0.3, [0.25, 0.45, 0.2]);
      for (let t = 0; t < 3; t++) {
        const a = k.rnd(),
          b = k.rnd();
        k.blob(0.2, 0.3 + b * 0.3, (a - 0.5) * 0.4, 0.06, 0.06, 0.06, [0.85, 0.15, 0.1]);
      }
    },
  },
  {
    id: 'orto',
    name: 'Orto con steccato',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.02, 0, 7, 0.02, 4, [0.33, 0.25, 0.17], { layer: 'decal' });
      for (let i = 0; i < 16; i++) {
        const x = -3 + (i % 8) * 0.85,
          z = -1 + Math.floor(i / 8) * 1.6;
        // le piante guardano verso -z, il vialetto
        if (k.rnd() < 0.6) k.include('girasole', x, 0, z, Math.PI / 2, { n: 1.6 + k.rnd() * 0.8 });
        else k.include('pianta-pomodori', x, 0, z, Math.PI / 2);
      }
      for (let i = 0; i <= 14; i++)
        for (const s of [-1, 1]) k.box(-3.5 + i * 0.5, 0.45, s * 2.1, 0.08, 0.9, 0.04, FENCE);
      for (const s of [-1, 1]) k.box(0, 0.6, s * 2.1, 7, 0.06, 0.04, FENCE);
    },
  },
  {
    id: 'copertone-fiori',
    name: 'Copertone dipinto con fiori',
    cat: 'cortile',
    slots: { vernice: [0.85, 0.75, 0.25] },
    build(k) {
      k.post(0, 0, 0, 0.45, 0.24, k.c.vernice!);
      k.blob(0, 0.26, 0, 0.35, 0.2, 0.35, [0.25, 0.4, 0.18]);
      for (let f = 0; f < 4; f++) {
        const x = (k.rnd() - 0.5) * 0.45,
          z = (k.rnd() - 0.5) * 0.45;
        k.blob(
          x,
          0.38,
          z,
          0.07,
          0.05,
          0.07,
          k.pick<RGB>([
            [0.9, 0.3, 0.4],
            [0.95, 0.85, 0.3],
            [0.9, 0.9, 0.9],
            [0.6, 0.3, 0.7],
          ]),
        );
      }
    },
  },
  {
    id: 'ringhiera',
    name: 'Ringhiera bassa (4 m)',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.55, 2, 0.04, 0.04, 4, RAIL);
      k.post(0, 0, 0, 0.03, 0.56, RAIL);
    },
  },
  {
    id: 'campana',
    name: 'Campana disegnata col gesso',
    cat: 'cortile',
    build(k) {
      for (const [x, z] of [
        [0, 0],
        [0, 0.7],
        [-0.35, 1.4],
        [0.35, 1.4],
        [0, 2.1],
        [-0.35, 2.8],
        [0.35, 2.8],
        [0, 3.5],
      ] as const) {
        const o = { layer: 'decal' } as const;
        k.box(x, 0.035, z - 0.33, 0.66, 0.005, 0.04, CHALK, o);
        k.box(x, 0.035, z + 0.33, 0.66, 0.005, 0.04, CHALK, o);
        k.box(x - 0.33, 0.035, z, 0.04, 0.005, 0.66, CHALK, o);
        k.box(x + 0.33, 0.035, z, 0.04, 0.005, 0.66, CHALK, o);
      }
    },
  },
  {
    id: 'sacco-spazzatura',
    name: 'Sacco della spazzatura',
    cat: 'cortile',
    build(k) {
      const c = k.pick<RGB>([
        [0.1, 0.1, 0.1],
        [0.3, 0.3, 0.35],
        [0.75, 0.74, 0.7],
      ]);
      k.blob(0, 0.22, 0, 0.3, 0.25, 0.3, c);
      k.blob(0, 0.48, 0, 0.06, 0.06, 0.06, c); // il nodo
    },
  },
  {
    id: 'tv-rotta',
    name: 'Televisore rotto',
    cat: 'cortile',
    build(k) {
      k.box(0, 0.25, 0, 0.5, 0.5, 0.6, [0.35, 0.25, 0.18]);
      k.box(0.26, 0.27, 0, 0.02, 0.34, 0.42, [0.15, 0.2, 0.2]);
      k.box(0.272, 0.3, 0.05, 0.01, 0.2, 0.02, [0.5, 0.55, 0.55], {
        layer: 'decal',
        rot: [0.7, 0, 0],
      });
    },
  },

  // ---------------- mercato ----------------
  {
    id: 'banco-mercato',
    name: 'Banco del mercato con tendone',
    cat: 'mercato',
    build(k) {
      k.box(0, 0.45, 0, 1.0, 0.9, 2.4, C.darkWood, { solid: true });
      for (const x of [-0.45, 0.45])
        for (const z of [-1.1, 1.1]) k.post(x, 0, z, 0.04, 2.5, C.metal);
      const tarp = k.pick<RGB>([
        [0.7, 0.2, 0.18],
        [0.2, 0.35, 0.6],
        [0.25, 0.5, 0.3],
        [0.8, 0.6, 0.2],
      ]);
      // tendone a strisce, più alto dalla parte di chi compra
      for (let st = 0; st < 5; st++)
        k.box(0, 2.5, -0.96 + st * 0.48, 1.3, 0.05, 0.48, st % 2 ? [0.9, 0.88, 0.8] : tarp, {
          rot: [0, 0, 0.12],
        });
      // merce: angurie, pomodori, uva, peperoni in cassette
      const goods = k.pick<RGB[]>([
        [MELON, [0.25, 0.5, 0.22]],
        [
          [0.8, 0.15, 0.1],
          [0.75, 0.2, 0.12],
        ],
        [
          [0.35, 0.15, 0.35],
          [0.55, 0.65, 0.25],
        ],
        [
          [0.85, 0.65, 0.15],
          [0.8, 0.2, 0.1],
        ],
      ]);
      const big = goods[0] === MELON;
      for (let c = 0; c < 3; c++) {
        const z = -0.75 + c * 0.75;
        k.box(0, 0.98, z, 0.7, 0.14, 0.62, [0.6, 0.45, 0.28]);
        for (let i = 0; i < (big ? 3 : 9); i++) {
          const r = big ? 0.17 : 0.07;
          const a = k.rnd(),
            b = k.rnd();
          k.blob(
            -(b - 0.5) * 0.45,
            1.08 + r * 0.7,
            z + (a - 0.5) * 0.4,
            r,
            r,
            r * 1.15,
            goods[i % 2]!,
          );
        }
      }
      k.anchor('piano', 0, 0.9, 0);
    },
  },
  {
    id: 'gabbia-angurie',
    name: 'Gabbia delle angurie',
    cat: 'mercato',
    build(k) {
      for (const [x, z, w, d] of [
        [0, -1.3, 3, 0.05],
        [0, 1.3, 3, 0.05],
        [-1.5, 0, 0.05, 2.6],
        [1.5, 0, 0.05, 2.6],
      ] as const)
        k.box(x, 0.6, z, w, 1.2, d, C.metal);
      k.collider(0, 0.6, 0, 3, 1.2, 2.6);
      for (let i = 0; i < 26; i++) {
        const h = Math.floor(i / 10);
        const x = (k.rnd() - 0.5) * (2.6 - h * 0.8),
          z = (k.rnd() - 0.5) * (2.2 - h * 0.6);
        k.blob(x, 0.25 + h * 0.35, z, 0.32, 0.25, 0.25, k.rnd() < 0.5 ? MELON : [0.28, 0.48, 0.22]);
      }
    },
  },
  {
    id: 'cisterna-kvas',
    name: 'Cisterna del kvas',
    cat: 'mercato',
    build(k) {
      const yellow: RGB = [0.85, 0.65, 0.15];
      k.cyl(0, 1.1, 0, 0.75, 2.6, yellow, { rot: [Math.PI / 2, 0, 0] });
      for (const x of [-0.7, 0.7])
        for (const z of [-0.8, 0.8]) k.blob(x, 0.3, z, 0.1, 0.3, 0.3, [0.1, 0.1, 0.1]);
      k.box(0.8, 1.0, 0, 0.08, 0.2, 0.08, C.metal); // rubinetto
      k.box(0, 0.5, 1.7, 0.06, 0.06, 0.8, C.metal); // timone
      k.box(1.4, 0.35, -0.2, 0.5, 0.7, 0.5, [0.75, 0.74, 0.7], { solid: true }); // sgabello della venditrice
      k.collider(0, 1.1, 0, 1.6, 1.6, 2.6);
    },
  },
]);
