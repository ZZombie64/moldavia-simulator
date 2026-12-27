import type { RGB } from '../../../render/clay';
import { digitRects } from '../../digits';
import { defineAssets, type Kit } from '../../kit';

// Gli abbellimenti del garage fatti apposta (LUXURY in shared/src/garage.ts); gli altri sono mobili di casa.

const WOOD: RGB = [0.3, 0.14, 0.07];
const DARK: RGB = [0.07, 0.07, 0.08];
const BRASS: RGB = [0.62, 0.47, 0.18];

/** il televisore a retroproiezione: grande come un armadio, col monoscopio acceso. Davanti +x */
function bigTv(k: Kit) {
  k.box(-0.08, 0.32, 0, 0.62, 0.64, 1.62, [0.13, 0.12, 0.12]);
  k.box(-0.06, 1.18, 0, 0.5, 1.12, 1.62, DARK);
  k.box(-0.3, 1.1, 0, 0.3, 0.8, 1.2, DARK);
  // la tela dell'altoparlante e i tasti
  k.box(0.235, 0.36, 0, 0.02, 0.4, 1.46, [0.24, 0.22, 0.2]);
  for (let i = 0; i < 5; i++)
    k.box(0.24, 0.6, 0.3 + i * 0.09, 0.03, 0.03, 0.06, i ? [0.4, 0.4, 0.4] : [0.6, 0.1, 0.08]);
  k.box(0.195, 1.2, 0, 0.02, 0.96, 1.44, [0.02, 0.02, 0.025]);
  // lo schermo lo disegna garage/decor/tv.ts, su questo punto
  k.anchor('schermo', 0.212, 1.2, 0);
  k.light(0.7, 1.2, 0, [0.6, 0.7, 1], 0.8, 4);
  // sopra: il centrino e l'antenna
  k.box(-0.02, 1.75, 0.35, 0.34, 0.012, 0.4, [0.82, 0.8, 0.74]);
  k.blob(-0.02, 1.78, 0.35, 0.07, 0.05, 0.07, DARK);
  for (const s of [-1, 1])
    k.cyl(-0.02, 2.0, 0.35 + s * 0.14, 0.008, 0.52, [0.6, 0.6, 0.6], { rot: [s * 0.62, 0, 0] });
  k.collider(-0.08, 0.87, 0, 0.66, 1.74, 1.62);
}

/** le lettere di tubo: tratti fra punti (u verso destra di chi legge, v in su), alte 1 */
const LETTERS: Record<string, [number, number, number, number][]> = {
  Г: [
    [0, 0, 0, 1],
    [0, 1, 0.55, 1],
  ],
  А: [
    [0, 0, 0.33, 1],
    [0.33, 1, 0.66, 0],
    [0.12, 0.36, 0.54, 0.36],
  ],
  Р: [
    [0, 0, 0, 1],
    [0, 1, 0.5, 1],
    [0.5, 1, 0.5, 0.48],
    [0.5, 0.48, 0, 0.48],
  ],
  Ж: [
    [0.42, 0, 0.42, 1],
    [0, 0, 0.84, 1],
    [0, 1, 0.84, 0],
  ],
};
const WIDTH: Record<string, number> = { Г: 0.55, А: 0.66, Р: 0.5, Ж: 0.84 };

