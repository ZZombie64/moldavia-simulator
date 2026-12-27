import { L } from '@game/shared';
import { bust, man, type Kit, type Look } from './people';
import * as P from './pen';
import {
  abs,
  at,
  bar,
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
  TAU,
  W,
  wrap,
} from './pen';
import type { Pen, Shot, Show } from './pen';

// Gran premio «del Codru» 1996: partenza, camera a bordo, duello, box, testacoda, bandiera a scacchi e podio.

interface Team {
  code: string;
  driver: string;
  body: string;
  trim: string;
  helmet: string;
  sponsor: string;
}
const [VIE, OST, PEL, CRA, OKU]: Team[] = [
  {
    code: 'VIE',
    driver: 'I. VIERU',
    body: '#2f6e46',
    trim: '#e0d6b4',
    helmet: '#d9b832',
    sponsor: 'MURĂTURI',
  },
  {
    code: 'OST',
    driver: 'K. OSTERMANN',
    body: '#c9ccd0',
    trim: '#2c4a86',
    helmet: '#c23a2c',
    sponsor: 'BLITZ',
  },
  {
    code: 'PEL',
    driver: 'F. PELLIZZA',
    body: '#b4281f',
    trim: '#e8e2d0',
    helmet: '#e8e2d0',
    sponsor: 'RUBINO',
  },
  {
    code: 'CRA',
    driver: 'J. McCRANE',
    body: '#d87a28',
    trim: '#26282e',
    helmet: '#3a6aa0',
    sponsor: 'OLDOIL',
  },
  {
    code: 'OKU',
    driver: 'T. OKUDERA',
    body: '#5a4688',
    trim: '#e6c84a',
    helmet: '#f0ead8',
    sponsor: 'KUMO',
  },
] as [Team, Team, Team, Team, Team];
const ADS = ['ULEI 5W', 'VIN DE CODRU', 'BLITZ', 'KVAS', 'OLDOIL', 'ANVELOPE UZATE'];
const PAPER = ['#d8cfb2', '#8a2c34', '#d6b23c', '#31597e'];
const INK = ['#7a2430', '#ecdfc0', '#23262c', '#ecdfc0'];
const TYRE = '#1c1c1f';

/** una ruota di fianco, che gira */
const wheel = (g: Pen, x: number, y: number, r: number, turn: number) => {
  dot(g, TYRE, x, y, r);
  dot(g, '#34343a', x, y, r * 0.78);
  dot(g, '#a8a69c', x, y, r * 0.52);
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * TAU) / 3;
    line(
      g,
      '#54545a',
      r * 0.14,
      x - cos(a) * r * 0.45,
      y - sin(a) * r * 0.45,
      x + cos(a) * r * 0.45,
      y + sin(a) * r * 0.45,
    );
  }
};
/** la monoposto di fianco, muso a destra: 100 di lunghezza, le ruote toccano y = 0 */
const racer = (g: Pen, x: number, y: number, s: number, c: Team, turn: number, wheels = true) =>
  at(g, x, y, s, s, 0, () => {
    poly(g, '#00000048', -48, 1, 50, 1, 46, -3, -44, -3);
    // ala dietro
    poly(g, c.trim, -50, -26, -36, -25, -36, -21, -50, -20);
    poly(g, c.body, -49, -27, -39, -27, -41, -9, -47, -9);
    // fondo, scocca e muso alto
    poly(g, '#2a2a2e', -40, -4.5, 24, -4.5, 24, -2.5, -40, -2.5);
    poly(
      g,
      c.body,
      -41,
      -10,
      -31,
      -15,
      -16,
      -23,
      -11,
      -23.5,
      -8,
      -15,
      2,
      -14,
      14,
      -15,
      34,
      -11,
      48,
      -7.5,
      48,
      -6,
      24,
      -7,
      18,
      -4,
      -38,
      -4,
    );
    poly(g, '#00000026', -41, -8, 20, -7, 18, -4, -38, -4);
    // pancia laterale con la presa d'aria
    poly(g, c.trim, -24, -11.5, -2, -12.5, 5, -10, 5, -5, -26, -5);
    poly(g, '#1c1c20', 3, -12, 6, -10, 6, -5.5, 3, -5);
    // abitacolo, casco, presa sopra la testa
    poly(g, '#1a1a1e', -8, -16, 8, -15.2, 6, -13, -8, -13);
    dot(g, c.helmet, -2.5, -17.4, 4.3, 4);
    poly(g, '#20242c', -1, -19, 2.1, -18, 1.8, -16, -1, -16.4);
    dot(g, '#16161a', -10.5, -22, 1.4, 2);
    // ala davanti
    poly(g, c.trim, 38, -5.5, 53, -4.5, 53, -2.4, 38, -2.4);
    bar(g, c.body, 51, -8, 2.6, 6);
    line(g, '#2c2c30', 0.9, 14, -9, 32, -8);
    line(g, '#2c2c30', 0.9, 14, -6, 32, -7);
    P.text(g, c.body === '#c9ccd0' ? '#f0ead8' : c.body, c.sponsor, -11, -6.8, 5.4, 'center', 24);
    if (wheels) {
      wheel(g, -33, -8.6, 8.6, turn);
      wheel(g, 33, -7.8, 7.8, turn);
    }
  });
