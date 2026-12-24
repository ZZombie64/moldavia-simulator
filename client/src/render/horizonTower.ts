import * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import { BASE, HEIGHT, RADIUS } from './horizon';

// La torre rotonda dello sfondo (Davide, 18 dicembre): il palazzo cilindrico di Chișinău coi balconi a onde e il
// «piattino» in cima, una sola, nella seconda delle tre vedute dell'orizzonte, sulla collina. È piatta come il resto
// del fondale: un pezzo d'anello appena dietro quello dipinto (render/horizon.ts), con lo stesso shader, così la
// collina e gli alberi dipinti ne coprono il piede. La figura si disegna qui su due tele (giorno e notte), nei colori
// della veduta, a pixel grossi come lei.

/** dove sta nella veduta (pixel dell'immagine di 4096 × 375): il centro, e la fascia occupata in alto e in basso */
const AT_X = 2070;
const TOP = 34;
const FOOT = 262;
/** larghezza della tela, in pixel della veduta */
const W = 92;
const H = FOOT - TOP;
/** pixel della tela per pixel della veduta: un po' più fini, per le onde dei balconi */
const S = 2;
/** appena dietro l'anello dipinto: dove quello è pieno (collina, alberi) la copre */
const BEHIND = 3;

/** le righe della figura, in pixel della veduta dall'alto della tela */
const ROWS = {
  antennaTop: 0,
  cap: 30,
  /** il piattino: un anello sottile in alto, il nastro di vetro, l'anello grosso, sotto le mensole */
  ringTop: 36,
  glass: 41,
  ringLow: 46,
  ringBottom: 55,
  neck: 64,
  cornice: 68,
  body: 74,
};
const BODY_R = 33;
const RING_R = 40;
/** un piano ogni tanti pixel: 2,8 m a 230 m */
const FLOOR = 8;
const SEGMENTS = 18;

type RGB = [number, number, number];
interface Palette {
  lit: RGB;
  shade: RGB;
  gap: RGB;
  window: RGB;
  glow: RGB | null;
  dark: RGB;
}
const DAY: Palette = {
  lit: [206, 202, 192],
  shade: [104, 102, 98],
  gap: [62, 60, 58],
  window: [70, 78, 92],
  glow: null,
  dark: [60, 56, 52],
};
const NIGHT: Palette = {
  lit: [92, 98, 128],
  shade: [44, 48, 70],
  gap: [26, 28, 42],
  window: [34, 38, 56],
  glow: [255, 196, 110],
  dark: [20, 22, 32],
};

