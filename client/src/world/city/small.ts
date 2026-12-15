import * as THREE from 'three';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { PALETTE, movedContext, solid, type BuildContext } from '../context';
import type { Building, Side } from './plan';

// Gli edifici che non sono palazzi: negozi, edifici speciali (scuola, casa della cultura…), casette. Per
// ora sono tutti chiusi: serrande giù, luci spente, dentro pieni. Si costruiscono col davanti verso +x e
// il centro in zero, e un contesto li gira e li mette al loro posto.

/** di quanto girare perché +x guardi da quella parte */
export const SIDE_YAW: Record<Side, number> = {
  e: 0,
  n: Math.PI / 2,
  w: Math.PI,
  s: -Math.PI / 2,
};

/** tetto a padiglione: piramide tronca, lato di base 2, alta 1 */
const ROOF = new THREE.CylinderGeometry(0.25 * Math.SQRT2, Math.SQRT2, 1, 4, 1)
  .rotateY(Math.PI / 4)
  .toNonIndexed();
ROOF.computeVertexNormals();
ROOF.setIndex(Array.from({ length: ROOF.attributes.position!.count }, (_, i) => i));
const mtx = new THREE.Matrix4();

const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const WHITE: RGB = [0.78, 0.76, 0.7];
const RUSTY: RGB = [0.45, 0.28, 0.2];

/** colore dei muri e disegni delle insegne, una per porta */
const SHOPS: Record<string, { wall: RGB; signs: string[] }> = {
  n1: { wall: [0.72, 0.66, 0.52], signs: ['pane'] },
  n2: { wall: [0.6, 0.62, 0.62], signs: ['bilancia'] },
  n3: { wall: [0.66, 0.6, 0.55], signs: ['chiave', 'forbici', 'croce'] },
  n4: { wall: [0.5, 0.54, 0.56], signs: ['gomma'] },
  n5: { wall: [0.58, 0.42, 0.32], signs: ['boccale'] },
  n6: { wall: [0.55, 0.62, 0.7], signs: ['busta'] },
  n7: { wall: [0.42, 0.5, 0.38], signs: ['pesce'] },
  n8: { wall: [0.6, 0.52, 0.36], signs: ['bilancia'] },
};

interface Frame {
  ctx: BuildContext;
  /** profondità (lungo x, il davanti è +x) e lunghezza della facciata (lungo z) */
  deep: number;
  long: number;
  rnd: () => number;
  put(id: string, x: number, y: number, z: number, yaw?: number, o?: AssetOpts): void;
}

/** una fila di finestre sulla facciata davanti (s = 1) o dietro (s = -1) */
function windows(
  f: Frame,
  s: 1 | -1,
  y: number,
  step: number,
  c: RGB,
  skip?: (z: number) => boolean,
) {
  const n = Math.max(1, Math.floor(f.long / step));
  for (let i = 0; i < n; i++) {
    const z = -f.long / 2 + ((i + 0.5) * f.long) / n;
    if (skip?.(z)) continue;
    f.ctx.clay.box((s * f.deep) / 2, y, z, 0.12, 1.7, 1.5, WHITE);
    f.ctx.glow.box((s * f.deep) / 2 + s * 0.05, y, z, 0.1, 1.45, 1.25, c);
  }
}

/** corpo pieno, zoccolo sporco e cornicione */
function body(f: Frame, h: number, wall: RGB) {
  solid(f.ctx, 0, h / 2, 0, f.deep, h, f.long, wall);
  f.ctx.clay.box(0, 0.35, 0, f.deep + 0.12, 0.7, f.long + 0.12, shade(wall, 0.62));
  f.ctx.clay.box(0, h + 0.12, 0, f.deep + 0.5, 0.28, f.long + 0.5, shade(wall, 0.75));
}

