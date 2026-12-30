import * as THREE from 'three';
import {
  CITY_SEED,
  DRAWER_FURNITURE,
  hashSeed,
  mulberry32,
  rollApartment,
  SECRET_KINDS,
  type LockLevel,
  type RoomKind,
  type SecretKind,
} from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import {
  BALCONY,
  balconyOf,
  planOf,
  type Face,
  type Mark,
  type P2,
  type SpotKind,
} from './apartmentPlans';
import { doorsOf, footprint, furnishMore, routeSamples, type Taken } from './furnish';
import { FLOOR_H, PALETTE, addLight, type BuildContext } from '../context';
import type { StaticBatch } from '../batch';
import { shade } from '../grime';
import { finishRooms } from './stanze';
import { themesOf } from './temi';

export type { SpotKind } from './apartmentPlans';

const DRAWERS = new Set<string>(DRAWER_FURNITURE);

// Appartamento di un blocco a pannelli, dietro una porta del pianerottolo.
// Coordinate locali: u = distanza dal muro della scala (0..APT_W), v = z locale del palazzo
// (-fz..fz, +v verso il cortile). La porta d'ingresso sta a u=0, v ∈ [DOOR_V0, DOOR_V1].
// Muri interni, mobili, trappole e giro degli abitanti vengono dalla pianta (apartmentPlans.ts).

export const APT_W = 7;
export const DOOR_V0 = 4.55;
export const DOOR_V1 = 5.45;
export const DOOR_H = 2.05;
const WALL = 0.25;
const SLAB = 0.25;
/** larghezza e altezza delle porte interne */
const GAP = 0.9;
const GAP_H = 2.05;

export interface LootSpot {
  pos: THREE.Vector3;
  kind: SpotKind;
  /** rotazione attorno a Y del modellino nel suo posto */
  yaw: number;
  /** in che stanza sta (la roba va solo nelle stanze sue: ITEM_ROOMS in shared/items.ts) */
  room: RoomKind;
}

