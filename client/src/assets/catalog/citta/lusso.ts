import type { RGB } from '../../../render/clay';
import { defineAssets, type Kit } from '../../kit';

// Gli abbellimenti del garage fatti apposta (LUXURY in shared/src/garage.ts); gli altri sono mobili di casa.

const WOOD: RGB = [0.3, 0.14, 0.07];
const FELT: RGB = [0.06, 0.32, 0.17];
const DARK: RGB = [0.07, 0.07, 0.08];
const BRASS: RGB = [0.62, 0.47, 0.18];

/** il biliardo, lungo lungo z: gambe, sponde e buche. Palle e stecca le muove garage/billiards.ts */
function billiard(k: Kit) {
  const [hx, hz, top] = [0.72, 1.3, 0.84];
  for (const x of [-1, 1])
    for (const z of [-1, 0, 1]) {
      k.box(x * (hx - 0.14), 0.32, z * (hz - 0.16), 0.17, 0.64, 0.17, WOOD);
      k.box(x * (hx - 0.14), 0.05, z * (hz - 0.16), 0.23, 0.1, 0.23, WOOD);
    }
  k.box(0, 0.7, 0, hx * 2 - 0.12, 0.2, hz * 2 - 0.12, WOOD);
  k.box(0, top - 0.025, 0, hx * 2 - 0.16, 0.05, hz * 2 - 0.16, FELT);
  for (const s of [-1, 1]) {
    k.box(s * (hx - 0.05), top + 0.03, 0, 0.13, 0.11, hz * 2, WOOD);
    k.box(0, top + 0.03, s * (hz - 0.05), hx * 2, 0.11, 0.13, WOOD);
    // il gommino delle sponde
    k.box(s * (hx - 0.135), top + 0.02, 0, 0.05, 0.05, hz * 2 - 0.34, [0.05, 0.26, 0.14]);
    k.box(0, top + 0.02, s * (hz - 0.135), hx * 2 - 0.34, 0.05, 0.05, [0.05, 0.26, 0.14]);
    for (const z of [-1, 0, 1]) {
      const at = [s * (hx - (z ? 0.13 : 0.08)), z * (hz - 0.13)] as const;
      k.cyl(at[0], top + 0.05, at[1], 0.075, 0.08, DARK);
      k.cyl(at[0], top + 0.075, at[1], 0.09, 0.03, BRASS);
    }
  }
  k.collider(0, 0.46, 0, hx * 2, 0.92, hz * 2);
}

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
  const screen = (y: number, z: number, h: number, w: number, c: RGB, x = 0.21) =>
    k.box(x, y, z, 0.012, h, w, c, { layer: 'glow' });
  const bars: RGB[] = [
    [0.72, 0.72, 0.7],
    [0.68, 0.64, 0.1],
    [0.1, 0.6, 0.62],
    [0.12, 0.56, 0.14],
    [0.6, 0.12, 0.56],
    [0.62, 0.1, 0.09],
    [0.1, 0.12, 0.56],
  ];
  // la z cresce verso la sinistra di chi guarda
  bars.forEach((c, i) => screen(1.31, 0.6 - i * 0.2, 0.66, 0.2, c));
  screen(0.86, 0, 0.24, 1.4, [0.06, 0.06, 0.1]);
  screen(0.86, 0.42, 0.17, 0.3, [0.7, 0.7, 0.68], 0.214);
  screen(0.86, -0.42, 0.17, 0.3, [0.14, 0.14, 0.4], 0.214);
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
  const tube = (u0: number, v0: number, u1: number, v1: number, c: RGB, r = 0.024) => {
    const [du, dv] = [u1 - u0, v1 - v0];
    const len = Math.hypot(du, dv);
    // chi guarda da +x ha la z verso sinistra: u = -z
    const at = [(v0 + v1) / 2, -(u0 + u1) / 2] as const;
    const rot: [number, number, number] = [-Math.atan2(du, dv), 0, 0];
    k.cyl(0.1, ...at, r, len + r, c, { rot, layer: 'glow' });
    // l'alone sul pannello
    const halo = c.map((v) => v * 0.2) as RGB;
    k.box(0.045, ...at, 0.01, len + r * 5, r * 6, halo, { rot, layer: 'glow' });
  };
  k.box(0.02, 0, 0, 0.04, 0.92, 2.5, [0.1, 0.09, 0.11]);
  const [word, h, gap] = ['ГАРАЖ', 0.48, 0.1];
  const wide = [...word].reduce((w, l) => w + WIDTH[l]! * h + gap, -gap);
  let u = -wide / 2;
  for (const l of word) {
    for (const [a, b, c, d] of LETTERS[l]!)
      tube(u + a * h, b * h - 0.12, u + c * h, d * h - 0.12, [1.9, 0.5, 0.9]);
    u += WIDTH[l]! * h + gap;
  }
  tube(-1.1, -0.28, 1.1, -0.28, [0.4, 1.3, 1.7]);
  tube(-1.1, -0.34, 0.8, -0.34, [0.4, 1.3, 1.7], 0.013);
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
    else k.blob(0.03, y0 - 0.035, z0, 0.02, 0.028, 0.02, colors[i % 4]!, { layer: 'glow' });
  }
  k.light(0.4, -0.1, 0, [1, 0.62, 0.42], 0.4, 3.2);
}

export const LUSSO = defineAssets([
  {
    id: 'biliardo',
    name: 'Biliardo da piramide russa, lungo 2,6 lungo z',
    cat: 'garage',
    build: billiard,
  },
  {
    id: 'palla-biliardo',
    name: 'Palla da biliardo, raggio 3,4 cm (bianca, o la battente rossa)',
    cat: 'garage',
    variants: ['bianca', 'battente'],
    build(k) {
      const c: RGB = k.variant === 'battente' ? [0.5, 0.05, 0.05] : [0.9, 0.87, 0.78];
      k.blob(0, 0, 0, 0.034, 0.034, 0.034, c);
      // il numero, o il puntino: si vede che rotola
      for (const s of [-1, 1])
        k.blob(0, s * 0.0275, 0, 0.0065, 0.0072, 0.0065, k.variant === 'battente' ? BRASS : DARK);
    },
  },
  {
    // la punta nell'origine, il manico verso +z
    id: 'stecca',
    name: 'Stecca da biliardo, lunga 1,45',
    cat: 'garage',
    build(k) {
      const rot: [number, number, number] = [Math.PI / 2, 0, 0];
      k.cyl(0, 0, 0.012, 0.0062, 0.024, [0.25, 0.4, 0.6], { rot });
      k.cyl(0, 0, 0.42, 0.0075, 0.8, [0.76, 0.58, 0.34], { rot });
      k.cyl(0, 0, 1.13, 0.0125, 0.64, WOOD, { rot });
      k.cyl(0, 0, 0.82, 0.0132, 0.03, BRASS, { rot });
    },
  },
  {
    // si allunga con chi la usa (scala z)
    id: 'mira-biliardo',
    name: 'Linea di mira del biliardo, lunga 1 verso −z',
    cat: 'garage',
    build: (k) => k.box(0, 0, -0.5, 0.004, 0.002, 1, [0.9, 0.86, 0.6], { layer: 'glow' }),
  },
  {
    id: 'televisore-grande',
    name: 'Televisore a retroproiezione col monoscopio',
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
