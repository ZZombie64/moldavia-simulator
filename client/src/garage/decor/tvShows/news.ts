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

// Il telegiornale di TeleCodru: studio, grandine, filobus, fotofit, cambio del leu, meteo e la luce che salta.

/** sotto questa riga c'è il nastro */
const FLOOR = 172;
const NAVY = '#1c2b4c';

const TICKER = () =>
  L(
    '1 $ = 4,61 LEI  ·  Acqua calda: martedì, forse  ·  Smarrita capra a Buiucani, risponde al nome di Direttore  ·  Il pane aumenta, la fila pure  ·  Ascensore di via Dacia riparato, poi no  ·  ',
    '1 $ = 4.61 LEI  ·  Hot water: Tuesday, maybe  ·  Goat lost in Buiucani, answers to the name of Director  ·  Bread price up, so is the queue  ·  Dacia Street lift repaired, then not  ·  ',
    '1 $ = 4,61 LEI  ·  Agua caliente: el martes, quizá  ·  Cabra perdida en Buiucani, atiende por Director  ·  Sube el pan, y también la cola  ·  Ascensor de la calle Dacia reparado, luego no  ·  ',
  );
const ticker = (g: Pen, t: number) => {
  box(g, '#8e2420', 0, FLOOR, W, 20);
  box(g, '#e0c88c', 0, FLOOR, W, 1.4);
  const words = TICKER();
  g.font = 'bold 12px Arial, "Liberation Sans", sans-serif';
  g.textAlign = 'left';
  g.fillStyle = '#f6ecd4';
  const long = g.measureText(words).width;
  const x = 46 - wrap(t * 34, long);
  g.fillText(words, x, FLOOR + 14.5);
  g.fillText(words, x + long, FLOOR + 14.5);
  // l'orologio dello studio
  box(g, '#14161c', 0, FLOOR, 42, 20);
  const day = wrap(t, 86400);
  const two = (n: number) => String(floor(n)).padStart(2, '0');
  P.text(
    g,
    '#e8cf52',
    `${two(day / 3600)}${t % 1 < 0.6 ? ':' : ' '}${two((day % 3600) / 60)}`,
    21,
    FLOOR + 14.5,
    13,
    'center',
    36,
  );
};
const logo = (g: Pen) => {
  dot(g, '#e0c88c', 273, 15, 9);
  dot(g, '#8e2420', 273, 15, 7);
  P.text(g, '#f6ecd4', 'TC', 273, 18.4, 9, 'center', 14);
};
const caption = (g: Pen, big: string, small: string, s: number, tag = '') => {
  // dopo un po' si toglie, e si vede cosa c'è sotto
  const k = smooth(s * 2) * (1 - smooth(s, 6, 6.4));
  if (k <= 0) return;
  box(g, '#8e2420', 14, 136, 5, 31);
  box(g, '#141a2ce8', 19, 136, 255 * k, 31);
  if (k < 1) return;
  if (tag) {
    box(g, '#e0c88c', 19, 124, 9 + tag.length * 6.4, 12);
    P.text(g, '#141a2c', tag, 23, 133.4, 9.5);
  }
  P.text(g, '#f6ecd4', big, 26, 150, 13.5, 'left', 242);
  P.text(g, '#dcc888', small, 26, 162.5, 11, 'left', 242);
};
/** un servizio: sotto il nastro e il marchio ci sono sempre */
const report =
  (shot: Shot): Shot =>
  (g, s, k, t) => {
    shot(g, s, k, t);
    logo(g);
    ticker(g, t);
  };

/** i continenti: longitudine, latitudine (radianti) e grandezza di ogni macchia */
const EARTH = [
  0, 0.75, 0.13, 0.2, 0.85, 0.17, 0.15, 0.95, 0.12, 0.45, 0.9, 0.2, 0.75, 0.95, 0.24, 1.1, 1, 0.24,
  1.5, 1, 0.24, 1.9, 1, 0.22, 2.3, 1.05, 0.16, 0.7, 0.62, 0.17, 1.05, 0.65, 0.22, 1.35, 0.42, 0.16,
  1.38, 0.26, 0.08, 1.75, 0.58, 0.22, 1.85, 0.3, 0.1, 0.05, 0.35, 0.2, 0.35, 0.3, 0.22, 0.5, 0.1,
  0.18, 0.35, -0.12, 0.17, 0.42, -0.35, 0.14, 0.36, -0.52, 0.1, 2.3, -0.42, 0.18, 2.5, -0.5, 0.15,
  2.05, 0, 0.08, 4.3, 0.95, 0.24, 4.7, 0.9, 0.22, 4.45, 0.7, 0.2, 4.75, 0.65, 0.15, 4.5, 0.42, 0.1,
  5.1, 0, 0.17, 5.35, -0.15, 0.2, 5.2, -0.4, 0.13, 5.1, -0.7, 0.08,
];
const globe = (g: Pen, x: number, y: number, r: number, t: number) => {
  dot(g, '#2f5f8a', x, y, r);
  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.clip();
  // terre alla buona, a macchie, che girano
  for (let i = 0; i < EARTH.length; i += 3) {
    const [lon, lat, big] = [EARTH[i]!, EARTH[i + 1]!, EARTH[i + 2]!];
    const a = wrap(lon + t * 0.9, TAU) - PI;
    const flat = cos(a);
    if (flat > 0)
      dot(
        g,
        i % 2 ? '#b8a860' : '#aa9c56',
        x + sin(a) * r * cos(lat),
        y - sin(lat) * r,
        flat * big * r,
        big * r * 0.8,
      );
  }
  g.strokeStyle = '#a8c8d877';
  g.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    const a = wrap((i * PI) / 6 + t * 0.9, PI) - PI / 2;
    g.beginPath();
    g.ellipse(x, y, abs(sin(a)) * r, r, 0, 0, TAU);
    g.stroke();
  }
  for (const l of [-0.6, 0, 0.6]) line(g, '#a8c8d877', 1, x - r, y + l * r, x + r, y + l * r);
  dot(g, '#00000040', x + r * 0.9, y + r * 0.35, r * 0.95, r * 1.3);
  g.restore();
};
const max0 = (v: number) => Math.max(0, v);

