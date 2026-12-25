import * as THREE from 'three';
import { AXLE, GANG_SEATS, SEDAN, WHEEL_R } from '../../assets/catalog/veicoli/veicoli';

// I numeri della macchina: misure, motore, molle, gomme. Sistema della macchina: x avanti, y su, z a destra.

/** centro del corpo fisico sopra terra: metà della fiancata della berlina */
export const BODY_Y = 0.57;

export const HALF = { x: SEDAN.L / 2, y: 0.32, z: SEDAN.W / 2 };
/** dove comincia il baule (x della base del lunotto) */
export const DECK = -1.3;
export const REST = 0.42;
export const RADIUS = WHEEL_R;
/**
 * Il mozzo sta dov'era con le ruote da 0,3 (i passaruota di Blender sono fatti lì): la gomma più grande cresce verso
 * terra e la macchina viaggia più alta di RADIUS - HUB. Il cambio fa i conti con le gomme di prima: stessa spinta,
 * stesse marce.
 */
export const HUB = 0.3;

/**
 * Sotto la scocca. Le molle sono morbide (si siede di 27 cm, ne fa altri 32): su un cordolo o in salita la pancia
 * arrivava a terra, uno spigolo vivo ci si piantava e l'attrito fermava tutto (Phil, 17 dicembre). Il fondo del
 * collisore sta più alto del disegno, gli spigoli sono tondi e strisciando scivola.
 */
export const BELLY = { lift: 0.08, round: 0.1, friction: 0.12 };

/** molle: rigidezza per kg (Rapier la moltiplica per la massa), ~1 Hz: morbide, da berlinone carico */
export const STIFF = 9;

/** quanto il peso schiaccia le molle a riposo */
export const SAG = 9.81 / (4 * STIFF);
/** attacco delle sospensioni: a riposo, un po' carica, la ruota tocca terra */
export const WHEEL_Y = -BODY_Y + HUB + REST - SAG;

/** mozzo a riposo, nel sistema della macchina */
export const HUB_Y = -BODY_Y + HUB;
/** col furgone attaccato [proposta]: quanto motore resta, e quanto trattiene (N) */
export const TOW = { torque: 0.62, drag: 420 };

/** l'auto della fuga (blender/auto-fuga/): ruote più piccole, più larga; il resto lo prende dalla berlina */
export const FUGA = { radius: 0.3, track: 0.715, wide: 0.036, roof: 0.695 };

export const WHEELS = [
  { x: AXLE.front, z: -AXLE.track, front: true },
  { x: AXLE.front, z: AXLE.track, front: true },
  { x: AXLE.rear, z: -AXLE.track, front: false },
  { x: AXLE.rear, z: AXLE.track, front: false },
];

/** giri di manovella da tutto chiuso a tutto aperto */
export const CRANK_TURNS = 5;
/** angolo del coperchio del baule aperto, e del cofano */
export const LID_OPEN = 1.15;
export const HOOD_OPEN = 1.05;
/** cuscino di ogni posto (0 = guida, a sinistra) */
export const SEATS = GANG_SEATS.map(([x, y, z]) => new THREE.Vector3(x, y - BODY_Y, z));

export const EYE = 0.71;
/**
 * Pesante (docs/auto/README.md, punto 7): misurata a tempo simulato, 0–50 in 6,2 s, da 79 km/h si ferma
 * in 40 m, a 70 con lo sterzo tutto si piega di 7°, nelle curve estreme resta sotto i 10° (ROLL_STOP)
 */
export const MASS = 1600;

// motore da 1.2 litri e cambio a 4 marce
export const IDLE = 850;
export const REDLINE = 5800;
export const GEARS = [3.67, 2.1, 1.36, 1.0];
export const REVERSE = 3.5;
export const FINAL = 4.1;
export const EFF = 0.85;
/** coppia (Nm) ai giri: il massimo a metà, poco sotto e in alto (più alta col peso nuovo) */
export const torqueAt = (rpm: number) => Math.max(55, 122 * (1 - ((rpm - 3400) / 4300) ** 2));

export const BRAKE = 38;
/** quanti newton per ruota fa un punto di freno */
export const BRAKE_FORCE = 60;
/** quanto tengono le gomme di serie (μ): davanti, dietro, e dietro col freno a mano tirato */
export const GRIP = { front: 1.75, rear: 1.6, hand: 0.6 };
/**
 * L'Autista al volante: il cambio fa da solo (shiftAuto) e il motore tira di più. Giri a cui sale e
 * scende di marcia, col gas a fondo e senza.
 */
