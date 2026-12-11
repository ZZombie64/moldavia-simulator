import * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import { clayMaterial, type RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { ApartmentInfo } from './apartment';
import { StaticBatch } from './batch';
import { FLOOR_H, PALETTE, addLight, solid, type BuildContext } from './context';
import type { Physics } from './physics';
import { buildStairwellBuilding, type BaseSpan, type Bldg } from './stairwell';

// Un pezzo di Ciocana (~220 m) a fine estate: 2x2 isolati di blocchi a pannelli attorno ai cortili,
// viali d'asfalto con marciapiedi, lampioni al sodio, fili del filobus, garage in fila, giostre,
// alberi carichi di foglie, macchine parcheggiate. Quasi tutto è chiuso; in ogni isolato un palazzo
// ha la scala percorribile e gli appartamenti. Generato da un seed: tutti vedono la stessa città.

type Side = 'n' | 's' | 'e' | 'w';

interface Building extends Bldg {
  side: Side;
  garage?: boolean;
  /** indice dell'ingresso con la scala percorribile */
  open?: number;
  /** scantinato della banda (solo nel palazzo di partenza) */
  base?: BaseSpan;
}

const PANEL: RGB[] = [
  [0.74, 0.72, 0.66],
  [0.68, 0.69, 0.7],
  [0.8, 0.76, 0.68],
  [0.62, 0.66, 0.7],
  [0.76, 0.7, 0.62],
];
const BALCONY: RGB[] = [
  [0.55, 0.5, 0.45],
  [0.62, 0.6, 0.55],
  [0.4, 0.45, 0.5],
  [0.5, 0.36, 0.3],
];
const CAR: RGB[] = [
  [0.82, 0.78, 0.66], // beige
  [0.86, 0.86, 0.84], // bianco
  [0.45, 0.1, 0.12], // ciliegia
  [0.45, 0.6, 0.75], // celeste
  [0.38, 0.42, 0.25], // verde oliva
  [0.65, 0.45, 0.15], // senape
];
const LEAVES: RGB[] = [
  [0.2, 0.34, 0.14],
  [0.25, 0.38, 0.16],
  [0.3, 0.36, 0.13],
  [0.18, 0.3, 0.16],
];
const GRASS: RGB = [0.36, 0.42, 0.2];
const DIRT: RGB = [0.42, 0.34, 0.24];
const ASPHALT: RGB = [0.2, 0.2, 0.21];
const SIDEWALK: RGB = [0.48, 0.47, 0.44];
const ROADS = [-100, 0, 100];
const HALF = 115;

function layout(rnd: () => number): Building[] {
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const out: Building[] = [];
  for (const cx of [-50, 50])
    for (const cz of [-50, 50]) {
      const start = cx < 0 && cz > 0; // isolato di partenza
      out.push({
        x: cx + (start ? 0 : (rnd() - 0.5) * 8),
        z: cz - 36,
        w: start ? 60 : pick([54, 60, 66]),
        d: 12,
        floors: 5,
        side: 's',
        color: pick(PANEL),
        // ogni isolato ha un palazzo aperto, con la scala sul secondo ingresso
        open: 1,
        base: start ? { x0: -30, x1: -21, door: -25.5 } : undefined,
      });
      const tall = rnd() < 0.5;
      out.push({
        x: cx + (rnd() - 0.5) * 8,
        z: cz + 42 - (tall ? 7 : 6),
        w: tall ? 42 : 60,
        d: tall ? 14 : 12,
        floors: tall ? 9 : 5,
        side: 'n',
        color: pick(PANEL),
      });
      const east = rnd() < 0.5;
      out.push({
        x: cx + (east ? 35 : -35),
        z: cz,
        w: 14,
        d: 30,
        floors: 9,
        side: east ? 'w' : 'e',
        color: pick(PANEL),
      });
      out.push({
        x: cx + (east ? -39 : 39),
        z: cz,
        w: 4,
        d: 36,
        floors: 0,
        side: east ? 'e' : 'w',
        color: [0.45, 0.42, 0.38],
        garage: true,
      });
    }
  return out;
}

/** Facce del palazzo: normale e lunghezza del lato. */
function faces(b: Building) {
  return [
    { side: 's' as Side, nx: 0, nz: 1, len: b.w },
    { side: 'n' as Side, nx: 0, nz: -1, len: b.w },
    { side: 'e' as Side, nx: 1, nz: 0, len: b.d },
    { side: 'w' as Side, nx: -1, nz: 0, len: b.d },
  ];
}

function entrances(b: Building, len: number) {
  const n = Math.max(1, Math.floor(len / 15));
  return Array.from({ length: n }, (_, i) => -len / 2 + len / n / 2 + (i * len) / n);
}

const sphere = new THREE.SphereGeometry(1, 9, 7);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 10);
const mtx = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const eul = new THREE.Euler();
const blob = (
  ctx: BuildContext,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  c: RGB,
) => {
  mtx.compose(new THREE.Vector3(x, y, z), quat.identity(), new THREE.Vector3(sx, sy, sz));
  ctx.clay.add(sphere, mtx, c);
};
const rod = (
  ctx: BuildContext,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  c: RGB,
  rot: [number, number, number] = [0, 0, 0],
) => {
  quat.setFromEuler(eul.set(...rot));
  mtx.compose(new THREE.Vector3(x, y, z), quat, new THREE.Vector3(r, h, r));
  ctx.clay.add(cyl, mtx, c);
};

