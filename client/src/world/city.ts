import * as THREE from 'three';
import { mulberry32 } from '@game/shared';
import { seededRnd, stampAsset, type AssetOpts } from '../assets';
import { CAR_COLORS } from '../assets/catalog/veicoli';
import { clayMaterial, type RGB } from '../render/clay';
import type { PointLight } from '../render/lights';
import type { ApartmentInfo } from './apartment';
import { StaticBatch } from './batch';
import { FLOOR_H, PALETTE, solid, type BuildContext } from './context';
import type { Physics } from './physics';
import { buildStairwellBuilding, type BaseSpan, type Bldg } from './stairwell';

// Un pezzo di Ciocana (~320 m) a fine estate: 2x2 isolati di blocchi a pannelli attorno ai cortili,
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
const GRASS: RGB = [0.36, 0.42, 0.2];
const DIRT: RGB = [0.42, 0.34, 0.24];
const ASPHALT: RGB = [0.2, 0.2, 0.21];
const SIDEWALK: RGB = [0.48, 0.47, 0.44];
// isolati larghi 140 m: palazzi più sparsi, cortili più grandi, più strada da fare a piedi
const ROADS = [-140, 0, 140];
const HALF = 160;
const BLOCKS = [-70, 70];

function layout(rnd: () => number): Building[] {
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const out: Building[] = [];
  for (const cx of BLOCKS)
    for (const cz of BLOCKS) {
      const start = cx < 0 && cz > 0; // isolato di partenza
      out.push({
        x: cx + (start ? 0 : (rnd() - 0.5) * 12),
        z: cz - 46,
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
        x: cx + (rnd() - 0.5) * 12,
        z: cz + 55 - (tall ? 7 : 6),
        w: tall ? 42 : 60,
        d: tall ? 14 : 12,
        floors: tall ? 9 : 5,
        side: 'n',
        color: pick(PANEL),
      });
      const east = rnd() < 0.5;
      out.push({
        x: cx + (east ? 46 : -46),
        z: cz,
        w: 14,
        d: 30,
        floors: 9,
        side: east ? 'w' : 'e',
        color: pick(PANEL),
      });
      out.push({
        x: cx + (east ? -52 : 52),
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
const mtx = new THREE.Matrix4();
const quat = new THREE.Quaternion();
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
      stampAsset(ctx, 'saracinesca', b.x + nx * (b.w / 2), 0, z, nx > 0 ? 0 : Math.PI, { rnd });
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
    stampAsset(ctx, 'antenna', ax, H, az, rnd() * 3);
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
        if (longSide && fl > 0 && rnd() < 0.35)
          stampAsset(ctx, 'balcone', px, fl * FLOOR_H, pz, Math.atan2(-f.nz, f.nx), { rnd });
      }

    if (!isEntrance) continue;
    doors.forEach((t, i) => {
      if (i === b.open) return; // il portone aperto lo costruisce la scala
      if (b.base && t > b.base.x0 && t < b.base.x1) return; // al suo posto c'è la base
      const [px, pz] = along(t);
      const thin = f.nx === 0;
      const yaw = Math.atan2(-f.nz, f.nx);
      const lit = rnd() < 0.5;
      stampAsset(ctx, 'portone', px, 0, pz, yaw, { variant: lit ? 'luce-accesa' : 'luce-spenta' });
      // panchina accanto al portone
      if (rnd() < 0.6)
        stampAsset(
          ctx,
          'panchina',
          px + f.nx * 1.5 + (thin ? 2 : 0),
          0,
          pz + f.nz * 1.5 + (thin ? 0 : 2),
          yaw,
        );
    });
  }
}

/**
 * Il garage della banda, al piano terra del palazzo di partenza: carcassa d'auto, banco da lavoro
 * (si deposita lì), lavagna con la mappa, bancone del ricettatore con lo Zio Tolea, divano, gomme.
 * Coordinate locali rispetto al centro del palazzo; l'interno va da x -29.7 a -21.3, z -5.7 a 5.7.
 */
function buildGarage(ctx: BuildContext, b: Building, rnd: () => number) {
  // coordinate locali del palazzo; yaw: davanti dell'asset (+x) verso est 0, nord (+z) -π/2, ovest π
  const put = (id: string, lx: number, lz: number, yaw = 0, o: AssetOpts = {}, y = 0) =>
    stampAsset(ctx, id, b.x + lx, y, b.z + lz, yaw, { rnd, ...o });
  const N = -Math.PI / 2;
  put('macchie-olio', -25, 0);
  put('banco-garage', -28.3, -5.2, N); // si deposita lì
  put('lavagna', -29.64, 0); // la mappa la disegna game/mapModel.ts
  put('bancone-negozio', -22.6, 0, Math.PI);
  put('zio-tolea', -21.8, 0, Math.PI / 2); // guarda verso il bancone
  put('merce', -21.55, 0);
  put('scaffalatura', -22.8, -5.25, N);
  // la carcassa della macchina che un giorno ripareremo
  car(ctx, b.x - 25.9, b.z - 3.3, Math.PI / 2, rnd);
  put('divano-sfondato', -28.7, 3.95, Math.PI / 2, { colors: { stoffa: [0.45, 0.28, 0.22] } });
  put('tavolo-carte', -28.5, 2.8);
  put('frigo', -29.3, 5.2);
  put('materasso', -22.5, 4.0);
  put('gomme', -21.75, 2.2, 0, { rnd: seededRnd(11) });
  for (let k = 0; k < 2; k++)
    put('tanica', -24.2 + k * 0.4, -4.8, Math.PI / 2, { colors: { colore: [0.25, 0.4, 0.2] } });
  put('calendario', -21.31, 2.4, Math.PI);
  put('lampadina', -23, -2.5, 0, {}, 2.45);
}

function car(ctx: BuildContext, x: number, z: number, yaw: number, rnd: () => number) {
  const c = CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]!;
  stampAsset(ctx, 'berlina', x, 0, z, yaw, { colors: { carrozzeria: c } });
}

