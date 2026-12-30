import * as THREE from 'three';
import type { CarKind } from '@game/shared';
import {
  AXLE,
  DIAL,
  GETAWAY_REAR,
  STEERING,
  VAN_BODY,
  WHEEL_R,
} from '../../assets/catalog/veicoli/veicoli';
import {
  ANTIROLL,
  BODY_Y,
  DECK,
  DRAG,
  FRONT,
  GEARS,
  GRIP,
  HALF,
  HUB,
  LID_OPEN,
  LOOSE,
  MASS,
  REDLINE,
  ROLL,
  ROLL_STOP,
  SEATS,
  torqueAt,
} from './data';
import { CAR_ROOM, type Room, VAN_ROOM } from '../room';

// I mezzi della banda, uno per riga: tutto quello che li distingue sta qui, e chi li muove (chassis, driving) o li disegna
// (shell, looks) legge questa tabella. La berlina fa da riferimento, l'auto della fuga cambia poche cose, il furgone tante.
// Sistema del mezzo: x avanti, z a destra, y dal centro del corpo fisico (BODY_Y da terra) dove non è detto altro.

type V3 = [number, number, number];

/** con quanta tenuta in meno si paga il gas in curva (data.ts, LOOSE e FRONT) */
export interface Slack {
  from: number;
  gain: number;
  max: number;
  slow: number;
  fast: number;
}

export interface CarSpec {
  /** nomi nella libreria: scocca, pezzi della scocca, ruota, volante; `bare`: ruota e scarico di serie sono senza variante */
  model: { body: string; variant?: string; kit: string; wheel: string; ring: string };
  bare: boolean;

  // ---- misure
  /** metà lunghezza e larghezza */
  half: { x: number; z: number };
  axle: { front: number; rear: number; track: number };
  /** raggio della gomma, e quanto sta da terra il mozzo a riposo (il cambio fa i conti con questo) */
  radius: number;
  hub: number;
  /** la scocca piena, dalla paratia al muso: dove comincia e finisce, centro e metà altezza */
  hull: { x0: number; x1: number; y: number; hy: number };
  /** il tetto a cui ci si appoggia: metà lunghezza e larghezza, dove sta; col materasso più su */
  roof: { hx: number; hz: number; x: number; y: number; padded?: number };
  /** dietro: un baule col coperchio, o il vano coi portelloni */
  bay: 'baule' | 'vano';
  /** il vano dietro, da terra: dentro ci sta la roba */
  hold: { x0: number; x1: number; y0: number; y1: number; z: number };
  /** dove si guarda per aprirlo (da terra), e di quanto si apre (rad) */
  hatch: { at: V3; open: number };

  // ---- chi c'è dentro
  /** i cuscini; il primo è chi guida */
  seats: THREE.Vector3[];
  /** il filo dei finestrini, da terra: di qui passa la mano con l'arma */
  sill: number;
  steering: { x: number; y: number; tilt: number };
  /** scendendo: quanto di lato e quanto davanti o dietro; e da che parte chi sta in mezzo */
  exit: { side: number; end: number; middle: 1 | -1 };

  // ---- peso
  mass: number;
  /** inerzia a `at` kg, poi va col peso */
  inertia: { x: number; y: number; z: number; at: number };
  /** baricentro: quanto più avanti della metà del passo, e quanto sopra il centro della scocca */
  com: { x: number; y: number };
  /** dove sta il baricentro della roba che porta, e quanti kg quando è pieno */
  cargo: { x: number; y: number; max: number };

  // ---- molle e gomme
  /** quanto più dure delle molle della berlina, davanti e dietro; `level`: sta sempre alla stessa altezza */
  spring: { front: number; rear: number; level: boolean };
  antiroll: readonly [number, number];
  /** fine corsa del rollio: da dove (con le barre di serie e con quelle buone) e quanto duro */
  rollStop: { soft: readonly [number, number]; k: number };
  grip: { front: number; rear: number; hand: number };
  /** quanto frena rispetto alla berlina */
  brake: number;
  /** dove stanno le molle disegnate, davanti e dietro */
  coilZ: readonly [number, number];
  /** si alza e si abbassa dal posto di guida */
  hydraulic: boolean;

  // ---- motore e cambio
  /** tira davanti (se no dietro), e cosa succede col gas in curva */
  pulls: 'davanti' | 'dietro';
  slack: Slack;
  gears: readonly number[];
  reverse: number;
  final: number;
  redline: number;
  torque(rpm: number): number;
  /** a che giri l'Autista sale e scende di marcia, senza gas e a fondo */
  ace: { up: readonly [number, number]; down: readonly [number, number] };
  /** il motore di serie com'è alle orecchie (audio/sfx.ts) */
  voice: string;
  /** fondo scala del tachimetro */
  kmh: number;

