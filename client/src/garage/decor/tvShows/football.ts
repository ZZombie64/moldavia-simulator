import { L } from '@game/shared';
import { bust, man, type Kit, type Look, type Pose } from './people';
import * as P from './pen';
import {
  abs,
  box,
  chance,
  clamp,
  cos,
  dot,
  face,
  floor,
  H,
  mix,
  PI,
  reel,
  see,
  sin,
  smooth,
  W,
} from './pen';
import type { Pen, Shot, Show } from './pen';

// Calcio: Zimbru - Conserva Orhei, dalla tribuna. Azione, gol, esultanza, replay, e poi entra un cane.

const ZIM: Kit = { shirt: '#d9c22e', shorts: '#2c6a3a', socks: '#d9c22e' };
const CON: Kit = { shirt: '#a83428', shorts: '#e2dccb', socks: '#a83428' };
const [ZIM_GK, CON_GK]: Kit[] = [
  { shirt: '#4a4a58', shorts: '#22222a', socks: '#4a4a58' },
  { shirt: '#5a8c9c', shorts: '#22222a', socks: '#5a8c9c' },
];
const BOARDS = [
  'VIN DE CODRU',
  'BORȘ «MAMA»',
  'TRACTOR SERVICE',
  'CONSERVE ORHEI',
  'TUTUN Nr. 5',
  'COVOARE',
];
const BOARD_INK = [
  ['#e4dcc6', '#7a2430'],
  ['#b8372c', '#f0e4c4'],
  ['#d8b640', '#24303c'],
  ['#2f5f8a', '#eee6d0'],
] as const;
const COATS = [
  '#5a5148',
  '#74604a',
  '#3f4a58',
  '#6a3630',
  '#8a8070',
  '#46543c',
  '#2e2c30',
  '#c9b23a',
];

/** la folla, dipinta una volta sola per misura: tre gruppi che saltano ognuno per conto suo */
const FOLK = 26;
const painted = new Map<number, HTMLCanvasElement[]>();
const folk = (size: number) => {
  let groups = painted.get(size);
  if (groups) return groups;
  const [cols, rows] = [FOLK + Math.ceil(W / size) + 2, Math.ceil(H / size)];
  groups = [0, 1, 2].map(() => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [cols * size, H];
    return c;
  });
  const pens = groups.map((c) => c.getContext('2d')!);
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < cols; i++) {
      const n = (i % FOLK) * 13.7 + r * 71.3;
      if (chance(n) < 0.12) continue;
      const pen = pens[floor(chance(n + 5) * 3)]!;
      const x = (i + (r % 2) * 0.5) * size;
      box(
        pen,
        COATS[floor(chance(n + 2) * COATS.length)]!,
        x,
        (r + 0.45) * size,
        size * 0.86,
        size * 0.62,
      );
      box(
        pen,
        chance(n + 3) > 0.3 ? '#b88f74' : '#2c2622',
        x + size * 0.2,
        r * size,
        size * 0.5,
        size * 0.5,
      );
    }
  painted.set(size, groups);
  return groups;
};
/** gradinate piene: teste e cappotti, che saltano quando c'è da saltare */
const crowd = (
  g: Pen,
  y0: number,
  y1: number,
  size: number,
  scroll: number,
  t: number,
  wild = 0,
) => {
  const [top, tall] = [Math.round(y0), Math.round(y1) - Math.round(y0)];
  box(g, '#3a3834', 0, top, W, tall);
  folk(size).forEach((c, i) => {
    const up = Math.round(abs(sin(t * 8 + i * 2.1)) * wild * size * 0.7);
    g.drawImage(c, Math.round(P.wrap(scroll, FOLK * size)), 0, W, tall, 0, top - up, W, tall);
  });
};

/** cartelloni in fila lungo una riga del campo, da x0 a x1 */
const boards = (g: Pen, z: number, x0: number, x1: number) => {
  const long = 9;
  for (let i = floor(x0 / long); i * long < x1; i++) {
    const [a, b] = [see(i * long, 1.15, z), see((i + 1) * long, 0, z)];
    if (b[0] < 0 || a[0] > W) continue;
    const [paper, ink] = P.pickOf(BOARD_INK, i);
    box(g, paper, a[0], a[1], b[0] - a[0] - 1, b[1] - a[1]);
    g.save();
    g.beginPath();
    g.rect(a[0], a[1], b[0] - a[0] - 1, b[1] - a[1]);
    g.clip();
    P.text(
      g,
      ink,
      P.pickOf(BOARDS, i),
      (a[0] + b[0]) / 2,
      b[1] - 1.3,
      (b[1] - a[1]) * 0.95,
      'center',
      b[0] - a[0] - 5,
    );
    g.restore();
  }
};

