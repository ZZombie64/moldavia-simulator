import * as THREE from 'three';
import { L, LUXURY_MODES } from '@game/shared';
import { antenna } from '../../audio/antenna';
import { sfx } from '../../audio/sfx';
import { dimmer, type Animate } from './live';
import { tvVideo } from './tvVideo';

// Il televisore: un quadretto disegnato a mano e ingrandito, a sbalzi come i cartoni di una volta. I programmi vanno
// a orologio, così tutta la banda vede la stessa cosa. Col telecomando (garage/tvRemote.ts) si mette un video di YouTube:
// lo stende tvVideo.ts, e qui sotto resta il nero.

const [W, H] = [144, 96];
const OFF = LUXURY_MODES.tv! - 1;
type Pen = CanvasRenderingContext2D;
type Show = (g: Pen, t: number) => void;
const box = (g: Pen, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const dot = (g: Pen, c: string, x: number, y: number, r: number, ry = r) => {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  g.fill();
};
const text = (g: Pen, c: string, s: string, x: number, y: number, px = 10) => {
  g.fillStyle = c;
  g.font = `bold ${px}px monospace`;
  g.fillText(s, x, y);
};
/** un caso che non cambia: lo stesso numero dà sempre lo stesso risultato */
const chance = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5;
  return s - Math.floor(s);
};

const testCard: Show = (g, t) => {
  const bars = ['#c8c8c0', '#bdb21c', '#1caaae', '#22992a', '#a8229c', '#ae1e1a', '#1c22a0'];
  bars.forEach((c, i) => box(g, c, (i * W) / 7, 0, W / 7 + 1, 66));
  box(g, '#101018', 0, 66, W, 30);
  box(g, '#c4c4be', 12, 71, 26, 20);
  box(g, '#24246a', W - 38, 71, 26, 20);
  text(g, '#e8e4d0', new Date(t * 1000).toTimeString().slice(0, 8), 48, 85, 10);
};

/** Zimbru contro tutti: la palla va, i ventidue le corrono dietro */
const football: Show = (g, t) => {
  for (let i = 0; i < 8; i++) box(g, i % 2 ? '#2a7430' : '#328038', i * 18, 0, 18, H);
  g.strokeStyle = '#cfe0c8';
  g.strokeRect(6.5, 12.5, W - 13, H - 20);
  g.strokeRect(6.5, 34.5, 16, 34);
  g.strokeRect(W - 22.5, 34.5, 16, 34);
  box(g, '#cfe0c8', W / 2, 12, 1, H - 20);
  g.beginPath();
  g.arc(W / 2, 52, 11, 0, Math.PI * 2);
  g.stroke();
  const ball = (s: number) => [
    72 + Math.sin(s * 0.7) * 46 + Math.sin(s * 1.9) * 12,
    52 + Math.sin(s * 1.13) * 26,
  ];
  const [bx, by] = ball(t) as [number, number];
  for (let i = 0; i < 16; i++) {
    const [hx, hy] = [
      22 + (i % 4) * 30 + (i > 7 ? 8 : 0),
      22 + Math.floor((i % 8) / 4) * 40 + (i % 3) * 7,
    ];
    const near = Math.max(0.12, 0.75 - Math.hypot(hx - bx, hy - by) / 70);
    const [x, y] = [
      hx + (bx - hx) * near + (chance(i) - 0.5) * 9,
      hy + (by - hy) * near + (chance(i + 9) - 0.5) * 9,
    ];
    box(g, i > 7 ? '#d8c422' : '#c43a30', x - 1.5, y - 5, 3, 4);
    box(g, '#1c1c20', x - 1.5, y - 1, 3, 2 + (Math.floor(t * 7 + i) % 2));
    dot(g, '#d8a47c', x, y - 6.5, 1.5);
  }
  dot(g, '#ffffff', bx, by, 1.7);
  box(g, '#12121a', 4, 2, 62, 9);
  text(g, '#f2ead0', `ZIM 1-0 ${String(Math.floor((t / 4) % 90)).padStart(2, '0')}'`, 7, 9.5, 8);
};

