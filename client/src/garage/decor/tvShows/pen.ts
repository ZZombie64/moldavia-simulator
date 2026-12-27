// I ferri del mestiere dei programmi in tv: matita, montaggio e una telecamera 3D povera. Tutto è funzione del tempo.

export const [W, H] = [288, 192];
export type Pen = CanvasRenderingContext2D;
export type Show = (g: Pen, t: number) => void;
/** un'inquadratura: s = secondi dallo stacco, k = quanto ne è passato (0-1), t = l'orologio */
export type Shot = (g: Pen, s: number, k: number, t: number) => void;
export type Pt = readonly [x: number, y: number];

export const { sin, cos, abs, floor, max, min, PI, hypot } = Math;
export const TAU = PI * 2;
export const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** da 0 a 1 mentre v va da a a b, morbido ai due capi */
export const smooth = (v: number, a = 0, b = 1) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
export const wrap = (v: number, n: number) => ((v % n) + n) % n;
/** un caso che non cambia: lo stesso numero dà sempre lo stesso risultato */
export const chance = (n: number) => {
  const s = sin(n * 127.1) * 43758.5;
  return s - floor(s);
};
export const pickOf = <T>(list: readonly T[], n: number) => list[floor(wrap(n, list.length))]!;

/** Il montaggio: le inquadrature una dietro l'altra, in tondo. */
export const reel = (...cuts: [seconds: number, shot: Shot][]): Show => {
  const total = cuts.reduce((sum, [len]) => sum + len, 0);
  return (g, t) => {
    let s = wrap(t, total);
    for (const [len, shot] of cuts) {
      if (s < len) return shot(g, s, s / len, t);
      s -= len;
    }
  };
};

/** rettangolo sui pixel interi */
export const box = (g: Pen, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
/** rettangolo esatto, per le figure ingrandite o girate */
export const bar = (g: Pen, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
export const dot = (g: Pen, c: string, x: number, y: number, r: number, ry = r, turn = 0) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, max(0, r), max(0, ry), turn, 0, TAU);
  g.fill();
};
const trace = (g: Pen, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
};
export const poly = (g: Pen, c: string, ...p: number[]) => {
  g.fillStyle = c;
  trace(g, p);
  g.fill();
};
export const line = (g: Pen, c: string, w: number, ...p: number[]) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  trace(g, p);
  g.stroke();
};
/** arco: una curva dal primo al terzo punto, tirata dal secondo */
export const bow = (
  g: Pen,
  c: string,
  w: number,
  ...p: [number, number, number, number, number, number]
) => {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(p[0], p[1]);
  g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
  g.stroke();
};
/** disegna in un posto, a una misura e girato */
export const at = (
  g: Pen,
  x: number,
  y: number,
  sx: number,
  sy: number,
  turn: number,
  draw: () => void,
) => {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(sx, sy);
  draw();
  g.restore();
};
/** fasce di colore dall'alto in basso: il cielo di un tubo che ha pochi colori */
export const bands = (g: Pen, y0: number, y1: number, ...colors: string[]) => {
  const h = (y1 - y0) / colors.length;
  colors.forEach((c, i) => box(g, c, 0, y0 + i * h, W, h + 1));
};

