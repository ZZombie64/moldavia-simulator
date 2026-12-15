import { C, defineAssets, type Kit } from '../../kit';
import type { RGB } from '../../../render/clay';

// I negozi del quartiere (per ora lo Sputnik, il minimarket sul viale): quello che hanno solo loro.
// Lo Sputnik è un padiglione di lamiera grigia con la fascia blu, come i negozi di paese di quegli anni:
// vetrine coi cartelloni dipinti, la porta azzurra fra due pannelli bianchi, l'insegna rossa sopra la
// porta, gli scalini e la ringhiera rossa. Dentro banchi frigo col vetro, scaffali rossi pieni e la cassa
// con la bilancia. Il guscio lo costruisce world/city/market.ts.

/** lettere a 5 x 7 quadretti, X = acceso; solo quelle che servono (le insegne sono in cirillico) */
const GLYPHS: Record<string, string[]> = {
  С: ['.XXXX', 'X....', 'X....', 'X....', 'X....', 'X....', '.XXXX'],
  П: ['XXXXX', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X'],
  У: ['X...X', 'X...X', 'X...X', '.XXXX', '....X', '....X', '.XXX.'],
  Т: ['XXXXX', '..X..', '..X..', '..X..', '..X..', '..X..', '..X..'],
  Н: ['X...X', 'X...X', 'X...X', 'XXXXX', 'X...X', 'X...X', 'X...X'],
  И: ['X...X', 'X...X', 'X..XX', 'X.X.X', 'XX..X', 'X...X', 'X...X'],
  К: ['X...X', 'X..X.', 'X.X..', 'XX...', 'X.X..', 'X..X.', 'X...X'],
  Р: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....', 'X....'],
  О: ['.XXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'X...X', '.XXX.'],
  Д: ['..XX.', '.X.X.', '.X.X.', '.X.X.', '.X.X.', 'XXXXX', 'X...X'],
  Ы: ['X...X', 'X...X', 'X...X', 'XX..X', 'X.X.X', 'X.X.X', 'XX..X'],
  // per l'insegna del negozio di vestiti (catalog/negozi/vestiti.ts)
  В: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
  Ш: ['X...X', 'X...X', 'X.X.X', 'X.X.X', 'X.X.X', 'X.X.X', 'XXXXX'],
  Ь: ['X....', 'X....', 'X....', 'XXXX.', 'X...X', 'X...X', 'XXXX.'],
  Ф: ['..X..', '.XXX.', 'X.X.X', 'X.X.X', '.XXX.', '..X..', '..X..'],
  Л: ['..XXX', '.X..X', '.X..X', '.X..X', '.X..X', 'X...X', 'X...X'],
  Е: ['XXXXX', 'X....', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  Г: ['XXXXX', 'X....', 'X....', 'X....', 'X....', 'X....', 'X....'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};
const SIGN_RED: RGB = [0.78, 0.14, 0.1];
const RED: RGB = [0.7, 0.12, 0.1];
const WHITE: RGB = [0.9, 0.9, 0.87];

/**
 * Scrive una parola sul piano x = `x` (davanti = +x), centrata su z = 0, con la base a `y`: quadretti di
 * lato `px`; `lean` la fa salire verso destra, come le scritte a pennello dei cartelloni.
 */
export function write(
  k: Kit,
  word: string,
  x: number,
  y: number,
  px: number,
  color: RGB,
  layer: 'glow' | 'decal',
  lean = 0,
  /** dove sta il centro della scritta lungo z (di solito 0) */
  at = 0,
) {
  const z0 = ((word.length * 6 - 1) * px) / 2 + at;
  for (const [i, ch] of [...word].entries())
    GLYPHS[ch]!.forEach((row, r) =>
      [...row].forEach((on, c) => {
        if (on !== 'X') return;
        const z = z0 - (i * 6 + c) * px - px / 2;
        k.box(
          x,
          y + (6 - r) * px + px / 2 - (z - at) * lean,
          z,
          0.01,
          px * 0.95,
          px * 0.95,
          color,
          {
            layer,
          },
        );
      }),
    );
}

/** merce sugli scaffali e nei banchi: scatole, barattoli, bottiglie, sacchetti di tanti colori */
const GOODS: RGB[] = [
  [0.85, 0.2, 0.12],
  [0.92, 0.75, 0.2],
  [0.95, 0.55, 0.15],
  [0.2, 0.45, 0.8],
  [0.25, 0.6, 0.3],
  [0.9, 0.88, 0.8],
  [0.55, 0.22, 0.15],
  [0.75, 0.35, 0.55],
];
const pickGood = (k: Kit) => GOODS[Math.floor(k.rnd() * GOODS.length)]!;

export const NEGOZI = defineAssets([
  {
    id: 'insegna-sputnik',
    name: 'Insegna dello Sputnik: tabella rossa sopra la porta, «СПУТНИК» in bianco',
    cat: 'mercato',
    build(k) {
      // origine al centro del bordo basso, appoggiata al muro; davanti (+x) la strada
      k.block(0, 0.06, 0, 0.42, -1.25, 1.25, SIGN_RED);
      write(k, 'СПУТНИК', 0.065, 0.07, 0.04, WHITE, 'decal', 0.03);
    },
  },
  {
    id: 'vetrina-negozio',
    name: 'Vetrina col cartellone dipinto (varianti: carne, prodotti, gelati)',
    cat: 'mercato',
    variants: ['carne', 'prodotti', 'gelati'],
    build(k) {
      // origine al centro del davanzale, sul muro, davanti (+x) fuori. Larga 2,6, alta 1,9. Il
      // cartellone è dietro il vetro, acceso dalle luci del negozio
      const W = 2.6,
        H = 1.9;
      for (const s of [-1, 1])
        k.block(0, 0.07, 0, H, s * (W / 2) - 0.06, s * (W / 2) + 0.06, WHITE);
      for (const y of [0, H - 0.08, H * 0.82]) k.block(0, 0.07, y, y + 0.08, -W / 2, W / 2, WHITE);
      k.block(0, 0.07, 0.08, H * 0.82, -0.03, 0.03, WHITE);
      // la fascia in alto: vetro scuro
      k.block(
        0.01,
        0.03,
        H * 0.82 + 0.08,
        H - 0.08,
        -W / 2 + 0.06,
        W / 2 - 0.06,
        [0.14, 0.16, 0.2],
      );
      const ph = H * 0.82 - 0.08;
      const v = k.variant || 'prodotti';
      const bg: RGB =
        v === 'carne' ? [0.8, 0.72, 0.6] : v === 'gelati' ? [0.55, 0.65, 0.85] : [0.95, 0.82, 0.35];
      k.block(0.01, 0.02, 0.08, ph, -W / 2 + 0.06, W / 2 - 0.06, bg, { layer: 'glow' });
      const art = (z: number, y: number, ry: number, rz: number, c: RGB) =>
        k.blob(0.025, y, z, 0.008, ry, rz, c, { layer: 'glow' });
      if (v === 'carne') {
        // salumi, prosciutto, pane
        art(-0.8, 0.55, 0.22, 0.28, [0.7, 0.3, 0.25]);
        art(-0.35, 0.95, 0.18, 0.22, [0.85, 0.55, 0.4]);
        art(0.45, 0.6, 0.24, 0.32, [0.6, 0.25, 0.2]);
        art(0.85, 1.05, 0.16, 0.2, [0.9, 0.7, 0.45]);
        art(0.1, 1.15, 0.14, 0.18, [0.75, 0.45, 0.3]);
        return;
      }
      write(k, 'ПРОДУКТЫ', 0.03, 1.0, 0.04, [0.12, 0.2, 0.55], 'glow', 0.1);
      if (v === 'prodotti') {
        // verdura e frutta sotto la scritta
        art(-0.7, 0.42, 0.2, 0.2, [0.25, 0.6, 0.25]);
        art(-0.3, 0.36, 0.18, 0.18, [0.85, 0.2, 0.15]);
        art(0.1, 0.46, 0.22, 0.22, [0.3, 0.65, 0.3]);
        art(0.55, 0.38, 0.17, 0.17, [0.95, 0.6, 0.15]);
        art(0.9, 0.46, 0.15, 0.15, [0.85, 0.2, 0.15]);
        return;
      }
      // il pinguino dei gelati, e due coppe
      art(0.75, 0.5, 0.3, 0.2, [0.1, 0.1, 0.14]);
      k.blob(0.03, 0.45, 0.75, 0.008, 0.2, 0.13, WHITE, { layer: 'glow' });
      art(0.75, 0.85, 0.12, 0.12, [0.1, 0.1, 0.14]);
      for (const z of [-0.8, -0.2]) {
        art(z, 0.6, 0.16, 0.16, [0.95, 0.85, 0.9]);
        art(z, 0.35, 0.08, 0.16, [0.85, 0.6, 0.3]);
      }
    },
  },
  {
    id: 'porta-sputnik',
    name: 'Porta del negozio: anta azzurra fra due pannelli bianchi, sopraluce a vetri',
    cat: 'mercato',
    build(k) {
      // origine al centro della soglia, sul filo del muro, davanti (+x) fuori. Passaggio largo 1,4, alto
      // 2,3; l'anta azzurra è spalancata verso dentro, contro il muro dalla parte +z
      const O = 0.7;
      for (const s of [-1, 1]) {
        k.block(0, 0.08, 0, 2.3, s * O, s * (O + 0.62), WHITE);
        k.block(0, 0.09, 0, 2.3, s * (O + 0.62), s * (O + 0.68), [0.75, 0.75, 0.72]);
        k.block(-0.02, 0.09, 0, 2.3, s * O - 0.04, s * O + 0.04, WHITE);
      }
      k.box(0.085, 1.45, -O - 0.2, 0.005, 0.2, 0.2, RED, { layer: 'decal' }); // il cartello degli orari
      // sopraluce coi vetri scuri
      k.block(-0.02, 0.09, 2.3, 2.75, -O - 0.68, O + 0.68, WHITE);
      for (const z of [-1, 0, 1])
        k.block(0.06, 0.095, 2.36, 2.69, z * 0.45 - 0.2, z * 0.45 + 0.2, [0.14, 0.16, 0.2]);
      // l'anta aperta del tutto, appoggiata al muro di dentro (il muro è spesso 25 cm)
      k.block(-0.33, -0.28, 0.02, 2.26, O + 0.04, O + 1.4, [0.3, 0.62, 0.8]);
      k.block(-0.34, -0.33, 1.35, 1.85, O + 0.27, O + 1.17, [0.85, 0.9, 0.95]);
    },
  },
  {
    id: 'ringhiera-rossa',
    name: 'Ringhiera di tubo rosso, coi ferri a zig-zag (variante: lunghezza in metri)',
    cat: 'mercato',
    build(k) {
      // origine a terra al centro, lunga lungo z
      const L = Number(k.variant) || 2;
      const H = 0.95;
      for (const s of [-1, 1]) k.post(0, 0, s * (L / 2 - 0.03), 0.025, H, RED);
      for (const y of [0.12, H]) k.cyl(0, y, 0, 0.02, L, RED, { rot: [Math.PI / 2, 0, 0] });
      const n = Math.max(1, Math.round(L / 0.5));
      const step = L / n;
      const len = Math.hypot(step, H - 0.12);
      const tilt = Math.atan2(step, H - 0.12);
      for (let i = 0; i < n; i++)
        k.cyl(0, (H + 0.12) / 2, -L / 2 + step * (i + 0.5), 0.012, len, RED, {
          rot: [i % 2 ? tilt : -tilt, 0, 0],
        });
    },
  },
  {
    id: 'banco-frigo',
    name: 'Banco frigo col vetro curvo: zoccolo rosso, merce in vista, lungo 2 m',
    cat: 'mercato',
    build(k) {
      // davanti (+x) i clienti; lungo z. Profondo 0,9
      k.block(-0.45, 0.45, 0, 0.12, -1, 1, [0.25, 0.08, 0.06]);
      k.block(-0.2, 0.42, 0.12, 0.78, -1, 1, RED);
      k.block(-0.45, -0.2, 0.12, 0.9, -1, 1, [0.82, 0.82, 0.8]); // il ripiano di chi serve
      k.block(-0.2, 0.42, 0.78, 0.84, -1, 1, [0.75, 0.76, 0.74]);
      // la merce sul piano, in due file
      for (let i = 0; i < 18; i++) {
        const z = -0.88 + (i % 9) * 0.22;
        const x = i < 9 ? 0.18 : -0.05;
        const c = pickGood(k);
        if (k.rnd() < 0.5) k.block(x - 0.09, x + 0.09, 0.84, 0.9, z - 0.09, z + 0.09, c);
        else for (let j = 0; j < 3; j++) k.blob(x, 0.88, z - 0.06 + j * 0.06, 0.04, 0.04, 0.035, c);
      }
      // il vetro: davanti inclinato, sopra piatto, i fianchi; luce bianca sotto il coperchio
      const GL: RGB = [0.72, 0.84, 0.88];
      k.box(0.33, 1.05, 0, 0.02, 0.48, 1.98, GL, { rot: [0, 0, 0.45] });
      k.block(-0.25, 0.25, 1.26, 1.29, -1, 1, GL);
      for (const s of [-1, 1])
        k.block(-0.45, 0.43, 0.84, 1.29, s - 0.02, s + 0.02, [0.8, 0.8, 0.78]);
      k.block(-0.2, 0.2, 1.24, 1.26, -0.95, 0.95, [1, 0.98, 0.9], { layer: 'glow' });
      k.collider(0, 0.65, 0, 0.9, 1.3, 2);
    },
  },
  {
    id: 'scaffale-alimentari',
    name: 'Scaffale a muro rosso, pieno di barattoli, pacchi e bottiglie, lungo 2,4 m (variante: basso)',
    cat: 'mercato',
    // basso: alto 95 cm, sta sotto le vetrine
    variants: ['alto', 'basso'],
    build(k) {
      // davanti (+x) la stanza, dietro il muro; profondo 0,35
      const WOOD: RGB = [0.62, 0.22, 0.14];
      const low = k.variant === 'basso';
      if (low) {
        // un mobiletto: fianchi pieni e il piano sopra, vuoto (sotto le vetrine non ci sta altro)
        for (const z of [-1.2, 1.2]) k.block(-0.17, 0.17, 0, 0.95, z - 0.02, z + 0.02, WOOD);
        k.block(-0.18, 0.18, 0.92, 0.96, -1.22, 1.22, WOOD);
        k.block(-0.17, -0.15, 0, 0.92, -1.2, 1.2, [0.86, 0.86, 0.84]);
      } else
        for (const z of [-1.18, 0, 1.18])
          k.block(-0.17, -0.14, 0.4, 2.3, z - 0.02, z + 0.02, [0.7, 0.7, 0.68]);
      for (let s = 0; s < (low ? 2 : 5); s++) {
        const y = low ? 0.06 + s * 0.42 : 0.45 + s * 0.42;
        k.block(-0.17, 0.17, y, y + 0.03, -1.2, 1.2, WOOD);
        // una fila di roba diversa per ripiano, scelta col seme del mobile
        const kind = Math.floor(k.rnd() * 4);
        let z = -1.12;
        while (z < 1.05) {
          const c = pickGood(k);
          if (kind === 0) {
            // barattoli
            k.post(0.02, y + 0.03, z + 0.05, 0.045, 0.13, c);
            k.post(0.02, y + 0.16, z + 0.05, 0.047, 0.02, [0.75, 0.6, 0.25]);
            z += 0.11;
          } else if (kind === 1) {
            // pacchi di pasta e biscotti
            const w = 0.12 + k.rnd() * 0.08;
            k.block(-0.08, 0.1, y + 0.03, y + 0.27, z, z + w, c);
            z += w + 0.02;
          } else if (kind === 2) {
            // bottiglie
            k.post(0.02, y + 0.03, z + 0.04, 0.035, 0.24, c);
            k.post(0.02, y + 0.27, z + 0.04, 0.014, 0.06, c);
            z += 0.09;
          } else {
            // sacchetti
            k.blob(0.02, y + 0.12, z + 0.08, 0.08, 0.1, 0.08, c);
            z += 0.17;
          }
        }
      }
      if (low) k.collider(0, 0.48, 0, 0.36, 0.96, 2.44);
      else k.collider(0, 1.15, 0, 0.35, 2.3, 2.4);
    },
  },
  {
    id: 'cassa-bilancia',
    name: 'Bancone bianco della cassa, con la bilancia e il registratore',
    cat: 'mercato',
    build(k) {
      // davanti (+x) i clienti, dietro (-x) chi sta alla cassa; lungo z, 2,4 m
      k.block(-0.3, 0.3, 0, 0.92, -1.2, 1.2, WHITE, { solid: true });
      k.block(0.3, 0.31, 0.05, 0.2, -1.2, 1.2, RED);
      k.block(-0.34, 0.34, 0.92, 0.96, -1.22, 1.22, [0.82, 0.82, 0.8]);
      // la bilancia, col piatto e il quadrante verde acceso verso il cliente
      k.block(-0.12, 0.18, 0.96, 1.04, -0.55, -0.25, [0.85, 0.85, 0.83]);
      k.block(-0.1, 0.16, 1.04, 1.06, -0.54, -0.26, C.chrome);
      k.block(-0.05, 0.05, 1.04, 1.3, -0.42, -0.38, [0.85, 0.85, 0.83]);
      k.block(-0.06, 0.06, 1.3, 1.4, -0.5, -0.3, [0.25, 0.25, 0.27]);
      k.box(0.065, 1.35, -0.4, 0.005, 0.05, 0.14, [0.4, 0.95, 0.45], { layer: 'glow' });
      // il registratore di cassa
      k.block(-0.25, 0.05, 0.96, 1.08, 0.3, 0.7, [0.25, 0.25, 0.27]);
      k.box(-0.15, 1.15, 0.5, 0.16, 0.14, 0.3, [0.3, 0.3, 0.32], { rot: [0, 0, 0.3] });
      // caramelle in vasi di vetro
      for (const z of [0.9, 1.05]) {
        k.post(0.15, 0.96, z, 0.06, 0.2, [0.75, 0.84, 0.86]);
        k.blob(0.15, 1.04, z, 0.05, 0.06, 0.05, pickGood(k));
      }
    },
  },
  {
    id: 'plafoniera',
    name: 'Plafoniera quadrata accesa, da soffitto',
    cat: 'mercato',
    build(k) {
      // origine sul soffitto, pende in giù
      k.block(-0.32, 0.32, -0.05, 0, -0.32, 0.32, WHITE);
      k.block(-0.28, 0.28, -0.06, -0.05, -0.28, 0.28, [1, 0.98, 0.92], { layer: 'glow' });
    },
  },
  {
    id: 'aiuola-sassi',
    name: 'Aiuola bordata di sassi imbiancati, con due vasi bianchi in fondo',
    cat: 'mercato',
    build(k) {
      // lunga lungo z (4 m), larga 0,7; i vasi oltre il capo +z
      const STONE: RGB = [0.86, 0.85, 0.8];
      k.block(-0.32, 0.32, 0, 0.18, -2, 2, [0.33, 0.25, 0.18]);
      for (let i = 0; i < 46; i++) {
        const z = -2 + (i % 23) * (4 / 22);
        const x = i < 23 ? 0.33 : -0.33;
        const r = 0.08 + k.rnd() * 0.04;
        k.blob(x, 0.1 + k.rnd() * 0.1, z, r, r * 0.8, r, STONE);
      }
      for (let i = 0; i < 12; i++)
        k.blob(-0.2 + k.rnd() * 0.4, 0.22, -1.8 + i * 0.32, 0.1, 0.12, 0.1, C.green);
      for (const z of [2.4, 2.9]) {
        k.post(0, 0, z, 0.18, 0.22, STONE);
        k.blob(0, 0.26, z, 0.14, 0.08, 0.14, C.green);
      }
      k.collider(0, 0.12, 0.25, 0.8, 0.24, 5);
    },
  },
]);
