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
  /** garage della banda (solo nel palazzo di partenza) */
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
        ctx.decal.box(
          b.x + nx * (b.w / 2 + 0.09),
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

/**
 * Il garage della banda, al piano terra del palazzo di partenza: carcassa d'auto, banco da lavoro
 * (si deposita lì), lavagna con la mappa, bancone del ricettatore con lo Zio Tolea, divano, gomme.
 * Coordinate locali rispetto al centro del palazzo; l'interno va da x -29.7 a -21.3, z -5.7 a 5.7.
 */
function buildGarage(ctx: BuildContext, b: Building, rnd: () => number) {
  const X = (lx: number) => b.x + lx;
  const Z = (lz: number) => b.z + lz;
  const box = (lx: number, y: number, lz: number, sx: number, sy: number, sz: number, c: RGB) =>
    ctx.clay.box(X(lx), y, Z(lz), sx, sy, sz, c);
  const hard = (lx: number, y: number, lz: number, sx: number, sy: number, sz: number, c: RGB) =>
    solid(ctx, X(lx), y, Z(lz), sx, sy, sz, c);
  const wood = PALETTE.darkWood;

  // macchie d'olio e segni di gomme sul cemento
  for (let i = 0; i < 7; i++)
    ctx.decal.box(
      X(-28 + rnd() * 6),
      0.035,
      Z(-4 + rnd() * 8),
      0.4 + rnd() * 0.9,
      0.01,
      0.3 + rnd() * 0.7,
      [0.17, 0.16, 0.15],
    );

  // banco da lavoro (deposito) con morsa, cassetta, radio; pannello degli attrezzi sopra
  hard(-28.3, 0.47, -5.2, 2.4, 0.94, 0.8, wood);
  box(-28.3, 0.96, -5.2, 2.5, 0.06, 0.86, [0.38, 0.24, 0.15]);
  box(-29.2, 1.08, -5.0, 0.25, 0.18, 0.2, PALETTE.metal);
  box(-27.6, 1.1, -5.3, 0.7, 0.22, 0.35, [0.6, 0.15, 0.12]);
  box(-28.4, 1.12, -5.4, 0.45, 0.26, 0.2, [0.2, 0.25, 0.2]);
  box(-28.3, 1.75, -5.64, 2.4, 0.9, 0.04, [0.5, 0.4, 0.28]);
  for (let k = 0; k < 6; k++)
    ctx.decal.box(
      X(-29.3 + k * 0.4),
      1.75 + (rnd() - 0.5) * 0.4,
      Z(-5.6),
      0.06 + rnd() * 0.1,
      0.25 + rnd() * 0.35,
      0.02,
      PALETTE.metal,
    );

  // lavagna grande sulla parete ovest: la mappa la disegna game/mapModel.ts
  box(-29.64, 1.6, 0, 0.06, 1.6, 3.6, wood);
  box(-29.6, 1.6, 0, 0.04, 1.42, 3.42, [0.14, 0.2, 0.16]);
  ctx.glow.box(X(-29.2), 2.52, Z(0), 0.12, 0.1, 0.3, [1, 0.95, 0.75]);
  addLight(ctx, X(-28.9), 2.4, Z(0), PALETTE.bulb, 1.1, 5);

  // bancone dello Zio Tolea (il negozio) sul lato est, merce dietro
  hard(-22.6, 0.5, 0, 0.8, 1.0, 2.4, [0.45, 0.3, 0.2]);
  box(-22.6, 1.02, 0, 0.9, 0.05, 2.5, [0.3, 0.2, 0.13]);
  box(-22.55, 1.1, -0.7, 0.3, 0.12, 0.4, [0.25, 0.3, 0.25]); // cassa
  box(-22.5, 1.09, 0.6, 0.25, 0.08, 0.35, [0.85, 0.82, 0.7]); // pallottoliere
  for (let k = 0; k < 8; k++)
    blob(ctx, X(-22.48), 1.17, Z(0.45 + k * 0.04), 0.02, 0.02, 0.02, [0.7, 0.2, 0.15]);
  box(-22.7, 1.12, 0.05, 0.18, 0.15, 0.24, [0.15, 0.15, 0.15]); // telefono
  // lo Zio Tolea: grosso, coppola, baffi, seduto dietro al bancone
  const skin: RGB = [0.85, 0.62, 0.5];
  const coat: RGB = [0.32, 0.3, 0.26];
  hard(-21.75, 0.25, 0, 0.6, 0.5, 0.6, wood); // sgabello
  blob(ctx, X(-21.8), 0.95, Z(0), 0.38, 0.48, 0.42, coat);
  blob(ctx, X(-21.82), 1.58, Z(0), 0.24, 0.24, 0.24, skin);
  blob(ctx, X(-22.06), 1.55, Z(0), 0.07, 0.07, 0.08, skin);
  box(-22.04, 1.47, 0, 0.05, 0.05, 0.22, [0.12, 0.1, 0.09]);
  for (const s of [-1, 1]) {
    blob(ctx, X(-22.03), 1.65, Z(s * 0.09), 0.05, 0.05, 0.05, [0.95, 0.95, 0.92]);
    blob(ctx, X(-22.07), 1.65, Z(s * 0.09), 0.025, 0.025, 0.025, [0.05, 0.05, 0.05]);
    blob(ctx, X(-22.25), 1.12, Z(s * 0.3), 0.1, 0.09, 0.11, skin);
  }
  box(-21.82, 1.8, 0, 0.5, 0.1, 0.48, [0.25, 0.22, 0.2]);
  box(-22.08, 1.77, 0, 0.12, 0.04, 0.44, [0.22, 0.2, 0.18]);
  // merce accatastata dietro di lui
  for (let k = 0; k < 9; k++) {
    const c: RGB = [0.35 + rnd() * 0.4, 0.3 + rnd() * 0.3, 0.2 + rnd() * 0.3];
    const h = 0.3 + rnd() * 0.4;
    box(
      -21.55,
      0.2 + Math.floor(k / 3) * 0.55 + h / 2,
      -1.7 + (k % 3) * 0.5 + 2.4 * (k > 5 ? 1 : 0),
      0.4,
      h,
      0.4,
      c,
    );
  }

  // scaffali in fondo a destra
  for (let s = 0; s < 4; s++) {
    box(-22.8, 0.3 + s * 0.5, -5.25, 2.6, 0.04, 0.45, PALETTE.metal);
    for (let k = 0; k < 4; k++)
      if (rnd() < 0.7)
        box(-23.8 + k * 0.65, 0.45 + s * 0.5, -5.25, 0.3 + rnd() * 0.2, 0.22, 0.3, [
          0.3 + rnd() * 0.5,
          0.25 + rnd() * 0.4,
          0.2 + rnd() * 0.3,
        ]);
  }
  hard(-22.8, 1.0, -5.25, 2.6, 2.0, 0.45, PALETTE.metal);

  // la carcassa della macchina che un giorno ripareremo, sui mattoni
  car(ctx, X(-25.9), Z(-3.3), Math.PI / 2, rnd);

  // divano sfondato, tavolino con le carte, frigo
  hard(-28.7, 0.22, 3.95, 1.9, 0.45, 0.9, [0.45, 0.28, 0.22]);
  box(-29.5, 0.7, 3.95, 0.3, 0.5, 0.9, [0.45, 0.28, 0.22]);
  box(-28.7, 0.75, 4.35, 1.9, 0.6, 0.2, [0.42, 0.26, 0.2]);
  hard(-28.5, 0.25, 2.8, 0.9, 0.5, 0.6, wood);
  for (let k = 0; k < 5; k++)
    ctx.decal.box(
      X(-28.7 + k * 0.1),
      0.505,
      Z(2.75 + (rnd() - 0.5) * 0.3),
      0.09,
      0.01,
      0.13,
      [0.9, 0.88, 0.82],
    );
  rod(ctx, X(-28.2), 0.62, Z(2.9), 0.04, 0.24, [0.2, 0.4, 0.25]);
  hard(-29.3, 0.85, 5.2, 0.7, 1.7, 0.6, [0.88, 0.88, 0.82]);

  // materasso e coperta militare, gomme, taniche
  box(-22.5, 0.1, 4.0, 2.0, 0.2, 1.1, [0.6, 0.55, 0.4]);
  box(-22.3, 0.22, 4.0, 1.2, 0.05, 1.15, [0.3, 0.35, 0.25]);
  for (let k = 0; k < 3; k++) {
    mtx.compose(
      new THREE.Vector3(X(-21.75), 0.12 + k * 0.22, Z(2.2)),
      quat.identity(),
      new THREE.Vector3(0.36, 0.11, 0.36),
    );
    ctx.clay.add(cyl, mtx, [0.08, 0.08, 0.08]);
  }
  ctx.phys.box(X(-21.75), 0.35, Z(2.2), 0.36, 0.35, 0.36);
  for (let k = 0; k < 2; k++) box(-24.2 + k * 0.4, 0.3, -4.8, 0.3, 0.6, 0.18, [0.25, 0.4, 0.2]);

  // calendario del 1996 e gagliardetto
  ctx.decal.box(X(-21.31), 1.7, Z(2.4), 0.02, 0.6, 0.45, [0.85, 0.82, 0.75]);
  ctx.decal.box(X(-21.31), 1.85, Z(2.4), 0.02, 0.25, 0.4, [0.7, 0.3, 0.25]);
  ctx.glow.box(X(-23), 2.45, Z(-2.5), 0.09, 0.12, 0.09, [1, 0.95, 0.75]);
  addLight(ctx, X(-23), 2.35, Z(-2.5), PALETTE.bulb, 1.2, 7);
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
      ctx.decal.box(t, 0.045, r, 2.5, 0.01, 0.15, [0.75, 0.72, 0.6]);
      ctx.decal.box(r, 0.05, t, 0.15, 0.01, 2.5, [0.75, 0.72, 0.6]);
      if (rnd() < 0.25)
        blob(
          { ...ctx, clay: ctx.decal },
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
        ctx.decal.box(rx + k * 1.2, 0.05, rz + 8, 0.6, 0.01, 3, [0.8, 0.78, 0.7]);
        ctx.decal.box(rx + 8, 0.055, rz + k * 1.2, 3, 0.01, 0.6, [0.8, 0.78, 0.7]);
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
  ctx.decal.box(cx, 0.016, cz, 70, 0.03, 3, DIRT);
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

/** Mercatini, fermate, orti, aiuole: il quartiere vissuto. Seme a parte, così il resto non cambia. */
function buildDressing(
  ctx: BuildContext,
  rnd: () => number,
  inBuilding: (x: number, z: number) => boolean,
) {
  const stalls: { x: number; z: number; yaw: number }[] = [];
  const GREEN: RGB = [0.2, 0.42, 0.2];
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  /** c'è posto (niente palazzi) in un quadrato di lato 2r? */
  const free = (x: number, z: number, r: number) =>
    ![
      [-r, -r],
      [r, -r],
      [-r, r],
      [r, r],
      [0, 0],
    ].some(([a, b]) => inBuilding(x + a!, z + b!));
  // --- mercatini agli incroci (non all'angolo del chiosco): banchi con tendone a strisce
  for (const [sx, sz] of [
    [1, 1],
    [1, -1],
    [-1, -1],
  ] as const) {
    for (let k = 0; k < 3; k++) {
      // banchi in fila lungo il viale, di fronte alla strada
      const x = sx * (11 + k * 3.2),
        z = sz * 9.6;
      const yaw = sz > 0 ? 0 : Math.PI;
      if (!free(x, z + sz * 0.5, 1.6)) continue;
      stalls.push({ x, z, yaw });
      solid(ctx, x, 0.45, z, 2.4, 0.9, 1.0, PALETTE.darkWood);
      for (const dx of [-1.1, 1.1])
        for (const dz of [-0.45, 0.45]) rod(ctx, x + dx, 1.25, z + dz, 0.04, 2.5, PALETTE.metal);
      const tarp = pick<RGB>([
        [0.7, 0.2, 0.18],
        [0.2, 0.35, 0.6],
        [0.25, 0.5, 0.3],
        [0.8, 0.6, 0.2],
      ]);
      for (let st = 0; st < 5; st++)
        ctx.clay.box(
          x - 1.2 + 0.24 + st * 0.48,
          2.5,
          z,
          0.48,
          0.05,
          1.3,
          st % 2 ? [0.9, 0.88, 0.8] : tarp,
          [sz * 0.12, 0, 0],
        );
      // merce: angurie, pomodori, uva, peperoni in cassette
      const goods = pick<RGB[]>([
        [GREEN, [0.25, 0.5, 0.22]],
        [
          [0.8, 0.15, 0.1],
          [0.75, 0.2, 0.12],
        ],
        [
          [0.35, 0.15, 0.35],
          [0.55, 0.65, 0.25],
        ],
        [
          [0.85, 0.65, 0.15],
          [0.8, 0.2, 0.1],
        ],
      ]);
      for (let c = 0; c < 3; c++) {
        const cx = x - 0.75 + c * 0.75;
        ctx.clay.box(cx, 0.98, z, 0.62, 0.14, 0.7, [0.6, 0.45, 0.28]);
        const big = goods[0] === GREEN;
        for (let i = 0; i < (big ? 3 : 9); i++) {
          const r = big ? 0.17 : 0.07;
          blob(
            ctx,
            cx + (rnd() - 0.5) * 0.4,
            1.08 + r * 0.7,
            z + (rnd() - 0.5) * 0.45,
            r * 1.15,
            r,
            r,
            goods[i % 2]!,
          );
        }
      }
    }
  }
  // gabbia delle angurie all'angolo, a montagna
  {
    const x = 15,
      z = 14;
    if (free(x, z, 1.8))
      for (const [dx, dz, w, d] of [
        [0, -1.3, 3, 0.05],
        [0, 1.3, 3, 0.05],
        [-1.5, 0, 0.05, 2.6],
        [1.5, 0, 0.05, 2.6],
      ] as const)
        ctx.clay.box(x + dx, 0.6, z + dz, w, 1.2, d, PALETTE.metal);
    if (free(x, z, 1.8)) ctx.phys.box(x, 0.6, z, 1.5, 0.6, 1.3);
    for (let i = 0; i < 26 && free(x, z, 1.8); i++) {
      const h = Math.floor(i / 10);
      blob(
        ctx,
        x + (rnd() - 0.5) * (2.6 - h * 0.8),
        0.25 + h * 0.35,
        z + (rnd() - 0.5) * (2.2 - h * 0.6),
        0.32,
        0.25,
        0.25,
        rnd() < 0.5 ? GREEN : [0.28, 0.48, 0.22],
      );
    }
    // cisterna gialla del kvas sulle ruote, con il rubinetto
    const kx = -15,
      kz = free(-15, -14, 1.8) ? -14 : -10.5;
    rod(ctx, kx, 1.1, kz, 0.75, 2.6, [0.85, 0.65, 0.15]);
    ctx.phys.box(kx, 1.1, kz, 1.3, 0.8, 0.8);
    for (const dx of [-0.8, 0.8])
      for (const dz of [-0.7, 0.7])
        blob(ctx, kx + dx, 0.3, kz + dz, 0.3, 0.3, 0.1, [0.1, 0.1, 0.1]);
    ctx.clay.box(kx, 1.0, kz + 0.8, 0.08, 0.2, 0.08, PALETTE.metal);
    solid(ctx, kx + 0.2, 0.35, kz + 1.4, 0.5, 0.7, 0.5, [0.75, 0.74, 0.7]);
  }
  // --- fermate del filobus sul viale centrale: pensilina di cemento con panchina
  for (const [x, s] of [
    [-40, 1],
    [40, -1],
    [-75, -1],
    [72, 1],
  ] as const) {
    const z = s * 7.0;
    solid(ctx, x, 1.3, z + s * 0.4, 4, 2.6, 0.2, [0.7, 0.68, 0.62]);
    ctx.clay.box(x, 2.65, z, 4.4, 0.15, 1.4, [0.62, 0.6, 0.55]);
    for (const dx of [-1.9, 1.9]) rod(ctx, x + dx, 1.3, z - s * 0.5, 0.06, 2.6, PALETTE.metal);
    ctx.clay.box(x, 0.45, z + s * 0.1, 3, 0.08, 0.45, PALETTE.darkWood);
    // a mosaico sul muro: un girasole stilizzato
    blob({ ...ctx, clay: ctx.decal }, x, 1.6, z + s * 0.28, 0.5, 0.5, 0.04, [0.85, 0.65, 0.15]);
    blob({ ...ctx, clay: ctx.decal }, x, 1.6, z + s * 0.26, 0.25, 0.25, 0.04, [0.35, 0.22, 0.12]);
    // il cartello con la T del filobus
    rod(ctx, x + 2.6, 1.3, z - s * 0.7, 0.04, 2.6, PALETTE.metal);
    ctx.clay.box(x + 2.6, 2.5, z - s * 0.7, 0.5, 0.5, 0.05, [0.9, 0.9, 0.85]);
    ctx.decal.box(x + 2.6, 2.5, z - s * 0.7 - 0.04, 0.3, 0.07, 0.02, [0.2, 0.3, 0.6]);
    ctx.decal.box(x + 2.6, 2.44, z - s * 0.7 - 0.04, 0.07, 0.25, 0.02, [0.2, 0.3, 0.6]);
  }
  // --- cortili: orti di girasoli, aiuole nei copertoni dipinti, recinti bassi, campana col gesso
  for (const cx of [-50, 50])
    for (const cz of [-50, 50]) {
      // orto con steccato e girasoli
      const gx = cx + 20,
        gz = cz - 22;
      ctx.decal.box(gx, 0.02, gz, 7, 0.02, 4, [0.33, 0.25, 0.17]);
      for (let i = 0; i < 16; i++) {
        const fx = gx - 3 + (i % 8) * 0.85,
          fz = gz - 1 + Math.floor(i / 8) * 1.6;
        if (rnd() < 0.6) {
          const h = 1.6 + rnd() * 0.8;
          rod(ctx, fx, h / 2, fz, 0.04, h, [0.3, 0.45, 0.2]);
          blob(ctx, fx, h, fz - 0.08, 0.26, 0.26, 0.07, [0.9, 0.7, 0.1]);
          blob(ctx, fx, h, fz - 0.12, 0.13, 0.13, 0.04, [0.3, 0.2, 0.1]);
        } else {
          rod(ctx, fx, 0.5, fz, 0.025, 1, [0.5, 0.4, 0.3]);
          blob(ctx, fx, 0.4, fz, 0.3, 0.35, 0.3, [0.25, 0.45, 0.2]);
          for (let t = 0; t < 3; t++)
            blob(
              ctx,
              fx + (rnd() - 0.5) * 0.4,
              0.3 + rnd() * 0.3,
              fz - 0.2,
              0.06,
              0.06,
              0.06,
              [0.85, 0.15, 0.1],
            );
        }
      }
      for (let i = 0; i <= 14; i++) {
        for (const s of [-1, 1])
          ctx.clay.box(gx - 3.5 + i * 0.5, 0.45, gz + s * 2.1, 0.08, 0.9, 0.04, [0.75, 0.72, 0.62]);
      }
      ctx.clay.box(gx, 0.6, gz - 2.1, 7, 0.06, 0.04, [0.75, 0.72, 0.62]);
      ctx.clay.box(gx, 0.6, gz + 2.1, 7, 0.06, 0.04, [0.75, 0.72, 0.62]);
      // copertoni dipinti a fiori lungo il vialetto
      for (let i = 0; i < 8; i++) {
        const tx = cx - 4 - i * 2.2,
          tz = cz - 2.6;
        const paint = pick<RGB>([
          [0.9, 0.9, 0.85],
          [0.3, 0.45, 0.75],
          [0.85, 0.3, 0.25],
          [0.85, 0.75, 0.25],
        ]);
        mtx.compose(
          new THREE.Vector3(tx, 0.12, tz),
          quat.identity(),
          new THREE.Vector3(0.45, 0.24, 0.45),
        );
        ctx.clay.add(cyl, mtx, paint);
        blob(ctx, tx, 0.26, tz, 0.35, 0.2, 0.35, [0.25, 0.4, 0.18]);
        for (let f = 0; f < 4; f++)
          blob(
            ctx,
            tx + (rnd() - 0.5) * 0.45,
            0.38,
            tz + (rnd() - 0.5) * 0.45,
            0.07,
            0.05,
            0.07,
            pick<RGB>([
              [0.9, 0.3, 0.4],
              [0.95, 0.85, 0.3],
              [0.9, 0.9, 0.9],
              [0.6, 0.3, 0.7],
            ]),
          );
      }
      // ringhiera bassa verde lungo il vialetto principale
      for (const s of [-1, 1]) {
        for (let z0 = -26; z0 < 26; z0 += 4) {
          if (Math.abs(z0 + 2) < 14) continue;
          ctx.clay.box(cx + s * 2.2, 0.55, cz + z0 + 2, 0.04, 0.04, 4, [0.25, 0.42, 0.3]);
          rod(ctx, cx + s * 2.2, 0.28, cz + z0, 0.03, 0.56, [0.25, 0.42, 0.3]);
        }
      }
      // campana disegnata col gesso
      const hx = cx - 3.6,
        hz = cz - 13;
      for (const [dx, dz] of [
        [0, 0],
        [0, 0.7],
        [-0.35, 1.4],
        [0.35, 1.4],
        [0, 2.1],
        [-0.35, 2.8],
        [0.35, 2.8],
        [0, 3.5],
      ] as const) {
        const x = hx + dx,
          z = hz + dz;
        ctx.decal.box(x, 0.035, z - 0.33, 0.66, 0.005, 0.04, [0.9, 0.9, 0.88]);
        ctx.decal.box(x, 0.035, z + 0.33, 0.66, 0.005, 0.04, [0.9, 0.9, 0.88]);
        ctx.decal.box(x - 0.33, 0.035, z, 0.04, 0.005, 0.66, [0.9, 0.9, 0.88]);
        ctx.decal.box(x + 0.33, 0.035, z, 0.04, 0.005, 0.66, [0.9, 0.9, 0.88]);
      }
      // sacchi della spazzatura, un televisore rotto e un divano buttato vicino ai cassonetti
      for (let i = 0; i < 5; i++)
        blob(
          ctx,
          cx - 20 + rnd() * 6,
          0.22,
          cz + 23.4 + rnd() * 0.8,
          0.3,
          0.25,
          0.3,
          pick<RGB>([
            [0.1, 0.1, 0.1],
            [0.3, 0.3, 0.35],
            [0.75, 0.74, 0.7],
          ]),
        );
      if (rnd() < 0.7) {
        ctx.clay.box(cx - 13.5, 0.25, cz + 22.5, 0.6, 0.5, 0.5, [0.35, 0.25, 0.18]);
        ctx.clay.box(cx - 13.5, 0.27, cz + 22.24, 0.42, 0.34, 0.02, [0.15, 0.2, 0.2]);
      }
      if (rnd() < 0.6) {
        solid(ctx, cx - 22.5, 0.3, cz + 21.5, 2, 0.6, 0.9, [0.5, 0.3, 0.25]);
        ctx.clay.box(cx - 22.5, 0.75, cz + 21.9, 2, 0.5, 0.2, [0.5, 0.3, 0.25]);
      }
      // bicicletta appoggiata alla ringhiera
      {
        const bx = cx + 2.6,
          bz = cz + 18;
        for (const dz of [-0.5, 0.5]) {
          mtx.compose(
            new THREE.Vector3(bx, 0.33, bz + dz),
            quat.setFromEuler(eul.set(0, 0, Math.PI / 2)),
            new THREE.Vector3(0.33, 0.03, 0.33),
          );
          ctx.clay.add(cyl, mtx, [0.1, 0.1, 0.1]);
        }
        ctx.clay.box(bx, 0.55, bz, 0.04, 0.04, 0.95, [0.2, 0.3, 0.55]);
        ctx.clay.box(bx, 0.45, bz, 0.04, 0.35, 0.04, [0.2, 0.3, 0.55], [0.5, 0, 0]);
        ctx.clay.box(bx, 0.85, bz - 0.45, 0.4, 0.03, 0.03, PALETTE.metal);
      }
    }
  // --- siepi lungo i marciapiedi, dove non c'è un palazzo
  for (const r of ROADS)
    for (const s of [-1, 1])
      for (let t = -HALF + 3; t < HALF - 3; t += 1.3) {
        if (ROADS.some((o) => Math.abs(o - t) < 12)) continue;
        if (rnd() < 0.25) continue;
        for (const [x, z] of [
          [t, r + s * 8.6],
          [r + s * 8.6, t],
        ] as const) {
          if (
            inBuilding(x, z) ||
            inBuilding(x + 1.5, z) ||
            inBuilding(x, z + 1.5) ||
            inBuilding(x - 1.5, z) ||
            inBuilding(x, z - 1.5)
          )
            continue;
          blob(ctx, x, 0.4, z, 0.9, 0.55, 0.9, LEAVES[Math.floor(rnd() * LEAVES.length)]!);
        }
      }
  return stalls;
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
  /** bancone del ricettatore nel garage: il negozio */
  shopPoint: THREE.Vector3;
  /** centro della lavagna grande (parete ovest del garage, guarda verso +x) */
  boardCenter: THREE.Vector3;
  /** per la mappa: pianta di palazzi e garage, viali, chiosco */
  plan: {
    half: number;
    roads: number[];
    buildings: {
      x: number;
      z: number;
      w: number;
      d: number;
      garage: boolean;
      open: boolean;
      base: boolean;
    }[];
    kiosk: THREE.Vector3;
    /** banchi del mercato (centro e verso del venditore) */
    stalls: { x: number; z: number; yaw: number }[];
  };
  stairwells: Stairwell[];
  /** porta della base, fuori e dentro */
  baseDoor: { out: THREE.Vector3; in: THREE.Vector3 };
  /** true se il punto (x, z) cade dentro un palazzo o un garage */
  inBuilding(x: number, z: number): boolean;
}

export function buildCity(seed: number, phys: Physics): City {
  const rnd = mulberry32(seed);
  const ctx: BuildContext = {
    clay: new StaticBatch(),
    glow: new StaticBatch(),
    decal: new StaticBatch(),
    phys,
    lights: [],
  };
  const buildings = layout(rnd);
  const apartments: ApartmentInfo[] = [];
  buildStreets(ctx, rnd);
  const stairwells: Stairwell[] = [];
  buildings.forEach((b, i) => buildBuilding(ctx, b, i, rnd, apartments, stairwells));
  for (const cx of [-50, 50]) for (const cz of [-50, 50]) buildCourtyard(ctx, cx, cz, rnd);

  buildGarage(
    ctx,
    buildings.find((b) => b.base)!,
    rnd,
  );
  const inBuilding = (x: number, z: number) =>
    buildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.3 && Math.abs(z - b.z) < b.d / 2 + 0.3);
  const stalls = buildDressing(ctx, mulberry32(seed ^ 0x5eed), inBuilding);

  // chiosco aperto tutta la notte all'incrocio
  solid(ctx, -11, 1.3, 11, 3, 2.6, 2.4, [0.35, 0.45, 0.4]);
  ctx.glow.box(-11, 1.5, 12.25, 2.4, 1.0, 0.05, PALETTE.litWindow);
  ctx.clay.box(-11, 2.75, 11.6, 3.4, 0.15, 3.4, [0.55, 0.2, 0.15]);
  addLight(ctx, -11, 2.0, 13, PALETTE.litWindow, 1.2, 7);

  const group = new THREE.Group();
  group.add(ctx.clay.build(clayMaterial({ vertexColors: true, amp: 0.03, freq: 1.2 })));
  // stessa deformazione dei muri: finestre e muri ondeggiano insieme e non si incrociano
  group.add(
    ctx.glow.build(clayMaterial({ vertexColors: true, unlit: true, amp: 0.03, freq: 1.2 })),
  );
  const decalMat = clayMaterial({ vertexColors: true, amp: 0.03, freq: 1.2 });
  decalMat.polygonOffset = true;
  decalMat.polygonOffsetFactor = -2;
  decalMat.polygonOffsetUnits = -4;
  group.add(ctx.decal.build(decalMat));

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
    shopPoint: new THREE.Vector3(start.x - 22.6, 1.05, start.z),
    boardCenter: new THREE.Vector3(start.x - 29.57, 1.6, start.z),
    plan: {
      half: HALF,
      roads: ROADS,
      buildings: buildings.map((b) => ({
        x: b.x,
        z: b.z,
        w: b.w,
        d: b.d,
        garage: !!b.garage,
        open: b.open !== undefined,
        base: !!b.base,
      })),
      kiosk: new THREE.Vector3(-11, 0, 11),
      stalls,
    },
    stairwells,
    baseDoor: {
      out: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 + 1.6),
      in: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 - 1.5),
    },
    inBuilding,
  };
}