/** il cartone: un lupo in canotta che non prende mai una lepre */
const cartoon: Show = (g, t) => {
  box(g, '#7cc0dc', 0, 0, W, 62);
  dot(g, '#f6dc5a', 120, 16, 8);
  for (let i = 0; i < 5; i++) {
    const x = ((i * 42 - t * 26) % 210) + ((i * 42 - t * 26) % 210 < -40 ? 210 : 0);
    box(g, i % 2 ? '#c8b89c' : '#b4a49c', x, 22, 30, 42);
    for (let w = 0; w < 9; w++)
      box(g, w % 4 ? '#5a6c80' : '#f0d060', x + 4 + (w % 3) * 9, 27 + Math.floor(w / 3) * 11, 5, 6);
  }
  box(g, '#7a9a48', 0, 62, W, 34);
  box(g, '#8c8478', 0, 72, W, 16);
  for (let i = 0; i < 6; i++)
    box(g, '#d8d0b8', ((((i * 30 - t * 70) % 180) + 180) % 180) - 20, 79, 14, 2);
  const run = t * 11;
  const legs = (x: number, y: number, c: string, s: number) => {
    for (const k of [0, Math.PI]) box(g, c, x + Math.sin(run + k) * 5 * s, y, 3 * s, 7 * s);
  };
  // la lepre
  const hx = 104 + Math.sin(t * 0.9) * 14;
  const hy = 66 - Math.abs(Math.sin(run / 2)) * 9;
  legs(hx - 1, hy + 9, '#a8b0b8', 0.8);
  dot(g, '#b8c0c8', hx, hy + 4, 5, 7);
  dot(g, '#b8c0c8', hx + 3, hy - 6, 5);
  for (const e of [0, 4]) box(g, '#b8c0c8', hx + e, hy - 19, 2.5, 10);
  box(g, '#18181c', hx + 5, hy - 8, 1.5, 2);
  // il lupo, che ogni tanto inciampa
  const trip = t % 9 > 7.6;
  const wx = 44 + Math.sin(t * 0.9 + 0.7) * 14 - (trip ? 14 : 0);
  const wy = trip ? 68 : 56 - Math.abs(Math.sin(run / 2 + 1)) * 4;
  if (!trip) legs(wx - 2, wy + 15, '#3a3c48', 1.1);
  dot(g, '#50525e', wx, wy + 6, trip ? 13 : 7, trip ? 6 : 11);
  box(g, '#d8d4c8', wx - 5, wy + 2, 10, 6);
  dot(g, '#50525e', wx + 6, wy - 8, 7, 6);
  box(g, '#50525e', wx + 9, wy - 8, 10, 4);
  box(g, '#18181c', wx + 17, wy - 9, 3, 3);
  for (const e of [0, 5]) box(g, '#50525e', wx + 1 + e, wy - 18, 3, 6);
  box(g, '#ffffff', wx + 6, wy - 11, 3, 3);
};

/** il telegiornale, con la mappa e il meteo sotto */
const news: Show = (g, t) => {
  box(g, '#182850', 0, 0, W, H);
  for (let i = 0; i < 7; i++) box(g, '#22386c', ((i * 26 + t * 5) % 182) - 26, 0, 10, 78);
  box(g, '#30508c', 84, 10, 50, 44);
  const map = [
    [100, 13],
    [112, 20],
    [118, 32],
    [126, 44],
    [116, 50],
    [108, 40],
    [102, 28],
    [94, 18],
  ] as const;
  g.fillStyle = '#c8b048';
  g.beginPath();
  for (const [x, y] of map) g.lineTo(x, y);
  g.fill();
  dot(g, '#b02820', 112, 33, 2);
  const talk = Math.floor(t * 6) % 3;
  box(g, '#3a2418', 26, 14, 30, 24);
  dot(g, '#d8a07c', 41, 30, 10, 13);
  box(g, '#3a2418', 30, 14, 22, 8);
  for (const x of [36, 44]) box(g, '#18181c', x, 28, 3, t % 4 < 0.15 ? 1 : 3);
  box(g, '#8c2c28', 37, 36, 8, 1 + talk);
  box(g, '#7c2438', 20, 46, 42, 32);
  box(g, '#e8e0d0', 36, 44, 10, 14);
  box(g, '#6a4a2c', 0, 68, W, 12);
  box(g, '#a81e1a', 0, 80, W, 16);
  const line = 'CHIȘINĂU +27°  ·  BĂLȚI +25°  ·  1 $ = 4,60 LEI  ·  ';
  const run = (t * 22) % (line.length * 6.02);
  text(g, '#fff4d8', line + line, -run, 92, 10);
};

