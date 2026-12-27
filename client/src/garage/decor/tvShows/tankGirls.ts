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

// «Zamă și Șenile» (brodo e cingoli) [chiesto da Phil, 27 dicembre]: la Căpitana Zamă, Catinca e Frosina girano Navi su un
// carro che è anche una pentola, e i duelli finiscono in mensa. Il disegno della capitana (due code a boccolo) e di Catinca
// (nera, corta, una treccina) ricorda apposta le due ragazze di un anime coi carri armati; nomi, scuola e storia sono nostri. La
// capitana porta una divisa italiana degli anni '40 da operetta: per stemma una pentola, per medaglie tappi di bottiglia.

interface Girl {
  hair: string;
  shine: string;
  iris: string;
  glow: string;
  style: 'wind' | 'bob' | 'drills' | 'messy';
  /** giacca e fazzoletto della scuola */
  coat: string;
  bow: string;
  extra?: 'flower' | 'glasses' | 'officer';
}
const CREW = { coat: '#6d7760', bow: '#ee8e34' };
/** la capitana: due code a boccolo, berretto, cinturone e mantella */
const ZAMA: Girl = {
  hair: '#a9bfae',
  shine: '#dfeadb',
  iris: '#8e3a26',
  glow: '#e08a4c',
  style: 'drills',
  extra: 'officer',
  coat: '#737a62',
  bow: '#25211f',
};
/** tiene la cassa */
const FROSINA: Girl = {
  hair: '#b8b0a0',
  shine: '#ece4d0',
  iris: '#3a5a48',
  glow: '#8cc09a',
  style: 'bob',
  extra: 'glasses',
  ...CREW,
};
/** guida, cucina e prende tutto alla lettera */
const CATINCA: Girl = {
  hair: '#2f3436',
  shine: '#69787a',
  iris: '#4c5a44',
  glow: '#a8b880',
  style: 'messy',
  ...CREW,
};
/** la rivale di un'altra scuola */
const ILINCA: Girl = {
  hair: '#b25a34',
  shine: '#e29a62',
  iris: '#4a6a2c',
  glow: '#b4cc58',
  style: 'wind',
  extra: 'flower',
  coat: '#5c3350',
  bow: '#dcb040',
};

interface Face {
  eyes?: 'open' | 'shut' | 'happy' | 'fierce' | 'dizzy';
  mouth?: 'line' | 'open' | 'smile' | 'shout' | 'wobble';
  talk?: number;
  look?: number;
  /** quanto tira il vento */
  wind?: number;
  sweat?: boolean;
  /** il mestolo in mano */
  ladle?: boolean;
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

/** una ciocca a mandorla: dalla radice (larga w) piega sul gomito e finisce a punta */
const lock = (
  g: Pen,
  c: string,
  w: number,
  x: number,
  y: number,
  bx: number,
  by: number,
  ex: number,
  ey: number,
) => {
  // larga di traverso a dove va, così resta piena anche quando esce di lato
  const d = Math.hypot(ex - x, ey - y);
  const [px, py] = [((ey - y) / d) * w, (-(ex - x) / d) * w];
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x - px / 2, y - py / 2);
  g.quadraticCurveTo(bx - px * 0.55, by - py * 0.55, ex, ey);
  g.quadraticCurveTo(bx + px * 0.55, by + py * 0.55, x + px / 2, y + py / 2);
  g.fill();
};
/** i capelli corti di Catinca, dietro: la massa e le punte sulla nuca che girano in fuori */
const shag = (g: Pen) => {
  dot(g, '#1f2528', 0, -7, 25.5, 24);
  for (const e of [-1, 1])
    for (const [w, x, bx, by, ex, ey] of [
      [13, 17, 25, 12, 28, 15],
      [13, 14, 22, 19, 25, 24],
      [13, 8, 14, 22, 15, 29],
    ] as const)
      lock(g, '#1f2528', w, e * x, -2, e * bx, by, e * ex, ey);
};
/** e davanti: calotta gonfia, qualche ciocca ribelle, il ciuffo pettinato di lato e la treccina dalla tempia */
const mop = (g: Pen, c: Girl, wind: number, t: number) => {
  const sway = (i: number) => sin(t * 5 + i) * (0.3 + wind * 1.6) + wind * 2;
  const deep = '#22292c';
  // ciocche che scappano dalla calotta, corte e curve
  for (const [w, x, y, bx, by, ex, ey] of [
    [13, -17, -10, -26, -5, -29, 3],
    [13, -15, -19, -26, -17, -31, -9],
    [13, 15, -19, 26, -17, 31, -10],
    [13, 17, -10, 26, -5, 29, 2],
    [9, 1, -29, 5, -37, 12, -36],
  ] as const)
    lock(g, c.hair, w, x, y, bx + sway(x) * 0.4, by, ex + sway(x), ey);
  g.fillStyle = c.hair;
  g.beginPath();
  g.moveTo(-23, 0);
  g.bezierCurveTo(-29, -21, -17, -33, 1, -33);
  g.bezierCurveTo(19, -33, 29, -21, 23, 0);
  g.quadraticCurveTo(20, -9, 13, -13);
  g.quadraticCurveTo(0, -17, -13, -12);
  g.quadraticCurveTo(-20, -9, -23, 0);
  g.fill();
  // il ciuffo: la riga sta a destra, le ciocche si sovrappongono verso sinistra
  for (const [col, w, x, y, bx, by, ex, ey] of [
    [deep, 14, -12, -16, -20, -5, -20, 7],
    [c.hair, 14, -8, -18, -17, -6, -15, 3],
    [deep, 13, -2, -19, -8, -8, -10, 1],
    [c.hair, 14, 2, -20, -2, -8, -5.5, 2.5],
    [deep, 11, 7, -19, 5, -9, 0, -2],
    [c.hair, 12, 9, -20, 9, -9, 5, -0.5],
    [deep, 12, 14, -17, 19, -6, 17, 5],
    [c.hair, 13, 14, -19, 21, -8, 21.5, 9],
  ] as const)
    lock(g, col, w, x, y, bx + sway(x) * 0.3, by, ex + sway(x) * 0.6, ey);
  // la riga e i fili più chiari
  bow(g, deep, 1, 8, -31, 7, -25, 10, -20);
  for (const [x, y, bx, by, ex, ey] of [
    [3, -28, -9, -25, -15, -14],
    [-2, -30, -15, -28, -20, -17],
    [13, -28, 20, -23, 21, -13],
  ] as const)
    bow(g, '#4a5659', 0.9, x, y, bx, by, ex, ey);
  // la treccina: nasce sotto il ciuffo, maglie a spiga, elastico e punta
  const n = 7;
  const link = (i: number): [number, number] => {
    const k = i / n;
    const swing = sin(t * 4 - k * 2) * (0.4 + wind * 2) * k - wind * k * 9;
    return [-21 - sin(k * 2) * 3.4 + swing, 3 + i * 4.8];
  };
  for (let i = 0; i < n; i++) {
    const [x, y] = link(i);
    const r = 4.1 - i * 0.22;
    for (const e of [-1, 1]) {
      dot(g, deep, x + e * r * 0.48, y + 0.7, r * 0.78, 3.6, e * 0.65);
      dot(g, c.hair, x + e * r * 0.48, y, r * 0.66, 3, e * 0.65);
      line(g, c.shine, 0.7, x + e * r * 0.75, y - 1.6, x + e * r * 0.25, y + 0.8);
    }
  }
  const [x, y] = link(n);
  lock(g, c.hair, 5, x, y, x - 1.4, y + 5, x + 0.6, y + 10);
  bar(g, c.bow, x - 3, y - 2.2, 6, 3.2);
};