const LINE = '#c9d2b4';
const pitch = (g: Pen) => {
  face(g, '#67753f', -90, 0, -40, 90, 0, -40, 90, 0, 76, -90, 0, 76);
  for (let i = -5; i < 5; i++)
    face(
      g,
      i & 1 ? '#5d7a3c' : '#55703a',
      i * 10.4,
      0,
      0,
      (i + 1) * 10.4,
      0,
      0,
      (i + 1) * 10.4,
      0,
      68,
      i * 10.4,
      0,
      68,
    );
  // l'erba consumata, dove si gioca davvero
  for (const [x, z, r] of [
    [48, 34, 6],
    [-48, 34, 6],
    [0, 34, 5],
    [36, 33, 3.5],
    [-36, 35, 3.5],
    [14, 20, 3],
  ] as const) {
    const [a, b, s] = see(x, 0, z);
    if (s) dot(g, '#7c6f4688', a, b, r * s, r * s * 0.36);
  }
  const [E, w] = [52, 0.28];
  P.chalk(g, LINE, w, -E, 0, E, 0);
  P.chalk(g, LINE, w, -E, 68, E, 68);
  P.chalk(g, LINE, w, 0, 0, 0, 68);
  for (const e of [-1, 1]) {
    P.chalk(g, LINE, w, e * E, 0, e * E, 68);
    for (const [d, half] of [
      [16.5, 20],
      [5.5, 9],
    ] as const) {
      P.chalk(g, LINE, w, e * (E - d), 34 - half, e * (E - d), 34 + half);
      for (const s of [-1, 1])
        P.chalk(g, LINE, w, e * E, 34 + s * half, e * (E - d), 34 + s * half);
    }
  }
  const ring: number[] = [];
  for (let i = 0; i <= 20; i++) {
    const [x, y, s] = see(cos((i / 10) * PI) * 9, 0, 34 + sin((i / 10) * PI) * 9);
    if (s) ring.push(x, y);
  }
  if (ring.length > 4) P.line(g, LINE, 1.2, ...ring);
};

/** la porta di destra; bulge: quanto si gonfia la rete attorno a dove è entrata la palla */
const POST = [30.34, 37.66] as const;
const goal = (g: Pen, bulge: number, bz: number, by: number) => {
  const back = (z: number, y: number) => {
    const d = Math.exp(-((z - bz) ** 2 + (y - by) ** 2) * 0.9);
    return see(52 + 2.1 * (1 - 0.35 * (y / 2.44)) + d * bulge * 1.5, y + d * bulge * 0.12, z);
  };
  const net = '#dcdccc9c';
  const rope = (n: number, pt: (i: number) => [number, number, number]) => {
    const p: number[] = [];
    for (let i = 0; i <= n; i++) p.push(pt(i)[0], pt(i)[1]);
    P.line(g, net, 0.7, ...p);
  };
  for (let i = 0; i <= 18; i++) rope(7, (j) => back(mix(...POST, i / 18), (j / 7) * 2.44));
  for (let j = 0; j <= 7; j++) rope(18, (i) => back(mix(...POST, i / 18), (j / 7) * 2.44));
  for (const z of POST)
    for (let j = 0; j <= 5; j++) {
      const [a, b] = [see(52, (j / 5) * 2.44, z), back(z, (j / 5) * 2.44)];
      P.line(g, net, 0.7, a[0], a[1], b[0], b[1]);
    }
  const c = [
    see(52, 0, POST[0]),
    see(52, 2.44, POST[0]),
    see(52, 2.44, POST[1]),
    see(52, 0, POST[1]),
  ];
  P.line(g, '#efece0', Math.max(1.4, c[0]![2] * 0.13), ...c.flatMap((p) => [p[0], p[1]]));
};

const ball = (g: Pen, x: number, y: number, z: number, big = 1) => {
  const [gx, gy, gs] = see(x, 0, z);
  dot(g, '#1c241466', gx, gy, Math.max(1.6, gs * 0.2 * big), Math.max(0.8, gs * 0.09 * big));
  const [a, b, s] = see(x, y + 0.15, z);
  const r = Math.max(1.7, s * 0.14 * big);
  dot(g, '#f4f1e6', a, b - r * 0.6, r);
  if (r > 3)
    for (let i = 0; i < 5; i++)
      dot(
        g,
        '#24242a',
        a + cos(i * 1.26 + x * 3) * r * 0.62,
        b - r * 0.6 + sin(i * 1.26 + x * 3) * r * 0.62,
        r * 0.22,
      );
};