function tree(ctx: BuildContext, x: number, z: number, rnd: () => number) {
  stampAsset(ctx, 'albero', x, 0, z, 0, { rnd });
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

  const lamp = (x: number, z: number, dirX: number, dirZ: number) =>
    stampAsset(ctx, 'lampione', x, 0, z, Math.atan2(-dirZ, dirX), {
      variant: rnd() < 0.25 ? 'rotto' : 'acceso',
    });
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
    stampAsset(ctx, 'portale-filobus', t, 0, 0);
  }
  for (const s of [-0.6, 0.6]) ctx.clay.box(0, 6.6, s, HALF * 2, 0.03, 0.03, [0.1, 0.1, 0.1]);
}

function buildCourtyard(ctx: BuildContext, cx: number, cz: number, rnd: () => number) {
  // vialetti di terra battuta
  ctx.clay.box(cx, 0.015, cz, 3, 0.03, 84, DIRT);
  ctx.decal.box(cx, 0.016, cz, 88, 0.03, 3, DIRT);
  const put = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, cx + x, 0, cz + z, yaw, o);
  // giostre, panchine, domino dei pensionati, tappeti e panni
  put('altalena', 0, -6, Math.PI / 2);
  put('castello-scivolo', 6, 2);
  put('sabbiera', -6, 3);
  for (const dz of [-3, 3]) put('panchina', 11, dz, dz < 0 ? -Math.PI / 2 : Math.PI / 2);
  put('tavolo-domino', -12, -8);
  put('battitappeti', 16, 10, Math.PI / 2);
  put('stendipanni', -16, 12, Math.PI / 2, { rnd });
  for (let i = 0; i < 3; i++)
    put('cassonetto', -18 + i * 1.8, 22, Math.PI / 2, { colors: { colore: [0.25, 0.35, 0.25] } });
  // macchine nel cortile, una sui mattoni senza ruote
  for (let i = 0; i < 3; i++)
    if (rnd() < 0.7) car(ctx, cx - 24 + i * 6, cz + 18, Math.PI / 2 + (rnd() - 0.5) * 0.2, rnd);
  // alberi e cespugli
  for (let i = 0; i < 18; i++) {
    const x = cx + (rnd() - 0.5) * 76,
      z = cz + (rnd() - 0.5) * 70;
    if (Math.hypot(x - cx, z - cz) < 13 || Math.abs(x - cx) < 2.5 || Math.abs(z - cz) < 2.5)
      continue;
    tree(ctx, x, z, rnd);
  }
  for (let i = 0; i < 20; i++) {
    const x = cx + (rnd() - 0.5) * 80,
      z = cz + (rnd() - 0.5) * 72;
    if (Math.hypot(x - cx, z - cz) < 12) continue;
    stampAsset(ctx, 'cespuglio', x, 0, z, 0, { rnd });
  }
}