const intro: Shot = (g, s, _k, t) => {
  P.bands(g, 0, P.H, '#12203e', '#182a4e', '#20365e', '#182a4e', '#12203e');
  for (let i = 0; i < 9; i++)
    poly(
      g,
      '#ffffff0d',
      i * 46 - wrap(t * 30, 46),
      0,
      i * 46 + 16 - wrap(t * 30, 46),
      0,
      i * 46 - 44 - wrap(t * 30, 46),
      P.H,
      i * 46 - 60 - wrap(t * 30, 46),
      P.H,
    );
  const inn = smooth(s, 0, 1.6);
  const [x, y, r] = [144, mix(96, 74, smooth(s, 1.6, 2.4)), mix(140, 52, inn)];
  globe(g, x, y, r, s * 1.6);
  // un anello che passa davanti e dietro, con una spia rossa su Chișinău
  g.strokeStyle = '#d8b04c';
  g.lineWidth = 5;
  g.beginPath();
  g.ellipse(x, y + 4, r * 1.5, r * 0.32, -0.12, 0, PI);
  g.stroke();
  const a = s * 4;
  if (sin(a) > 0) dot(g, '#f0523c', x + cos(a) * r * 1.5, y + 4 + sin(a) * r * 0.32, 5);
  const word = 'ACTUALITĂȚI';
  g.font = 'bold 32px Arial, "Liberation Sans", sans-serif';
  g.textAlign = 'left';
  const starts = [...word].map((_, i) => g.measureText(word.slice(0, i)).width + i);
  const left = 144 - (g.measureText(word).width + word.length) / 2;
  for (let i = 0; i < word.length; i++) {
    const k = smooth(s, 2 + i * 0.09, 2.3 + i * 0.09);
    if (k > 0)
      P.outlined(
        g,
        '#f6ecd4',
        word[i]!,
        left + starts[i]!,
        mix(210, 158, k),
        32,
        'left',
        '#8e2420',
        40,
      );
  }
  if (s > 3.5)
    P.text(
      g,
      '#d8b04c',
      L(
        'TELECODRU · le notizie, quando c’è corrente',
        'TELECODRU · the news, power permitting',
        'TELECODRU · las noticias, si hay luz',
      ),
      144,
      178,
      11.5,
      'center',
      264,
    );
};

const AURICA: Look = {
  top: '#7c2440',
  shirt: '#eee4cc',
  skin: '#dcae8c',
  hair: '#8a4a28',
  style: 'perm',
};
const VASILE: Look = {
  top: '#4a5060',
  shirt: '#e4dcc4',
  tie: '#8e2420',
  skin: '#cf9d78',
  hair: '#3a342e',
  style: 'short',
  moustache: true,
  glasses: true,
};
const talking = (t: number) =>
  clamp(0.45 + sin(t * 12) * 0.4 + sin(t * 7.1) * 0.35) * (wrap(t, 3.4) > 3 ? 0 : 1);
const blink = (t: number, n: number) => wrap(t + n, 3.7) < 0.17;

const studio = (g: Pen, t: number) => {
  box(g, NAVY, 0, 0, W, FLOOR);
  for (let i = 0; i < 8; i++) box(g, '#24375e', wrap(i * 44 + t * 5, 352) - 44, 0, 16, 140);
  // la città finta dietro, una lampadina manca
  for (let i = 0; i < 13; i++) {
    const h = 26 + chance(i) * 34;
    box(g, '#131f38', i * 24 - 8, 128 - h, 21, h);
    for (let w = 0; w < 6; w++)
      if (chance(i * 8 + w) > 0.45)
        box(g, '#c8a850', i * 24 - 4 + (w % 2) * 8, 134 - h + floor(w / 2) * 9, 4, 4);
  }
};
const desk = (g: Pen) => {
  poly(g, '#6a4a30', 0, 140, W, 140, W, FLOOR, 0, FLOOR);
  box(g, '#8a6440', 0, 138, W, 5);
  for (let i = 0; i < 7; i++) box(g, '#5c3f28', 20 + i * 42, 146, 2, 30);
};
const window_ = (g: Pen, x: number, y: number, w: number, h: number, draw: () => void) => {
  box(g, '#d8b04c', x - 2, y - 2, w + 4, h + 4);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  draw();
  g.restore();
};

