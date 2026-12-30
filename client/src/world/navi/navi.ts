import * as THREE from 'three';
import { stampAsset } from '../../assets';
import { FIGURES } from '../../npc/acting';
import { QUAY_PIECE, SPAN } from '../../assets/catalog/navi/porto';
import type { RGB } from '../../render/clay';
import type { StaticBatch } from '../batch';
import type { BuildContext } from '../context';
import { GANGWAYS, OFFICE, PLACES, SHIP_NET, mulberry32, placeWorld } from '@game/shared';
import { cellarRect, villaLocal } from '../apartments/villa';
import { buildBuilding } from '../city/building';
import { buildBorders } from './confini';
import { buildOffice } from './ufficio';
import { buildFurniture } from './arredo';
import { HILL_ROADS } from './collina';
import { PUBLIC, buildTown } from './citta';
import { buildPrati } from './prati';
import { buildInteriors } from './interni';
import { ASPHALT, DIRT, HALF } from '../city/plan';
import { Paving } from '../city/prato';
import { groundColor, walkColor } from '../city/suolo';
import { Skin, blur, cuts, mix, onFloor, onWall, shade, type Hole } from '../grime';
import { groundTone, lot, wearLane, type Ground } from '../spiazzo';
import {
  BRIDGE,
  CELL,
  GROUND,
  LAKE_WATER,
  LAND,
  LIFT_SHORE,
  LIFT_SPAN,
  bridgeHinges,
  NAVI_BUILDINGS,
  NAVI_ROADS,
  type NaviRoad,
  NAVI_VILLA_LOTS,
  PIERS,
  QUAY,
  SHIPS,
  WAREHOUSES,
  WAREHOUSE_X,
  SHORE_E,
  SQUARE,
  TOWN,
} from './layout';

// Navi sul lago (layout.ts): qui si monta. Il terreno attorno al quartiere (lago, sponde, terraferma) con la sua
// fisica, l'acqua, il ponte, il porto con le navi di fred, le strade, la piazza e i palazzi. Tutto fermo e uguale per
// tutti: quello che cambia a caso usa il generatore della città.

const MUD: RGB = [0.26, 0.25, 0.19];
const STONE: RGB = [0.5, 0.49, 0.45];
const CONCRETE: RGB = [0.55, 0.53, 0.49];
const PAVING: RGB = [0.56, 0.54, 0.5];
/** quote come nel quartiere (pavement.ts): l'asfalto appena sopra il terreno, il marciapiede si sale coi piedi */
const ASPHALT_Y = 0.04;
const WALK_Y = 0.12;

const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};
const facing = (dx: number, dz: number) => Math.atan2(-dz, dx);

/** Costruisce Navi e dice dove ci cresce l'erba (city/prato.ts). */
export function buildNavi(city: BuildContext, ground: StaticBatch, rnd: () => number) {
  const paving = new Paving(city.decal, city.heightAt);
  const ctx: BuildContext = { ...city, decal: paving };
  buildGround(ctx, ground);
  buildWater(ctx);
  buildBridge(ctx);
  buildPort(ctx, rnd);
  const trees = buildStreets(ctx, rnd);
  // le case dei portuali, che hanno la scala vera, le monta city.ts con gli altri palazzi che si aprono
  for (const b of NAVI_BUILDINGS)
    if (b.open === undefined) buildBuilding(ctx, b, b.bi, rnd, [], [], ctx);
  buildOffice(ctx);
  buildHillRoads(ctx);
  // gli edifici della cartina, le vigne e l'arredo della collina, col loro generatore
  buildTown(ctx, mulberry32(0x71a0));
  // dentro il municipio, la chiesa e la baracca del mercato
  buildInteriors(ctx);
  // la piazza, il lungolago, la merce del porto, i cortili e i giardini (Phil, 22 dicembre)
  buildFurniture(ctx, mulberry32(0xa77e), trees);
  // i posti che erano rimasti prato nudo, e la roba di bordo sul molo
  buildPrati(ctx, mulberry32(0x9a71));
  // i confini, col loro generatore: quello delle strade resta com'era
  buildBorders(ctx, mulberry32(0xc0f1));
  const houses = [
    ...[...NAVI_BUILDINGS, ...PUBLIC].map((b) => [b.x, b.z, b.w / 2, b.d / 2] as const),
    [OFFICE.x, OFFICE.z, OFFICE.hx, OFFICE.hz] as const,
  ];
  return (x: number, z: number) => {
    if (x < SHORE_E || x > LAND.x1 || z < LAND.z0 || z > LAND.z1 || paving.covers(x, z))
      return false;
    // la banchina è di pietra, sulla riva c'è fango
    if (x < 320 && z >= QUAY.z0 && z <= QUAY.z1 + 4) return false;
    if (ctx.heightAt(x, z) < LAKE_WATER + 0.7) return false;
    return houses.every(([a, b, hx, hz]) => Math.abs(x - a) > hx || Math.abs(z - b) > hz);
  };
}

