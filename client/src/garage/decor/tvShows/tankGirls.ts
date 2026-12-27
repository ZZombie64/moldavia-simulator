import { L } from '@game/shared';
import * as P from './pen';
import {
  abs,
  at,
  bar,
  bow,
  box,
  chance,
  clamp,
  cos,
  dot,
  floor,
  H,
  line,
  mix,
  PI,
  poly,
  reel,
  sin,
  smooth,
  subtitle,
  TAU,
  W,
  wrap,
} from './pen';
import type { Pen, Shot, Show } from './pen';

// «Șenile și Fundițe» (cingoli e fiocchi): il cartone delle liceali di Chișinău che vanno a scuola in carro armato.
// Il genere si riconosce, ma scuola, ragazze, stemmi e storia sono nostri.

interface Girl {
  hair: string;
  shine: string;
  iris: string;
  glow: string;
  style: 'wind' | 'bob' | 'crop' | 'curls' | 'buns';
  /** giacca e fazzoletto della scuola */
  coat: string;
  bow: string;
  extra?: 'flower' | 'glasses' | 'goggles' | 'scarf' | 'beret';
}
const SCHOOL = { coat: '#5c3350', bow: '#dcb040' };
const ILINCA: Girl = {
  hair: '#b25a34',
  shine: '#e29a62',
  iris: '#4a6a2c',
  glow: '#b4cc58',
  style: 'wind',
  extra: 'flower',
  ...SCHOOL,
};
const DOINA: Girl = {
  hair: '#d2b878',
  shine: '#f2e2b0',
  iris: '#2c5a88',
  glow: '#84c4e0',
  style: 'crop',
  extra: 'goggles',
  ...SCHOOL,
};
const SANDA: Girl = {
  hair: '#2c2c40',
  shine: '#626a90',
  iris: '#5a3a80',
  glow: '#b48cd8',
  style: 'bob',
  extra: 'glasses',
  ...SCHOOL,
};
const VIORICA: Girl = {
  hair: '#6a4230',
  shine: '#a07050',
  iris: '#7a4a1c',
  glow: '#e0a850',
  style: 'curls',
  extra: 'scarf',
  ...SCHOOL,
};
const RADA: Girl = {
  hair: '#8fb0b4',
  shine: '#d2e6e0',
  iris: '#8a2440',
  glow: '#e87890',
  style: 'buns',
  extra: 'beret',
  coat: '#46505c',
  bow: '#a8324c',
};

interface Face {
  eyes?: 'open' | 'shut' | 'happy' | 'fierce' | 'dizzy';
  mouth?: 'line' | 'open' | 'smile' | 'shout' | 'wobble';
  talk?: number;
  look?: number;
  /** quanto tira il vento */
  wind?: number;
  sweat?: boolean;
  sooty?: boolean;
}
const SKIN = '#f3d2b8';
const SHADE = '#d9a68c';
const INK = '#2e2028';

const eyeOf = (g: Pen, e: -1 | 1, c: Girl, f: Face, t: number) => {
  const x = e * 9.6;
  if (f.eyes === 'happy') return bow(g, INK, 1.7, x - 5, 6, x, -2, x + 5, 6);
  if (f.eyes === 'shut') return bow(g, INK, 1.7, x - 5, 4, x, 8, x + 5, 4);
  if (f.eyes === 'dizzy') {
    const p: number[] = [];
    for (let i = 0; i < 16; i++)
      p.push(x + cos(i * 0.9 + t * 5) * i * 0.38, 4 + sin(i * 0.9 + t * 5) * i * 0.38);
    return line(g, INK, 1.1, ...p);
  }
  const h = f.eyes === 'fierce' ? 6 : 7.4;
  const look = (f.look ?? 0) * 1.6;
  g.save();
  g.beginPath();
  g.ellipse(x, 4, 5.8, h, 0, 0, TAU);
  g.clip();
  bar(g, '#fbf6ee', x - 7, -5, 14, 18);
  dot(g, c.iris, x + look, 4.6, 4.6, 6.6);
  dot(g, c.glow, x + look, 8, 3.7, 3.4);
  dot(g, '#1c1420', x + look, 4.2, 2.1, 3.2);
  bar(g, '#5a3a4c55', x - 7, -5, 14, 4.4);
  dot(g, '#ffffff', x + look - 1.7, 1.2, 1.9, 2.3);
  dot(g, '#ffffffcc', x + look + 1.9, 8, 1);
  g.restore();
  const tilt = f.eyes === 'fierce' ? 2.4 : 0;
  // ciglia e sopracciglia
  P.line(
    g,
    INK,
    2,
    x - e * 5,
    -1 + tilt * 1.1,
    x - e * 1,
    -3.6 + tilt * 0.6,
    x + e * 4,
    -2.4,
    x + e * 6.8,
    0.6,
  );
  bow(g, INK, 0.8, x - 3, 11.6, x, 12.4, x + 3, 11.4);
  line(g, c.hair, 1.4, x - e * 4.6, -8.5 + tilt * 1.8, x + e * 5, -9.4);
};

/** ciocche: una frangia di punte da a verso b */
const fringe = (g: Pen, c: string, tips: [number, number][], wind: number, t: number) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-21.5, 3);
  g.bezierCurveTo(-26, -34, 26, -34, 21.5, 3);
  let px = 21.5;
  tips.forEach(([x, y], i) => {
    const sway = sin(t * 7 + i) * wind * 1.5 + wind * 2;
    g.quadraticCurveTo((px + x) / 2 + 1, -13, x + sway, y);
    px = x;
  });
  g.quadraticCurveTo(-19, -8, -21.5, 3);
  g.fill();
};

