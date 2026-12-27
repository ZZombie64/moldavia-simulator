import { at, bar, bow, chance, dot, line, PI, poly, sin, cos, type Pen } from './pen';

// La gente della tv: mezzi busti visti da davanti e figure intere che corrono, tifano o si tuffano.

export interface Look {
  skin?: string;
  hair?: string;
  style?: 'short' | 'bald' | 'perm' | 'bun' | 'long';
  top: string;
  /** colletto della camicia (con la cravatta) */
  shirt?: string;
  tie?: string;
  moustache?: boolean;
  glasses?: boolean;
  /** cușma di pecora, basco o cappellino */
  hat?: 'cushma' | 'flat' | 'cap';
  hatColor?: string;
  scarf?: [string, string];
}
export interface Mood {
  /** bocca aperta, 0-1 */
  talk?: number;
  shut?: boolean;
  /** sopracciglia: su (spavento) o giù (rabbia) */
  brow?: number;
  look?: number;
  smile?: boolean;
}

/** Mezzo busto: l'origine è in mezzo al viso, la testa è alta circa 30. */
export const bust = (g: Pen, x: number, y: number, s: number, l: Look, m: Mood = {}, turn = 0) => {
  const skin = l.skin ?? '#d2a07c';
  const hair = l.hair ?? '#3a2a20';
  const { talk = 0, shut = false, brow = 0, look = 0 } = m;
  at(g, x, y, s, s, turn, () => {
    if (l.style === 'long') poly(g, hair, -14, -8, 14, -8, 17, 22, -17, 22);
    if (l.style === 'perm')
      for (const [a, b] of [
        [-13, 0],
        [13, 0],
        [-13, 9],
        [13, 9],
      ] as const)
        dot(g, hair, a, b, 6);
    // spalle, collo e colletto
    g.fillStyle = l.top;
    g.beginPath();
    g.moveTo(-34, 62);
    g.bezierCurveTo(-34, 28, -24, 25, -8, 20);
    g.lineTo(8, 20);
    g.bezierCurveTo(24, 25, 34, 28, 34, 62);
    g.fill();
    poly(g, '#00000030', -22, 62, -20, 40, -17, 62, 17, 62, 20, 40, 22, 62);
    bar(g, skin, -6, 8, 12, 15);
    poly(g, '#00000038', -6, 12, 6, 12, 6, 17, 0, 19, -6, 17);
    if (l.shirt) {
      poly(g, l.shirt, -8, 20, 0, 26, 8, 20, 11, 27, 0, 50, -11, 27);
      if (l.tie) poly(g, l.tie, -3, 26, 3, 26, 2, 31, 5, 52, -5, 52, -2, 31);
      line(g, '#00000045', 1, -10, 24, 0, 52, 10, 24);
    }
    if (l.scarf) {
      const [a, b] = l.scarf;
      bar(g, a, -14, 18, 28, 8);
      for (const i of [-10, -2, 6]) bar(g, b, i, 18, 4, 8);
      bar(g, a, 4, 24, 8, 26);
      for (const i of [28, 36, 44]) bar(g, b, 4, i, 8, 4);
    }
    // testa
    dot(g, skin, -11.5, 2, 2.6, 4);
    dot(g, skin, 11.5, 2, 2.6, 4);
    g.fillStyle = skin;
    g.beginPath();
    g.moveTo(-11.5, -6);
    g.bezierCurveTo(-12, 8, -8, 15.5, 0, 15.5);
    g.bezierCurveTo(8, 15.5, 12, 8, 11.5, -6);
    g.bezierCurveTo(11, -18, -11, -18, -11.5, -6);
    g.fill();
    dot(g, '#00000018', 7, 5, 4.5, 8);
    // capelli
    if (l.style === 'bald') for (const e of [-11, 11]) dot(g, hair, e, -2, 2.4, 5);
    else {
      g.fillStyle = hair;
      g.beginPath();
      g.moveTo(-12.6, 1);
      g.bezierCurveTo(-15, -20, 15, -20, 12.6, 1);
      g.bezierCurveTo(11, -7, 8, -9, 4, -8);
      g.bezierCurveTo(-2, -6.5, -8, -8, -12.6, 1);
      g.fill();
      if (l.style === 'bun') dot(g, hair, 0, -17, 6, 5);
      if (l.style === 'perm')
        for (let i = 0; i < 7; i++) dot(g, hair, -12 + i * 4, -9 - sin((i / 6) * PI) * 6, 5);
    }
    // occhi
    for (const e of [-5, 5]) {
      if (shut) line(g, '#3a2418', 1.2, e - 2.4, 0.4, e + 2.4, 0.4);
      else {
        dot(g, '#ece6d8', e, 0, 3, 2.1);
        dot(g, '#22242c', e + look, 0.1, 1.5, 1.8);
        line(g, '#4a3022', 0.9, e - 3, -1.4, e, -2.3, e + 3, -1.4);
      }
      const out = e > 0 ? 1 : -1;
      line(g, hair, 1.5, e - out * 2.6, -4.6 - brow, e + out * 3, -4.8 + brow * 0.4);
    }
    if (l.glasses) {
      g.strokeStyle = '#2a2018';
      g.lineWidth = 1.1;
      for (const e of [-5, 5]) g.strokeRect(e - 4, -3, 8, 6.4);
      line(g, '#2a2018', 1, -1, -0.5, 1, -0.5);
    }
    bow(g, '#00000055', 1.2, 0.5, 0, 3.4, 5.6, -0.6, 5.8);
    // bocca
    if (talk > 0.12) {
      dot(g, '#5a201c', 0, 10.4, 3.6, 0.8 + talk * 2.6);
      bar(g, '#e8e0d0', -2.2, 9.6 - talk * 1.7, 4.4, 1);
    } else if (m.smile) bow(g, '#7a3428', 1.4, -4, 9, 0, 12.6, 4, 9);
    else line(g, '#8a4438', 1.3, -3.2, 10.4, 3.2, 10.2);
    if (l.moustache) poly(g, hair, -6.5, 9.6, -3, 6.8, 0, 7.6, 3, 6.8, 6.5, 9.6, 2, 9, -2, 9);
    const hat = l.hatColor ?? '#2c2826';
    if (l.hat === 'cushma') {
      poly(g, hat, -13.5, -5, -11, -21, -2, -25, 7, -23, 12, -18, 13.5, -5);
      for (let i = 0; i < 16; i++)
        dot(
          g,
          i % 2 ? '#ffffff14' : '#0000002c',
          -10 + chance(i) * 20,
          -20 + chance(i + 40) * 13,
          2.2,
        );
    } else if (l.hat === 'flat') {
      dot(g, hat, 0, -10, 14.5, 6.5);
      poly(g, hat, -13, -8, 13, -8, 11, -4.5, -11, -4.5);
      line(g, '#00000050', 1, -11, -5, 11, -5);
    } else if (l.hat === 'cap') {
      dot(g, hat, 0, -11.5, 13, 8.5);
      poly(g, hat, -13, -11, 13, -11, 13.5, -6.5, 0, -8, -13.5, -6.5);
      line(g, '#00000048', 1.4, -12, -10.4, 0, -11.6, 12, -10.4);
    }
  });
};