// --- l'azione dalla tribuna ---------------------------------------------------------------------------------------

/** un tocco: chi arriva sulla palla, quando, dove, quando la lascia e dove, e quanto si alza il passaggio che parte */
type Touch = [
  who: number,
  from: number,
  till: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  lob: number,
];
const HOMES = [
  [-34, 12],
  [-37, 27],
  [-37, 41],
  [-34, 56],
  [-14, 14],
  [-17, 28],
  [-17, 42],
  [-12, 55],
  [6, 26],
  [8, 42],
] as const;
const ATTACK: Touch[] = [
  [5, 0, 1.2, -16, 30, -12, 27, 0.3],
  [4, 2.2, 5, -4, 12, 10, 8, 3],
  [8, 6.4, 7.6, 20, 24, 22, 30, 0.2],
  [6, 8.5, 9.6, 14, 42, 20, 45, 6],
  [7, 11.4, 14.4, 34, 60, 46, 56, 4.5],
  [9, 15.8, 16, 41, 36, 41.5, 36, 1.6],
  [99, 16.7, 99, 53.4, 32, 53.4, 32, 0],
];
const STRAY: Touch[] = [
  [1, 0, 1, -30, 26, -27, 28, 0.3],
  [5, 2, 3, -16, 30, -12, 34, 0.3],
  [6, 4, 5.2, -2, 42, 3, 41, 0.2],
  [98, 6.2, 99, 10, 36, 10, 36, 0],
];
type Spot = [x: number, z: number, y: number];
const ballAt = (play: Touch[], s: number): Spot => {
  for (let i = 0; i < play.length; i++) {
    const [, a, d, x0, z0, x1, z1, lob] = play[i]!;
    const next = play[i + 1];
    if (s <= d || !next) {
      const k = clamp((s - a) / (d - a));
      return [mix(x0, x1, k) + abs(sin(s * 5)) * 0.4, mix(z0, z1, k), 0];
    }
    if (s < next[1]) {
      const k = (s - d) / (next[1] - d);
      return [mix(x1, next[3], k), mix(z1, next[4], k), sin(k * PI) * lob];
    }
  }
  return [0, 34, 0];
};
/** dove sta un giocatore: al suo posto, spostato con la palla, e sulla palla quando tocca a lui */
const spotOf = (play: Touch[], team: 0 | 1, i: number, s: number, b: Spot): [number, number] => {
  const [hx, hz] = HOMES[i]!;
  const side = team ? -1 : 1;
  let x = hx * side + (team ? 9 : 4) + b[0] * 0.62 + sin(s * 0.7 + i * 2 + team) * 1.6;
  let z = mix(hz, b[1], 0.22) + cos(s * 0.6 + i * 1.7) * 1.6 + team * 2;
  if (team) {
    const near = 0.62 * smooth(18 - P.hypot(x - b[0], z - b[1]), 0, 18);
    x = mix(x, b[0] + 1.8, near);
    z = mix(z, b[1] + (i % 2 ? 1.6 : -1.6), near);
  } else
    for (const [who, a, d, x0, z0, x1, z1] of play) {
      if (who !== i) continue;
      const w = smooth(s, a - 2.4, a) * (1 - smooth(s, d, d + 2.6));
      const k = clamp((s - a) / (d - a));
      x = mix(x, mix(x0, x1, k) - 0.7, w);
      z = mix(z, mix(z0, z1, k) + 0.2, w);
    }
  return [clamp(x, -50, 50.5), clamp(z, 1, 67)];
};
const tackle = (
  g: Pen,
  x: number,
  z: number,
  kit: Kit,
  pose: Pose,
  phase: number,
  dir: number,
  tall = 2.5,
) => {
  const [a, b, s] = see(x, 0, z);
  if (!s || a < -20 || a > W + 20) return;
  dot(g, '#1c241455', a + s * 0.2, b, s * 0.75, s * 0.22);
  man(g, a, b, s * tall, kit, pose, phase, dir);
};
const teams = (g: Pen, play: Touch[], s: number) => {
  const [b, was] = [ballAt(play, s), ballAt(play, s - 0.15)];
  const list: [x: number, z: number, vx: number, vz: number, kit: Kit][] = [];
  for (const team of [0, 1] as const)
    for (let i = 0; i < 10; i++) {
      const [x, z] = spotOf(play, team, i, s, b);
      const [px, pz] = spotOf(play, team, i, s - 0.15, was);
      list.push([x, z, (x - px) / 0.15, (z - pz) / 0.15, team ? CON : ZIM]);
    }
  list.push([-50, 34, 0, 0, ZIM_GK!], [50.4, mix(34, b[1], 0.12), 0, 0, CON_GK!]);
  list.push([
    b[0] * 0.8 - 6,
    b[1] * 0.6 + 8,
    3,
    0,
    { shirt: '#1e1e22', shorts: '#1e1e22', socks: '#1e1e22' },
  ]);
  list.sort((p, q) => q[1] - p[1]);
  list.forEach(([x, z, vx, vz, kit], i) => {
    const v = P.hypot(vx, vz);
    tackle(
      g,
      x,
      z,
      kit,
      v > 1.2 ? 'run' : 'stand',
      s * (6 + Math.min(v, 9)) + i * 2,
      abs(vx) > 0.4 ? Math.sign(vx) : b[0] > x ? 1 : -1,
    );
  });
  return b;
};