/** Mezzo busto: l'origine è fra gli occhi, dal mento alla cima dei capelli ci sono circa 55. */
const girl = (g: Pen, x: number, y: number, s: number, c: Girl, f: Face, t: number, turn = 0) =>
  at(g, x, y, s, s, turn, () => {
    const wind = f.wind ?? 0;
    // dietro: la chioma
    if (c.style === 'wind')
      for (let i = 0; i < 6; i++) {
        const sway = (k: number) => sin(t * 6 - k * 1.6 + i * 0.5) * (3 + k * 5) * (0.3 + wind);
        const [ex, ey] = [mix(17 + i * 1.5, 72 - i * 5, wind), mix(54 - i * 2, -8 + i * 11, wind)];
        g.fillStyle = i % 2 ? '#94472a' : c.hair;
        g.beginPath();
        g.moveTo(-6, -25 + i * 3);
        g.bezierCurveTo(
          24,
          -26 + i * 6,
          mix(24, 42, wind),
          mix(20, -14 + i * 9, wind) + sway(1),
          ex,
          ey + sway(2),
        );
        g.bezierCurveTo(
          mix(14, 38, wind),
          mix(34, 2 + i * 9, wind) + sway(1),
          14,
          12 + i * 3,
          0,
          8 + i * 2,
        );
        g.fill();
      }
    if (c.style === 'bob') poly(g, '#20202f', -23, -8, 23, -8, 25, 22, 17, 27, -17, 27, -25, 22);
    if (c.style === 'crop') poly(g, '#b09658', -22, -6, 22, -6, 24, 12, 17, 18, -17, 18, -24, 12);
    if (c.style === 'curls')
      for (let i = 0; i < 12; i++)
        dot(g, i % 2 ? c.hair : '#55321f', (i % 2 ? 1 : -1) * (21 + (i % 3) * 3), -8 + i * 4.2, 8);
    if (c.style === 'buns')
      for (const e of [-1, 1])
        (dot(g, c.hair, e * 20, -22, 10),
          bow(g, c.shine, 1.6, e * 20 - 5, -25, e * 20, -30, e * 20 + 5, -25),
          poly(g, '#7898a0', e * 18, -6, e * 25, -4, e * 24, 34, e * 19, 26));
    // busto: giacca, camicia, colletto alla marinara e fazzoletto
    g.fillStyle = c.coat;
    g.beginPath();
    g.moveTo(-41, 150);
    g.lineTo(-40, 84);
    g.bezierCurveTo(-39, 46, -28, 41, -9, 36);
    g.lineTo(9, 36);
    g.bezierCurveTo(28, 41, 39, 46, 40, 84);
    g.lineTo(41, 150);
    g.fill();
    poly(g, '#00000026', -27, 150, -24, 60, -21, 150, 21, 150, 24, 60, 27, 150);
    poly(g, SHADE, -6, 20, 6, 20, 7, 37, 0, 42, -7, 37);
    poly(g, '#efe8d8', -9, 34, -20, 42, -10, 56, 0, 46, 10, 56, 20, 42, 9, 34, 0, 43);
    line(g, c.bow, 1.2, -17, 43, -10, 52, 0, 44, 10, 52, 17, 43);
    poly(g, c.bow, 0, 47, -11, 43, -10, 56, 0, 50, 10, 56, 11, 43);
    poly(g, c.bow, -2, 50, 2, 50, 6, 66, 0, 62, -6, 66);
    dot(g, '#00000030', 0, 49, 2.6);
    // viso
    for (const e of [-1, 1]) dot(g, SHADE, e * 20, 6, 3, 4.6);
    g.fillStyle = SKIN;
    g.beginPath();
    g.moveTo(-20.5, -8);
    g.bezierCurveTo(-21, 10, -15, 19, -3, 26.5);
    g.quadraticCurveTo(0, 28, 3, 26.5);
    g.bezierCurveTo(15, 19, 21, 10, 20.5, -8);
    g.bezierCurveTo(16, -26, -16, -26, -20.5, -8);
    g.fill();
    bow(g, '#d9a68c88', 5, -18, -5, 0, -13, 18, -5);
    for (const e of [-1, 1] as const) {
      dot(g, '#e8907c66', e * 13.5, 14, 4.2, 2.2);
      eyeOf(g, e, c, f, t);
    }
    line(g, SHADE, 1.1, 0.4, 13, -0.6, 14.4);
    // bocca
    const talk = f.talk ?? 0;
    if (f.mouth === 'shout') {
      poly(g, '#7a2430', -6, 16.6, 6, 16.6, 4, 24, -4, 24);
      bar(g, '#fbf6ee', -5, 16.6, 10, 1.8);
      dot(g, '#e07a78', 0, 22.6, 2.8, 1.4);
    } else if (f.mouth === 'open' || talk > 0.25)
      dot(g, '#8a2c34', 0, 19.4, 3.2, 1 + (talk || 0.7) * 2.6);
    else if (f.mouth === 'smile') bow(g, '#8a3a3c', 1.4, -4.5, 17.6, 0, 22, 4.5, 17.6);
    else if (f.mouth === 'wobble')
      line(g, '#8a3a3c', 1.3, -5, 19, -2.5, 17.6, 0, 19.4, 2.5, 17.6, 5, 19);
    else line(g, '#8a3a3c', 1.3, -2.6, 19, 2.6, 19);
    // davanti: la frangia, diversa per ognuna
    if (c.style === 'wind')
      fringe(
        g,
        c.hair,
        [
          [17, 8],
          [9, -3],
          [3, 1],
          [-6, -4],
          [-13, 0],
          [-19, 9],
        ],
        wind,
        t,
      );
    if (c.style === 'bob') {
      fringe(
        g,
        c.hair,
        [
          [17, 18],
          [15, -6],
          [6, -4.5],
          [-6, -4.5],
          [-15, -6],
          [-17, 18],
        ],
        wind * 0.4,
        t,
      );
    }
    if (c.style === 'crop')
      fringe(
        g,
        c.hair,
        [
          [21, 9],
          [13, -2],
          [8, -8],
          [-1, 0],
          [-8, -7],
          [-18, 7],
        ],
        wind * 0.6,
        t,
      );
    if (c.style === 'curls')
      fringe(
        g,
        c.hair,
        [
          [19, 6],
          [12, -6],
          [1, -9],
          [-10, -5],
          [-19, 6],
        ],
        wind * 0.4,
        t,
      );
    if (c.style === 'buns')
      fringe(
        g,
        c.hair,
        [
          [19, 13],
          [12, -4],
          [0, 1],
          [-12, -4],
          [-19, 13],
        ],
        wind * 0.4,
        t,
      );
    P.line(g, c.shine, 2.2, -14, -14.5, -9, -17.5, -5, -16, 0, -19, 5, -16.5, 9, -18, 14, -14.5);
    if (c.extra === 'flower') {
      for (let i = 0; i < 9; i++)
        dot(
          g,
          '#e8b830',
          -16 + cos((i / 9) * TAU) * 4.6,
          -13 + sin((i / 9) * TAU) * 4.6,
          2.6,
          1.7,
          (i / 9) * TAU,
        );
      dot(g, '#5a3420', -16, -13, 2.9);
    }
    if (c.extra === 'glasses') {
      g.strokeStyle = '#a8323c';
      g.lineWidth = 1.4;
      for (const e of [-1, 1]) g.strokeRect(e * 9.6 - 7.4, -3.4, 14.8, 14.6);
      line(g, '#a8323c', 1.4, -2, 2, 2, 2);
    }
    if (c.extra === 'goggles') {
      line(g, '#5a4030', 4, -21, -13, 0, -18, 21, -13);
      for (const e of [-1, 1])
        (dot(g, '#4a3a30', e * 8, -18, 7.6, 6),
          dot(g, '#90b8b8', e * 8, -18, 5.4, 4),
          dot(g, '#e8f4ec', e * 8 - 1.8, -19.4, 1.8, 1.1));
    }
    if (c.extra === 'scarf') {
      g.fillStyle = '#b43c34';
      g.beginPath();
      g.moveTo(-24, -5);
      g.bezierCurveTo(-27, -36, 27, -36, 24, -5);
      g.bezierCurveTo(12, -20, -12, -20, -24, -5);
      g.fill();
      for (let i = 0; i < 6; i++)
        dot(g, '#f0dcb0', -17 + i * 6.8, -17 - sin(((i + 0.5) / 6) * PI) * 6, 1.4);
    }
    if (c.extra === 'beret')
      (dot(g, '#7c2844', 3, -26, 20, 8, -0.12),
        dot(g, '#94345a', 1, -28, 16, 5, -0.12),
        dot(g, '#e8d8b0', -11, -22, 2.4));
    if (f.sweat)
      (dot(g, '#a8d8e8', 21, -8, 2.6, 3.6), poly(g, '#a8d8e8', 18.6, -9.4, 21, -16, 23.4, -9.4));
    if (f.sooty)
      for (const [a, b, r] of [
        [-13, 12, 5],
        [12, 17, 4],
        [3, 10, 3],
        [-6, -7, 6],
        [15, -4, 4],
      ] as const)
        dot(g, '#2c282a66', a, b, r, r * 0.7);
  });