export interface Kit {
  shirt: string;
  shorts: string;
  socks: string;
  skin?: string;
  hair?: string;
  /** tuta o giacca e pantaloni: niente pelle fra le maniche e i calzini */
  long?: boolean;
}
export type Pose = 'run' | 'stand' | 'kick' | 'cheer' | 'despair' | 'dive';

/** Figura intera: i piedi in (x, y), alta h pixel. dir: 1 guarda a destra, -1 a sinistra. */
export const man = (
  g: Pen,
  x: number,
  y: number,
  h: number,
  kit: Kit,
  pose: Pose,
  phase = 0,
  dir = 1,
  turn = 0,
) => {
  const skin = kit.skin ?? '#cf9d78';
  const u = h / 18;
  const small = h < 22;
  const [leg, sleeve] = kit.long ? [kit.shorts, kit.shirt] : [skin, skin];
  at(g, x, y, u * dir, u, turn * dir, () => {
    const run = pose === 'run';
    const hop = run ? abs1(sin(phase)) * 0.8 : 0;
    const lean = run ? 1.1 : 0;
    const [hipY, neckY] = [-8.6 - hop, -14.8 - hop];
    for (const side of [0, 1]) {
      const p = phase + side * PI;
      let thigh = run ? sin(p) * 0.85 : side ? 0.14 : -0.14;
      let knee = run ? Math.max(0, cos(p)) * 1.3 + 0.1 : 0;
      if (pose === 'kick')
        [thigh, knee] = side ? [1.15 - (1 - phase) * 2.1, (1 - phase) * 1.2] : [-0.3, 0.1];
      if (pose === 'dive') [thigh, knee] = side ? [0.5, 0.9] : [-0.1, 0.1];
      const [kx, ky] = [sin(thigh) * 4.2, hipY + cos(thigh) * 4.2];
      const [fx, fy] = [kx + sin(thigh - knee) * 4.4, ky + cos(thigh - knee) * 4.4];
      line(g, leg, small ? 2 : 1.7, 0, hipY, kx, ky);
      line(g, kit.socks, small ? 2 : 1.8, mid(kx, fx, 0.15), mid(ky, fy, 0.15), fx, fy);
      line(g, kit.shorts, small ? 2.8 : 2.7, 0, hipY, mid(0, kx, 0.55), mid(hipY, ky, 0.55));
      line(g, '#1a1814', 1.5, fx, fy, fx + 1.5, fy + 0.1);
    }
    const arm = (side: number) => {
      const p = phase + side * PI;
      let [ex, ey, wx, wy] = [-sin(p) * 2.6, 3, -sin(p) * 2.6 + 1.8, 4.2];
      if (pose === 'stand' || pose === 'kick')
        [ex, ey, wx, wy] = side ? [2.4, 2.6, 3.6, 4.6] : [-2.4, 2.6, -3.2, 4.8];
      if (pose === 'cheer')
        [ex, ey, wx, wy] = side
          ? [2.8, -2, 3.4 + sin(phase), -6]
          : [-2.8, -2, -3.4 - sin(phase), -6];
      if (pose === 'despair') [ex, ey, wx, wy] = side ? [3.8, -1, 1.2, -3] : [-3.8, -1, -1.2, -3];
      if (pose === 'dive') [ex, ey, wx, wy] = [side - 0.5, -3.5, side * 1.4 - 0.7, -7.5];
      line(g, kit.shirt, 1.9, lean, neckY + 0.8, lean + ex, neckY + 0.8 + ey);
      line(g, sleeve, 1.5, lean + ex, neckY + 0.8 + ey, lean + wx, neckY + 0.8 + wy);
      if (kit.long) dot(g, skin, lean + wx, neckY + 0.8 + wy, 0.9);
    };
    arm(0);
    poly(g, kit.shirt, lean - 2.5, neckY, lean + 2.5, neckY, 1.9, hipY + 0.6, -1.9, hipY + 0.6);
    if (pose !== 'despair') arm(1);
    dot(g, skin, lean + 0.3, neckY - 2, 1.7, 2);
    dot(g, kit.hair ?? '#30241c', lean - 0.1, neckY - 3, 1.8, 1.4);
    if (!small) dot(g, '#2a1c14', lean + 1.3, neckY - 2, 0.25, 0.35);
    if (pose === 'despair') arm(1);
  });
};
const abs1 = Math.abs;
const mid = (a: number, b: number, k: number) => a + (b - a) * k;