/** quanto è in alto il prato di Navi, per il suo colore: la collina arriva a 18 metri */
export const naviHigh = (y: number) => Math.min(0.6, Math.max(0, y / 8));

/** il prato, le sponde e il fondo del lago fuori dal quartiere: quello che si vede e quello che si calpesta */
function buildGround(ctx: BuildContext, batch: StaticBatch) {
  const h = ctx.heightAt;
  const nx = Math.round((GROUND.x1 - GROUND.x0) / CELL);
  const nz = Math.round((GROUND.z1 - GROUND.z0) / CELL);
  const at = (i: number, j: number) => [GROUND.x0 + i * CELL, GROUND.z0 + j * CELL] as const;
  /** la cella sta nel quartiere: ha già il suo prato */
  const inCity = (i: number, j: number) => {
    const [x, z] = at(i + 0.5, j + 0.5);
    return Math.abs(x) < HALF && Math.abs(z) < HALF;
  };
  const colorAt = (x: number, z: number, y: number): RGB => {
    if (y < LAKE_WATER - 0.1) return MUD;
    // la banchina è di pietra
    if (x >= SHORE_E && x < 320 && z >= QUAY.z0 && z <= QUAY.z1 + 4) return STONE;
    // le rive: terra nuda dove è ripido o vicino all'acqua
    const e = 0.6;
    const slope = Math.hypot(h(x + e, z) - h(x - e, z), h(x, z + e) - h(x, z - e)) / (2 * e);
    const bare = Math.max(smooth((slope - 0.12) / 0.3), smooth((LAKE_WATER + 1.2 - y) / 1.2)) * 0.8;
    return groundColor(x, z, bare, naviHigh(y));
  };
  // a pezzi di 16 × 16 celle, come il prato del quartiere
  const T = 16;
  const verts: number[] = [],
    tris: number[] = [];
  const index = new Map<number, number>();
  const vertex = (i: number, j: number) => {
    const key = j * (nx + 1) + i;
    let v = index.get(key);
    if (v === undefined) {
      v = verts.length / 3;
      index.set(key, v);
      const [x, z] = at(i, j);
      verts.push(x, h(x, z), z);
    }
    return v;
  };
  // le villette: sotto la casa il prato che si vede scende un po' (lo copre la terra battuta), e sopra la cantina non
  // c'è proprio, né da vedere né da calpestare (come nel quartiere, city/terrain.ts). Le celle qui sono da 4 m: toglierle
  // intere faceva un buco fin oltre la terra battuta, e si cadeva sotto la mappa. Quelle che toccano una cantina si
  // dividono in pezzetti da mezzo metro (FINE per lato), e si tolgono solo i pezzetti sopra la cantina
  const FINE = 8;
  const under = (x: number, z: number) =>
    NAVI_VILLA_LOTS.some((b) => Math.abs(x - b.x) < 5 && Math.abs(z - b.z) < 5);
  /** il quadrato di lato `side` celle che comincia a (i, j) tocca una cantina */
  const cellar = (i: number, j: number, side = 1) => {
    const [x, z] = at(i + side / 2, j + side / 2);
    const lot = NAVI_VILLA_LOTS.find((b) => Math.abs(x - b.x) < 9 && Math.abs(z - b.z) < 9);
    if (!lot) return false;
    // basta che un punto del quadrato stia sopra la cantina
    const [x0, x1, z0, z1] = cellarRect(lot);
    for (let a = 0; a <= 4; a++)
      for (let c = 0; c <= 4; c++) {
        const [px, pz] = at(i + (a * side) / 4, j + (c * side) / 4);
        const [lx, lz] = villaLocal(lot, px, pz);
        if (lx > x0 - 0.4 && lx < x1 + 0.4 && lz > z0 - 0.4 && lz < z1 + 0.4) return true;
      }
    return false;
  };
  const up = new THREE.Vector3();
  for (let tj = 0; tj < nz; tj += T)
    for (let ti = 0; ti < nx; ti += T) {
      const pos: number[] = [],
        nor: number[] = [],
        uv: number[] = [],
        col: number[] = [],
        idx: number[] = [];
      const base = new Map<number, number>();
      // il pezzo parte dal suo centro: così StaticBatch lo mette nel riquadro giusto (partiva da zero, e tutto il prato
      // di Navi finiva nel riquadro in mezzo al quartiere)
      const [ox, oz] = at(Math.min(nx, ti + T / 2), Math.min(nz, tj + T / 2));
      const local = (i: number, j: number) => {
        const key = j * (nx + 1) + i;
        let v = base.get(key);
        if (v !== undefined) return v;
        v = pos.length / 3;
        base.set(key, v);
        const [x, z] = at(i, j);
        const y = h(x, z);
        pos.push(x - ox, under(x, z) ? y - 0.4 : y, z - oz);
        const e = 0.5;
        up.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize();
        nor.push(up.x, up.y, up.z);
        uv.push((i - ti) / T, (j - tj) / T);
        col.push(...colorAt(x, z, y));
        return v;
      };
      for (let j = tj; j < Math.min(nz, tj + T); j++)
        for (let i = ti; i < Math.min(nx, ti + T); i++) {
          if (inCity(i, j)) continue;
          const a = local(i, j),
            b = local(i + 1, j),
            c = local(i, j + 1),
            d = local(i + 1, j + 1);
          const A = vertex(i, j),
            B = vertex(i + 1, j),
            C = vertex(i, j + 1),
            D = vertex(i + 1, j + 1);
          if (!cellar(i, j)) {
            idx.push(a, c, b, b, c, d);
            tris.push(A, C, B, B, C, D);
            continue;
          }
          // sugli stessi due triangoli della cella intera: i bordi combaciano con le celle accanto
          const mix = (s: number, t: number, q: (k: number) => number) =>
            s + t <= 1
              ? q(0) * (1 - s - t) + q(1) * s + q(2) * t
              : q(3) * (s + t - 1) + q(2) * (1 - s) + q(1) * (1 - t);
          const seen = [a, b, c, d],
            walked = [A, B, C, D];
          const corner = (p: number, r: number) => {
            const [s, t] = [p / FINE, r / FINE];
            const v = pos.length / 3;
            for (let k = 0; k < 3; k++) {
              pos.push(mix(s, t, (n) => pos[seen[n]! * 3 + k]!));
              nor.push(mix(s, t, (n) => nor[seen[n]! * 3 + k]!));
              col.push(mix(s, t, (n) => col[seen[n]! * 3 + k]!));
            }
            for (let k = 0; k < 2; k++) uv.push(mix(s, t, (n) => uv[seen[n]! * 2 + k]!));
            const V = verts.length / 3;
            for (let k = 0; k < 3; k++) verts.push(mix(s, t, (n) => verts[walked[n]! * 3 + k]!));
            return [v, V] as const;
          };
          const grid = Array.from({ length: (FINE + 1) ** 2 }, (_, n) =>
            corner(n % (FINE + 1), Math.floor(n / (FINE + 1))),
          );
          for (let r = 0; r < FINE; r++)
            for (let p = 0; p < FINE; p++) {
              if (cellar(i + p / FINE, j + r / FINE, 1 / FINE)) continue;
              const n = r * (FINE + 1) + p;
              const q = [grid[n]!, grid[n + FINE + 1]!, grid[n + 1]!, grid[n + FINE + 2]!];
              for (const m of [0, 1, 2, 2, 1, 3]) {
                idx.push(q[m]![0]);
                tris.push(q[m]![1]);
              }
            }
        }
      if (!idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      batch.add(g, new THREE.Matrix4().setPosition(ox, 0, oz), new Float32Array(col));
      g.dispose();
    }
  const { RAPIER, world } = ctx.phys;
  world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(verts), new Uint32Array(tris)));
  // la rete di sicurezza sotto, e i muri invisibili ai bordi: oltre c'è solo l'orizzonte dipinto
  const cx = (GROUND.x0 + GROUND.x1) / 2,
    cz = (GROUND.z0 + GROUND.z1) / 2,
    hx = (GROUND.x1 - GROUND.x0) / 2,
    hz = (GROUND.z1 - GROUND.z0) / 2;
  ctx.phys.still(cx, -7, cz, hx, 1, hz);
  ctx.phys.still(GROUND.x1 + 0.5, 10, cz, 0.5, 14, hz);
  for (const z of [GROUND.z0 - 0.5, GROUND.z1 + 0.5]) ctx.phys.still(cx, 10, z, hx, 14, 0.5);
  // a ovest, solo fuori dagli angoli del quartiere (dentro c'è il suo muro)
  const north = (GROUND.z0 + -HALF) / 2,
    south = (HALF + GROUND.z1) / 2;
  ctx.phys.still(GROUND.x0 - 0.5, 10, north, 0.5, 14, (-HALF - GROUND.z0) / 2);
  ctx.phys.still(GROUND.x0 - 0.5, 10, south, 0.5, 14, (GROUND.z1 - HALF) / 2);
  // e lungo i fianchi del quartiere, dove le colline di fuori lo toccano
  for (const z of [-HALF - 0.5, HALF + 0.5])
    ctx.phys.still((GROUND.x0 + HALF) / 2, 10, z, (HALF - GROUND.x0) / 2, 14, 0.5);
}