/** la telecamera di tribuna: scorre con la palla, un po' in ritardo */
const terrace = (g: Pen, x: number, t: number, wild: number, zoom: number) => {
  P.aim(x, 20, -34, x, 1.5, 33, zoom);
  box(g, '#8f9890', 0, 0, W, 40);
  const [, top] = see(x, 11, 84);
  const [, low] = see(x, 1.2, 73);
  crowd(g, top, low, 5, x * see(x, 5, 80)[2], t, wild);
  pitch(g);
  boards(g, 72, x - 45, x + 45);
};
const lag = (play: Touch[], s: number) =>
  clamp((ballAt(play, s)[0] + ballAt(play, s - 0.5)[0] + ballAt(play, s - 1)[0]) / 3 + 2, -28, 31);

/** punteggio e minuto, in alto a sinistra */
const board = (g: Pen, goals: number, clock: number) => {
  box(g, '#15171cdd', 10, 9, 128, 17);
  box(g, ZIM.shirt, 10, 9, 4, 17);
  box(g, CON.shirt, 134, 9, 4, 17);
  P.text(g, '#efe9d6', `ZIM ${goals}-0 CON`, 19, 22, 13, 'left', 78);
  const mm = `${floor(clock / 60)}:${String(floor(clock % 60)).padStart(2, '0')}`;
  P.text(g, '#e8cf52', mm, 131, 21.5, 11, 'right', 34);
};
const strip = (g: Pen, big: string, small: string, k = 1) => {
  const w = 236 * smooth(k);
  box(g, '#15171ce6', 26, 150, w, 31);
  box(g, ZIM.shirt, 26, 150, 5, 31);
  if (w < 200) return;
  P.text(g, '#f2ecd8', big, 38, 164, 13, 'left', 216);
  P.text(g, '#d8c878', small, 38, 176, 10.5, 'left', 216);
};

const START = 66 * 60 + 12;
const opening: Shot = (g, s, k) => {
  // lo stadio da fuori porta: panoramica, bandiere, e il titolo
  const x = mix(-20, 12, k);
  P.aim(x, 26, -52, x * 0.6, 2, 34, 260);
  P.bands(g, 0, 40, '#8b979c', '#9ba39f', '#aba99b');
  box(g, '#7b7b78', 0, 38, W, 30);
  for (let i = 0; i < 12; i++) {
    const bx = i * 34 - x * 1.4 - 30;
    box(g, i % 2 ? '#8a8880' : '#7b7b78', bx, 10 + chance(i) * 12, 27, 40);
    for (let w = 0; w < 12; w++)
      box(
        g,
        chance(i * 9 + w) > 0.8 ? '#d8c27a' : '#5c6064',
        bx + 3 + (w % 4) * 6,
        16 + chance(i) * 12 + floor(w / 4) * 6,
        3,
        3,
      );
  }
  crowd(g, see(x, 11, 84)[1], see(x, 1, 73)[1], 4, x * 2, s, 0.2);
  pitch(g);
  boards(g, 72, x - 60, x + 60);
  teams(g, ATTACK, 0.2);
  const inn = smooth(s, 0.5, 1.3);
  box(g, '#15171cd8', 0, 62, W * inn, 66);
  box(g, ZIM.shirt, 0, 62, W * inn, 3);
  box(g, CON.shirt, 0, 125, W * inn, 3);
  if (inn < 1) return;
  P.text(g, '#d8c878', 'SÂMBĂTA FOTBALISTICĂ', W / 2, 79, 12, 'center');
  P.text(g, '#f4eedc', 'ZIMBRU', 126, 106, 22, 'right');
  P.text(g, '#f4eedc', 'CONSERVA', 162, 101, 16);
  P.text(g, '#f4eedc', 'ORHEI', 162, 114, 12);
  P.text(g, '#b8372c', '–', W / 2, 105, 20, 'center');
};
const attack: Shot = (g, s, _k, t) => {
  terrace(g, lag(ATTACK, s), t, 0.1 + smooth(s, 12, 16) * 0.7, mix(375, 440, smooth(s, 9, 15)));
  // la porta prima degli uomini: stanno quasi tutti più vicini
  goal(g, 0, 34, 1);
  const b = teams(g, ATTACK, s);
  ball(g, b[0], b[2], b[1]);
  board(g, 0, START + s);
};

