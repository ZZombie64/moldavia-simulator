import type { RGB } from '../../../render/clay';
import { defineAssets, type Kit } from '../../kit';

// Navi, gli edifici della cartina di Davide (docs/mappa/navi/README.md), visti da fuori e chiusi: municipio, banca,
// milizia, posta, mensa, circolo, scuola, torre dell'acqua, chiesa. Municipio (il piano terra) e chiesa sono vuoti
// dentro e ci si entra: l'arredo è in world/navi/interni.ts, le porte e la gente in npc/places.ts. Il mercato è una
// tettoia aperta, con la baracca della cassa: ci si cammina sotto. Poi la benzina, il cantiere delle barche e la collina: filari, muretto a secco, lampione, torchio.
// Davanti +x (dove c'è l'ingresso), origine a terra al centro. Fatti in codice (Phil, 21 dicembre).

const CONC: RGB = [0.6, 0.59, 0.55];
const CONC_D: RGB = [0.46, 0.45, 0.42];
const STONE: RGB = [0.66, 0.63, 0.55];
const STONE_D: RGB = [0.44, 0.42, 0.38];
const PLASTER: RGB = [0.8, 0.74, 0.58];
const WHITE: RGB = [0.88, 0.87, 0.82];
const LIME: RGB = [0.86, 0.86, 0.84];
const IRON: RGB = [0.24, 0.25, 0.27];
const RUST: RGB = [0.48, 0.3, 0.2];
const TIN: RGB = [0.42, 0.45, 0.46];
const WOOD: RGB = [0.36, 0.25, 0.16];
const WOOD_L: RGB = [0.55, 0.42, 0.28];
const DOOR: RGB = [0.3, 0.2, 0.13];
const GLASS: RGB = [0.5, 0.6, 0.65];
const LIT: RGB = [0.95, 0.78, 0.42];
const MILITIA: RGB = [0.42, 0.5, 0.55];
const MILITIA_D: RGB = [0.26, 0.33, 0.4];
const RED: RGB = [0.6, 0.12, 0.1];
const YELLOW: RGB = [0.85, 0.68, 0.18];
const BLUE: RGB = [0.14, 0.26, 0.55];
const GOLD: RGB = [0.78, 0.6, 0.22];

/** le lettere delle insegne, a quadretti come il cartello di Navi (porto.ts) */
const FONT: Record<string, string[]> = {
  A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'],
  B: ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'],
  C: ['XXX', 'X..', 'X..', 'X..', 'XXX'],
  E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'],
  I: ['X', 'X', 'X', 'X', 'X'],
  L: ['X..', 'X..', 'X..', 'X..', 'XXX'],
  M: ['X...X', 'XX.XX', 'X.X.X', 'X...X', 'X...X'],
  N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
  O: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
  P: ['XXX', 'X.X', 'XXX', 'X..', 'X..'],
  R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'],
  S: ['XXX', 'X..', 'XXX', '..X', 'XXX'],
  T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
  U: ['X.X', 'X.X', 'X.X', 'X.X', 'XXX'],
  Z: ['XXX', '..X', '.X.', 'X..', 'XXX'],
};

/** una scritta sulla faccia +x (a quota x), centrata in z, alta `h`: ogni riga piena è un pezzo solo */
function sign(k: Kit, word: string, x: number, y: number, z: number, h: number, c: RGB) {
  const px = h / 5;
  const cols = [...word].reduce((n, ch) => n + FONT[ch]![0]!.length + 1, -1);
  let at = 0;
  for (const ch of word) {
    FONT[ch]!.forEach((row, r) => {
      for (const m of row.matchAll(/X+/g)) {
        const w = m[0].length * px;
        // si legge da +x: la prima lettera sta verso +z
        const zc = z + (cols * px) / 2 - (at + m.index) * px - w / 2;
        k.box(x + 0.03, y + h / 2 - (r + 0.5) * px, zc, 0.06, px * 1.04, w, c);
      }
    });
    at += FONT[ch]![0]!.length + 1;
  }
}