function buildBuilding(
  ctx: BuildContext,
  b: Building,
  bi: number,
  rnd: () => number,
  apts: ApartmentInfo[],
  wells: Stairwell[],
) {
  if (b.garage) {
    solid(ctx, b.x, 1.25, b.z, b.w, 2.5, b.d, b.color);
    const nx = b.side === 'e' ? 1 : -1;
    for (let i = 0; i < 10; i++) {
      const z = b.z - b.d / 2 + 1.8 + i * 3.6;
      const c: RGB = [0.3 + rnd() * 0.25, 0.25 + rnd() * 0.2, 0.2 + rnd() * 0.2];
      ctx.clay.box(b.x + nx * (b.w / 2 + 0.04), 1.05, z, 0.08, 2.1, 2.8, c);
      // scritte col gesso e ruggine: macchie di colore
      if (rnd() < 0.3)
        ctx.clay.box(
          b.x + nx * (b.w / 2 + 0.05),
          0.5 + rnd(),
          z + (rnd() - 0.5),
          0.02,
          0.25,
          0.8,
          PALETTE.rust,
        );
    }
    return;
  }

  const H = b.floors * FLOOR_H + 0.4;
  const entranceFace = faces(b).find((f) => f.side === b.side)!;
  const doors = entrances(b, entranceFace.len);

  if (b.open !== undefined) {
    apts.push(...buildStairwellBuilding(ctx, b, bi, doors[b.open]!, b.base));
    wells.push({ x: b.x + doors[b.open]!, z: b.z, fz: b.d / 2, floors: b.floors });
  } else solid(ctx, b.x, H / 2, b.z, b.w, H, b.d, b.color);

  // tetto: bordo, casotti degli ascensori, antenne
  ctx.clay.box(b.x, H + 0.15, b.z, b.w + 0.2, 0.3, b.d + 0.2, [
    b.color[0] * 0.8,
    b.color[1] * 0.8,
    b.color[2] * 0.8,
  ]);
  if (b.floors >= 9) ctx.clay.box(b.x, H + 1.5, b.z, 4, 2.4, 4, b.color);
  for (let i = 0; i < Math.floor(b.w / 8); i++) {
    const ax = b.x - b.w / 2 + 3 + rnd() * (b.w - 6);
    const az = b.z + (rnd() - 0.5) * (b.d - 3);
    rod(ctx, ax, H + 1.2, az, 0.03, 2.2, PALETTE.metal);
    ctx.clay.box(ax, H + 2.1, az, 1.2, 0.04, 0.04, PALETTE.metal, [0, rnd() * 3, 0]);
  }

  for (const f of faces(b)) {
    const along = (t: number) =>
      (f.nx === 0 ? [b.x + t, b.z + f.nz * (b.d / 2)] : [b.x + f.nx * (b.w / 2), b.z + t]) as [
        number,
        number,
      ];
    const cols = Math.floor(f.len / 3.2);
    const isEntrance = f.side === b.side;
    const longSide = f.len > 20;
    for (let fl = 0; fl < b.floors; fl++)
      for (let c = 0; c < cols; c++) {
        const t = -f.len / 2 + (c + 0.5) * (f.len / cols);
        if (isEntrance && fl === 0 && doors.some((d) => Math.abs(d - t) < 2)) continue;
        if (isEntrance && fl === 0 && b.base && t > b.base.x0 && t < b.base.x1) continue;
        const [px, pz] = along(t);
        const ox = f.nx * 0.05,
          oz = f.nz * 0.05;
        const lit = rnd() < 0.1;
        const winColor = lit ? PALETTE.litWindow : PALETTE.darkWindow;
        const sx = f.nx === 0 ? 1.3 : 0.1,
          sz = f.nx === 0 ? 0.1 : 1.3;
        ctx.glow.box(px + ox, fl * FLOOR_H + 1.5, pz + oz, sx, 1.4, sz, winColor);
        // d'estate le finestre accese hanno la luce blu del televisore, a volte
        if (lit && rnd() < 0.3)
          ctx.glow.box(
            px + ox * 1.2,
            fl * FLOOR_H + 1.5,
            pz + oz * 1.2,
            sx * 0.5,
            0.6,
            sz * 0.5,
            [0.45, 0.6, 1],
          );
        // balconi sui lati lunghi, alcuni chiusi a veranda, altri coi panni stesi
        if (longSide && fl > 0 && rnd() < 0.35) {
          const bx = f.nx === 0 ? 2.6 : 1.2,
            bz = f.nx === 0 ? 1.2 : 2.6;
          const bc = BALCONY[Math.floor(rnd() * BALCONY.length)]!;
          ctx.clay.box(px + f.nx * 0.6, fl * FLOOR_H + 0.55, pz + f.nz * 0.6, bx, 1.1, bz, bc);
          if (rnd() < 0.3) {
            ctx.clay.box(px + f.nx * 0.6, fl * FLOOR_H + 2.55, pz + f.nz * 0.6, bx, 0.1, bz, bc);
            ctx.glow.box(
              px + f.nx * 1.21,
              fl * FLOOR_H + 1.75,
              pz + f.nz * 1.21,
              f.nx === 0 ? 2.4 : 0.02,
              1.2,
              f.nx === 0 ? 0.02 : 2.4,
              PALETTE.darkWindow,
            );
          } else if (rnd() < 0.4) {
            for (let k = 0; k < 3; k++) {
              const lc: RGB = [0.5 + rnd() * 0.45, 0.4 + rnd() * 0.5, 0.35 + rnd() * 0.5];
              const off = (k - 1) * 0.7;
              ctx.clay.box(
                px + f.nx * 1.0 + (f.nx === 0 ? off : 0),
                fl * FLOOR_H + 1.5,
                pz + f.nz * 1.0 + (f.nx === 0 ? 0 : off),
                f.nx === 0 ? 0.5 : 0.03,
                0.6,
                f.nx === 0 ? 0.03 : 0.5,
                lc,
              );
            }
          }
        }
      }

    if (!isEntrance) continue;
    doors.forEach((t, i) => {
      if (i === b.open) return; // il portone aperto lo costruisce la scala
      if (b.base && t > b.base.x0 && t < b.base.x1) return; // al suo posto c'è la base
      const [px, pz] = along(t);
      const thin = f.nx === 0;
      ctx.clay.box(
        px + f.nx * 0.05,
        1.05,
        pz + f.nz * 0.05,
        thin ? 1.2 : 0.1,
        2.1,
        thin ? 0.1 : 1.2,
        PALETTE.darkWood,
      );
      ctx.clay.box(
        px + f.nx * 0.65,
        2.55,
        pz + f.nz * 0.65,
        thin ? 2.4 : 1.3,
        0.15,
        thin ? 1.3 : 2.4,
        PALETTE.concrete,
      );
      addLight(ctx, px + f.nx * 0.5, 2.4, pz + f.nz * 0.5, PALETTE.bulb, rnd() < 0.5 ? 1.2 : 0, 6);
      // panchina accanto al portone
      if (rnd() < 0.6) {
        ctx.clay.box(
          px + f.nx * 1.5 + (thin ? 2 : 0),
          0.45,
          pz + f.nz * 1.5 + (thin ? 0 : 2),
          thin ? 1.6 : 0.45,
          0.08,
          thin ? 0.45 : 1.6,
          PALETTE.darkWood,
        );
      }
    });
  }
}

