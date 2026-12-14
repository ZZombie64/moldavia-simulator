import * as THREE from 'three';
import { MARKET, mulberry32 } from '@game/shared';
import { stampAsset } from '../../assets';
import { clayDecal, clayMaterial } from '../../render/clay';
import type { PointLight } from '../../render/lights';
import { balconyLook, type ApartmentInfo } from '../apartments/apartment';
import { buildGarage } from '../garage/interior';
import { POINTS, SPAWNS, toWorld } from '../garage/layout';
import { StaticBatch } from '../batch';
import { buildBuilding, openBalconies, type Stairwell } from './building';
import { FLOOR_H, movedContext, type BuildContext } from '../context';
import { buildCourtyard } from './courtyards';
import { buildMarket } from './market';
import type { Physics } from '../physics';
import { BLOCKS, HALF, roadNet, buildingLocal, entrances, layout, openTonight } from './plan';
import type { RoadNet } from './roads';
import { buildDressing, buildStreets } from './streets';
import { buildTerrain, createHeight } from './terrain';

// Un pezzo di Ciocana (~320 m) a fine estate: 2x2 isolati di blocchi a pannelli attorno ai cortili,
// viali d'asfalto con marciapiedi, lampioni al sodio, fili del filobus, garage in fila, giostre,
// alberi carichi di foglie, macchine parcheggiate. Quasi tutto è chiuso; sei palazzi
// hanno la scala percorribile e gli appartamenti, e ogni notte se ne aprono tre a caso (setNight). Generato da un seed: tutti vedono la stessa città.
// La pianta sta in plan.ts; qui si mette insieme tutto: building, streets, courtyards, base.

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
  /** davanti all'armadio dei vestiti, nel garage */
  wardrobePoint: THREE.Vector3;
  /** la testa di Filipp Rotonov, il cassiere dello Sputnik */
  marketPoint: THREE.Vector3;
  /** per la mappa: pianta di palazzi e garage, viali, chiosco */
  plan: {
    half: number;
    roads: RoadNet;
    /** il centro di ogni cortile */
    courts: { x: number; z: number }[];
    buildings: {
      /** numero interno, quello degli id degli appartamenti */
      bi: number;
      x: number;
      z: number;
      w: number;
      d: number;
      /** gradi, positivo = orario visto dall'alto (Building.yaw) */
      yaw: number;
      garage: boolean;
      /** il numero scritto sui muri (0 per i garage) */
      num: number;
      /** ha la scala vera: certe notti si apre */
      canOpen: boolean;
      /** stanotte si entra */
      open: boolean;
      base: boolean;
    }[];
    kiosk: THREE.Vector3;
    /** lo Sputnik, il minimarket */
    market: { x: number; z: number; w: number; d: number };
    /** banchi del mercato (centro e verso del venditore) */
    stalls: { x: number; z: number; yaw: number }[];
  };
  stairwells: Stairwell[];
  /** apre i palazzi della notte con questo seme e chiude gli altri; true se è cambiato qualcosa */
  setNight(seed: number): boolean;
  /** stanotte si entra nel palazzo con questo numero interno (bi)? */
  isOpen(bi: number): boolean;
  /** luci dentro i palazzi chiusi: spente */
  darkLights: Set<PointLight>;
  /** porta della base, fuori e dentro */
  baseDoor: { out: THREE.Vector3; in: THREE.Vector3 };
  /** true se il punto (x, z) cade dentro un palazzo o un garage */
  inBuilding(x: number, z: number): boolean;
  /** quota del terreno all'aperto */
  heightAt(x: number, z: number): number;
}