/** una coda a boccolo: giri uno sotto l'altro, sempre più stretti, e il nastro nero in cima */
const drill = (g: Pen, c: Girl, e: number, wind: number, t: number) => {
  const N = 9;
  for (let i = N; i >= 0; i--) {
    const k = i / N;
    const x =
      e * (25 + sin(k * PI) * 7) - wind * k * 22 + sin(t * 5 - k * 2.4) * (0.6 + wind * 3) * k;
    const y = -3 + k * 62 - wind * k * k * 12;
    const r = 10 * (1 - k ** 1.6 * 0.82);
    dot(g, '#7f9686', x, y + 2.2, r, 5.6, e * -0.32);
    dot(g, c.hair, x, y, r, 5, e * -0.32);
    dot(g, c.shine, x - r * 0.3, y - 1.4, r * 0.38, 1.2, e * -0.32);
  }
  poly(g, '#25211f', e * 22, -8, e * 33, -16, e * 32, -4);
  poly(g, '#25211f', e * 22, -8, e * 13, -14, e * 15, -2);
  dot(g, '#4a4440', e * 22, -8, 2.8);
};

/** la divisa della capitana: camicia nera, bavero, bandoliera e cinturone di cuoio, tappi per medaglie, mantella */
const uniform = (g: Pen) => {
  const cloth = '#737a62';
  poly(g, '#25211f', -9, 34, 9, 34, 15, 47, 0, 74, -15, 47);
  poly(g, '#3d3733', -8, 35, -13, 42, -3, 48, 0, 41, 3, 48, 13, 42, 8, 35, 0, 40);
  poly(g, '#11100f', -2.4, 43, 2.4, 43, 3.6, 66, 0, 71, -3.6, 66);
  for (const e of [-1, 1]) {
    poly(g, '#8a9176', e * 9, 36, e * 19, 42, e * 22, 53, e * 16, 55, e * 1, 78, e * 9, 52);
    poly(g, '#25211f', e * 14, 41, e * 20, 44, e * 21, 50, e * 15, 48);
    // spalline
    poly(g, '#5a6049', e * 21, 41, e * 35, 49, e * 33, 53, e * 19, 45);
    dot(g, '#c8a848', e * 23, 45, 1.3);
  }
  line(g, '#00000030', 1, 0, 78, 0, 150);
  for (const y of [86, 98, 122]) dot(g, '#c8a848', 3.6, y, 1.7);
  poly(g, '#6a4426', 28, 45, 33, 48, -22, 108, -27, 106);
  poly(g, '#6a4426', -40, 105, 40, 105, 40, 114, -40, 114);
  line(g, '#8f6238', 0.9, 30, 46, -24, 106);
  line(g, '#8f6238', 0.9, -40, 106.6, 40, 106.6);
  bar(g, '#c8a848', -6, 104, 12, 11);
  bar(g, '#6a4426', -3.4, 106.6, 6.8, 5.8);
  // taschino, nastrini e tre tappi
  bar(g, '#626953', 14, 72, 15, 15);
  poly(g, cloth, 13, 71, 30, 71, 30, 75, 21.5, 78.5, 13, 75);
  ['#b8434a', '#e0a83c', '#4d86a0'].forEach((c, i) => {
    bar(g, c, 13 + i * 5.8, 60, 5, 3);
    dot(g, '#d8d2c0', 15.5 + i * 5.8, 66, 2.7);
    dot(g, c, 15.5 + i * 5.8, 66, 1.8);
  });
  // la mantella, nera fuori e foderata d'arancio
  for (const e of [-1, 1]) {
    poly(g, '#c96f2c', e * 27, 42, e * 33, 60, e * 34, 150, e * 40, 150, e * 38, 56);
    poly(g, '#2b2a2c', e * 24, 41, e * 38, 47, e * 47, 82, e * 50, 150, e * 37, 150, e * 35, 62);
  }
};

