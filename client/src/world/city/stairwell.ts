import * as THREE from 'three';
import { digitRects } from '../../assets/digits';
import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import { CITY_SEED, apartmentId, hashSeed } from '@game/shared';
import { shade, cellHash } from '../grime';
import { doorNumber } from './plan';
import { stairPaint, type Run } from './tromba';
import { FLOOR_H, PALETTE, addLight, solid, type BuildContext } from '../context';
import {
  APT_W,
  DOOR_H,
  DOOR_V0,
  DOOR_V1,
  buildApartment,
  type ApartmentInfo,
} from '../apartments/apartment';

// Scala ("podezd") percorribile dentro un blocco a pannelli.
// Coordinate locali del palazzo: x lungo il lato lungo, z verso il cortile (+z = facciata con l'ingresso).
// Il vano scala occupa x ∈ [ex-1.4, ex+1.4], z ∈ [0, d/2]: due rampe affiancate per piano,
// pianerottolo con le porte verso il fronte, pianerottolo intermedio verso il fondo.

const HALF_W = 1.4;
const STEPS = 8;
const RISE = FLOOR_H / 2 / STEPS; // 0.175
const RUN = 3.0 / STEPS; // 0.375
const LANDING_Z = 4.2;
const WALL = 0.25;
const RAMP_ANGLE = Math.atan2(FLOOR_H / 2, 3.0);
const RAMP_LEN = Math.hypot(FLOOR_H / 2, 3.0);

/**
 * La scala col pozzo (docs/design.md, «Tipi di scala»): tre rampe attorno a un vuoto largo 2·half, da z back al
 * bordo del pianerottolo (front). low e high: le quote dei due angoli. Le misure sono quelle dei modelli
 * (blender/scale/interne.py)
 */
export const SHAFT = {
  half: 0.45,
  back: 1.0,
  front: 4.1,
  low: (8 * FLOOR_H) / 19,
  high: (11 * FLOOR_H) / 19,
};
/**
 * La scala passante: il vano attraversa tutto il palazzo. A sinistra una rampa dritta per piano (da z front a z back),
 * a destra il corridoio per tornare al pianerottolo; al piano terra il corridoio arriva all'uscita sul retro
 */
export const THROUGH = { front: 3.9, back: -1.5, exit: 0.7, exitHalf: 0.55, exitH: 2.1 };