interface Paint {
  body: string;
  dark: string;
  light: string;
  mark: 'sun' | 'beet';
}
const PICKLE: Paint = { body: '#6b7a42', dark: '#4c5830', light: '#8b9a58', mark: 'sun' };
const BEET: Paint = { body: '#7a4460', dark: '#552c44', light: '#9c6080', mark: 'beet' };
const sunMark = (g: Pen, x: number, y: number, r: number) => {
  for (let i = 0; i < 9; i++)
    dot(
      g,
      '#e8b830',
      x + cos((i / 9) * TAU) * r,
      y + sin((i / 9) * TAU) * r,
      r * 0.55,
      r * 0.36,
      (i / 9) * TAU,
    );
  dot(g, '#5a3420', x, y, r * 0.64);
};

/** carro di fianco, muso a destra: 100 di lunghezza (più il cannone), terra a y = 0. kick: il rinculo, 0-1 */
const tank = (
  g: Pen,
  x: number,
  y: number,
  s: number,
  c: Paint,
  roll: number,
  o: { aim?: number; kick?: number; dir?: number; tilt?: number; lid?: boolean } = {},
) =>
  at(g, x, y, s * (o.dir ?? 1), s, o.tilt ?? 0, () => {
    const { aim = 0, kick = 0 } = o;
    dot(g, '#2c2a2055', 0, 1, 56, 4);
    // cingolo: il nastro, i denti che girano e le ruote
    g.fillStyle = '#2b2a28';
    g.beginPath();
    g.roundRect(-49, -19, 98, 19, 9);
    g.fill();
    const lap = 78;
    for (let i = 0; i < 13; i++) {
      const p = wrap(i * 6 - roll * 14, lap);
      bar(g, '#6a665c', -39 + p, -1.6, 3.4, 1.6);
      bar(g, '#6a665c', 36 - p, -19, 3.4, 1.4);
    }
    for (let i = 0; i < 5; i++) {
      const wx = -34 + i * 17;
      dot(g, c.dark, wx, -8.6, 7.8);
      dot(g, c.body, wx, -8.6, 5.8);
      dot(g, '#2b2a28', wx, -8.6, 1.8);
      for (let k = 0; k < 5; k++)
        dot(
          g,
          c.dark,
          wx + cos(roll * 1.8 + (k * TAU) / 5) * 3.8,
          -8.6 + sin(roll * 1.8 + (k * TAU) / 5) * 3.8,
          0.9,
        );
    }
    // scafo coi fianchi inclinati, parafanghi, taniche
    poly(g, c.body, -50, -20, -44, -32, 34, -32, 52, -18, 48, -16, -48, -16);
    poly(g, c.light, -44, -32, 34, -32, 36, -30, -45, -30);
    poly(g, c.dark, -50, -20, 50, -20, 52, -18, 48, -16, -48, -16);
    for (const e of [-34, -12]) {
      bar(g, c.dark, e, -28.5, 18, 6.6);
      dot(g, c.light, e + 18, -25.2, 1.6, 3.3);
    }
    dot(g, '#e8dca0', 45, -25, 2.3);
    if (c.mark === 'beet') {
      // torretta a scatola
      poly(g, c.body, -24, -31, -21, -56, 18, -56, 22, -31);
      poly(g, c.light, -21, -56, 18, -56, 18.4, -53.4, -21.4, -53.4);
      poly(g, c.dark, 9, -56, 18, -56, 22, -31, 11, -31);
      dot(g, '#c04870', -7, -43, 6, 5.4);
      line(g, '#c04870', 1.4, -7, -39, -7, -34);
      for (const e of [-3, 0, 3]) line(g, '#8aa858', 1.6, -7, -48, -7 + e, -52);
    } else {
      poly(g, c.body, -23, -31, -18, -45, -8, -49, 10, -48, 24, -36, 24, -31);
      poly(g, c.light, -18, -45, -8, -49, 10, -48, 12, -46, -8, -46.6, -18, -43);
      poly(g, c.dark, -23, -31, -21.6, -35, 24, -35, 24, -31);
      sunMark(g, -7, -40, 3.6);
      P.text(g, '#e8e0c8', '34', 8, -37.4, 7, 'center', 20);
    }
    const [gx, gy] = c.mark === 'beet' ? [19, -44] : [21, -38];
    at(g, gx, gy, 1, 1, -aim, () => {
      bar(g, c.dark, -3 - kick * 8, -4, 9, 8);
      bar(g, c.body, 4 - kick * 8, -2, 40, 4);
      bar(g, c.light, 4 - kick * 8, -2, 40, 1.2);
      bar(g, c.dark, 41 - kick * 8, -2.7, 5, 5.4);
    });
    if (o.lid) {
      poly(g, c.dark, -13, -48, -16, -58, -13, -59, -9, -49);
      bar(g, c.dark, -12, -50.5, 15, 3);
    }
  });