/** il berretto con la visiera, e la pentola al posto dello stemma */
const cap = (g: Pen) => {
  g.fillStyle = '#737a62';
  g.beginPath();
  g.moveTo(-22, -21);
  g.bezierCurveTo(-34, -31, -27, -38, -12, -41);
  g.quadraticCurveTo(0, -45, 12, -41);
  g.bezierCurveTo(27, -38, 34, -31, 22, -21);
  g.fill();
  bow(g, '#8f967a', 1.4, -25, -33, 0, -42, 25, -33);
  poly(g, '#25211f', -22, -25, 0, -28.5, 22, -25, 22, -17, 0, -20, -22, -17);
  g.fillStyle = '#1a1817';
  g.beginPath();
  g.moveTo(-21, -17.5);
  g.quadraticCurveTo(0, -23, 21, -17.5);
  g.quadraticCurveTo(0, -4.5, -21, -17.5);
  g.fill();
  bow(g, '#5a5450', 1, -14, -15.6, 0, -11.6, 14, -15.6);
  bow(g, '#c8a848', 1.4, -20, -19, 0, -23.4, 20, -19);
  dot(g, '#c8a848', 0, -31.4, 5.2, 4.8);
  poly(g, '#25211f', -3, -32.4, 3, -32.4, 2.3, -28.6, -2.3, -28.6);
  bar(g, '#25211f', -3.8, -34, 7.6, 1);
  dot(g, '#25211f', 0, -35, 0.9);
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
    if (c.style === 'bob') poly(g, '#968e7e', -23, -8, 23, -8, 25, 22, 17, 27, -17, 27, -25, 22);
    if (c.style === 'messy') shag(g);
    if (c.style === 'drills')
      poly(g, '#82988a', -21, -10, 21, -10, 20, 14, 10, 20, -10, 20, -20, 14);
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
    if (c.extra === 'officer') uniform(g);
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
    if (c.style === 'messy') {
      mop(g, c, wind, t);
      // il canino
      if (f.mouth === 'smile') poly(g, '#fbf6ee', 2, 19.4, 4.6, 18.2, 4, 21.6);
    }
    if (c.style === 'drills') {
      fringe(
        g,
        c.hair,
        [
          [21, 12],
          [15, -4],
          [8, 2],
          [1, -5],
          [-7, 2],
          [-14, -4],
          [-21, 12],
        ],
        wind * 0.4,
        t,
      );
      for (const e of [-1, 1]) drill(g, c, e, wind, t);
    }
    if (c.style === 'wind' || c.style === 'bob')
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
    if (c.extra === 'officer') cap(g);
    if (f.sweat)
      (dot(g, '#a8d8e8', 21, -8, 2.6, 3.6), poly(g, '#a8d8e8', 18.6, -9.4, 21, -16, 23.4, -9.4));
    if (f.ladle) {
      const up = sin(t * 6) * 3;
      line(g, '#a8b0b4', 2.6, 38, 46 + up, 33, 4 + up);
      dot(g, '#a8b0b4', 32, 0 + up, 9, 6.4);
      dot(g, '#f0b83c', 32, -2.4 + up, 7.4, 3);
      poly(g, c.coat, 27, 84, 29, 52 + up, 45, 52 + up, 41, 84);
      dot(g, SKIN, 37, 46 + up, 6.4, 6);
    }
  });

interface Paint {
  body: string;
  dark: string;
  light: string;
}
/** il carro della capitana: al posto della torretta, il pentolone della mensa */
const POT: Paint = { body: '#4c8a86', dark: '#2c5c5e', light: '#82b8ac' };