/** l'acqua del lago: i pezzi da 20 m di fred, al pelo dell'acqua */
function buildWater(ctx: BuildContext) {
  for (let x = HALF + 10; x <= SHORE_E + 10; x += 20)
    for (let z = GROUND.z0 + 10; z < GROUND.z1; z += 20)
      stampAsset(ctx, 'acqua-fiume', x, LAKE_WATER, z);
}

/**
 * il ponte: a ogni testa il levatoio di fred, allargato quanto il viale; in mezzo le campate fisse, larghe
 * uguali. Dal lato di Navi la garitta col guardiano
 */
function buildBridge(ctx: BuildContext) {
  // il levatoio è largo 7: qui solo la spalla coi piloni, la campata si muove (game/bridge.ts)
  const wide = {
    variant: 'fermo',
    stretch: [1, 1, (2 * BRIDGE.half) / 7] as [number, number, number],
  };
  const [west, east] = bridgeHinges();
  stampAsset(ctx, 'ponte-levatoio', west!.x, 0, BRIDGE.z, west!.yaw, wide);
  const lift = stampAsset(ctx, 'ponte-levatoio', east!.x, 0, BRIDGE.z, east!.yaw, wide);
  // sulle spalle dei levatoi cemento, asfalto e prato erano tutti a quota zero e sfarfallavano: ci si stende sopra lo
  // strato che sta sempre davanti, un filo sotto quello delle strade
  for (const h of [west!, east!]) {
    const cx = h.x - Math.cos(h.yaw) * (LIFT_SHORE / 2);
    const w = 2 * BRIDGE.half;
    ctx.decal.box(cx, 0.005, BRIDGE.z, LIFT_SHORE, 0.02, w + 1.6 * (w / 7), CONCRETE);
    ctx.decal.box(cx, 0.018, BRIDGE.z, LIFT_SHORE, 0.02, w, ASPHALT);
  }
  // le campate fisse, tutte uguali, fra le due punte dei levatoi
  const a = west!.x + LIFT_SPAN,
    b = east!.x - LIFT_SPAN;
  const n = Math.max(1, Math.round((b - a) / SPAN));
  const len = (b - a) / n;
  for (let i = 0; i < n; i++)
    stampAsset(ctx, 'ponte-campata', a + i * len, 0, BRIDGE.z, 0, { stretch: [len / SPAN, 1, 1] });
  const g = lift.garitta;
  if (g) {
    const hut = stampAsset(ctx, 'garitta-ponte', g.x, 0, g.z, Math.PI / 2);
    // il guardiano davanti alla garitta, verso la strada
    if (hut.porta)
      FIGURES.push({ id: 'guardiano-ponte', x: hut.porta.x, y: 0, z: hut.porta.z + 1, yaw: 0 });
  }
  // il cartello col nome, per chi arriva dal ponte
  stampAsset(ctx, 'cartello-navi', BRIDGE.x1 + 9, 0, BRIDGE.z - BRIDGE.half - 2.5, Math.PI);
}