/** da davanti, larga 40 di carreggiata, y = 0 a terra */
const racerFront = (g: Pen, x: number, y: number, s: number, c: Team, steer = 0) =>
  at(g, x, y, s, s, 0, () => {
    poly(g, '#00000050', -24, 0.8, 24, 0.8, 21, -3, -21, -3);
    bar(g, c.trim, -15, -23, 30, 4);
    bar(g, c.body, -16.5, -24, 2.4, 12);
    bar(g, c.body, 14.1, -24, 2.4, 12);
    for (const e of [-1, 1]) bar(g, '#151518', e * 18 - 5, -15, 10, 15);
    poly(g, c.body, -13, -12, -5, -14, 5, -14, 13, -12, 14, -4, -14, -4);
    for (const e of [-1, 1])
      poly(g, '#141418', e * 6, -11.5, e * 12, -10.8, e * 12.6, -5, e * 6, -5);
    poly(g, c.body, -3.4, -23, 3.4, -23, 5.4, -14, -5.4, -14);
    dot(g, '#141418', 0, -21, 2.2, 1.6);
    dot(g, c.helmet, 0, -16.2, 3.9, 3.9);
    bar(g, '#20242c', -3.2, -17, 6.4, 2.6);
    poly(g, c.body, -4.6, -14.4, 4.6, -14.4, 2.7, -4, -2.7, -4);
    poly(g, c.trim, -1.4, -13, 1.4, -13, 0.8, -4.4, -0.8, -4.4);
    for (const e of [-1, 1]) {
      line(g, '#3a3a40', 0.8, e * 3, -8, e * 14, -7);
      at(g, e * 18, -6.8, 1, 1, 0, () => {
        const w = 8 + abs(steer) * 1.5;
        bar(g, TYRE, -w / 2 + steer, -7, w, 14);
        for (const l of [-0.28, 0, 0.28]) bar(g, '#34343a', w * l + steer - 0.4, -6.6, 0.8, 13);
      });
    }
    bar(g, c.trim, -20, -3.4, 40, 2);
    bar(g, c.body, -21, -6, 2, 5);
    bar(g, c.body, 19, -6, 2, 5);
  });
/** da dietro */
const racerBack = (g: Pen, x: number, y: number, s: number, c: Team, t: number) =>
  at(g, x, y, s, s, 0, () => {
    poly(g, '#00000050', -24, 0.8, 24, 0.8, 21, -3, -21, -3);
    poly(g, c.body, -3.6, -24, 3.6, -24, 8, -14, 15, -11, 15, -4, -15, -4, -15, -11, -8, -14);
    poly(g, '#1c1c20', -9, -10, 9, -10, 11, -2, -11, -2);
    for (const e of [-1, 1]) bar(g, TYRE, e * 17.5 - 5.5, -16, 11, 16);
    for (const e of [-1, 1])
      for (const l of [-3, 0, 3]) bar(g, '#333338', e * 17.5 + l - 0.5, -15.5, 1, 15);
    bar(g, c.trim, -15, -27, 30, 6);
    P.text(g, c.body, c.sponsor, 0, -22.3, 5, 'center', 26);
    bar(g, c.body, -16.8, -28, 2.4, 15);
    bar(g, c.body, 14.4, -28, 2.4, 15);
    if (t % 0.5 < 0.3) bar(g, '#d83a28', -1.4, -9, 2.8, 2.8);
  });
/** dall'alto, muso a destra, 100 di lunghezza */
const racerTop = (g: Pen, x: number, y: number, s: number, c: Team, turn: number) =>
  at(g, x, y, s, s, turn, () => {
    for (const [a, b, w, h] of [
      [-42, -23, 17, 11],
      [-42, 12, 17, 11],
      [24, -22, 16, 9],
      [24, 13, 16, 9],
    ] as const)
      bar(g, TYRE, a, b, w, h);
    line(g, '#3a3a40', 1.4, 31, -16, 31, 16);
    bar(g, c.trim, 42, -19, 9, 38);
    bar(g, c.trim, -52, -14, 10, 28);
    poly(
      g,
      c.body,
      -44,
      -6,
      -28,
      -13,
      2,
      -14,
      12,
      -6,
      50,
      -3,
      50,
      3,
      12,
      6,
      2,
      14,
      -28,
      13,
      -44,
      6,
    );
    poly(g, c.trim, -26, -11, -2, -12, 4, -7, -20, -4);
    poly(g, c.trim, -26, 11, -2, 12, 4, 7, -20, 4);
    dot(g, '#17171a', 2, 0, 9, 5);
    dot(g, c.helmet, 0, 0, 4.6);
    poly(g, '#17171a', -8, -2.5, -5, 0, -8, 2.5);
  });

const sky = (g: Pen, y: number) => P.bands(g, 0, y, '#8fa3ae', '#a0aeb0', '#b4b8ac', '#c6c0a6');
/** colline del Codru e pioppi, che scorrono */
const hills = (g: Pen, y: number, scroll: number) => {
  g.fillStyle = '#7d8d6a';
  g.beginPath();
  g.moveTo(0, y);
  for (let x = 0; x <= W; x += 12)
    g.lineTo(x, y - 16 - sin((x + scroll) * 0.021) * 9 - sin((x + scroll) * 0.053) * 4);
  g.lineTo(W, y);
  g.fill();
  for (let i = floor(scroll / 19); i * 19 - scroll < W + 10; i++) {
    const h = 9 + chance(i) * 9;
    if (chance(i + 50) > 0.35) dot(g, '#4f6343', i * 19 - scroll, y - h * 0.8, 3, h);
  }
};
const adBoard = (g: Pen, i: number, x: number, y: number, w: number, h: number) => {
  const k = wrap(i, 4);
  box(g, PAPER[k]!, x, y, w - 2, h);
  P.text(g, INK[k]!, P.pickOf(ADS, i), x + w / 2 - 1, y + h * 0.78, h * 0.72, 'center', w - 10);
};