function car(ctx: BuildContext, x: number, z: number, yaw: number, rnd: () => number) {
  const c = CAR[Math.floor(rnd() * CAR.length)]!;
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  const P = (along: number, across: number) =>
    [x + cos * along + sin * across, z - sin * along + cos * across] as const;
  const rot: [number, number, number] = [0, yaw, 0];
  const [bx, bz] = P(0, 0);
  // carrozzeria squadrata, abitacolo, vetri scuri, paraurti cromati, fari
  ctx.clay.box(bx, 0.62, bz, 4.1, 0.6, 1.62, c, rot);
  const [cx2, cz2] = P(-0.25, 0);
  ctx.clay.box(cx2, 1.18, cz2, 2.0, 0.55, 1.45, c, rot);
  ctx.glow.box(cx2, 1.18, cz2, 2.02, 0.42, 1.38, [0.05, 0.06, 0.08], rot);
  for (const s of [-1, 1]) {
    const [px, pz] = P(s * 2.06, 0);
    ctx.clay.box(px, 0.45, pz, 0.1, 0.12, 1.66, [0.7, 0.7, 0.68], rot);
    for (const a of [-1, 1]) {
      const [wx, wz] = P(s * 1.3, a * 0.78);
      quat.setFromEuler(eul.set(Math.PI / 2, yaw, 0, 'YXZ'));
      mtx.compose(new THREE.Vector3(wx, 0.32, wz), quat, new THREE.Vector3(0.32, 0.22, 0.32));
      ctx.clay.add(cyl, mtx, [0.08, 0.08, 0.08]);
    }
  }
  for (const a of [-0.55, 0.55]) {
    const [hx, hz] = P(2.07, a);
    ctx.clay.box(hx, 0.68, hz, 0.06, 0.16, 0.24, [0.85, 0.85, 0.75], rot);
  }
  ctx.phys.box(bx, 0.8, bz, 2.05, 0.8, 0.81, rot);
}