export const ACE = { torque: 1.55, grip: 1.12, up: [3400, 5100], down: [1450, 2500] } as const;

/** di quanto al secondo si alza o si abbassa (m), e quanto si inclina la sua leva */
export const RIDE = { speed: 0.055, lever: 0.45 };

/** fumo nell'abitacolo: secondi per riempirlo con una sigaretta, e per svuotarlo coi finestrini giù o su */
export const SMOKE = { fill: 13, clearOpen: 3, clearShut: 70 };

export const gearRatio = (g: number) => (g > 0 ? GEARS[g - 1]! : g < 0 ? REVERSE : 0) * FINAL;
/** posizione della leva per marcia: [destra, avanti] nello schema ad H (R in fondo a destra) */
export const LEVER: Record<number, [number, number]> = {
  [-1]: [1, -1],
  0: [0, 0],
  1: [-1, 1],
  2: [-1, -1],
  3: [0, 1],
  4: [0, -1],
};

export const GEAR_NAMES: Record<number, string> = {
  [-1]: 'R',
  0: 'N',
  1: '1',
  2: '2',
  3: '3',
  4: '4',
};

/** resistenza dell'aria (N per (m/s)²) e delle gomme (N) */
export const DRAG = 1.05;
export const ROLL = 170;
/** barre antirollio (N per metro di differenza fra le sospensioni): morbide, si piega in curva */
export const ANTIROLL = [4200, 2700];

/**
 * Tampone del rollio: oltre SOFT radianti la scocca trova il fine corsa (molle a pacco, fianco della gomma) e
 * non si piega più di tanto, anche quando la ruota di dentro si alza e le barre non lavorano. Così si inclina
 * nelle curve vere e resta sotto i 10° in quelle estreme; un ribaltamento vero (oltre i 35°) resta possibile.
 */
export const ROLL_STOP = { soft: 0.14, k: 500000, damp: 16000 };

/**
 * Ammortizzatori, per kg con stats.damp = 1 (prima erano 1,3 e 1,5 per tutti i pezzi): il rilascio, più basso,
 * fa sedere e dondolare la scocca; poi stats.damp fa la differenza fra i pezzi (springs)
 */
export const DAMPER = { compression: 1.2, relaxation: 1.25 };

/**
 * Trazione dietro che si sente: col gas giù e lo sterzo girato il dietro perde aderenza di lato e si allarga
 * (sovrasterzo di potenza). use = quanta della tenuta delle ruote dietro si prende la spinta del motore (più
 * coppia, più marcia corta: di più; gomme migliori: di meno); sopra `from` comincia a scodare, `gain` dice
 * quanto, `max` il massimo che toglie. Solo piano: piena fino a `slow` m/s, niente da `fast` in su (sopra i 65
 * all'ora è stabile), e niente andando dritti (serve lo sterzo girato almeno di `steer` radianti per averla tutta)
 */
export const LOOSE = {
  from: 0.04,
  gain: 3,
  max: 0.7,
  slow: 11,
  fast: 18,
  steer: 0.3,
  slipLoss: 0.24,
  /** e quanto la gomma diventa più molle di lato, prima di mollare */
  soft: 0.5,
};

/**
 * La sbandata si riprende: di traverso oltre `from` radianti il muso è tirato verso dove si sta andando (k, rad/s² per
 * radiante) e il testacoda rallenta. Col freno a mano no: lì girarsi è voluto
 */
export const CATCH = { from: 0.3, k: 26, damp: 2.4, minSpeed: 5 };

/**
 * L'auto della fuga tira davanti (Phil, 24 dicembre): col gas giù in curva è il muso che si allarga, e a mollarlo di colpo
 * il dietro si alleggerisce e aiuta a chiudere. Stessa misura di LOOSE, ma tolta alle ruote davanti; `lift` è quanto si
 * toglie dietro a gas chiuso, da `liftFrom` m/s in su [proposta]
 */
export const FRONT = {
  from: 0.05,
  gain: 2,
  max: 0.42,
  slow: 13,
  fast: 24,
  slipLoss: 0.3,
  lift: 0.3,
  liftFrom: 7,
};

/** quanta aria in più prende il materasso sul tetto (toglierlo costa: shared/src/garage.ts) */
export const MATTRESS_DRAG = 1.12;

export const SEND_MS = 50;