/** la classifica a sinistra e i giri */
const ladder = (g: Pen, order: Team[], lap: number, fresh = -1, t = 0) => {
  box(g, '#14161cdc', 8, 8, 58, 16);
  P.text(g, '#efe9d6', `TUR ${lap}/44`, 37, 20, 10.5, 'center', 52);
  order.forEach((c, i) => {
    const y = 25 + i * 15;
    box(g, i === fresh && t % 0.6 < 0.35 ? '#d8b83ce0' : '#14161ccc', 8, y, 47, 14);
    P.text(g, i === fresh && t % 0.6 < 0.35 ? '#17181c' : '#e8cf52', `${i + 1}`, 12, y + 11, 10.5);
    box(g, c.body, 21, y + 2, 4, 10);
    P.text(g, i === fresh && t % 0.6 < 0.35 ? '#17181c' : '#efe9d6', c.code, 28, y + 11, 10.5);
  });
};
const strip = (g: Pen, c: Team | null, big: string, small: string, s: number) => {
  const w = 214 * smooth(s * 2);
  box(g, '#14161ce8', 62, 155, w, 29);
  box(g, c ? c.body : '#d8b83c', 62, 155, 5, 29);
  if (w < 190) return;
  P.text(g, '#f2ecd8', big, 73, 168, 12.5, 'left', 197);
  P.text(g, '#d6c888', small, 73, 179.5, 10, 'left', 197);
};

const [START_ORDER, LATER, LAST] = [
  [OST, PEL, VIE, CRA, OKU],
  [OST, VIE, PEL, CRA, OKU],
  [VIE, OST, PEL, OKU, CRA],
] as [Team[], Team[], Team[]];

/** griglia di partenza vista da davanti: cinque luci, poi via */
const grid: Shot = (g, s, _k, t) => {
  const GO = 5.4;
  const run = Math.max(0, s - GO);
  sky(g, 78);
  hills(g, 80, 40);
  box(g, '#6c7a4c', 0, 78, W, H);
  // tribuna a sinistra, box a destra
  poly(g, '#8a8478', 0, 30, 92, 66, 92, 80, 0, 100);
  for (let i = 0; i < 90; i++) {
    const k = chance(i) ** 0.7;
    const x = 90 * (1 - k);
    box(
      g,
      P.pickOf(['#c9b99a', '#7a3630', '#3f5266', '#d8c25a', '#4c4a46'], floor(chance(i + 9) * 5)),
      x,
      mix(mix(98, 80, x / 92), mix(34, 67, x / 92), chance(i + 3)) -
        (s > GO ? abs(sin(t * 9 + i)) * 2 : 0),
      1.5 + k * 2,
      2 + k * 2,
    );
  }
  poly(g, '#b4ae9c', W, 40, 206, 68, 206, 81, W, 104);
  for (let i = 0; i < 4; i++)
    poly(
      g,
      '#4a4c50',
      210 + i * i * 6 + i * 9,
      73 + i * 0.4,
      217 + i * i * 8 + i * 10,
      72.6 - i * 0.3,
      217 + i * i * 8 + i * 10,
      83 + i * 5,
      210 + i * i * 6 + i * 9,
      82 + i * 3.6,
    );
  poly(g, '#6d6c6a', 126, 78, 162, 78, 330, H, -42, H);
  for (const e of [-1, 1])
    poly(g, '#d8d2c0', 144 + e * 18, 78, 144 + e * 18.6, 78, 144 + e * 180, H, 144 + e * 172, H);
  // le file: chi è dietro è più lontano; al via sfilano ai lati della telecamera
  const slots: [Team, number, number][] = [
    [OKU!, 15, -1],
    [CRA!, 11.5, 1],
    [VIE!, 8.4, -1],
    [PEL!, 6, 1],
    [OST!, 4.1, -1],
  ];
  for (const [c, z0, side] of slots) {
    const z = z0 - run * run * 1.9;
    if (z < 0.75) continue;
    const y = 78 + 440 / (z + 0.6);
    const px = 290 / (z + 0.6) / 26;
    const spread = c === VIE ? 34 - run * 8 : 34;
    for (const l of [-24, 24])
      box(g, '#d8d2c0', 144 + (side * spread + l) * px * 0.9, y - 6 * px, px * 2, px * 7);
    racerFront(
      g,
      144 + side * spread * px * 0.9 + sin(t * 40 + z0) * 0.3,
      y,
      px,
      c,
      run ? sin(run * 6 + z0) * 0.7 : 0,
    );
    if (run)
      for (let i = 0; i < 3; i++)
        dot(
          g,
          '#c8c6be3c',
          144 + side * spread * px + (i - 1) * 16 * px,
          y - 8 * px,
          11 * px * min1(run),
          7 * px * min1(run),
        );
  }
  // il portale coi semafori
  box(g, '#3a3c42', 60, 6, 6, 80);
  box(g, '#3a3c42', 222, 6, 6, 80);
  box(g, '#2c2e34', 60, 6, 168, 34);
  P.text(g, '#e0d6b4', 'MARELE PREMIU AL CODRULUI ’96', 144, 15.5, 8.5, 'center', 158);
  const lit = s > GO ? 0 : floor(s - 0.2);
  for (let i = 0; i < 5; i++) {
    box(g, '#121216', 79 + i * 27, 18, 22, 20);
    dot(g, i < lit ? '#7a1a14' : '#2c1816', 90 + i * 27, 28, 8.5);
    if (i < lit) dot(g, '#f0523c', 90 + i * 27, 28, 6.5);
  }
  if (s > GO && s < GO + 1.6) P.outlined(g, '#e8d24a', L('VIA!', 'GO!', '¡YA!'), 144, 74, 30);
};
const min1 = (v: number) => Math.min(1, v);

