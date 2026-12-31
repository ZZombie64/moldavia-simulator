import * as THREE from 'three';
import type { City } from '../../world/city/city';
import { PAPER, createPen } from './pen';
import { QUARTER_PAGE, drawQuarter } from './quarter';
import { drawMarks, drawTips, type MapMarks } from './sheet';
import { weddingMark, weddingTag } from './tips';

// La cartina sulla lavagna del garage: lo stesso disegno del foglio in mano, coi numeri grandi e senza i nomi piccoli,
// perché la ripresa ha poche righe e la si guarda da qualche metro.

const SIZE = 1024;
/** un po' in penombra, come il resto del garage */
const SHADE = 0.82;

/** `seed`: il seme della notte in arrivo o in corso: con quello le villette aperte sono arancioni */
export function createBoardMap(city: City, size: number, seed?: number) {
  const still = document.createElement('canvas');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const pen = createPen(canvas, QUARTER_PAGE, SIZE);
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
  material.color.setScalar(SHADE);
  const group = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  paper.position.z = 0.004;
  const edge = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 1.05, size * 1.05),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(PAPER).multiplyScalar(SHADE),
      fog: false,
    }),
  );
  group.add(edge, paper);
  let drawn = '';
  let laid = '';

  return {
    group,
    update(m: MapMarks & { tips: readonly { apt: { id: string } }[] }, t: number) {
      const tips = m.tips.map((a) => a.apt.id).join();
      if (!drawn || tips !== laid) {
        const base = createPen(still, QUARTER_PAGE, SIZE);
        const after = drawTips(base, drawQuarter(base, city, { seed, big: true }), m.tips, 17);
        if (seed !== undefined) drawTips(base, after, weddingMark(seed), 17, weddingTag);
        laid = tips;
        drawn = '';
      }
      // si ridisegna solo quando qualcuno si è spostato di un paio di metri
      const now = [m.car, ...m.mates].map((p) => (p ? `${p.x >> 1},${p.z >> 1}` : '-')).join('|');
      if (now === drawn) return;
      drawn = now;
      pen.g.save();
      pen.g.setTransform(1, 0, 0, 1, 0, 0);
      pen.g.drawImage(still, 0, 0);
      pen.g.restore();
      drawMarks(pen, m, t, 7);
      map.needsUpdate = true;
    },
    dispose() {
      map.dispose();
      for (const o of [paper, edge]) {
        o.geometry.dispose();
        o.material.dispose();
      }
    },
  };
}