function shop(f: Frame, b: Building) {
  const look = SHOPS[b.id] ?? SHOPS.n1!;
  const h = b.floors > 1 ? 7 : 4;
  body(f, h, look.wall);
  const front = f.deep / 2;
  // marciapiede di cemento davanti alla vetrina
  f.ctx.decal.box(front + 1.2, 0.03, 0, 2.4, 0.01, f.long, [0.5, 0.49, 0.45]);
  const n = b.doors ?? 1;
  const unit = f.long / n;
  const pick = <T>(a: T[]) => a[Math.floor(f.rnd() * a.length)]!;
  for (let i = 0; i < n; i++) {
    const z = -f.long / 2 + (i + 0.5) * unit;
    f.put('serranda-negozio', front, 0, z, 0, { variant: pick(['sana', 'ammaccata', 'scritta']) });
    f.put('insegna-negozio', front + 0.02, 2.95, z, 0, {
      variant: look.signs[i % look.signs.length]!,
    });
    // vetrine ai lati della porta, quante ce ne stanno
    for (const s of [-1, 1])
      for (let d = 3; d + 1.4 < unit / 2; d += 3)
        f.put('vetrina-negozio', front, 0.45, z + s * d, 0, {
          variant: pick(['piena', 'piena', 'vuota', 'rotta']),
        });
  }
  if (b.floors > 1) windows(f, 1, 5.2, 3, PALETTE.darkWindow);
  // il retro: una porta di lamiera e la roba buttata
  f.ctx.clay.box(-front - 0.03, 1.05, 0, 0.08, 2.1, 1.1, RUSTY);
  for (let i = 0; i < 3; i++) f.put('cassetta-frutta', -front - 0.7, 0, 1.6 + i * 0.75, f.rnd());
  f.put('sacco-spazzatura', -front - 0.8, 0, -1.8);
}

function special(f: Frame, b: Building) {
  const front = f.deep / 2;
  const door = (w: number, c: RGB, z = 0) => f.ctx.clay.box(front + 0.04, 1.2, z, 0.1, 2.4, w, c);
  const notDoor = (z: number) => Math.abs(z) < 2;
  switch (b.id) {
    case 'u1': {
      // casa della cultura: colonne, scalinata e il mosaico
      const wall: RGB = [0.78, 0.7, 0.52];
      body(f, 9, wall);
      for (let i = 0; i < 6; i++) {
        const z = -f.long / 2 + 2 + (i * (f.long - 4)) / 5;
        f.ctx.clay.box(front + 1.6, 3.4, z, 0.8, 6.8, 0.8, WHITE);
        f.ctx.phys.box(front + 1.6, 3.4, z, 0.4, 3.4, 0.4);
      }
      f.ctx.clay.box(front + 1, 7, 0, 2.6, 0.5, f.long, WHITE);
      solid(f.ctx, front + 1.2, 0.08, 0, 2.8, 0.16, f.long - 1, [0.5, 0.48, 0.45]);
      door(4, RUSTY);
      windows(f, 1, 4.6, 4, PALETTE.darkWindow);
      f.put('mosaico', 0, 2, f.long / 2, -Math.PI / 2, { variant: 'sole' });
      break;
    }
    case 'u2': {
      const wall: RGB = [0.74, 0.72, 0.62];
      body(f, 9.6, wall);
      for (const s of [-1, 1] as const)
        for (let fl = 0; fl < 3; fl++)
          windows(f, s, 1.9 + fl * 3, 3.2, PALETTE.darkWindow, fl ? undefined : notDoor);
      door(2.6, [0.3, 0.42, 0.5]);
      f.ctx.clay.box(front + 1.2, 2.8, 0, 2.6, 0.2, 5, shade(wall, 0.7));
      break;
    }
    case 'u3': {
      // magazzino della frutta: mattoni, tre portoni di lamiera, tetto basso
      const wall: RGB = [0.55, 0.36, 0.28];
      body(f, 5.5, wall);
      for (const z of [-9, 0, 9]) f.put('saracinesca', front + 0.02, 0, z);
      for (let i = 0; i < 6; i++)
        f.put('cassetta-frutta', front + 1 + (i % 2) * 0.7, 0, 3.5 + i * 0.5);
      break;
    }
    case 'u4': {
      // centrale termica: la ciminiera si vede da lontano
      const wall: RGB = [0.52, 0.4, 0.34];
      body(f, 6.5, wall);
      windows(f, 1, 4.4, 3, PALETTE.darkWindow);
      // di lato: dal centro della facciata partono i tubi
      door(2, RUSTY, -4);
      solid(f.ctx, -f.deep / 2 - 1.6, 11, 3, 2.2, 22, 2.2, [0.58, 0.36, 0.28]);
      for (const y of [17, 20]) f.ctx.clay.box(-f.deep / 2 - 1.6, y, 3, 2.35, 1.1, 2.35, WHITE);
      break;
    }
    default: {
      // asilo abbandonato: finestre murate dalle assi, intonaco che cade
      const wall: RGB = [0.66, 0.62, 0.48];
      body(f, 6.4, wall);
      for (const s of [-1, 1] as const)
        for (let fl = 0; fl < 2; fl++) {
          windows(f, s, 1.9 + fl * 3, 3, [0.04, 0.04, 0.05], fl ? undefined : notDoor);
          for (let z = -f.long / 2 + 1.6; z < f.long / 2; z += 3.3)
            if (f.rnd() < 0.6 && !(fl === 0 && notDoor(z)))
              f.ctx.clay.box(
                s * (front + 0.14),
                1.9 + fl * 3,
                z,
                0.06,
                0.24,
                1.9,
                [0.4, 0.3, 0.2],
                [(f.rnd() - 0.5) * 0.7, 0, 0],
              );
        }
      door(1.8, [0.4, 0.3, 0.2]);
    }
  }
}