/** il porto: la banchina di pietra con le bitte, le navi ormeggiate, i magazzini, la torre; a sud i pontili */
function buildPort(ctx: BuildContext, rnd: () => number) {
  // la banchina guarda il lago (-x)
  for (let z = QUAY.z1 - QUAY_PIECE / 2; z > QUAY.z0; z -= QUAY_PIECE) {
    stampAsset(ctx, 'banchina', SHORE_E, 0, z, Math.PI, { rnd });
    stampAsset(ctx, 'bitta', SHORE_E + 0.7, 0, z + 2.5);
  }
  flat(ctx, SHORE_E, SHORE_E + 18.5, QUAY.z0, QUAY.z1, STONE);
  // le navi, col fianco a mezzo metro dal muro
  // la lancia della guardia si muove (game/harbour.ts); le porte delle navi pure (npc/places.ts)
  for (const [id, beam, , z] of SHIPS)
    if (id !== 'lancia-guardia')
      stampAsset(ctx, id, SHORE_E - 0.6 - beam / 2, LAKE_WATER, z, Math.PI / 2, {
        rnd,
        skip: ['chiatta', 'rimorchiatore'].includes(id) ? ['porta'] : undefined,
      });
  // le passerelle in discesa sul molo, e la rete che pende dalla crociera verso il lago (docs/porto.md)
  for (const g of GANGWAYS) {
    const p = PLACES[g.place];
    const [x, z] = placeWorld(g.place, g.x, g.edge);
    stampAsset(ctx, 'passerella-molo', x, p.y! + p.floor, z, 0, { variant: g.variant });
  }
  {
    const p = PLACES[SHIP_NET.place];
    const [x, z] = placeWorld(SHIP_NET.place, SHIP_NET.x, SHIP_NET.z);
    stampAsset(ctx, 'rete-bordo', x, p.y! + SHIP_NET.y, z, Math.PI);
  }
  // i magazzini di mattoni dietro la strada del molo, la serranda verso l'acqua (alla testa del ponte c'è la benzina)
  WAREHOUSES.forEach((z, i) =>
    stampAsset(ctx, 'magazzino-molo', WAREHOUSE_X, 0, z, Math.PI, {
      variant: i === 2 ? 'aperto' : 'chiuso',
    }),
  );
  stampAsset(ctx, 'torre-capitano', SHORE_E + 9, 0, QUAY.z0 + 6, 0, {
    variant: 'acceso',
    skip: ['porta'],
  });
  stampAsset(ctx, 'sgabello', SHORE_E + 9.5, 0, QUAY.z0 + 5.55);
  // la gente del porto: il pescatore sulla banchina, la guardia sotto la torre
  FIGURES.push({ id: 'pescatore', x: SHORE_E + 1.5, y: 0, z: -150, yaw: Math.PI / 2 });
  FIGURES.push({ id: 'guardia-porto', x: SHORE_E + 13, y: 0, z: QUAY.z0 + 10, yaw: 0, shop: true });
  stampAsset(ctx, 'argano', SHORE_E + 3, 0, -97.5);
  stampAsset(ctx, 'sirena', SHORE_E + 2, 0, -140);
  // a sud del ponte la riva coi pontili e le barche
  for (const z of PIERS) {
    const p = stampAsset(ctx, 'pontile', SHORE_E + 4, LAKE_WATER, z, Math.PI);
    const boats = ['barca-remi', 'barca-motore'];
    [p.barca_s, p.barca_d].forEach((q, i) => {
      // quella a motore del primo pontile si ruba di notte: la mette game/night/homes.ts
      if (q && !(z === PIERS[0] && i === 1))
        stampAsset(ctx, boats[(i + Math.round(z)) % 2 ? 1 : 0]!, q.x, LAKE_WATER, q.z, Math.PI, {
          rnd,
        });
    });
  }
  stampAsset(ctx, 'barcaiolo', SHORE_E - 2, LAKE_WATER + 0.6, 2.6, Math.PI / 2);
}