/** a bordo: la strada è una curva fatta di fette, come nei giochi a gettoni */
const onboard: Shot = (g, s, _k, t) => {
  const HOR = 74;
  const curve = sin(s * 0.62) * 0.9 + sin(s * 1.31 + 1) * 0.55;
  const v = 1 - 0.32 * abs(curve);
  sky(g, HOR);
  hills(g, HOR + 1, s * 9 + 60 - cos(s * 0.62) * 130);
  const go = s * 34;
  /** centro della strada a distanza z (vicino: sotto di noi) */
  const [lane] = [mix(0.2, -0.34, smooth(s, 7, 9.5)) + smooth(s, 12, 14.5) * 0.45];
  const mid = (d: number) => 144 + curve * 210 * d * d - lane * 250 * (1 - d);
  for (let y = HOR; y < H; y += 2) {
    const d = 1 - (y - HOR) / (H - HOR);
    const z = 26 / (y - HOR + 1.6);
    const half = (y - HOR + 1.5) * 1.75;
    const x = mid(d);
    const odd = wrap(floor(z * 1.4 + go * 0.36), 2);
    box(g, wrap(floor(z * 0.6 + go * 0.15), 2) ? '#748450' : '#6b7b4a', 0, y, W, 2);
    box(g, odd ? '#c8483a' : '#ddd6c4', x - half * 1.13, y, half * 2.26, 2);
    box(g, '#66666a', x - half, y, half * 2, 2);
    box(g, '#5c5c61', x - curve * half * 0.55 - half * 0.2, y, half * 0.4, 2);
    if (odd) box(g, '#d8d2c0', x - half * 0.97, y, half * 0.05, 2);
    if (odd) box(g, '#d8d2c0', x + half * 0.92, y, half * 0.05, 2);
  }
  // cartelloni e gente ai lati, che arrivano addosso
  for (let i = 6; i >= 0; i--) {
    const z = i + 1 - wrap(go * 0.05, 1);
    const n = i + floor(go * 0.05);
    if (z < 0.35) continue;
    const y = HOR + 26 / z;
    const [x, half] = [mid(1 - (y - HOR) / (H - HOR)), (26 / z) * 1.75];
    const side = n % 2 ? 1 : -1;
    const w = 74 / z;
    adBoard(g, n, side > 0 ? x + half * 1.45 : x - half * 1.45 - w, y - 26 / z, w, 19 / z);
  }
  // davanti c'è Pellizza: lo si riprende, lo si affianca, è dietro
  const gap = mix(3.4, 0.42, smooth(s, 1, 11));
  if (s < 11.6) {
    const y = HOR + 26 / gap;
    racerBack(
      g,
      mid(1 - (y - HOR) / (H - HOR)) +
        (26 / gap) * mix(-0.1, 0.72, smooth(s, 5, 9)) +
        smooth(s, 9.8, 11.6) * 130,
      y,
      1.05 / gap,
      PEL!,
      t,
    );
  }
  // la nostra macchina: muso, ruote che sterzano, volante e guanti
  const shake = sin(t * 47) * 0.7;
  const steer = clamp(curve * 0.36 + sin(t * 5) * 0.03, -0.5, 0.5);
  const c = VIE!;
  at(g, 144, H + shake, 1, 1, 0, () => {
    for (const e of [-1, 1]) {
      line(g, '#2a2a2e', 3, e * 20, -40, e * 92, -44);
      line(g, '#2a2a2e', 2.4, e * 20, -30, e * 92, -36);
      at(g, e * 106, -46, 1, 1, steer * 0.16, () => {
        const w = 30 + abs(steer) * 9;
        g.fillStyle = TYRE;
        g.beginPath();
        g.roundRect(-w / 2, -26, w, 56, 7);
        g.fill();
        for (let i = 0; i < 4; i++)
          bar(g, '#3a3a40', -w / 2 + 2, -24 + wrap(i * 13 + s * 90, 52), w - 4, 2);
        for (const l of [-0.25, 0, 0.25]) bar(g, '#111114', w * l - 1, -26, 2, 54);
      });
    }
    poly(g, c.body, -8, -66, 8, -66, 30, 0, -30, 0);
    poly(g, c.trim, -2, -66, 2, -66, 7, 0, -7, 0);
    poly(g, '#00000030', 8, -66, 30, 0, 18, 0, 3, -66);
    bar(g, c.trim, -44, -70, 88, 5);
    line(g, '#1c1c20', 2, 0, -56, 0, -66);
    // il bordo dell'abitacolo
    poly(g, '#1a1c20', -70, 0, -52, -27, 52, -27, 70, 0);
    poly(g, c.body, -74, 0, -55, -30, -48, -27, -62, 0);
    poly(g, c.body, 74, 0, 55, -30, 48, -27, 62, 0);
  });
  at(g, 144, 178 + shake, 1, 1, steer, () => {
    g.strokeStyle = '#26262c';
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(0, 0, 31, 22, 0, 0, TAU);
    g.stroke();
    poly(g, '#33353c', -27, -7, 27, -7, 20, 11, -20, 11);
    bar(g, '#0f1a14', -11, -5, 22, 8);
    P.text(g, '#7fe08c', `${floor(mix(118, 291, v))}`, 0, 2, 8, 'center', 20);
    for (const e of [-1, 1]) {
      dot(g, '#c83a2c', e * 16, -2, 1.6);
      dot(g, '#e0d6b4', e * 31, -1, 8, 10, e * 0.3);
      for (let i = 0; i < 3; i++) line(g, '#8c8468', 1, e * 27, -5 + i * 4, e * 36, -6 + i * 4.4);
      line(g, c.body, 12, e * 37, 9, e * 56, 34);
    }
  });
  // il fumetto del giri motore
  box(g, '#14161cdc', 214, 9, 66, 30);
  P.text(g, '#efe9d6', `${floor(mix(118, 291, v))} km/h`, 274, 22, 11.5, 'right', 56);
  for (let i = 0; i < 10; i++)
    box(
      g,
      i < v * 9.5 + sin(t * 9) ? (i > 7 ? '#d8402c' : '#d8b83c') : '#3a3c42',
      220 + i * 5.4,
      27,
      4,
      7,
    );
  ladder(g, s < 11.6 ? START_ORDER : LATER, 41, s > 11.6 && s < 15 ? 1 : -1, s);
  if (s < 3.4) P.text(g, '#efe9d6', 'CAMERA: VIERU', 274, 50, 9.5, 'right');
};