const HOUSES: { wall: RGB; roof: RGB }[] = [
  { wall: [0.78, 0.74, 0.62], roof: [0.48, 0.26, 0.2] },
  { wall: [0.36, 0.52, 0.62], roof: [0.42, 0.42, 0.44] },
  { wall: [0.62, 0.64, 0.5], roof: [0.5, 0.3, 0.22] },
];

function house(f: Frame, rnd: () => number) {
  const look = HOUSES[Math.floor(rnd() * HOUSES.length)]!;
  const h = 2.9;
  solid(f.ctx, 0, h / 2, 0, f.deep, h, f.long, look.wall);
  f.ctx.clay.box(0, 0.3, 0, f.deep + 0.1, 0.6, f.long + 0.1, shade(look.wall, 0.6));
  mtx.makeScale(f.deep / 2 + 0.5, 2, f.long / 2 + 0.5).setPosition(0, h + 1, 0);
  f.ctx.clay.add(ROOF, mtx, look.roof);
  f.ctx.phys.box(0, h + 0.7, 0, f.deep / 2, 0.7, f.long / 2);
  f.ctx.clay.box(-1, h + 2, 1.5, 0.7, 1.6, 0.7, [0.5, 0.34, 0.28]);
  windows(
    f,
    1,
    1.6,
    2.8,
    rnd() < 0.4 ? PALETTE.litWindow : PALETTE.darkWindow,
    (z) => Math.abs(z) < 1,
  );
  windows(f, -1, 1.6, 3.5, PALETTE.darkWindow);
  f.ctx.clay.box(f.deep / 2 + 0.04, 1.05, 0, 0.1, 2.1, 1, [0.35, 0.24, 0.16]);
  f.ctx.clay.box(f.deep / 2 + 0.7, 2.4, 0, 1.4, 0.1, 1.8, look.roof);
}

/** Costruisce un negozio, un edificio speciale o una casetta, chiusi. */
export function buildSmall(city: BuildContext, b: Building, rnd: () => number) {
  const turned = movedContext(city, b.x, b.z, SIDE_YAW[b.side] - ((b.yaw ?? 0) * Math.PI) / 180);
  const along = b.side === 'n' || b.side === 's';
  const f: Frame = {
    ctx: turned.ctx,
    deep: along ? b.d : b.w,
    long: along ? b.w : b.d,
    rnd,
    put: (id, x, y, z, yaw = 0, o = {}) => stampAsset(turned.ctx, id, x, y, z, yaw, { rnd, ...o }),
  };
  if (b.small === 'negozio') shop(f, b);
  else if (b.small === 'speciale') special(f, b);
  else house(f, rnd);
  turned.done();
}

/** Lo scheletro di un palazzo mai finito: pilastri e solai, nel cantiere fermo. */
export function buildSkeleton(city: BuildContext, x: number, z: number) {
  const C: RGB = [0.52, 0.51, 0.48];
  for (let fl = 0; fl < 3; fl++) {
    for (const px of [-9, -3, 3, 9])
      for (const pz of [-4, 4]) {
        // all'ultimo piano qualche pilastro non l'hanno mai alzato
        if (fl === 2 && (px > 0 || pz > 0)) continue;
        solid(city, x + px, fl * 3 + 1.4, z + pz, 0.5, 2.8, 0.5, C);
      }
    if (fl < 2) solid(city, x - fl * 3, fl * 3 + 2.9, z, 20 - fl * 6, 0.25, 9.5, shade(C, 0.9));
  }
}
