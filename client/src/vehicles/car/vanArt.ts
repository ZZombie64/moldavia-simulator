import * as THREE from 'three';
import { ART_INKS, ART_SIZE, unpackArt } from '@game/shared';
import { clayDecal } from '../../render/clay';

// Il disegno della banda sui fianchi del furgone (shared/src/vanArt.ts): un foglio sottile per parte, appoggiato al
// pannello cieco dietro. Origine a terra al centro, come il modello.

/** il pannello cieco (m): fra la porta scorrevole e la coda, dal passaruota al gocciolatoio (blender/furgone/carrozzeria.py) */
const PANEL = { x0: -2.235, x1: -1.02, y0: 0.77, y1: 1.965 };
/** mezza larghezza del furgone a quell'altezza: dritto fino alla cintura, poi stringe (wide in carrozzeria.py) */
const wide = (y: number) => 0.95 - (0.095 * Math.max(0, y - 1.2)) / 0.9;
const ROWS = 8;

/** `side`: 1 a destra, −1 a sinistra. Il disegno è dritto per chi guarda quel fianco */
function sheet(side: 1 | -1) {
  const { x0, x1, y0, y1 } = PANEL;
  const geo = new THREE.PlaneGeometry(1, 1, 6, ROWS);
  const [pos, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  for (let i = 0; i < pos.count; i++) {
    const [u, v] = [uv.getX(i), uv.getY(i)];
    const y = y0 + (y1 - y0) * v;
    // da destra il muso sta a destra di chi guarda, da sinistra a sinistra
    const x = side > 0 ? x0 + (x1 - x0) * u : x1 - (x1 - x0) * u;
    pos.setXYZ(i, x, y, side * (wide(y) + 0.004));
  }
  geo.computeVertexNormals();
  return geo;
}

export function createVanArt() {
  const pixels = new Uint8Array(ART_SIZE * ART_SIZE * 4);
  const map = new THREE.DataTexture(pixels, ART_SIZE, ART_SIZE);
  const paint = clayDecal({ drawn: map });
  const group = new THREE.Group();
  group.name = 'disegno';
  for (const side of [1, -1] as const) group.add(new THREE.Mesh(sheet(side), paint));
  group.visible = false;
  let shown = '';
  return {
    group,
    set(art: string) {
      if (art === shown) return;
      shown = art;
      group.visible = !!art;
      const cells = unpackArt(art);
      for (let i = 0; i < cells.length; i++) {
        // la prima riga del disegno è in alto, quella della texture in basso
        const row = ART_SIZE - 1 - Math.floor(i / ART_SIZE);
        const at = (row * ART_SIZE + (i % ART_SIZE)) * 4;
        const [r, g, b] = ART_INKS[cells[i]!]!;
        pixels[at] = r * 255;
        pixels[at + 1] = g * 255;
        pixels[at + 2] = b * 255;
        pixels[at + 3] = cells[i] ? 255 : 0;
      }
      map.needsUpdate = true;
    },
  };
}