/** da bordo pista: la telecamera corre con loro, lo sfondo scappa */
const duel: Shot = (g, s, _k, t) => {
  const go = s * 420;
  sky(g, 84);
  hills(g, 84, s * 40);
  for (let i = floor((go * 0.55) / 108) - 1; i * 108 - go * 0.55 < W; i++)
    adBoard(g, i, i * 108 - go * 0.55, 83, 108, 22);
  box(g, '#74844f', 0, 105, W, 14);
  for (let i = 0; i < 12; i++)
    box(g, i % 2 ? '#c8483a' : '#ddd6c4', wrap(i * 27 - go, 324) - 27, 119, 27, 6);
  box(g, '#68686c', 0, 125, W, 67);
  for (let i = 0; i < 26; i++)
    box(
      g,
      '#5c5c61',
      wrap(chance(i) * 400 - go * (1 + chance(i + 4)), 400) - 60,
      127 + chance(i + 8) * 62,
      60,
      1,
    );
  const pass = smooth(s, 2.2, 6.4);
  racer(g, mix(196, 78, pass), 137, 1.05, OST!, go * 0.1);
  racer(g, mix(70, 214, pass) + sin(s * 3) * 3, 152 + sin(t * 31) * 0.5, 1.45, VIE!, go * 0.08);
  for (let i = 0; i < 9; i++)
    line(
      g,
      '#e8e4d455',
      1,
      wrap(chance(i + 20) * 400 - go * 2.4, 420) - 60,
      20 + chance(i) * 150,
      wrap(chance(i + 20) * 400 - go * 2.4, 420) - 20,
      20 + chance(i) * 150,
    );
  ladder(g, s < 5 ? LATER : LAST.slice(0, 3).concat(CRA!, OKU!), 42, s > 5 ? 0 : -1, s);
  if (s > 5)
    strip(
      g,
      VIE!,
      L('VIERU PASSA IN TESTA', 'VIERU TAKES THE LEAD', 'VIERU SE PONE PRIMERO'),
      L(
        'Motore preso da un trattore. Trainava aratri',
        'Engine from a tractor. It used to pull ploughs',
        'Motor de tractor. Antes tiraba de arados',
      ),
      s - 5,
    );
};

