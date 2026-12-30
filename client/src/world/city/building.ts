import * as THREE from 'three';
import { buildKit, stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import {
  CITY_SEED,
  COLLAPSED_STAIRS,
  ELEVATOR_BUILDING,
  apartmentId,
  hashSeed,
  mulberry32,
} from '@game/shared';
import type { ApartmentInfo } from '../apartments/apartment';
import { balconyOf } from '../apartments/apartmentPlans';
import { FLOOR_H, PALETTE, solid, type BuildContext } from '../context';
import { Skin, blur, cuts, onWall, shade as darker, type Hole } from '../grime';
import { HALF, buildingNumber, entrances, faces, type Building } from './plan';
import { wearFront, wearRoof, type FrontWear } from './facciata';
import { EMBLEM_HALF, baseBalcony, baseTv, baseWindow, buildBaseBuilding, dressBase } from './base';
import { HATCH, SHAFT, THROUGH, buildStairwellBuilding, stairHalfW } from './stairwell';
import { OPEN_GARAGE, buildOpenGarage, inOpenGarage } from '../garage/open';

/** il centro della barricata della scala crollata, dal centro del vano (verso −x): in mezzo alla rampa crollata */
export const BARRICADE_X = 0.7;

// Un palazzo visto da fuori (facciata, balconi, portoni, tetto); quelli aperti hanno la scala vera.

/** Un vano scala percorribile: x del centro, z del palazzo, mezza profondità, piani. */
export interface Stairwell {
  /** numero interno del palazzo (Building.bi) */
  bi: number;
  x: number;
  z: number;
  fz: number;
  floors: number;
  /** il palazzo 19: chiocciola attorno all'ascensore; il centro del vano è a (x, z + SPIRAL_Z) */
  spiral?: boolean;
  /** la scala con la portinaia: dove siede nella guardiola (guarda verso la scala) e dove sta il telefono */
  porter?: {
    seat: THREE.Vector3;
    yaw: number;
    phone: THREE.Vector3;
    eye: THREE.Vector3;
    /** dov'è la guardiola, girata come lei: i suoi vetri li mette game/booths.ts */
    booth?: THREE.Vector3;
  };
  /**
   * la scala crollata: il piano da cui parte la rampa crollata (COLLAPSED_STAIRS), dove sta la barricata (al piede
   * del mucchio, larga quanto la rampa, al centro della base; guarda il pianerottolo)
   */
  collapse?: { floor: number; barricade: THREE.Vector3 };
  /**
   * il palazzo col ballatoio: le ringhiere da cui si salta giù o si cala la roba (per piano, dal primo in su: da
   * a a b, `out` verso il vuoto) e la scala esterna sulla testata di destra: rampe nella striscia `ax` (salgono da
   * `zBack` a `zFront`, il filo della facciata), passerelle per tornare indietro nella striscia `bx`
   */
  gallery?: {
    rails: { floor: number; a: THREE.Vector3; b: THREE.Vector3; out: THREE.Vector3 }[];
    ax: number;
    bx: number;
    zBack: number;
    zFront: number;
  };
  /** la scala col pozzo: le ringhiere dei pianerottoli sul vuoto, da cui si cala la roba in fondo */
  shaft?: { rails: { floor: number; a: THREE.Vector3; b: THREE.Vector3; out: THREE.Vector3 }[] };
  /** la casa dei portuali: i portelloni da cui si cala la roba in strada; la scala è di legno e scricchiola */
  hoist?: { rails: { floor: number; a: THREE.Vector3; b: THREE.Vector3; out: THREE.Vector3 }[] };
  /** la scala passante: la porta sul retro (sul filo del muro; fuori è −z) */
  back?: { x: number; z: number };
  /** la casa dei portuali: le finestre di ogni casa, che si accendono con chi c'è dentro (npc/shiftSigns.ts) */
  windows?: { floor: number; side: number; at: THREE.Vector3; size: THREE.Vector3; out: number }[];
}

/** il ballatoio (catalog/citta/scalaBallatoio.ts): profondo, lungo un pezzo; la scala esterna: larga, lunga un piano */
const GALLERY_DEPTH = 1.4;
const GALLERY_PIECE = 7;
const OUT_STAIR_W = 1.2;
const OUT_STAIR_LEN = 7.2;
/** le varianti del ballatoio, a caso ma uguali per tutti */
const GALLERY_LOOKS = ['vuoto', 'panni', 'piante', 'panni', 'vuoto'];

/**
 * Il fuori del palazzo col ballatoio (docs/design.md, «Tipi di scala»): dal primo piano in su il ballatoio lungo tutta
 * la facciata, e sulla testata di destra la scala esterna. Ogni piano di scala sale dritto da dietro fino al
 * ballatoio di sopra; per prendere quella dopo si torna indietro sulla passerella accanto (striscia b) e da lì, con
 * un pianerottolo, si passa all'attacco della rampa. Nel contesto di fuori: c'è anche le notti che è chiuso.
 */
function buildGallery(ctx: BuildContext, b: Building): NonNullable<Stairwell['gallery']> {
  const rnd = mulberry32(hashSeed(CITY_SEED, `ballatoio:${b.id}`));
  const front = b.z + b.d / 2;
  const x0 = b.x - b.w / 2;
  const east = b.x + b.w / 2;
  const ax = east + OUT_STAIR_W / 2;
  const bx = east + OUT_STAIR_W + GALLERY_DEPTH / 2;
  const zBack = front - OUT_STAIR_LEN;
  const rails: NonNullable<Stairwell['gallery']>['rails'] = [];
  // il ballatoio arriva fin sopra la striscia della scala
  const len = b.w + OUT_STAIR_W;
  const n = Math.ceil(len / GALLERY_PIECE);
  const piece = len / n;
  for (let k = 1; k < b.floors; k++) {
    const y = k * FLOOR_H;
    for (let i = 0; i < n; i++)
      stampAsset(ctx, 'ballatoio', x0 + (i + 0.5) * piece, y, front, -Math.PI / 2, {
        variant: GALLERY_LOOKS[Math.floor(rnd() * GALLERY_LOOKS.length)],
        stretch: [1, 1, piece / GALLERY_PIECE],
      });
    rails.push({
      floor: k,
      a: new THREE.Vector3(x0, y, front + GALLERY_DEPTH),
      b: new THREE.Vector3(east + OUT_STAIR_W, y, front + GALLERY_DEPTH),
      out: new THREE.Vector3(0, 0, 1),
    });
  }
  for (let k = 0; k < b.floors - 1; k++) {
    const y = k * FLOOR_H;
    stampAsset(ctx, 'scala-esterna', east, y, zBack);
    if (k === 0) continue;
    // la passerella per tornare indietro (un ballatoio girato lungo la testata) e il pianerottolo all'attacco
    const z0 = zBack - OUT_STAIR_W;
    const z1 = front + GALLERY_DEPTH;
    stampAsset(ctx, 'ballatoio', east + OUT_STAIR_W, y, (z0 + z1) / 2, 0, {
      variant: 'vuoto',
      stretch: [1, 1, (z1 - z0) / GALLERY_PIECE],
    });
    solid(
      ctx,
      ax,
      y - 0.1,
      zBack - OUT_STAIR_W / 2,
      OUT_STAIR_W,
      0.2,
      OUT_STAIR_W,
      PALETTE.concrete,
    );
    rails.push({
      floor: k,
      a: new THREE.Vector3(east + OUT_STAIR_W + GALLERY_DEPTH, y, z0),
      b: new THREE.Vector3(east + OUT_STAIR_W + GALLERY_DEPTH, y, z1),
      out: new THREE.Vector3(1, 0, 0),
    });
  }
  return { rails, ax, bx, zBack, zFront: front };
}

/** padiglione: piramide tronca a quattro falde, lato di base 2, alta 1 */
const HIP = new THREE.CylinderGeometry(0.6 * Math.SQRT2, Math.SQRT2, 1, 4, 1)
  .rotateY(Math.PI / 4)
  .toNonIndexed();
HIP.computeVertexNormals();
// spigoli netti, ma con l'indice: StaticBatch fonde solo geometrie indicizzate
HIP.setIndex(Array.from({ length: HIP.attributes.position!.count }, (_, i) => i));
const mtx = new THREE.Matrix4();
const MOSAICS = ['sole', 'onde', 'vite'];

/**
 * un numero fra 0 e 1 fisso per ogni posto della facciata: i dettagli nuovi (cornici, grondaie, tubo del gas) non
 * prendono niente dal generatore della città, così tutto il resto resta dov'era, uguale per tutti
 */
function spotHash(...n: number[]) {
  let h = 2166136261;
  for (const x of n) h = Math.imul(h ^ Math.round(x * 100), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const CURTAINS: RGB[] = [
  [0.9, 0.85, 0.7],
  [0.85, 0.6, 0.5],
  [0.7, 0.78, 0.65],
  [0.92, 0.9, 0.88],
];
/** che cornice ha la finestra: al pianterreno le grate, sopra tende e vasi di gerani */
function windowLook(h: number, fl: number) {
  if (fl === 0) return h < 0.45 ? 'grata' : h < 0.53 ? 'cartone' : 'cornice';
  return h < 0.3 ? 'tende' : h < 0.4 ? 'vasi' : h < 0.43 ? 'cartone' : 'cornice';
}

/** i balconi seguono la facciata: in colonna, a coppie o sparsi */
function hasBalcony(b: Building, col: number, r: number) {
  if (b.style === 'fasce') return col % 3 === 1;
  if (b.style === 'mosaico') return col % 5 === 1 || col % 5 === 2;
  return r < (b.style === 'mattoni' ? 0.15 : 0.35);
}

/** I balconi agibili di un palazzo che si apre: piano e posto lungo la facciata della scala. */
export function openBalconies(b: Building, bi: number): { id: string; fl: number; t: number }[] {
  // col ballatoio niente balconi: ci passa davanti il ballatoio (AptFrame.noBalcony)
  if (b.open === undefined || b.stair === 'ballatoio') return [];
  const door = entrances(b.w)[b.open]!;
  return Array.from({ length: b.floors }, (_, fl) =>
    ([-1, 1] as const).flatMap((side) => {
      const id = apartmentId(bi, fl, side);
      const u = balconyOf(id);
      // mezzo vano della scala, dove comincia l'appartamento (più largo nel palazzo con la chiocciola)
      const half = stairHalfW(b.id === ELEVATOR_BUILDING);
      return u === null ? [] : [{ id, fl, t: door + side * (half + u) }];
    }),
  ).flat();
}

/** la porta sul retro della scala passante (world/city/stairwell.ts, THROUGH), o null */
export function backDoor(b: Building): { x: number; z: number } | null {
  if (b.open === undefined || b.stair !== 'passante') return null;
  return { x: b.x + entrances(b.w)[b.open]! + THROUGH.exit, z: b.z - b.d / 2 };
}

/** Disegno della facciata, piatto sul muro: giunti, fasce di colore o marcapiani. `gap`: la colonna della scala. */
function trim(
  ctx: BuildContext,
  b: Building,
  bi: number,
  f: ReturnType<typeof faces>[number],
  along: (t: number) => [number, number],
  gap: number | null,
  /** portefinestre aperte, per piano: lì niente fasce */
  holes: { fl: number; t: number }[] = [],
) {
  // a pezzi corti: lo strato viene avanti verso chi guarda vertice per vertice, e una fascia di sessanta metri in un
  // pezzo solo in mezzo restava indietro, sotto la crosta della facciata
  const [ox, oz] = along(0);
  const paint = new Skin(
    ctx.decal,
    onWall([ox, 0, oz], f.nx === 0 ? [1, 0] : [0, 1], [f.nx, f.nz]),
    12,
  );
  const strip = (t0: number, t1: number, y0: number, y1: number, c: RGB, out = 0.03) => {
    const tall = y1 - y0 > t1 - t0;
    // la vernice è sbiadita a tratti, e qua e là se n'è andata
    const worn = (t: number, y: number) => {
      const k = blur(t / 2.3 + b.x, y / 2.3 + b.z, bi);
      return darker(c, 0.78 + 0.34 * k);
    };
    paint.sheet(cuts(t0, t1, tall ? 9 : 1.6), cuts(y0, y1, tall ? 1.6 : 9), out, worn);
  };
  const half = f.len / 2;
  const row = (fl: number, y0: number, y1: number, c: RGB, out?: number) => {
    const cuts = holes.filter((h) => h.fl === fl).map((h) => [h.t - 0.56, h.t + 0.56]);
    if (gap !== null) cuts.push([gap - 1.7, gap + 1.7]);
    let from = -half;
    for (const [a, z] of cuts.sort((p, q) => p[0]! - q[0]!)) {
      strip(from, a!, y0, y1, c, out);
      from = z!;
    }
    strip(from, half, y0, y1, c, out);
  };
  const shade = (k: number): RGB => [b.color[0] * k, b.color[1] * k, b.color[2] * k];
  for (let fl = 1; fl < b.floors; fl++) {
    const y = fl * FLOOR_H;
    if (b.style === 'fasce') row(fl, y + 0.1, y + 0.72, b.accent ?? shade(0.8));
    else if (b.style === 'mattoni') row(fl, y - 0.1, y + 0.12, [0.78, 0.74, 0.66]);
    else row(fl, y - 0.04, y + 0.04, shade(0.72));
  }
  const top = b.floors * FLOOR_H;
  if (b.style === 'mattoni') {
    // cantonali chiari sugli spigoli
    for (const s of [-1, 1])
      strip(
        s < 0 ? -half : half - 0.5,
        s < 0 ? -half + 0.5 : half,
        0,
        top,
        [0.78, 0.74, 0.66],
        0.034,
      );
  } else if (b.style !== 'fasce') {
    const cols = Math.floor(f.len / 3.2);
    for (let c = 1; c < cols; c++) {
      const t = -half + (c * f.len) / cols;
      if (gap !== null && Math.abs(t - gap) < 1.7) continue;
      const near = holes.filter((h) => Math.abs(h.t - t) < 0.6);
      if (!near.length) strip(t - 0.035, t + 0.035, FLOOR_H, top, shade(0.72));
      else
        for (let fl = 1; fl < b.floors; fl++)
          if (!near.some((h) => h.fl === fl))
            strip(t - 0.035, t + 0.035, fl * FLOOR_H, (fl + 1) * FLOOR_H, shade(0.72));
    }
  }
  paint.done();
}

/** sulle rampe di legno della casa dei portuali (non sui pianerottoli dei piani) */
export const onWoodStairs = (w: Stairwell, p: THREE.Vector3) =>
  !!w.hoist &&
  Math.abs(p.x - w.x) < 1.4 &&
  p.z > w.z &&
  p.z < w.z + 4.2 &&
  p.y > 0.1 &&
  p.y < w.floors * FLOOR_H;

export function buildBuilding(
  ctx: BuildContext,
  b: Building,
  bi: number,
  rnd: () => number,
  apts: ApartmentInfo[],
  wells: Stairwell[],
  inner: BuildContext,
) {
  if (b.garage) {
    (ctx.wall ?? ctx.clay).box(b.x, 1.25, b.z, b.w, 2.5, b.d, b.color);
    ctx.phys.still(b.x, 1.25, b.z, b.w / 2, 1.25, b.d / 2);
    const f = faces(b).find((q) => q.side === b.side)!;
    const yaw = Math.atan2(-f.nz, f.nx);
    const n = Math.floor(f.len / 3.5);
    for (let i = 0; i < n; i++) {
      const t = -f.len / 2 + ((i + 0.5) * f.len) / n;
      const [x, z] = f.nx ? [b.x + (f.nx * b.w) / 2, b.z + t] : [b.x + t, b.z + (f.nz * b.d) / 2];
      stampAsset(ctx, 'saracinesca', x, 0, z, yaw, { rnd });
    }
    for (const q of faces(b))
      wearFront(
        ctx,
        {
          len: q.len,
          top: 2.5,
          at: (t) => (q.nx ? [b.x + (q.nx * b.w) / 2, b.z + t] : [b.x + t, b.z + (q.nz * b.d) / 2]),
          nx: q.nx,
          nz: q.nz,
        },
        {
          color: b.color,
          seed: hashSeed(CITY_SEED, `box:${bi}:${q.side}`),
          wear: 0.9,
          joints: Array.from({ length: n - 1 }, (_, i) => -q.len / 2 + ((i + 1) * q.len) / n),
          holes:
            q.side === b.side
              ? Array.from({ length: n }, (_, i): Hole => {
                  const t = -q.len / 2 + ((i + 0.5) * q.len) / n;
                  return [t - 1.46, t + 1.46, 0, 2.13];
                })
              : [],
        },
      );
    wearRoof(ctx, b.x, b.z, b.w - 0.2, b.d - 0.2, 2.5, hashSeed(CITY_SEED, `box:${bi}`));
    return;
  }

  const H = b.floors * FLOOR_H + 0.4;
  const entranceFace = faces(b).find((f) => f.side === b.side)!;
  const doors = entrances(entranceFace.len);

  const windows: NonNullable<Stairwell['windows']> = [];
  if (b.open !== undefined) {
    const spiral = b.id === ELEVATOR_BUILDING;
    const collapse = b.stair === 'crollata' ? COLLAPSED_STAIRS[bi] : undefined;
    const gallery = b.stair === 'ballatoio';
    const kind =
      b.stair === 'pozzo' || b.stair === 'passante' || b.stair === 'portuali' ? b.stair : undefined;
    apts.push(
      ...buildStairwellBuilding(inner, b, bi, doors[b.open]!, spiral, collapse, gallery, kind),
    );
    const well: Stairwell = {
      bi,
      x: b.x + doors[b.open]!,
      z: b.z,
      fz: b.d / 2,
      floors: b.floors,
      spiral,
    };
    // la portinaia: la guardiola a vetri sotto la seconda rampa, contro il muro a destra del portone, fra la scala e la
    // porta del primo appartamento; il vetro guarda la scala, la porta della guardiola il portone
    if (b.stair === 'portinaia') {
      const a = stampAsset(
        inner,
        'guardiola-portinaia',
        well.x + 1.4 - 0.5,
        0,
        b.z + 3.93,
        Math.PI,
        {
          variant: 'luce-accesa',
          // cotti qui i vetri sarebbero scuri: li mette game/booths.ts
          skip: ['vetri'],
        },
      );
      // da dove guarda: l'angolo del vetro verso il portone, oltre la fine del muretto fra le rampe (da lì vede
      // l'ingresso, il portone e il piede della prima rampa)
      const eye = new THREE.Vector3(well.x + 0.29, 1.15, b.z + 4.5);
      if (a.sedia && a.telefono)
        well.porter = {
          seat: a.sedia,
          yaw: Math.PI,
          phone: a.telefono,
          eye,
          booth: new THREE.Vector3(well.x + 1.4 - 0.5, 0, b.z + 3.93),
        };
    }
    if (collapse !== undefined) {
      const y = collapse * FLOOR_H;
      well.collapse = {
        floor: collapse,
        // davanti arriva a 4,5: non tocca le porte delle case (da 4,55). Larga quanto la rampa crollata, non quanto
        // il vano: accanto arriva la rampa di sotto, che deve restare libera
        barricade: new THREE.Vector3(well.x - BARRICADE_X, y, b.z + 4.1),
      };
    }
    if (gallery) well.gallery = buildGallery(ctx, b);
    if (kind === 'pozzo') {
      const at = (dx: number, k: number) =>
        new THREE.Vector3(well.x + dx, k * FLOOR_H, b.z + SHAFT.front);
      well.shaft = {
        rails: Array.from({ length: b.floors - 1 }, (_, i) => ({
          floor: i + 1,
          a: at(-SHAFT.half + 0.25, i + 1),
          b: at(SHAFT.half - 0.25, i + 1),
          out: new THREE.Vector3(0, 0, -1),
        })),
      };
    }
    if (kind === 'portuali') {
      const at = (dx: number, k: number) =>
        new THREE.Vector3(well.x + dx, k * FLOOR_H, b.z + b.d / 2);
      well.hoist = {
        rails: Array.from({ length: b.floors - 1 }, (_, i) => ({
          floor: i + 1,
          a: at(-0.4, i + 1),
          b: at(0.4, i + 1),
          out: new THREE.Vector3(0, 0, 1),
        })),
      };
      // fuori, e si vedono anche da lontano: il portale con le ancore, la corda e il paranco sotto il tetto
      const hang = (id: string, k: number, variant?: string) =>
        stampAsset(ctx, id, well.x, k * FLOOR_H, b.z + b.d / 2, -Math.PI / 2, { variant });
      hang('portale-portuali', 0);
      hang('paranco', 1, 'gancio');
      for (let k = 2; k < b.floors - 1; k++) hang('paranco', k, 'fune');
      hang('paranco', b.floors - 1, 'testa');
    }
    if (kind === 'portuali') well.windows = windows;
    well.back = backDoor(b) ?? undefined;
    wells.push(well);
  } else if (b.base) buildBaseBuilding(inner, b);
  // il garage aperto del vicino, al piano terra (world/garage/open.ts)
  else if (b.id === OPEN_GARAGE.building) buildOpenGarage(inner, b);
  else {
    (ctx.wall ?? ctx.clay).box(b.x, H / 2, b.z, b.w, H, b.d, b.color);
    ctx.phys.still(b.x, H / 2, b.z, b.w / 2, H / 2, b.d / 2);
  }

  const rear = backDoor(b);
  /** la casa dei portuali: dove sta la colonna dei portelloni, sulla facciata del portone */
  const hatch = b.stair === 'portuali' ? doors[b.open!]! : null;
  const real = openBalconies(b, bi);
  // tetto: bordo, casotti degli ascensori, antenne
  // (il palazzo della banda ha muri e tetto suoi, in Blender)
  if (b.base) dressBase(ctx, inner, b);
  else
    ctx.clay.box(b.x, H + 0.15, b.z, b.w + 0.2, 0.3, b.d + 0.2, [
      b.color[0] * 0.8,
      b.color[1] * 0.8,
      b.color[2] * 0.8,
    ]);
  if (b.floors >= 9) ctx.clay.box(b.x, H + 1.5, b.z, 4, 2.4, 4, b.color);
  const hip = b.style === 'mattoni' && b.floors < 9;
  if (hip) {
    // tetto a padiglione di lamiera, con la cima piatta e i comignoli
    mtx.makeScale(b.w / 2 + 0.5, 2.4, b.d / 2 + 0.5).setPosition(b.x, H + 1.5, b.z);
    ctx.clay.add(HIP, mtx, [0.42, 0.27, 0.22]);
    for (const t of [-0.3, 0, 0.3])
      ctx.clay.box(b.x + b.w * t, H + 3.1, b.z + 1, 1, 1.4, 0.8, b.color);
  }
  if (!hip && !b.base)
    wearRoof(ctx, b.x, b.z, b.w - 0.5, b.d - 0.5, H + 0.3, hashSeed(CITY_SEED, `tetto:${bi}`));
  for (let i = 0; i < Math.floor(b.w / 8); i++) {
    const ax = b.x - b.w / 2 + 3 + rnd() * (b.w - 6);
    const az = b.z + (rnd() - 0.5) * (b.d - 3);
    const yaw = rnd() * 3;
    if (hip) stampAsset(ctx, 'antenna', b.x + (ax - b.x) * 0.55, H + 2.7, b.z - 1.5, yaw);
    else stampAsset(ctx, 'antenna', ax, H, az, yaw);
  }

  for (const f of faces(b)) {
    const along = (t: number) =>
      (f.nx === 0 ? [b.x + t, b.z + f.nz * (b.d / 2)] : [b.x + f.nx * (b.w / 2), b.z + t]) as [
        number,
        number,
      ];
    const cols = Math.floor(f.len / 3.2);
    /** da dove scende l'acqua (davanzali, balconi) e dove il muro non c'è: per la crosta (facciata.ts) */
    const sills: NonNullable<FrontWear['sills']> = [];
    const wear = () => {
      if (b.base) return; // il palazzo della banda ha i suoi muri (base.ts)
      const holes: Hole[] = [];
      if (f.side === b.side) {
        doors.forEach((t, i) => {
          if (i === b.open && b.stair === 'ballatoio') holes.push([t - 1.42, t + 1.42, 0, H]);
          else if (!inOpenGarage(b, t, 2)) holes.push([t - 0.74, t + 0.74, 0, 2.4]);
        });
        if (hatch !== null)
          for (let k = 1; k < b.floors; k++)
            holes.push([
              hatch - HATCH.half - 0.06,
              hatch + HATCH.half + 0.06,
              k * FLOOR_H - 0.06,
              k * FLOOR_H + HATCH.h + 0.06,
            ]);
        for (const r of real)
          holes.push([r.t - 0.62, r.t + 0.62, r.fl * FLOOR_H, r.fl * FLOOR_H + 2.14]);
        if (b.id === OPEN_GARAGE.building)
          holes.push([OPEN_GARAGE.t - 1.85, OPEN_GARAGE.t + 1.85, 0, 2.5]);
      }
      if (rear && f.side === 'n') holes.push([rear.x - b.x - 0.74, rear.x - b.x + 0.74, 0, 2.3]);
      wearFront(
        ctx,
        { len: f.len, top: H, at: along, nx: f.nx, nz: f.nz },
        {
          color: b.color,
          seed: hashSeed(CITY_SEED, `facciata:${bi}:${f.side}`),
          style: b.style,
          holes,
          sills,
          doors: f.side === b.side ? doors : [],
          joints:
            b.style === 'fasce' || b.style === 'mattoni'
              ? []
              : Array.from({ length: cols - 1 }, (_, c) => -f.len / 2 + ((c + 1) * f.len) / cols),
          // di là dal lago i palazzi li hanno ridipinti più di recente
          wear: (b.x > HALF ? 0.35 : 0.6) + 0.35 * spotHash(bi, f.nx, f.nz),
        },
      );
    };
    const isEntrance = f.side === b.side;
    const longSide = f.len > 20;
    // il numero del palazzo: sopra ogni portone, ai due capi dei lati lunghi, in mezzo ai fianchi
    const plate = (t: number, y: number, scale = 1) => {
      const [px, pz] = along(t);
      stampAsset(ctx, 'numero-palazzo', px, y, pz, Math.atan2(-f.nz, f.nx), {
        n: buildingNumber(bi),
        scale,
      });
    };
    const ends = longSide ? [-f.len / 2 + 1.5, f.len / 2 - 1.5] : [0];
    // col ballatoio la facciata dei portoni è coperta dal ballatoio: le targhe restano sugli altri lati e sul tetto
    const signs = isEntrance
      ? b.stair === 'ballatoio'
        ? []
        : hatch !== null
          ? ends
          : [...doors, ...ends.filter((t) => doors.every((q) => Math.abs(q - t) > 4))]
      : ends;
    const low = b.style === 'mosaico' && !longSide && b.floors < 9;
    if (!b.base) for (const t of signs) plate(t, low ? 1.7 : 3.9, low ? 1.5 : longSide ? 1.9 : 2.4);
    // e sul tetto, grande e acceso: si vede da tutto il quartiere
    if (longSide && !b.base) {
      const [px, pz] = along(0);
      stampAsset(
        ctx,
        'insegna-tetto',
        px - f.nx * 0.5,
        H + 0.3,
        pz - f.nz * 0.5,
        Math.atan2(-f.nz, f.nx),
        {
          n: buildingNumber(bi),
        },
      );
    }
    // il fianco cieco col mosaico: niente finestre, dieci metri di tessere
    if (b.style === 'mosaico' && !longSide) {
      const [px, pz] = along(0);
      stampAsset(ctx, 'mosaico', px, b.floors >= 9 ? 9 : 2.6, pz, Math.atan2(-f.nz, f.nx), {
        variant: MOSAICS[bi % MOSAICS.length]!,
      });
      wear();
      continue;
    }
    // la facciata del palazzo della banda: dipinta, senza balconi
    const flag = !!b.base && isEntrance;
    if (!b.base)
      trim(
        ctx,
        b,
        bi,
        f,
        along,
        isEntrance && b.open !== undefined ? doors[b.open]! : null,
        isEntrance ? real : [],
      );
    for (let fl = 0; fl < b.floors; fl++)
      for (let c = 0; c < cols; c++) {
        const t = -f.len / 2 + (c + 0.5) * (f.len / cols);
        if (isEntrance && fl === 0 && doors.some((d) => Math.abs(d - t) < 2)) continue;
        if (isEntrance && hatch !== null && Math.abs(hatch - t) < 2) continue;
        if (isEntrance && fl === 0 && b.base && t > b.base.x0 && t < b.base.x1) continue;
        if (isEntrance && fl === 0 && inOpenGarage(b, t, 0.7)) continue;
        // la porta sul retro della scala passante, coi bidoni accanto
        if (rear && f.side === 'n' && fl === 0 && Math.abs(b.x + t - rear.x) < 2.9) continue;
        const [px, pz] = along(t);
        const ox = f.nx * 0.05,
          oz = f.nz * 0.05;
        const lit = rnd() < 0.1;
        // dove c'è un balcone vero niente finestra dipinta sopra la porta, né un balcone finto accanto
        const near = isEntrance
          ? Math.min(...real.filter((r) => r.fl === fl).map((r) => Math.abs(r.t - t)), 99)
          : 99;
        const emblem = near < 2 || (flag && fl > 0 && Math.abs(t) < EMBLEM_HALF);
        // quelle dei portuali le accende chi c'è in casa
        const winColor = lit && hatch === null ? PALETTE.litWindow : PALETTE.darkWindow;
        const sx = f.nx === 0 ? 1.3 : 0.1,
          sz = f.nx === 0 ? 0.1 : 1.3;
        const spot = { x: px, z: pz, nx: f.nx, nz: f.nz, yaw: Math.atan2(-f.nz, f.nx) };
        if (b.base) {
          const h = spotHash(px, pz, fl);
          if (!emblem) baseWindow(ctx, inner, b, spot, fl, h, lit);
          if (flag) baseBalcony(inner, spot, fl, c, h, lit);
        } else if (!emblem) {
          ctx.glow.box(px + ox, fl * FLOOR_H + 1.5, pz + oz, sx, 1.4, sz, winColor);
          if (hatch !== null && longSide)
            windows.push({
              floor: fl,
              side: t < hatch ? -1 : 1,
              at: new THREE.Vector3(px + ox, fl * FLOOR_H + 1.5, pz + oz),
              size: new THREE.Vector3(sx, 1.4, sz),
              out: f.nz,
            });
          sills.push({ t, y: fl * FLOOR_H + 0.78, half: 0.62 });
          const h = spotHash(px, pz, fl);
          // da lontano la cornice non si vede: va fra i dettagli, che si spengono oltre i 60 metri
          stampAsset(
            ctx.detail ? { ...ctx, clay: ctx.detail } : ctx,
            'finestra-palazzo',
            px,
            fl * FLOOR_H,
            pz,
            Math.atan2(-f.nz, f.nx),
            {
              variant: windowLook(h, fl),
              colors: { tenda: CURTAINS[Math.floor(h * 97) % CURTAINS.length]! },
            },
          );
        }
        // d'estate le finestre accese hanno la luce blu del televisore, a volte
        if (lit && rnd() < 0.3 && !emblem && hatch === null) {
          if (b.base) baseTv(inner, spot, fl);
          else
            ctx.glow.box(
              px + ox * 1.2,
              fl * FLOOR_H + 1.5,
              pz + oz * 1.2,
              sx * 0.5,
              0.6,
              sz * 0.5,
              [0.45, 0.6, 1],
            );
        }
        // balconi sui lati lunghi, alcuni chiusi a veranda, altri coi panni stesi
        // al primo piano niente balconi dove c'è la targa col numero
        if (
          longSide &&
          fl > 0 &&
          hasBalcony(b, c, rnd()) &&
          !(fl === 1 && signs.some((q) => Math.abs(q - t) < 2.6))
        )
          // col ballatoio i balconi finti ci starebbero in mezzo
          if (b.base || near < 2.8 || (isEntrance && b.stair === 'ballatoio')) {
            buildKit('balcone', { rnd }); // niente balcone, ma il resto della città resta com'era
            // sul viale il palazzo della banda ha i suoi, chiusi ognuno a modo suo
            if (b.base && f.side === 'n')
              baseBalcony(inner, spot, fl, c, spotHash(px, pz, fl), lit);
          } else {
            stampAsset(ctx, 'balcone', px, fl * FLOOR_H, pz, Math.atan2(-f.nz, f.nx), { rnd });
            sills.push({ t, y: fl * FLOOR_H - 0.12, half: 1.35, rust: true });
          }
      }
    wear();

    const yaw = Math.atan2(-f.nz, f.nx);
    // le grondaie ai due capi dei lati lunghi, un pezzo per piano
    if (longSide && !b.base)
      for (const t of [-f.len / 2 + 0.22, f.len / 2 - 0.22]) {
        const [px, pz] = along(t);
        for (let fl = 0; fl < b.floors; fl++)
          stampAsset(ctx, 'pluviale', px, fl * FLOOR_H, pz, yaw, {
            variant: fl === 0 ? 'fondo' : fl === b.floors - 1 ? 'cima' : 'tratto',
          });
      }

    if (!isEntrance) continue;
    // il tubo giallo del gas sopra le finestre del pianterreno, che a un capo scende al contatore
    if (!b.base) {
      // la salita va al capo da cui nel modello arriva il tubo (il suo -z), fra la grondaia e la prima finestra
      const low = (f.nx === 0 ? Math.sin(yaw) : Math.cos(yaw)) < 0;
      const end = low ? -f.len / 2 + 0.6 : f.len / 2 - 0.6;
      for (let i = 0; i <= Math.floor(f.len - 1.6); i++) {
        const [px, pz] = along(end + (low ? i : -i));
        stampAsset(ctx, 'tubo-gas', px, 0, pz, yaw, { variant: i === 0 ? 'salita' : 'tratto' });
      }
    }
    doors.forEach((t, i) => {
      if (i === b.open) return; // il portone aperto lo costruisce la scala
      if (b.base && t > b.base.x0 && t < b.base.x1) return; // al suo posto c'è la base
      if (inOpenGarage(b, t, 2)) return; // al suo posto c'è il garage aperto
      const [px, pz] = along(t);
      const thin = f.nx === 0;
      const yaw = Math.atan2(-f.nz, f.nx);
      const lit = rnd() < 0.5;
      const id = b.base ? 'palazzo-11-portone' : 'portone';
      stampAsset(b.base ? inner : ctx, id, px, 0, pz, yaw, {
        variant: lit ? 'luce-accesa' : 'luce-spenta',
      });
      // panchina accanto al portone
      if (rnd() < 0.6)
        stampAsset(
          ctx,
          'panchina',
          px + f.nx * 1.5 + (thin ? 2 : 0),
          0,
          pz + f.nz * 1.5 + (thin ? 0 : 2),
          yaw,
          { variant: b.base ? 'asse-mancante' : 'sana' },
        );
    });
  }
}