/** l'insegna al neon «ГАРАЖ» sul suo pannello. Origine al centro, sul muro; davanti +x */
function neonSign(k: Kit) {
  const tube = (u0: number, v0: number, u1: number, v1: number, c: RGB, tag: string, r = 0.024) => {
    const [du, dv] = [u1 - u0, v1 - v0];
    const len = Math.hypot(du, dv);
    // chi guarda da +x ha la z verso sinistra: u = -z
    const at = [(v0 + v1) / 2, -(u0 + u1) / 2] as const;
    const rot: [number, number, number] = [-Math.atan2(du, dv), 0, 0];
    k.cyl(0.1, ...at, r * 0.86, len + r, c.map((v) => 0.3 + v * 0.12) as RGB, { rot });
    k.cyl(0.1, ...at, r, len + r, c, { rot, layer: 'glow', tag });
    // l'alone sul pannello
    const halo = c.map((v) => v * 0.2) as RGB;
    k.box(0.045, ...at, 0.01, len + r * 5, r * 6, halo, { rot, layer: 'glow', tag });
  };
  k.box(0.02, 0, 0, 0.04, 0.92, 2.5, [0.1, 0.09, 0.11]);
  const [word, h, gap] = ['ГАРАЖ', 0.48, 0.1];
  const wide = [...word].reduce((w, l) => w + WIDTH[l]! * h + gap, -gap);
  let u = -wide / 2;
  [...word].forEach((l, i) => {
    for (const [a, b, c, d] of LETTERS[l]!)
      tube(u + a * h, b * h - 0.12, u + c * h, d * h - 0.12, [1.9, 0.5, 0.9], `n${i}`);
    u += WIDTH[l]! * h + gap;
  });
  tube(-1.1, -0.28, 1.1, -0.28, [0.4, 1.3, 1.7], 'n5');
  tube(-1.1, -0.34, 0.8, -0.34, [0.4, 1.3, 1.7], 'n5', 0.013);
  // i sostegni e il cavo fino al trasformatore
  for (const z of [-1.05, 1.05]) k.box(0.07, -0.28, z, 0.08, 0.05, 0.03, DARK);
  k.box(0.05, 0.4, 1.12, 0.09, 0.1, 0.18, [0.3, 0.3, 0.28]);
  k.light(0.6, 0, 0, [1, 0.28, 0.5], 1, 6);
}

/** un filo di lucine lungo 3,2 lungo z, appeso al muro a festoni; qualcuna è bruciata. Davanti +x */
function fairyLights(k: Kit) {
  const colors: RGB[] = [
    [1.7, 0.25, 0.15],
    [0.25, 1.3, 0.35],
    [1.6, 1.1, 0.25],
    [0.3, 0.5, 1.8],
  ];
  const drop = (z: number) => -0.16 * Math.abs(Math.sin((z / 3.2) * Math.PI * 3 + Math.PI / 2));
  const n = 24;
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [(i / n - 0.5) * 3.2, ((i + 1) / n - 0.5) * 3.2];
    const [y0, y1] = [drop(z0), drop(z1)];
    const rot: [number, number, number] = [-Math.atan2(y1 - y0, z1 - z0), 0, 0];
    k.box(
      0.02,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      0.012,
      0.012,
      Math.hypot(y1 - y0, z1 - z0) + 0.01,
      [0.06, 0.12, 0.07],
      { rot },
    );
    if (i % 7 === 5) k.blob(0.03, y0 - 0.035, z0, 0.018, 0.026, 0.018, [0.2, 0.18, 0.17]);
    else {
      const c = colors[i % 4]!;
      k.blob(0.03, y0 - 0.035, z0, 0.02, 0.028, 0.02, c.map((v) => 0.06 + v * 0.16) as RGB);
      k.blob(0.03, y0 - 0.035, z0, 0.024, 0.032, 0.024, c, { layer: 'glow', tag: `l${i % 4}` });
      k.box(0.03, y0 - 0.005, z0, 0.018, 0.02, 0.018, [0.06, 0.12, 0.07]);
    }
  }
  k.light(0.4, -0.1, 0, [1, 0.62, 0.42], 0.4, 3.2);
}