const HANDS = '#dcae8c';
const headlines: Shot = (g, s, _k, t) => {
  studio(g, t);
  const n = Math.min(2, floor(s / 3.6));
  window_(g, 154, 28, 108, 74, () => {
    g.save();
    g.translate(154, 28);
    g.scale(0.4, 0.42);
    [hail, trolley, wanted][n]!(g, (s % 3.6) * 0.16, 0, t);
    g.restore();
    box(g, '#141a2c', 154, 86, 108, 16);
    P.text(
      g,
      '#f6ecd4',
      [
        L('GRANDINE', 'HAIL', 'GRANIZO'),
        L('FILOBUS', 'TROLLEYBUS', 'TROLEBÚS'),
        L('RAPINA', 'ROBBERY', 'ATRACO'),
      ][n]!,
      208,
      98,
      12,
      'center',
      100,
    );
  });
  bust(
    g,
    84,
    74 + sin(t * 2.2) * 0.8,
    1.75,
    AURICA,
    { talk: talking(t), shut: blink(t, 0), brow: sin(t * 1.7) > 0.6 ? 1 : 0 },
    sin(t * 1.3) * 0.02,
  );
  desk(g);
  // fogli e mani
  poly(g, '#ece4cc', 56, 143, 104, 143, 110, 150, 50, 150);
  for (const e of [-1, 1]) dot(g, HANDS, 80 + e * 26, 145, 8, 5, e * 0.3);
  if (s > 1)
    caption(
      g,
      'Aurica STRUGUREL',
      L(
        'In studio, col cappotto sotto la scrivania',
        'In the studio, coat under the desk',
        'En el estudio, con el abrigo bajo la mesa',
      ),
      s - 1,
    );
};

/** la vigna: filari in prospettiva e chicchi come noci */
const FARMER: Look = {
  top: '#5c6a48',
  skin: '#b9805a',
  hair: '#8a857a',
  moustache: true,
  style: 'short',
};
const hail: Shot = (g, s, _k, t) => {
  P.bands(g, 0, 78, '#4c545c', '#5c646a', '#6c7474', '#808678');
  for (let i = 0; i < 6; i++)
    dot(
      g,
      i % 2 ? '#454c54' : '#58606a',
      wrap(i * 70 + s * 6, 400) - 50,
      12 + chance(i) * 12,
      46,
      16,
    );
  if (wrap(t, 4.3) < 0.18) {
    box(g, '#dfe4dc66', 0, 0, W, 80);
    line(g, '#f4f0d8', 2, 210, 0, 202, 26, 214, 34, 204, 70);
  }
  dot(g, '#66724e', 60, 92, 150, 24);
  dot(g, '#58643f', 240, 94, 140, 20);
  box(g, '#7a6a48', 0, 84, W, 90);
  for (let r = -5; r <= 5; r++) {
    // un filare: dal punto di fuga verso di noi, pali e foglie malconce
    const [x0, x1] = [150 + r * 15, 150 + r * 92];
    poly(g, '#5a4c34', x0, 84, x0 + 2, 84, x1 + 16, FLOOR, x1 - 16, FLOOR);
    for (let i = 1; i < 8; i++) {
      const k = (i / 7) ** 2;
      const [x, y, z] = [mix(x0, x1, k), mix(86, FLOOR + 6, k), mix(0.16, 1, k)];
      box(g, '#8a7450', x - z * 1.5, y - z * 34, z * 3, z * 34);
      for (let j = 0; j < 4; j++)
        dot(
          g,
          (i + j) % 3 ? '#5e7236' : '#7c7a3a',
          x + (chance(i * 9 + j + r) - 0.5) * 26 * z,
          y - z * (13 + j * 6),
          z * 8,
          z * 5.5,
        );
      if (chance(i + r * 3) > 0.5) dot(g, '#4c2c50', x + 4 * z, y - 12 * z, 3 * z, 4.6 * z);
    }
  }
  for (let i = 0; i < 40; i++)
    dot(
      g,
      '#e8ece8',
      chance(i + 90) * W,
      100 + chance(i + 60) * 72,
      1 + chance(i) * 1.6,
      1 + chance(i),
    );
  // il contadino sotto la bacinella
  const duck = abs(sin(t * 7)) * 1.6;
  bust(
    g,
    78,
    92 + duck,
    1.25,
    FARMER,
    { talk: talking(t + 1), brow: 1.2, shut: blink(t, 1), look: sin(t) },
    0,
  );
  P.line(g, '#5c6a48', 13, 40, 142, 38, 108, 44, 84 + duck);
  dot(g, '#b9805a', 45, 80 + duck, 6);
  P.line(g, '#5c6a48', 13, 116, 142, 118, 108, 112, 84 + duck);
  dot(g, '#b9805a', 111, 80 + duck, 6);
  poly(g, '#a8bcc0', 38, 80 + duck, 118, 80 + duck, 108, 56 + duck, 48, 56 + duck);
  dot(g, '#8ca2a8', 78, 80 + duck, 41, 5);
  dot(g, '#c0d0d2', 78, 56 + duck, 30, 4);
  for (let i = 0; i < 46; i++) {
    const fall = wrap(t * (1.3 + chance(i) * 0.5) + chance(i + 7), 1);
    const x = chance(i + 3) * 330 - 20 - fall * 26;
    const y = fall * 180;
    if (x > 42 && x < 114 && y > 56) continue;
    line(g, '#dfe6e477', 1.2, x + 3, y - 12, x, y);
    dot(g, '#f2f4ee', x, y, 1.6 + chance(i + 11) * 1.8);
  }
  for (let i = 0; i < 4; i++) {
    // i chicchi che rimbalzano sulla bacinella
    const k = wrap(t * 2.3 + i * 0.27, 1);
    dot(g, '#f2f4ee', 56 + i * 15 + (i - 1.5) * k * 16, 54 + duck - sin(k * PI) * 16, 2.4);
  }
  if (s > 0.6)
    caption(
      g,
      L(
        'Grandine sui vigneti: chicchi come noci',
        'Hail on the vineyards: big as walnuts',
        'Granizo en los viñedos: como nueces',
      ),
      L(
        'Il contadino: «Le noci quest’anno sono così»',
        'Farmer: “Walnuts are this big this year”',
        'El campesino: «Este año las nueces son así»',
      ),
      s - 0.6,
      'COJUȘNA',
    );
};