export function buildCity(seed: number, phys: Physics): City {
  const rnd = mulberry32(seed);
  const buildings = layout(rnd);
  // tutto quello che ha i muri: i palazzi e lo Sputnik (per il terreno piano e per chi ci passa)
  const footprints = [...buildings, MARKET];
  const heightAt = createHeight(footprints);
  const ctx: BuildContext = {
    clay: new StaticBatch(),
    glow: new StaticBatch(),
    decal: new StaticBatch(),
    phys,
    lights: [],
    heightAt,
  };
  // dentro i palazzi (scale, appartamenti, base): plastilina più ferma. Coi muri grandi che si
  // gonfiano di 4 cm tappeti, poster e carta da parati ci sfarfallavano dentro
  const inner: BuildContext = {
    clay: new StaticBatch(),
    glow: new StaticBatch(),
    decal: new StaticBatch(),
    phys,
    lights: ctx.lights,
    heightAt,
  };
  const apartments: ApartmentInfo[] = [];
  // il prato non si gonfia come i muri: bucherebbe i pavimenti del piano terra
  buildTerrain(ctx, inner.clay, heightAt, footprints);
  buildStreets(ctx, rnd);
  const stairwells: Stairwell[] = [];
  // i palazzi che si possono aprire stanno ognuno per conto suo, in due versioni: aperto (scala e
  // appartamenti) e chiuso (un blocco pieno col portone). setNight sceglie quale si vede
  const batches = () => ({
    clay: new StaticBatch(),
    glow: new StaticBatch(),
    decal: new StaticBatch(),
  });
  const wings = new Map<
    number,
    { inside: BuildContext; shut: BuildContext; door: ReturnType<Physics['box']> }
  >();
  // le versioni aperte e chiuse si tengono per numero interno (bi), non per posto nell'elenco
  buildings.forEach((b) => {
    if (b.open === undefined && b.yaw) {
      // girato: si costruisce dritto e centrato in zero, e il contesto lo mette al suo posto
      const turned = movedContext(ctx, b.x, b.z, (-b.yaw * Math.PI) / 180);
      const straight = { ...b, x: 0, z: 0, yaw: 0 };
      buildBuilding(turned.ctx, straight, b.bi, rnd, apartments, stairwells, turned.ctx);
      return turned.done();
    }
    if (b.open === undefined)
      return buildBuilding(ctx, b, b.bi, rnd, apartments, stairwells, inner);
    const inside: BuildContext = { ...batches(), phys, lights: [], heightAt };
    const shut: BuildContext = { ...batches(), phys, lights: [], heightAt };
    buildBuilding(ctx, b, b.bi, rnd, apartments, stairwells, inside);
    const H = b.floors * FLOOR_H + 0.4;
    const ex = b.x + entrances(b.w)[b.open]!;
    const front = b.z + b.d / 2;
    shut.clay.box(b.x, H / 2, b.z, b.w, H, b.d, b.color);
    stampAsset(shut, 'portone', ex, 0, front, -Math.PI / 2, { variant: 'luce-spenta' });
    for (const q of openBalconies(b, b.bi))
      stampAsset(shut, 'balcone-agibile', b.x + q.t, q.fl * FLOOR_H, front, -Math.PI / 2, {
        ...balconyLook(q.id),
        variant: 'chiuso',
      });
    wings.set(b.bi, { inside, shut, door: phys.box(ex, 1.15, front - 0.1, 0.65, 1.15, 0.14) });
    ctx.lights.push(...inside.lights);
  });
  BLOCKS.forEach((cx, i) =>
    BLOCKS.forEach((cz, j) => buildCourtyard(ctx, cx, cz, i * BLOCKS.length + j, rnd)),
  );

  buildGarage(inner);
  const market = buildMarket(ctx, inner);
  const inBuilding = (x: number, z: number) =>
    footprints.some((b) => {
      const [lx, lz] = buildingLocal(b, x, z);
      return Math.abs(lx) < b.w / 2 + 0.3 && Math.abs(lz) < b.d / 2 + 0.3;
    });
  const stalls = buildDressing(
    ctx,
    mulberry32(seed ^ 0x5eed),
    inBuilding,
    (x, z) =>
      // niente siepi davanti ai portoni dove si entra, né davanti allo Sputnik (la porta è a nord)
      stairwells.some((s) => Math.abs(x - s.x) < 3 && z > s.z && z < s.z + s.fz + 9) ||
      (Math.abs(x - MARKET.x) < MARKET.w / 2 + 1.5 &&
        z < MARKET.z &&
        z > MARKET.z - MARKET.d / 2 - 9),
  );

  // chiosco aperto tutta la notte all'incrocio
  stampAsset(ctx, 'chiosco', -11, 0, 11, -Math.PI / 2);

  const group = new THREE.Group();
  group.add(ctx.clay.build(clayMaterial({ vertexColors: true, amp: 0.03, freq: 1.2 })));
  // stessa deformazione dei muri: finestre e muri ondeggiano insieme e non si incrociano
  group.add(
    ctx.glow.build(clayMaterial({ vertexColors: true, unlit: true, amp: 0.03, freq: 1.2 })),
  );
  // fuori i muri e il prato si gonfiano fino a ~4 cm: asfalto, strisce e vialetti vengono avanti di 5
  group.add(ctx.decal.build(clayDecal({ vertexColors: true, amp: 0.03, freq: 1.2, pull: 0.05 })));
  const IN = { amp: 0.007, freq: 3 };
  const inMats = {
    clay: clayMaterial({ vertexColors: true, ...IN }),
    glow: clayMaterial({ vertexColors: true, unlit: true, ...IN }),
    decal: clayDecal({ vertexColors: true, ...IN }),
  };
  const indoor = (c: BuildContext) => {
    const g = new THREE.Group();
    g.add(c.clay.build(inMats.clay), c.glow.build(inMats.glow), c.decal.build(inMats.decal));
    group.add(g);
    return g;
  };
  indoor(inner);
  const built = new Map(
    [...wings].map(([i, w]) => [i, { ...w, open: indoor(w.inside), closed: indoor(w.shut) }]),
  );

  const planBuildings = buildings.map((b) => ({
    bi: b.bi,
    x: b.x,
    z: b.z,
    w: b.w,
    d: b.d,
    yaw: b.yaw ?? 0,
    garage: !!b.garage,
    num: b.num,
    canOpen: b.open !== undefined,
    open: false,
    base: !!b.base,
  }));
  const darkLights = new Set<PointLight>();
  let tonight = '';
  const setNight = (s: number) => {
    const open = openTonight(planBuildings, s);
    if (open.join() === tonight) return false;
    tonight = open.join();
    darkLights.clear();
    for (const [bi, w] of built) {
      const on = open.includes(bi);
      planBuildings.find((p) => p.bi === bi)!.open = on;
      w.open.visible = on;
      w.closed.visible = !on;
      w.door.setEnabled(!on);
      if (!on) w.inside.lights.forEach((l) => darkLights.add(l));
    }
    return true;
  };
  setNight(seed);

  // si parte nella base della banda, nel palazzo del cortile di partenza
  const start = buildings.find((b) => b.base)!;
  return {
    group,
    lights: ctx.lights,
    apartments,
    spawns: SPAWNS.map(([x, z]) => toWorld(x, 0, z)),
    spawnYaw: Math.PI,
    focus: new THREE.Vector3(start.x - 15, 6, start.z + start.d / 2),
    stashPoint: toWorld(...POINTS.stash),
    boardPoint: toWorld(...POINTS.board),
    shopPoint: toWorld(...POINTS.shop),
    boardCenter: toWorld(...POINTS.boardCenter),
    wardrobePoint: toWorld(...POINTS.wardrobe),
    marketPoint: market.cashier,
    plan: {
      half: HALF,
      roads: roadNet,
      courts: BLOCKS.flatMap((x) => BLOCKS.map((z) => ({ x, z }))),
      buildings: planBuildings,
      kiosk: new THREE.Vector3(-11, 0, 11),
      market: MARKET,
      stalls,
    },
    stairwells,
    setNight,
    isOpen: (bi) => !!planBuildings.find((p) => p.bi === bi)?.open,
    darkLights,
    baseDoor: {
      out: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 + 1.6),
      in: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 - 1.5),
    },
    inBuilding,
    heightAt,
  };
}
