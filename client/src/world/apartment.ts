import * as THREE from 'three';
import { CITY_SEED, hashSeed, mulberry32, rollApartment, type LockLevel } from '@game/shared';
import type { RGB } from '../render/clay';
import { FLOOR_H, PALETTE, addLight, solid, type BuildContext } from './context';

// Appartamento di un blocco a pannelli, dietro una porta del pianerottolo.
// Coordinate locali: u = distanza dal muro della scala (0..APT_W), v = z locale del palazzo
// (-fz..fz, +v verso il cortile). La porta d'ingresso sta a u=0, v ∈ [DOOR_V0, DOOR_V1].

export const APT_W = 7;
export const DOOR_V0 = 4.55;
export const DOOR_V1 = 5.45;
export const DOOR_H = 2.05;
const WALL = 0.25;
const SLAB = 0.25;
const PART_V = 0.6; // tramezzo fra soggiorno (davanti) e camera (dietro)

export type SpotKind = 'tv' | 'carpet' | 'surface' | 'floor';
export interface LootSpot {
  pos: THREE.Vector3;
  kind: SpotKind;
  /** rotazione attorno a Y del modellino nel suo posto */
  yaw: number;
}

export interface ApartmentInfo {
  id: string;
  lock: LockLevel;
  /** cardine della porta, alla base */
  hinge: THREE.Vector3;
  /** +1: l'appartamento sta verso +x dalla scala, -1 verso -x */
  side: number;
  /** centro della porta, per l'interazione */
  doorCenter: THREE.Vector3;
  spots: LootSpot[];
  /** rettangolo interno nel mondo (per sapere se uno è dentro) */
  bounds: THREE.Box3;
}

export interface AptFrame {
  id: string;
  side: -1 | 1;
  /** x del muro della scala (L o R del vano) */
  wallX: number;
  bz: number;
  y: number;
  fz: number;
  top: number;
  outer: RGB;
}

const WALLPAPER: RGB[] = [
  [0.62, 0.55, 0.38],
  [0.5, 0.56, 0.5],
  [0.6, 0.48, 0.42],
  [0.5, 0.52, 0.6],
  [0.64, 0.6, 0.5],
];
const FLOORS: RGB[] = [
  [0.42, 0.26, 0.15], // parquet
  [0.5, 0.33, 0.2],
  [0.55, 0.22, 0.17], // linoleum rossiccio
  [0.4, 0.38, 0.32],
];
const FABRIC: RGB[] = [
  [0.45, 0.2, 0.18],
  [0.25, 0.32, 0.45],
  [0.42, 0.38, 0.22],
  [0.3, 0.4, 0.3],
  [0.5, 0.36, 0.32],
];
const CARPET: RGB[][] = [
  [
    [0.55, 0.12, 0.1],
    [0.12, 0.1, 0.25],
    [0.8, 0.65, 0.3],
  ],
  [
    [0.15, 0.25, 0.4],
    [0.6, 0.15, 0.12],
    [0.85, 0.8, 0.65],
  ],
  [
    [0.4, 0.12, 0.25],
    [0.15, 0.3, 0.2],
    [0.85, 0.6, 0.25],
  ],
];

const sphere = new THREE.SphereGeometry(1, 12, 9);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 12);
const mtx = new THREE.Matrix4();
const q = new THREE.Quaternion();