/** il tiro, da basso dietro chi calcia: portiere, traversa e rete */
const [HIT_Z, HIT_Y] = [31.6, 1.75];
const strike = (g: Pen, s: number, t: number) => {
  const fly = clamp((s - 0.7) / 0.75);
  const bulge = s < 1.45 ? 0 : Math.exp(-(s - 1.45) * 1.4) * (0.75 + 0.35 * cos((s - 1.45) * 9));
  P.aim(29, 2.7, 35.4, 52, 1.7, 34, 500);
  const base = see(57, 0, 34)[1];
  crowd(g, 0, base - 18, 11, 0, t, smooth(s, 1.4, 1.8));
  box(g, '#5d7a3c', 0, base - 2, W, H);
  for (let i = 0; i < 4; i++) box(g, '#55703a', 0, base + 8 + i * i * 9 + i * 12, W, 7 + i * 5);
  for (let i = -1; i < 4; i++) {
    const [paper, ink] = P.pickOf(BOARD_INK, i + 1);
    box(g, paper, i * 92 + 10, base - 19, 90, 18);
    P.text(g, ink, P.pickOf(BOARDS, i + 1), i * 92 + 55, base - 6, 11, 'center', 82);
  }
  P.chalk(g, LINE, 0.14, 52, 10, 52, 58);
  P.chalk(g, LINE, 0.14, 46.5, 25, 46.5, 43);
  dot(g, '#7c6f4699', ...(see(49, 0, 34).slice(0, 2) as [number, number]), 80, 9);
  const flown: Spot = [mix(41.5, 53.8, fly), mix(35, HIT_Z, fly), mix(0.1, HIT_Y, Math.sqrt(fly))];
  const drop = smooth(s, 1.9, 2.5);
  goal(g, bulge, HIT_Z, HIT_Y);
  if (fly === 1) ball(g, 53.7, mix(HIT_Y, 0, drop * drop), HIT_Z);
  // il portiere arriva sempre un attimo dopo
  const jump = smooth(s, 1.1, 1.75);
  const [kx, ky, ks] = see(51.2, sin(jump * PI * 0.8) * 0.75, mix(34, 32.9, jump));
  man(g, kx, ky, ks * 1.95, CON_GK!, jump > 0.02 ? 'dive' : 'stand', 0, 1, jump * 1.25);
  tackle(g, 46.5, 36.6, CON, s > 1.5 ? 'despair' : 'run', s * 9, 1, 1.9);
  tackle(g, 44.5, 30.6, CON, s > 1.7 ? 'despair' : 'run', s * 8 + 2, 1, 1.9);
  if (fly < 1) ball(g, ...([flown[0], flown[2], flown[1]] as const));
  tackle(
    g,
    40.6,
    35.4,
    ZIM,
    s < 1.6 ? 'kick' : 'cheer',
    s < 1.6 ? smooth(s, 0.35, 0.8) : t * 9,
    1,
    1.9,
  );
};
const shotOnGoal: Shot = (g, s, _k, t) => {
  strike(g, s, t);
  board(g, s > 2.2 ? 1 : 0, START + 16 + s);
};