const PASSENGERS: Kit[] = [
  { shirt: '#6a3648', shorts: '#4a4440', socks: '#4a4440', hair: '#b43c34', long: true },
  { shirt: '#4a5866', shorts: '#2c2c30', socks: '#2c2c30', hair: '#4a4238', long: true },
  { shirt: '#7a6a48', shorts: '#3a342e', socks: '#3a342e', hair: '#8a857a', long: true },
];
/** il filobus fermo, le pertiche giù dai fili, e chi spinge */
const trolley: Shot = (g, s, _k, t) => {
  P.bands(g, 0, 60, '#8a98a0', '#a0aaa8', '#b4b6a8');
  box(g, '#8f8c82', 0, 48, W, 74);
  const push = s * 1.6;
  for (let i = 0; i < 5; i++) {
    const x = i * 66 - 12 - push;
    box(g, i % 2 ? '#a8a292' : '#97948a', x, 18 + (i % 3) * 6, 62, 110);
    for (let w = 0; w < 16; w++)
      box(
        g,
        chance(i * 20 + w) > 0.84 ? '#d8c27a' : '#5c666c',
        x + 6 + (w % 4) * 14,
        26 + (i % 3) * 6 + floor(w / 4) * 18,
        8,
        10,
      );
  }
  box(g, '#8a8478', 0, 118, W, 8);
  box(g, '#5e5e60', 0, 126, W, 50);
  for (let i = 0; i < 6; i++) box(g, '#c8c0a4', i * 60 - push, 160, 30, 3);
  for (const y of [14, 20]) line(g, '#26262a', 1.2, 0, y, W, y - 3);
  box(g, '#4c4c50', 270 - push, 0, 4, 126);
  const jolt = abs(sin(t * 3)) * 0.8;
  const x = 74 + push;
  // la cassa: bianca e celeste, com'erano quelli veri della città
  dot(g, '#00000044', x + 84, 141, 92, 4);
  box(g, '#d8d0b8', x, 52 - jolt, 168, 44);
  box(g, '#4c7c94', x, 92 - jolt, 168, 38);
  box(g, '#e4dcc4', x, 48 - jolt, 168, 6);
  box(g, '#7a3a2c', x + 98, 97 - jolt, 24, 3);
  for (let i = 0; i < 5; i++) {
    box(g, '#33424c', x + 6 + i * 26, 60 - jolt, 22, 27);
    box(g, '#5c7480', x + 6 + i * 26, 60 - jolt, 22, 6);
    if (i !== 2) {
      // facce al finestrino
      dot(g, '#c0967a', x + 17 + i * 26, 78 - jolt, 5, 6);
      box(
        g,
        ['#8a857a', '#3a2a20', '', '#b43c34', '#4a4238'][i]!,
        x + 12 + i * 26,
        71 - jolt,
        10,
        4,
      );
    }
  }
  box(g, '#33424c', x + 138, 58 - jolt, 26, 34);
  box(g, '#24303a', x + 56, 60 - jolt, 24, 66);
  box(g, '#5c7480', x + 67, 60 - jolt, 2, 66);
  box(g, '#14161c', x + 132, 49 - jolt, 32, 9);
  P.text(g, '#e8b83c', '8 GARA', x + 148, 56.4 - jolt, 8, 'center', 28);
  box(g, '#e8dca0', x + 160, 112 - jolt, 7, 6);
  for (const e of [32, 134]) {
    dot(g, '#1c1c20', x + e, 129, 12);
    dot(g, '#8a8880', x + e, 129, 5.5);
  }
  // una pertica pende, l'altra fa scintille
  line(g, '#2c2c30', 2, x + 70, 48 - jolt, x - 6, 28 + sin(t * 3) * 3);
  line(g, '#2c2c30', 2, x + 76, 48 - jolt, x + 6, 19);
  if (chance(floor(t * 12)) > 0.5)
    for (let i = 0; i < 6; i++)
      dot(
        g,
        i % 2 ? '#f8f0c0' : '#8cc8f0',
        x + 6 + (chance(i + floor(t * 12)) - 0.5) * 22,
        19 + chance(i * 3 + floor(t * 12)) * 16,
        1.8,
      );
  // chi spinge, piegato in avanti
  PASSENGERS.forEach((kit, i) => {
    const px = x - 14 - i * 19;
    man(g, px, 146 + (i % 2) * 6, 58, kit, 'run', t * 3 + i * 1.3, 1, 0.3);
    line(g, kit.shirt, 6, px + 12, 104 + (i % 2) * 6, px + 26, 102 + (i % 2) * 6);
  });
  if (s > 0.6)
    caption(
      g,
      L(
        'Filobus 8 guasto da giovedì',
        'Trolleybus 8 out of order since Thursday',
        'Trolebús 8 averiado desde el jueves',
      ),
      L(
        'I passeggeri spingono. Il biglietto si paga lo stesso',
        'Passengers push. The fare still applies',
        'Los pasajeros empujan. El billete se paga igual',
      ),
      s - 0.6,
      'CHIȘINĂU',
    );
};