function paint(p: Palette, night: boolean) {
  const c = document.createElement('canvas');
  c.width = W * S;
  c.height = H * S;
  const g = c.getContext('2d')!;
  g.scale(S, S);
  // le stesse finestre accese ogni volta, e la stessa grana della plastilina
  const rnd = mulberry32(1996);
  const cx = W / 2;
  const col = (k: RGB, f = 1) =>
    `rgb(${Math.min(255, k[0] * f) | 0},${Math.min(255, k[1] * f) | 0},${Math.min(255, k[2] * f) | 0})`;
  /** il colore del cilindro alla distanza x dal centro: luce da sinistra, ombra a destra */
  const round = (x: number, r: number, k = p) => {
    const t = Math.max(-1, Math.min(1, x / r));
    const l = Math.max(0, 0.55 - 0.75 * t + 0.25 * Math.sqrt(1 - t * t));
    return [0, 1, 2].map((i) => k.shade[i]! + (k.lit[i]! - k.shade[i]!) * Math.min(1, l)) as RGB;
  };
  /** una fascia di cilindro, colonna per colonna */
  const band = (y0: number, y1: number, r: number, f = 1) => {
    for (let x = -r; x < r; x += 0.5) {
      g.fillStyle = col(round(x + 0.25, r), f);
      g.fillRect(cx + x, y0, 0.5, y1 - y0);
    }
  };

  // l'antenna, coi tralicci e la luce rossa in cima
  g.fillStyle = col(p.dark, 1.4);
  g.fillRect(cx - 0.5, ROWS.antennaTop + 1, 1, ROWS.cap - ROWS.antennaTop);
  g.fillRect(cx - 2.5, ROWS.antennaTop + 12, 5, 0.5);
  g.fillRect(cx - 1.5, ROWS.antennaTop + 6, 3, 0.5);
  if (night) {
    g.fillStyle = 'rgb(255,60,50)';
    g.fillRect(cx - 1, ROWS.antennaTop, 2, 1.5);
  }
  // la cupoletta e il piattino del ristorante: anello largo, finestre a nastro, sotto le mensole verso il collo
  for (let y = ROWS.cap; y < ROWS.ringTop; y += 0.5) {
    const k = (y - ROWS.cap) / (ROWS.ringTop - ROWS.cap);
    band(y, y + 0.5, 6 + (RING_R - 8) * Math.sqrt(k), 0.95);
  }
  band(ROWS.ringTop, ROWS.glass, RING_R - 2, 0.95);
  // il nastro di vetro fra i due anelli: buio, coi montanti; di notte qualche luce del ristorante
  band(ROWS.glass, ROWS.ringLow, RING_R - 4, 0.4);
  for (let i = 0; i < 16; i++) {
    const x0 = Math.sin(((i + 0.15) / 16 - 0.5) * Math.PI) * (RING_R - 4);
    const x1 = Math.sin(((i + 0.85) / 16 - 0.5) * Math.PI) * (RING_R - 4);
    const on = night && rnd() < 0.6;
    g.fillStyle = on && p.glow ? col(p.glow, 0.85) : col(p.window, 0.7);
    g.fillRect(cx + x0, ROWS.glass + 1, x1 - x0, ROWS.ringLow - ROWS.glass - 2);
  }
  band(ROWS.ringLow, ROWS.ringBottom, RING_R);
  g.fillStyle = col(p.gap);
  g.fillRect(cx - RING_R, ROWS.ringLow + 4, RING_R * 2, 0.5);
  for (let y = ROWS.ringBottom; y < ROWS.neck; y += 0.5) {
    const k = (y - ROWS.ringBottom) / (ROWS.neck - ROWS.ringBottom);
    band(y, y + 0.5, RING_R - (RING_R - 26) * k, 0.55);
  }
  // le mensole sotto il piattino
  g.fillStyle = col(p.dark);
  for (let i = 0; i < 9; i++) {
    const x = Math.sin(((i + 0.5) / 9 - 0.5) * Math.PI) * 32;
    g.fillRect(cx + x - 0.5, ROWS.ringBottom, 1, ROWS.neck - ROWS.ringBottom);
  }
  band(ROWS.neck, ROWS.cornice, 26, 0.6);
  band(ROWS.cornice, ROWS.body, BODY_R + 1, 1.05);

  // il fusto: per ogni piano la fascia buia con le finestre, poi il parapetto chiaro a onde
  band(ROWS.body, H, BODY_R, 0.42);
  for (let y = ROWS.body + 1; y < H; y += FLOOR) {
    // le finestre: dove stanno sul cilindro, più strette verso i bordi
    for (let i = 0; i < SEGMENTS; i++) {
      const a0 = ((i + 0.2) / SEGMENTS - 0.5) * Math.PI;
      const a1 = ((i + 0.8) / SEGMENTS - 0.5) * Math.PI;
      const x0 = Math.sin(a0) * BODY_R;
      const x1 = Math.sin(a1) * BODY_R;
      if (x1 - x0 < 0.6) continue;
      const on = night && rnd() < 0.3;
      const laundry = !night && rnd() < 0.08;
      g.fillStyle =
        on && p.glow
          ? col(p.glow, 0.7 + rnd() * 0.3)
          : laundry
            ? col([170 + rnd() * 60, 120 + rnd() * 80, 90 + rnd() * 90] as RGB, 0.9)
            : col(p.window, 0.8 + rnd() * 0.4);
      g.fillRect(cx + x0, y + 0.5, x1 - x0, 3.5);
    }
    // il parapetto: in alto le punte fra un balcone e l'altro, in mezzo l'onda che scende
    const py = y + 4.5;
    for (let i = 0; i < SEGMENTS; i++) {
      const a0 = (i / SEGMENTS - 0.5) * Math.PI;
      const a1 = ((i + 1) / SEGMENTS - 0.5) * Math.PI;
      const x0 = Math.sin(a0) * BODY_R;
      const x1 = Math.sin(a1) * BODY_R;
      const w = x1 - x0;
      if (w < 0.25) continue;
      g.fillStyle = col(round((x0 + x1) / 2, BODY_R), 1.05);
      g.beginPath();
      g.moveTo(cx + x0, py);
      g.quadraticCurveTo(cx + x0 + w / 2, py + 2.6, cx + x1, py);
      g.lineTo(cx + x1, py + 3);
      g.lineTo(cx + x0, py + 3);
      g.closePath();
      g.fill();
      // l'ombra sotto il parapetto
      g.fillStyle = col(p.gap);
      g.fillRect(cx + x0, py + 3, w, 0.5);
    }
  }
  // la grana: macchie appena più chiare o più scure, come le impronte nella plastilina
  const img = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    if (!img.data[i + 3]) continue;
    const n = 1 + (rnd() - 0.5) * 0.1;
    img.data[i] = Math.min(255, img.data[i]! * n);
    img.data[i + 1] = Math.min(255, img.data[i + 1]! * n);
    img.data[i + 2] = Math.min(255, img.data[i + 2]! * n);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  return t;
}

/** il pezzo d'anello con la torre; `like` è il materiale dell'orizzonte, da cui prende shader e luce */
export function createHorizonTower(scene: THREE.Scene, like: THREE.ShaderMaterial) {
  const material = like.clone();
  // clone() copia i valori: la luce deve restare la stessa dell'orizzonte, che sky.ts aggiorna
  material.uniforms = {
    ...like.uniforms,
    uDay: { value: paint(DAY, false) },
    uDark: { value: paint(NIGHT, true) },
  };
  // la stessa scala della veduta: un pixel dell'immagine è un 4096esimo del giro, in alto come in largo
  const r = RADIUS + BEHIND;
  const length = (2 * Math.PI * W) / 4096;
  // nella veduta x cresce girando all'indietro (lo shader la legge al contrario)
  const start = 2 * Math.PI * (1 - (AT_X + W / 2) / 4096);
  const tall = (HEIGHT * H) / 375;
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, tall * (r / RADIUS), 8, 1, true, start, length),
    material,
  );
  mesh.frustumCulled = false;
  mesh.userData.backdrop = true;
  const middle = BASE + HEIGHT * (1 - (TOP + H / 2) / 375);
  mesh.onBeforeRender = (_r, _s, camera) => {
    const m = camera.matrixWorld.elements;
    mesh.position.set(m[12]!, middle * (r / RADIUS), m[14]!);
    mesh.updateMatrixWorld();
  };
  scene.add(mesh);
  return mesh;
}