const BUGA: Look = {
  top: '#d9c22e',
  skin: '#cf9d78',
  hair: '#2c2018',
  style: 'short',
  moustache: true,
};
const joy: Shot = (g, s, _k, t) => {
  crowd(g, 0, 104, 13, s * 34, t, 1);
  box(g, '#55703a', 0, 122, W, 70);
  for (let i = -1; i < 5; i++) {
    const [paper, ink] = P.pickOf(BOARD_INK, i);
    const x = i * 104 - P.wrap(s * 40, 104);
    box(g, paper, x, 103, 102, 21);
    P.text(g, ink, P.pickOf(BOARDS, i), x + 51, 118, 12, 'center', 94);
  }
  const mates = [
    [46, 0.9],
    [238, 0.86],
    [92, 0.96],
    [204, 1],
  ] as const;
  mates.forEach(([x, z], i) => {
    const come = smooth(s, 0.6 + i * 0.5, 2.4 + i * 0.5);
    const side = x < W / 2 ? -1 : 1;
    man(
      g,
      mix(x + side * 170, x, come),
      196 + i * 3,
      120 * z,
      { ...ZIM, hair: ['#5a3a20', '#1c1814', '#8a6a3a', '#2c2018'][i]! },
      come < 1 ? 'run' : 'cheer',
      t * 11 + i,
      -side,
    );
  });
  const hop = abs(sin(t * 6)) * 7;
  for (const e of [-1, 1]) {
    // le braccia al cielo
    const sway = sin(t * 6 + e) * 5;
    P.line(g, '#c9b228', 17, 144 + e * 40, 168 - hop, 144 + e * 58, 126 - hop);
    P.line(g, BUGA.skin!, 11, 144 + e * 58, 124 - hop, 144 + e * 50 + sway, 74 - hop);
    dot(g, BUGA.skin!, 144 + e * 50 + sway, 70 - hop, 8, 9);
  }
  bust(g, 144, 108 - hop, 1.6, BUGA, {
    talk: 0.7 + sin(t * 9) * 0.3,
    brow: 1,
    shut: sin(t * 2) > 0.3,
  });
  P.text(g, '#2c5a34', '9', 144, 178 - hop, 24, 'center');
  if (s < 2.6) {
    const pop = 1 + 0.25 * sin(s * 9) * Math.exp(-s * 2);
    P.outlined(g, '#f0d63c', 'GOOOL!', W / 2, 46, 40 * pop);
  } else
    strip(
      g,
      'Dorin BUGA  66’',
      L(
        'Tornitore, gioca solo il sabato',
        'Lathe operator, plays Saturdays only',
        'Tornero, juega solo los sábados',
      ),
      (s - 2.6) * 2,
    );
};

const FANS: [Look, number, number][] = [
  [
    {
      top: '#5a4a3a',
      hat: 'cushma',
      hatColor: '#39322c',
      moustache: true,
      hair: '#6a6660',
      scarf: ['#d9c22e', '#2c6a3a'],
    },
    60,
    96,
  ],
  [
    {
      top: '#6a3648',
      style: 'bun',
      hair: '#8a8680',
      skin: '#d8ab8a',
      scarf: ['#c04a50', '#e0c8a0'],
    },
    144,
    104,
  ],
  [{ top: '#39465a', hat: 'flat', hatColor: '#4a4238', glasses: true, hair: '#2c2420' }, 230, 94],
];
const stands: Shot = (g, s, _k, t) => {
  crowd(g, 0, H, 22, 0, t, 0.8);
  box(g, '#22201c66', 0, 0, W, H);
  FANS.forEach(([look, x, y], i) => {
    const up = abs(sin(t * 5 + i * 1.3)) * (i === 1 ? 2 : 8);
    bust(g, x, y - up, i === 1 ? 1.45 : 1.6, look, {
      talk: i === 1 ? 0 : 0.5 + sin(t * 8 + i) * 0.5,
      shut: chance(floor(t * 3) + i) > 0.86,
      brow: i === 1 ? 0 : 1,
      look: i === 1 ? sin(s) : 0,
    });
  });
  // lei è venuta coi semi di girasole, e non si scompone
  const bite = smooth(sin(s * 3));
  P.line(g, '#6a3648', 13, 176, 184, 168, 152);
  P.poly(g, '#d8d0b4', 120, 158, 150, 154, 154, 188, 118, 190);
  P.text(g, '#4a4438', 'SEMINȚE', 136, 176, 8, 'center', 30);
  dot(g, '#d8ab8a', mix(162, 152, bite), mix(150, 122, bite), 6);
  board(g, 1, START + 29 + s);
  strip(
    g,
    L('Tribuna est, posti in piedi', 'East stand, standing only', 'Grada este, de pie'),
    L(
      'Lei era qui per il posto a sedere',
      'She came here for the seat',
      'Ella vino por el asiento',
    ),
    s * 1.5,
  );
};