/**
 * Un riquadro piatto a ASPHALT_Y sullo strato «decal», che sta sempre davanti al terreno: come l'asfalto del
 * quartiere (pavement.ts). Appoggiato sul prato a un centimetro, la plastilina che ribolle lo faceva sfarfallare
 */
const flat = (
  ctx: BuildContext,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  c: RGB,
  kind: Ground = 'lastre',
) => lot(ctx.decal, [x0, x1, z0, z1], ASPHALT_Y, c, kind);

/** L'asfalto di una strada: a maglie, più scuro dove passano le ruote, e tutto quello che gli è successo. */
function carriageway(ctx: BuildContext, r: NaviRoad, rnd: () => number) {
  const hw = r.w / 2;
  const x = r.axis === 'x';
  const tone = (px: number, pz: number): RGB => {
    const t = Math.abs((x ? pz : px) - r.at);
    const c = shade(groundTone('asfalto', ASPHALT, px, pz), 1.18);
    const track = Math.max(0, 1 - Math.abs(t - hw * 0.45) / 0.8);
    const edge = Math.max(0, 1 - (hw - t) / 1.2) * (0.25 + 0.6 * blur(px / 4, pz / 4, 61));
    return mix(shade(c, 1 - 0.2 * track), [0.45, 0.4, 0.32], edge * 0.6);
  };
  const cross = NAVI_ROADS.filter(
    (o) =>
      o.axis !== r.axis &&
      o.at > r.from - 1 &&
      o.at < r.to + 1 &&
      r.at > o.from - 1 &&
      r.at < o.to + 1,
  );
  // agli incroci l'asfalto è uno solo: lo stende la strada lungo x
  const holes = x
    ? []
    : cross.map((o): Hole => [r.at - hw, r.at + hw, o.at - o.w / 2, o.at + o.w / 2]);
  const s = new Skin(ctx.decal, onFloor(0, ASPHALT_Y, 0), 16);
  const long = cuts(
    r.from,
    r.to,
    1.5,
    holes.flatMap((h) => [h[2], h[3]]),
  );
  const wide = cuts(r.at - hw, r.at + hw, 1.1);
  s.sheet(x ? long : wide, x ? wide : long, 0, tone, holes);
  s.done();
  const taken: [number, number, number][] = [];
  wearLane(
    ctx.decal,
    {
      len: r.to - r.from,
      half: hw,
      at: (q, t) => (x ? [r.from + q, r.at + t] : [r.at + t, r.from + q]),
      clear: (q, m) => cross.every((o) => Math.abs(r.from + q - o.at) > o.w / 2 + 3.5 + m),
      room: (px, pz, q) =>
        taken.every(([a, b, k]) => Math.hypot(a - px, b - pz) > q + k) && !!taken.push([px, pz, q]),
      tone,
      open: false,
    },
    { tar: 0.046, patch: 0.0515, stain: 0.0635, crack: 0.0675 },
    rnd,
  );
}