/** Mercatini, fermate, orti, aiuole: il quartiere vissuto. Seme a parte, così il resto non cambia. */
function buildDressing(
  ctx: BuildContext,
  rnd: () => number,
  inBuilding: (x: number, z: number) => boolean,
) {
  const stalls: { x: number; z: number; yaw: number }[] = [];
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const put = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, x, 0, z, yaw, { rnd, ...o });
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
      if (!free(x, z + sz * 0.5, 1.6)) continue;
      stalls.push({ x, z, yaw: sz > 0 ? 0 : Math.PI });
      put('banco-mercato', x, z, sz > 0 ? Math.PI / 2 : -Math.PI / 2);
    }
  }
  // gabbia delle angurie all'angolo, a montagna
  if (free(15, 14, 1.8)) put('gabbia-angurie', 15, 14);
  // cisterna gialla del kvas sulle ruote, con il rubinetto
  put('cisterna-kvas', -15, free(-15, -14, 1.8) ? -14 : -10.5, -Math.PI / 2);
  // --- fermate del filobus sul viale centrale: pensilina di cemento con panchina
  for (const [x, s] of [
    [-50, 1],
    [50, -1],
    [-105, -1],
    [100, 1],
  ] as const)
    put('fermata-filobus', x, s * 7.0, s > 0 ? Math.PI / 2 : -Math.PI / 2);
  // --- cortili: orti di girasoli, aiuole nei copertoni dipinti, recinti bassi, campana col gesso
  for (const cx of BLOCKS)
    for (const cz of BLOCKS) {
      put('orto', cx + 20, cz - 22);
      // copertoni dipinti a fiori lungo il vialetto
      for (let i = 0; i < 8; i++) {
        const paint = pick<RGB>([
          [0.9, 0.9, 0.85],
          [0.3, 0.45, 0.75],
          [0.85, 0.3, 0.25],
          [0.85, 0.75, 0.25],
        ]);
        put('copertone-fiori', cx - 4 - i * 2.2, cz - 2.6, 0, { colors: { vernice: paint } });
      }
      // ringhiera bassa verde lungo il vialetto principale
      for (const s of [-1, 1])
        for (let z0 = -26; z0 < 26; z0 += 4) {
          if (Math.abs(z0 + 2) < 14) continue;
          put('ringhiera', cx + s * 2.2, cz + z0);
        }
      put('campana', cx - 3.6, cz - 13);
      // sacchi della spazzatura, un televisore rotto e un divano buttato vicino ai cassonetti
      for (let i = 0; i < 5; i++) {
        const x = cx - 20 + rnd() * 6,
          z = cz + 23.4 + rnd() * 0.8;
        put('sacco-spazzatura', x, z);
      }
      if (rnd() < 0.7) put('tv-rotta', cx - 13.5, cz + 22.5, Math.PI / 2);
      if (rnd() < 0.6)
        put('divano-sfondato', cx - 22.5, cz + 21.5, Math.PI / 2, {
          colors: { stoffa: [0.5, 0.3, 0.25] },
        });
      // bicicletta appoggiata alla ringhiera
      put('bicicletta', cx + 2.6, cz + 18, Math.PI / 2);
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
          put('siepe', x, z);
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
  for (const cx of BLOCKS) for (const cz of BLOCKS) buildCourtyard(ctx, cx, cz, rnd);

  buildGarage(
    ctx,
    buildings.find((b) => b.base)!,
    rnd,
  );
  const inBuilding = (x: number, z: number) =>
    buildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.3 && Math.abs(z - b.z) < b.d / 2 + 0.3);
  const stalls = buildDressing(ctx, mulberry32(seed ^ 0x5eed), inBuilding);

  // chiosco aperto tutta la notte all'incrocio
  stampAsset(ctx, 'chiosco', -11, 0, 11, -Math.PI / 2);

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