function tree(ctx: BuildContext, x: number, z: number, rnd: () => number) {
  const leaf = LEAVES[Math.floor(rnd() * LEAVES.length)]!;
  const poplar = rnd() < 0.3;
  const h = poplar ? 7 + rnd() * 3 : 3 + rnd() * 2;
  rod(ctx, x, h / 2, z, 0.2, h, [0.3, 0.24, 0.18]);
  ctx.phys.box(x, h / 2, z, 0.25, h / 2, 0.25);
  // tronco imbiancato alla base, come si usa
  rod(ctx, x, 0.5, z, 0.22, 1.0, [0.85, 0.84, 0.8]);
  if (poplar) {
    for (let k = 0; k < 4; k++)
      blob(
        ctx,
        x + (rnd() - 0.5) * 0.6,
        h * 0.45 + k * 1.6,
        z + (rnd() - 0.5) * 0.6,
        1.1,
        1.8,
        1.1,
        leaf,
      );
    return;
  }
  const n = 4 + Math.floor(rnd() * 3);
  for (let k = 0; k < n; k++) {
    const a = rnd() * Math.PI * 2;
    const r = 0.8 + rnd() * 1.2;
    const s = 1.4 + rnd() * 0.9;
    const shade: RGB = [leaf[0] * (0.85 + rnd() * 0.3), leaf[1] * (0.85 + rnd() * 0.3), leaf[2]];
    blob(ctx, x + Math.cos(a) * r, h + rnd() * 1.4, z + Math.sin(a) * r, s, s * 0.85, s, shade);
  }
  blob(ctx, x, h + 1.4, z, 1.8, 1.4, 1.8, leaf);
}