const CREW: Kit = {
  shirt: '#2f6e46',
  shorts: '#2f6e46',
  socks: '#2f6e46',
  hair: '#e0d6b4',
  long: true,
};
const pits: Shot = (g, s, _k, t) => {
  const inn = smooth(s, 0, 1.1);
  const out = smooth(s, 7.4, 8.4);
  box(g, '#9a968a', 0, 0, W, 116);
  for (let i = 0; i < 3; i++) {
    box(g, '#34363c', 14 + i * 94, 28, 76, 68);
    box(g, '#e0ddd022', 14 + i * 94, 28, 76, 6);
    box(g, '#6a5a40', 22 + i * 94, 62, 26, 34);
    box(g, '#8a3a2c', 56 + i * 94, 72, 24, 24);
    for (let j = 0; j < 3; j++) box(g, '#c8b88c', 25 + i * 94, 67 + j * 9, 20, 2);
  }
  box(g, '#2f6e46', 0, 6, W, 18);
  P.text(g, '#e0d6b4', 'SCUDERIA CODRU · MURĂTURI · KVAS', W / 2, 19.5, 12, 'center');
  box(g, '#7a7a7c', 0, 96, W, 100);
  box(g, '#d8b83c', 0, 104, W, 3);
  g.save();
  g.translate(0, -22);
  const x = mix(-150, 150, inn) + out * out * 330;
  const parked = inn >= 1 && out <= 0;
  const up = parked && s > 1.4 && s < 6.6 ? 4 : 0;
  // il bocchettone: qui la benzina arriva con la tanica e l'imbuto
  if (parked) {
    man(g, 104, 160, 74, CREW, 'stand', 0, 1);
    line(g, '#2f6e46', 7, 104, 105, 118, 112);
    poly(g, '#b4442c', 112, 98, 130, 104, 124, 122, 106, 116);
    line(g, '#d8c890', 3, 129, 106, 136, 122 + sin(t * 14));
    poly(g, '#a8a69c', 129, 121, 144, 121, 139, 131, 134, 131);
  }
  racer(g, x, 170 - up, 1.72, VIE!, inn < 1 ? s * 20 : 0, !up);
  if (up) {
    const step = clamp((s - 1.6) / 4.8);
    // ruota vecchia via, ruota nuova su; quella dietro è di una Žiguli
    const shift = sin(step * PI) * 34;
    for (const [px, d] of [
      [62, 1],
      [238, -1],
    ] as const) {
      man(g, px - d * shift * 0.4, 187, 62, CREW, 'stand', 0, d);
      line(g, '#2f6e46', 6, px + d * 2, 142, px + d * 16, 152);
      line(g, '#c8b13a', 5, px + d * 14, 152, px + d * 27, 155 + sin(t * 50));
    }
    for (const [wx, r] of [
      [-33, 14.8],
      [33, 13.4],
    ] as const) {
      const px = x + wx * 1.72;
      if (step > 0.5 && wx < 0) {
        dot(g, TYRE, px - shift, 159, 11.5);
        dot(g, '#c8c6bc', px - shift, 159, 7.5);
        dot(g, '#8a887e', px - shift, 159, 2.6);
      } else wheel(g, px + Math.sign(wx) * shift, 170 - r, r, step * 9);
    }
  }
  // quello col lecca-lecca
  man(g, 262, 176, 80, { ...CREW, hair: '#d9b832' }, 'stand', 0, -1);
  if (!out) {
    line(g, '#d8d2c0', 2.5, 252, 128, 226, 118);
    dot(g, s > 6.8 ? '#3a8a4c' : '#b8372c', 222, 116, 12);
    P.text(g, '#f0ead8', s > 6.8 ? 'GO' : 'STOP', 222, 119.5, 8.5, 'center', 21);
  }
  g.restore();
  const clock = clamp(s - 1.1, 0, 6.3);
  box(g, '#14161ce0', 208, 32, 70, 24);
  P.text(g, clock > 5 ? '#e0523c' : '#e8cf52', `${clock.toFixed(1)}″`, 270, 51, 18, 'right', 56);
  if (s > 3)
    strip(
      g,
      VIE!,
      L('Finite le gomme di scorta', 'Out of spare tyres', 'Sin neumáticos de repuesto'),
      L(
        'Una arriva dalla Žiguli del capotecnico',
        'One is off the chief mechanic’s Zhiguli',
        'Uno sale del Zhiguli del jefe de mecánicos',
      ),
      s - 3,
    );
};

/** il testacoda di McCrane, ripreso dall'elicottero */
const spin: Shot = (g, s, _k, t) => {
  box(g, '#73834f', 0, 0, W, H);
  for (let i = 0; i < 9; i++) box(g, '#6a7a49', i * 40 - 20 + s * 2, 0, 18, H);
  const [cx, cy] = [40, 236 - s * 3];
  const ring = (c: string, r: number, w: number) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    g.arc(cx, cy, r, -PI * 0.75, 0.1);
    g.stroke();
  };
  ring('#b8a878', 214, 46);
  ring('#ddd6c4', 187, 9);
  g.setLineDash([12, 12]);
  ring('#c8483a', 187, 9);
  g.setLineDash([]);
  ring('#69696d', 148, 72);
  ring('#5e5e63', 140, 14);
  ring('#ddd6c4', 110, 2);
  // gomme impilate all'esterno
  for (let i = 0; i < 17; i++) {
    const a = -PI * 0.62 + i * 0.075;
    dot(g, i % 3 ? '#26262a' : '#d8d2c0', cx + cos(a) * 246, cy + sin(a) * 246, 6);
  }
  const along = (a: number, r: number) => [cx + cos(a) * r, cy + sin(a) * r] as const;
  const crash = smooth(s, 1.6, 4.6);
  const a = s < 1.6 ? mix(-2.35, -1.45, s / 1.6) : mix(-1.45, -0.86, 1 - (1 - crash) ** 1.6);
  const r = 146 + crash * 76;
  const turn = a + PI / 2 + crash * TAU * 1.7;
  // le strisce nere, poi la polvere
  for (let i = 0; i < 60; i++) {
    const q = i / 60;
    if (q > crash) break;
    const [x, y] = along(mix(-1.45, -0.86, 1 - (1 - q) ** 1.6), 146 + q * 76);
    for (const e of [-1, 1])
      dot(
        g,
        q > 0.5 ? '#8f8258' : '#2a2a2e',
        x + cos(q * 11) * 8 * e,
        y + sin(q * 11) * 8 * e,
        2.2,
      );
  }
  const other = mix(-2.6, 0.3, clamp((s - 2.4) / 2.2));
  if (s > 2.4) racerTop(g, ...along(other, 138), 0.62, OKU!, other + PI / 2 + 0.05);
  racerTop(g, ...along(a, r), 0.66, CRA!, turn);
  if (crash > 0)
    for (let i = 0; i < 16; i++) {
      const age = wrap(s * 0.9 + chance(i), 1);
      const [x, y] = along(a - 0.02, r);
      const strong = crash < 1 ? 1 : clamp(1 - (s - 4.6) * 0.35, 0.15);
      g.globalAlpha = (1 - age) * 0.55 * strong;
      dot(
        g,
        crash > 0.5 ? '#cbbb8c' : '#d4d2ca',
        x + (chance(i + 7) - 0.5) * 60 * age,
        y - 10 * age + (chance(i + 3) - 0.5) * 50 * age,
        6 + age * 20,
      );
      g.globalAlpha = 1;
    }
  // il pilota scende e dà un calcio alla ruota
  if (s > 6) {
    const [x, y] = along(a, r);
    man(
      g,
      x - 36,
      y + 26,
      24,
      { shirt: '#d87a28', shorts: '#d87a28', socks: '#d87a28', long: true, hair: CRA!.helmet },
      'kick',
      abs(sin(s * 4)),
      1,
    );
  }
  ladder(g, s < 4 ? [VIE!, OST!, PEL!, CRA!, OKU!] : LAST, 43, s > 4 && s < 7 ? 4 : -1, t);
  if (s > 2.6)
    strip(
      g,
      CRA!,
      L('TESTACODA DI McCRANE', 'McCRANE SPINS OFF', 'TROMPO DE McCRANE'),
      L(
        'Semi di girasole in pista. Indaga la milizia',
        'Sunflower seeds on track. Police are looking into it',
        'Pipas en la pista. La milicia investiga',
      ),
      s - 2.6,
    );
};

