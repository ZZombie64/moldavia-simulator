import * as THREE from 'three';
import { L } from '@game/shared';
import { sfx } from '../../audio/sfx';
import type { Animate } from './live';
import { bar, chance, dot, line, mix, poly, type Pen } from './tvShows/pen';
import { POSTER, poster as print } from './tvShows/tankGirls';

// Il poster della Căpitana Zamă [chiesto da Phil, 27 dicembre]: c'è già nel box da cui si parte, e ha visto giorni migliori.
// La stampa la disegna il cartone; qui la si rovina e la si appende storta.

const { w, h } = POSTER;
/** quanto pende da sola, e per quanto resta dritta dopo che uno l'ha sistemata (s) */
const SLACK = 0.085;
const STAYS = 9;

/** sole, umido, pieghe e strappi */
const ruin = (g: Pen) => {
  // sbiadito: i colori si spengono e la carta ingiallisce, di più dove batteva il sole
  g.globalCompositeOperation = 'saturation';
  bar(g, 'rgba(120,120,120,0.22)', 0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  const sun = g.createLinearGradient(0, 0, w, h);
  sun.addColorStop(0, 'rgba(222,200,150,0.3)');
  sun.addColorStop(0.6, 'rgba(200,176,124,0.1)');
  sun.addColorStop(1, 'rgba(120,90,50,0.26)');
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply';
  // l'acqua scesa dal soffitto, e il fondo di un bicchiere
  for (let i = 0; i < 7; i++) {
    const x = 128 + chance(i) * 66;
    bar(g, 'rgba(170,130,80,0.2)', x, 0, 3 + chance(i + 9) * 9, 60 + chance(i + 3) * 170);
  }
  for (const [x, y, r] of [
    [176, 30, 40],
    [18, 250, 34],
    [40, 236, 22],
  ] as const)
    dot(g, 'rgba(158,124,78,0.45)', x, y, r, r * 0.8);
  g.strokeStyle = 'rgba(96,62,34,0.55)';
  g.lineWidth = 2.4;
  g.beginPath();
  g.arc(52, 196, 17, 0.4, 5.9);
  g.stroke();
  g.globalCompositeOperation = 'source-over';
  // piegato in otto: nelle pieghe il colore è saltato
  for (const [x0, y0, x1, y1] of [
    [w / 2, 0, w / 2, h],
    [0, h * 0.27, w, h * 0.27],
    [0, h * 0.52, w, h * 0.52],
    [0, h * 0.77, w, h * 0.77],
  ] as const) {
    line(g, 'rgba(70,52,34,0.3)', 1, x0 + 1.4, y0 + 1.4, x1 + 1.4, y1 + 1.4);
    for (let i = 0; i < 46; i++) {
      const k = chance(i * 3 + y0 + x0);
      dot(g, '#dccfae', mix(x0, x1, k), mix(y0, y1, k), 0.6 + chance(i + y0) * 2, 1.1);
    }
  }
  for (let i = 0; i < 90; i++)
    dot(
      g,
      i % 3 ? '#dccfae' : 'rgba(60,46,32,0.5)',
      chance(i) * w,
      chance(i + 50) * h,
      0.5 + chance(i + 7),
    );
  // strappi rattoppati: si vede la carta sotto
  const paper = '#d8caa6';
  poly(g, paper, 0, 128, 22, 134, 47, 130, 66, 141, 44, 139, 20, 145, 0, 140);
  poly(g, paper, w, 84, 184, 90, 170, 86, 158, 95, 176, 97, w, 96);
  bar(g, 'rgba(206,186,128,0.75)', 8, 120, 13, 34);
  // quello che manca: un angolo, un morso di lato, il bordo mangiato. Prima il bordo bianco della carta, poi il buco
  const holes = [
    [w, h, 132, h, 141, 283, 156, 279, 162, 262, 178, 257, 186, 238, w, 226],
    [0, 0, 40, 0, 33, 9, 22, 12, 17, 24, 6, 28, 0, 40],
    [0, 176, 9, 184, 6, 196, 17, 205, 8, 214, 0, 221],
    [110, h, 116, 268, 112, 246, 120, 232, 122, 250, 121, 270, 127, h],
  ];
  for (const p of holes) line(g, paper, 6, ...p);
  g.globalCompositeOperation = 'destination-out';
  for (const p of holes) poly(g, '#000', ...p);
  for (let i = 0; i < 40; i++) {
    const k = (i / 40) * h;
    dot(g, '#000', chance(i) > 0.5 ? 0 : w, k, 1 + chance(i + 4) * 2.6, 3);
    dot(g, '#000', (i / 40) * w, chance(i + 2) > 0.5 ? 0 : h, 3, 1 + chance(i + 6) * 2.2);
  }
  g.globalCompositeOperation = 'source-over';
};

export const poster: Animate = ({ group, anchors }) => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const g = canvas.getContext('2d')!;
  print(g);
  ruin(g);
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  // appeso per la puntina in alto a destra: l'altra ha ceduto con l'angolo
  const tack = anchors['puntina']!;
  const [sw, sh] = [0.52, 0.74];
  const shape = new THREE.PlaneGeometry(sw, sh, 6, 8);
  const at = shape.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i) / sw, at.getY(i) / sh];
    // l'angolo senza puntina si stacca dal muro, e in basso la carta fa la pancia
    const lift = Math.max(0, -x + y - 0.45) * 0.09 + Math.max(0, -y - 0.2) * 0.05;
    at.setXYZ(i, at.getX(i) - sw / 2 + 0.025, at.getY(i) - sh / 2 + 0.025, lift);
  }
  const paint = new THREE.MeshBasicMaterial({
    map,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const sheet = new THREE.Mesh(shape, paint);
  sheet.rotation.y = Math.PI / 2;
  const nail = new THREE.Group();
  nail.position.copy(tack);
  nail.add(sheet);
  group.add(nail);
  let straight = 0;
  let turn = SLACK;
  let shade = 0;
  return {
    look: [0.02, 1.5, 0],
    prompt: () =>
      L('E · raddrizza il poster', 'E · straighten the poster', 'E · endereza el póster'),
    update(_, dt, __, { state }) {
      straight = Math.max(0, straight - dt);
      // lo si raddrizza in un attimo, poi scivola giù piano
      const want = straight > 0 ? 0 : SLACK;
      turn += (want - turn) * Math.min(1, dt * (straight > 0 ? 9 : 0.9));
      nail.rotation.x = turn;
      const lit = state.light ? 0.78 : 0.16;
      if (lit !== shade) paint.color.setScalar((shade = lit));
    },
    used(p) {
      straight = STAYS;
      sfx.place(p);
    },
  };
};