/** raggi che girano dietro */
const rays = (g: Pen, a: string, b: string, x: number, y: number, turn: number, n = 12) => {
  box(g, a, 0, 0, W, H);
  g.fillStyle = b;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const w = (i * TAU) / n + turn;
    g.moveTo(x, y);
    g.lineTo(x + cos(w) * 400, y + sin(w) * 400);
    g.lineTo(x + cos(w + PI / n) * 400, y + sin(w + PI / n) * 400);
  }
  g.fill();
};
/** linee di velocità: dritte, oppure a raggiera verso il centro */
const rush = (g: Pen, c: string, s: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const y = chance(i) * H;
    const x = wrap(chance(i + 50) * 500 - s * (600 + chance(i + 9) * 500), 500) - 160;
    poly(g, c, x, y, x + 150, y + 0.8 + chance(i + 3) * 2, x + 150, y - 0.8);
  }
};
const burst = (g: Pen, c: string, f: number, inner: number, n = 46) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const w = (i / n) * TAU + chance(i + f) * 0.1;
    const r = inner * (0.8 + chance(i * 3 + f) * 0.6);
    g.moveTo(144 + cos(w) * r * 1.4, 96 + sin(w) * r);
    g.lineTo(144 + cos(w - 0.03) * 230, 96 + sin(w - 0.03) * 230);
    g.lineTo(144 + cos(w + 0.03) * 230, 96 + sin(w + 0.03) * 230);
  }
  g.fill();
};
const cloud = (g: Pen, x: number, y: number, s: number, c = '#f2ead8') => {
  for (const [a, b, r] of [
    [-16, 0, 9],
    [-5, -6, 12],
    [9, -3, 10],
    [19, 1, 7],
  ] as const)
    dot(g, c, x + a * s, y + b * s, r * s, r * s * 0.8);
  box(g, c, x - 24 * s, y, 50 * s, 6 * s);
};
const blue = (g: Pen, to: number, drift: number) => {
  P.bands(g, 0, to, '#6fa0ba', '#86b2c2', '#a2c4c6', '#c4d4c0');
  for (let i = 0; i < 4; i++)
    cloud(g, wrap(i * 97 - drift, 390) - 50, 26 + chance(i) * 34, 0.7 + chance(i + 2) * 0.6);
};
const sunflower = (g: Pen, x: number, y: number, s: number, sway: number) => {
  P.bow(g, '#55722e', 2.4 * s, x, y + 34 * s, x, y + 16 * s, x + sway, y);
  dot(g, '#6a8a38', x + 5 * s, y + 18 * s, 6 * s, 2.6 * s, -0.5);
  dot(g, '#e2b02c', x + sway, y, 8 * s, 7.4 * s);
  for (let i = 0; i < 8; i++)
    dot(
      g,
      '#efc648',
      x + sway + cos((i / 8) * TAU) * 7 * s,
      y + sin((i / 8) * TAU) * 6.4 * s,
      3.4 * s,
      2 * s,
      (i / 8) * TAU,
    );
  dot(g, '#5a3a20', x + sway, y, 4.4 * s, 4.1 * s);
};
const flowers = (g: Pen, y: number, s: number, gap: number, scroll: number, t: number) => {
  for (let i = floor(scroll / gap) - 1; i * gap - scroll < W + gap; i++)
    sunflower(
      g,
      i * gap - scroll + chance(i) * gap * 0.5,
      y + chance(i + 7) * 8 * s,
      s * (0.85 + chance(i + 3) * 0.3),
      sin(t * 3 + i) * 2 * s,
    );
};
const puff = (
  g: Pen,
  c: string,
  x: number,
  y: number,
  s: number,
  n: number,
  seed: number,
  reach: number,
  big: number,
) => {
  for (let i = 0; i < n; i++) {
    const age = wrap(s + chance(i + seed), 1);
    g.globalAlpha = (1 - age) * 0.75;
    dot(
      g,
      c,
      x - age * reach * (0.6 + chance(i + seed + 4) * 0.8),
      y - age * big * (0.3 + chance(i + seed + 8)),
      big * (0.25 + age * 0.5),
    );
  }
  g.globalAlpha = 1;
};

const title = (g: Pen, s: number) => {
  const pop = (d: number) => smooth(s, d, d + 0.35) * (1 + 0.25 * sin(clamp((s - d) / 0.6) * PI));
  const word = (
    w: string,
    x: number,
    y: number,
    px: number,
    d: number,
    c: string,
    turn: number,
  ) => {
    const k = pop(d);
    if (k > 0) at(g, x, y, k, k, turn, () => P.outlined(g, c, w, 0, 0, px, 'center', '#4a2440', W));
  };
  word('ȘENILE', 104, 78, 40, 0.2, '#f6e6b0', -0.06);
  word('și', 188, 80, 24, 0.7, '#ffffff', 0.08);
  word('FUNDIȚE', 166, 118, 42, 1, '#f0a0a0', -0.03);
};
const opening: Shot = (g, s, _k, t) => {
  rays(g, '#e2a868', '#ecc48a', 144, 128, t * 0.12);
  if (s < 4.6) {
    // il carro controluce, e lei in piedi nella torretta
    dot(g, '#f6e2b0', 144, 118, 62);
    const x = mix(40, 150, smooth(s, 0, 4.6));
    const dark: Paint = { body: '#4c3448', dark: '#3a2638', light: '#7a5460', mark: 'sun' };
    const y = 150 + sin(t * 9) * 0.8;
    girl(g, x - 7, y - 98, 0.62, ILINCA, { wind: 1, mouth: 'line', eyes: 'fierce' }, t);
    tank(g, x, y, 1.35, dark, s * 5, { lid: true });
    box(g, '#5a4a34', 0, 150, W, 42);
    flowers(g, 146, 1.1, 24, s * 60, t);
    puff(g, '#f0d8a8', x - 60, 150, s * 1.6, 8, 3, 60, 26);
    P.outlined(
      g,
      '#fff6e0',
      L(
        'Una scuola. Un carro. Nessun parcheggio.',
        'One school. One tank. No parking.',
        'Una escuela. Un tanque. Sin parking.',
      ),
      W / 2,
      22,
      12.5,
    );
    return;
  }
  const q = s - 4.6;
  // le quattro in fila, a strisce che entrano dai lati, poi il titolo davanti
  [ILINCA, DOINA, SANDA, VIORICA].forEach((c, i) => {
    const inn = 1 - smooth(q, i * 0.35, i * 0.35 + 0.4);
    const x = i * 72 + (i % 2 ? 1 : -1) * inn * 330;
    g.save();
    g.beginPath();
    for (const [a, b] of [
      [x + 4, 0],
      [x + 76, 0],
      [x + 68, H],
      [x - 4, H],
    ] as const)
      g.lineTo(a, b);
    g.clip();
    box(g, ['#7aa0a8', '#c88a6a', '#8a84a8', '#94a468'][i]!, x - 6, 0, 86, H);
    girl(
      g,
      x + 36,
      q > 2.4 ? mix(84, 46, smooth(q, 2.4, 2.9)) : 84,
      q > 2.4 ? 1.05 : 1.25,
      c,
      {
        wind: 0.25,
        eyes: i === 1 && t % 3 < 0.2 ? 'shut' : 'open',
        mouth: i === 2 ? 'line' : 'smile',
      },
      t,
    );
    if (q < 2.4)
      P.outlined(g, '#fff6e0', ['Ilinca', 'Doina', 'Sanda', 'Viorica'][i]!, x + 36, 168, 14);
    g.restore();
    line(g, '#fff6e0', 2, x + 76, 0, x + 68, H);
  });
  if (q > 2.4) {
    box(g, '#5c3350', 0, 100, W * smooth(q, 2.4, 2.8), H - 100);
    at(g, 0, 40, 1, 1, 0, () => title(g, q - 2.6));
    if (q > 4.2)
      P.text(g, '#f0dca8', 'Liceul Nr. 34 «Floarea-Soarelui», Chișinău', W / 2, 182, 11, 'center');
  }
};