/** i fotofit: tre fasce di facce diverse che non combaciano mai */
const FACES: Look[] = [
  {
    top: '#3a3c44',
    skin: '#d0a07c',
    hair: '#2c2018',
    moustache: true,
    hat: 'flat',
    hatColor: '#4a4238',
  },
  { top: '#5a4a3a', skin: '#c08c66', hair: '#a87a40', style: 'perm', glasses: true },
  { top: '#46543c', skin: '#dcb492', hair: '#1c1814', style: 'bald' },
  { top: '#6a3648', skin: '#b9805a', hair: '#8a857a', style: 'bun', moustache: true },
];
const identikit = (g: Pen, x: number, y: number, n: number, t: number) => {
  box(g, '#e4dcc4', x, y, 74, 92);
  box(g, '#b8ae94', x + 5, y + 5, 64, 68);
  const cuts = [y + 5, y + 33, y + 45, y + 73];
  for (let i = 0; i < 3; i++) {
    const f = floor(t / 1.6 + n * 0.37 + i * 0.33);
    g.save();
    g.beginPath();
    g.rect(x + 5, cuts[i]!, 64, cuts[i + 1]! - cuts[i]!);
    g.clip();
    bust(
      g,
      x + 37 + (chance(f + i * 5 + n) - 0.5) * 7,
      y + 38,
      1.25 + (chance(f + n * 3 + i) - 0.5) * 0.3,
      FACES[floor(chance(f * 3 + i * 7 + n * 11) * 4)]!,
      { brow: -1 },
    );
    g.restore();
    if (i) line(g, '#6a6454', 0.8, x + 5, cuts[i]!, x + 69, cuts[i]!);
  }
  P.text(g, '#4a2420', `Nr. ${n + 1}`, x + 37, y + 86, 11, 'center', 60);
};
const wanted: Shot = (g, s, _k, t) => {
  box(g, '#7c8478', 0, 0, W, FLOOR);
  for (let i = 0; i < 40; i++) box(g, '#727a6e', chance(i) * W, chance(i + 40) * FLOOR, 14, 2);
  box(g, '#3c4a5c', 0, 0, W, 26);
  P.text(
    g,
    '#e8dcb8',
    L('MILIZIA · RICERCATI', 'POLICE · WANTED', 'MILICIA · SE BUSCAN'),
    132,
    18.5,
    15,
    'center',
    210,
  );
  for (let i = 0; i < 3; i++) {
    const swing = sin(t * 1.4 + i) * 0.012;
    at(g, 52 + i * 92, 30, 1, 1, swing, () => identikit(g, -37, 2, i, t));
    dot(g, '#a8322c', 52 + i * 92, 34, 2.6);
  }
  if (s > 0.6)
    caption(
      g,
      L(
        'Svaligiato un appartamento: 3 fotofit',
        'Flat burgled: 3 photofits released',
        'Piso desvalijado: 3 retratos robot',
      ),
      L(
        'I testimoni concordano: «Avevano una faccia»',
        'Witnesses agree: “They had a face”',
        'Los testigos coinciden: «Tenían cara»',
      ),
      s - 0.6,
      'BOTANICA',
    );
};
/** la rapina rifatta coi pupazzi del telegiornale: si vede chi porta via il frigorifero */
const CROOKS: Kit[] = [
  { shirt: '#2c2e36', shorts: '#26262a', socks: '#26262a', hair: '#1c1c20', long: true },
  { shirt: '#4a3a2c', shorts: '#2c2c30', socks: '#2c2c30', hair: '#3a2a20', long: true },
];
const heist: Shot = (g, s, _k, t) => {
  box(g, '#242a3c', 0, 0, W, FLOOR);
  dot(g, '#e8dcb0', 236, 26, 10);
  g.save();
  g.translate(0, -20);
  box(g, '#4c4a50', 20, 6, 190, 134);
  for (let i = 0; i < 15; i++) {
    const lit = i === 7 || i === 3;
    const [x, y] = [32 + (i % 5) * 36, 18 + floor(i / 5) * 34];
    box(g, '#3c3a40', x - 2, y - 2, 24, 24);
    box(g, lit ? '#f0d080' : '#1c2230', x, y, 20, 20);
    if (i === 7)
      bust(
        g,
        x + 10,
        y + 9,
        0.36,
        { top: '#8a5a68', style: 'bun', hair: '#8a857a' },
        { talk: talking(t) },
      );
    if (i === 7) box(g, '#4c4a50', x - 4, y + 22, 28, 9);
  }
  box(g, '#2c2a2c', 96, 104, 26, 36);
  box(g, '#3c3c40', 0, 140, W, 60);
  const x = mix(104, 236, smooth(s, 0.4, 5.4));
  const hop = abs(sin(t * 7)) * 2;
  // il furgone aspetta
  box(g, '#6a6c60', 238, 96, 60, 42);
  box(g, '#14161c', 240, 100, 26, 34);
  dot(g, '#141418', 262, 140, 9);
  man(g, x + 24, 150, 50, CROOKS[0]!, 'run', t * 9, 1);
  man(g, x - 26, 150, 50, CROOKS[1]!, 'run', t * 9 + 2, 1);
  at(g, x, 128 - hop, 1, 1, sin(t * 7) * 0.05 + PI / 2, () => {
    bar(g, '#e0dccc', -10, -27, 20, 54);
    bar(g, '#a8a698', -10, -8, 20, 1.4);
    bar(g, '#7a7870', 6, -4, 2, 12);
    bar(g, '#7a7870', 6, -20, 2, 8);
  });
  g.restore();
  P.text(g, '#e8cf52', 'RECONSTITUIRE', 12, 15, 11);
  caption(
    g,
    L(
      'Ricostruzione. I ladri veri erano più veloci',
      'Reconstruction. The real thieves were faster',
      'Reconstrucción. Los de verdad corrían más',
    ),
    L(
      'Rubato un frigorifero, con la cena dentro',
      'One fridge stolen, dinner still inside',
      'Robado un frigorífico, con la cena dentro',
    ),
    s,
    'BOTANICA',
  );
};