function buildStreets(ctx: BuildContext, rnd: () => number) {
  // terreno: prato bruciato dal sole; viali d'asfalto con marciapiedi rialzati
  solid(ctx, 0, -0.5, 0, HALF * 2, 1, HALF * 2, GRASS);
  for (const r of ROADS) {
    ctx.clay.box(0, 0.02, r, HALF * 2, 0.04, 10, ASPHALT);
    ctx.clay.box(r, 0.025, 0, 10, 0.04, HALF * 2, ASPHALT);
    // marciapiedi rialzati (l'autostep li sale), interrotti agli incroci
    const cuts = [-HALF, ...ROADS.flatMap((o) => [o - 7.5, o + 7.5]), HALF].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i += 2) {
      const a = cuts[i]!,
        b = cuts[i + 1]!;
      if (b - a < 0.5) continue;
      for (const s of [-1, 1]) {
        solid(ctx, (a + b) / 2, 0.06, r + s * 6.25, b - a, 0.12, 2.5, SIDEWALK);
        solid(ctx, r + s * 6.25, 0.06, (a + b) / 2, 2.5, 0.12, b - a, SIDEWALK);
      }
    }
    // mezzeria tratteggiata e buche
    for (let t = -HALF; t < HALF; t += 6) {
      if (ROADS.some((o) => Math.abs(o - t) < 6)) continue;
      ctx.clay.box(t, 0.045, r, 2.5, 0.01, 0.15, [0.75, 0.72, 0.6]);
      ctx.clay.box(r, 0.05, t, 0.15, 0.01, 2.5, [0.75, 0.72, 0.6]);
      if (rnd() < 0.25)
        blob(
          ctx,
          t + rnd() * 4,
          0.03,
          r + (rnd() - 0.5) * 7,
          0.6 + rnd() * 0.8,
          0.02,
          0.4 + rnd() * 0.6,
          [0.12, 0.12, 0.13],
        );
    }
  }
  // strisce pedonali agli incroci
  for (const rx of ROADS)
    for (const rz of ROADS)
      for (let k = -2; k <= 2; k++) {
        ctx.clay.box(rx + k * 1.2, 0.05, rz + 8, 0.6, 0.01, 3, [0.8, 0.78, 0.7]);
        ctx.clay.box(rx + 8, 0.055, rz + k * 1.2, 3, 0.01, 0.6, [0.8, 0.78, 0.7]);
      }

  const lamp = (x: number, z: number, dirX: number, dirZ: number) => {
    solid(ctx, x, 3.5, z, 0.2, 7, 0.2, PALETTE.metal);
    ctx.clay.box(
      x + dirX * 0.8,
      7,
      z + dirZ * 0.8,
      dirX ? 1.6 : 0.12,
      0.12,
      dirZ ? 1.6 : 0.12,
      PALETTE.metal,
    );
    const broken = rnd() < 0.25;
    const hx = x + dirX * 1.5,
      hz = z + dirZ * 1.5;
    if (broken) ctx.clay.box(hx, 6.9, hz, 0.5, 0.2, 0.5, PALETTE.metal);
    else {
      ctx.glow.box(hx, 6.9, hz, 0.5, 0.2, 0.5, [1, 0.7, 0.35]);
      addLight(ctx, hx, 6.7, hz, PALETTE.sodium, 2.8, 22);
    }
  };
  for (const r of ROADS)
    for (let t = -HALF + 10; t < HALF; t += 24) {
      const side = Math.round((t + HALF) / 24) % 2 ? 1 : -1;
      if (ROADS.some((o) => Math.abs(o - t) < 8)) continue;
      lamp(t, r + side * 6.5, 0, -side);
      lamp(r + side * 6.5, t + 12, -side, 0);
      // macchine parcheggiate lungo il marciapiede
      if (rnd() < 0.45) car(ctx, t + 6 + rnd() * 6, r + side * 3.6, 0, rnd);
      if (rnd() < 0.35) car(ctx, r - side * 3.6, t + rnd() * 8, Math.PI / 2, rnd);
      // alberi sul marciapiede
      if (rnd() < 0.5) tree(ctx, t + 12, r - side * 6.6, rnd);
    }
  // fili del filobus sul viale centrale
  for (let t = -HALF + 4; t < HALF; t += 30) {
    if (Math.abs(t) < 8) continue;
    for (const s of [-1, 1]) solid(ctx, t, 3.5, s * 6.8, 0.22, 7, 0.22, [0.35, 0.4, 0.35]);
    ctx.clay.box(t, 6.8, 0, 0.08, 0.08, 13.6, [0.35, 0.4, 0.35]);
  }
  for (const s of [-0.6, 0.6]) ctx.clay.box(0, 6.6, s, HALF * 2, 0.03, 0.03, [0.1, 0.1, 0.1]);
}

