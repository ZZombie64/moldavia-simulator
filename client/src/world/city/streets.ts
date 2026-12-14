import * as THREE from 'three';
import { stampAsset, type AssetOpts } from '../../assets';
import { CAR_COLORS } from '../../assets/catalog/veicoli/veicoli';
import type { RGB } from '../../render/clay';
import { solid, type BuildContext } from '../context';
import { ASPHALT, BLOCKS, HALF, ROADS, SIDEWALK } from './plan';

// Viali, marciapiedi, lampioni, macchine parcheggiate, mercatini e fermate.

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

export function car(ctx: BuildContext, x: number, z: number, yaw: number, rnd: () => number) {
  const c = CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]!;
  stampAsset(ctx, 'berlina', x, ctx.heightAt(x, z), z, yaw, { colors: { carrozzeria: c } });
}

export function tree(ctx: BuildContext, x: number, z: number, rnd: () => number) {
  stampAsset(ctx, 'albero', x, ctx.heightAt(x, z) - 0.04, z, 0, { rnd });
}

export function buildStreets(ctx: BuildContext, rnd: () => number) {
  // viali d'asfalto con marciapiedi rialzati (il prato sta in terrain.ts)
  for (const r of ROADS) {
    // l'asfalto è uno strato piatto sopra il prato (che si gonfia): layer decal, uno sopra l'altro
    // agli incroci con un centimetro di stacco; strisce e buche un altro centimetro sopra
    ctx.decal.box(0, 0.02, r, HALF * 2, 0.04, 10, ASPHALT);
    ctx.decal.box(r, 0.03, 0, 10, 0.04, HALF * 2, ASPHALT);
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
      ctx.decal.box(r, 0.058, t, 0.15, 0.01, 2.5, [0.75, 0.72, 0.6]);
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
        ctx.decal.box(rx + k * 1.2, 0.062, rz + 8, 0.6, 0.01, 3, [0.8, 0.78, 0.7]);
        ctx.decal.box(rx + 8, 0.062, rz + k * 1.2, 3, 0.01, 0.6, [0.8, 0.78, 0.7]);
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

/** Mercatini, fermate, orti, aiuole: il quartiere vissuto. Seme a parte, così il resto non cambia. */
export function buildDressing(
  ctx: BuildContext,
  rnd: () => number,
  inBuilding: (x: number, z: number) => boolean,
  /** qui niente siepi: davanti a un portone */
  keepClear: (x: number, z: number) => boolean,
) {
  const stalls: { x: number; z: number; yaw: number }[] = [];
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const put = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, x, ctx.heightAt(x, z), z, yaw, { rnd, ...o });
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
            keepClear(x, z) ||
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