export interface ApartmentInfo {
  id: string;
  lock: LockLevel;
  /** cardine della porta, alla base */
  hinge: THREE.Vector3;
  /** +1: l'appartamento sta verso +x dalla scala, -1 verso -x */
  side: number;
  /** le villette sono girate: di quanto gira la porta (cardine e anta) attorno a y; negli appartamenti 0 */
  doorYaw?: number;
  /** le villette: dove dorme ognuno della famiglia, per posto (slot in shared/items.ts) */
  beds?: AptPoint[];
  /** le villette, la notte della festa: dove stanno le buste del regalo (sul tavolo dei padrini, fuori) */
  partySpots?: AptPoint[];
  /** centro della porta, per l'interazione */
  doorCenter: THREE.Vector3;
  spots: LootSpot[];
  /** rettangolo interno nel mondo (per sapere se uno è dentro) */
  bounds: THREE.Box3;
  /** nome della pianta (per le prove) */
  plan: string;
  /** punti per abitanti e trappole: dove sta il mobile o la cosa, e com'è girata */
  marks: Record<AptMark, AptPoint>;
  /** dove stanno cassaforte, baule, vetrina e tubi (se stanotte ci sono) */
  secrets: Record<SecretKind, AptPoint>;
  /**
   * i mobili da frugare (comodino, scrivania, valigia…): non sono cotti nella casa ma disegnati a parte
   * (items/drawers.ts), chiusi o aperti; qui dove stanno e con che colori. Il collisore invece è cotto
   */
  drawers: { id: string; pos: THREE.Vector3; yaw: number; opts: AssetOpts }[];
  /** l'acquario, se c'è: anche lui disegnato a parte (items/aquariums.ts), intero o spaccato */
  aquarium: { pos: THREE.Vector3; yaw: number; opts: AssetOpts } | null;
  /** le culle: anche loro disegnate a parte (items/cribs.ts), perché i bambini dentro si prendono */
  cribs: { pos: THREE.Vector3; yaw: number; opts: AssetOpts }[];
  /** un angolo libero contro un muro, per il trespolo del pappagallo (se c'è): il davanti è +x */
  perch?: AptPoint | null;
  /** aperture delle porte interne (barattoli e bottiglie stanno lì): yaw è il verso in cui si passa */
  doors: AptPoint[];
  /** le villette: dove sta la roba del cortile (yard in shared/items.ts), davanti al capanno */
  yardSpots?: AptPoint[];
  /** punti fitti lungo il giro, dall'ingresso in poi: lì in mezzo si mettono le trappole */
  path: THREE.Vector3[];
  /** giro per le stanze: lo fa chi non dorme, e lo segue la milizia quando entra */
  route: THREE.Vector3[];
  /** il giro si chiude ad anello */
  loop: boolean;
  /** armadio in cui nascondersi: gli occhi dentro, dove si esce, dove guarda */
  hide: { eye: THREE.Vector3; out: THREE.Vector3; yaw: number };
  /**
   * le villette: il cane (la trappola «cane», su marks.dog) sta fuori, alla catena. `at` è il paletto, `r` la catena,
   * `roam` dove va a girare quando nessuno lo disturba, `keep` riporta un punto dentro il suo cerchio (e a terra)
   */
  chain?: { at: THREE.Vector3; r: number; roam: THREE.Vector3; keep(p: THREE.Vector3): void };
  /** lampade accese al soffitto: lì sotto ti si vede come con la torcia */
  lamps: THREE.Vector3[];
  /** centro del balcone, se ci si può uscire */
  balcony: THREE.Vector3 | null;
  /** muri e mobili in coordinate della casa (per il controllo delle piante) */
  furniture: Taken[];
  /** lì per terra c'è un tappeto (col bordo): le trappole ci finirebbero sotto */
  onRug(x: number, z: number): boolean;
  /** stanze, per sapere se fra due punti c'è di mezzo un muro */
  roomAt(x: number, z: number, y?: number): number;
  /** le case su due piani (la villetta con la soffitta): dove si poggiano i piedi, e la scala */
  levels?: {
    /** la quota del pavimento sotto un punto, sul piano dove sta y (sulla scala, quella del gradino) */
    floorAt(x: number, z: number, y: number): number;
    onStairs(p: THREE.Vector3): boolean;
    /** su quale rampa sta un punto della scala (o del piede e della cima): da una all'altra non si va dritti */
    flight(p: THREE.Vector3): number;
  };
}
export interface AptPoint {
  pos: THREE.Vector3;
  yaw: number;
}

/** letto e divano (chi dorme), appena dentro la porta, cuccia del cane, mina, tagliola, telefono al muro */
export type AptMark = 'bed' | 'sofa' | 'entry' | 'dog' | 'mine' | 'snare' | 'phone';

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
  /**
   * niente balcone (il palazzo col ballatoio): il ballatoio passa davanti alla facciata, e da una portafinestra
   * spalancata si entrerebbe senza scassinare
   */
  noBalcony?: boolean;
}

/** stipiti e telai: la vernice a olio che c'era, sempre chiara perché le porte si vedano al buio */
const TRIMS: RGB[] = [
  [0.68, 0.64, 0.53],
  [0.62, 0.62, 0.56],
  [0.66, 0.56, 0.4],
  [0.52, 0.58, 0.58],
];
/** quello che si vede nelle fessure del pavimento e nel taglio dei tramezzi */
const GAP_DARK: RGB = [0.13, 0.1, 0.075];
const PLASTER: RGB = [0.5, 0.46, 0.38];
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

/** lo stesso balcone, visto col palazzo aperto e col palazzo chiuso */
export const balconyLook = (id: string): AssetOpts => ({
  rnd: mulberry32(hashSeed(CITY_SEED, id + '/ringhiera')),
});