function buildCourtyard(ctx: BuildContext, cx: number, cz: number, rnd: () => number) {
  // vialetti di terra battuta
  ctx.clay.box(cx, 0.015, cz, 3, 0.03, 60, DIRT);
  ctx.clay.box(cx, 0.016, cz, 70, 0.03, 3, DIRT);
  // giostre: altalena, castello, scivolo, sabbiera, panchine
  const red: RGB = [0.6, 0.2, 0.15],
    blue: RGB = [0.2, 0.3, 0.55],
    yellow: RGB = [0.75, 0.6, 0.2];
  for (const dx of [-1.6, 1.6]) solid(ctx, cx + dx, 1.25, cz - 6, 0.12, 2.5, 0.12, red);
  ctx.clay.box(cx, 2.5, cz - 6, 3.4, 0.12, 0.12, red);
  ctx.clay.box(cx, 0.6, cz - 6, 0.8, 0.06, 0.35, yellow);
  solid(ctx, cx + 6, 1, cz + 2, 2.4, 2, 2.4, blue);
  ctx.clay.box(cx + 6, 2.1, cz + 2, 2.6, 0.2, 2.6, yellow);
  ctx.clay.box(cx + 8.4, 1.0, cz + 2, 2.6, 0.08, 0.9, red, [0, 0, -0.65]);
  ctx.clay.box(cx - 6, 0.15, cz + 3, 3, 0.3, 3, PALETTE.darkWood);
  ctx.clay.box(cx - 6, 0.25, cz + 3, 2.6, 0.1, 2.6, [0.75, 0.66, 0.45]);
  for (const dz of [-3, 3]) {
    ctx.clay.box(cx + 11, 0.45, cz + dz, 1.8, 0.08, 0.5, PALETTE.darkWood);
    ctx.clay.box(cx + 11, 0.22, cz + dz, 1.5, 0.44, 0.1, PALETTE.metal);
  }
  // tavolo del domino dei pensionati
  solid(ctx, cx - 12, 0.4, cz - 8, 1.6, 0.8, 1.0, PALETTE.darkWood);
  for (const s of [-1, 1])
    ctx.clay.box(cx - 12, 0.25, cz - 8 + s * 0.9, 1.6, 0.06, 0.35, PALETTE.darkWood);
  // telaio per battere i tappeti e fili per i panni
  for (const s of [-1, 1])
    solid(ctx, cx + 16 + s * 1.5, 1.1, cz + 10, 0.1, 2.2, 0.1, PALETTE.metal);
  ctx.clay.box(cx + 16, 1.9, cz + 10, 3.0, 0.06, 0.06, PALETTE.metal);
  for (const s of [-1, 1]) solid(ctx, cx - 16 + s * 4, 1.1, cz + 12, 0.1, 2.2, 0.1, PALETTE.metal);
  ctx.clay.box(cx - 16, 2.0, cz + 12, 8, 0.02, 0.02, [0.8, 0.8, 0.8]);
  for (let k = 0; k < 6; k++) {
    if (rnd() < 0.3) continue;
    const lc: RGB = [0.5 + rnd() * 0.45, 0.4 + rnd() * 0.5, 0.35 + rnd() * 0.5];
    ctx.clay.box(cx - 19 + k * 1.2, 1.65, cz + 12, 0.8, 0.7, 0.03, lc);
  }
  // cassonetti
  for (let i = 0; i < 3; i++)
    solid(ctx, cx - 18 + i * 1.8, 0.65, cz + 22, 1.5, 1.3, 1.1, [0.25, 0.35, 0.25]);
  // macchine nel cortile, una sui mattoni senza ruote
  for (let i = 0; i < 3; i++)
    if (rnd() < 0.7) car(ctx, cx - 24 + i * 6, cz + 18, Math.PI / 2 + (rnd() - 0.5) * 0.2, rnd);
  // alberi e cespugli
  for (let i = 0; i < 12; i++) {
    const x = cx + (rnd() - 0.5) * 54,
      z = cz + (rnd() - 0.5) * 26;
    if (Math.hypot(x - cx, z - cz) < 13 || Math.abs(x - cx) < 2.5 || Math.abs(z - cz) < 2.5)
      continue;
    tree(ctx, x, z, rnd);
  }
  for (let i = 0; i < 14; i++) {
    const x = cx + (rnd() - 0.5) * 60,
      z = cz + (rnd() - 0.5) * 30;
    if (Math.hypot(x - cx, z - cz) < 12) continue;
    const s = 0.6 + rnd() * 0.6;
    blob(ctx, x, s * 0.5, z, s * 1.4, s, s * 1.2, LEAVES[Math.floor(rnd() * LEAVES.length)]!);
  }
}