/** il carro in corsa fra i girasoli */
const ride: Shot = (g, s, _k, t) => {
  blue(g, 92, s * 14);
  g.fillStyle = '#94a868';
  g.beginPath();
  g.moveTo(0, 110);
  for (let x = 0; x <= W; x += 12) g.lineTo(x, 80 - sin((x + s * 26) * 0.02) * 8);
  g.lineTo(W, 110);
  g.fill();
  // in fondo, i palazzi di Chișinău
  for (let i = 0; i < 9; i++) {
    const x = wrap(i * 41 - s * 20, 370) - 40;
    box(g, i % 2 ? '#c8c0aa' : '#b4b0a0', x, 60 - chance(i) * 16, 16, 30);
    for (let w = 0; w < 6; w++)
      box(g, '#8090948c', x + 3 + (w % 2) * 6, 64 - chance(i) * 16 + floor(w / 2) * 6, 3, 3);
  }
  box(g, '#b89a3c', 0, 88, W, 20);
  for (let i = 0; i < 90; i++)
    dot(
      g,
      i % 3 ? '#d8b03a' : '#6e7a34',
      wrap(chance(i) * 340 - s * 60, 340) - 20,
      88 + chance(i + 6) * 18,
      3,
      2,
    );
  box(g, '#a88858', 0, 106, W, 90);
  for (let i = 0; i < 14; i++)
    box(g, '#94764a', wrap(chance(i) * 360 - s * 210, 360) - 40, 112 + chance(i + 3) * 50, 34, 2);
  const x = 132 + sin(s * 1.1) * 22;
  const hop = sin(t * 11) * 1.2;
  puff(g, '#d8c090', x - 72, 152, s * 1.4, 14, 2, 100, 34);
  girl(
    g,
    x - 9,
    65 + hop,
    0.54,
    ILINCA,
    { wind: 1, mouth: 'smile', eyes: s % 3.4 < 0.15 ? 'shut' : 'open' },
    t,
  );
  tank(g, x, 152 + hop, 1.28, PICKLE, s * 9, { lid: true, tilt: sin(t * 5) * 0.015 });
  flowers(g, 160, 1.5, 46, s * 330, t);
  if (s > 0.8)
    subtitle(
      g,
      s < 4
        ? L(
            'Ore 7:40. Lezione alle 8:00.',
            '7:40 a.m. Class starts at 8:00.',
            'Las 7:40. Clase a las 8:00.',
          )
        : L(
            'In filobus ci avrei messo di più.',
            'The trolleybus would take longer.',
            'En trolebús habría tardado más.',
          ),
    );
};

const talkOf = (t: number) => clamp(0.5 + sin(t * 13) * 0.5 + sin(t * 7.3) * 0.3);
const commander: Shot = (g, s, _k, t) => {
  blue(g, H, s * 60);
  rush(g, '#ffffff55', s, 9);
  const jolt = sin(t * 12) * 1.4;
  const speaking = s > 0.7 && s < 5.4;
  girl(
    g,
    142,
    82 + jolt,
    1.55,
    ILINCA,
    {
      wind: 1,
      talk: speaking ? talkOf(t) : 0,
      eyes: s > 5.6 ? 'fierce' : wrap(s, 2.7) < 0.15 ? 'shut' : 'open',
      mouth: 'smile',
    },
    t,
  );
  // l'orlo della botola, e una mano sul bordo
  poly(g, PICKLE.dark, 24, H, 46, 164 + jolt, 242, 164 + jolt, 264, H);
  poly(g, PICKLE.body, 34, H, 52, 170 + jolt, 236, 170 + jolt, 254, H);
  subtitle(
    g,
    s < 3.2
      ? L(
          'Equipaggio! Il «Liceo Agrario» ci sfida!',
          'Crew! The Farming School wants a duel!',
          '¡Tripulación! ¡El Liceo Agrario nos reta!',
        )
      : L(
          'Chi perde pulisce la mensa.',
          'Losers clean the canteen.',
          'Quien pierda limpia el comedor.',
        ),
  );
};

/** il barattolo della nonna, con l'etichetta */
const jar = (g: Pen, x: number, y: number, s: number, turn: number) =>
  at(g, x, y, s, s, turn, () => {
    bar(g, '#b8322c', -11, -24, 22, 6);
    bar(g, '#d8605a', -11, -24, 22, 1.6);
    g.fillStyle = '#b4c486e6';
    g.beginPath();
    g.roundRect(-14, -18, 28, 38, 5);
    g.fill();
    for (const [a, b, w] of [
      [-7, 0, 0.1],
      [0, 3, -0.1],
      [7, -1, 0.15],
    ] as const)
      (dot(g, '#56742c', a, b, 3.6, 13, w), dot(g, '#7a9840', a - 1, b - 3, 1, 6, w));
    bar(g, '#f2e8cc', -14, -4, 28, 12);
    P.text(g, '#7a2c30', 'BUNICA', 0, 4.6, 6.6, 'center', 26);
    bar(g, '#ffffff88', -11, -15, 3, 30);
  });