const snow: Show = (g, t) => {
  const img = g.createImageData(W, H);
  const f = Math.floor(t * 12);
  for (let i = 0; i < W * H; i++) {
    const v = Math.random() * 190 * (Math.floor(i / W + f * 5) % 40 < 5 ? 1.3 : 0.9);
    img.data.set([v, v, v * 1.05, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
};
/** il video c'è, ma qui YouTube arriva solo con l'antenna (dentro Discord), ed è spenta */
const noAerial: Show = (g, t) => {
  box(g, '#18226f', 0, 0, W, H);
  text(g, '#ece8da', L('MANCA L’ANTENNA', 'NO AERIAL', 'FALTA LA ANTENA'), 20, 40, 11);
  if (t % 2 < 1.4)
    text(g, '#f7d64e', L('E · ACCENDILA', 'E · TURN IT ON', 'E · ENCIÉNDELA'), 30, 60, 10);
};
const SHOWS: [Show, brightness: number][] = [
  [testCard, 0.8],
  [football, 0.9],
  [cartoon, 1],
  [news, 0.7],
  [snow, 0.6],
];

export const tv: Animate = (b) => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const g = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  const glass = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.92), glass);
  /** le immagini dell'antenna: un tubo vecchio, meno acceso di uno schermo di oggi */
  let air: THREE.CanvasTexture | null = null;
  let drawn = 0;
  screen.position.copy(b.anchors['schermo']!);
  screen.rotation.y = Math.PI / 2;
  b.group.add(screen);
  const dim = dimmer(b);
  let frame = -1;
  /** un attimo di neve a ogni cambio di canale */
  let zap = 0;
  return {
    look: [0.21, 1.2, 0],
    prompt: () =>
      L(
        'E · telecomando (anche YouTube)',
        'E · remote (YouTube too)',
        'E · mando (también YouTube)',
      ),
    panel: 'tv',
    off: () => tvVideo().off(),
    update(t, dt, n, { state, now }) {
      const video = tvVideo();
      const playing = video.update(state.tv, screen, now);
      const fromAir = playing === 'air';
      if (fromAir && !air) {
        air = new THREE.CanvasTexture(antenna.canvas);
        air.colorSpace = THREE.SRGBColorSpace;
        air.minFilter = THREE.LinearFilter;
        air.generateMipmaps = false;
      }
      glass.map = fromAir ? air : map;
      glass.color.setScalar(fromAir ? 0.8 : 1);
      if (fromAir && drawn !== antenna.drawn) {
        drawn = antenna.drawn;
        air!.needsUpdate = true;
      }
      zap = Math.max(0, zap - dt);
      const f = Math.floor(t * 12);
      if (f === frame) return;
      frame = f;
      if (playing || (n === OFF && !state.tv)) box(g, playing ? '#000' : '#0a0b0e', 0, 0, W, H);
      else if (state.tv) (video.broken && antenna.up === false ? noAerial : snow)(g, f / 12);
      else (zap > 0 ? snow : SHOWS[n]![0])(g, f / 12);
      const bright = state.tv ? 0.85 : n === OFF ? 0 : SHOWS[n]![1];
      dim(bright * (0.88 + 0.12 * chance(f % 97)));
      map.needsUpdate = true;
    },
    used(p, n) {
      zap = n === OFF ? 0 : 0.3;
      sfx.pickClick();
      if (zap) sfx.chatter(p);
    },
  };
};
