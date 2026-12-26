import type { P2 } from '../../world/city/roads';

// La penna delle cartine: disegna in metri del mondo su un canvas (x verso est, z verso sud, come si guarda la carta).
// Con lei si fanno il foglio in mano (paperMap.ts) e la lavagna del garage (board.ts).

/** i colori: il fondo è spento, spicca solo quello che serve */
export const INK = '#2a231b';
export const PAPER = '#efe6cb';
export const MAP = {
  ground: '#dcd9b4',
  green: '#c6cc9b',
  tree: '#a3b07c',
  yard: '#e4dab6',
  site: '#d3c29a',
  sand: '#ead9a0',
  water: '#a9c6d3',
  waterLine: '#7fa5b6',
  road: '#fbf6e6',
  roadEdge: '#b9ad8c',
  path: '#a08c64',
  /** palazzi chiusi, coi loro numeri */
  shut: '#bdb196',
  shutEdge: '#94876b',
  shutInk: '#6d614b',
  /** dove si entra stanotte */
  open: '#ee8420',
  shop: '#1f7272',
  base: '#f5cf32',
  tip: '#b3261a',
  police: '#1f45d0',
  car: '#7a2f98',
  faint: '#8a7a56',
};

export const PRINT = `"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif`;
const HAND = `"Segoe Print", "Bradley Hand", "Marker Felt", "Chalkboard SE", "Comic Sans MS", cursive`;

/** un riquadro sulla carta: centro e misure, in metri */
export interface Box {
  x: number;
  z: number;
  w: number;
  h: number;
}
/** quanto spiace coprirlo */
export type Busy = Box & { cost: number };

export interface Page {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export type Pen = ReturnType<typeof createPen>;

/** `width`: punti in largo del canvas; l'altezza viene dalle misure del foglio */
export function createPen(canvas: HTMLCanvasElement, page: Page, width: number) {
  const k = width / (page.x1 - page.x0);
  canvas.width = Math.round(width);
  canvas.height = Math.round((page.z1 - page.z0) * k);
  const g = canvas.getContext('2d')!;
  g.setTransform(k, 0, 0, k, -page.x0 * k, -page.z0 * k);
  g.lineJoin = g.lineCap = 'round';
  g.textBaseline = 'middle';

  const font = (h: number, hand = false) => {
    g.font = hand ? `italic 700 ${h}px ${HAND}` : `700 ${h}px ${PRINT}`;
  };
  const pen = {
    g,
    page,
    clear: () => g.clearRect(page.x0, page.z0, page.x1 - page.x0, page.z1 - page.z0),
    /** rettangolo dal centro; `yaw` in gradi, orario come nella pianta */
    box(x: number, z: number, w: number, d: number, fill: string, edge = '', line = 1, yaw = 0) {
      g.save();
      g.translate(x, z);
      if (yaw) g.rotate((yaw * Math.PI) / 180);
      g.fillStyle = fill;
      g.fillRect(-w / 2, -d / 2, w, d);
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = line;
        g.strokeRect(-w / 2, -d / 2, w, d);
      }
      g.restore();
    },
    area(x0: number, x1: number, z0: number, z1: number, fill: string) {
      g.fillStyle = fill;
      g.fillRect(x0, z0, x1 - x0, z1 - z0);
    },
    line(p: readonly P2[], w: number, c: string, dash: number[] = []) {
      g.beginPath();
      for (const [x, z] of p) g.lineTo(x, z);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.setLineDash(dash);
      g.stroke();
      g.setLineDash([]);
    },
    dot(x: number, z: number, r: number, fill: string, edge = '', line = 1) {
      g.beginPath();
      g.arc(x, z, r, 0, Math.PI * 2);
      g.fillStyle = fill;
      g.fill();
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = line;
        g.stroke();
      }
    },
    /** i puntini degli alberi dentro un'area */
    trees(x0: number, x1: number, z0: number, z1: number, step: number, c = MAP.tree) {
      for (let x = x0 + step / 2; x < x1 - 1; x += step)
        for (let z = z0 + step / 2; z < z1 - 1; z += step) pen.dot(x, z, step * 0.26, c);
    },
    /** una scritta; con `halo` ha il bordo chiaro, e si legge sopra a tutto */
    text(
      s: string,
      x: number,
      z: number,
      h: number,
      c: string,
      o: { align?: CanvasTextAlign; halo?: string; hand?: boolean } = {},
    ) {
      font(h, o.hand);
      g.textAlign = o.align ?? 'center';
      if (o.halo) {
        g.strokeStyle = o.halo;
        g.lineWidth = h * 0.3;
        g.strokeText(s, x, z + h * 0.06);
      }
      g.fillStyle = c;
      g.fillText(s, x, z + h * 0.06);
    },
    wide(s: string, h: number) {
      font(h);
      return g.measureText(s).width;
    },
    /** un cartellino: fondo pieno, angoli tondi, bordo chiaro che lo stacca da quello che ha sotto */
    tag(b: Box, lines: readonly string[], h: number, fill: string, c: string) {
      g.beginPath();
      g.roundRect(b.x - b.w / 2, b.z - b.h / 2, b.w, b.h, h * 0.28);
      g.strokeStyle = PAPER;
      g.lineWidth = h * 0.34;
      g.stroke();
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = h * 0.09;
      g.stroke();
      lines.forEach((s, i) =>
        pen.text(s, b.x, b.z + (i - (lines.length - 1) / 2) * h * 1.05, h, c),
      );
    },
    /** quanto è grande il cartellino con queste righe */
    tagSize: (lines: readonly string[], h: number) => ({
      w: Math.max(...lines.map((s) => pen.wide(s, h))) + h * 0.7,
      h: lines.length * h * 1.05 + h * 0.3,
    }),
  };
  return pen;
}

const over = (a: Box, b: Box) =>
  Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) *
  Math.max(0, (a.h + b.h) / 2 - Math.abs(a.z - b.z));

const AROUND = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [0.75, 1],
  [-0.75, 1],
  [0.75, -1],
  [-0.75, -1],
] as const;

/** Dove mettere un cartellino attorno a una casa: il posto che copre meno, vicino. */
export function placeBy(home: Box, size: { w: number; h: number }, busy: Busy[], page: Page): Box {
  const [dx, dz] = [(home.w + size.w) / 2 + 1.5, (home.h + size.h) / 2 + 1.5];
  let best: Box = { x: home.x, z: home.z + dz, ...size };
  let least = Infinity;
  for (const far of [1, 1.3, 1.7, 2.2])
    for (const [sx, sz] of AROUND) {
      const at = { x: home.x + sx * dx * far, z: home.z + sz * dz * far, ...size };
      if (
        at.x - at.w / 2 < page.x0 + 3 ||
        at.x + at.w / 2 > page.x1 - 3 ||
        at.z - at.h / 2 < page.z0 + 3 ||
        at.z + at.h / 2 > page.z1 - 3
      )
        continue;
      const cost = busy.reduce((s, b) => s + over(at, b) * b.cost, 0) + (far - 1) * 300;
      if (cost < least) [least, best] = [cost, at];
    }
  return best;
}