/** carro di fianco, muso a destra: 100 di lunghezza (più il cannone), terra a y = 0. kick: il rinculo, 0-1 */
const tank = (
  g: Pen,
  x: number,
  y: number,
  s: number,
  c: Paint,
  roll: number,
  o: { tilt?: number } = {},
) =>
  at(g, x, y, s, s, o.tilt ?? 0, () => {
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
    // il pentolone, coi manici e il coperchio che balla; il cannone gli esce dal fianco e sta in giù come un mestolo
    at(g, 22, -40, 1, 1, 0.12, () => {
      bar(g, c.dark, -3, -4, 9, 8);
      bar(g, c.body, 4, -2.4, 32, 4.8);
      bar(g, c.light, 4, -2.4, 32, 1.4);
      bar(g, c.dark, 33, -3.2, 5, 6.4);
    });
    g.fillStyle = '#3c3e46';
    g.beginPath();
    g.roundRect(-27, -60, 52, 30, [3, 3, 13, 13]);
    g.fill();
    bar(g, '#5c606a', -22, -57, 6, 20);
    bar(g, '#74788a', -29, -62, 56, 4.4);
    for (const e of [-29, 27]) (dot(g, '#74788a', e, -50, 4.4), dot(g, '#26272e', e, -50, 2));
    dot(g, '#f0b83c', 0, -45, 7.4);
    dot(g, '#3c3e46', 0, -45, 5);
    line(g, '#f0b83c', 1.8, 0, -45, 6, -53);
    at(g, -1, -62, 1, 1, sin(roll * 9) * 0.05, () => {
      poly(g, '#8a8e9c', -26, 0, -16, -7, 16, -7, 26, 0);
      dot(g, '#c04a44', 0, -8.6, 3.6, 2.6);
    });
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
    if (k > 0) at(g, x, y, k, k, turn, () => P.outlined(g, c, w, 0, 0, px, 'center', '#173c40', W));
  };
  word('ZAMĂ', 92, 78, 44, 0.2, '#f6d27a', -0.06);
  word('și', 170, 80, 24, 0.7, '#ffffff', 0.08);
  word('ȘENILE', 176, 120, 44, 1, '#f09a5a', -0.03);
};
/** il vapore della pentola: sale e si allarga */
const steam = (g: Pen, x: number, y: number, s: number, t: number, wind = 0) => {
  for (let i = 0; i < 9; i++) {
    const age = wrap(t * 0.55 + i / 9, 1);
    g.globalAlpha = (1 - age) * 0.6;
    dot(
      g,
      '#f8f4e6',
      x + (sin(t * 2 + i * 2.1) * 7 * age - wind * age * 70) * s,
      y - age * 52 * s,
      (4 + age * 13) * s,
    );
  }
  g.globalAlpha = 1;
};
/** qualcuno sul carro, dietro il pentolone: sotto la linea `deck` lo copre lo scafo */
const aboard = (
  g: Pen,
  deck: number,
  x: number,
  y: number,
  size: number,
  c: Girl,
  f: Face,
  t: number,
) => {
  g.save();
  g.beginPath();
  g.rect(0, 0, W, deck);
  g.clip();
  girl(g, x, y, size, c, f, t);
  g.restore();
};
/** Navi vista dal lago, sopra la riva `y`: ponte levatoio, combinat del vino, torre del porto col faro, case basse, battello */
const navi = (g: Pen, y: number, t: number, night = false, shift = 0) => {
  const c = night
    ? {
        hill: '#443f5a',
        row: '#554d66',
        wall: ['#6a5a6c', '#54607a', '#74646a'],
        roof: '#393447',
        brick: '#5a4354',
        tank: '#6d6880',
        iron: '#2f2c3c',
        pane: '#f4cc74',
        lake: '#4c4c70',
        wave: '#8a7490',
      }
    : {
        hill: '#8ea266',
        row: '#6f8850',
        wall: ['#dcc078', '#94b4bc', '#d8cba8'],
        roof: '#8a6a58',
        brick: '#a86a50',
        tank: '#c4c4b8',
        iron: '#56605e',
        pane: '#5c7078',
        lake: '#6f9cae',
        wave: '#a8c8cc',
      };
  // la collina delle vigne
  g.fillStyle = c.hill;
  g.beginPath();
  g.moveTo(0, y);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, y - 34 - sin((x + shift * 0.4) * 0.018 + 0.6) * 12);
  g.lineTo(W, y);
  g.fill();
  for (let i = 0; i < 26; i++) {
    const x = wrap(i * 13 - shift * 0.4, 338) - 25;
    line(g, c.row, 1.2, x, y - 30 - sin((x + shift * 0.4) * 0.018 + 0.6) * 12, x - 9, y - 14);
  }
  at(g, -shift, y, 1, 1, 0, () => {
    // il combinat: capannone di mattoni, ciminiera che fuma, cisterne
    for (let i = 0; i < 5; i++) {
      const up = wrap(t * 0.3 + i / 5, 1);
      g.globalAlpha = (1 - up) * 0.4;
      dot(g, night ? '#a49ab0' : '#eeeadc', 213 + up * 26, -66 - up * 22, 3 + up * 8);
    }
    g.globalAlpha = 1;
    poly(g, c.brick, 209, 0, 210.5, -64, 215.5, -64, 217, 0);
    bar(g, '#e8dcc4', 210.4, -58, 5.4, 4);
    bar(g, c.brick, 176, -30, 46, 30);
    for (let i = 0; i < 4; i++)
      poly(g, c.roof, 176 + i * 11.5, -30, 176 + i * 11.5, -38, 187.5 + i * 11.5, -30);
    for (let i = 0; i < 6; i++) bar(g, c.pane, 179 + i * 7, -23, 4, 9);
    for (let i = 0; i < 3; i++) {
      bar(g, c.tank, 226 + i * 17, -32, 15, 32);
      dot(g, c.tank, 233.5 + i * 17, -32, 7.5, 3);
      bar(g, '#ffffff30', 228 + i * 17, -31, 2.4, 31);
      bar(g, c.brick, 226 + i * 17, -20, 15, 2.4);
    }
    // le case basse, col tetto di lamiera
    for (let i = 0; i < 5; i++) {
      const x = 74 + i * 20;
      const h = 17 + chance(i + 4) * 7;
      bar(g, c.wall[i % 3]!, x, -h, 18, h);
      poly(g, c.roof, x - 1.5, -h, x + 3, -h - 7, x + 15, -h - 7, x + 19.5, -h);
      for (let w = 0; w < 4; w++)
        bar(g, c.pane, x + 3 + (w % 2) * 8, -h + 3 + floor(w / 2) * 7.4, 4, 4.6);
    }
    // la torre del porto
    poly(g, '#e4dcc8', 55, 0, 57, -50, 65, -50, 67, 0);
    for (const h of [-14, -34]) poly(g, '#b8434a', 56, h, 56.4, h - 9, 65.6, h - 9, 66, h);
    bar(g, c.iron, 54, -53, 14, 3);
    bar(g, night ? '#fff0b0' : '#f0e2a8', 57, -61, 8, 8);
    poly(g, '#b8434a', 55, -61, 61, -68, 67, -61);
    if (night) {
      const a = sin(t * 0.7);
      poly(g, '#fff0b01e', 61, -57, 61 + a * 220, -84, 61 + a * 220, -34);
    }
    // il ponte levatoio, con un'ala alzata
    for (const x of [-4, 40]) {
      bar(g, c.iron, x, -40, 5, 40);
      bar(g, c.iron, x + 9, -40, 3, 40);
      bar(g, c.iron, x - 2, -43, 16, 4);
      for (let i = 0; i < 3; i++) line(g, c.iron, 1, x + 4, -4 - i * 12, x + 10, -15 - i * 12);
    }
    poly(g, c.iron, 5, -8, 8, -5, 31, -26, 29, -29);
    line(g, c.iron, 1, 8, -40, 30, -28);
    bar(g, c.iron, -40, -9, 38, 4);
  });
  // il lago, e il battello che passa
  box(g, c.lake, 0, y, W, 16);
  for (let i = 0; i < 16; i++)
    box(
      g,
      c.wave,
      wrap(chance(i) * 330 - t * 5 - shift, 330) - 20,
      y + 2 + chance(i + 8) * 12,
      12 + chance(i + 2) * 12,
      1,
    );
  const x = wrap(110 + t * 5 - shift, 380) - 50;
  at(g, x, y + 8 + sin(t * 2) * 0.6, 1, 1, 0, () => {
    poly(g, '#3f4c58', -21, -4, 22, -4, 17, 3, -18, 3);
    bar(g, '#e8e0cc', -14, -10, 26, 6);
    bar(g, '#e8e0cc', -6, -14, 11, 4);
    for (let i = 0; i < 5; i++) bar(g, c.pane, -12 + i * 5, -8.4, 3, 2.6);
    bar(g, '#b8434a', -1, -19, 3.4, 5);
  });
};
/** il cartello all'ingresso della città */
const sign = (g: Pen, x: number, y: number, s: number) =>
  at(g, x, y, s, s, 0, () => {
    for (const e of [-15, 15]) bar(g, '#6a6c68', e - 1, -26, 2, 26);
    bar(g, '#f2ecdc', -23, -41, 46, 18);
    bar(g, '#2f6a9a', -21.6, -39.6, 43.2, 15.2);
    P.text(g, '#ffffff', 'NAVI', 0, -27.4, 12.5, 'center', 40);
  });