export function buildApartment(ctx: BuildContext, f: AptFrame): ApartmentInfo {
  const rnd = mulberry32(hashSeed(CITY_SEED, f.id));
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  const { side, y, fz } = f;
  const taken: Taken[] = [];
  const rugs: Taken[] = [];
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
    /** i muri di dentro si disegnano 2 cm più magri per parte in questo verso: davanti c'è il foglio di stanze.ts */
    thin: '' | 'u' | 'v' | 'uv' = '',
  ) => {
    const xa = X(u0),
      xb = X(u1);
    const at = [(xa + xb) / 2, y + (y0 + y1) / 2, Z((v0 + v1) / 2)] as const;
    const [sx, sy, sz] = [Math.abs(xb - xa), y1 - y0, v1 - v0];
    if (isSolid) {
      ctx.phys.still(...at, sx / 2, sy / 2, sz / 2);
      taken.push({ u0, u1, v0, v1, y0, y1, wall: true });
      const [du, dv] = [thin.includes('u') ? 0.04 : 0, thin.includes('v') ? 0.04 : 0];
      ctx.clay.box(...at, sx - du, sy, sz - dv, color);
    } else ctx.clay.box(...at, sx, sy, sz, color);
  };

  const CEIL = FLOOR_H - SLAB;
  const I0 = WALL,
    I1 = APT_W - WALL; // interno lungo u
  const V0 = -fz + WALL,
    V1 = fz - WALL;
  // qui si sceglievano carta e pavimento (ora stanze.ts): i tre numeri si tirano lo stesso, se no cambiano i mobili
  rnd();
  rnd();
  rnd();
  const TRIM = TRIMS[hashSeed(CITY_SEED, f.id + '/stipiti') % TRIMS.length]!;

  // ---- guscio: solaio, muri esterni, muro della scala con la porta ----
  const isTop = f.top - (y + FLOOR_H) < 1;
  box(0, APT_W, CEIL, isTop ? f.top - y : FLOOR_H, -fz, fz, f.outer, true);
  box(APT_W - WALL, APT_W, 0, CEIL, -fz, fz, f.outer, true);
  box(0, APT_W - WALL, 0, CEIL, -fz, V0, f.outer, true);
  // la facciata: intera, o con la portafinestra del balcone
  const bu = f.noBalcony ? null : balconyOf(f.id);
  const facade: (readonly [number, number, number])[] =
    bu === null
      ? [[0, APT_W - WALL, 0]]
      : [
          [0, bu - BALCONY.door, 0],
          [bu - BALCONY.door, bu + BALCONY.door, GAP_H],
          [bu + BALCONY.door, APT_W - WALL, 0],
        ];
  for (const [u0, u1, y0] of facade) box(u0, u1, y0, CEIL, V1, fz, f.outer, true);
  box(0, WALL, 0, CEIL, V0, DOOR_V0, f.outer, true);
  box(0, WALL, 0, CEIL, DOOR_V1, V1, f.outer, true);
  box(0, WALL, DOOR_H, CEIL, DOOR_V0, DOOR_V1, f.outer, true);

  // sotto le assi e i linoleum è nero; pareti, pavimenti e soffitti li stende stanze.ts, sugli stessi piani di prima
  box(I0, I1, 0, 0.004, V0, V1, GAP_DARK);
  const plan = planOf(f.id);
  const T = 0.06;
  const rooms = finishRooms(ctx, {
    id: f.id,
    plan,
    X,
    Z,
    y,
    side,
    u0: I0,
    u1: I1,
    v0: V0,
    v1: V1,
    ceil: CEIL,
    door: [DOOR_V0, DOOR_V1, -1, DOOR_H],
    balcony: bu === null ? null : [bu - BALCONY.door, bu + BALCONY.door, -1, GAP_H],
    half: T,
    gap: GAP,
    gapH: GAP_H,
  });
  // finestre: vetri scuri con un filo di luna, davanti e dietro, e il telaio di legno con lo sportellino in alto
  const sash = (u: number, v: number) => {
    const bar = (u0: number, u1: number, y0: number, y1: number, t = 0.03) =>
      box(u + u0, u + u1, y0, y1, v - t, v + t, TRIM);
    bar(-0.64, 0.64, 0.82, 0.9);
    bar(-0.64, 0.64, 2.1, 2.18);
    for (const s of [-0.6, 0.6]) bar(s - 0.04, s + 0.04, 0.9, 2.1);
    const s = hashSeed(CITY_SEED, `${f.id}/${u}`) % 2 ? 1 : -1;
    bar(-0.035, 0.035, 0.9, 2.1, 0.022);
    bar(Math.min(0, s * 0.57), Math.max(0, s * 0.57), 1.72, 1.78, 0.022);
  };
  for (const wu of plan.windows.back) {
    ctx.glow.box(X(wu), y + 1.5, Z(V0 + 0.05), 1.2, 1.3, 0.02, [0.07, 0.09, 0.16]);
    sash(wu, V0 + 0.055);
  }
  for (const wu of plan.windows.front) {
    if (wu === bu) {
      // portafinestra spalancata: soglia e stipiti, poi il balcone
      box(bu - BALCONY.door, bu + BALCONY.door, 0, 0.02, V1, fz, TRIM);
      for (const s of [-1, 1])
        box(
          bu + s * BALCONY.door - 0.04,
          bu + s * BALCONY.door + 0.04,
          0,
          GAP_H,
          V1 - 0.04,
          fz + 0.03,
          TRIM,
        );
      box(
        bu - BALCONY.door,
        bu + BALCONY.door,
        GAP_H - 0.06,
        GAP_H + 0.02,
        V1 - 0.04,
        fz + 0.03,
        TRIM,
      );
      stampAsset(ctx, 'balcone-agibile', X(bu), y, Z(fz), -Math.PI / 2, balconyLook(f.id));
      const rail = (u: number, v: number, du: number, dv: number) =>
        ctx.phys.still(X(u), y + BALCONY.rail / 2, Z(v), du, BALCONY.rail / 2, dv);
      ctx.phys.still(
        X(bu),
        y - 0.1,
        Z(fz + BALCONY.depth / 2),
        BALCONY.half,
        0.1,
        BALCONY.depth / 2,
      );
      rail(bu, fz + BALCONY.depth - 0.04, BALCONY.half, 0.04);
      for (const s of [-1, 1])
        rail(bu + s * (BALCONY.half - 0.04), fz + BALCONY.depth / 2, 0.04, BALCONY.depth / 2);
      continue;
    }
    ctx.glow.box(X(wu), y + 1.5, Z(V1 - 0.05), 1.2, 1.3, 0.02, [0.07, 0.09, 0.16]);
    sash(wu, V1 - 0.055);
    box(wu - 0.62, wu + 0.62, 0.82, 0.86, V1 - 0.2, V1, shade(TRIM, 0.92)); // davanzale
    // tende
    const curtain = pick(FABRIC);
    box(wu - 0.85, wu - 0.6, 0.6, CEIL - 0.1, V1 - 0.12, V1 - 0.06, curtain);
    box(wu + 0.6, wu + 0.85, 0.6, CEIL - 0.1, V1 - 0.12, V1 - 0.06, curtain);
  }

  // muri interni con le loro porte (senza anta), stipiti chiari perché si vedano al buio
  for (const w of plan.walls) {
    const seg = (a: number, b: number, y0: number, y1: number, isSolid: boolean, c: RGB, t = T) =>
      w.axis === 'u'
        ? box(a, b, y0, y1, w.at - t, w.at + t, c, isSolid, 'v')
        : box(w.at - t, w.at + t, y0, y1, a, b, c, isSolid, 'u');
    let from = Math.max(w.a, w.axis === 'u' ? I0 : V0);
    const to = Math.min(w.b, w.axis === 'u' ? I1 : V1);
    for (const g of [...(w.gaps ?? [])].sort((a, b) => a - b)) {
      const g0 = g - GAP / 2,
        g1 = g + GAP / 2;
      if (g0 > from) seg(from, g0, 0, CEIL, true, PLASTER);
      seg(g0, g1, GAP_H, CEIL, false, PLASTER, T - 0.02);
      for (const e of [g0, g1]) seg(e - 0.04, e + 0.04, 0, GAP_H + 0.04, false, TRIM, T + 0.015);
      seg(g0, g1, GAP_H - 0.02, GAP_H + 0.06, false, TRIM, T + 0.015);
      from = g1;
    }
    if (to > from) seg(from, to, 0, CEIL, true, PLASTER);
  }

  const wood: RGB = pick([PALETTE.darkWood, [0.4, 0.25, 0.14], [0.35, 0.22, 0.12]]);
  /** verso cui guarda il davanti (+x dell'asset), nelle coordinate dell'appartamento */
  const FACE: Record<Face, readonly [number, number]> = {
    'u+': [side, 0],
    'u-': [-side, 0],
    'v+': [0, 1],
    'v-': [0, -1],
  };
  const yawOf = (face: Face = 'v+') => Math.atan2(-FACE[face][1], FACE[face][0]);
  // ---- mobili: tutti dalla libreria (assets/), qui solo dove vanno ----
  const put = (id: string, u: number, v: number, face: Face, o?: AssetOpts, yy = 0) => {
    (id === 'tappeto' ? rugs : taken).push({
      ...footprint(id, u, v, face, o, yy),
      id,
      face,
      opts: o,
      at: [u, yy, v],
    });
    if (DRAWERS.has(id) || id === 'acquario' || id === 'culla') {
      // si disegna a parte (si apre, si spacca): qui solo il collisore, le luci e i punti
      const at = { pos: new THREE.Vector3(X(u), y + yy, Z(v)), yaw: yawOf(face), opts: o ?? {} };
      if (id === 'acquario') aquarium = at;
      else if (id === 'culla') cribs.push(at);
      else drawers.push({ id, ...at });
      return stampAsset(
        {
          clay: sink,
          glow: sink,
          decal: sink,
          phys: ctx.phys,
          lights: ctx.lights,
          heightAt: ctx.heightAt,
        },
        id,
        X(u),
        y + yy,
        Z(v),
        yawOf(face),
        o,
      );
    }
    return stampAsset(ctx, id, X(u), y + yy, Z(v), yawOf(face), o);
  };
  const drawers: ApartmentInfo['drawers'] = [];
  let aquarium: ApartmentInfo['aquarium'] = null;
  const cribs: ApartmentInfo['cribs'] = [];
  /** dove finisce la geometria dei mobili da frugare: da nessuna parte */
  const sink = { add() {}, box() {} } as unknown as StaticBatch;
  for (const s of plan.solids ?? []) {
    box(s.box[0], s.box[1], 0, CEIL, s.box[2], s.box[3], PLASTER, true, 'uv');
    if (s.door) put('porta-interna', ...s.door);
  }

  const spots: LootSpot[] = [];
  /** la stanza di un punto della pianta: quella che lo contiene, se no la più vicina */
  const roomOf = (u: number, v: number): RoomKind => {
    let best = plan.rooms[0]!,
      d = Infinity;
    for (const r of plan.rooms) {
      const du = Math.max(r.u0 - u, 0, u - r.u1),
        dv = Math.max(r.v0 - v, 0, v - r.v1);
      if (Math.hypot(du, dv) < d) {
        d = Math.hypot(du, dv);
        best = r;
      }
    }
    return best.kind;
  };
  const lamps: THREE.Vector3[] = [];
  // il carattere della casa: un flusso suo (i primi numeri di quello dei colori erano poco vari)
  const rc = mulberry32(hashSeed(CITY_SEED, f.id + '/arredo'));
  rc();
  const pickC = <T>(a: readonly T[]) => a[Math.floor(rc() * a.length)]!;
  plan.furnish({
    put,
    // i modellini della roba guardano verso +z: sul muro a lato girano di un quarto
    spot: (u, yy, v, kind, face) =>
      spots.push({
        pos: new THREE.Vector3(X(u), y + yy, Z(v)),
        kind,
        yaw: face ? yawOf(face) + Math.PI / 2 : kind === 'floor' ? rc() * 1.2 : 0,
        room: roomOf(u, v),
      }),
    rnd: rc,
    pick: pickC,
    legno: { colors: { legno: wood } },
    stoffa: () => ({ colors: { stoffa: pickC(FABRIC) } }),
    tappeto: () => {
      const [a, b, c] = pickC(CARPET);
      return { colors: { a: a!, b: b!, c: c! } };
    },
    // chi ci dorme stanotte lo decide il bottino della notte (npc/residents.ts)
    letto: () => ({ colors: { legno: wood, coperta: pickC(FABRIC) }, variant: 'vuoto', rnd: rc }),
    lampada: (u, v, chance) => {
      const on = rc() < chance;
      put('lampada-soffitto', u, v, 'v+', { variant: on ? 'accesa' : 'spenta' }, CEIL);
      if (on) lamps.push(new THREE.Vector3(X(u), y, Z(v)));
    },
  });

  for (const m of Object.values(plan.secrets))
    taken.push({
      u0: m.at[0] - 0.5,
      u1: m.at[0] + 0.5,
      v0: m.at[1] - 0.5,
      v1: m.at[1] + 0.5,
      y0: 0,
      y1: 2.2,
    });
  taken.push(footprint('telefono-muro', plan.phone.at[0], plan.phone.at[1], plan.phone.face!));
  if (bu !== null)
    taken.push({ u0: bu - 0.75, u1: bu + 0.75, v0: V1 - 1.1, v1: V1, y0: 0, y1: 2.2 });
  // i termosifoni di ghisa sotto le finestre (non sotto la portafinestra, né dove c'è già un mobile): sono
  // roba da rubare (termosifone in shared/items.ts), qui solo il posto e gli attacchi al muro
  const radiators: (readonly [number, number, Face])[] = [
    ...plan.windows.front.filter((wu) => wu !== bu).map((wu) => [wu, V1 - 0.16, 'v-'] as const),
    ...plan.windows.back.map((wu) => [wu, V0 + 0.16, 'v+'] as const),
  ];
  for (const [u, v, face] of radiators) {
    const t: Taken = { u0: u - 0.48, u1: u + 0.48, v0: v - 0.12, v1: v + 0.12, y0: 0, y1: 0.8 };
    const busy = taken.some(
      (x) =>
        !x.wall &&
        t.u0 < x.u1 &&
        t.u1 > x.u0 &&
        t.v0 < x.v1 &&
        t.v1 > x.v0 &&
        t.y0 < x.y1 &&
        t.y1 > x.y0,
    );
    if (busy) continue;
    taken.push(t);
    const wall = face === 'v-' ? V1 - 0.02 : V0 + 0.02;
    put('attacchi-termosifone', u, wall, face);
    spots.push({
      pos: new THREE.Vector3(X(u), y, Z(v)),
      kind: 'termosifone',
      yaw: yawOf(face) + Math.PI / 2,
      room: roomOf(u, v),
    });
  }

  // i mobili in più, diversi da casa a casa: stanno lontani dalla roba, anche dai termosifoni (prima no,
  // e in certe case un mobile chiudeva l'angolo sotto la finestra)
  const loc = spots.map((s) => ({
    u: (s.pos.x - f.wallX) * side,
    y: s.pos.y - y,
    v: s.pos.z - f.bz,
  }));
  const perch = furnishMore({
    plan,
    taken,
    spots: loc,
    put,
    spot: (u, yy, v, face) =>
      spots.push({
        pos: new THREE.Vector3(X(u), y + yy, Z(v)),
        kind: 'surface',
        yaw: yawOf(face) + Math.PI / 2,
        room: roomOf(u, v),
      }),
    rnd: rc,
    wood,
    fabric: () => pickC(FABRIC),
    front: V1,
    back: V0,
    themes: themesOf(f.id, plan),
  });
  // la lampadina rossa della camera oscura, sempre accesa: di lì in avanti è l'unica luce
  for (const r of plan.rooms)
    if (r.theme === 'oscura') {
      const [u, v] = [(r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2];
      box(u - 0.01, u + 0.01, CEIL - 0.45, CEIL, v - 0.01, v + 0.01, GAP_DARK);
      ctx.glow.box(X(u), y + CEIL - 0.5, Z(v), 0.08, 0.11, 0.08, [0.95, 0.13, 0.08]);
      addLight(ctx, X(u), y + CEIL - 0.7, Z(v), [0.9, 0.1, 0.06], 1.1, 5);
    }

  rooms.stains(taken);

  // luce: un po' di luna dalle finestre, così si vede anche senza torcia. Sta davanti alla finestra della stanza più
  // grande (in mezzo, se ne ha due): al centro della casa, con le ombre, finiva dentro un tramezzo o nel corridoio
  const moonlit = (windows: number[], v: number) => {
    const size = (u: number) => {
      const r = plan.rooms.find((q) => u >= q.u0 && u <= q.u1 && v >= q.v0 && v <= q.v1);
      return r ? (r.u1 - r.u0) * (r.v1 - r.v0) : 0;
    };
    const best = Math.max(...windows.map(size));
    const same = windows.filter((u) => size(u) > best - 0.01);
    return same.reduce((a, u) => a + u, 0) / same.length;
  };
  const { front, back } = plan.windows;
  addLight(ctx, X(moonlit(front, V1 - 1.2)), y + 1.8, Z(V1 - 1.2), [0.32, 0.38, 0.6], 0.95, 6.5);
  addLight(ctx, X(moonlit(back, V0 + 1.2)), y + 1.8, Z(V0 + 1.2), [0.32, 0.38, 0.6], 0.9, 6.5);

  const at = (p: P2, yy = 0) => new THREE.Vector3(X(p[0]), y + yy, Z(p[1]));
  const mark = (m: Mark): AptPoint => ({ pos: at(m.at, m.y), yaw: yawOf(m.face) });
  // dentro l'armadio: gli occhi alle ante socchiuse, si esce mezzo metro davanti
  const [hu, hv] = plan.hide.at;
  const [hx, hz] = FACE[plan.hide.face!];
  const ahead = (d: number, yy: number) =>
    new THREE.Vector3(X(hu) + hx * d, y + yy, Z(hv) + hz * d);

  const xa = X(I0),
    xb = X(I1);
  return {
    id: f.id,
    lock: rollApartment(CITY_SEED, f.id).lock,
    hinge: new THREE.Vector3(X(WALL / 2), y, Z(DOOR_V0)),
    side,
    doorCenter: new THREE.Vector3(X(0), y + 1, Z((DOOR_V0 + DOOR_V1) / 2)),
    spots,
    plan: plan.name,
    marks: {
      bed: mark(plan.bed),
      sofa: mark(plan.sofa),
      entry: { pos: at([I0 + 0.45, DOOR_V0 + 0.2]), yaw: 0 },
      dog: mark({ at: plan.dog }),
      mine: mark({ at: plan.mine }),
      snare: mark({ at: plan.snare }),
      phone: mark(plan.phone),
    },
    drawers,
    aquarium,
    cribs,
    secrets: Object.fromEntries(SECRET_KINDS.map((k) => [k, mark(plan.secrets[k])])) as Record<
      SecretKind,
      AptPoint
    >,
    perch: perch && mark(perch),
    doors: doorsOf(plan).map((d) => mark(d)),
    path: routeSamples(plan).map((p) => at(p)),
    route: plan.route.map((p) => at(p)),
    furniture: taken,
    loop: plan.loop,
    balcony: bu === null ? null : at([bu, fz + BALCONY.depth / 2]),
    lamps,
    hide: { eye: ahead(0.36, 1.45), out: ahead(0.75, 0), yaw: Math.atan2(-hx, -hz) },
    onRug: (x, z) => {
      const u = (x - f.wallX) * side,
        v = z - f.bz;
      const m = 0.3;
      return rugs.some((t) => u > t.u0 - m && u < t.u1 + m && v > t.v0 - m && v < t.v1 + m);
    },
    roomAt: (x, z) => {
      const u = (x - f.wallX) * side,
        v = z - f.bz;
      return plan.rooms.findIndex(
        (r) => u >= r.u0 - T && u <= r.u1 + T && v >= r.v0 - T && v <= r.v1 + T,
      );
    },
    bounds: new THREE.Box3(
      new THREE.Vector3(Math.min(xa, xb), y - 0.1, Z(V0)),
      new THREE.Vector3(Math.max(xa, xb), y + CEIL, Z(V1)),
    ),
  };
}