/** da che parte guarda un muro: davanti, dietro, i fianchi */
type Side = 'x+' | 'x-' | 'z+' | 'z-';
interface WinOpts {
  /** quanto spesso è accesa (0–1) */
  lit?: number;
  /** con le inferriate */
  bars?: boolean;
}
/** una finestra a due ante su un muro a distanza `wall` dal centro; `t` dove, lungo il muro */
function windowAt(
  k: Kit,
  side: Side,
  wall: number,
  t: number,
  y: number,
  w: number,
  h: number,
  frame: RGB,
  o: WinOpts = {},
) {
  const s = side[1] === '+' ? 1 : -1;
  const put = (
    d0: number,
    d1: number,
    y0: number,
    y1: number,
    a: number,
    b: number,
    c: RGB,
    layer?: 'glass' | 'glow',
  ) => {
    const [p, q] = [s * (wall + d0), s * (wall + d1)];
    if (side[0] === 'x') k.block(p, q, y0, y1, a, b, c, { layer });
    else k.block(a, b, y0, y1, p, q, c, { layer });
  };
  const [pane, layer] =
    k.rnd() < (o.lit ?? 0.08) ? [LIT, 'glow' as const] : [GLASS, 'glass' as const];
  put(-0.02, 0.04, y, y + h, t - w / 2, t + w / 2, frame);
  put(0.03, 0.06, y + 0.07, y + h - 0.07, t - w / 2 + 0.07, t - 0.03, pane, layer);
  put(0.03, 0.06, y + 0.07, y + h - 0.07, t + 0.03, t + w / 2 - 0.07, pane, layer);
  put(-0.02, 0.16, y - 0.09, y, t - w / 2 - 0.1, t + w / 2 + 0.1, STONE_D);
  if (o.bars)
    for (let b = t - w / 2 + 0.12; b < t + w / 2; b += 0.2)
      put(0.1, 0.13, y, y + h, b - 0.015, b + 0.015, IRON);
}
/** una fila di finestre a passo regolare fra a e b, saltando quelle in `skip` */
function windows(
  k: Kit,
  side: Side,
  wall: number,
  [a, b]: [number, number],
  n: number,
  y: number,
  w: number,
  h: number,
  frame: RGB,
  o: WinOpts & { skip?: (t: number) => boolean } = {},
) {
  for (let i = 0; i < n; i++) {
    const t = a + ((i + 0.5) * (b - a)) / n;
    if (!o.skip?.(t)) windowAt(k, side, wall, t, y, w, h, frame, o);
  }
}
/** il corpo di un edificio: muri, zoccolo, cornicione e tetto piatto, con la sua scatola d'urto */
function body(
  k: Kit,
  hx: number,
  hz: number,
  H: number,
  c: RGB,
  trim: RGB,
  /** il piano terra vuoto: quota del pavimento e del soffitto, porta sulla faccia +x (larga, alta) */
  hollow?: { floor: number; top: number; door: [number, number] },
) {
  if (hollow) {
    const o = { solid: true };
    const { floor, top } = hollow;
    k.block(-hx, hx, 0, floor, -hz, hz, STONE, o);
    k.block(-hx, hx, top, H, -hz, hz, c, o);
    room(k, [-hx, hx], [-hz, hz], [floor, top], 0.3, hollow.door, c);
  } else k.block(-hx, hx, 0, H, -hz, hz, c);
  k.block(-hx - 0.06, hx + 0.06, 0, 0.7, -hz - 0.06, hz + 0.06, STONE_D);
  k.block(-hx - 0.3, hx + 0.3, H, H + 0.25, -hz - 0.3, hz + 0.3, trim);
  k.block(-hx, hx, H + 0.25, H + 0.6, -hz, hz, trim);
  if (!hollow) k.collider(0, (H + 0.6) / 2, 0, hx * 2, H + 0.6, hz * 2);
}
/** quattro muri attorno a una stanza, solidi, col buco della porta in mezzo alla faccia +x */
function room(
  k: Kit,
  [x0, x1]: [number, number],
  [z0, z1]: [number, number],
  [y0, y1]: [number, number],
  t: number,
  [w, h]: [number, number],
  c: RGB,
  /** senza il muro di dietro (il campanile, che si apre sulla navata) */
  open = false,
) {
  const o = { solid: true };
  if (!open) k.block(x0, x0 + t, y0, y1, z0, z1, c, o);
  const back = open ? x0 : x0 + t;
  k.block(back, x1, y0, y1, z0, z0 + t, c, o);
  k.block(back, x1, y0, y1, z1 - t, z1, c, o);
  k.block(x1 - t, x1, y0, y1, z0 + t, -w / 2, c, o);
  k.block(x1 - t, x1, y0, y1, w / 2, z1 - t, c, o);
  k.block(x1 - t, x1, y0 + h, y1, -w / 2, w / 2, c, o);
}
/** la cornice di pietra attorno a una porta vera, sulla faccia +x */
function frame(k: Kit, x: number, y: number, w: number, h: number) {
  for (const s of [-1, 1])
    k.block(x - 0.02, x + 0.1, y, y + h + 0.15, (s * w) / 2, s * (w / 2 + 0.15), STONE);
  k.block(x - 0.02, x + 0.1, y + h, y + h + 0.15, -w / 2, w / 2, STONE);
}
/** la porta a due battenti sulla faccia +x */
function door(k: Kit, x: number, y: number, z: number, w: number, h: number, c: RGB) {
  k.block(x - 0.02, x + 0.1, y, y + h + 0.15, z - w / 2 - 0.15, z + w / 2 + 0.15, STONE);
  for (const s of [-1, 1]) {
    k.block(x + 0.08, x + 0.14, y, y + h, z + s * 0.02, z + (s * w) / 2, c);
    k.block(x + 0.13, x + 0.16, y + 0.25, y + h * 0.45, z + s * 0.2, z + s * (w / 2 - 0.15), DOOR);
    k.block(x + 0.14, x + 0.2, y + 1, y + 1.12, z + s * 0.08, z + s * 0.14, GOLD);
  }
}
/** la gradinata davanti alla porta: n gradini da 15 cm che si salgono coi piedi */
function steps(k: Kit, x: number, n: number, hz: number) {
  for (let i = 0; i < n; i++) {
    const top = (n - i) * 0.15;
    const x1 = x + 0.9 + i * 0.36;
    const w = hz + i * 0.12;
    k.block(x, x1, i ? top - 0.15 : 0, top, -w, w, i % 2 ? STONE : STONE_D);
    k.collider((x + x1) / 2, top / 2, 0, x1 - x, top, w * 2);
  }
}
/** la bandiera a tre bande su un'asta che parte da (x, y) */
function flag(k: Kit, x: number, y: number, z: number, h: number) {
  k.post(x, y, z, 0.05, h, IRON);
  k.blob(x, y + h, z, 0.09, 0.09, 0.09, GOLD);
  [BLUE, YELLOW, RED].forEach((c, i) =>
    k.box(x + Math.sin(i * 1.3) * 0.1, y + h - 0.6, z - 0.32 - i * 0.5, 0.03, 0.95, 0.52, c, {
      rot: [0, (i - 1) * 0.35, 0],
    }),
  );
}
/** la cupola a cipolla: pancia, collo e punta con la croce; (x, y) è la base */
function onion(k: Kit, x: number, y: number, r: number, c: RGB) {
  k.post(x, y, 0, r * 0.75, r * 0.3, WHITE);
  k.blob(x, y + r * 0.9, 0, r, r * 0.85, r, c);
  k.cone(x, y + r * 1.4, 0, r * 0.62, r * 1.1, c);
  const top = y + r * 2.4;
  k.block(x - 0.04, x + 0.04, top - 0.1, top + 1.3, -0.04, 0.04, GOLD);
  k.block(x - 0.04, x + 0.04, top + 0.85, top + 0.93, -0.38, 0.38, GOLD);
  k.block(x - 0.04, x + 0.04, top + 1.05, top + 1.12, -0.2, 0.2, GOLD);
  k.box(x, top + 0.42, 0, 0.08, 0.07, 0.42, GOLD, { rot: [0.35, 0, 0] });
}

/** i banchi del mercato, nel suo sistema: centro (lunghi 2,8 lungo z). Manca quello dov'è la baracca */
export const STALLS: [number, number][] = [-5.4, 0, 5.2].flatMap((x) =>
  [-8.6, -2.35, 2.35, 8.6].filter((z) => x > -5 || z < 8).map((z): [number, number] => [x, z]),
);
const TARP: RGB[] = [
  [0.2, 0.32, 0.26],
  [0.24, 0.3, 0.42],
  [0.5, 0.42, 0.3],
  [0.42, 0.2, 0.16],
];