const reader: Shot = (g, s, _k, t) => {
  studio(g, t + 40);
  window_(g, 22, 24, 104, 70, () => {
    box(g, '#2c4a3c', 22, 24, 104, 70);
    for (let i = 0; i < 6; i++) line(g, '#ffffff1c', 1, 22, 34 + i * 12, 126, 34 + i * 12);
    const p: number[] = [];
    for (let i = 0; i <= 12; i++) p.push(24 + i * 8, 40 + i * 3.4 + chance(i) * 8);
    const shown = max0(Math.min(26, 2 * floor(s * 5)));
    if (shown > 2) line(g, '#e05240', 2.4, ...p.slice(0, shown));
    P.text(g, '#f0e0a0', 'LEU', 74, 90, 13, 'center', 90);
  });
  bust(
    g,
    208,
    74 + sin(t * 2) * 0.8,
    1.75,
    VASILE,
    { talk: talking(t), shut: blink(t, 2), look: wrap(t, 5) > 4 ? -1.6 : 0 },
    sin(t * 1.1) * 0.02,
  );
  desk(g);
  poly(g, '#ece4cc', 184, 143, 232, 143, 238, 150, 178, 150);
  for (const e of [-1, 1]) dot(g, '#cf9d78', 208 + e * 26, 145, 8, 5, e * 0.3);
  // il bicchiere, che non è acqua
  box(g, '#c8d4d055', 146, 126, 12, 16);
  box(g, '#8c2c4488', 146, 132, 12, 10);
  if (s > 0.8)
    caption(
      g,
      'Vasile PRISACARU',
      L('Economia: ha 11 lei', 'Economics: he has 11 lei', 'Economía: tiene 11 lei'),
      s - 0.8,
    );
};