/** Un vano scala percorribile: x del centro, z del palazzo, mezza profondità, piani. */
export interface Stairwell {
  x: number;
  z: number;
  fz: number;
  floors: number;
}

export interface City {
  group: THREE.Group;
  lights: PointLight[];
  apartments: ApartmentInfo[];
  /** punti di partenza dentro la base, uno per giocatore */
  spawns: THREE.Vector3[];
  /** direzione iniziale: verso la porta della base */
  spawnYaw: number;
  /** punto che la camera del menu inquadra */
  focus: THREE.Vector3;
  /** banco della base dove si deposita il bottino */
  stashPoint: THREE.Vector3;
  /** lavagna della base: lì il capo chiude la notte */
  boardPoint: THREE.Vector3;
  stairwells: Stairwell[];
  /** porta della base, fuori e dentro */
  baseDoor: { out: THREE.Vector3; in: THREE.Vector3 };
  /** true se il punto (x, z) cade dentro un palazzo o un garage */
  inBuilding(x: number, z: number): boolean;
}

export function buildCity(seed: number, phys: Physics): City {
  const rnd = mulberry32(seed);
  const ctx: BuildContext = { clay: new StaticBatch(), glow: new StaticBatch(), phys, lights: [] };
  const buildings = layout(rnd);
  const apartments: ApartmentInfo[] = [];
  buildStreets(ctx, rnd);
  const stairwells: Stairwell[] = [];
  buildings.forEach((b, i) => buildBuilding(ctx, b, i, rnd, apartments, stairwells));
  for (const cx of [-50, 50]) for (const cz of [-50, 50]) buildCourtyard(ctx, cx, cz, rnd);

  // chiosco aperto tutta la notte all'incrocio
  solid(ctx, -11, 1.3, 11, 3, 2.6, 2.4, [0.35, 0.45, 0.4]);
  ctx.glow.box(-11, 1.5, 12.25, 2.4, 1.0, 0.05, PALETTE.litWindow);
  ctx.clay.box(-11, 2.75, 11.6, 3.4, 0.15, 3.4, [0.55, 0.2, 0.15]);
  addLight(ctx, -11, 2.0, 13, PALETTE.litWindow, 1.2, 7);

  const group = new THREE.Group();
  group.add(ctx.clay.build(clayMaterial({ vertexColors: true, amp: 0.03, freq: 1.2 })));
  group.add(ctx.glow.build(clayMaterial({ vertexColors: true, unlit: true, amp: 0.01, freq: 3 })));

  // si parte nella base della banda, nel palazzo del cortile di partenza
  const start = buildings.find((b) => b.base)!;
  const spawnsLocal: [number, number][] = [
    [-27, 1.6],
    [-25.5, 2.4],
    [-24, 1.6],
    [-26.6, 3.6],
    [-24.4, 3.6],
  ];
  return {
    group,
    lights: ctx.lights,
    apartments,
    spawns: spawnsLocal.map(([x, z]) => new THREE.Vector3(start.x + x, 0, start.z + z)),
    spawnYaw: Math.PI,
    focus: new THREE.Vector3(start.x - 15, 6, start.z + start.d / 2),
    stashPoint: new THREE.Vector3(start.x - 28.3, 1.0, start.z - 5.2),
    boardPoint: new THREE.Vector3(start.x - 29.6, 1.5, start.z),
    stairwells,
    baseDoor: {
      out: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 + 1.6),
      in: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 - 1.5),
    },
    inBuilding: (x, z) =>
      buildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.3 && Math.abs(z - b.z) < b.d / 2 + 0.3),
  };
}