/** l'acquario grande sul mobiletto: ghiaia, alghe, e sul fondo un condominio in miniatura. Davanti +x */
function aquarium(k: Kit) {
  const [hx, hz, y0, y1] = [0.19, 0.44, 0.66, 1.2];
  // il mobiletto, con due ante e lo zoccolo
  k.box(0, 0.04, 0, hx * 2 - 0.05, 0.08, hz * 2 - 0.06, DARK);
  k.box(0, 0.34, 0, hx * 2, 0.54, hz * 2, WOOD);
  k.box(0, 0.63, 0, hx * 2 + 0.03, 0.04, hz * 2 + 0.03, [0.38, 0.19, 0.1]);
  for (const s of [-1, 1]) {
    k.box(hx + 0.006, 0.34, s * 0.215, 0.014, 0.46, 0.4, [0.36, 0.18, 0.09]);
    k.box(hx + 0.014, 0.34, s * 0.215, 0.008, 0.36, 0.3, [0.27, 0.12, 0.06]);
    k.blob(hx + 0.024, 0.36, s * 0.045, 0.012, 0.012, 0.012, BRASS);
  }
  // l'acqua: fondo e fianchi che si scuriscono in basso
  const n = 6;
  for (let i = 0; i < n; i++) {
    const [h, f] = [(y1 - y0) / n, i / (n - 1)];
    const c: RGB = [0.05 + 0.13 * f, 0.3 + 0.42 * f, 0.46 + 0.4 * f];
    const y = y0 + h * (i + 0.5);
    k.box(-hx + 0.02, y, 0, 0.012, h, hz * 2 - 0.03, c, { layer: 'glow' });
    for (const s of [-1, 1])
      k.box(0, y, s * (hz - 0.015), hx * 2 - 0.03, h, 0.01, c.map((v) => v * 0.8) as RGB, {
        layer: 'glow',
      });
  }
  k.box(0, y1 - 0.045, 0, hx * 2 - 0.03, 0.006, hz * 2 - 0.04, [0.35, 0.75, 0.8], {
    layer: 'glow',
  });
  // la ghiaia
  k.box(0, y0 + 0.02, 0, hx * 2 - 0.02, 0.05, hz * 2 - 0.02, [0.62, 0.5, 0.33], { layer: 'glow' });
  for (let i = 0; i < 46; i++) {
    const g = 0.7 + k.rnd() * 0.6;
    const c: RGB = i % 9 ? [0.78 * g, 0.63 * g, 0.42 * g] : [0.25, 0.65 * g, 0.85 * g];
    const r = 0.012 + k.rnd() * 0.012;
    const [x, z] = [(k.rnd() - 0.5) * (hx * 2 - 0.06), (k.rnd() - 0.5) * (hz * 2 - 0.08)];
    k.blob(x, y0 + 0.047, z, r, r * 0.7, r, c, { layer: 'glow' });
  }
  // i sassi e il condominio, con qualche finestra accesa
  k.blob(-0.03, y0 + 0.06, -0.3, 0.07, 0.06, 0.09, [0.2, 0.22, 0.22], { layer: 'glow' });
  k.blob(0.03, y0 + 0.05, -0.21, 0.04, 0.035, 0.05, [0.27, 0.28, 0.26], { layer: 'glow' });
  k.box(-0.06, y0 + 0.17, 0.2, 0.1, 0.28, 0.2, [0.66, 0.66, 0.6], { layer: 'glow' });
  k.box(-0.06, y0 + 0.315, 0.2, 0.115, 0.014, 0.215, [0.3, 0.3, 0.28], { layer: 'glow' });
  for (let f = 0; f < 5; f++)
    for (let i = 0; i < 4; i++) {
      const lit = (f * 3 + i * 5) % 7 < 2;
      const at = [y0 + 0.075 + f * 0.05, 0.2 + (i - 1.5) * 0.046] as const;
      k.box(-0.009, ...at, 0.004, 0.026, 0.024, lit ? [1, 0.78, 0.35] : [0.06, 0.12, 0.16], {
        layer: 'glow',
      });
    }
  // le alghe: ciuffi che ondeggiano col perno in fondo
  const weeds: [number, number, number, RGB][] = [
    [-0.09, -0.12, 0.38, [0.1, 0.5, 0.2]],
    [-0.1, -0.02, 0.27, [0.16, 0.42, 0.14]],
    [0.08, -0.36, 0.24, [0.12, 0.56, 0.24]],
    [-0.08, 0.38, 0.4, [0.12, 0.46, 0.16]],
    [0.09, 0.36, 0.16, [0.6, 0.2, 0.24]],
    [-0.11, -0.37, 0.33, [0.45, 0.16, 0.2]],
  ];
  weeds.forEach(([x, z, h, c], i) => {
    const tag = `alga${i}`;
    k.anchor(tag, x, y0 + 0.04, z);
    for (let j = 0; j < 5; j++) {
      const [a, tall] = [j * 1.26 + i, h * (0.65 + (0.35 * ((j * 2) % 5)) / 4)];
      const lean = 0.16;
      k.blob(
        x + Math.cos(a) * 0.012 + (Math.cos(a) * lean * tall) / 2,
        y0 + 0.04 + tall / 2,
        z + Math.sin(a) * 0.012 + (Math.sin(a) * lean * tall) / 2,
        0.006,
        tall / 2,
        0.011,
        c.map((v) => v * (1.05 + 0.16 * j)) as RGB,
        { layer: 'glow', tag, rot: [Math.sin(a) * lean, 0, -Math.cos(a) * lean] },
      );
    }
  });
  // il telaio e il coperchio col neon
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      k.box(x * (hx - 0.006), (y0 + y1) / 2, z * (hz - 0.006), 0.016, y1 - y0, 0.016, DARK);
  k.box(hx - 0.004, y0 + 0.005, 0, 0.014, 0.025, hz * 2, DARK);
  k.box(0, y1 + 0.035, 0, hx * 2 + 0.02, 0.09, hz * 2 + 0.02, [0.09, 0.09, 0.1]);
  k.box(hx + 0.012, y1 + 0.035, 0, 0.004, 0.012, 0.5, [0.45, 0.45, 0.43]);
  k.box(0, y1 - 0.013, 0, 0.05, 0.012, hz * 2 - 0.1, [1.3, 1.5, 1.5], { layer: 'glow' });
  // il barattolo del mangime
  k.post(-0.05, y1 + 0.08, 0.3, 0.035, 0.09, [0.75, 0.5, 0.1]);
  k.post(-0.05, y1 + 0.17, 0.3, 0.037, 0.016, [0.6, 0.1, 0.08]);
  k.light(0.4, 0.95, 0, [0.3, 0.75, 0.9], 0.8, 3.4);
}