const opening: Shot = (g, s, _k, t) => {
  rays(g, '#3f9a98', '#58b0a6', 144, 128, t * 0.12);
  if (s < 4.4) {
    // il carro-pentola controluce, e lei che assaggia
    dot(g, '#f6e2b0', 144, 112, 66);
    const x = mix(30, 146, smooth(s, 0, 4.4));
    const y = 150 + sin(t * 9) * 0.8;
    steam(g, x - 4, y - 88, 1.2, t, 0.7);
    aboard(g, y - 36, x - 47, y - 79, 0.62, ZAMA, { wind: 0.7, mouth: 'smile', ladle: true }, t);
    tank(g, x, y, 1.35, POT, s * 5);
    sign(g, 246, 152, 1);
    box(g, '#5a4a34', 0, 150, W, 42);
    flowers(g, 146, 1.1, 24, s * 60, t);
    P.outlined(
      g,
      '#fff6e0',
      L(
        'Tre ragazze. Un carro. Un solo mestolo.',
        'Three girls. One tank. One ladle.',
        'Tres chicas. Un tanque. Un solo cucharón.',
      ),
      W / 2,
      22,
      12.5,
    );
    return;
  }
  const q = s - 4.4;
  // le tre in fila, la capitana in mezzo e più grande, poi il titolo davanti
  [CATINCA, ZAMA, FROSINA].forEach((c, i) => {
    const inn = 1 - smooth(q, i * 0.35, i * 0.35 + 0.4);
    const x = i * 96 + (i % 2 ? 1 : -1) * inn * 330;
    g.save();
    g.beginPath();
    for (const [a, b] of [
      [x + 4, 0],
      [x + 100, 0],
      [x + 92, H],
      [x - 4, H],
    ] as const)
      g.lineTo(a, b);
    g.clip();
    box(g, ['#c88a6a', '#e0a848', '#8a84a8'][i]!, x - 6, 0, 110, H);
    const boss = i === 1;
    girl(
      g,
      x + 48,
      q > 2.4 ? mix(88, 50, smooth(q, 2.4, 2.9)) : 88,
      q > 2.4 ? 1.05 : boss ? 1.25 : 1.2,
      c,
      { wind: 0.25, eyes: boss && t % 3 < 1 ? 'happy' : 'open', mouth: i > 1 ? 'line' : 'smile' },
      t,
    );
    if (q < 2.4)
      P.outlined(
        g,
        '#fff6e0',
        ['Catinca', 'Căpitana Zamă', 'Frosina'][i]!,
        x + 48,
        170,
        14,
        'center',
        '#173c40',
        88,
      );
    g.restore();
    line(g, '#fff6e0', 2, x + 100, 0, x + 92, H);
  });
  if (q > 2.4) {
    box(g, '#1f5a5e', 0, 100, W * smooth(q, 2.4, 2.8), H - 100);
    at(g, 0, 40, 1, 1, 0, () => title(g, q - 2.6));
    if (q > 4.2)
      P.text(
        g,
        '#f0dca8',
        L(
          'Mensa mobile di Navi, Moldavia',
          'Mobile canteen of Navi, Moldova',
          'Comedor móvil de Navi, Moldavia',
        ),
        W / 2,
        182,
        11,
        'center',
      );
  }
};

const talkOf = (t: number) => clamp(0.5 + sin(t * 13) * 0.5 + sin(t * 7.3) * 0.3);

/** il barattolo della cassa: spiccioli e un bottone, o pieno fino all'orlo */
const savings = (g: Pen, x: number, y: number, s: number, turn: number, full: boolean) =>
  at(g, x, y, s, s, turn, () => {
    g.fillStyle = '#c4dce0d8';
    g.beginPath();
    g.roundRect(-15, -20, 30, 42, 5);
    g.fill();
    for (let i = 0; i < (full ? 26 : 5); i++)
      dot(g, i % 3 ? '#e0b23c' : '#c8c4b8', -10 + (i % 5) * 5, 18 - floor(i / 5) * 6, 3.6, 2.2);
    if (!full)
      (dot(g, '#c0444c', 5, 12, 3.4), dot(g, '#7a2430', 4, 12, 0.6), dot(g, '#7a2430', 6, 12, 0.6));
    bar(g, '#f2e8cc', -15, -9, 30, 10);
    P.text(g, '#1f5a5e', L('CASSA', 'CASH', 'CAJA'), 0, -1, 7.4, 'center', 27);
    bar(g, '#ffffff88', -12, -17, 3, 32);
  });

/** l'alba nella rimessa: si contano i soldi */
const counting: Shot = (g, s, _k, t) => {
  box(g, '#54605c', 0, 0, W, H);
  for (let i = 0; i < 9; i++) box(g, '#4a5552', i * 34, 0, 2, 130);
  box(g, '#e8c890', 200, 24, 62, 48);
  box(g, '#f4dca8', 204, 28, 54, 40);
  g.save();
  g.beginPath();
  g.rect(204, 28, 54, 40);
  g.clip();
  at(g, 196, 62, 0.62, 0.62, 0, () => navi(g, 0, t));
  g.restore();
  box(g, '#e8c890', 229, 28, 4, 40);
  poly(g, '#f4dca82e', 200, 72, 262, 72, 180, H, 60, H);
  tank(g, 226, 152, 0.82, POT, 0);
  box(g, '#6a5844', 0, 150, W, 42);
  steam(g, 224, 98, 0.8, t);
  const boss = s > 3.2;
  girl(
    g,
    66,
    92,
    1.15,
    FROSINA,
    {
      talk: boss ? 0 : talkOf(t),
      look: boss ? 1 : 0.4,
      eyes: wrap(s, 2.9) < 0.15 ? 'shut' : 'open',
      mouth: 'line',
    },
    t,
  );
  girl(
    g,
    160,
    84 - (boss ? abs(sin(t * 7)) * 5 : 0),
    1.3,
    ZAMA,
    {
      talk: boss ? talkOf(t) : 0,
      eyes: boss ? 'happy' : 'open',
      look: -0.8,
      mouth: 'smile',
      ladle: boss,
    },
    t,
  );
  box(g, '#8a6a48', 0, 164, W, 28);
  savings(g, 108, 148, 1, sin(t * 9) * (boss ? 0 : 0.06), false);
  subtitle(
    g,
    boss
      ? L(
          'Un bottone! Siamo quasi ricche!',
          'A button! We’re nearly rich!',
          '¡Un botón! ¡Casi somos ricas!',
        )
      : L(
          'In cassa: 14 lei e un bottone.',
          'In the till: 14 lei and a button.',
          'En caja: 14 lei y un botón.',
        ),
  );
};