// Il palazzo 19 (shared/src/elevator.ts) ha invece la chiocciola: una scala rotonda che gira attorno al vano
// dell'ascensore, un giro per piano. Il vano è un cilindro di raggio SPIRAL_IN col centro a SPIRAL_Z dal fondo; la
// scala va da lì fino ai muri (SPIRAL_OUT = HALF_W). Davanti, verso il pianerottolo, un pezzo piano largo 2·SPIRAL_PHI
// alla quota del piano (la porta dell'ascensore); il resto del giro sale di un piano. Modelli in
// catalog/citta/palazzo19.ts, ascensore che si muove in world/elevator.ts.
// Più grande delle scale normali (Phil, 16 dicembre: era troppo stretta): il vano è largo 2·SPIRAL_HALF_W e il
// modello della scala, fatto per un vano di raggio 0,6 e una scala fino a 1,4, è stirato di SPIRAL_STRETCH in
// pianta (l'altezza resta quella del piano). Scala larga 1,3 m. L'ascensore invece è già in misura vera.
export const SPIRAL_STRETCH = 1.6;
export const SPIRAL_IN = 0.6 * SPIRAL_STRETCH;
const SPIRAL_OUT = 1.4 * SPIRAL_STRETCH;
export const SPIRAL_HALF_W = SPIRAL_OUT + 0.01;
export const SPIRAL_Z = SPIRAL_OUT + 0.02;
const SPIRAL_PHI = 0.45;
/** la porta dell'ascensore: quanto sta davanti al centro del vano, mezza luce, altezza (blender/ascensore/ascensore.py) */
export const LIFT_DOOR = { z: 0.92, half: 0.54, h: 2.05 };
/** all'ultimo piano il pavimento copre il giro fino a qui (sotto, la scala è abbastanza bassa da passarci) */
const SPIRAL_TOP_TH = 1.5;
/** mezzo vano della scala, da dove comincia l'appartamento: più largo nel palazzo con la chiocciola */
export const stairHalfW = (spiral: boolean) => (spiral ? SPIRAL_HALF_W : HALF_W);
const STRETCH: [number, number, number] = [SPIRAL_STRETCH, 1, SPIRAL_STRETCH];
/** quanto è alta la chiocciola all'angolo th (0 davanti, cresce verso +x del palazzo), sopra il piano */
export function spiralRise(th: number) {
  const a = ((th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (a <= SPIRAL_PHI) return 0;
  if (a >= 2 * Math.PI - SPIRAL_PHI) return FLOOR_H;
  return (FLOOR_H * (a - SPIRAL_PHI)) / (2 * Math.PI - 2 * SPIRAL_PHI);
}

/**
 * La casa dei portuali (blender/scale/portuali.py): la scala a due rampe, di legno, e sul muro davanti di ogni
 * pianerottolo dal primo piano in su il portellone di carico: mezza larghezza e altezza
 */
export const HATCH = { half: 0.7, h: 2.1 };
const PLANK: RGB = [0.3, 0.2, 0.13];

export interface Bldg {
  x: number;
  z: number;
  w: number;
  d: number;
  floors: number;
  color: RGB;
}

export function buildStairwellBuilding(
  ctx: BuildContext,
  b: Bldg,
  bi: number,
  ex: number,
  /** la chiocciola con l'ascensore al posto delle due rampe (il palazzo 19) */
  spiral = false,
  /**
   * la scala crollata (docs/design.md, «Tipi di scala»): il piano da cui parte la rampa crollata. Al posto della
   * prima rampa il mucchio di macerie coi gradini appesi (rampa-crollata) e il cartello; la barricata al piede del
   * mucchio la mette la notte (game/barricades.ts), perché si sfonda
   */
  collapse?: number,
  /**
   * il palazzo col ballatoio (docs/design.md, «Tipi di scala»): niente rampe dentro né muro davanti al vano. Su ogni
   * piano resta il pianerottolo, una nicchia aperta sul ballatoio con le due porte di casa ai lati; il ballatoio e
   * la scala esterna li mette building.ts
   */
  gallery = false,
  /** la scala col pozzo o quella passante (SHAFT, THROUGH), o quella di legno dei portuali di Navi (HATCH) */
  kind?: 'pozzo' | 'passante' | 'portuali',
): ApartmentInfo[] {
  const apartments: ApartmentInfo[] = [];
  const H = b.floors * FLOOR_H + 0.4;
  const fz = b.d / 2; // facciata
  const X = (lx: number) => b.x + lx;
  const Z = (lz: number) => b.z + lz;
  const box = (
    lx0: number,
    lx1: number,
    y0: number,
    y1: number,
    lz0: number,
    lz1: number,
    color: RGB,
    isSolid = true,
  ) => {
    const args = [
      X((lx0 + lx1) / 2),
      (y0 + y1) / 2,
      Z((lz0 + lz1) / 2),
      lx1 - lx0,
      y1 - y0,
      lz1 - lz0,
      color,
    ] as const;
    if (isSolid) solid(ctx, ...args);
    else ctx.clay.box(...args);
  };
  const shaft = kind === 'pozzo';
  const through = kind === 'passante';
  const docks = kind === 'portuali';
  const L = ex - stairHalfW(spiral);
  const R = ex + stairHalfW(spiral);

  // corpo pieno attorno al vano scala
  box(-b.w / 2, L - APT_W, 0, H, -fz, fz, b.color);
  box(R + APT_W, b.w / 2, 0, H, -fz, fz, b.color);
  /** da dove comincia il vano, dietro: a metà palazzo; la passante dal muro del retro, col buco dell'uscita */
  const rear = through ? -fz + WALL : 0;
  if (through) {
    const [d0, d1] = [ex + THROUGH.exit - THROUGH.exitHalf, ex + THROUGH.exit + THROUGH.exitHalf];
    box(L, R, THROUGH.exitH, H, -fz, rear, b.color);
    box(L, d0, 0, THROUGH.exitH, -fz, rear, b.color);
    box(d1, R, 0, THROUGH.exitH, -fz, rear, b.color);
    stampAsset(ctx, 'uscita-retro', X(ex + THROUGH.exit), 0, Z(-fz), Math.PI / 2, {
      variant: 'aperta',
    });
    addLight(ctx, X(ex + THROUGH.exit), 2.2, Z(-fz - 0.4), PALETTE.bulb, 1, 5);
  } else box(L, R, 0, H, -fz, 0, b.color);
  /** fin dove arriva il vano verso la strada: col ballatoio non c'è il muro davanti */
  const front = gallery ? fz : fz - WALL;
  if (!gallery) {
    // facciata del vano con il portone aperto
    if (docks) {
      // un buco per piano: il portellone di carico
      const [h0, h1] = [ex - HATCH.half, ex + HATCH.half];
      for (let k = 0; k < b.floors; k++) {
        const y = k * FLOOR_H;
        const top = k === b.floors - 1 ? H : y + FLOOR_H;
        box(L, R, y + (k ? HATCH.h : 2.3), top, fz - WALL, fz, b.color);
        if (!k) continue;
        box(L, h0, y, y + HATCH.h, fz - WALL, fz, b.color);
        box(h1, R, y, y + HATCH.h, fz - WALL, fz, b.color);
        stampAsset(ctx, 'portellone-carico', X(ex), y, Z(fz), -Math.PI / 2, { variant: 'aperto' });
      }
    } else box(L, R, 2.3, H, fz - WALL, fz, b.color);
    box(L, ex - 0.6, 0, 2.3, fz - WALL, fz, b.color);
    box(ex + 0.6, R, 0, 2.3, fz - WALL, fz, b.color);
    // pensilina sopra il portone (dai portuali no: ci si cala la roba davanti)
    if (!docks) box(ex - 1.2, ex + 1.2, 2.45, 2.6, fz, fz + 1.3, PALETTE.concrete);
  } else {
    // dietro le nicchie il vano è pieno, per tutta l'altezza
    box(L, R, 0, H, 0, LANDING_Z, b.color);
  }
  // tetto del vano
  box(L, R, b.floors * FLOOR_H, H, rear, front, b.color);
  // pavimento d'ingresso
  box(L, R, 0, 0.03, rear, front, PALETTE.concrete, false);
  if (shaft) stampAsset(ctx, 'scala-pozzo', X(ex), 0, Z(0), 0, { variant: 'fondo' });
  const seed = hashSeed(CITY_SEED, `scala/${bi}`);
  const paint = stairPaint(ctx, seed, b.x, b.z, b.floors);
  /** dove finisce la scala e comincia il pianerottolo, da pavimentare */
  const lobby = spiral ? SPIRAL_Z + SPIRAL_OUT : shaft ? SHAFT.front : gallery ? LANDING_Z : rear;
  paint.slab(L, R, lobby, front, 0.03, 0);

  for (let k = 0; k < b.floors; k++) {
    const y = k * FLOOR_H;
    // pareti interne: vernice sotto, calce sopra (tipico delle scale), bucate attorno alle porte di casa
    const back = gallery ? LANDING_Z : rear;
    const home: Run['holes'] = [[DOOR_V0, DOOR_V1, -1, DOOR_H]];
    const [left, right]: Run[] = [
      {
        axis: 'z',
        at: L + 0.03,
        n: 1,
        a: back,
        b: front,
        holes: home,
        number: gallery || spiral ? undefined : LANDING_Z - 0.4,
      },
      { axis: 'z', at: R - 0.03, n: -1, a: back, b: front, holes: home },
    ];
    const exit = through && k === 0;
    paint.walls(k, [
      left!,
      right!,
      {
        axis: 'x',
        at: back + 0.03,
        n: 1,
        a: L,
        b: R,
        holes: exit
          ? [
              [
                ex + THROUGH.exit - THROUGH.exitHalf,
                ex + THROUGH.exit + THROUGH.exitHalf,
                -1,
                THROUGH.exitH,
              ],
            ]
          : [],
      },
      ...(gallery
        ? []
        : [
            {
              axis: 'x',
              at: front - 0.03,
              n: -1,
              a: L,
              b: R,
              holes: !k
                ? [[ex - 0.6, ex + 0.6, -1, 2.3]]
                : docks
                  ? [[ex - HATCH.half, ex + HATCH.half, -1, HATCH.h]]
                  : [],
            } as Run,
          ]),
    ]);
    paint.mark(k, left!);

    if (spiral) {
      buildSpiralFloor(k);
    } else if (shaft) {
      if (k > 0) {
        box(L, R, y - 0.2, y, SHAFT.front, front, PALETTE.concrete);
        paint.slab(L, R, SHAFT.front, front, y, 0.2);
      }
    } else if (through) {
      if (k > 0) {
        box(L, R, y - 0.2, y, THROUGH.front, front, PALETTE.concrete);
        box(ex, R, y - 0.2, y, rear, THROUGH.front, PALETTE.concrete);
        box(L, ex, y - 0.2, y, rear, THROUGH.back, PALETTE.concrete);
        paint.slab(L, R, THROUGH.front, front, y, 0.2);
        paint.slab(ex, R, rear, THROUGH.front, y, 0.2);
        paint.slab(L, ex, rear, THROUGH.back, y, 0.2);
      }
      // la finestra in fondo al corridoio, sopra l'uscita
      if (k > 0)
        ctx.glow.box(
          X(ex + THROUGH.exit),
          y + 1.6,
          Z(rear + 0.05),
          0.8,
          1.1,
          0.02,
          [0.07, 0.09, 0.16],
        );
      // la lampadina del corridoio
      stampAsset(ctx, 'lampadina', X(ex + THROUGH.exit), y + 2.55, Z(-3.6), 0, { n: 0 });
      addLight(ctx, X(ex + THROUGH.exit), y + 2.5, Z(-3.6), PALETTE.bulb, 1.3, 6);
    } else if (k > 0) {
      // pianerottolo del piano (il piano terra è il pavimento)
      box(L, R, y - 0.2, y, LANDING_Z, front, docks ? PLANK : PALETTE.concrete);
      if (!docks) paint.slab(L, R, LANDING_Z, front, y, 0.2);
    }

    // due appartamenti per pianerottolo
    for (const side of [-1, 1] as const) {
      const apt = buildApartment(ctx, {
        id: apartmentId(bi, k, side),
        side,
        wallX: b.x + (side < 0 ? L : R),
        bz: b.z,
        y,
        fz,
        top: H,
        noBalcony: gallery,
        outer: b.color,
      });
      apartments.push(apt);
      // il numero dell'interno sopra la porta: è quello delle soffiate
      stampAsset(
        ctx,
        'numero-interno',
        X(side < 0 ? L + 0.03 : R - 0.03),
        y + 2.3,
        Z(5.0),
        side < 0 ? 0 : Math.PI,
        {
          n: doorNumber(k, side),
        },
      );
    }

    // lampadina nuda sul pianerottolo
    stampAsset(ctx, 'lampadina', X(ex), y + 2.55, Z(5.0), 0, { n: 0 });
    addLight(ctx, X(ex), y + 2.5, Z(5.0), PALETTE.bulb, 1.8, 7);

    const last = k === b.floors - 1;
    const piece = (id: string, variant: string) =>
      stampAsset(ctx, id, X(ex), y, Z(0), 0, { variant });
    if (shaft) {
      if (k > 0) piece('scala-pozzo', last ? 'cima' : 'affaccio');
      if (!last) piece('scala-pozzo', 'rampe');
      continue;
    }
    if (through) {
      if (k > 0) piece('scala-passante', last ? 'cima' : 'ringhiera');
      if (!last) piece('scala-passante', k === 0 ? 'terra' : 'rampa');
      continue;
    }
    if (docks) {
      if (k > 0) piece('scala-portuali', last ? 'cima' : 'piano');
      else piece('scala-portuali', 'terra');
      if (!last) piece('scala-portuali', 'rampe');
    }
    if (last || spiral || gallery) continue;

    // pianerottolo intermedio verso il fondo
    box(L, R, y + FLOOR_H / 2 - 0.2, y + FLOOR_H / 2, 0, 1.2, docks ? PLANK : PALETTE.concrete);
    if (!docks) paint.slab(L, R, 0, 1.2, y + FLOOR_H / 2, 0.2);

    const broken = k === collapse;
    if (broken) {
      // la rampa crollata sale verso -z come la rampa A, il corrimano verso il centro del vano
      const a = stampAsset(ctx, 'rampa-crollata', X(ex - HALF_W / 2), y, Z(LANDING_Z), Math.PI / 2);
      if (a.punto_corrimano)
        stampAsset(
          ctx,
          'cartello-pericolo',
          a.punto_corrimano.x,
          a.punto_corrimano.y,
          a.punto_corrimano.z,
          Math.PI / 2,
        );
    }
    // rampa A: sale verso il fondo (lato sinistro); rampa B: torna verso il fronte (lato destro)
    // (quelle dei portuali sono nel modello, di legno)
    for (let j = 0; j < STEPS && !docks; j++) {
      const top = y + RISE * (j + 1);
      const zA = LANDING_Z - RUN * (j + 0.5);
      const worn = (n: number) => shade(PALETTE.concrete, 0.74 + 0.24 * cellHash(k, n, seed));
      if (!broken) box(L, ex, top - 0.3, top, zA - RUN / 2, zA + RUN / 2, worn(j), false);
      const topB = y + FLOOR_H / 2 + RISE * (j + 1);
      const zB = 1.2 + RUN * (j + 0.5);
      box(ex, R, topB - 0.3, topB, zB - RUN / 2, zB + RUN / 2, worn(j + 20), false);
    }
    // collisioni: rampe lisce sotto i gradini (i gradini da 17 cm farebbero inciampare il controller)
    const cy = Math.cos(RAMP_ANGLE) * 0.05;
    const cz = Math.sin(RAMP_ANGLE) * 0.05;
    if (!broken)
      ctx.phys.still(
        X(ex - HALF_W / 2),
        y + FLOOR_H / 4 - cy,
        Z(2.7 - cz),
        HALF_W / 2,
        0.05,
        RAMP_LEN / 2,
        [RAMP_ANGLE, 0, 0],
      );
    ctx.phys.still(
      X(ex + HALF_W / 2),
      y + (3 * FLOOR_H) / 4 - cy,
      Z(2.7 + cz),
      HALF_W / 2,
      0.05,
      RAMP_LEN / 2,
      [-RAMP_ANGLE, 0, 0],
    );
    // il muretto fra le rampe: anche accanto alla crollata, sennò la barricata si aggirava dall'altra rampa
    ctx.phys.still(X(ex), y + FLOOR_H / 2, Z(2.7), 0.03, FLOOR_H / 2, 1.5);
    if (docks) continue;
    // corrimano fra le due rampe (quello della rampa crollata sta nel modello, spezzato)
    if (!broken)
      ctx.clay.box(
        X(ex),
        y + FLOOR_H / 4 + 0.95,
        Z(2.7),
        0.06,
        0.06,
        RAMP_LEN,
        [0.42, 0.13, 0.1],
        [RAMP_ANGLE, 0, 0],
      );
    ctx.clay.box(
      X(ex),
      y + (3 * FLOOR_H) / 4 + 0.95,
      Z(2.7),
      0.06,
      0.06,
      RAMP_LEN,
      [0.42, 0.13, 0.1],
      [-RAMP_ANGLE, 0, 0],
    );
  }
  return apartments;

  /** un piano della chiocciola: pianerottolo, pilastri negli angoli, scala, rete del vano, collisioni */
  function buildSpiralFloor(k: number) {
    const y = k * FLOOR_H;
    const front = SPIRAL_Z + SPIRAL_OUT; // dove il cerchio tocca il pianerottolo
    if (k > 0) {
      box(L, R, y - 0.2, y, front, fz - WALL, PALETTE.concrete);
      paint.slab(L, R, front, fz - WALL, y, 0.2);
      // fra il bordo tondo del pezzo piano e il pianerottolo dritto: senza, due spicchi vuoti ai lati
      const edge = SPIRAL_Z + SPIRAL_OUT * Math.cos(SPIRAL_PHI);
      // (un po' più largo e più dentro: si infila nei muri d'angolo e sotto il primo gradino, niente fessure)
      const hw = SPIRAL_OUT * Math.sin(SPIRAL_PHI) + 0.15;
      box(ex - hw, ex + hw, y - 0.2, y, edge - 0.1, front, PALETTE.concrete);
    }
    // negli angoli fuori dal cerchio: muro pieno, a gradoni sottili che seguono il giro (da dentro il vano è
    // tondo, e non resta niente che sporga sulla scala)
    if (k === 0) {
      const top = b.floors * FLOOR_H;
      const n = 40;
      for (let i = 0; i < n; i++) {
        const z0 = (i / n) * (SPIRAL_Z + SPIRAL_OUT);
        const z1 = ((i + 1) / n) * (SPIRAL_Z + SPIRAL_OUT);
        // la parte di cerchio più larga in questa fetta: il muro parte da lì
        const dz = Math.min(Math.abs(z0 - SPIRAL_Z), Math.abs(z1 - SPIRAL_Z));
        const hx =
          z0 <= SPIRAL_Z && z1 >= SPIRAL_Z
            ? SPIRAL_OUT
            : Math.sqrt(Math.max(0, SPIRAL_OUT ** 2 - dz ** 2));
        if (R - (ex + hx) < 0.04) continue;
        for (const s of [-1, 1]) {
          const a = ex + s * hx;
          const c = s > 0 ? R : L;
          const lime = shade([0.7, 0.66, 0.55], 0.84 + 0.2 * cellHash(i, s, seed));
          box(Math.min(a, c), Math.max(a, c), 0, top, z0, z1, lime);
        }
      }
    }
    // i modelli: un giro di scala (non all'ultimo piano) e la rete del vano; il loro davanti (+x) guarda il
    // pianerottolo (+z). La scala è stirata in pianta: vedi SPIRAL_STRETCH
    const yaw = -Math.PI / 2;
    if (k < b.floors - 1)
      stampAsset(ctx, 'scala-chiocciola', X(ex), y, Z(SPIRAL_Z), yaw, { stretch: STRETCH });
    else closeTop(y);
    stampAsset(ctx, 'ascensore-vano', X(ex), y, Z(SPIRAL_Z), yaw);
    // il numero del piano, a vernice sulla lamiera sopra la porta
    const tall = 0.3;
    for (const d of digitRects(k + 1))
      ctx.clay.box(
        X(ex + d.u * tall),
        y + 2.46 + d.v * tall,
        Z(SPIRAL_Z + LIFT_DOOR.z + 0.013),
        d.w * tall,
        d.h * tall,
        0.006,
        [0.72, 0.68, 0.55],
      );
    // la chiocciola per la fisica: un anello di lastre lisce inclinate (i gradini farebbero inciampare)
    const n = k < b.floors - 1 ? 28 : 0;
    const segs: [number, number][] = [];
    for (let i = 0; i < 4; i++)
      segs.push([-SPIRAL_PHI + (i * SPIRAL_PHI) / 2, -SPIRAL_PHI + ((i + 1) * SPIRAL_PHI) / 2]);
    for (let i = 0; i < n; i++) {
      const d = (2 * Math.PI - 2 * SPIRAL_PHI) / n;
      segs.push([SPIRAL_PHI + i * d, SPIRAL_PHI + (i + 1) * d]);
    }
    const rm = (SPIRAL_IN + SPIRAL_OUT) / 2;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (const [t0, t1] of segs) {
      const tm = (t0 + t1) / 2;
      const flat = t0 < SPIRAL_PHI;
      const h0 = flat ? 0 : spiralRise(t0);
      const h1 = flat ? 0 : spiralRise(t1);
      const rise = h1 - h0;
      const len = rm * (t1 - t0);
      // in quale direzione si sale (tangente), verso fuori (raggio) e su
      const tang = new THREE.Vector3(Math.cos(tm), rise / len, -Math.sin(tm)).normalize();
      const rad = new THREE.Vector3(Math.sin(tm), 0, Math.cos(tm));
      const up = new THREE.Vector3().crossVectors(tang, rad).normalize();
      if (up.y < 0) up.negate();
      const side = new THREE.Vector3().crossVectors(up, tang).normalize();
      m.makeBasis(side, up, tang);
      e.setFromRotationMatrix(m, 'XYZ');
      q.setFromEuler(e);
      const hm = (h0 + h1) / 2;
      // il centro della lastra sta 5 cm sotto la superficie
      ctx.phys.still(
        X(ex + Math.sin(tm) * rm) - up.x * 0.05,
        y + hm - up.y * 0.05,
        Z(SPIRAL_Z + Math.cos(tm) * rm) - up.z * 0.05,
        (SPIRAL_OUT - SPIRAL_IN) / 2,
        0.05,
        (len / 2) * 1.5,
        [e.x, e.y, e.z],
      );
    }
    // la rete del vano: un cilindro di lastre sottili, aperto davanti (lì la porta: world/elevator.ts)
    for (let i = 0; i < 16; i++) {
      const th = ((i + 0.5) / 16) * Math.PI * 2;
      if (th < 0.62 || th > 2 * Math.PI - 0.62) continue;
      ctx.phys.still(
        X(ex + Math.sin(th) * SPIRAL_IN),
        y + FLOOR_H / 2,
        Z(SPIRAL_Z + Math.cos(th) * SPIRAL_IN),
        ((Math.PI * SPIRAL_IN) / 16) * 1.1, // lastre che si toccano: niente fessure nella rete
        FLOOR_H / 2,
        0.03,
        [0, th, 0],
      );
    }
    // sopra la porta del piano la lamiera chiude; ai lati le ante ripiegate, dalla cabina al portale; sotto la soglia
    const lift = Z(SPIRAL_Z);
    const over = (FLOOR_H - LIFT_DOOR.h) / 2;
    const { z: dz, half: dh } = LIFT_DOOR;
    ctx.phys.still(X(ex), y + LIFT_DOOR.h + over, lift + dz, dh + 0.1, over, 0.04);
    for (const s of [-1, 1])
      ctx.phys.still(X(ex + s * (dh + 0.03)), y + FLOOR_H / 2, lift + 0.8, 0.09, FLOOR_H / 2, 0.16);
    ctx.phys.still(X(ex), y - 0.03, lift + 0.85, dh, 0.03, 0.2);
  }

  /**
   * L'ultimo piano non ha un giro di scala sopra: il pavimento davanti all'ascensore e un pezzo di giro, poi una
   * ringhiera dove si apre la scala che sale da sotto. Niente pezzi dove si cammina sul vuoto (Phil, 16 dicembre).
   */
  function closeTop(y: number) {
    const n = 10;
    const th0 = -SPIRAL_PHI;
    const d = (SPIRAL_TOP_TH - th0) / n;
    const rm = (SPIRAL_IN + SPIRAL_OUT) / 2;
    for (let i = 0; i < n; i++) {
      const tm = th0 + (i + 0.5) * d;
      const arc = rm * d * 1.25;
      const args = [
        X(ex + Math.sin(tm) * rm),
        y - 0.1,
        Z(SPIRAL_Z + Math.cos(tm) * rm),
        SPIRAL_OUT - SPIRAL_IN + 0.02,
        0.2,
        arc,
        PALETTE.concrete,
      ] as const;
      // la lastra vista e quella su cui si cammina (il pezzo davanti l'ha già il giro di sotto: questa è sopra)
      ctx.clay.box(...args, [0, tm - Math.PI / 2, 0]);
      ctx.phys.still(args[0], args[1], args[2], args[3] / 2, 0.1, arc / 2, [
        0,
        tm - Math.PI / 2,
        0,
      ]);
    }
    // la ringhiera sul bordo, dove sotto c'è la scala: sbarre e corrimano rosso come quello della scala
    const t = SPIRAL_TOP_TH;
    const at = (r: number) => [X(ex + Math.sin(t) * r), Z(SPIRAL_Z + Math.cos(t) * r)] as const;
    const [mx, mz] = at(rm);
    const len = SPIRAL_OUT - SPIRAL_IN;
    ctx.clay.box(mx, y + 0.95, mz, len, 0.05, 0.05, [0.42, 0.13, 0.1], [0, t - Math.PI / 2, 0]);
    for (let i = 0; i <= 6; i++) {
      const [px, pz] = at(SPIRAL_IN + (i / 6) * len);
      ctx.clay.box(px, y + 0.47, pz, 0.025, 0.94, 0.025, [0.3, 0.3, 0.3]);
    }
    ctx.phys.still(mx, y + 0.6, mz, len / 2, 0.6, 0.04, [0, t - Math.PI / 2, 0]);
  }
}