export function buildApartment(ctx: BuildContext, f: AptFrame): ApartmentInfo {
  const rnd = mulberry32(hashSeed(CITY_SEED, f.id));
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const { side, y, fz } = f;
  const X = (u: number) => f.wallX + side * u;
  const Z = (v: number) => f.bz + v;
  const box = (
    u0: number,
    u1: number,
    y0: number,
    y1: number,
    v0: number,
    v1: number,
    color: RGB,
    isSolid = false,
  ) => {
    const xa = X(u0),
      xb = X(u1);
    const args = [
      (xa + xb) / 2,
      y + (y0 + y1) / 2,
      Z((v0 + v1) / 2),
      Math.abs(xb - xa),
      y1 - y0,
      v1 - v0,
      color,
    ] as const;
    if (isSolid) solid(ctx, ...args);
    else ctx.clay.box(...args);
  };
  const blob = (u: number, yy: number, v: number, sx: number, sy: number, sz: number, c: RGB) => {
    mtx.compose(new THREE.Vector3(X(u), y + yy, Z(v)), q.identity(), new THREE.Vector3(sx, sy, sz));
    ctx.clay.add(sphere, mtx, c);
  };
  const post = (u: number, v: number, h: number, r: number, c: RGB, y0 = 0) => {
    mtx.compose(
      new THREE.Vector3(X(u), y + y0 + h / 2, Z(v)),
      q.identity(),
      new THREE.Vector3(r, h, r),
    );
    ctx.clay.add(cyl, mtx, c);
  };

  const CEIL = FLOOR_H - SLAB;
  const I0 = WALL,
    I1 = APT_W - WALL; // interno lungo u
  const V0 = -fz + WALL,
    V1 = fz - WALL;
  const wallpaper = pick(WALLPAPER);
  const wallpaper2 = pick(WALLPAPER);
  const floorCol = pick(FLOORS);

  // ---- guscio: solaio, muri esterni, muro della scala con la porta ----
  const isTop = f.top - (y + FLOOR_H) < 1;
  box(0, APT_W, CEIL, isTop ? f.top - y : FLOOR_H, -fz, fz, f.outer, true);
  box(APT_W - WALL, APT_W, 0, CEIL, -fz, fz, f.outer, true);
  box(0, APT_W - WALL, 0, CEIL, -fz, V0, f.outer, true);
  box(0, APT_W - WALL, 0, CEIL, V1, fz, f.outer, true);
  box(0, WALL, 0, CEIL, V0, DOOR_V0, f.outer, true);
  box(0, WALL, 0, CEIL, DOOR_V1, V1, f.outer, true);
  box(0, WALL, DOOR_H, CEIL, DOOR_V0, DOOR_V1, f.outer, true);

  // pavimento, carta da parati, battiscopa
  box(I0, I1, 0, 0.02, V0, V1, floorCol);
  const paper = (u0: number, u1: number, v0: number, v1: number, c: RGB) =>
    box(u0, u1, 0.02, CEIL, v0, v1, c);
  paper(I1 - 0.02, I1, V0, V1, wallpaper); // muro di fondo lato esterno
  paper(I0, I0 + 0.02, V0, DOOR_V0, wallpaper);
  paper(I0, I0 + 0.02, DOOR_V1, V1, wallpaper);
  box(I0, I0 + 0.02, DOOR_H, CEIL, DOOR_V0, DOOR_V1, wallpaper);
  paper(I0, I1, V1 - 0.02, V1, wallpaper); // facciata
  paper(I0, I1, V0, V0 + 0.02, wallpaper2); // retro (camera)
  box(I0, I1, CEIL - 0.02, CEIL, V0, V1, [0.82, 0.8, 0.74]); // soffitto imbiancato

  // finestre: vetri scuri con un filo di luna, davanti e dietro
  for (const wu of [2.0, 5.0]) {
    ctx.glow.box(X(wu), y + 1.5, Z(V1 - 0.03), 1.2, 1.3, 0.02, [0.07, 0.09, 0.16]);
    box(wu - 0.62, wu + 0.62, 0.82, 0.86, V1 - 0.2, V1, [0.85, 0.85, 0.8]); // davanzale
    ctx.glow.box(X(wu), y + 1.5, Z(V0 + 0.03), 1.2, 1.3, 0.02, [0.07, 0.09, 0.16]);
    // tende
    const curtain = pick(FABRIC);
    box(wu - 0.85, wu - 0.6, 0.6, CEIL - 0.1, V1 - 0.12, V1 - 0.06, curtain);
    box(wu + 0.6, wu + 0.85, 0.6, CEIL - 0.1, V1 - 0.12, V1 - 0.06, curtain);
  }

  // tramezzo con porta interna
  const DU0 = 1.2,
    DU1 = 2.1;
  box(I0, DU0, 0, CEIL, PART_V - 0.06, PART_V + 0.06, wallpaper, true);
  box(DU1, I1, 0, CEIL, PART_V - 0.06, PART_V + 0.06, wallpaper, true);
  box(DU0, DU1, 2.05, CEIL, PART_V - 0.06, PART_V + 0.06, wallpaper);

  const spots: LootSpot[] = [];
  const spot = (u: number, yy: number, v: number, kind: SpotKind, yaw = 0) =>
    spots.push({ pos: new THREE.Vector3(X(u), y + yy, Z(v)), kind, yaw: yaw * side });
  const wood: RGB = pick([PALETTE.darkWood, [0.4, 0.25, 0.14], [0.35, 0.22, 0.12]]);

  // ---- soggiorno (davanti) ----
  // "parete attrezzata" lungo il muro esterno: mobili, vetrinetta, ripiani
  box(I1 - 0.5, I1, 0, 0.8, 1.0, 4.2, wood, true);
  box(I1 - 0.45, I1, 0.8, 2.1, 1.0, 1.9, wood, true);
  box(I1 - 0.45, I1, 0.8, 2.1, 3.3, 4.2, wood, true);
  box(I1 - 0.4, I1, 0.8, 0.84, 1.9, 3.3, wood);
  box(I1 - 0.4, I1, 1.45, 1.49, 1.9, 3.3, wood);
  box(I1 - 0.45, I1, 2.05, 2.1, 1.9, 3.3, wood);
  ctx.glow.box(X(I1 - 0.25), y + 1.15, Z(2.6), 0.3, 0.02, 1.3, [0.12, 0.12, 0.1]);
  // servizio in mostra (decorativo) sulla vetrinetta
  for (let k = 0; k < 4; k++)
    blob(I1 - 0.25, 1.53, 2.0 + k * 0.32, 0.06, 0.04, 0.06, [0.9, 0.9, 0.86]);
  spot(I1 - 0.25, 0.86, 2.6, 'surface', Math.PI / 2);
  spot(I1 - 0.25, 1.51, 2.3, 'surface', Math.PI / 2);
  spot(I1 - 0.25, 0.82, 3.7, 'surface', Math.PI / 2);

  // divano sotto la finestra con i braccioli e il copridivano
  const sofa = pick(FABRIC);
  box(3.2, 5.6, 0, 0.45, V1 - 0.85, V1 - 0.05, sofa, true);
  box(3.2, 5.6, 0.45, 0.95, V1 - 0.25, V1 - 0.05, sofa);
  box(3.2, 3.4, 0.45, 0.65, V1 - 0.85, V1 - 0.05, sofa);
  box(5.4, 5.6, 0.45, 0.65, V1 - 0.85, V1 - 0.05, sofa);
  box(3.6, 4.6, 0.46, 0.48, V1 - 0.8, V1 - 0.3, [0.85, 0.82, 0.7]);
  spot(4.9, 0.47, V1 - 0.5, 'surface');

  // tavolino con centrino
  box(3.7, 5.0, 0.42, 0.46, 3.3, 4.0, wood, true);
  for (const [uu, vv] of [
    [3.8, 3.4],
    [4.9, 3.4],
    [3.8, 3.9],
    [4.9, 3.9],
  ] as const)
    box(uu - 0.03, uu + 0.03, 0, 0.42, vv - 0.03, vv + 0.03, wood);
  box(4.1, 4.6, 0.46, 0.47, 3.45, 3.85, [0.9, 0.9, 0.85]);
  spot(4.35, 0.47, 3.65, 'surface');

  // mobiletto della TV di fronte al divano
  box(3.6, 5.0, 0, 0.6, 0.75, 1.3, wood, true);
  spot(4.3, 0.6, 1.02, 'tv');
  spot(3.9, 0.6, 1.05, 'surface');
  // poltrona
  const arm = pick(FABRIC);
  box(1.8, 2.6, 0, 0.42, 3.6, 4.4, arm, true);
  box(1.8, 2.0, 0.42, 1.0, 3.6, 4.4, arm);

  // tappeto alla parete del tramezzo, sopra il mobiletto
  spot(4.3, 1.6, PART_V + 0.08, 'carpet');
  // tappeto a terra (decorativo)
  const rug = pick(CARPET);
  box(2.8, 5.8, 0.02, 0.035, 2.0, 4.6, rug[0]!);
  box(3.0, 5.6, 0.035, 0.05, 2.2, 4.4, rug[1]!);
  box(4.0, 4.6, 0.05, 0.065, 3.0, 3.6, rug[2]!);

  // angolo cucina vicino all'ingresso: frigo bombato, fornello, tavolo con sgabelli
  box(I0 + 0.05, I0 + 0.7, 0, 1.6, PART_V + 0.1, PART_V + 0.75, [0.88, 0.88, 0.84], true);
  blob(I0 + 0.38, 1.6, PART_V + 0.42, 0.33, 0.12, 0.33, [0.88, 0.88, 0.84]);
  box(I0 + 0.7, I0 + 0.72, 0.9, 1.0, PART_V + 0.3, PART_V + 0.34, PALETTE.metal);
  spot(I0 + 0.38, 1.72, PART_V + 0.42, 'surface');
  box(I0 + 0.05, I0 + 0.65, 0, 0.85, PART_V + 0.85, PART_V + 1.45, [0.85, 0.83, 0.78], true);
  for (const dv of [1.0, 1.3]) post(I0 + 0.35, PART_V + dv, 0.02, 0.1, [0.15, 0.15, 0.15], 0.85);
  box(I0 + 0.2, I0 + 1.2, 0.73, 0.77, 2.0, 2.9, [0.75, 0.72, 0.6], true);
  for (const [uu, vv] of [
    [I0 + 0.25, 2.05],
    [I0 + 1.15, 2.05],
    [I0 + 0.25, 2.85],
    [I0 + 1.15, 2.85],
  ] as const)
    box(uu - 0.03, uu + 0.03, 0, 0.73, vv - 0.03, vv + 0.03, PALETTE.metal);
  spot(I0 + 0.7, 0.77, 2.45, 'surface');
  for (const sv of [1.75, 3.15]) post(I0 + 0.7, sv, 0.45, 0.17, [0.6, 0.2, 0.15]);
  // barattoli sul tavolo
  if (rnd() < 0.6) post(I0 + 0.45, 2.3, 0.18, 0.06, [0.8, 0.82, 0.75], 0.77);
  // attaccapanni accanto alla porta, con un cappotto
  post(I0 + 0.15, DOOR_V0 - 0.4, 1.8, 0.03, wood);
  blob(I0 + 0.2, 1.4, DOOR_V0 - 0.4, 0.15, 0.4, 0.2, pick(FABRIC));
  spot(I0 + 0.4, 0.02, DOOR_V0 - 0.9, 'floor');
  spot(2.6, 0.02, 1.4, 'floor', 0.6);

  // ---- camera (dietro) ----
  const bed = pick(FABRIC);
  box(3.4, 5.6, 0, 0.45, V0, V0 + 2.0, wood, true);
  box(3.45, 5.55, 0.45, 0.6, V0 + 0.05, V0 + 1.95, [0.85, 0.83, 0.78]);
  box(3.45, 5.55, 0.6, 0.66, V0 + 0.6, V0 + 1.95, bed);
  box(3.4, 5.6, 0.45, 1.1, V0, V0 + 0.08, wood);
  blob(4.5, 0.72, V0 + 0.35, 0.5, 0.12, 0.22, [0.92, 0.9, 0.86]);
  // qualcuno dorme: un mucchio sotto la coperta e una testa sul cuscino
  if (rnd() < 0.55) {
    blob(4.5, 0.75, V0 + 1.2, 0.45, 0.18, 0.6, bed);
    blob(4.5 + (rnd() - 0.5) * 0.3, 0.86, V0 + 0.42, 0.15, 0.15, 0.15, [0.88, 0.66, 0.52]);
    blob(
      4.5,
      0.97,
      V0 + 0.38,
      0.13,
      0.08,
      0.13,
      pick([
        [0.25, 0.2, 0.15],
        [0.7, 0.7, 0.68],
        [0.5, 0.35, 0.2],
      ] as RGB[]),
    );
  }
  spot(5.95, 0.02, V0 + 2.3, 'floor', 0.3);
  // comodino con abat-jour
  box(5.75, 6.3, 0, 0.55, V0 + 0.1, V0 + 0.6, wood, true);
  post(6.0, V0 + 0.35, 0.3, 0.12, [0.85, 0.75, 0.5], 0.55);
  spot(6.0, 0.55, V0 + 0.35, 'surface');
  // armadio
  box(I1 - 0.6, I1, 0, 2.1, -3.0, -0.6, wood, true);
  box(I1 - 0.61, I1 - 0.6, 0.2, 2.0, -1.82, -1.78, [0.15, 0.1, 0.06]);
  spot(I1 - 0.8, 0.02, -1.2, 'floor', Math.PI / 2);
  // cassettiera con specchio
  box(I0 + 0.05, I0 + 0.55, 0, 0.9, -4.6, -3.2, wood, true);
  ctx.glow.box(X(I0 + 0.04), y + 1.45, Z(-3.9), 0.02, 0.8, 0.6, [0.15, 0.17, 0.2]);
  spot(I0 + 0.3, 0.9, -3.6, 'surface', Math.PI / 2);
  spot(I0 + 0.3, 0.9, -4.3, 'surface', Math.PI / 2);
  // macchina da cucire, sotto il letto, ecc.
  box(1.4, 2.4, 0, 0.75, V0 + 0.05, V0 + 0.6, wood, true);
  spot(1.9, 0.75, V0 + 0.33, 'surface');

  // luce: un po' di luna dalle finestre, così si vede anche senza torcia
  addLight(ctx, X(3.5), y + 1.8, Z(V1 - 1.5), [0.32, 0.38, 0.6], 0.9, 6);
  addLight(ctx, X(3.5), y + 1.8, Z(V0 + 1.5), [0.32, 0.38, 0.6], 0.8, 6);
  if (rnd() < 0.2) {
    // qualcuno ha lasciato accesa la lampada della cucina
    ctx.glow.box(X(I0 + 0.7), y + CEIL - 0.15, Z(2.45), 0.15, 0.12, 0.15, [1, 0.9, 0.6]);
    addLight(ctx, X(I0 + 0.7), y + CEIL - 0.3, Z(2.45), PALETTE.bulb, 1.0, 5);
  }

  const xa = X(I0),
    xb = X(I1);
  return {
    id: f.id,
    lock: rollApartment(CITY_SEED, f.id).lock,
    hinge: new THREE.Vector3(X(WALL / 2), y, Z(DOOR_V0)),
    side,
    doorCenter: new THREE.Vector3(X(0), y + 1, Z((DOOR_V0 + DOOR_V1) / 2)),
    spots,
    bounds: new THREE.Box3(
      new THREE.Vector3(Math.min(xa, xb), y - 0.1, Z(V0)),
      new THREE.Vector3(Math.max(xa, xb), y + CEIL, Z(V1)),
    ),
  };
}
