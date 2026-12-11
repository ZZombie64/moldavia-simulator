import * as THREE from 'three';
import { CITY_SEED, hashSeed, mulberry32, rollApartment, type LockLevel } from '@game/shared';
import { stampAsset, type AssetOpts } from '../assets';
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

  // ---- mobili: tutti dalla libreria (assets/), qui solo dove vanno ----
  /** verso cui guarda il davanti del mobile, nelle coordinate dell'appartamento */
  const FACE = { 'u+': [side, 0], 'u-': [-side, 0], 'v+': [0, 1], 'v-': [0, -1] } as const;
  const place = (
    id: string,
    u: number,
    v: number,
    face: keyof typeof FACE,
    o?: AssetOpts,
    yy = 0,
  ) => {
    const [fx, fz] = FACE[face];
    stampAsset(ctx, id, X(u), y + yy, Z(v), Math.atan2(-fz, fx), o);
  };
  const legno = { legno: wood };

  // ---- soggiorno (davanti) ----
  // "parete attrezzata" lungo il muro esterno: mobili, vetrinetta, servizio buono
  place('parete-attrezzata', I1 - 0.25, 2.6, 'u-', { colors: legno });
  spot(I1 - 0.25, 0.86, 2.6, 'surface', Math.PI / 2);
  spot(I1 - 0.25, 1.51, 2.3, 'surface', Math.PI / 2);
  spot(I1 - 0.25, 0.82, 3.7, 'surface', Math.PI / 2);

  // divano sotto la finestra
  place('divano', 4.4, V1 - 0.45, 'v-', { colors: { stoffa: pick(FABRIC) } });
  spot(4.9, 0.47, V1 - 0.5, 'surface');

  place('tavolino', 4.35, 3.65, 'v-', { colors: legno });
  spot(4.35, 0.47, 3.65, 'surface');

  // mobiletto della TV di fronte al divano
  place('mobile-tv', 4.3, 1.025, 'v+', { colors: legno });
  spot(4.3, 0.6, 1.02, 'tv');
  spot(3.9, 0.6, 1.05, 'surface');
  place('poltrona', 2.2, 4.0, 'u+', { colors: { stoffa: pick(FABRIC) } });

  // tappeto alla parete del tramezzo, sopra il mobiletto
  spot(4.3, 1.6, PART_V + 0.08, 'carpet');
  const rug = pick(CARPET);
  place('tappeto', 4.3, 3.3, 'v-', { colors: { a: rug[0]!, b: rug[1]!, c: rug[2]! } });
  place('pianta', I1 - 0.35, PART_V + 0.3, 'u-', { rnd });
  place('lampadario', 4.3, 2.6, 'v+', undefined, CEIL);

  // angolo cucina vicino all'ingresso: frigo bombato, fornello, tavolo con sgabelli
  place('frigo', I0 + 0.375, PART_V + 0.425, 'u+');
  spot(I0 + 0.38, 1.72, PART_V + 0.42, 'surface');
  place('fornello', I0 + 0.35, PART_V + 1.15, 'u+');
  place('tavolo-cucina', I0 + 0.7, 2.45, 'u+');
  spot(I0 + 0.7, 0.77, 2.45, 'surface');
  for (const sv of [1.75, 3.15]) place('sgabello', I0 + 0.7, sv, 'u+');
  if (rnd() < 0.6) place('barattolo', I0 + 0.45, 2.3, 'u+', undefined, 0.77);
  place('attaccapanni', I0 + 0.15, DOOR_V0 - 0.4, 'u+', {
    colors: { legno: wood, cappotto: pick(FABRIC) },
  });
  spot(I0 + 0.4, 0.02, DOOR_V0 - 0.9, 'floor');
  spot(2.6, 0.02, 1.4, 'floor', 0.6);

  // ---- camera (dietro) ----
  const bed = pick(FABRIC);
  const sleeping = rnd() < 0.55;
  place('letto', 4.5, V0 + 1.0, 'v+', {
    colors: {
      legno: wood,
      coperta: bed,
      capelli: pick([
        [0.25, 0.2, 0.15],
        [0.7, 0.7, 0.68],
        [0.5, 0.35, 0.2],
      ] as RGB[]),
    },
    variant: sleeping ? 'qualcuno-dorme' : 'vuoto',
    rnd,
  });
  spot(5.95, 0.02, V0 + 2.3, 'floor', 0.3);
  place('comodino', 6.025, V0 + 0.35, 'v+', { colors: legno });
  spot(6.0, 0.55, V0 + 0.35, 'surface');
  place('armadio', I1 - 0.3, -1.8, 'u-', { colors: legno });
  spot(I1 - 0.8, 0.02, -1.2, 'floor', Math.PI / 2);
  place('cassettiera', I0 + 0.3, -3.9, 'u+', { colors: legno });
  spot(I0 + 0.3, 0.9, -3.6, 'surface', Math.PI / 2);
  spot(I0 + 0.3, 0.9, -4.3, 'surface', Math.PI / 2);
  place('macchina-cucire', 1.9, V0 + 0.325, 'v+', { colors: legno });
  spot(1.9, 0.75, V0 + 0.33, 'surface');

  // luce: un po' di luna dalle finestre, così si vede anche senza torcia
  addLight(ctx, X(3.5), y + 1.8, Z(V1 - 1.5), [0.32, 0.38, 0.6], 0.9, 6);
  addLight(ctx, X(3.5), y + 1.8, Z(V0 + 1.5), [0.32, 0.38, 0.6], 0.8, 6);
  // la lampada della cucina: a volte qualcuno l'ha lasciata accesa
  place(
    'lampada-soffitto',
    I0 + 0.7,
    2.45,
    'u+',
    { variant: rnd() < 0.2 ? 'accesa' : 'spenta' },
    CEIL,
  );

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
