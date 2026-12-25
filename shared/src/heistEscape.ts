import { hashSeed } from './rng';

// La fuga dalla banca di Navi quando è scattato l'allarme (docs/colpo-banca.md, «La fuga in loud»): le fasi, i posti, i
// numeri che server (server/src/fuga.ts) e client (client/src/heist/escape.ts) devono vedere uguali.

/**
 * piazza: si esce sotto il fuoco dei militi per strada · caccia: il ponte è bloccato, si gira per Navi con le volanti
 * dietro finché il blocco si apre · ponte: è libero ma sta salendo, si salta · quartiere: di qua, le ultime da seminare ·
 * seminati: si può entrare in garage
 */
export type ChasePhase = 'piazza' | 'caccia' | 'ponte' | 'quartiere' | 'seminati';
export const CHASE_PHASES: ChasePhase[] = ['piazza', 'caccia', 'ponte', 'quartiere', 'seminati'];

/** un milite dietro le volanti ferme davanti alla banca */
export interface StreetMan {
  /** quale volante lo ripara (indice di STREET_CARS) e da che lato sta */
  car: number;
  side: -1 | 1;
  hp: number;
}
export interface HeistChase {
  phase: ChasePhase;
  /** da quando dura questa fase (ora del server) */
  since: number;
  /** quanto regge ancora l'auto della fuga (0–1) */
  car: number;
  /** le volanti ferme in piazza (indici di STREET_CARS) e i militi che ci stanno dietro */
  cars: number[];
  men: Record<string, StreetMan>;
  /** quando il blocco pesante si apre (ora del server); 0: la caccia non è ancora cominciata */
  opens: number;
  /** punti segnati già presi (indici di CHASE_POINTS) */
  points: number[];
  /** blocchi leggeri già sfondati (indici di escapePlan().lights) */
  broken: number[];
  /** gomme forate da una striscia chiodata */
  flat?: boolean;
  /** l'auto è andata: dove aspetta quella di riserva (indice di SPARE_SPOTS) */
  spare?: number;
  /** si è già su quella di riserva */
  old?: boolean;
  /** ed è quella buona, pagata prima (extras.ts): come la prima, in ordine */
  fine?: boolean;
  /** la carcassa della prima auto */
  wreck?: { pos: [number, number, number]; rot: [number, number, number, number] };
}

/** un posto sulla strada: along dice se la strada lì corre lungo x o lungo z; w quanto è larga */
export interface RoadSpot {
  x: number;
  z: number;
  along: 'x' | 'z';
  w: number;
}

// ------------------------------------------------------------ la piazza

/** dove si mettono di traverso le volanti davanti alla banca, dalla parte opposta della strada; resta libera quella di qua */
export const STREET_CARS = [
  { x: 420, z: -54.6 },
  { x: 428, z: -54.2 },
  { x: 436, z: -54.6 },
  { x: 444, z: -54.2 },
];
/** dove sta il milite: accovacciato dietro la volante (la banca è a nord, verso -z); per sparare sbuca da un capo */
export const streetPost = (m: Pick<StreetMan, 'car' | 'side'>, up = false) => {
  const c = STREET_CARS[m.car]!;
  return { x: c.x + m.side * (up ? 2.9 : 1.4), z: c.z + (up ? 0.9 : 1.6) };
};
/** quanto regge un milite in strada, in piazza o sceso da una volante: quattro colpi di pistola da soli */
export const STREET_HP = 140;
/** e quanto fanno male i suoi colpi alle persone, rispetto a prima [raddoppiati: Phil, 25 dicembre]; all'auto come prima */
export const STREET_HURT = 2;
/** quanti sono: pochi se si è da soli */
export const streetMen = (crew: number) => Math.min(6, crew + 2);
/** si alza a sparare e torna giù: uguale per tutti, dall'ora del server */
export const streetUp = (k: string, now: number) => (now + (hashSeed(5, k) % 5000)) % 5200 < 3000;
/** i nomi dei militi in piazza (quelli delle volanti che girano li dà la stanza: m0, m1…) */
export const isStreetMan = (k: string) => k.startsWith('via');
/** oltre questa distanza dalla banca, chi scappa ha lasciato la piazza */
export const PIAZZA_R = 55;

// ------------------------------------------------------------ la caccia

/** il blocco pesante: prima del ponte, appena passata la strada del molo */
export const HEAVY_BLOCK: RoadSpot = { x: 308, z: -58, along: 'x', w: 17 };
/** l'imbocco del ponte: da qui si misura quanto manca */
export const BRIDGE_HEAD = { x: 300, z: -58 };
/** quanto ci mette Prigozhin a far aprire il blocco, quanto lo accorcia un punto segnato, e il minimo che resta */
export const holdMs = (crew: number) => 95000 + 5000 * Math.min(5, crew);
export const POINT_MS = 20000;
export const POINT_LEFT_MS = 6000;
export const POINT_R = 9;
/** i punti segnati: tutti lungo i due anelli che si possono girare (molo–case–mezzo–collina) */
export const CHASE_POINTS = [
  { x: 322, z: 84 },
  { x: 410, z: 78 },
  { x: 362, z: 187 },
  { x: 348, z: -2 },
];
/**
 * I blocchi leggeri (di traverso alla strada: si sfondano, ma l'auto ne risente) e le strisce chiodate (mezza strada:
 * si scansano). Anche senza sfondare niente si arriva dalla banca a tutti i punti e al ponte: lo controlla la prova.
 * side: da che parte della strada sta la striscia
 */