const inside: Shot = (g, s, _k, t) => {
  box(g, '#3c3a34', 0, 0, W, H);
  poly(g, '#4e4c40', 0, 0, W, 0, 238, 40, 50, 40);
  poly(g, '#34322c', 0, 0, 50, 40, 50, 150, 0, H);
  poly(g, '#34322c', W, 0, 238, 40, 238, 150, W, H);
  box(g, '#575545', 50, 40, 188, 110);
  for (let i = 0; i < 12; i++) dot(g, '#7a7660', 58 + i * 16, 46, 1.6);
  // feritoia, tubi, manometri, lampadina
  box(g, '#22221e', 112, 54, 66, 18);
  box(g, '#a2c4c6', 115, 57, 60, 12);
  box(g, '#94a868', 115, 64 + sin(t * 11), 60, 5);
  line(g, '#8a6a40', 4, 54, 62, 100, 62, 100, 140);
  for (const [x, y] of [
    [196, 62],
    [218, 62],
  ] as const)
    (dot(g, '#d8d0b4', x, y, 9), line(g, '#a8322c', 1.4, x, y, x + cos(t * 6 + x) * 6, y - 5));
  // lo scaffale dei colpi: tre granate e un barattolo di cetriolini
  box(g, '#2a2822', 186, 80, 48, 62);
  for (let i = 0; i < 3; i++) {
    const x = 194 + i * 11;
    box(g, '#b08a3c', x - 4, 114, 8, 26);
    poly(g, '#8a8a80', x - 4, 114, x, 100, x + 4, 114);
  }
  const lamp = 0.8 + chance(floor(t * 5)) * 0.2;
  dot(g, `rgba(240,210,130,${0.16 * lamp})`, 144, 20, 120, 100);
  dot(g, '#f6e2a0', 144, 12 + sin(t * 4) * 1.2, 6);
  const jolt = (i: number) => sin(t * 12 + i * 1.4) * 1.3;
  const who = s < 3.4 ? 0 : s < 6.6 ? 1 : 2;
  const say = (i: number) => (who === i ? talkOf(t) : 0);
  girl(
    g,
    60,
    104 + jolt(0),
    1.08,
    DOINA,
    {
      talk: say(0),
      look: who === 1 ? 1 : who === 2 ? 0.5 : 0,
      eyes: 'open',
      mouth: 'smile',
      sweat: s > 6.6,
    },
    t,
  );
  girl(
    g,
    232,
    104 + jolt(2),
    1.08,
    VIORICA,
    { talk: say(1), look: -0.6, eyes: who === 1 ? 'happy' : 'open', mouth: 'smile' },
    t,
  );
  girl(
    g,
    146,
    114 + jolt(1),
    1.2,
    SANDA,
    {
      talk: say(2),
      look: who === 1 ? 1 : 0,
      eyes: who === 2 ? 'fierce' : wrap(s, 3.1) < 0.15 ? 'shut' : 'open',
      mouth: 'line',
    },
    t,
  );
  // il barattolo, mostrato con orgoglio e poi posato coi colpi
  if (who > 0) {
    const y = mix(200, 138, smooth(s, 3.4, 3.9)) + jolt(2);
    jar(g, 193, y, 1, who === 1 ? sin(t * 5) * 0.12 : 0);
    dot(g, SKIN, 206, y + 8, 6, 5);
    dot(g, SHADE, 180, y + 12, 5, 4);
  }
  subtitle(
    g,
    [
      L(
        'Ho messo la quarta. Si è offesa.',
        'I put it in fourth. It took offence.',
        'Metí la cuarta. Se ha ofendido.',
      ),
      L(
        'La nonna ci manda i cetriolini!',
        'Grandma sent us pickles!',
        '¡La abuela manda pepinillos!',
      ),
      L(
        'Non accanto alle granate, Viorica.',
        'Not next to the shells, Viorica.',
        'Junto a los proyectiles no, Viorica.',
      ),
    ][who]!,
  );
};

/** l'avversaria, vista dal periscopio */
const rival: Shot = (g, s, _k, t) => {
  const zoom = 1 + smooth(s, 1.6, 2.1) * 0.35;
  at(g, 144, 88, zoom, zoom, 0, () => {
    g.translate(-146 + sin(t * 2) * 3, -80 + sin(t * 3) * 2);
    P.bands(g, -20, 100, '#86b2c2', '#a2c4c6', '#c4d4c0', '#d8d8b8');
    box(g, '#a8b47c', -20, 100, 330, 100);
    dot(g, '#94a868', 170, 190, 190, 80);
    dot(g, '#82965a', 60, 210, 150, 70);
    box(g, '#82965a', -20, 160, 330, 60);
    girl(g, 148, 60, 0.33, RADA, { eyes: 'fierce', mouth: 'smile', wind: 0.4 }, t);
    tank(g, 146, 116, 0.72, BEET, 0, { dir: -1, aim: 0.05 + smooth(s, 2, 3) * 0.08 });
  });
  g.fillStyle = '#12120f';
  g.beginPath();
  g.rect(0, 0, W, H);
  g.ellipse(144, 90, 118, 78, 0, 0, TAU, true);
  g.fill();
  line(g, '#1c1c18aa', 1, 26, 90, 262, 90);
  line(g, '#1c1c18aa', 1, 144, 12, 144, 168);
  for (let i = -5; i < 6; i++) if (i) line(g, '#1c1c18aa', 1, 144 + i * 18, 86, 144 + i * 18, 94);
  subtitle(
    g,
    s < 2.2
      ? L(
          'Eccola. Rada, del Liceo Agrario.',
          'There she is. Rada, Farming School.',
          'Ahí está. Rada, del Liceo Agrario.',
        )
      : L(
          'Il suo carro si chiama «Barbabietola».',
          'Her tank is called “Beetroot”.',
          'Su tanque se llama «Remolacha».',
        ),
  );
};

/** occhi negli occhi: due strisce, poi il grido */
const stare: Shot = (g, s, _k, t) => {
  const strip = (y: number, h: number, c: Girl, bg: string, dir: number, x: number) => {
    g.save();
    g.beginPath();
    g.rect(0, y, W, h);
    g.clip();
    box(g, bg, 0, y, W, h);
    for (let i = 0; i < 12; i++)
      box(
        g,
        '#ffffff30',
        wrap(chance(i) * 420 + s * 520 * dir, 420) - 90,
        y + chance(i + 4) * h,
        90,
        2,
      );
    girl(
      g,
      x,
      y + h / 2 - 14,
      4.2,
      c,
      { eyes: 'fierce', mouth: 'line', wind: 0.5, look: dir * 0.4 },
      t,
    );
    g.restore();
    box(g, '#f6ecd4', 0, y - 2, W, 3);
    box(g, '#f6ecd4', 0, y + h - 1, W, 3);
  };
  if (s < 2.8) {
    box(g, '#1c161c', 0, 0, W, H);
    const inn = 1 - smooth(s, 0, 0.3);
    strip(22, 68, ILINCA, '#c87848', 1, 144 - inn * 300 + s * 3);
    if (s > 0.9) strip(102, 68, RADA, '#6a8c98', -1, 144 + (1 - smooth(s, 0.9, 1.2)) * 300 - s * 3);
    return;
  }
  rays(g, '#d8603c', '#e88a50', 144, 90, t * 0.5, 16);
  burst(g, '#fff2d0', floor(t * 12), 105);
  const hit = sin(s * 60) * 2 * Math.exp(-(s - 2.8) * 3);
  girl(g, 144 + hit, 84, 1.75, ILINCA, { eyes: 'fierce', mouth: 'shout', wind: 0.8 }, t);
  P.outlined(g, '#fff0b8', L('FUOCO!', 'FIRE!', '¡FUEGO!'), W / 2, 180, 34);
};