/** il chiosco del cambio: il tabellone gira mentre la fila aspetta */
const exchange: Shot = (g, s, _k, t) => {
  box(g, '#a09a8a', 0, 0, W, FLOOR);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5; j++) box(g, '#948e7e', i * 36 + (j % 2) * 18 - 18, j * 30, 34, 28);
  box(g, '#7a7468', 0, 146, W, 30);
  box(g, '#33506a', 146, 14, 122, 134);
  box(g, '#e0c050', 146, 14, 122, 17);
  P.text(g, '#26303c', 'SCHIMB VALUTAR', 202, 27, 11.5, 'center', 104);
  box(g, '#14161c', 154, 36, 106, 46);
  const steps = floor(s / 1.5);
  const flip = clamp(wrap(s, 1.5) / 0.3);
  const rows = [
    ['USD', 4.6 + steps * 0.01],
    ['DEM', 3.02 + steps * 0.01],
  ] as const;
  rows.forEach(([name, v], i) => {
    P.text(g, '#e8dcb8', name, 160, 54 + i * 21, 14);
    P.text(
      g,
      flip < 1 && steps ? '#f0523c' : '#7fe08c',
      v.toFixed(2),
      254,
      54 + i * 21 - (steps ? (1 - flip) * 4 : 0),
      16,
      'right',
      50,
    );
  });
  box(g, '#1c242c', 180, 90, 54, 34);
  bust(
    g,
    207,
    107,
    0.72,
    { top: '#8a5a68', style: 'perm', hair: '#c8a04c', skin: '#dcae8c' },
    { shut: wrap(t, 5) < 2.6, talk: wrap(t, 5) < 2.6 ? 0.2 : 0 },
  );
  for (let i = 0; i < 6; i++) box(g, '#5a6a78', 182 + i * 10, 90, 2, 34);
  box(g, '#8a8478', 174, 124, 66, 5);
  const queue: Kit[] = [
    { shirt: '#5c6a48', shorts: '#3a342e', socks: '#3a342e', hair: '#4a4238', long: true },
    { shirt: '#7c2440', shorts: '#3c3440', socks: '#3c3440', hair: '#d8d0b8', long: true },
    { shirt: '#4a5866', shorts: '#26262a', socks: '#26262a', hair: '#241a14', long: true },
    { shirt: '#8a7450', shorts: '#4a4440', socks: '#4a4440', hair: '#8a857a', long: true },
  ];
  queue.forEach((kit, i) =>
    man(g, 136 - i * 33, 156, 96 - i * 3, kit, 'stand', 0, i === 2 && wrap(s, 4) > 2.4 ? -1 : 1),
  );
  // il primo ha un sacco di banconote
  dot(g, '#a89a6c', 150, 132, 12, 14);
  poly(g, '#a89a6c', 145, 120, 155, 120, 158, 113, 142, 113);
  P.text(g, '#4a4030', 'LEI', 150, 136, 9, 'center', 20);
  if (s > 0.6)
    caption(
      g,
      L(
        'Il leu scivola. La fila no',
        'The leu slides. The queue does not',
        'El leu resbala. La cola no',
      ),
      L(
        'Chi arriva alla cassa ricomincia i conti',
        'Reach the window, start counting again',
        'Quien llega a la ventanilla vuelve a contar',
      ),
      s - 0.6,
      'CENTRU',
    );
};

/** confine alla buona: longitudine e latitudine in centesimi di grado */
const LAND = [
  2662, 4825, 2700, 4836, 2760, 4848, 2810, 4824, 2842, 4815, 2890, 4796, 2920, 4775, 2915, 4745,
  2958, 4732, 2960, 4696, 2990, 4680, 2995, 4650, 3010, 4640, 2960, 4640, 2895, 4645, 2893, 4625,
  2897, 4600, 2870, 4585, 2850, 4550, 2820, 4547, 2812, 4560, 2815, 4610, 2823, 4660, 2800, 4700,
  2775, 4730, 2740, 4765, 2720, 4785, 2695, 4810,
];
const onMap = (lon: number, lat: number): [number, number] => [
  150 + (lon - 2820) * 0.345,
  88 - (lat - 4700) * 0.5,
];
const TOWNS = [
  ['BĂLȚI', 2782, 4752, 25, 0],
  ['CHIȘINĂU', 2875, 4690, 27, 1],
  ['CAHUL', 2826, 4592, 30, 2],
  ['SOROCA', 2815, 4814, 22, 3],
] as const;
const weather: Shot = (g, s, _k, t) => {
  P.bands(g, 0, FLOOR, '#3c6a80', '#447488', '#4c7e90');
  for (let i = 0; i < 7; i++) line(g, '#ffffff14', 1, 0, i * 28, W, i * 28);
  const edge: number[] = [];
  const under: number[] = [];
  for (let i = 0; i < LAND.length; i += 2) {
    const [x, y] = onMap(LAND[i]!, LAND[i + 1]!);
    edge.push(x, y);
    under.push(x + 3, y + 4);
  }
  poly(g, '#1c344488', ...under);
  poly(g, '#a8a45c', ...edge);
  line(g, '#e8e0b4', 1.4, ...edge, edge[0]!, edge[1]!);
  const spin = t * 0.6;
  TOWNS.forEach(([name, lon, lat, deg, kind], i) => {
    if (s < 0.8 + i * 0.7) return;
    const [x, y] = onMap(lon, lat);
    const pop = 1 + 0.3 * Math.exp(-(s - 0.8 - i * 0.7) * 5);
    at(g, x, y - 5, pop, pop, 0, () => {
      if (kind === 2 || kind === 1) {
        for (let r = 0; r < 8; r++)
          line(
            g,
            '#f0c040',
            1.8,
            cos(spin + r * 0.785) * 8,
            sin(spin + r * 0.785) * 8,
            cos(spin + r * 0.785) * 12,
            sin(spin + r * 0.785) * 12,
          );
        dot(g, '#f4d060', 0, 0, 6.6);
      }
      if (kind !== 2) {
        const [cx, cy] = kind === 1 ? [6, 4] : [0, 0];
        for (const [a, b, r] of [
          [-6, 1, 5],
          [0, -3, 6.4],
          [6, 1, 5],
        ] as const)
          dot(g, kind === 3 ? '#8a929a' : '#e8ecea', cx + a, cy + b, r);
        box(g, kind === 3 ? '#8a929a' : '#e8ecea', cx - 7, cy, 14, 6);
        if (kind === 3)
          for (let r = 0; r < 4; r++)
            dot(g, '#f2f4ee', -6 + r * 4, 9 + wrap(t * 16 + r * 5, 9), 1.5);
      }
    });
    P.outlined(g, '#f6ecd4', `${deg}°`, x + 15, y, 14, 'left', '#1c2c38');
    P.outlined(g, '#e0d8b4', name, x + 15, y + 10, 9, 'left', '#1c2c38');
  });
  // la signorina del meteo indica la zona giusta, quasi sempre
  const town = TOWNS[Math.min(3, floor(max0(s - 0.8) / 0.7))]!;
  const late = s > 4;
  const [tx, ty] = late
    ? onMap(2820, mix(4590, 4816, 0.5 + sin(s * 1.4) * 0.5))
    : onMap(town[1], town[2]);
  const reach = 0.42;
  bust(
    g,
    52,
    70,
    1.4,
    { top: '#c8883c', skin: '#dcae8c', hair: '#2c2028', style: 'long' },
    { talk: talking(t + 2), shut: blink(t, 3), look: 1.3, smile: true },
    0.02,
  );
  const [hx, hy] = [mix(80, tx, reach), mix(112, ty, reach)];
  line(g, '#b87a34', 13, 86, 120, mix(86, hx, 0.55), 118);
  line(g, '#c8883c', 11, mix(86, hx, 0.55), 118, hx, hy);
  dot(g, '#dcae8c', hx + 3, hy, 5);
  line(g, '#8a5a34', 2, hx + 4, hy, mix(hx, tx, 0.72), mix(hy, ty, 0.72));
  if (s > 4)
    caption(
      g,
      L(
        'Domani: sole, poi grandine, poi sole',
        'Tomorrow: sun, then hail, then sun',
        'Mañana: sol, luego granizo, luego sol',
      ),
      L(
        'Portare ombrello, elmetto e crema',
        'Bring an umbrella, a helmet and sun cream',
        'Lleven paraguas, casco y crema solar',
      ),
      s - 4,
      'METEO',
    );
};