export const CITTA_NAVI = defineAssets([
  {
    // un banco della piazza: di notte il telone a gobbe legato sopra, di giorno la merce. Origine a terra al centro
    id: 'banco-piata',
    name: 'Banco del mercato di Navi: chiuso dal telone, o con la merce',
    cat: 'mercato',
    variants: ['chiuso', 'uva', 'pomodori', 'peperoni', 'angurie', 'formaggi', 'calze'],
    build(k) {
      k.block(-0.7, 0.7, 0, 0.73, -1.32, 1.32, WOOD_L);
      if (k.variant === 'chiuso') {
        const c = k.pick(TARP);
        k.block(-0.78, 0.78, 0.5, 0.88, -1.4, 1.4, c);
        for (let i = 0; i < 3; i++)
          k.blob((k.rnd() - 0.5) * 0.4, 0.86, -0.95 + i * 0.55, 0.5, 0.2 + k.rnd() * 0.25, 0.42, c);
        for (const z of [-0.7, 0.62]) k.block(-0.8, 0.8, 0.6, 0.62, z, z + 0.03, WOOD);
        return;
      }
      k.block(-0.76, 0.76, 0.73, 0.78, -1.38, 1.38, WOOD);
      k.block(0.68, 0.77, 0.35, 0.78, -1.38, 1.38, k.pick(TARP));
      if (k.variant === 'formaggi') {
        // la tovaglia, le forme di brinza, il coltello, i barattoli
        k.block(-0.6, 0.62, 0.78, 0.79, -1.25, 1.25, WHITE);
        for (let i = 0; i < 9; i++)
          k.post(
            -0.3 + (i % 2) * 0.55,
            0.79,
            -1 + i * 0.24,
            0.13,
            0.1 + k.rnd() * 0.08,
            [0.9, 0.86, 0.7],
          );
        for (let i = 0; i < 5; i++) k.post(-0.55, 0.79, -0.9 + i * 0.16, 0.05, 0.16, GLASS);
        return;
      }
      if (k.variant === 'calze') {
        for (let i = 0; i < 24; i++)
          k.box(
            -0.5 + (i % 4) * 0.32,
            0.81 + k.rnd() * 0.04,
            -1.15 + Math.floor(i / 4) * 0.45,
            0.26,
            0.05,
            0.34,
            k.pick([RED, BLUE, WHITE, IRON, YELLOW, [0.5, 0.35, 0.55]]),
            { rot: [0, (k.rnd() - 0.5) * 0.7, 0] },
          );
        return;
      }
      for (const z of [-0.85, 0, 0.85])
        k.include('cassetta-frutta', 0.05, 0.78, z, Math.PI / 2, { variant: k.variant });
    },
  },
  {
    // le ante delle porte vere: dal cardine (z 0) verso +z, la faccia di fuori verso +x. Le muove npc/places.ts
    id: 'anta-navi',
    name: 'Anta delle porte di Navi: municipio, chiesa, baracca del mercato',
    cat: 'palazzo',
    variants: ['municipio', 'chiesa', 'baracca'],
    build(k) {
      const [w, h, c] = (
        {
          municipio: [1.1, 2.7, DOOR],
          chiesa: [0.7, 2.3, WOOD],
          baracca: [0.95, 2, RUST],
        } as Record<string, [number, number, RGB]>
      )[k.variant]!;
      k.block(-0.06, 0, 0, h, 0.01, w - 0.01, c);
      if (k.variant === 'baracca') {
        for (let z = 0.12; z < w - 0.1; z += 0.2)
          k.block(0, 0.02, 0.03, h - 0.03, z, z + 0.08, TIN);
        k.block(0, 0.07, 0.95, 1.12, w - 0.16, w - 0.06, IRON);
        return;
      }
      const lite: RGB = [c[0] + 0.1, c[1] + 0.07, c[2] + 0.04];
      for (const s of [-0.075, 0])
        for (const [a, b] of [
          [0.2, h * 0.42],
          [h * 0.48, h - 0.2],
        ] as const)
          k.block(s, s + 0.015, a, b, 0.14, w - 0.16, lite);
      for (const x of [-0.12, 0.02]) k.block(x, x + 0.04, 1, 1.14, w - 0.11, w - 0.06, GOLD);
    },
  },
  {
    // 14 × 36, tre piani: corpo giallo con le lesene, l'avancorpo di quattro colonne col timpano e l'orologio, la
    // gradinata, la bandiera sul tetto
    id: 'municipio-navi',
    name: 'Municipio di Navi: tre piani, colonne, gradinata, orologio e bandiera',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [7, 18, 11.4];
      body(k, hx, hz, H, PLASTER, WHITE, { floor: 0.9, top: 4.5, door: [2.2, 2.7] });
      for (let i = 0; i <= 8; i++) {
        const z = -hz + 0.4 + (i * (2 * hz - 0.8)) / 8;
        if (Math.abs(z) > 5.5) k.block(hx, hx + 0.18, 0.7, H, z - 0.3, z + 0.3, WHITE);
      }
      for (let f = 0; f < 3; f++) {
        const y = 1.5 + f * 3.5;
        for (const s of [-1, 1]) {
          windows(k, 'x+', hx, [s * 5.4, s * hz], 6, y, 1.2, 1.9, WHITE);
          windows(k, s > 0 ? 'z+' : 'z-', hz, [-hx, hx], 4, y, 1.2, 1.9, WHITE);
        }
        windows(k, 'x-', hx, [-hz, hz], 12, y, 1.2, 1.7, WHITE);
        if (f) windows(k, 'x+', hx, [-5, 5], 3, y, 1.4, 2.1, WHITE, { lit: 0.3 });
      }
      // la gradinata, la porta, le colonne e il timpano
      steps(k, hx, 6, 5.2);
      frame(k, hx, 0.9, 2.2, 2.7);
      for (const z of [-4.6, -1.9, 1.9, 4.6]) {
        k.post(hx + 0.55, 0.9, z, 0.33, 8.6, WHITE);
        k.block(hx + 0.12, hx + 0.98, 0.9, 1.15, z - 0.43, z + 0.43, STONE);
        k.block(hx + 0.12, hx + 0.98, 9.3, 9.6, z - 0.43, z + 0.43, STONE);
        k.collider(hx + 0.55, 3, z, 0.7, 5, 0.7);
      }
      k.block(hx - 0.1, hx + 1.1, 9.6, 10.6, -5.4, 5.4, WHITE);
      sign(k, 'PRIMARIA', hx + 1.1, 10.1, 0, 0.6, RED);
      for (let i = 0; i < 8; i++) {
        const w = 5.6 * (1 - i / 8);
        k.block(hx - 1.5, hx + 1.2, 10.6 + i * 0.36, 10.98 + i * 0.36, -w, w, i ? PLASTER : WHITE);
      }
      k.block(-3, hx - 1.5, H + 0.6, H + 2, -2.4, 2.4, WHITE);
      // l'orologio nel timpano: fermo alle quattro e venti
      const flat = Math.PI / 2;
      k.cyl(hx + 1.24, 11.9, 0, 0.95, 0.1, IRON, { rot: [0, 0, flat] });
      k.cyl(hx + 1.28, 11.9, 0, 0.82, 0.12, [0.9, 0.86, 0.68], {
        rot: [0, 0, flat],
        layer: 'glow',
      });
      k.box(hx + 1.36, 11.76, -0.24, 0.03, 0.09, 0.55, IRON, { rot: [0.52, 0, 0] });
      k.box(hx + 1.36, 11.72, -0.31, 0.03, 0.06, 0.72, IRON, { rot: [0.52, 0, 0] });
      flag(k, -1, H + 2, 0, 4.2);
      // i vasi ai lati della gradinata e i lampioncini della porta
      for (const s of [-1, 1]) {
        k.post(hx + 1.4, 0, s * 8, 0.5, 0.7, CONC);
        k.blob(hx + 1.4, 0.95, s * 8, 0.5, 0.4, 0.5, [0.24, 0.36, 0.18]);
        k.box(hx + 0.25, 3.2, s * 1.7, 0.2, 0.35, 0.2, LIT, { layer: 'glow' });
      }
      k.lights.push({ pos: [hx + 2, 3.6, 0], color: [1, 0.8, 0.5], intensity: 6, range: 12 });
    },
  },
  {
    // 12 × 20, due piani: pietra grigia, due colonne, le finestre con le inferriate, la porta di ferro, la scatola
    // dell'allarme
    id: 'banca-navi',
    name: 'Banca di Navi: pietra, inferriate, porta di ferro e scatola dell’allarme',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [6, 10, 7.6];
      body(k, hx, hz, H, STONE, STONE_D);
      // le fasce della pietra al piano terra
      for (let y = 0.9; y < 3.6; y += 0.55)
        k.block(-hx - 0.04, hx + 0.04, y, y + 0.06, -hz - 0.04, hz + 0.04, STONE_D);
      for (const s of [-1, 1]) {
        const side = s > 0 ? 'z+' : 'z-';
        windows(k, 'x+', hx, [s * 3.2, s * hz], 2, 1.6, 1.3, 1.7, STONE_D, { bars: true, lit: 0 });
        windows(k, 'x+', hx, [s * 3.2, s * hz], 2, 4.7, 1.3, 1.6, STONE_D, { bars: true });
        windows(k, side, hz, [-hx, hx], 3, 1.9, 1.1, 1.3, STONE_D, { bars: true, lit: 0 });
        windows(k, side, hz, [-hx, hx], 3, 4.7, 1.1, 1.6, STONE_D, { bars: true });
        k.post(hx + 0.7, 0.45, s * 2.3, 0.4, 5.2, WHITE);
        k.collider(hx + 0.7, 2.5, s * 2.3, 0.8, 5, 0.8);
      }
      windowAt(k, 'x+', hx, 0, 4.7, 2.2, 0.8, STONE_D, { bars: true });
      steps(k, hx, 3, 3);
      door(k, hx, 0.45, 0, 1.9, 2.5, MILITIA_D);
      for (const y of [1, 1.8, 2.6]) k.block(hx + 0.13, hx + 0.18, y, y + 0.08, -0.9, 0.9, IRON);
      k.block(hx - 0.1, hx + 1.25, 5.65, 6.6, -3, 3, WHITE);
      sign(k, 'BANCA', hx + 1.25, 6.12, 0, 0.62, BLUE);
      // l'allarme, con la lucina rossa: va dritto alla milizia
      k.block(hx, hx + 0.25, 3.9, 4.5, 2.95, 3.5, WHITE);
      k.blob(hx + 0.28, 4.2, 3.22, 0.07, 0.07, 0.07, [0.95, 0.12, 0.08], { layer: 'glow' });
    },
  },
  {
    // la tettoia del mercato, 16 × 24: pilastri di ferro, il tetto di lamiera a tre volte, dietro il muro. Sotto, i
    // banchi chiusi coi teloni, le casse, la bilancia. Aperta davanti e sui fianchi
    id: 'mercato-navi',
    name: 'Mercato coperto di Navi: la tettoia coi banchi chiusi dai teloni',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [8, 12, 4.4];
      k.block(-hx, hx, 0, 0.12, -hz, hz, CONC);
      k.collider(0, 0.06, 0, hx * 2, 0.12, hz * 2);
      k.block(-hx, -hx + 0.25, 0, H, -hz, hz, PLASTER);
      k.collider(-hx + 0.12, H / 2, 0, 0.25, H, hz * 2);
      for (const x of [-2.6, 2.6, hx - 0.3])
        for (const z of [-hz + 0.3, -4, 4, hz - 0.3]) {
          k.post(x, 0.12, z, 0.13, H - 0.1, IRON);
          k.collider(x, 2, z, 0.3, 4, 0.3);
        }
      // tre volte di lamiera, una per navata (il colmo lungo x)
      for (const c of [-8, 0, 8])
        for (let i = 0; i < 6; i++) {
          // la corda fra due punti dell'arco, largo 8 e alto 1.5
          const [p, q] = [i, i + 1].map((n) => {
            const a = (n / 6) * Math.PI;
            return [H + Math.sin(a) * 1.5, c + Math.cos(a) * 4] as const;
          }) as [readonly [number, number], readonly [number, number]];
          const [dy, dz] = [p[0] - q[0], p[1] - q[1]];
          const at = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] as const;
          k.box(0, at[0], at[1], hx * 2 + 1, 0.1, Math.hypot(dy, dz) + 0.05, i % 2 ? TIN : CONC_D, {
            rot: [Math.atan2(-dy, dz), 0, 0],
          });
        }
      k.collider(0, H + 0.8, 0, hx * 2 + 1, 1.4, hz * 2);
      k.block(hx - 0.1, hx + 0.1, H - 0.1, H + 0.7, -hz, hz, WHITE);
      sign(k, 'PIATA', hx + 0.1, H + 0.3, 0, 0.62, RED);
      // i banchi li mette npc/places.ts (aperti di giorno, coi teloni di notte); qui gli urti
      for (const [x, z] of STALLS) k.collider(x, 0.55, z, 1.56, 0.9, 2.8);
      // la baracca di lamiera con la cassa del mercato, nell'angolo in fondo: la porta guarda −z
      const [bx0, bx1, bz0, bz1] = [-7.75, -4.6, 7.2, 10.4];
      const sheet: RGB = [0.24, 0.36, 0.4];
      const o = { solid: true };
      const door = -5.6;
      k.block(bx0, door - 0.475, 0.12, 2.6, bz0, bz0 + 0.1, sheet, o);
      k.block(door + 0.475, bx1, 0.12, 2.6, bz0, bz0 + 0.1, sheet, o);
      k.block(door - 0.475, door + 0.475, 2.12, 2.6, bz0, bz0 + 0.1, sheet, o);
      k.block(bx0, bx1, 0.12, 2.6, bz1 - 0.1, bz1, sheet, o);
      k.block(bx1 - 0.1, bx1, 0.12, 2.6, bz0 + 0.1, bz1 - 0.1, sheet, o);
      k.block(bx0 - 0.1, bx1 + 0.12, 2.6, 2.7, bz0 - 0.15, bz1 + 0.1, RUST, o);
      for (let z = bz0 + 0.25; z < bz1; z += 0.22)
        k.block(bx1, bx1 + 0.025, 0.12, 2.6, z, z + 0.07, TIN);
      k.block(-7.4, -6.4, 1.15, 1.9, bz0 - 0.03, bz0, [0.55, 0.45, 0.3]);
      const crates = [
        [-6.9, -5.6, 'uva'],
        [-7.1, 4.7, 'pomodori'],
        [2.6, -5.4, 'peperoni'],
        [-2.4, 5.5, 'uva'],
      ] as const;
      for (const [x, z, variant] of crates)
        k.include('cassetta-frutta', x, 0.12, z, k.rnd() * 3, { variant });
      // la bilancia a piatti, davanti
      k.block(6.8, 7.4, 0.12, 0.95, 5.2, 5.9, IRON);
      k.post(7.1, 0.95, 5.55, 0.04, 0.5, GOLD);
      k.box(7.1, 1.42, 5.55, 0.05, 0.05, 0.9, GOLD);
      for (const s of [-1, 1]) k.post(7.1, 1.12, 5.55 + s * 0.42, 0.18, 0.04, GOLD);
      k.collider(7.1, 0.6, 5.55, 0.6, 1.1, 0.7);
    },
  },
  {
    // la stazione, 10 × 20, due piani: grigio-azzurra con la fascia blu, l'insegna accesa, l'antenna, le sbarre al
    // piano terra
    id: 'milizia-navi',
    name: 'Stazione della milizia di Navi, con l’insegna accesa e l’antenna',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [5, 10, 6.6];
      body(k, hx, hz, H, MILITIA, MILITIA_D);
      k.block(-hx - 0.03, hx + 0.03, 3.3, 3.75, -hz - 0.03, hz + 0.03, BLUE);
      for (const s of [-1, 1]) {
        const side = s > 0 ? 'z+' : 'z-';
        windows(k, 'x+', hx, [s * 2.8, s * hz], 3, 1.4, 1.3, 1.4, WHITE, { bars: true, lit: 0.6 });
        windows(k, side, hz, [-hx, hx], 3, 1.5, 1.1, 1.2, WHITE, { bars: true });
        windows(k, side, hz, [-hx, hx], 3, 4.4, 1.1, 1.3, WHITE);
      }
      windows(k, 'x+', hx, [-hz, hz], 7, 4.4, 1.3, 1.4, WHITE, { lit: 0.25 });
      windows(k, 'x-', hx, [-hz, hz], 7, 4.4, 1.2, 1.3, WHITE);
      steps(k, hx, 2, 1.8);
      door(k, hx, 0.3, 0, 1.6, 2.2, MILITIA_D);
      k.block(hx, hx + 1.3, 2.75, 2.9, -1.7, 1.7, CONC_D);
      k.block(hx + 0.02, hx + 0.16, 3.05, 3.95, -2.6, 2.6, WHITE, { layer: 'glow' });
      sign(k, 'MILITIA', hx + 0.16, 3.5, 0, 0.56, BLUE);
      // il lampeggiante sopra la porta (spento) e l'antenna della radio
      k.post(hx + 1, 2.9, 0, 0.1, 0.18, BLUE);
      k.post(-2, H + 0.6, 6, 0.05, 7, IRON);
      for (const [y, l] of [
        [4.5, 2.4],
        [5.6, 1.8],
        [6.6, 1.2],
      ] as const)
        k.box(-2, H + 0.6 + y, 6, 0.04, 0.04, l, IRON);
      for (const s of [-1, 1])
        k.box(-2, H + 2.6, 6 + s * 1.1, 0.03, 4.6, 0.03, IRON, { rot: [-s * 0.5, 0, 0] });
      flag(k, hx + 1.2, 0, 4.2, 5.6);
      k.lights.push({ pos: [hx + 1.6, 3.2, 0], color: [0.75, 0.85, 1], intensity: 6, range: 11 });
    },
  },
  {
    // l'ufficio postale, 10 × 12, un piano: celeste, la tettoia, la buca delle lettere
    id: 'posta-navi',
    name: 'Posta di Navi, un piano, con la buca delle lettere',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [5, 6, 4.2];
      body(k, hx, hz, H, [0.55, 0.66, 0.72], WHITE);
      for (const s of [-1, 1]) {
        windowAt(k, 'x+', hx, s * 3.7, 1.2, 2.2, 1.6, WHITE, { bars: true });
        windows(k, s > 0 ? 'z+' : 'z-', hz, [-hx, hx], 3, 1.4, 1.2, 1.4, WHITE);
      }
      steps(k, hx, 2, 1.5);
      door(k, hx, 0.3, 0, 1.5, 2.2, BLUE);
      k.block(hx, hx + 1.5, 2.95, 3.08, -5.2, 5.2, TIN);
      sign(k, 'POSTA', hx, 3.62, 0, 0.62, BLUE);
      k.block(hx, hx + 0.32, 1, 1.7, 1.45, 1.95, BLUE);
      k.block(hx + 0.3, hx + 0.34, 1.5, 1.54, 1.52, 1.88, WHITE);
    },
  },
  {
    // la mensa della fabbrica, 18 × 36, un piano alto: vetrate, i comignoli della cucina, i bidoni dietro
    id: 'mensa-navi',
    name: 'Mensa della fabbrica: vetrate lunghe e comignoli della cucina',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [8, 18, 5];
      body(k, hx, hz, H, [0.7, 0.62, 0.52], CONC_D);
      for (const s of [-1, 1]) {
        windows(k, 'x+', hx, [s * 2, s * hz], 5, 1.1, 2.7, 2.7, CONC);
        windows(k, s > 0 ? 'z+' : 'z-', hz, [-hx, hx], 4, 2.2, 1.8, 1.4, CONC);
      }
      windows(k, 'x-', hx, [-hz, hz], 9, 3, 1.4, 1, CONC);
      steps(k, hx, 2, 2.2);
      door(k, hx, 0.3, 0, 2.2, 2.4, WOOD);
      k.block(hx, hx + 1.8, 3.1, 3.25, -2.6, 2.6, CONC_D);
      sign(k, 'CANTINA', hx, 4.35, 0, 0.7, RED);
      for (const z of [-11, -9.6, 10]) {
        k.post(-5, H + 0.6, z, 0.35, 2.6, TIN);
        k.cone(-5, H + 3.3, z, 0.6, 0.4, RUST);
      }
      k.block(-7, -3.4, H + 0.6, H + 1.7, -3, 3, CONC);
      for (let i = 0; i < 4; i++) k.post(-hx - 0.8, 0, -8 + i * 1.1, 0.4, 1, i % 2 ? RUST : TIN);
      k.collider(-hx - 0.8, 0.5, -6.35, 0.8, 1, 4.2);
      // la porta delle cucine, sul retro
      k.block(-hx - 0.1, -hx + 0.02, 0, 2.2, -4, -3, IRON);
    },
  },
  {
    // il circolo dei lavoratori, 14 × 28, due piani: rosso mattone, il portico, i pannelli col mosaico, la stella
    id: 'circolo-navi',
    name: 'Circolo della fabbrica: portico, mosaico e stella sul tetto',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [7, 14, 7.8];
      body(k, hx, hz, H, [0.52, 0.27, 0.2], WHITE);
      for (const s of [-1, 1]) {
        const side = s > 0 ? 'z+' : 'z-';
        windows(k, side, hz, [-hx, hx], 3, 1.4, 1.4, 1.7, WHITE);
        windows(k, side, hz, [-hx, hx], 3, 5, 1.4, 1.7, WHITE);
        windowAt(k, 'x+', hx, s * 2.9, 0.9, 1.7, 2.1, WHITE, { lit: 0.7 });
        // il mosaico: quadretti di colore attorno a un sole
        k.block(hx, hx + 0.06, 1.2, 6.6, s * 6.2, s * 12.8, WHITE);
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 6; j++) {
            const d = Math.hypot(i - 3, j - 2.5);
            const sky: RGB = k.rnd() < 0.5 ? BLUE : [0.3, 0.5, 0.6];
            const c = d < 1.2 ? YELLOW : d < 2.3 ? RED : sky;
            const [y, z] = [1.35 + j * 0.86, 6.35 + i * 0.91];
            k.block(hx + 0.05, hx + 0.1, y, y + 0.78, s * z, s * (z + 0.83), c);
          }
      }
      windows(k, 'x+', hx, [-5, 5], 3, 5.5, 1.6, 1.7, WHITE, { lit: 0.4 });
      windows(k, 'x-', hx, [-hz, hz], 8, 4.9, 1.3, 1.6, WHITE);
      steps(k, hx, 3, 4.4);
      door(k, hx, 0.45, 0, 2, 2.4, DOOR);
      k.block(hx, hx + 1.6, 3.7, 4.1, -5.2, 5.2, WHITE);
      for (const z of [-5, 5]) {
        k.block(hx + 1.1, hx + 1.5, 0, 3.7, z - 0.2, z + 0.2, WHITE);
        k.collider(hx + 1.3, 1.9, z, 0.4, 3.8, 0.4);
      }
      sign(k, 'CLUB', hx + 1.45, 4.55, 0, 0.8, LIT);
      // la stella a cinque punte sul tetto, su un'asta
      k.post(hx - 0.5, H + 0.6, 0, 0.07, 1.6, IRON);
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5;
        k.box(hx - 0.5, H + 2.7 + Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.12, 0.95, 0.3, RED, {
          rot: [a, 0, 0],
        });
      }
      k.lights.push({ pos: [hx + 2.2, 3.4, 0], color: [1, 0.75, 0.45], intensity: 6, range: 11 });
    },
  },
  {
    // la scuola, 16 × 38, tre piani: file di finestre, le fasce colorate, la pensilina, la campanella
    id: 'scuola-navi',
    name: 'Scuola di Navi: tre piani di finestre e la campanella',
    cat: 'strada',
    build(k) {
      const [hx, hz, H] = [8, 19, 10.8];
      body(k, hx, hz, H, [0.78, 0.72, 0.62], CONC);
      const BANDS: RGB[] = [CONC, [0.35, 0.55, 0.62], [0.75, 0.5, 0.25]];
      for (let f = 0; f < 3; f++) {
        const y = 1.3 + f * 3.5;
        const skip = (t: number) => f === 0 && Math.abs(t) < 2.8;
        windows(k, 'x+', hx, [-hz, hz], 14, y, 1.9, 1.9, WHITE, { lit: 0.02, skip });
        windows(k, 'x-', hx, [-hz, hz], 14, y, 1.9, 1.9, WHITE, { lit: 0.02 });
        for (const s of ['z+', 'z-'] as const)
          windows(k, s, hz, [-hx, hx], 2, y, 1.4, 1.7, WHITE, { lit: 0 });
        if (f) k.block(hx, hx + 0.05, y - 1.15, y - 0.25, -hz, hz, BANDS[f]!);
      }
      steps(k, hx, 3, 2.4);
      door(k, hx, 0.45, 0, 2, 2.3, [0.24, 0.4, 0.34]);
      k.block(hx, hx + 2, 3.2, 3.4, -3.2, 3.2, CONC_D);
      for (const s of [-1, 1]) {
        k.post(hx + 1.8, 0, s * 3, 0.09, 3.2, IRON);
        k.collider(hx + 1.8, 1.6, s * 3, 0.2, 3.2, 0.2);
      }
      sign(k, 'SCOALA', hx + 1.95, 3.75, 0, 0.62, BLUE);
      k.include('campana-bronzo', hx + 0.35, 2.4, 2, 0, { scale: 0.5 });
      flag(k, hx + 3, 0, -5.5, 6);
    },
  },
  {
    // il distributore, 12 × 14: la pensilina su due pali, due pompe, il gabbiotto con la finestra, i bidoni
    id: 'benzina-navi',
    name: 'Distributore di benzina: pensilina, due pompe e gabbiotto',
    cat: 'strada',
    build(k) {
      k.block(-6, 6, 0, 0.05, -7, 7, CONC);
      // la pensilina sopra le pompe
      k.block(-0.5, 5.6, 3.9, 4.3, -5.5, 5.5, WHITE);
      k.block(-0.55, 5.65, 3.98, 4.16, -5.55, 5.55, RED);
      for (const s of [-1, 1]) {
        k.post(2.4, 0, s * 3.6, 0.14, 3.9, IRON);
        k.collider(2.4, 2, s * 3.6, 0.3, 4, 0.3);
        k.box(2.4, 3.86, s * 2.2, 0.5, 0.06, 1.2, LIT, { layer: 'glow' });
      }
      k.collider(2.5, 4.1, 0, 6.1, 0.4, 11);
      sign(k, 'BENZINA', 5.5, 4.62, 0, 0.6, RED);
      // l'isola con le due pompe: il corpo, il quadrante, il tubo
      k.block(1.7, 3.1, 0, 0.2, -2.4, 2.4, CONC_D);
      for (const s of [-1, 1]) {
        const z = s * 1.2;
        k.block(2.1, 2.7, 0.2, 1.65, z - 0.4, z + 0.4, s > 0 ? RED : YELLOW);
        k.block(2.05, 2.75, 1.65, 1.95, z - 0.36, z + 0.36, WHITE);
        k.block(2.7, 2.73, 1.15, 1.5, z - 0.28, z + 0.28, [0.9, 0.88, 0.78]);
        k.block(2.73, 2.75, 1.3, 1.36, z - 0.2, z + 0.12, IRON);
        k.box(2.4, 1.1, z + s * 0.46, 0.12, 0.35, 0.1, IRON);
        k.torus(2.4, 0.72, z + s * 0.46, 0.3, [0.1, 0.1, 0.1]);
      }
      k.collider(2.4, 1, 0, 1.4, 2, 4.8);
      // il gabbiotto
      k.block(-5.4, -2.4, 0, 2.7, -2.2, 2.2, PLASTER);
      k.block(-5.7, -2.1, 2.7, 2.9, -2.5, 2.5, CONC_D);
      windowAt(k, 'x+', -2.4, 1, 1.05, 1.7, 1.2, WHITE, { lit: 1 });
      windowAt(k, 'z+', 2.2, -3.9, 1.05, 1.2, 1.1, WHITE, { lit: 0 });
      k.block(-2.42, -2.34, 0.05, 2.1, -1.5, -0.6, DOOR);
      k.collider(-3.9, 1.45, 0, 3, 2.9, 4.4);
      for (const [x, z, c] of [
        [-4.6, 3.1, RUST],
        [-3.8, 3.2, BLUE],
        [-4.3, 3.9, RUST],
      ] as const) {
        k.post(x, 0, z, 0.32, 0.95, c);
        k.torus(x, 0.5, z, 0.3, IRON, { rot: [Math.PI / 2, 0, 0] });
      }
      k.collider(-4.2, 0.5, 3.5, 1.5, 1, 1.5);
      k.include('tanica', -2, 0.05, -2.6, 0.4);
      k.lights.push({ pos: [2.4, 3.4, 0], color: [1, 0.9, 0.65], intensity: 8, range: 13 });
    },
  },
  {
    // la torre dell'acqua sul dosso, alta 24: il fusto di cemento, il serbatoio a fungo, la scaletta con la gabbia, la
    // luce rossa in cima. Si vede da tutta Navi
    id: 'torre-acqua',
    name: 'Torre dell’acqua di cemento, col serbatoio a fungo e la scaletta',
    cat: 'strada',
    build(k) {
      k.post(0, -1, 0, 3.4, 1.5, CONC_D);
      k.post(0, 0.5, 0, 2, 15, CONC);
      for (let y = 3; y < 15; y += 3) k.post(0, y, 0, 2.06, 0.12, CONC_D);
      // il fungo: si apre, il serbatoio, il cappello
      for (let i = 0; i < 4; i++)
        k.post(0, 15.5 + i * 0.6, 0, 2.6 + i * 0.8, 0.62, i % 2 ? CONC : CONC_D);
      k.post(0, 17.9, 0, 5.3, 3.6, CONC);
      k.post(0, 19.3, 0, 5.36, 0.6, BLUE);
      k.cone(0, 21.5, 0, 5.6, 1.4, TIN);
      k.post(0, 22.6, 0, 0.06, 1.6, IRON);
      k.blob(0, 24.3, 0, 0.2, 0.2, 0.2, [1, 0.15, 0.1], { layer: 'glow' });
      // la porta in basso e la scaletta di ferro
      k.block(1.9, 2.1, 0.5, 2.5, -0.5, 0.5, IRON);
      for (const s of [-1, 1])
        k.block(-2.4, -2.34, 1, 15.5, s * 0.28 - 0.03, s * 0.28 + 0.03, RUST);
      for (let y = 1.3; y < 15.4; y += 0.4) k.block(-2.4, -2.35, y, y + 0.04, -0.28, 0.28, RUST);
      for (let y = 3.5; y < 15; y += 1.5)
        k.torus(-2.7, y, 0, 0.45, RUST, { rot: [Math.PI / 2, 0, 0] });
      k.collider(0, 8, 0, 4.2, 18, 4.2);
      k.collider(0, -0.25, 0, 5.4, 1.5, 5.4);
    },
  },
  {
    // la chiesa in cima alla collina, 18 × 9: calce bianca, tetto di lamiera azzurra, il campanile sull'ingresso con la
    // cupola a cipolla e la croce, l'abside dietro
    id: 'chiesa-navi',
    name: 'Chiesa ortodossa di Navi: calce bianca, tetto azzurro, campanile a cipolla',
    cat: 'strada',
    build(k) {
      const [hz, H] = [4.2, 5];
      const SKY: RGB = [0.24, 0.42, 0.58];
      const solid = { solid: true };
      // la navata: pavimento, muri, soffitto; la porta verso il campanile
      k.block(-7, 5, -0.4, 0.3, -hz, hz, STONE_D, solid);
      room(k, [-7, 5], [-hz, hz], [0.3, H], 0.3, [1.6, 2.5], LIME);
      k.block(-7, 5, H - 0.12, H, -hz + 0.01, hz - 0.01, SKY);
      k.collider(-1, H + 1, 0, 12, 2, hz * 2);
      for (const s of [-1, 1]) {
        k.block(-7.08, 5.08, -0.4, 0.6, s * (hz - 0.05), s * (hz + 0.08), STONE);
        k.block(4.95, 5.08, -0.4, 0.6, s * 1.85, s * hz, STONE);
      }
      k.block(-7.08, -6.95, -0.4, 0.6, -hz, hz, STONE);
      k.block(-7.1, 5.1, H - 0.3, H, -hz - 0.15, hz + 0.15, SKY);
      // il tetto a due falde e i timpani, a gradini sottili dietro le falde
      const rise = 2.9;
      const a = Math.atan2(rise, hz);
      for (const s of [-1, 1])
        k.box(-1, H + rise / 2, (s * hz) / 2, 12.6, 0.14, Math.hypot(hz, rise) + 0.5, SKY, {
          rot: [s * a, 0, 0],
        });
      for (let i = 0; i < 8; i++) {
        const w = hz * (1 - (i + 0.5) / 8);
        k.block(-7, 5, H + (i * rise) / 8, H + ((i + 1) * rise) / 8, -w, w, LIME);
      }
      // l'abside tonda col suo tetto a cono
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 2 + ((i + 0.5) * Math.PI) / 8;
        k.box(-7 + Math.cos(a) * 2.55, 2.4, Math.sin(a) * 2.55, 0.3, 5, 1.08, LIME, {
          rot: [0, -a, 0],
        });
      }
      k.cone(-7, 4.9, 0, 3, 1.7, SKY);
      // il tamburo e la cupola in mezzo alla navata
      k.post(-2.6, H + 1.6, 0, 1.5, 2.6, LIME);
      onion(k, -2.6, H + 4.2, 1.7, SKY);
      // il campanile sopra l'ingresso: quadrato, la cella aperta con la campana, la cupola piccola
      k.block(5, 8.4, -0.4, 0.3, -1.9, 1.9, STONE_D, solid);
      room(k, [4.98, 8.4], [-1.9, 1.9], [0.3, 3.4], 0.3, [1.4, 2.3], LIME, true);
      k.block(5, 8.4, 3.4, 8.6, -1.9, 1.9, LIME, solid);
      k.block(4.9, 8.5, 8.4, 8.7, -2, 2, SKY);
      for (const x of [5.25, 8.15])
        for (const z of [-1.65, 1.65])
          k.block(x - 0.25, x + 0.25, 8.7, 11, z - 0.25, z + 0.25, LIME);
      k.block(4.9, 8.5, 11, 11.3, -2, 2, SKY);
      k.include('campana-bronzo', 6.7, 9.4, 0, 0, { scale: 1.1 });
      onion(k, 6.7, 11.3, 1.5, GOLD);
      steps(k, 8.4, 2, 1.4);
      frame(k, 8.4, 0.3, 1.4, 2.3);
      // l'icona sopra la porta, col lumino
      k.block(8.4, 8.48, 3, 4, -0.4, 0.4, GOLD);
      k.block(8.47, 8.5, 3.08, 3.92, -0.32, 0.32, [0.45, 0.16, 0.12]);
      k.blob(8.52, 3.6, 0, 0.03, 0.13, 0.12, [0.82, 0.62, 0.45]);
      k.box(8.6, 2.85, 0, 0.1, 0.12, 0.1, LIT, { layer: 'glow' });
      for (const s of [-1, 1])
        for (const x of [-5, -2.4, 0.4, 3]) {
          windowAt(k, s > 0 ? 'z+' : 'z-', hz, x, 1.9, 0.8, 2, SKY, { lit: 0.25 });
          k.block(x - 0.5, x + 0.5, 3.95, 4.1, s * hz, s * (hz + 0.12), SKY);
        }
      k.collider(-8.2, 2.1, 0, 2.6, 4.2, 4.4);
      k.lights.push({ pos: [9.6, 3, 0], color: [1, 0.7, 0.4], intensity: 3, range: 7 });
    },
  },
  {
    // lo scivolo del cantiere: due rotaie su traverse che scendono nell'acqua verso +x, lungo 14; in alto l'argano
    id: 'scivolo-barche',
    name: 'Scivolo del cantiere delle barche, con le rotaie e l’argano',
    cat: 'strada',
    build(k) {
      const a = -0.2;
      const at = (x: number) => 0.12 + Math.tan(a) * x;
      k.box(6, at(6) - 0.12, 0, 14, 0.2, 3.6, CONC_D, { rot: [0, 0, a], solid: true });
      for (const s of [-1, 1])
        k.box(6, at(6) + 0.04, s * 0.9, 14, 0.12, 0.14, RUST, { rot: [0, 0, a] });
      for (let x = 0; x < 12; x += 1.4)
        k.box(x, at(x), 0, 0.25, 0.1, 2.6, WOOD, { rot: [0, 0, a] });
      k.block(-2.6, -1.4, 0, 0.35, -0.9, 0.9, CONC);
      k.cyl(-2, 0.75, 0, 0.3, 1.2, RUST, { rot: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) {
        k.block(-2.3, -1.7, 0.35, 1.1, s * 0.65 - 0.06, s * 0.65 + 0.06, IRON);
        k.torus(-2, 0.75, s * 0.85, 0.4, IRON);
      }
      k.collider(-2, 0.55, 0, 1.2, 1.1, 1.9);
    },
  },
  {
    // la barca a secco sui cavalletti, col barattolo della vernice sotto
    id: 'barca-secco',
    name: 'Barca a secco sui cavalletti, da riverniciare',
    cat: 'strada',
    build(k) {
      for (const x of [-1.1, 1.1]) {
        k.block(x - 0.08, x + 0.08, 0.62, 0.74, -0.8, 0.8, WOOD_L);
        for (const s of [-1, 1])
          k.box(x, 0.34, s * 0.55, 0.08, 0.76, 0.08, WOOD_L, { rot: [-s * 0.25, 0, 0] });
      }
      k.include('barca-remi', 0, 0.95, 0);
      k.post(0.3, 0, 1.1, 0.13, 0.24, TIN);
      k.post(0.3, 0.22, 1.1, 0.11, 0.03, BLUE);
      k.collider(0, 0.75, 0, 3.6, 1.5, 1.5);
    },
  },
  {
    // il capanno degli attrezzi del cantiere, 4 × 6, di assi: il portone, i remi appoggiati, le reti
    id: 'capanno-barche',
    name: 'Capanno degli attrezzi del cantiere delle barche',
    cat: 'strada',
    build(k) {
      for (let i = 0; i < 12; i++) {
        const z = -3 + (i + 0.5) * 0.5;
        k.block(-2, 2, 0, 2.6, z - 0.245, z + 0.245, k.rnd() < 0.4 ? WOOD : WOOD_L);
      }
      k.box(0, 2.85, 0, 4.8, 0.1, 6.6, RUST, { rot: [0, 0, -0.1] });
      k.block(2, 2.06, 0, 2.2, -1.2, 1.2, WOOD);
      for (const s of [-1, 1])
        k.box(2.09, 1.1, s * 0.6, 0.04, 2.3, 0.12, WOOD_L, { rot: [s * 0.45, 0, 0] });
      for (const z of [1.7, 2.1]) {
        k.box(2.25, 1.2, z, 0.05, 2.5, 0.05, WOOD_L, { rot: [0, 0, 0.12] });
        k.box(2.1, 2.3, z, 0.04, 0.6, 0.16, WOOD_L, { rot: [0, 0, 0.12] });
      }
      for (let i = 0; i < 3; i++)
        k.blob(2.5, 0.15, -1.9 - i * 0.35, 0.3, 0.16, 0.3, [0.3, 0.34, 0.26]);
      k.collider(0, 1.45, 0, 4, 2.9, 6);
    },
  },
  {
    // un pezzo di filare lungo 4 (lungo z): il palo, due fili, la vite con le foglie e qualche grappolo
    id: 'filare-vite',
    name: 'Filare di vite, 4 m, coi pali e l’uva',
    cat: 'strada',
    build(k) {
      k.block(-0.05, 0.05, -0.3, 1.75, -2.05, -1.95, WOOD);
      for (const y of [0.9, 1.5]) k.block(-0.012, 0.012, y, y + 0.024, -2, 2, IRON);
      for (let i = 0; i < 4; i++) {
        const z = -1.5 + i + (k.rnd() - 0.5) * 0.3;
        if (i % 2) k.box(0, 0.4, z, 0.07, 0.9, 0.07, WOOD, { rot: [0.12, 0, 0.1] });
        const g = 0.85 + k.rnd() * 0.35;
        // siamo a settembre: qualche vite è già gialla
        const c = (k.rnd() < 0.2 ? [0.5, 0.4, 0.14] : [0.24, 0.4, 0.16]).map((v) => v * g) as RGB;
        k.box(0, 1.2 + k.rnd() * 0.15, z, 0.42 + k.rnd() * 0.2, 0.75, 1.05, c, {
          rot: [k.rnd() * 0.3, k.rnd() * 0.5, k.rnd() * 0.3],
        });
        if (k.rnd() < 0.5) k.box(0.3, 0.85, z, 0.12, 0.24, 0.12, [0.26, 0.12, 0.3]);
      }
      k.collider(0, 0.9, 0, 0.4, 1.8, 4);
    },
  },
  {
    // un pezzo di muretto a secco lungo 3 (lungo z), alto 0.8: pietre una sull'altra
    id: 'muretto-secco',
    name: 'Muretto a secco, 3 m',
    cat: 'strada',
    build(k) {
      for (let r = 0; r < 3; r++)
        for (let z = -1.5; z < 1.45;) {
          const l = Math.min(1.5 - z, 0.45 + k.rnd() * 0.45);
          const g = 0.8 + k.rnd() * 0.35;
          const c = STONE.map((v) => v * g) as RGB;
          k.box(
            (k.rnd() - 0.5) * 0.06,
            r * 0.27,
            z + l / 2,
            0.42 + k.rnd() * 0.1,
            0.27,
            l * 0.98,
            c,
          );
          z += l;
        }
      k.collider(0, 0.2, 0, 0.5, 1, 3);
    },
  },
  {
    // il lampione basso di campagna: palo di legno, il piatto smaltato, la lampadina
    id: 'lampione-campagna',
    name: 'Lampione basso di campagna, su palo di legno',
    cat: 'strada',
    build(k) {
      k.post(0, -0.3, 0, 0.08, 3.6, WOOD);
      k.box(0.35, 3.15, 0, 0.8, 0.05, 0.05, IRON);
      k.cone(0.7, 2.98, 0, 0.28, 0.2, MILITIA_D);
      k.blob(0.7, 2.95, 0, 0.08, 0.1, 0.08, LIT, { layer: 'glow' });
      k.lights.push({ pos: [0.7, 2.7, 0], color: [1, 0.72, 0.38], intensity: 5, range: 10 });
      k.collider(0, 1.6, 0, 0.2, 3.4, 0.2);
    },
  },
  {
    // la tettoia del torchio, 4 × 5: quattro pali, il torchio a vite col tino, le cassette d'uva
    id: 'torchio-tettoia',
    name: 'Tettoia col torchio dell’uva e le cassette',
    cat: 'strada',
    build(k) {
      for (const x of [-1.8, 1.8])
        for (const z of [-2.3, 2.3]) {
          k.block(x - 0.08, x + 0.08, -0.3, x > 0 ? 2.75 : 2.35, z - 0.08, z + 0.08, WOOD);
          k.collider(x, 1.2, z, 0.2, 2.4, 0.2);
        }
      k.box(0, 2.6, 0, 4.6, 0.1, 5.6, RUST, { rot: [0, 0, 0.11] });
      k.block(-0.8, 0.8, 0, 0.2, -0.8, 0.8, WOOD);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        k.box(Math.cos(a) * 0.55, 0.62, Math.sin(a) * 0.55, 0.05, 0.85, 0.2, WOOD_L, {
          rot: [0, -a, 0],
        });
      }
      for (const y of [0.35, 0.9]) k.torus(0, y, 0, 0.55, IRON, { rot: [Math.PI / 2, 0, 0] });
      k.post(0, 0.9, 0, 0.05, 1, IRON);
      k.box(0, 1.65, 0, 0.08, 0.08, 1.5, WOOD);
      k.collider(0, 0.8, 0, 1.4, 1.6, 1.4);
      for (const [x, y, z] of [
        [-1.1, 0, 1.6],
        [-1.1, 0.3, 1.62],
        [-0.4, 0, 1.7],
        [0.9, 0, -1.7],
      ] as const)
        k.include('cassetta-frutta', x, y, z, 0.1, { variant: 'uva' });
    },
  },
]);