  // ---- sterzo e aria
  steer: { max: number; turn: number; back: number };
  drag: number;
  rolling: number;
  /** il materasso sul tetto */
  mattress: boolean;

  // ---- luci, specchietti, e quello che lascia per strada
  /** da dove partono i fari, e le lampadine del cruscotto */
  lamp: V3;
  dash: V3;
  /** gli specchietti stanno sulle ancore della berlina spostate così; niente: sulle ancore sue */
  mirrors?: { drop: number; out: number };
  /** lo spigolo che prende le botte: davanti e di fianco */
  edge: { x: number; z: number };
  pipe: V3;
  /** dove le ruote dietro toccano terra */
  skid: { x: number; y: number; z: number };
  /** il radiatore, che fuma dopo una botta */
  steam: V3;

  // ---- vista da fuori
  /** quanto indietro, a che altezza guarda, di quanto sta più su, dove punta */
  view: { dist: number; look: number; up: number; aim: number };
  /** da quanto lontano si può salire (m dal centro), e a che altezza si guarda */
  reach: { dist: number; y: number };
  /** l'ingombro della plastilina (render/clay.ts, uRide) */
  room: Room;
}

const berlina: CarSpec = {
  model: {
    body: 'berlina',
    variant: 'banda',
    kit: 'pezzo-scocca',
    wheel: 'ruota',
    ring: 'volante',
  },
  bare: false,
  half: HALF,
  axle: AXLE,
  radius: WHEEL_R,
  hub: HUB,
  hull: { x0: DECK, x1: HALF.x, y: -0.01, hy: HALF.y },
  roof: { hx: 0.6, hz: 0.66, x: -0.38, y: 0.76, padded: 0.92 },
  bay: 'baule',
  hold: { x0: -HALF.x - 0.1, x1: DECK + 0.1, y0: 0.2, y1: 1.3, z: HALF.z },
  hatch: { at: [-1.75, 0.92, 0], open: LID_OPEN },
  seats: SEATS,
  sill: 1.1,
  steering: STEERING,
  exit: { side: 1.7, end: 3, middle: -1 },
  mass: MASS,
  inertia: { x: 420, y: 2600, z: 2100, at: 1350 },
  com: { x: 0, y: -0.07 },
  // pieno sono un paio di termosifoni e il televisore: si sente, ma poco
  cargo: { x: -1.65, y: 0.05, max: 150 },
  spring: { front: 1, rear: 1, level: false },
  antiroll: [ANTIROLL[0]!, ANTIROLL[1]!],
  rollStop: { soft: [0.16, ROLL_STOP.soft], k: 1 },
  grip: GRIP,
  brake: 1,
  coilZ: [0.37, 0.575],
  hydraulic: false,
  pulls: 'dietro',
  slack: LOOSE,
  gears: GEARS,
  reverse: 3.5,
  final: 4.1,
  redline: REDLINE,
  torque: torqueAt,
  ace: { up: [3400, 5100], down: [1450, 2500] },
  voice: 'serie',
  kmh: DIAL.kmh,
  steer: { max: 0.6, turn: 2.8, back: 3.6 },
  drag: DRAG,
  rolling: ROLL,
  mattress: true,
  lamp: [1.7, 0.15, 0],
  dash: [0.42, 0.42, 0],
  mirrors: { drop: 0, out: 0 },
  edge: { x: 2.05, z: 0.85 },
  pipe: [-2.2, -0.34, 0.45],
  skid: { x: -1.3, y: -0.5, z: 0.68 },
  steam: [1.6, 0.35, 0],
  view: { dist: 5.2, look: 1.05, up: 1.35, aim: 0.75 },
  reach: { dist: 3.6, y: 0.3 },
  room: CAR_ROOM,
};

/**
 * L'auto della fuga (blender/auto-fuga/): passo più lungo, ruote più piccole, più larga; tira davanti e ha le sospensioni
 * idrauliche. Cinque marce vicine e una quinta lunga (Phil, 27 dicembre), col motore che spinge anche in alto: 0–100 in 10 s,
 * 166 all'ora; coi pezzi migliori e l'Autista 4,6 s e 222. Quanto spinge, tiene e molleggia sta in carStats
 * (shared/src/carParts.ts)
 */