/** in corsa fra i girasoli, col vapore dietro */
const ride: Shot = (g, s, _k, t) => {
  blue(g, 92, s * 14);
  navi(g, 78, t, false, s * 9);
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
  const x = 150 + sin(s * 1.1) * 20;
  const hop = sin(t * 11) * 1.2;
  sign(g, 330 - s * 92, 112, 1.1);
  puff(g, '#d8c090', x - 72, 152, s * 1.4, 14, 2, 100, 34);
  steam(g, x - 5, 70 + hop, 1.3, t, 1.2);
  aboard(
    g,
    118 + hop,
    x - 46,
    80 + hop,
    0.58,
    ZAMA,
    { wind: 1, mouth: 'open', talk: 0.6, eyes: 'happy', ladle: true },
    t,
  );
  tank(g, x, 152 + hop, 1.28, POT, s * 9, { tilt: sin(t * 5) * 0.02 });
  flowers(g, 160, 1.5, 46, s * 330, t);
  if (s > 0.8)
    subtitle(
      g,
      s < 3.6
        ? L('Avanti, a tutto vapore!', 'Onward, full steam ahead!', '¡Adelante, a todo vapor!')
        : L(
            '...No, sul serio: sta bollendo.',
            '...No, really: it’s boiling.',
            '...No, en serio: está hirviendo.',
          ),
    );
};

const inside: Shot = (g, s, _k, t) => {
  box(g, '#3c3a34', 0, 0, W, H);
  poly(g, '#4e4c40', 0, 0, W, 0, 238, 40, 50, 40);
  poly(g, '#34322c', 0, 0, 50, 40, 50, 150, 0, H);
  poly(g, '#34322c', W, 0, 238, 40, 238, 150, W, H);
  box(g, '#575545', 50, 40, 188, 110);
  for (let i = 0; i < 12; i++) dot(g, '#7a7660', 58 + i * 16, 46, 1.6);
  // feritoia, il fondo della pentola sopra le teste, le trecce d'aglio
  box(g, '#22221e', 60, 54, 50, 18);
  box(g, '#a2c4c6', 63, 57, 44, 12);
  box(g, '#6f9cae', 63, 61, 44, 6);
  box(g, '#94a868', 63, 65 + sin(t * 11), 44, 5);
  dot(g, '#2c2c30', 170, 26, 58, 30);
  dot(g, '#44444c', 170, 22, 54, 28);
  for (let i = 0; i < 7; i++)
    poly(
      g,
      i % 2 ? '#f0a03c' : '#e0602c',
      134 + i * 11,
      74,
      140 + i * 11,
      54 + sin(t * 17 + i * 2) * 5,
      146 + i * 11,
      74,
    );
  for (const x of [16, 272])
    for (let i = 0; i < 6; i++)
      dot(g, i % 2 ? '#f2ead8' : '#dccfb4', x + (i % 2 ? 4 : -4), 58 + i * 9 + sin(t * 11), 6);
  dot(g, 'rgba(240,170,90,0.14)', 170, 70, 130, 100);
  const jolt = (i: number) => sin(t * 12 + i * 1.4) * 1.3;
  const who = s < 3.4 ? 0 : s < 6.4 ? 1 : 2;
  const say = (i: number) => (who === i ? talkOf(t) : 0);
  girl(
    g,
    62,
    108 + jolt(0),
    1.1,
    CATINCA,
    {
      talk: say(0),
      look: who ? 0.8 : 0.4,
      eyes: who === 1 ? 'happy' : 'open',
      mouth: 'smile',
      sweat: who === 0,
    },
    t,
  );
  girl(
    g,
    228,
    108 + jolt(2),
    1.1,
    FROSINA,
    { talk: say(2), look: -0.7, eyes: who === 2 ? 'fierce' : 'open', mouth: 'line' },
    t,
  );
  girl(
    g,
    146,
    112 + jolt(1),
    1.22,
    ZAMA,
    {
      talk: say(1),
      look: who === 2 ? 0.8 : -0.8,
      eyes: who === 2 ? 'dizzy' : 'open',
      mouth: who === 2 ? 'wobble' : 'smile',
      ladle: who === 1,
    },
    t,
  );
  subtitle(
    g,
    [
      L(
        'Se accelero, si attacca sul fondo!',
        'If I speed up, it sticks to the pot!',
        '¡Si acelero, se pega al fondo!',
      ),
      L(
        'Allora piano. Prima il brodo!',
        'Slowly, then. Broth comes first!',
        'Pues despacio. ¡Primero el caldo!',
      ),
      L(
        'Capitana. E dove stiamo andando?',
        'Captain. Where are we going?',
        'Capitana. ¿Y adónde vamos?',
      ),
    ][who]!,
  );
};