/** un pezzo di marciapiede: un gradino vero alto WALK_Y, col cordolo, da calpestare (come nel quartiere) */
function kerb(ctx: BuildContext, x0: number, x1: number, z0: number, z1: number) {
  if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
  const [cx, cz, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  // nello strato piatto e a maglie, come il marciapiede del quartiere: di sopra le lastre, attorno il cordolo
  const top = new Skin(ctx.decal, onFloor(0, WALK_Y, 0), 16);
  const [us, vs] = [cuts(x0, x1, 1.4), cuts(z0, z1, 1.4)];
  top.sheet(us, vs, 0, (x, z, u, v) =>
    shade(
      walkColor(x, z, false),
      0.86 + 0.24 * blur(Math.round(u * 2) * 0.7, Math.round(v * 2) * 0.7, 62),
    ),
  );
  top.done();
  const side = (x: number, z: number, nx: number, nz: number, len: number) => {
    const s = new Skin(ctx.decal, onWall([x, 0, z], nx ? [0, 1] : [1, 0], [nx, nz]), 16);
    s.sheet(cuts(-len / 2, len / 2, 1.4), [0, WALK_Y], 0, (u) => {
      const [px, pz] = nx ? [x, z + u] : [x + u, z];
      const c = walkColor(px, pz, true);
      return blur(px / 3, pz / 3, 63) > 0.62 ? mix(c, [0.76, 0.75, 0.7], 0.6) : shade(c, 0.8);
    });
    s.done();
  };
  side(x0, cz, -1, 0, d);
  side(x1, cz, 1, 0, d);
  side(cx, z0, 0, -1, w);
  side(cx, z1, 0, 1, w);
  ctx.phys.still(cx, WALK_Y / 2, cz, w / 2, WALK_Y / 2, d / 2);
}

/** toglie da [from, to] gli intervalli dati: quello che resta, a pezzi */
function cut(from: number, to: number, gaps: [number, number][]) {
  const out: [number, number][] = [];
  let at = from;
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (b <= at || a >= to) continue;
    if (a > at) out.push([at, a]);
    at = Math.max(at, b);
  }
  if (at < to) out.push([at, to]);
  return out;
}