/** pesciolini lunghi un palmo scarso, il muso verso +x; la `coda` batte */
function fish(k: Kit) {
  const o = { layer: 'glow' as const };
  const t = { ...o, tag: 'coda' };
  if (k.variant === 'scalare') {
    const [c, dark]: RGB[] = [
      [0.85, 0.82, 0.68],
      [0.12, 0.12, 0.14],
    ];
    k.blob(0, 0, 0, 0.034, 0.032, 0.008, c!, o);
    for (const x of [-0.012, 0.012]) k.blob(x, 0, 0, 0.0035, 0.029, 0.0086, dark!, o);
    for (const s of [-1, 1])
      k.box(-0.014, s * 0.036, 0, 0.012, 0.044, 0.003, c!, { ...o, rot: [0, 0, s * 0.5] });
    k.blob(0.024, 0.006, 0, 0.004, 0.004, 0.0085, [0.7, 0.2, 0.1], o);
    k.anchor('coda', -0.03, 0, 0);
    k.box(-0.042, 0, 0, 0.024, 0.026, 0.003, c!, t);
  } else if (k.variant === 'neon') {
    k.blob(0, 0, 0, 0.024, 0.0075, 0.006, [0.75, 0.18, 0.16], o);
    k.blob(0.002, 0.003, 0, 0.022, 0.003, 0.0066, [0.3, 1.3, 1.6], o);
    k.blob(0.018, 0.002, 0, 0.0025, 0.0025, 0.0064, [0.02, 0.02, 0.02], o);
    k.anchor('coda', -0.02, 0, 0);
    k.box(-0.028, 0, 0, 0.014, 0.012, 0.002, [0.7, 0.4, 0.35], t);
  } else {
    const c: RGB = [1.15, 0.42, 0.08];
    k.blob(0, 0, 0, 0.04, 0.024, 0.017, c, o);
    k.blob(0.004, -0.008, 0, 0.03, 0.015, 0.0145, [1.1, 0.72, 0.35], o);
    k.box(-0.004, 0.026, 0, 0.034, 0.016, 0.003, [1, 0.32, 0.06], { ...o, rot: [0, 0, 0.2] });
    for (const s of [-1, 1]) {
      k.blob(0.026, 0.006, s * 0.0118, 0.0045, 0.0045, 0.003, [0.02, 0.02, 0.02], o);
      k.box(0.006, -0.012, s * 0.02, 0.016, 0.003, 0.014, [1, 0.4, 0.1], o);
    }
    k.anchor('coda', -0.034, 0, 0);
    for (const s of [-1, 1])
      k.box(-0.054, s * 0.013, 0, 0.042, 0.017, 0.003, [1.1, 0.5, 0.14], {
        ...t,
        rot: [0, 0, -s * 0.5],
      });
  }
}