/** la cannonata, con la bocca del cannone in faccia */
const cannon: Shot = (g, s, _k, t) => {
  const FIRE = 0.7;
  const q = s - FIRE;
  if (q > 0 && q < 0.17) {
    // il fotogramma d'impatto: tutto bianco e nero
    box(g, '#f6f0e0', 0, 0, W, H);
    burst(g, '#1c161c', 1, 60, 30);
    dot(g, '#1c161c', 144, 96, 46);
    dot(g, '#f6f0e0', 144, 96, 30);
    return;
  }
  blue(g, 130, s * 8);
  box(g, '#a88858', 0, 128, W, 64);
  flowers(g, 118, 0.8, 22, 10, t);
  const back = q > 0 ? Math.exp(-q * 4) * 10 : 0;
  at(g, 144, 176 - back * 0.4, 1, 1, 0, () => {
    for (const e of [-1, 1]) {
      bar(g, '#2b2a28', e * 70 - 17, -58, 34, 62);
      for (let i = 0; i < 6; i++) bar(g, '#5c584e', e * 70 - 15, -55 + i * 10, 30, 4);
    }
    poly(g, PICKLE.body, -54, -74, 54, -74, 66, -22, -66, -22);
    poly(g, PICKLE.dark, -66, -22, 66, -22, 54, 0, -54, 0);
    poly(g, PICKLE.light, -54, -74, 54, -74, 55, -70, -55, -70);
    bar(g, '#22221e', -46, -60, 24, 10);
    dot(g, '#e8dca0', 44, -40, 6);
    poly(g, PICKLE.body, -44, -74, -34, -116, 34, -116, 44, -74);
    poly(g, PICKLE.light, -34, -116, 34, -116, 35, -112, -35, -112);
    sunMark(g, 28, -90, 6);
    dot(g, PICKLE.dark, 0, -88, 20, 18);
    dot(g, PICKLE.body, 0, -84 + back * 0.6, 15);
    dot(g, PICKLE.light, 0, -80 + back, 17);
    dot(g, PICKLE.dark, 0, -80 + back, 14);
    dot(g, '#141210', 0, -80 + back, 10);
  });
  if (q > 0) {
    const k = clamp(q / 1.1);
    for (let i = 0; i < 18; i++) {
      const w = (i / 18) * TAU + chance(i);
      g.globalAlpha = (1 - k) * 0.9;
      dot(
        g,
        i % 3 ? '#d8d0c0' : '#f0b050',
        144 + cos(w) * (30 + k * 120),
        96 + sin(w) * (20 + k * 80),
        (8 + chance(i + 5) * 14) * (1 + k * 1.8),
      );
    }
    g.globalAlpha = 1;
    P.outlined(g, '#f0c040', 'BUM!', 144 + sin(q * 50) * 3, 60, 40 + 14 * Math.exp(-q * 5));
  }
};

/** il colpo in volo, che non è un colpo */
const jarFlight: Shot = (g, s, _k, t) => {
  box(g, '#5f94b0', 0, 0, W, H);
  P.bands(g, 0, H, '#5f94b0', '#79a8ba', '#96bcc2', '#79a8ba', '#5f94b0');
  rush(g, '#ffffffaa', s, 26);
  const slow = s > 1.1;
  jar(g, 140 + sin(t * 20) * 1.5, 92 + sin(t * 5) * 5, 2.5, slow ? 0.55 - s * 0.35 : s * 7);
  subtitle(
    g,
    slow
      ? L(
          '...Viorica? Cosa hai caricato?',
          '...Viorica? What did you load?',
          '...¿Viorica? ¿Qué has cargado?',
        )
      : '',
  );
};

const flagged: Shot = (g, s, _k, t) => {
  blue(g, 110, s * 6);
  box(g, '#a8b47c', 0, 109, W, 90);
  dot(g, '#94a868', 180, 220, 230, 116);
  const HIT = 0.5;
  const q = s - HIT;
  const shake = q > 0 ? sin(s * 50) * 4 * Math.exp(-q * 4) : 0;
  tank(g, 150 + shake, 162, 1.35, BEET, 0, {
    dir: -1,
    aim: q > 0 ? -0.16 * smooth(q, 0, 0.5) : 0.1,
    tilt: q > 0 ? 0.03 : 0,
  });
  if (q <= 0) {
    jar(g, mix(-20, 120, s / HIT), mix(60, 106, s / HIT), 0.6, s * 16);
    return;
  }
  // salamoia, cetrioli e cocci
  for (let i = 0; i < 7; i++) {
    const x = 122 + i * 9;
    line(
      g,
      '#b4c486',
      3.4,
      x + shake,
      88 + (i % 2) * 6,
      x + shake,
      88 + (i % 2) * 6 + Math.min(44, q * (14 + chance(i) * 20)),
    );
  }
  for (const [x, y, w] of [
    [128, 100, 0.6],
    [156, 88, 1.4],
    [184, 119, 0.2],
  ] as const)
    (dot(g, '#56742c', x + shake, y, 3.4, 10, w), dot(g, '#7a9840', x + shake, y - 1, 1, 5, w));
  for (let i = 0; i < 16; i++) {
    const w = chance(i) * TAU;
    dot(
      g,
      i % 2 ? '#c4d490' : '#e8f0e0',
      144 + cos(w) * q * 170,
      104 + sin(w) * q * 120 + q * q * 160,
      2.6,
    );
  }
  if (q < 1) P.outlined(g, '#cfe08c', 'SPLAȘ!', 144, 62, 36);
  // la bandierina bianca, con la molla
  const up = smooth(q, 1.1, 1.35) * (1 + 0.3 * sin((q - 1.1) * 18) * Math.exp(-(q - 1.1) * 3));
  if (up > 0) {
    const y = 88 - 50 * up;
    const p: number[] = [];
    for (let i = 0; i <= 10; i++) p.push(150 + (i % 2 ? 3 : -3), mix(88, y + 26, i / 10));
    line(g, '#6a665c', 1.6, ...p);
    line(g, '#8a6a44', 2.4, 150, y + 28, 150, y - 10);
    const wave = (k: number) => sin(k * 2 - t * 8) * 3 * k;
    poly(
      g,
      '#f8f4e8',
      150,
      y - 10,
      172,
      y - 10 + wave(0.6),
      194,
      y - 10 + wave(1),
      194,
      y + 14 + wave(1),
      172,
      y + 14 + wave(0.6),
      150,
      y + 14,
    );
    line(g, '#c8c0b0', 1, 150, y + 14, 172, y + 14 + wave(0.6), 194, y + 14 + wave(1));
  }
  if (q > 2.6) {
    // riquadro: Rada, affumicata e in salamoia
    const inn = smooth(q, 2.6, 2.9);
    g.save();
    g.beginPath();
    g.rect(14, 16, 88 * inn, 104);
    g.clip();
    rays(g, '#6a8c98', '#7c9ea6', 58, 70, t * 0.4);
    girl(
      g,
      58,
      62 + sin(t * 3) * 2,
      1.02,
      RADA,
      { eyes: 'dizzy', mouth: 'wobble', sooty: true },
      t,
      sin(t * 2) * 0.08,
    );
    dot(g, '#56742c', 50, 26, 4, 13, 1.2);
    g.restore();
    g.strokeStyle = '#f6ecd4';
    g.lineWidth = 3;
    g.strokeRect(14, 16, 88 * inn, 104);
    subtitle(
      g,
      L(
        'Mi arrendo... Manca l’aneto.',
        'I surrender... Needs more dill.',
        'Me rindo... Le falta eneldo.',
      ),
    );
  }
};