/** le strade, i marciapiedi, la piazza, i lampioni e gli alberi */
function buildStreets(ctx: BuildContext, rnd: () => number) {
  /** dove stanno gli alberi sparsi: chi arreda dopo li evita */
  const trees: [number, number][] = [];
  // le toppe hanno un generatore loro: lampioni e alberi restano dov'erano
  const worn = mulberry32(0x5a04);
  for (const r of NAVI_ROADS) {
    const hw = r.w / 2;
    const walk = r.walk ?? 1.8;
    // dove la incrocia un'altra strada il marciapiede si interrompe: sull'asfalto di quella per le strade lungo x
    // (che tengono gli angoli), anche sul suo marciapiede per quelle lungo z (se no gli angoli verrebbero doppi)
    const gaps = NAVI_ROADS.filter(
      (o) =>
        o.axis !== r.axis &&
        r.at >= o.from - 1 &&
        r.at <= o.to + 1 &&
        o.at >= r.from - 1 &&
        o.at <= r.to + 1,
    ).map((o): [number, number] => {
      const band = o.w / 2 + (r.axis === 'z' ? (o.walk ?? 1.8) : 0);
      return [o.at - band, o.at + band];
    });
    if (r.axis === 'x') {
      carriageway(ctx, r, worn);
      for (const [a, b] of cut(r.from, r.to, gaps))
        for (const sd of [-1, 1]) {
          const [z0, z1] = [r.at + sd * hw, r.at + sd * (hw + walk)].sort((p, q) => p - q) as [
            number,
            number,
          ];
          kerb(ctx, a, b, z0, z1);
        }
    } else {
      carriageway(ctx, r, worn);
      for (const [a, b] of cut(r.from, r.to, gaps))
        for (const sd of [-1, 1]) {
          const [x0, x1] = [r.at + sd * hw, r.at + sd * (hw + walk)].sort((p, q) => p - q) as [
            number,
            number,
          ];
          kerb(ctx, x0, x1, a, b);
        }
    }
    // i lampioni da una parte sola, uno ogni 24 m
    for (let s = r.from + 8, side = 1; s < r.to - 4; s += 24, side = -side) {
      const [x, z] = r.axis === 'x' ? [s, r.at + side * (hw + 1)] : [r.at + side * (hw + 1), s];
      // non in mezzo agli incroci
      if (
        NAVI_ROADS.some((o) => o !== r && Math.abs((o.axis === 'x' ? z : x) - o.at) < o.w / 2 + 3)
      )
        continue;
      const [dx, dz] = r.axis === 'x' ? [0, -side] : [-side, 0];
      stampAsset(ctx, 'lampione', x, WALK_Y, z, facing(dx, dz), {
        variant: rnd() < 0.15 ? 'rotto' : 'acceso',
      });
    }
  }
  // la piazza: lastre, alberi agli angoli, panchine, l'edicola e il telefono
  flat(ctx, SQUARE.x0, SQUARE.x1, SQUARE.z0, SQUARE.z1, PAVING);
  const mx = (SQUARE.x0 + SQUARE.x1) / 2,
    mz = (SQUARE.z0 + SQUARE.z1) / 2;
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    stampAsset(ctx, 'albero', mx + sx * 24, 0, mz + sz * 15, rnd() * 6, { variant: 'tiglio', rnd });
    stampAsset(ctx, 'panchina', mx + sx * 14, 0, mz + sz * 12, facing(0, -sz));
  }
  stampAsset(ctx, 'edicola', SQUARE.x0 + 11, 0, SQUARE.z0 + 3, facing(0, 1), { rnd });
  stampAsset(ctx, 'cabina-telefono', SQUARE.x1 - 3, 0, SQUARE.z0 + 4, facing(-1, 0), { rnd });
  stampAsset(ctx, 'fermata-filobus', mx, 0, SQUARE.z0 + 1.5, facing(0, -1), { rnd });
  // gli alberi sparsi sul prato fra le case e verso il lago
  for (let i = 0; i < 40; i++) {
    const x = TOWN.x0 + 22 + rnd() * (TOWN.x1 - TOWN.x0 - 30);
    const z = TOWN.z0 + 6 + rnd() * (TOWN.z1 - TOWN.z0 - 12);
    const busy =
      NAVI_ROADS.some((r) => Math.abs((r.axis === 'x' ? z : x) - r.at) < r.w / 2 + 4) ||
      NAVI_BUILDINGS.some(
        (b) => Math.abs(x - b.x) < b.w / 2 + 4 && Math.abs(z - b.z) < b.d / 2 + 4,
      ) ||
      PUBLIC.some((b) => Math.abs(x - b.x) < b.w / 2 + 4 && Math.abs(z - b.z) < b.d / 2 + 4) ||
      (x > SQUARE.x0 - 3 && x < SQUARE.x1 + 3 && z > SQUARE.z0 - 3 && z < SQUARE.z1 + 3) ||
      (x < 350 && z < QUAY.z1 + 8);
    if (busy) continue;
    stampAsset(ctx, 'albero', x, ctx.heightAt(x, z), z, rnd() * 6, { variant: 'a-caso', rnd });
    trees.push([x, z]);
  }
  return trees;
}