/** i saluti, poi salta la luce: restano gli occhi e una candela */
const goodbye: Shot = (g, s, _k, t) => {
  const OUT = 4;
  const dark = s > OUT || (s > OUT - 0.7 && chance(floor(t * 12)) > 0.5);
  if (!dark) {
    studio(g, t);
    bust(g, 88, 78, 1.5, AURICA, {
      talk: s < 3 ? talking(t) : 0,
      shut: blink(t, 0),
      brow: s > 3 ? 1.6 : 0,
      look: s > 3 ? 1 : 0,
    });
    bust(g, 204, 78, 1.5, VASILE, {
      smile: true,
      shut: blink(t, 2),
      look: s > 3 ? -1 : 0,
      brow: s > 3 ? 1.6 : 0,
    });
    desk(g);
    if (s > 0.4)
      caption(
        g,
        L('Grazie per averci seguito', 'Thank you for watching', 'Gracias por acompañarnos'),
        L('Per chi aveva la corrente', 'Those of you who had power', 'A quienes tenían luz'),
        s - 0.4,
      );
    ticker(g, t);
    return;
  }
  box(g, '#08090e', 0, 0, W, P.H);
  const q = s - OUT;
  const wink = wrap(q, 1.7) < 0.15;
  for (const x of [88, 204])
    for (const e of [-7.5, 7.5]) {
      if (wink) continue;
      dot(g, '#e8e2d0', x + e, 78, 4.6, 3.4);
      dot(g, '#0c0c12', x + e + (x < 144 ? 1.6 : -1.6), 78, 2.2, 2.6);
    }
  if (q > 1.6) {
    // il fiammifero, poi la candela in mezzo alla scrivania
    const k = smooth(q, 1.6, 2.2) * (0.92 + chance(floor(t * 10)) * 0.12);
    g.globalAlpha = k;
    dot(g, '#3a2414', 146, 104, 120, 86);
    dot(g, '#5c3818', 146, 104, 74, 56);
    bust(
      g,
      88,
      78,
      1.5,
      { ...AURICA, skin: '#b0764c', top: '#3c1622', shirt: '#7a5a3c', hair: '#4a2614' },
      { shut: wink, look: 1.4 },
    );
    bust(
      g,
      204,
      78,
      1.5,
      {
        ...VASILE,
        skin: '#a46c44',
        top: '#26201e',
        shirt: '#78583a',
        tie: '#3c1212',
        hair: '#1c1410',
      },
      { shut: wink, look: -1.4, smile: true },
    );
    box(g, '#2c1a0e', 0, 138, W, 60);
    box(g, '#6a4422', 60, 138, 172, 3);
    box(g, '#d8c8a0', 142, 112, 8, 27);
    dot(g, '#f0a838', 146 + sin(t * 9), 104, 4, 8);
    dot(g, '#fbeeb4', 146 + sin(t * 9) * 0.6, 106, 2, 4.6);
    g.globalAlpha = 1;
  }
  if (q > 2.6)
    P.outlined(
      g,
      '#f0dca8',
      L(
        'Le notizie tornano con la corrente.',
        'News will resume when power does.',
        'Las noticias volverán con la luz.',
      ),
      W / 2,
      170,
      13.5,
    );
};

export const news: Show = reel(
  [5.6, intro],
  [10.8, report(headlines)],
  [9, report(hail)],
  [9, report(trolley)],
  [7.5, report(wanted)],
  [6.5, report(heist)],
  [5.5, report(reader)],
  [8.5, report(exchange)],
  [11, report(weather)],
  [9.5, goodbye],
);