const fuga: CarSpec = {
  ...berlina,
  model: {
    body: 'auto-fuga',
    kit: 'auto-fuga-kit',
    wheel: 'auto-fuga-ruota',
    ring: 'auto-fuga-volante',
  },
  bare: true,
  axle: { front: AXLE.front, rear: GETAWAY_REAR, track: 0.715 },
  radius: 0.3,
  roof: { ...berlina.roof, y: 0.695, padded: undefined },
  spring: { ...berlina.spring, level: true },
  hydraulic: true,
  pulls: 'davanti',
  slack: FRONT,
  gears: [3.9, 2.55, 1.8, 1.32, 0.88],
  torque: (rpm) => Math.max(55, 142 * (1 - ((rpm - 4600) / 5000) ** 2)),
  ace: { up: [3400, 5800], down: [1450, 3000] },
  kmh: 240,
  mattress: false,
  mirrors: { drop: 0.03, out: 0.036 },
};

const B = VAN_BODY;
const up = (y: number) => y - BODY_Y;
/**
 * Il furgone [proposta]: tira dietro e ha il baricentro alto. Marce corte e un diesel che tira da sotto: parte bene anche
 * carico, poi non va. Molle dure, dietro di più, se no pieno si siede; sterzo lento. Quanto pesa, spinge e taglia l'aria
 * rispetto alla berlina sta in carStats (shared/src/carParts.ts). Misurato in server/test/auto.test.ts
 */
const furgone: CarSpec = {
  ...berlina,
  model: {
    body: 'furgone-banda',
    kit: 'furgone-banda-kit',
    wheel: 'furgone-banda-ruota',
    ring: 'furgone-banda-volante',
  },
  bare: true,
  half: { x: B.L / 2, z: B.W / 2 },
  axle: { front: B.axleFront, rear: B.axleRear, track: B.track },
  radius: B.wheelR,
  hub: B.wheelR,
  hull: { x0: B.cargo.x1, x1: B.nose, y: up(0.725), hy: 0.425 },
  roof: { hx: 1.68, hz: 0.84, x: -0.62, y: up(B.roofY - 0.09) },
  bay: 'vano',
  hold: {
    x0: B.cargo.x0 - 0.1,
    x1: B.cargo.x1 + 0.05,
    y0: 0.4,
    y1: B.cargo.yTop + 0.05,
    z: B.cargo.z + 0.05,
  },
  hatch: { at: [B.tail + 0.05, 1.15, 0], open: 1.75 },
  seats: B.seats.map(([x, y, z]) => new THREE.Vector3(x, up(y), z)),
  sill: B.belt + 0.06,
  steering: B.steering,
  exit: { side: 1.9, end: 3.3, middle: 1 },
  inertia: { x: 1150, y: 4300, z: 3900, at: 2100 },
  com: { x: 0.12, y: 0 },
  cargo: { x: -1.6, y: up(0.95), max: 480 },
  spring: { front: 1.35, rear: 2, level: true },
  antiroll: [9000, 5000],
  rollStop: { soft: [0.11, 0.095], k: 1.7 },
  brake: 1.1,
  coilZ: [0.46, 0.66],
  slack: { from: 0.12, gain: 1.6, max: 0.35, slow: 8, fast: 14 },
  gears: [4.4, 2.45, 1.5, 1],
  reverse: 4.3,
  final: 4.7,
  torque: (rpm) => Math.max(55, 122 * (1 - ((rpm - 2300) / 3600) ** 2)),
  ace: { up: [2400, 4000], down: [1250, 1900] },
  voice: 'grosso',
  steer: { max: 0.6, turn: 1.9, back: 2.6 },
  rolling: 230,
  mattress: false,
  lamp: [2.2, up(0.8), 0],
  dash: [0.95, up(1.35), 0],
  mirrors: undefined,
  edge: { x: 2.38, z: 1 },
  pipe: [-2.45, up(0.22), 0.5],
  skid: { x: B.axleRear, y: up(0.07), z: B.track },
  steam: [2, up(1.05), 0],
  view: { dist: 6.8, look: 1.5, up: 1.7, aim: 0.95 },
  reach: { dist: 4.1, y: 0.6 },
  room: VAN_ROOM,
};

export const CARS: Record<CarKind, CarSpec> = { berlina, fuga, furgone };

/** quanti posti ha al massimo un mezzo: gli array di chi è seduto sono lunghi così */
export const MOST_SEATS = Math.max(...Object.values(CARS).map((c) => c.seats.length));

/** quanto gira il motore per ogni giro di ruota */
export const gearRatio = (car: CarSpec, g: number) =>
  (g > 0 ? car.gears[g - 1]! : g < 0 ? car.reverse : 0) * car.final;
