import * as THREE from 'three';
import { mulberry32, GARAGE_LEVELS, type GarageLevel } from '@game/shared';
import { stampAsset } from '../../assets';
import { clayDecal, clayMaterial, clayShared } from '../../render/clay';
import type { PointLight } from '../../render/lights';
import type { Quality } from '../../render/quality';
import { balconyLook, type ApartmentInfo } from '../apartments/apartment';
import { buildGarages } from '../garage/interior';
import { OPEN_GARAGE } from '../garage/open';
import { SPAWNS, SPOT, setGaragePlan, toWorld } from '../garage/layout';
import { StaticBatch } from '../batch';
import { buildSmall } from './small';
import { buildVilla, type VillaInfo } from '../apartments/villa';
import { buildMarket } from './market';
import { buildStreetFurniture } from './arredo';
import { buildAngoli } from './angoli';
import { buildOutskirts } from './fuori';
import { buildClothesShop, clothesFlicker } from './clothesShop';
import { CLOTHES_ID, MARKET_ID } from '@game/shared';
import { backDoor, buildBuilding, openBalconies, type Stairwell } from './building';
import { FLOOR_H, movedContext, type BuildContext } from '../context';
import { buildYards } from './courtyards';
import { atWorkshop, buildWorkshop, onConcrete } from './ponchutov';
import { buildEst } from './quartiere-est';
import { buildOvest } from './quartiere-ovest';
import type { Physics } from '../physics';
import { KIOSK } from './places';
import {
  HALF,
  roadNet,
  buildingLocal,
  entrances,
  faces,
  layout,
  openTonight,
  type Building,
} from './plan';
import type { RoadNet } from './roads';
import { buildDressing, buildStreets } from './streets';
import { createTurf } from './prato';
import { underGallery } from './ballatoio';
import { buildTerrain, createHeight } from './terrain';
import { buildNavi, naviHigh } from '../navi/navi';
import { LAND, NAVI_OPEN, NAVI_VILLA_LOTS, withNavi } from '../navi/layout';

// Un pezzo di Ciocana (380 m) a fine estate: palazzi a pannelli, torri, negozi, casette col giardino, un
// mercato, il fosso con gli orti, strade storte e stradine fra i cortili. Quasi tutto è chiuso; sei palazzi
// hanno la scala percorribile e gli appartamenti, e ogni notte se ne aprono tre a caso (setNight).
// Generato da un seme: tutti vedono la stessa città. La pianta sta in pianta.json (la legge plan.ts); qui
// si mette insieme tutto: terreno, strade, palazzi, cortili, base.

export interface City {
  group: THREE.Group;
  lights: PointLight[];
  apartments: ApartmentInfo[];
  /** le villette (le casette aperte, sempre): finestrella, botola, televisore, cane */
  villas: VillaInfo[];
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
  /** Filipp Rotonov, il cassiere dello Sputnik: lì si guarda per comprare */
  marketPoint: THREE.Vector3;
  /** Franciscu Conturv, il commesso del negozio di vestiti: lì si guarda per comprare */
  clothesPoint: THREE.Vector3;
  /** per la mappa: pianta di palazzi e garage, viali, chiosco */
  plan: {
    half: number;
    roads: RoadNet;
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
      /** negozio, edificio speciale o casetta; e come si chiama, se ha un nome */
      small?: Building['small'];
      name?: string;
      /** il numero scritto sui muri (0 per i garage) */
      num: number;
      /** ha la scala vera: certe notti si apre */
      canOpen: boolean;
      /** stanotte si entra */
      open: boolean;
      base: boolean;
    }[];
    kiosk: THREE.Vector3;
  };
  stairwells: Stairwell[];
  /** apre i palazzi della notte con questo seme e chiude gli altri; true se è cambiato qualcosa */
  setNight(seed: number): boolean;
  /** stanotte si entra nel palazzo con questo numero interno (bi)? */
  isOpen(bi: number): boolean;
  /** lo Sputnik aperto (di giorno: Filipp, luci accese) o chiuso a chiave (di notte) */
  setMarketOpen(open: boolean): void;
  /** quale dei tre garage della banda si vede; true se è cambiato */
  setGarage(level: GarageLevel): boolean;
  /** i negozi sono aperti adesso (per i commessi, npc/life.ts) */
  marketOpen(): boolean;
  /** l'orologio del server (ms), per le cose che lampeggiano uguali per tutti (life.now) */
  setClock(now: () => number): void;
  /** a ogni fotogramma: cosa si disegna, da dove si guarda e fin dove si vede */
  see(at: THREE.Vector3, view: number, q: Quality): void;
  /** luci dentro i palazzi chiusi: spente */
  darkLights: Set<PointLight>;
  /** porta della base, fuori e dentro */
  baseDoor: { out: THREE.Vector3; in: THREE.Vector3 };
  /** true se il punto (x, z) cade dentro un palazzo o un garage */
  inBuilding(x: number, z: number): boolean;
  /** quota del terreno all'aperto */
  heightAt(x: number, z: number): number;
}