/**
 * Le strade della collina: strisce di asfalto e, più su, di terra battuta, che seguono il terreno. Strette e senza
 * marciapiede (docs/mappa/navi/README.md)
 */
function buildHillRoads(ctx: BuildContext) {
  const h = ctx.heightAt;
  const tarmac = (x: number, z: number) => shade(groundTone('asfalto', ASPHALT, x, z), 1.15);
  HILL_ROADS.forEach((r, k) => {
    // una sopra l'altra dove si incontrano, se no sfarfallano
    const lift = 0.03 + Math.min(k, 2) * 0.012;
    const n = Math.ceil(r.w);
    /** la fila di punti di traverso alla strada nel punto i */
    const across = (i: number) => {
      const p = r.pts[i]!,
        a = r.pts[Math.max(0, i - 1)]!,
        b = r.pts[Math.min(r.pts.length - 1, i + 1)]!;
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const [nx, nz] = [-(b.z - a.z) / l, (b.x - a.x) / l];
      return Array.from({ length: n + 1 }, (_, j) => {
        const t = (j / n - 0.5) * r.w;
        const [x, z] = [p.x + nx * t, p.z + nz * t];
        return [x, h(x, z) + lift, z] as const;
      });
    };
    // a pezzi da dieci punti: ognuno nel riquadro del suo posto
    for (let from = 0; from + 1 < r.pts.length; from += 10) {
      const to = Math.min(r.pts.length - 1, from + 10);
      const o = r.pts[from]!;
      const pos: number[] = [],
        nor: number[] = [],
        col: number[] = [],
        idx: number[] = [];
      for (let i = from; i <= to; i++) {
        // l'asfalto finisce sbriciolato: la terra prende il suo posto in sei metri
        const dirt = smooth((r.pts[i]!.s - r.dirtFrom) / 6);
        across(i).forEach(([x, y, z], j) => {
          pos.push(x - o.x, y, z - o.z);
          nor.push(0, 1, 0);
          // le due carreggiate consumate dalle ruote, più chiare; in mezzo e ai lati ci ricresce l'erba
          const t = Math.abs(j / n - 0.5) * r.w;
          const rut = Math.abs(t - 1) < 0.6 ? 1.12 : 0.95;
          const green = t < 0.4 ? 0.55 : smooth((t - 1.5) / (r.w / 2 - 1.4)) * 0.6;
          const soil = mix(
            shade(groundTone('terra', DIRT, x, z), rut),
            groundColor(x, z, 0, naviHigh(y)),
            green * (0.4 + 0.9 * blur(x / 3, z / 3, 64)),
          );
          col.push(...mix(tarmac(x, z), soil, dirt));
        });
      }
      for (let i = 0; i < to - from; i++)
        for (let j = 0; j < n; j++) {
          const a = i * (n + 1) + j,
            b = a + n + 1;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute(
        'uv',
        new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2),
      );
      g.setIndex(idx);
      ctx.decal.add(g, new THREE.Matrix4().setPosition(o.x, 0, o.z), new Float32Array(col));
      g.dispose();
    }
    if (r.dirtFrom < 10) return;
    // toppe e crepe come nelle strade in piano, fin dove c'è asfalto
    const taken: [number, number, number][] = [];
    const at = (s: number, t: number): [number, number] => {
      const i = Math.max(
        1,
        r.pts.findIndex((p) => p.s >= s),
      );
      const [a, b] = [r.pts[i - 1]!, r.pts[i]!];
      const l = b.s - a.s || 1;
      const [ux, uz] = [(b.x - a.x) / l, (b.z - a.z) / l];
      return [a.x + ux * (s - a.s) - uz * t, a.z + uz * (s - a.s) + ux * t];
    };
    wearLane(
      ctx.decal,
      {
        len: r.dirtFrom - 2,
        half: r.w / 2,
        at,
        clear: (s, m) => s - m > 3,
        room: (x, z, q) =>
          taken.every(([a, b, c]) => Math.hypot(a - x, b - z) > q + c) && !!taken.push([x, z, q]),
        tone: tarmac,
        open: true,
        ground: h,
      },
      { tar: lift + 0.006, patch: lift + 0.0115, stain: lift + 0.0235, crack: lift + 0.0275 },
      mulberry32(0x5a11 + k),
    );
  });
}