/** nel vapore non si vede niente; poi si apre, e c'è mezza città in fila con la scodella */
const queue: Shot = (g, s, _k, t) => {
  // il molo di Navi
  P.bands(g, 0, 104, '#8ab4bc', '#a2c4c6', '#c4d4c0');
  navi(g, 100, t);
  box(g, '#a89f90', 0, 116, W, 8);
  box(g, '#8c8478', 0, 122, W, 70);
  for (let i = 0; i < 8; i++) box(g, '#7c7468', i * 40 - 6, 116, 1.4, 8);
  for (const x of [112, 216])
    (bar(g, '#3c3e40', x - 3, 108, 6, 10), dot(g, '#3c3e40', x, 108, 5, 2.4));
  sign(g, 256, 126, 1);
  steam(g, 60, 74, 1.1, t);
  aboard(
    g,
    120,
    27,
    82,
    0.5,
    ZAMA,
    { eyes: s > 4 ? 'happy' : 'open', mouth: 'open', look: 1, talk: 0.4 },
    t,
  );
  tank(g, 64, 146, 1.05, POT, 0);
  // nonne, portuali, chi stacca dal turno di notte al combinat: ognuno con la sua scodella
  for (let i = 0; i < 7; i++) {
    const x = 132 + i * 23;
    const y = 160 - (i % 2) * 7 + (s > 4 ? abs(sin(t * 4 + i)) * -2 : 0);
    const coat = ['#7a4a5c', '#4c6078', '#e8e0cc', '#6a7a48', '#8a5438', '#54507a', '#9a7a3c'][i]!;
    poly(g, coat, x - 9, y, x - 7, y - 32, x + 7, y - 32, x + 9, y);
    dot(g, SKIN, x, y - 40, 7.4, 8.6);
    if (i % 3 === 0) {
      poly(
        g,
        '#c04a44',
        x - 8,
        y - 40,
        x - 6,
        y - 50,
        x + 6,
        y - 50,
        x + 8,
        y - 40,
        x + 5,
        y - 45,
        x - 5,
        y - 45,
      );
      poly(g, '#c04a44', x - 3, y - 31, x + 3, y - 31, x, y - 26);
    } else dot(g, ['', '#3a3028', '#8a8a84'][i % 3]!, x, y - 47, 7, 3.6);
    dot(g, INK, x - 4, y - 40, 0.9, 1.4);
    dot(g, INK, x, y - 40, 0.9, 1.4);
    poly(g, '#f2ecd8', x - 14, y - 24, x - 2, y - 24, x - 5, y - 18, x - 11, y - 18);
  }
  // la nebbia di brodo
  const fog = 1 - smooth(s, 2.6, 3.8);
  if (fog > 0) {
    g.globalAlpha = fog;
    box(g, '#ece8da', 0, 0, W, H);
    for (let i = 0; i < 16; i++)
      dot(
        g,
        i % 2 ? '#f8f5ea' : '#dcd8c8',
        wrap(chance(i) * 380 + s * 16 * (1 + chance(i + 2)), 380) - 46,
        chance(i + 5) * H,
        34,
        18,
      );
    g.globalAlpha = 1;
  }
  subtitle(
    g,
    s < 2.6
      ? L(
          'Non si vede niente! Fermi tutti!',
          'Can’t see a thing! Everybody stop!',
          '¡No se ve nada! ¡Todos quietos!',
        )
      : s < 4
        ? ''
        : L(
            'Finito il turno. È qui, la zeamă?',
            'Shift’s over. Is this the zeamă?',
            'Fin del turno. ¿Aquí dan zeamă?',
          ),
  );
};

/** il cannone, finalmente usato bene */
const serving: Shot = (g, s, _k, t) => {
  rays(g, '#e2a848', '#ecbc64', 60, 60, t * 0.2);
  at(g, 60, 74, 1, 1, 0.42, () => {
    bar(g, '#1f5a5e', -80, -24, 106, 48);
    bar(g, '#2f7f86', -80, -20, 160, 34);
    bar(g, '#62aaa8', -80, -20, 160, 8);
    bar(g, '#1f5a5e', 74, -24, 18, 42);
  });
  const part = (s % 0.9) / 0.9;
  const pour = part > 0.18 && part < 0.72;
  if (pour) {
    g.fillStyle = '#f0b83c';
    g.beginPath();
    g.moveTo(140, 104);
    g.quadraticCurveTo(162, 112, 164 + sin(t * 30), 160);
    g.lineTo(178 + sin(t * 26), 160);
    g.quadraticCurveTo(176, 104, 150, 94);
    g.fill();
  }
  box(g, '#8a6a48', 0, 166, W, 26);
  for (let i = -2; i < 3; i++) {
    const x = 171 + (i - smooth(part, 0.76, 1)) * 74;
    const done = i < 0 || (i === 0 && part > 0.4);
    poly(g, '#f2ecd8', x - 28, 146, x + 28, 146, x + 18, 168, x - 18, 168);
    dot(g, '#d8ceb4', x, 146, 28, 5);
    if (done) {
      dot(g, '#f0b83c', x, 146, 24, 3.8);
      for (const d of [-12, 2, 13]) dot(g, d > 0 ? '#e0702c' : '#6a9a3c', x + d, 146, 3, 1.4);
    }
    line(g, i % 2 ? '#c04a44' : '#2f7f86', 1.6, x - 23, 156, x + 23, 156);
    if (done) steam(g, x, 140, 0.45, t + i);
  }
  const word = [L('FUOCO', 'LOW', '¡FUEGO'), L('LENTO!', 'HEAT!', 'LENTO!')];
  if (s > 0.5) P.outlined(g, '#fff0b8', word[0]!, 206, 44, 32, 'center', '#7a3420');
  if (s > 1)
    P.outlined(
      g,
      '#fff0b8',
      word[1]!,
      206,
      80,
      32 + 8 * Math.exp(-(s - 1) * 6),
      'center',
      '#7a3420',
    );
};

/** la sfida: due strisce, e una delle due non ha tempo */
const duel: Shot = (g, s, _k, t) => {
  const strip = (y: number, h: number, c: Girl, bg: string, dir: number, x: number, f: Face) => {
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
    girl(g, x, y + h / 2 - 14, 4.2, c, f, t);
    g.restore();
    box(g, '#f6ecd4', 0, y - 2, W, 3);
    box(g, '#f6ecd4', 0, y + h - 1, W, 3);
  };
  if (s < 3.4) {
    box(g, '#1c161c', 0, 0, W, H);
    const inn = 1 - smooth(s, 0, 0.3);
    strip(14, 64, ILINCA, '#c87848', 1, 144 - inn * 300 + s * 3, {
      eyes: 'fierce',
      mouth: 'line',
      wind: 0.5,
    });
    if (s > 1.2)
      strip(88, 64, ZAMA, '#3f9a98', -1, 144 + (1 - smooth(s, 1.2, 1.5)) * 300 - s * 3, {
        eyes: wrap(s, 0.9) < 0.12 ? 'shut' : 'open',
        mouth: 'line',
        look: -0.8,
      });
    return subtitle(
      g,
      L(
        'Zamă! Ti sfido a duello!',
        'Zamă! I challenge you to a duel!',
        '¡Zamă! ¡Te reto a un duelo!',
      ),
    );
  }
  const q = s - 3.4;
  blue(g, 112, s * 6);
  navi(g, 112, t);
  box(g, '#8c8478', 0, 128, W, 64);
  girl(
    g,
    206,
    86,
    1.2,
    ILINCA,
    { eyes: q > 1.8 ? 'dizzy' : 'open', mouth: q > 1.8 ? 'wobble' : 'open', look: -0.8 },
    t,
  );
  girl(
    g,
    84,
    84,
    1.35,
    ZAMA,
    { eyes: 'happy', mouth: 'smile', talk: q < 2.4 ? talkOf(t) : 0, ladle: true },
    t,
  );
  // il bigliettino della fila
  at(g, 148, 112 - smooth(q, 0.2, 0.6) * 6, 1, 1, -0.12, () => {
    bar(g, '#f6f0dc', -17, -15, 34, 30);
    bar(g, '#c04a44', -17, -15, 34, 6);
    P.text(g, '#2e2028', '42', 0, 10, 18, 'center', 30);
  });
  dot(g, SKIN, 134, 124, 6, 5);
  subtitle(
    g,
    q < 2.2
      ? L(
          'Numero 42. Si mette in fila.',
          'Number 42. Join the queue.',
          'Número 42. Póngase a la cola.',
        )
      : L('...C’è anche la panna?', '...Is there sour cream?', '...¿Hay nata agria?'),
  );
};