/** teleobiettivo: due musi che si toccano nell'aria che trema */
const headOn: Shot = (g, s, _k, t) => {
  sky(g, 60);
  hills(g, 66, 120);
  box(g, '#74844f', 0, 64, W, H);
  poly(g, '#69696d', 112, 64, 182, 64, 300, H, -24, H);
  for (let i = 0; i < 9; i++) {
    const [a, b] = [wrap(i / 9 + s * 0.9, 1) ** 2, wrap(i / 9 + s * 0.9, 1) ** 2 + 0.05];
    for (const [x0, x1] of [
      [112, -24],
      [182, 300],
    ] as const)
      poly(
        g,
        i % 2 ? '#c8483a' : '#ddd6c4',
        mix(x0, x1, a),
        mix(64, H, a),
        mix(x0, x1, b),
        mix(64, H, b),
        mix(x0, x1, b) + (x0 < 144 ? -14 : 14) * b,
        mix(64, H, b),
        mix(x0, x1, a) + (x0 < 144 ? -14 : 14) * a,
        mix(64, H, a),
      );
  }
  const near = 1 + s * 0.14;
  const sway = sin(s * 1.7) * 32;
  racerFront(g, 150 + sway, 112 + s * 2, 1.5 * near, PEL!, sin(s * 3));
  racerFront(g, 138 - sin(s * 1.7 - 0.5) * 38, 124 + s * 4, 2 * near, OST!, sin(s * 3 + 1));
  // l'aria calda, solo su chi sta lontano
  for (let y = 60; y < 112; y += 3)
    g.drawImage(g.canvas, 60, y, 180, 2, 60 + sin(y * 0.6 + t * 12) * 1.6, y, 180, 2);
  racerFront(g, 146 + sin(s * 1.7 - 0.9) * 26, 146 + s * 6, 2.8 * near, VIE!, cos(s * 2) * 0.8);
  ladder(g, LAST, 44, -1);
  P.outlined(g, '#e8d24a', L('ULTIMO GIRO', 'FINAL LAP', 'ÚLTIMA VUELTA'), 184, 30, 19);
};

const flag = (g: Pen, x: number, y: number, s: number, t: number) => {
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 6; j++) {
      const wave = (k: number) => sin(k * 0.8 - t * 9) * 3 * (k / 8);
      poly(
        g,
        (i + j) % 2 ? '#1a1a1e' : '#ece6d6',
        x + i * s,
        y + j * s + wave(i),
        x + (i + 1) * s,
        y + j * s + wave(i + 1),
        x + (i + 1) * s,
        y + (j + 1) * s + wave(i + 1),
        x + i * s,
        y + (j + 1) * s + wave(i),
      );
    }
};
const finish: Shot = (g, s, _k, t) => {
  const CROSS = 2.6;
  sky(g, 80);
  hills(g, 80, 200);
  for (let i = 0; i < 3; i++) adBoard(g, i + 1, i * 98, 80, 98, 22);
  for (let i = 0; i < 24; i++) {
    const x = i * 12.4;
    const y = 74 - abs(sin(t * 7 + i * 2)) * 5;
    box(g, P.pickOf(['#7a3630', '#3f5266', '#8a8070', '#46543c'], i), x, y, 9, 9);
    box(g, '#c0967a', x + 2, y - 5, 5, 5);
  }
  box(g, '#74844f', 0, 102, W, 10);
  box(g, '#68686c', 0, 112, W, 80);
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 3; j++)
      box(g, (i + j) % 2 ? '#1c1c20' : '#e6e0d0', 172 + j * 7 - i * 1.5, 112 + i * 7, 7, 7);
  const zoom = (d: number) => 172 + (s - CROSS - d) * 330;
  racer(g, zoom(0.42), 142, 1.2, OST!, t * 30);
  racer(g, zoom(0.95), 150, 1.3, PEL!, t * 30);
  racer(g, zoom(0), 172, 1.7, VIE!, t * 30);
  man(
    g,
    52,
    184,
    96,
    { shirt: '#8c8578', shorts: '#3c3a38', socks: '#3c3a38', long: true, hair: '#d8d2c0' },
    'cheer',
    t * 9,
    1,
  );
  const swing = sin(t * 7) * 8;
  line(g, '#8a6a44', 3, 66 + swing * 0.3, 74, 74 + swing, 26);
  flag(g, 74 + swing, 22, 7.4, t);
  if (s > CROSS + 0.4)
    strip(
      g,
      VIE!,
      '1. I. VIERU · 1h 52’ 07″',
      L(
        'Prima vittoria. Il trattore lo rivogliono lunedì',
        'First win. They want the tractor back on Monday',
        'Primera victoria. El tractor lo quieren el lunes',
      ),
      s - CROSS - 0.4,
    );
};