const badge = (g: Pen, t: number) => {
  if (t % 1.2 < 0.85) {
    box(g, '#a83428', 212, 9, 66, 17);
    P.text(g, '#f4eedc', 'RELUARE', 245, 22, 12, 'center', 58);
  }
  box(g, '#d9c22e', 0, 0, W, 4);
  box(g, '#d9c22e', 0, H - 4, W, 4);
};
/** il replay al rallentatore, da dietro la rete */
const replay: Shot = (g, s, _k, t) => {
  const q = 0.35 + s * 0.3;
  const fly = clamp((q - 0.7) / 0.75);
  const bulge = q < 1.45 ? 0 : smooth(q, 1.45, 1.6) * Math.exp(-(q - 1.6) * 0.8);
  P.aim(59.5, 2.5, 33.6, 41, 0.8, 34.1, 238);
  const base = see(-40, 0, 34)[1];
  P.bands(g, 0, base - 30, '#8b979c', '#a3a79e');
  crowd(g, base - 32, base - 4, 5, 0, t, smooth(q, 1.45, 1.7));
  box(g, '#c2b88f', 0, base - 5, W, 5);
  box(g, '#5d7a3c', 0, base, W, H);
  for (let i = 0; i < 6; i++)
    face(
      g,
      '#55703a',
      50 - i * 14,
      0,
      -20,
      50 - i * 14,
      0,
      90,
      43 - i * 14,
      0,
      90,
      43 - i * 14,
      0,
      -20,
    );
  P.chalk(g, LINE, 0.14, 52, 10, 52, 58);
  P.chalk(g, LINE, 0.14, 35.5, 14, 35.5, 54);
  P.chalk(g, LINE, 0.14, 46.5, 25, 46.5, 43);
  tackle(g, 30, 41, ZIM, 'run', q * 9, 1, 1.9);
  tackle(g, 40.6, 35.4, ZIM, q < 1.7 ? 'kick' : 'cheer', smooth(q, 0.35, 0.8), -1, 1.9);
  tackle(g, 45, 37.4, CON, 'run', q * 9, 1, 1.9);
  tackle(g, 44, 30.6, CON, 'run', q * 8 + 2, -1, 1.9);
  const jump = smooth(q, 1.1, 1.75);
  const [kx, ky, ks] = see(51.2, sin(jump * PI * 0.8) * 0.75, mix(34, 32.9, jump));
  if (fly < 0.86)
    ball(g, mix(41.5, 53.8, fly), mix(0.1, HIT_Y, Math.sqrt(fly)), mix(35, HIT_Z, fly));
  man(g, kx, ky, ks * 1.95, CON_GK!, jump > 0.02 ? 'dive' : 'stand', 0, 1, -jump * 1.25);
  if (fly >= 0.86)
    ball(g, mix(41.5, 53.6, fly) + bulge * 0.7, mix(0.1, HIT_Y, Math.sqrt(fly)), HIT_Z);
  goal(g, bulge, HIT_Z, HIT_Y);
  badge(g, t);
};

const bench: Shot = (g, s, _k, t) => {
  // la panchina: tettoia di plastica, secchio, e il mister che fuma
  box(g, '#7f8478', 0, 0, W, H);
  crowd(g, 0, 34, 9, 0, t, 0.3);
  P.poly(g, '#5a6a70', 0, 38, W, 26, W, 40, 0, 54);
  box(g, '#8fa0a066', 0, 48, W, 96);
  for (const x of [20, 110, 200, 280]) box(g, '#4a5458', x, 40, 4, 110);
  box(g, '#5d7a3c', 0, 158, W, 40);
  box(g, '#6a4a30', 0, 138, W, 12);
  const sub: Look = { top: '#a83428', skin: '#cf9d78', style: 'short', hair: '#4a3420' };
  bust(g, 52, 96, 1.05, sub, { look: 1, brow: 1 });
  bust(
    g,
    252,
    98,
    1.05,
    { ...sub, style: 'bald', hair: '#5a4a3a' },
    { shut: true, talk: 0.25 + sin(t * 1.5) * 0.2 },
  );
  const shake = s > 2 ? sin(t * 9) * 1.5 : 0;
  const boss: Look = {
    top: '#4a4640',
    shirt: '#cfc8b4',
    tie: '#6a2a28',
    hat: 'flat',
    hatColor: '#33302c',
    moustache: true,
    hair: '#7a7468',
    skin: '#c98f6c',
  };
  bust(g, 146 + shake, 84, 1.75, boss, {
    brow: s > 2 ? -1.4 : 0,
    talk: s > 2 ? 0.4 + sin(t * 11) * 0.4 : 0,
    look: -1,
  });
  if (s < 2) P.line(g, '#ece6d8', 3, 150, 104, 164, 107);
  for (let i = 0; i < 5; i++)
    dot(g, '#d8d8d033', 166 + sin(t + i) * 5 + i * 3, 104 - i * 14 - ((t * 9) % 14), 4 + i * 2);
  board(g, 1, START + 48 + s);
  strip(
    g,
    'Vasile CONOPIDĂ · CONSERVA ORHEI',
    L(
      'L’allenatore chiede il fuorigioco, e una sigaretta',
      'The coach wants offside, and a cigarette',
      'El míster pide fuera de juego, y un cigarro',
    ),
    s * 1.5,
  );
};