export const LUSSO = defineAssets([
  {
    id: 'acquario-garage',
    name: 'Acquario grande col condominio sul fondo (i pesci li muove garage/decor/aquarium.ts)',
    cat: 'garage',
    build: aquarium,
  },
  {
    id: 'pesce-acquario',
    name: 'Pesce d’acquario: rosso, neon, scalare',
    cat: 'garage',
    variants: ['rosso', 'neon', 'scalare'],
    build: fish,
  },
  {
    id: 'bollicina',
    name: 'Bollicina, o scaglia di mangime (variante)',
    cat: 'garage',
    variants: ['aria', 'mangime'],
    build(k) {
      if (k.variant === 'aria')
        k.blob(0, 0, 0, 0.007, 0.007, 0.007, [0.55, 0.95, 1], { layer: 'glow' });
      else k.box(0, 0, 0, 0.008, 0.003, 0.008, [0.95, 0.6, 0.2], { layer: 'glow' });
    },
  },
  {
    id: 'ventilatore-garage',
    name: 'Ventilatore a piantana che gira (pezzi: testa, pale)',
    cat: 'garage',
    // fatti in Blender (blender/casa/lusso.py), come gli altri due
    build: (k) => k.model('ventilatore-garage'),
  },
  {
    id: 'cucu-garage',
    name: 'Cucù che canta (pezzi: uccello, sportello, pendolo, ore, minuti)',
    cat: 'garage',
    build: (k) => k.model('cucu-garage'),
  },
  {
    id: 'pendolo-garage',
    name: 'Orologio a pendolo che va (pezzi: pendolo, ore, minuti)',
    cat: 'garage',
    build: (k) => k.model('pendolo-garage'),
  },
  {
    id: 'poster-capitana',
    name: 'Puntina e nastro del poster rovinato (il foglio: garage/decor/poster.ts; origine a terra)',
    cat: 'garage',
    build(k) {
      // da davanti: la puntina in alto a destra, e un pezzo di nastro rimasto sul muro dove l'altro angolo ha ceduto
      k.blob(0.038, 1.845, -0.235, 0.007, 0.009, 0.009, [0.62, 0.14, 0.12]);
      k.box(0.02, 1.88, 0.235, 0.003, 0.03, 0.075, [0.62, 0.54, 0.34], { rot: [0.5, 0, 0] });
      k.anchor('puntina', 0.034, 1.845, -0.235);
    },
  },
  {
    id: 'luce-quadro',
    name: 'Applique d’ottone sopra un quadro (origine a terra, come lui)',
    cat: 'garage',
    build(k) {
      const rot: [number, number, number] = [Math.PI / 2, 0, 0];
      k.box(0.008, 2.03, 0, 0.016, 0.05, 0.08, BRASS);
      k.cyl(0.06, 2.042, 0, 0.006, 0.11, BRASS, { rot: [0, 0, Math.PI / 2] });
      k.cyl(0.115, 2.036, 0, 0.02, 0.34, BRASS, { rot });
      k.box(0.108, 2.017, 0, 0.02, 0.008, 0.3, [1.6, 1.25, 0.75], { layer: 'glow' });
      k.light(0.3, 1.8, 0, [1, 0.72, 0.4], 0.5, 1.9);
    },
  },
  {
    id: 'cognac-garage',
    name: 'Bottiglia di divin moldavo, e il suo bicchierino (variante)',
    cat: 'garage',
    variants: ['bottiglia', 'bicchierino', 'liquore'],
    build(k) {
      if (k.variant === 'bottiglia') {
        k.post(0, 0, 0, 0.036, 0.17, [0.42, 0.17, 0.04]);
        k.blob(0, 0.17, 0, 0.036, 0.03, 0.036, [0.42, 0.17, 0.04]);
        k.post(0, 0.185, 0, 0.012, 0.07, [0.36, 0.14, 0.04]);
        k.post(0, 0.25, 0, 0.015, 0.024, BRASS);
        k.post(0, 0.05, 0, 0.0368, 0.075, [0.85, 0.78, 0.58]);
        k.post(0, 0.08, 0, 0.0374, 0.018, [0.55, 0.08, 0.07]);
      } else if (k.variant === 'bicchierino') {
        k.post(0, 0, 0, 0.022, 0.005, [0.75, 0.8, 0.8], { layer: 'glass' });
        k.post(0, 0, 0, 0.021, 0.055, [0.75, 0.82, 0.84], { layer: 'glass' });
      } else k.post(0, 0.004, 0, 0.0185, 0.036, [0.62, 0.27, 0.05]);
    },
  },
  {
    // in Blender (blender/biliardo/biliardo.py), come palle, stecca e lampada: le muove garage/billiards.ts
    id: 'biliardo',
    name: 'Biliardo da piramide russa, vecchio e rattoppato, lungo 2,6 lungo z',
    cat: 'garage',
    build: (k) => k.model('biliardo'),
  },
  {
    // n: il numero dipinto sulle bianche
    id: 'palla-biliardo',
    name: 'Palla da biliardo, raggio 3,4 cm (bianca col numero n, o la battente rossa)',
    cat: 'garage',
    variants: ['bianca', 'battente'],
    n: 8,
    build(k) {
      k.model('palla-biliardo');
      if (k.variant === 'battente') return;
      const size = 0.021;
      for (const s of [-1, 1])
        for (const r of digitRects(k.n)) {
          const [u, v] = [r.u * size, r.v * size];
          const y = Math.sqrt(0.034 ** 2 - u * u - v * v);
          k.box(u, s * y, -s * v, r.w * size, 0.0014, r.h * size, [0.13, 0.05, 0.05]);
        }
    },
  },
  {
    // la punta nell'origine, il manico verso +z
    id: 'stecca',
    name: 'Stecca da biliardo col manico nastrato, lunga 1,45',
    cat: 'garage',
    build: (k) => k.model('stecca'),
  },
  {
    // origine al centro del tubo, a 97 cm dal soffitto
    id: 'lampada-biliardo',
    name: 'Lampada a tre campane per il biliardo, lunga 1,9 lungo z (una lampadina è fulminata)',
    cat: 'garage',
    build(k) {
      k.model('lampada-biliardo');
      for (const z of [-0.68, 0]) k.light(0, -0.25, z, [1, 0.8, 0.5], 0.85, 3.6);
    },
  },
  {
    // si allunga con chi la usa (scala z)
    id: 'mira-biliardo',
    name: 'Mira del biliardo: riga lunga 1 verso −z, o il cerchio dove arriva la battente',
    cat: 'garage',
    variants: ['riga', 'cerchio'],
    build(k) {
      // niente glow: di giorno si spegnerebbe
      const c: RGB = [1, 0.97, 0.78];
      if (k.variant === 'riga') return k.box(0, 0, -0.5, 0.007, 0.002, 1, c);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        k.box(Math.sin(a) * 0.032, 0, Math.cos(a) * 0.032, 0.0104, 0.002, 0.006, c, {
          rot: [0, a, 0],
        });
      }
    },
  },
  {
    id: 'televisore-grande',
    name: 'Televisore a retroproiezione (lo schermo lo fa garage/decor/tv.ts)',
    cat: 'garage',
    build: bigTv,
  },
  {
    id: 'insegna-neon',
    name: 'Insegna al neon «ГАРАЖ», larga 2,5, a muro',
    cat: 'garage',
    build: neonSign,
  },
  {
    id: 'lucine-natale',
    name: 'Filo di lucine colorate a festoni, lungo 3,2 lungo z',
    cat: 'garage',
    build: fairyLights,
  },
]);