const FACE = 'Arial, "Liberation Sans", sans-serif';
type Align = 'left' | 'center' | 'right';
const font = (g: Pen, px: number, align: Align) => {
  g.font = `bold ${px}px ${FACE}`;
  g.textAlign = align;
};
/** scritta che non esce mai: se è lunga si stringe nello spazio che ha */
export const text = (
  g: Pen,
  c: string,
  s: string,
  x: number,
  y: number,
  px = 12,
  align: Align = 'left',
  room = align === 'left' ? W - 6 - x : align === 'right' ? x - 6 : 2 * min(x, W - x) - 10,
) => {
  font(g, px, align);
  g.fillStyle = c;
  g.fillText(s, x, y, room);
};
/** scritta col bordo scuro, che si legge su tutto */
export const outlined = (
  g: Pen,
  c: string,
  s: string,
  x: number,
  y: number,
  px: number,
  align: Align = 'center',
  edge = '#101014',
  room = align === 'center' ? 2 * min(x, W - x) - 12 : align === 'left' ? W - 8 - x : x - 8,
) => {
  font(g, px, align);
  g.strokeStyle = edge;
  g.lineWidth = px / 5 + 1;
  g.lineJoin = 'round';
  g.strokeText(s, x, y, room);
  g.fillStyle = c;
  g.fillText(s, x, y, room);
};
/** una riga lunga diventa due, spezzata allo spazio più vicino a metà */
export const twoLines = (s: string, most: number) => {
  if (s.length <= most) return [s];
  const mid = s.length / 2;
  let cut = -1;
  for (let i = 0; i < s.length; i++)
    if (s[i] === ' ' && (cut < 0 || abs(i - mid) < abs(cut - mid))) cut = i;
  return cut < 0 ? [s] : [s.slice(0, cut), s.slice(cut + 1)];
};
/** sottotitoli gialli in fondo */
export const subtitle = (g: Pen, s: string, bottom = H - 10) => {
  const rows = twoLines(s, 34);
  rows.forEach((r, i) => outlined(g, '#f4e28c', r, W / 2, bottom - (rows.length - 1 - i) * 16, 14));
};

/** La telecamera: x a destra, y in alto, z lontano. aim la piazza, see dà il punto sullo schermo, face riempie una faccia. */
const eye = { x: 0, y: 0, z: 0, cy: 1, sy: 0, cp: 1, sp: 0, f: 200 };
export const aim = (
  x: number,
  y: number,
  z: number,
  tx: number,
  ty: number,
  tz: number,
  f: number,
) => {
  const yaw = Math.atan2(tx - x, tz - z);
  const pitch = Math.atan2(ty - y, hypot(tx - x, tz - z));
  Object.assign(eye, { x, y, z, f, cy: cos(yaw), sy: sin(yaw), cp: cos(pitch), sp: sin(pitch) });
};
const local = (x: number, y: number, z: number): [number, number, number] => {
  const [dx, dy, dz] = [x - eye.x, y - eye.y, z - eye.z];
  const ahead = dx * eye.sy + dz * eye.cy;
  return [dx * eye.cy - dz * eye.sy, dy * eye.cp - ahead * eye.sp, ahead * eye.cp + dy * eye.sp];
};
const NEAR = 0.4;
/** [x, y, pixel per metro]; pixel 0 se è dietro */
export const see = (x: number, y: number, z: number): [number, number, number] => {
  const [a, b, c] = local(x, y, z);
  return c < NEAR ? [0, -999, 0] : [W / 2 + (a * eye.f) / c, H / 2 - (b * eye.f) / c, eye.f / c];
};
export const face = (g: Pen, c: string, ...p: number[]) => {
  const out: number[] = [];
  const n = p.length / 3;
  let last = local(p[n * 3 - 3]!, p[n * 3 - 2]!, p[n * 3 - 1]!);
  const put = (a: number, b: number, d: number) =>
    out.push(W / 2 + (a * eye.f) / d, H / 2 - (b * eye.f) / d);
  for (let i = 0; i < n; i++) {
    const here = local(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!);
    if (last[2] < NEAR !== here[2] < NEAR) {
      const k = (NEAR - last[2]) / (here[2] - last[2]);
      put(mix(last[0], here[0], k), mix(last[1], here[1], k), NEAR);
    }
    if (here[2] >= NEAR) put(...here);
    last = here;
  }
  if (out.length > 5) poly(g, c, ...out);
};
/** riga dipinta per terra, larga w metri */
export const chalk = (
  g: Pen,
  c: string,
  w: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
) => {
  const d = hypot(x1 - x0, z1 - z0) || 1;
  const [nx, nz] = [((z1 - z0) / d) * (w / 2), (-(x1 - x0) / d) * (w / 2)];
  face(g, c, x0 + nx, 0, z0 + nz, x1 + nx, 0, z1 + nz, x1 - nx, 0, z1 - nz, x0 - nx, 0, z0 - nz);
};