export interface EscapePlan {
  lights: RoadSpot[];
  spikes: (RoadSpot & { side: -1 | 1 })[];
}
const PLANS: EscapePlan[] = [
  {
    lights: [
      { x: 366, z: -58, along: 'x', w: 12 },
      { x: 322, z: 52, along: 'z', w: 7 },
    ],
    spikes: [
      { x: 322, z: -30, along: 'z', w: 7, side: 1 },
      { x: 410, z: 40, along: 'z', w: 8, side: -1 },
    ],
  },
  {
    lights: [
      { x: 410, z: -28, along: 'z', w: 8 },
      { x: 322, z: 48, along: 'z', w: 7 },
    ],
    spikes: [
      { x: 376, z: -2, along: 'x', w: 7, side: -1 },
      { x: 350, z: -58, along: 'x', w: 12, side: 1 },
    ],
  },
  {
    lights: [
      { x: 322, z: -28, along: 'z', w: 7 },
      { x: 376, z: -2, along: 'x', w: 7 },
    ],
    spikes: [
      { x: 410, z: 34, along: 'z', w: 8, side: 1 },
      { x: 388, z: -58, along: 'x', w: 12, side: -1 },
    ],
  },
];
export const ESCAPE_PLANS = PLANS;
export const escapePlan = (seed: number) => PLANS[hashSeed(seed, 'fuga') % PLANS.length]!;
/** il punto (u lungo la strada, v di traverso) visto da un posto sulla strada */
export const onSpot = (s: RoadSpot, x: number, z: number) =>
  s.along === 'x' ? { u: x - s.x, v: z - s.z } : { u: z - s.z, v: x - s.x };
/** la striscia sta fra il centro e un bordo della strada */
export const spikeV = (s: EscapePlan['spikes'][number]) => ({
  at: (s.side * s.w) / 4,
  half: s.w / 4,
});
/** sotto questa velocità (m/s) un blocco leggero ferma l'auto, sopra vola via */
export const SMASH_SPEED = 5.5;

// ------------------------------------------------------------ l'auto

/** quanto le toglie ogni cosa (0–1) */
export const CAR_HURT = { shot: 0.014, light: 0.05, spikes: 0.08, crash: 0.009, crashMax: 0.08 };
/** quella di riserva non si ferma mai del tutto: se no si resterebbe a piedi per sempre */
export const OLD_CAR_MIN = 0.12;
/** quanto tira ancora il motore: fino a 0,6 niente, poi sempre meno, a zero è ferma */
export const carPull = (k: number) => (k <= 0 ? 0 : Math.min(1, 0.45 + (0.55 * k) / 0.6));
/** le auto di riserva: accostate, fuori dalle strade che si girano; le prime tre a Navi, le altre nel quartiere */
export const SPARE_SPOTS: { x: number; z: number; yaw: number }[] = [
  { x: 324.6, z: 24, yaw: Math.PI / 2 },
  { x: 413, z: -92, yaw: Math.PI / 2 },
  { x: 440, z: 0.4, yaw: 0 },
  { x: 150.7, z: -47.7, yaw: 0.14 },
  { x: 36.2, z: -6.6, yaw: 0.27 },
];
export const SPARE_R = 2.9;

// ------------------------------------------------------------ il ponte e il quartiere

/** il ponte comincia a salire quando si è a questa distanza, o comunque dopo un po' */
export const BRIDGE_NEAR = 85;
export const BRIDGE_WAIT_MS = 30000;
/** di qua: quanto dura almeno, dopo quanto che non vi vedono siete liberi, e quanto al massimo */
export const SHAKE = { min: 30000, lost: 10000, max: 150000 };
/** quante volanti insieme vi stanno dietro nella fuga: tante (Phil, 25 dicembre), dai compiti diversi (npc/pursuit.ts) */
export const chaseCars = (crew: number) => Math.min(6, 2 + crew);
/**
 * E nelle notti normali: a inseguimento cominciato chiedono rinforzi per radio, uno ogni tanto, finché sono così tante.
 * `most`: quanti rinforzi al massimo per ogni inseguimento; `calm`: dopo quanto che nessuno insegue si ricomincia da capo
 */
export const streetCars = (crew: number) => (crew <= 1 ? 2 : crew <= 3 ? 3 : 4);
export const BACKUP = { every: 9000, most: 6, calm: 30000 };
