import type { RGB } from '../../render/clay';
import { INK, MAP, PAPER, placeBy, type Box, type Busy, type Page, type Pen } from './pen';
import { houseOf, tipLetter } from './tips';

// Quello che sta sopra al disegno: le lettere delle soffiate (ferme) e i segni che si muovono.

/** cosa lascia un foglio disegnato a chi ci scrive sopra */
export interface Drawing {
  /** dove sta sulla carta ogni palazzo o villetta (numero interno) */
  homes: Map<number, Box>;
  /** cosa non coprire */
  busy: Busy[];
  /** dove si segnano le soffiate che stanno sull'altro foglio; senza, non si segnano */
  elsewhere?: Box;
}

export interface MapMarks {
  self?: { x: number; z: number; yaw: number };
  mates: { x: number; z: number; color: RGB; name?: string }[];
  cops: { x: number; z: number }[];
  /** dove vi hanno visti l'ultima volta: è lì che cercano */
  lost: { x: number; z: number }[];
  /** la macchina della banda */
  car?: { x: number; z: number; yaw: number };
}

/** le soffiate: un cartellino rosso per palazzo con le sue lettere, e una riga che lo lega alla casa */
export function drawTips(
  pen: Pen,
  { homes, busy, elsewhere }: Drawing,
  tips: readonly { apt: { id: string } }[],
  h: number,
  /** come si chiama ognuna sul cartellino: una lettera, o un numero per i turni di Navi */
  mark: (i: number) => string = tipLetter,
): Drawing {
  const rows = new Map<number, string>();
  tips.forEach((t, i) => {
    const bi = houseOf(t.apt.id);
    const key = homes.has(bi) ? bi : -1;
    if (key < 0 && !elsewhere) return;
    rows.set(key, (rows.get(key) ?? '') + mark(i));
  });
  const taken = [...busy];
  for (const [bi, letters] of rows) {
    const home = homes.get(bi) ?? elsewhere!;
    const spaced = (s: string) => [...s].join(' ');
    const lines =
      letters.length > 5
        ? [spaced(letters.slice(0, 4)), spaced(letters.slice(4))]
        : [spaced(letters)];
    // attorno al numero, non al bordo: un palazzo lungo 60 m avrebbe il cartellino lontano
    const near = { ...home, w: Math.min(home.w, 30) };
    const at = placeBy(near, pen.tagSize(lines, h), taken, pen.page);
    if (homes.has(bi)) {
      pen.g.strokeStyle = MAP.tip;
      pen.g.lineWidth = 2.6;
      pen.g.strokeRect(home.x - home.w / 2 - 2, home.z - home.h / 2 - 2, home.w + 4, home.h + 4);
    }
    pen.line(
      [
        [home.x + clamp(at.x - home.x, home.w / 2), home.z + clamp(at.z - home.z, home.h / 2)],
        [at.x, at.z],
      ],
      2.6,
      MAP.tip,
    );
    pen.tag(at, lines, h, MAP.tip, '#fff');
    taken.push({ ...at, cost: 30 });
  }
  return { homes, busy: taken, elsewhere };
}
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

const inside = (p: Page, x: number, z: number) =>
  x > p.x0 - 4 && x < p.x1 + 4 && z > p.z0 - 4 && z < p.z1 + 4;
const css = (c: RGB) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

/** i segni che si muovono; `u`: quanto grandi, in metri */
export function drawMarks(pen: Pen, m: MapMarks, t: number, u: number) {
  const { g, page } = pen;
  const at = (x: number, z: number, turn: number, draw: () => void) => {
    if (!inside(page, x, z)) return;
    g.save();
    g.translate(x, z);
    g.rotate(turn);
    draw();
    g.restore();
  };
  if (m.car)
    at(m.car.x, m.car.z, -m.car.yaw, () => {
      g.beginPath();
      g.roundRect(-u * 0.62, -u * 1.05, u * 1.24, u * 2.1, u * 0.35);
      g.strokeStyle = PAPER;
      g.lineWidth = u * 0.55;
      g.stroke();
      g.fillStyle = MAP.car;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = u * 0.16;
      g.stroke();
      // i vetri: si capisce che è una macchina
      g.fillStyle = PAPER;
      g.fillRect(-u * 0.4, -u * 0.55, u * 0.8, u * 0.32);
      g.fillRect(-u * 0.4, u * 0.42, u * 0.8, u * 0.24);
    });
  for (const c of m.lost) {
    if (!inside(page, c.x, c.z)) continue;
    g.setLineDash([u * 0.9, u * 0.6]);
    pen.dot(c.x, c.z, u * (3 + Math.sin(t * 3) * 0.25), 'rgb(199 31 26 / 0.14)', MAP.tip, u * 0.3);
    g.setLineDash([]);
    pen.text('?', c.x, c.z, u * 2.4, MAP.tip, { halo: PAPER });
  }
  for (const c of m.cops) {
    if (!inside(page, c.x, c.z)) continue;
    // l'anello che si allarga: la milizia si vede anche con la coda dell'occhio
    const wave = (t * 1.2) % 1;
    g.globalAlpha = 1 - wave;
    pen.dot(c.x, c.z, u * (0.8 + wave * 1.3), 'transparent', MAP.police, u * 0.3);
    g.globalAlpha = 1;
    pen.dot(c.x, c.z, u * 1.05, MAP.police, '#fff', u * 0.25);
    pen.text('★', c.x, c.z, u * 1.5, '#fff');
  }
  for (const p of m.mates) {
    if (!inside(page, p.x, p.z)) continue;
    pen.dot(p.x, p.z, u * 0.95, '#fff', INK, u * 0.18);
    pen.dot(p.x, p.z, u * 0.62, css(p.color));
    if (p.name) pen.text(p.name, p.x, p.z - u * 1.9, u * 1.5, INK, { halo: PAPER });
  }
  if (m.self)
    at(m.self.x, m.self.z, -m.self.yaw, () => {
      const s = u * (1.15 + Math.sin(t * 5) * 0.08);
      // il fascio di quello che si vede
      const see = g.createRadialGradient(0, 0, 0, 0, 0, u * 5);
      see.addColorStop(0, 'rgb(199 31 26 / 0.42)');
      see.addColorStop(1, 'rgb(199 31 26 / 0)');
      g.fillStyle = see;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, u * 5, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
      g.fill();
      g.beginPath();
      for (const [x, z] of [
        [0, -1.45],
        [1, 1.05],
        [0, 0.55],
        [-1, 1.05],
      ] as const)
        g.lineTo(x * s, z * s);
      g.closePath();
      g.strokeStyle = '#fff';
      g.lineWidth = u * 0.75;
      g.stroke();
      g.strokeStyle = INK;
      g.lineWidth = u * 0.32;
      g.stroke();
      g.fillStyle = '#d3211b';
      g.fill();
    });
}