const suit = (c: Team, face: Partial<Look>): Look => ({
  top: c.body,
  hat: 'cap',
  hatColor: c.trim === '#e0d6b4' ? '#d9b832' : c.trim,
  ...face,
});
const podium: Shot = (g, s, _k, t) => {
  box(g, '#5a6a78', 0, 0, W, H);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) adBoardSmall(g, i, j);
  const men = [
    [58, 92, '2', suit(OST!, { hair: '#c8a860', skin: '#dcb090' })],
    [232, 97, '3', suit(PEL!, { hair: '#241a14', skin: '#c08a64', moustache: true })],
    [145, 70, '1', suit(VIE!, { hair: '#4a3020', skin: '#cf9d78', moustache: true })],
  ] as const;
  for (const [x, y, n, look] of men) {
    const lift = n === '1' ? abs(sin(t * 4)) * 4 : 0;
    bust(g, x, y - lift, 1.3, look, {
      smile: n !== '2',
      shut: chance(floor(t * 4) + x) > 0.9,
      brow: n === '2' ? -1.2 : 0.6,
      look: n === '1' ? 0 : n === '2' ? 1.2 : -1.2,
    });
    P.text(
      g,
      '#efe9d6',
      look.top === '#2f6e46' ? 'MURĂTURI' : look.top === '#b4281f' ? 'RUBINO' : '',
      x,
      y + 62 - lift,
      8,
      'center',
      50,
    );
    box(g, '#d8d2c0', x - 43, y + 74, 86, 90);
    box(g, '#a8372c', x - 43, y + 74, 86, 4);
    P.text(g, '#26282e', n, x, y + 98, 22, 'center');
  }
  // la coppa è un samovar, e il vino della casa schizza
  const sy = 92 - abs(sin(t * 4)) * 6;
  line(g, VIE!.body, 12, 176, 124, 188, 104);
  dot(g, '#cf9d78', 188, 98, 6);
  at(g, 190, sy - 18, 1, 1, 0.1, () => {
    dot(g, '#c89a3c', 0, -8, 12, 14);
    bar(g, '#a87c2c', -5, 4, 10, 8);
    bar(g, '#c89a3c', -8, 11, 16, 3);
    bar(g, '#a87c2c', -5, -25, 10, 5);
    line(g, '#a87c2c', 2.5, -12, -10, -17, -10, -17, -4);
    P.bow(g, '#a87c2c', 2.5, 11, -16, 20, -10, 11, -2);
    dot(g, '#f0dc9c', -4, -12, 2.5, 6);
  });
  for (let i = 0; i < 34; i++) {
    const age = wrap(s * 1.1 + chance(i), 1);
    const dir = -0.5 - chance(i + 5) * 0.9;
    dot(
      g,
      '#e8e0c4bb',
      86 + cos(dir) * 170 * age,
      122 + sin(dir) * 150 * age + 120 * age * age,
      1.2 + chance(i + 2) * 1.6,
    );
  }
  line(g, '#26402c', 8, 74, 146, 84, 128);
  line(g, '#26402c', 4, 84, 128, 88, 120);
  dot(g, '#dcb090', 76, 142, 6);
  if (s > 1 && s < 5)
    strip(
      g,
      null,
      'PODIUM · AUTODROMUL CODRU',
      L(
        'Premio: un samovar e 40 litri di benzina',
        'Prize: a samovar and 40 litres of petrol',
        'Premio: un samovar y 40 litros de gasolina',
      ),
      s - 1,
    );
};
const adBoardSmall = (g: Pen, i: number, j: number) => {
  const x = i * 48 - (j % 2) * 24;
  P.text(
    g,
    (i + j) % 2 ? '#8a98a4' : '#b8b49c',
    P.pickOf(['KVAS', 'BLITZ', 'OLDOIL'], i + j),
    x + 18,
    14 + j * 24,
    10,
    'center',
    40,
  );
};

export const racing: Show = reel(
  [8, grid],
  [17, onboard],
  [9.5, duel],
  [8.4, pits],
  [9, spin],
  [7, headOn],
  [6.6, finish],
  [7.5, podium],
);