const joy: Shot = (g, s, _k, t) => {
  rays(g, '#9cc0b8', '#b4d0c0', 144, 150, t * 0.15);
  for (let i = 0; i < 26; i++)
    box(
      g,
      ['#e8b830', '#c8505a', '#f6ecd4', '#5c3350'][i % 4]!,
      chance(i) * W + sin(t * 2 + i) * 8,
      wrap(chance(i + 9) * H + t * 34, H),
      4,
      3,
    );
  const late = s > 4;
  const hop = (i: number) => (late ? 0 : abs(sin(t * 6 + i * 0.8)) * 9);
  const mood = (i: number): Face =>
    late
      ? { eyes: 'open', mouth: i % 2 ? 'wobble' : 'open', sweat: true }
      : { eyes: 'happy', mouth: 'open', talk: 0.8, wind: 0.2 };
  girl(g, 46, 92 - hop(0), 1.02, DOINA, mood(0), t, late ? 0 : sin(t * 6) * 0.06);
  girl(g, 242, 92 - hop(1), 1.02, VIORICA, mood(1), t, late ? 0 : sin(t * 6 + 1) * 0.06);
  girl(
    g,
    184,
    100 - hop(2),
    1.1,
    SANDA,
    late ? { eyes: 'shut', mouth: 'line' } : { ...mood(2), eyes: 'open', mouth: 'smile', talk: 0 },
    t,
  );
  girl(g, 108, 104 - hop(3), 1.2, ILINCA, mood(3), t);
  subtitle(
    g,
    late
      ? L('Ragazze... Sono le 8:20.', 'Girls... It is 8:20.', 'Chicas... Son las 8:20.')
      : L(
          'Abbiamo vinto! Coi cetriolini!',
          'We won! With pickles!',
          '¡Hemos ganado! ¡Con pepinillos!',
        ),
  );
};

/** la fine: il carro legato alla rastrelliera delle biciclette */
const school: Shot = (g, s) => {
  P.bands(g, 0, 134, '#7a6a8c', '#b07c84', '#d89a78', '#ecc48a');
  dot(g, '#f6dca0', 236, 78, 18);
  box(g, '#a89880', 14, 34, 196, 100);
  box(g, '#8a7a68', 14, 30, 196, 6);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 2; j++)
      box(g, (i + j * 3) % 4 ? '#5a6070' : '#f0cc78', 24 + i * 23, 58 + j * 30, 14, 18);
  box(g, '#5c3350', 40, 40, 144, 14);
  P.text(g, '#f0dca8', 'LICEUL Nr. 34', 112, 51, 11, 'center', 136);
  box(g, '#8c8070', 0, 134, W, 60);
  for (let i = 0; i < 9; i++) line(g, '#75695a', 1, i * 40 - 20, 134, i * 52 - 70, H);
  tank(g, 118, 164, 1.02, PICKLE, 0, { lid: true });
  // rastrelliera, bici e un lucchetto molto ottimista
  for (let i = 0; i < 9; i++)
    (line(g, '#6a7078', 2, 34 + i * 26, 170, 34 + i * 26, 152),
      line(g, '#6a7078', 2, 34 + i * 26, 152, 42 + i * 26, 152, 42 + i * 26, 170));
  line(g, '#6a7078', 2, 28, 170, 256, 170);
  for (const x of [222, 250])
    for (const e of [0, 22]) {
      g.strokeStyle = '#2c2c30';
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(x + e - 6, 163, 8, 0, TAU);
      g.stroke();
    }
  for (const x of [222, 250])
    line(g, '#a8323c', 2, x - 6, 163, x + 2, 150, x + 14, 150, x + 16, 163, x + 6, 163, x + 1, 148);
  for (let i = 0; i < 9; i++)
    dot(g, i % 2 ? '#c8c4b8' : '#8a887e', 66 + i * 4.5, 157 + sin((i / 8) * PI) * 6, 2.6, 1.8);
  box(g, '#d8b040', 100, 157, 9, 8);
  if (s > 2.2) {
    // la multa sul cannone
    box(g, '#f2ecd8', 176, 125, 15, 20);
    box(g, '#a8323c', 178, 128, 11, 3);
    for (const y of [134, 138, 141]) box(g, '#8a8678', 178, y, 11, 1);
  }
  if (s < 5.2)
    subtitle(
      g,
      s < 2.2
        ? ''
        : L('Sosta vietata: 18 lei.', 'No parking: 18 lei fine.', 'Prohibido aparcar: 18 lei.'),
    );
  else {
    box(g, '#1c161c', 0, 0, W, (H / 2) * smooth(s, 5.2, 5.7) - 22);
    box(g, '#1c161c', 0, H - (H / 2) * smooth(s, 5.2, 5.7) + 22, W, H);
    if (s > 5.6) P.outlined(g, '#f6e6b0', 'VA URMA', W / 2, 106, 28, 'center', '#5c3350');
  }
};

export const tankGirls: Show = reel(
  [11, opening],
  [7.5, ride],
  [6.6, commander],
  [10, inside],
  [4.6, rival],
  [4.6, stare],
  [2, cannon],
  [3.4, jarFlight],
  [7.4, flagged],
  [7, joy],
  [7.8, school],
);