const joy: Shot = (g, s, _k, t) => {
  rays(g, '#e0a848', '#ecc068', 144, 150, t * 0.15);
  for (let i = 0; i < 26; i++)
    box(
      g,
      ['#f6ecd4', '#c8505a', '#2f7f86', '#6a9a3c'][i % 4]!,
      chance(i) * W + sin(t * 2 + i) * 8,
      wrap(chance(i + 9) * H + t * 34, H),
      4,
      3,
    );
  const late = s > 3.6;
  const hop = (i: number) => (late ? 0 : abs(sin(t * 6 + i * 0.8)) * 9);
  const glad: Face = { eyes: 'happy', mouth: 'open', talk: 0.8, wind: 0.2 };
  girl(g, 52, 90 - hop(0), 1.08, CATINCA, glad, t, late ? 0 : sin(t * 6) * 0.06);
  girl(
    g,
    238,
    90 - hop(1),
    1.08,
    FROSINA,
    late ? { eyes: 'open', mouth: 'open', talk: talkOf(t), look: -0.8 } : glad,
    t,
  );
  girl(
    g,
    144,
    88 - hop(2),
    1.4,
    ZAMA,
    late ? { eyes: 'open', mouth: 'wobble', look: 0.8, sweat: true } : { ...glad, ladle: true },
    t,
  );
  savings(g, 196, 146 - hop(1), 1.15, late ? 0 : sin(t * 9) * 0.12, true);
  subtitle(
    g,
    late
      ? L('Capitana... e la guerra?', 'Captain... what about the war?', 'Capitana... ¿y la guerra?')
      : L('340 lei! E il bottone!', '340 lei! And the button!', '¡340 lei! ¡Y el botón!'),
  );
};

/** la fine: il carro parcheggiato alla fermata, con le lucine e i tavolini */
const evening: Shot = (g, s, _k, t) => {
  P.bands(g, 0, 134, '#3c4468', '#6a5a80', '#b07c84', '#e0a078');
  for (let i = 0; i < 14; i++) dot(g, '#f6ecd4', chance(i) * W, chance(i + 3) * 50, 0.9);
  navi(g, 118, t, true);
  box(g, '#5c5666', 0, 134, W, 60);
  bow(g, '#2c2838', 1, 0, 40, 144, 86, W, 34);
  for (let i = 1; i < 14; i++) {
    const k = i / 14;
    const y = (1 - k) * (1 - k) * 40 + 2 * k * (1 - k) * 86 + k * k * 34;
    dot(
      g,
      ['#f6d27a', '#f09a5a', '#8ad0c0'][i % 3]!,
      k * W,
      y + 4,
      2.6 + chance(floor(t * 3) + i) * 0.7,
    );
  }
  steam(g, 104, 92, 1, t);
  tank(g, 108, 162, 1.02, POT, 0);
  aboard(
    g,
    138,
    72,
    104,
    0.46,
    ZAMA,
    { eyes: s % 4 < 0.2 ? 'shut' : 'happy', mouth: 'smile', ladle: s < 3 },
    t,
  );
  for (const x of [204, 254]) {
    line(g, '#3a3444', 2, x, 176, x, 156);
    poly(g, '#e8e0cc', x - 19, 153, x + 19, 153, x + 17, 159, x - 17, 159);
    dot(g, '#f0b83c', x, 151, 6, 2);
  }
  // Ilinca al secondo piatto
  aboard(g, 153, 229, 124, 0.42, ILINCA, { eyes: 'happy', mouth: 'open', talk: talkOf(t) }, t);
  if (s < 5)
    return subtitle(
      g,
      s < 1.2
        ? ''
        : L(
            'La guerra? Riapre domani, alle nove.',
            'The war? It reopens tomorrow, at nine.',
            '¿La guerra? Reabre mañana, a las nueve.',
          ),
    );
  const shut = smooth(s, 5, 5.5);
  box(g, '#1c161c', 0, 0, W, (H / 2) * shut - 22);
  box(g, '#1c161c', 0, H - (H / 2) * shut + 22, W, H);
  if (s > 5.4) P.outlined(g, '#f6e6b0', 'POFTĂ BUNĂ!', W / 2, 106, 28, 'center', '#1f5a5e');
};

export const POSTER = { w: 208, h: 296 };
/** la locandina della capitana, nuova di stampa: chi la appende la rovina (garage/decor/poster.ts) */
export const poster = (g: Pen) => {
  const { w, h } = POSTER;
  rays(g, '#d8963e', '#e8b45a', w / 2, 120, 0.1);
  box(g, '#d8963e', 0, H, w, h - H);
  dot(g, '#f6e2b0', w / 2, 112, 84);
  girl(
    g,
    w / 2,
    92,
    1.6,
    ZAMA,
    { mouth: 'smile', eyes: 'open', look: 0.3, wind: 0.2, ladle: true },
    1.4,
  );
  box(g, '#1f5a5e', 0, 226, w, h - 226);
  at(g, 8, 190, 0.7, 0.7, 0, () => title(g, 9));
  P.text(g, '#f0dca8', 'NAVI · 1996', w / 2, 290, 9, 'center');
};

export const tankGirls: Show = reel(
  [11, opening],
  [6.6, counting],
  [6.8, ride],
  [9.4, inside],
  [6.6, queue],
  [5.4, serving],
  [7.6, duel],
  [6.4, joy],
  [7.6, evening],
);