/** il cane: bastardo da cortile, 1,1 m di lunghezza */
const dog = (g: Pen, x: number, y: number, s: number, run: number, dir: number) =>
  P.at(g, x, y - abs(sin(run)) * s * 0.12, s * dir, s, 0, () => {
    const fur = '#a07a4c';
    for (const [px, ph] of [
      [-0.45, 0],
      [-0.35, 2.6],
      [0.35, 1],
      [0.45, 3.6],
    ] as const)
      P.line(g, '#7c5c38', 0.13, px, -0.45, px + sin(run * 2 + ph) * 0.3, 0);
    dot(g, fur, 0, -0.55, 0.6, 0.24);
    P.line(g, fur, 0.2, 0.45, -0.6, 0.7, -0.9);
    dot(g, fur, 0.78, -0.95, 0.22, 0.18);
    P.line(g, '#7c5c38', 0.13, 0.85, -0.92, 1.05, -0.88);
    P.poly(g, '#5a4028', 0.6, -1.1, 0.72, -1.12, 0.6, -0.8);
    P.line(g, fur, 0.1, -0.55, -0.65, -0.85, -0.95 + sin(run * 3) * 0.12);
  });
const stray: Shot = (g, s, _k, t) => {
  const got = 6.2;
  /** la corsa del cane: entra dal lato lungo, prende la palla e se la porta a spasso */
  const path = (q: number): [number, number] =>
    q < got
      ? [mix(34, 10, smooth(q, 2.5, got)), mix(-2, 36, smooth(q, 2.5, got))]
      : [10 + sin((q - got) * 0.85) * 22, 36 + sin((q - got) * 1.7) * 13];
  const [dx, dz] = path(s);
  const [ex] = path(s - 0.1);
  const dir = dx >= ex ? 1 : -1;
  const cam =
    s < got
      ? lag(STRAY, s)
      : mix(lag(STRAY, got), clamp(dx, -31, 34) * 0.95, smooth(s, got, got + 1.5));
  terrace(g, cam, t, 0.25 + smooth(s, 6, 8) * 0.6, mix(375, 600, smooth(s, 7, 10)));
  goal(g, 0, 34, 1);
  const paint = () => {
    const [a, b, z] = see(dx, 0, dz);
    dot(g, '#1c241455', a, b, z * 0.9, z * 0.25);
    dog(g, a, b, z * 1.9, s * 11, dir);
    if (s > got) dot(g, '#f4f1e6', a + dir * z * 2.1, b - z * 1.7, Math.max(2, z * 0.3));
  };
  if (s < got) {
    const b = teams(g, STRAY, s);
    ball(g, b[0], b[2], b[1]);
    if (s > 2.3) paint();
  } else {
    // tutti dietro al cane, a grappolo
    const herd: [number, number, number][] = [];
    for (let i = 0; i < 13; i++) {
      const [hx, hz] = path(s - 0.45 - chance(i) * 1.1);
      const start = spotOf(STRAY, (i & 1) as 0 | 1, i % 10, got, [10, 36, 0]);
      const w = smooth(s, got, got + 2);
      herd.push([
        mix(start[0], hx + (chance(i + 7) - 0.5) * 8, w),
        mix(start[1], hz + (chance(i + 3) - 0.5) * 9, w),
        i,
      ]);
    }
    herd.sort((p, q) => q[1] - p[1]);
    let done = false;
    for (const [x, z, i] of herd) {
      if (!done && z < dz) (paint(), (done = true));
      tackle(
        g,
        x,
        z,
        i === 6 ? { shirt: '#1e1e22', shorts: '#1e1e22', socks: '#1e1e22' } : i & 1 ? CON : ZIM,
        'run',
        s * 14 + i * 2,
        dir,
      );
    }
    if (!done) paint();
  }
  board(g, 1, START + 53 + s);
  if (s > 8)
    strip(
      g,
      L('Invasione di campo: 1 cane', 'Pitch invasion: 1 dog', 'Invasión de campo: 1 perro'),
      L(
        'Miglior possesso palla della stagione',
        'Best ball possession of the season',
        'La mejor posesión de la temporada',
      ),
      s - 8,
    );
};

export const football: Show = reel(
  [5, opening],
  [16.4, attack],
  [3.8, shotOnGoal],
  [7, joy],
  [6, stands],
  [7.5, replay],
  [6, bench],
  [16, stray],
);