/** lato dei riquadri della città (m): con 64 ogni mappa d'ombra si portava dietro mezzo quartiere */
const OUT = 48;

export function buildCity(seed: number, phys: Physics): City {
  const rnd = mulberry32(seed);
  const buildings = layout();
  // il terreno del quartiere e, fuori, quello del lago e di Navi (world/navi/)
  const heightAt = withNavi(createHeight(buildings));
  const ctx: BuildContext = {
    clay: new StaticBatch(OUT),
    glow: new StaticBatch(OUT),
    decal: new StaticBatch(OUT),
    // riquadri piccoli: si spengono un pezzo di strada alla volta, non mezzo quartiere
    detail: new StaticBatch(24),
    wall: new StaticBatch(OUT),
    skin: new StaticBatch(OUT),
    phys,
    lights: [],
    heightAt,
  };
  // dentro i palazzi (scale, appartamenti, base): plastilina più ferma. Coi muri grandi che si
  // gonfiano di 4 cm tappeti, poster e carta da parati ci sfarfallavano dentro
  const inner: BuildContext = {
    clay: new StaticBatch(OUT),
    glow: new StaticBatch(OUT),
    decal: new StaticBatch(OUT),
    phys,
    lights: ctx.lights,
    heightAt,
  };
  const apartments: ApartmentInfo[] = [];
  const villas: VillaInfo[] = [];
  // il prato non si gonfia come i muri: bucherebbe i pavimenti del piano terra
  buildTerrain(ctx, inner.clay, heightAt, buildings);
  buildStreets(ctx);
  const stairwells: Stairwell[] = [];
  // i palazzi che si possono aprire stanno ognuno per conto suo, in due versioni: aperto (scala e
  // appartamenti) e chiuso (un blocco pieno col portone). setNight sceglie quale si vede
  const batches = (size = 32, tall?: number) => ({
    clay: new StaticBatch(size, tall),
    glow: new StaticBatch(size, tall),
    decal: new StaticBatch(size, tall),
  });
  const wings = new Map<
    number,
    { inside: BuildContext; shut: BuildContext; doors: ReturnType<Physics['box']>[] }
  >();
  let marketPoint: THREE.Vector3 | null = null;
  // lo Sputnik aperto (di giorno) e chiuso (di notte): setMarketOpen sceglie quale si vede
  const shopDay: BuildContext = { ...batches(), phys, lights: [], heightAt };
  const shopNight: BuildContext = { ...batches(), phys, lights: [], heightAt };
  // l'arredo di strada nuovo (arredo.ts): le edicole aperte e chiuse vanno con lo Sputnik
  const street = buildStreetFurniture(ctx, shopDay, shopNight);
  let clothesPoint: THREE.Vector3 | null = null;
  let clothesLight: PointLight | null = null;
  /** il neon guasto del negozio di vestiti, per conto suo: sfarfalla (clothesFlicker) */
  const faulty: BuildContext = { ...batches(), phys, lights: shopDay.lights, heightAt };
  /** le porte dei negozi dove si entra (Sputnik, vestiti): chiuse di notte */
  const shopDoors: ReturnType<Physics['box']>[] = [];
  // le versioni aperte e chiuse si tengono per numero interno (bi), non per posto nell'elenco
  buildings.forEach((b) => {
    // lo Sputnik è l'unico negozio dove si entra: guscio, bancone e cassiere suoi
    if (b.id === MARKET_ID) {
      const m = buildMarket(ctx, inner, shopDay, shopNight);
      marketPoint = m.cashier;
      shopDoors.push(m.door);
      return;
    }
    // il negozio di vestiti, come lo Sputnik: guscio, bancone e commesso suoi
    if (b.id === CLOTHES_ID) {
      const m = buildClothesShop(ctx, inner, shopDay, shopNight, faulty);
      clothesPoint = m.clerk;
      clothesLight = m.faulty;
      shopDoors.push(m.door);
      return;
    }
    // le casette sono le villette: aperte, con la famiglia dentro (world/apartments/villa.ts)
    if (b.small === 'casetta') return buildVilla(ctx, inner, b, apartments, villas);
    if (b.small) return buildSmall(ctx, b, rnd);
    if (b.open === undefined && b.yaw) {
      // girato: si costruisce dritto e centrato in zero, e il contesto lo mette al suo posto
      const turned = movedContext(ctx, b.x, b.z, (-b.yaw * Math.PI) / 180);
      const straight = { ...b, x: 0, z: 0, yaw: 0 };
      buildBuilding(turned.ctx, straight, b.bi, rnd, apartments, stairwells, turned.ctx);
      return turned.done();
    }
    if (b.open === undefined)
      return buildBuilding(ctx, b, b.bi, rnd, apartments, stairwells, inner);
    buildOpen(b, b.open, rnd);
  });
  /** un palazzo dove si entra: la versione aperta, con scala e case, e quella chiusa, che è anche quella da lontano */
  function buildOpen(b: Building, door: number, rnd: () => number) {
    // dentro si taglia per piano e per casa: tutti i piani insieme erano 390.000 triangoli in una mesh sola, ridisegnata
    // per ogni faccia d'ombra di ogni lampadina
    const inside: BuildContext = { ...batches(12, FLOOR_H), phys, lights: [], heightAt };
    const shut: BuildContext = { ...batches(), phys, lights: [], heightAt };
    buildBuilding(ctx, b, b.bi, rnd, apartments, stairwells, inside);
    const H = b.floors * FLOOR_H + 0.4;
    const ex = b.x + entrances(b.w)[door]!;
    const front = b.z + b.d / 2;
    shut.clay.box(b.x, H / 2, b.z, b.w, H, b.d, b.color);
    stampAsset(shut, 'portone', ex, 0, front, -Math.PI / 2, { variant: 'luce-spenta' });
    for (const q of openBalconies(b, b.bi))
      stampAsset(shut, 'balcone-agibile', b.x + q.t, q.fl * FLOOR_H, front, -Math.PI / 2, {
        ...balconyLook(q.id),
        variant: 'chiuso',
      });
    const shutDoors = [phys.box(ex, 1.15, front - 0.1, 0.65, 1.15, 0.14)];
    // la scala passante ha anche la porta sul retro
    const back = backDoor(b);
    if (back) {
      stampAsset(shut, 'uscita-retro', back.x, 0, back.z, Math.PI / 2, { variant: 'chiusa' });
      shutDoors.push(phys.box(back.x, 1.1, back.z + 0.12, 0.6, 1.1, 0.12));
    }
    wings.set(b.bi, { inside, shut, doors: shutDoors });
    if (b.stair === 'portuali')
      for (let k = 1; k < b.floors; k++)
        stampAsset(shut, 'portellone-carico', ex, k * FLOOR_H, front, -Math.PI / 2, {
          variant: 'chiuso',
        });
    ctx.lights.push(...inside.lights);
  }
  // i tre garage della banda, uno acceso per volta (setGarage): urti e luci loro
  const garages = GARAGE_LEVELS.map((level) => {
    const solids: ReturnType<Physics['box']>[] = [];
    const box: Physics['box'] = (...a) => {
      const c = phys.box(...a);
      solids.push(c);
      return c;
    };
    const own: BuildContext = {
      ...batches(),
      phys: { ...phys, box, still: (...a) => void box(...a) },
      lights: [],
      heightAt,
    };
    return { level, solids, own };
  });
  buildGarages((level) => garages[level - 1]!.own);
  /** le villette sulla collina di Navi (world/navi/layout.ts): fuori dalla pianta del quartiere */
  const solid = [...buildings, ...NAVI_VILLA_LOTS, ...NAVI_OPEN];
  const inBuilding = (x: number, z: number) =>
    solid.some((b) => {
      const [lx, lz] = buildingLocal(b, x, z);
      return Math.abs(lx) < b.w / 2 + 0.3 && Math.abs(lz) < b.d / 2 + 0.3;
    });
  buildYards(ctx, buildings, inBuilding, rnd);
  buildWorkshop(inner);
  // semi loro: il resto della città non si sposta
  buildOvest(ctx, mulberry32(seed ^ 0x0e57));
  buildEst(ctx, mulberry32(seed ^ 0xe57));
  // gli angoli che erano solo prato, e la terra oltre il limite
  buildAngoli(ctx, mulberry32(seed ^ 0xa901));
  buildOutskirts(ctx, inner.clay, mulberry32(seed ^ 0xf0a1));
  // davanti ai negozi, agli edifici speciali e a ogni portone niente siepi
  const doorways = buildings.flatMap((b) => {
    if (b.garage) return [];
    const f = faces(b).find((q) => q.side === b.side)!;
    const a = ((b.yaw ?? 0) * Math.PI) / 180;
    const doors = b.small ? [0] : entrances(f.len);
    return doors.map((t) => {
      const lx = f.nx ? (f.nx * b.w) / 2 : t,
        lz = f.nx ? t : (f.nz * b.d) / 2;
      const turn = (x: number, z: number) => [
        x * Math.cos(a) - z * Math.sin(a),
        x * Math.sin(a) + z * Math.cos(a),
      ];
      const [x, z] = turn(lx, lz);
      const [nx, nz] = turn(f.nx, f.nz);
      return { x: b.x + x!, z: b.z + z!, nx: nx!, nz: nz!, half: b.small ? f.len / 2 : 2.5 };
    });
  });
  // la porta sul retro delle scale passanti: libera anche lei
  for (const b of buildings) {
    const back = backDoor(b);
    if (back) doorways.push({ ...back, nx: 0, nz: -1, half: 2.5 });
  }
  // il garage aperto del vicino: davanti al suo portone niente siepi (world/garage/open.ts)
  const og = buildings.find((b) => b.id === OPEN_GARAGE.building);
  if (og) {
    const f = faces(og).find((q) => q.side === og.side)!;
    const t = OPEN_GARAGE.t;
    doorways.push({
      x: og.x + (f.nx ? (f.nx * og.w) / 2 : t),
      z: og.z + (f.nx ? t : (f.nz * og.d) / 2),
      nx: f.nx,
      nz: f.nz,
      half: 2.5,
    });
    // di notte il garage di Prigozhin è chiuso: saracinesca giù e un muro nel portone, come lo Sputnik
    const dx = og.x + (f.nx ? (f.nx * og.w) / 2 : t);
    const dz = og.z + (f.nx ? t : (f.nz * og.d) / 2);
    stampAsset(shopNight, 'serranda-garage', dx, 0, dz, Math.atan2(-f.nz, f.nx));
    const cx = dx - f.nx * 0.15,
      cz = dz - f.nz * 0.15;
    shopDoors.push(phys.box(cx, 1.15, cz, f.nx ? 0.06 : 1.6, 1.15, f.nx ? 1.6 : 0.06));
  }
  // Navi oltre il lago, col suo generatore: il quartiere resta com'era
  const naviGrows = buildNavi(ctx, inner.clay, mulberry32(seed ^ 0x4a71));
  for (const b of NAVI_VILLA_LOTS) buildVilla(ctx, inner, b, apartments, villas);
  // le case dei portuali, sempre aperte, col generatore loro
  for (const b of NAVI_OPEN) buildOpen(b, b.open!, mulberry32(0xd0c5 + b.bi));
  const grows = buildDressing(
    ctx,
    mulberry32(seed ^ 0x5eed),
    inBuilding,
    (x, z) =>
      atWorkshop(x, z, 1) ||
      doorways.some((d) => {
        const out = (x - d.x) * d.nx + (z - d.z) * d.nz;
        const side = Math.abs((z - d.z) * d.nx - (x - d.x) * d.nz);
        return out > -1 && out < 14 && side < d.half;
      }),
  );

  const group = new THREE.Group();
  const outside = clayMaterial({ vertexColors: true, amp: 0.03, freq: 1.2 });
  group.add(ctx.clay.build(outside));
  const details = ctx.detail!.build(outside);
  // stessa deformazione dei muri: finestre e muri ondeggiano insieme e non si incrociano
  const lit = ctx.glow.build(
    clayMaterial({ vertexColors: true, unlit: true, amp: 0.03, freq: 1.2 }),
  );
  group.add(lit);
  // il giallo dei semafori: di giorno acceso fisso, di notte lampeggia piano (si accende e si spegne).
  // Lo decide l'orologio del server (setClock), uguale per tutti senza messaggi
  const blink = street.blink.build(
    clayMaterial({ vertexColors: true, unlit: true, amp: 0.03, freq: 1.2 }),
  );
  blink.updateMatrixWorld = function (force?: boolean) {
    const on = marketOpen || clock() % 1600 < 800;
    for (const c of this.children) c.visible = on;
    THREE.Group.prototype.updateMatrixWorld.call(this, force);
  };
  group.add(blink);
  // fuori i muri e il prato si gonfiano fino a ~4 cm: asfalto, strisce e vialetti vengono avanti di 5
  const flats = ctx.decal.build(
    clayDecal({ vertexColors: true, amp: 0.03, freq: 1.2, pull: 0.05 }),
  );
  group.add(flats);
  /** quello che non fa ombra (luci e strati sottili): nei giri delle mappe d'ombra non si disegna */
  const shadeless: THREE.Object3D[] = [lit, flats, blink];
  const IN = { amp: 0.007, freq: 3 };
  group.add(ctx.wall!.build(clayMaterial({ vertexColors: true, ...IN })));
  // la crosta delle facciate è piana e un centimetro davanti ai muri fermi: basta tirarla avanti di 3, sotto agli altri
  // strati (che vengono avanti di 5)
  const crust = ctx.skin!.build(clayDecal({ vertexColors: true, pull: 0.03 }));
  group.add(crust);
  shadeless.push(crust);
  const outer = [...group.children].filter((g) => g !== blink).flatMap((g) => g.children);
  group.add(details);
  const inMats = {
    clay: clayMaterial({ vertexColors: true, ...IN }),
    glow: clayMaterial({ vertexColors: true, unlit: true, ...IN }),
    decal: clayDecal({ vertexColors: true, ...IN }),
  };
  const indoor = (c: BuildContext) => {
    const g = new THREE.Group();
    const [glow, decal] = [c.glow.build(inMats.glow), c.decal.build(inMats.decal)];
    g.add(c.clay.build(inMats.clay), glow, decal);
    shadeless.push(glow, decal);
    group.add(g);
    return g;
  };
  // le luci dei negozi dove si entra: quelle di giorno e la lampadina della porta di notte (setMarketOpen)
  ctx.lights.push(...shopDay.lights, ...shopNight.lights, ...garages.flatMap((g) => g.own.lights));
  const halls = garages.map((g) => ({ ...g, group: indoor(g.own) }));
  // qui ci sono anche i muri delle villette: si vedono da lontano quanto i palazzi
  outer.push(...indoor(inner).children.flatMap((g) => g.children));
  const shopOpen = indoor(shopDay);
  const shopShut = indoor(shopNight);
  const faultyTube = indoor(faulty);
  const faultyLight = clothesLight!;
  const faultyCol = faultyLight.col.clone();
  let marketOpen = true;
  let clock = () => Date.now();
  const setMarketOpen = (open: boolean) => {
    marketOpen = open;
    shopOpen.visible = open;
    shopShut.visible = !open;
    for (const d of shopDoors) d.setEnabled(!open);
    for (const l of (open ? shopDay : shopNight).lights) darkLights.delete(l);
    for (const l of (open ? shopNight : shopDay).lights) darkLights.add(l);
  };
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
    small: b.small,
    name: b.name,
    num: b.num,
    canOpen: b.open !== undefined,
    open: false,
    base: !!b.base,
  }));
  const naviOpen = NAVI_OPEN.map((b) => ({ ...b, open: true }));
  const darkLights = new Set<PointLight>();
  let tonight = '';
  const setNight = (s: number) => {
    const open = openTonight(planBuildings, s);
    if (open.join() === tonight) return false;
    tonight = open.join();
    darkLights.clear();
    (marketOpen ? shopNight : shopDay).lights.forEach((l) => darkLights.add(l));
    for (const [bi, w] of built) {
      const plan = planBuildings.find((p) => p.bi === bi);
      const on = !plan || open.includes(bi); // chi non è nella pianta è a Navi: sempre aperto
      if (plan) plan.open = on;
      for (const d of w.doors) d.setEnabled(!on);
      if (!on) w.inside.lights.forEach((l) => darkLights.add(l));
    }
    lightHalls();
    return true;
  };
  let hall: GarageLevel = 1;
  const lightHalls = () => {
    for (const h of halls)
      for (const l of h.own.lights)
        if (h.level === hall) darkLights.delete(l);
        else darkLights.add(l);
  };
  const setGarage = (level: GarageLevel) => {
    hall = level;
    for (const h of halls) {
      h.group.visible = h.level === level;
      for (const c of h.solids) c.setEnabled(h.level === level);
    }
    lightHalls();
    return setGaragePlan(level);
  };
  setNight(seed);
  setMarketOpen(true);
  setGarage(1);
  // la città sta ferma: le sue mille mesh si mettono a posto una volta, non a ogni fotogramma
  group.updateMatrixWorld(true);
  group.updateMatrixWorld = (force?: boolean) => {
    blink.updateMatrixWorld(force);
    // Three.js passa di qui prima di ogni disegno, anche delle mappe d'ombra (render/shadows.ts)
    const seen = clayShared.uPass.value < 0.5;
    for (const o of shadeless) o.visible = seen;
    const on = clothesFlicker(clock());
    faultyTube.visible = marketOpen && on;
    faultyLight.col.copy(faultyCol).multiplyScalar(on ? 1 : 0.12);
  };

  /** ogni riquadro con la sua sfera: quelli troppo lontani non si disegnano (see) */
  const spheres = (list: THREE.Object3D[]) =>
    (list as THREE.Mesh[]).map((mesh) => ({ mesh, s: mesh.geometry.boundingSphere! }));
  const turf = createTurf({
    phys,
    heightAt,
    grows: (x, z) =>
      x > HALF ? naviGrows(x, z) : grows(x, z) && !onConcrete(x, z) && !underGallery(x, z),
    high: (x, y) => (x > HALF ? naviHigh(y) : Math.max(0, Math.min(1, y / 2.5))),
    villas: [...buildings, ...NAVI_VILLA_LOTS].filter((b) => b.small === 'casetta'),
    bounds: { x0: -HALF, x1: LAND.x1, z0: LAND.z0, z1: LAND.z1 },
  });
  group.add(turf.mesh);
  const far = { outer: spheres(outer), details: spheres(details.children) };

  // si parte nella base della banda, nel palazzo del cortile di partenza
  const start = buildings.find((b) => b.base)!;
  return {
    group,
    lights: ctx.lights,
    apartments,
    villas,
    spawns: SPAWNS.map(([x, z]) => toWorld(x, 0, z)),
    spawnYaw: Math.PI,
    focus: new THREE.Vector3(start.x - 15, 6, start.z + start.d / 2),
    stashPoint: SPOT.stash,
    boardPoint: SPOT.board,
    shopPoint: SPOT.shop,
    boardCenter: SPOT.boardCenter,
    wardrobePoint: SPOT.wardrobe,
    marketPoint: marketPoint!,
    clothesPoint: clothesPoint!,
    plan: {
      half: HALF,
      roads: roadNet,
      buildings: planBuildings,
      kiosk: new THREE.Vector3(KIOSK[0], 0, KIOSK[1]),
    },
    stairwells,
    setNight,
    setMarketOpen,
    setGarage,
    marketOpen: () => marketOpen,
    see(at, view, q) {
      turf.see(at, q.grass);
      for (const { mesh, s } of far.outer) mesh.visible = at.distanceTo(s.center) - s.radius < view;
      // scale e appartamenti solo da vicino: da lontano basta la versione chiusa, un blocco pieno col portone
      for (const b of [...planBuildings, ...naviOpen]) {
        const w = built.get(b.bi);
        if (!w) continue;
        const near = Math.hypot(at.x - b.x, at.z - b.z) - Math.max(b.w, b.d) / 2 < q.inside;
        w.open.visible = b.open && near;
        w.closed.visible = !w.open.visible;
      }
      // dal centro: i dettagli stanno in riquadri piccoli
      for (const { mesh, s } of far.details) mesh.visible = at.distanceTo(s.center) < q.detail;
    },
    setClock: (now) => {
      clock = now;
    },
    // le villette sono sempre aperte, e le case dei portuali di Navi
    isOpen: (bi) => {
      const p = planBuildings.find((q) => q.bi === bi);
      return (
        !!p?.open ||
        p?.small === 'casetta' ||
        [...NAVI_VILLA_LOTS, ...NAVI_OPEN].some((b) => b.bi === bi)
      );
    },
    darkLights,
    baseDoor: {
      out: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 + 1.6),
      in: new THREE.Vector3(start.x + start.base!.door, 0, start.z + start.d / 2 - 1.5),
    },
    inBuilding,
    heightAt,
  };
}
