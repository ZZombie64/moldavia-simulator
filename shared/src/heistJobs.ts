import { hashSeed, mulberry32 } from './rng';
import type { Vec3 } from './index';
import type { HeistPrep, HeistSetup } from './heist';
import { L, T, type Txt } from './lang';

// I setup del colpo in banca nelle notti normali (docs/colpo-banca.md): il furgone delle armi che gira per la città, l'auto
// della fuga parcheggiata ogni notte in un posto diverso, il trapano nei cantieri, il tornitore a Navi. Dove sta ogni
// cosa lo decide il seme della notte: lo sanno il server, i client e la lavagna del colpo.

type P2 = [number, number];
export type JobRide = 'van' | 'auto';
export const JOB_RIDES: JobRide[] = ['van', 'auto'];

/** davanti alla saracinesca del garage: un mezzo rubato fermato qui è consegnato */
export const JOB_DROP = { x: -95.5, z: 33.5, r: 9 };
/** nel colpo l'oro caricato conta solo se l'auto è tornata: davanti al garage o dentro */
export const heistCarHome = (p: readonly number[]) =>
  Math.hypot(p[0]! - JOB_DROP.x, p[2]! - JOB_DROP.z) < JOB_DROP.r ||
  Math.hypot(p[0]! - JOB_DROP.x, p[2]! - 24) < JOB_DROP.r;
/** l'auto è finita nel lago: il bottino si ritrova qui, sulla riva del quartiere [proposta] */
export const SUNK_LOOT: [number, number, number] = [182, 0.05, -50];
export const atDrop = (p: Vec3) =>
  Math.hypot(p[0] - JOB_DROP.x, p[2] - JOB_DROP.z) < JOB_DROP.r && p[1] < 3;

// ------------------------------------------------------------ il furgone

/** il giro delle consegne: il centro delle strade, un anello (client/src/world/city/pianta) */
const LOOP: P2[] = [
  [-60, -4],
  [10, -4],
  [60, -18],
  [120, -48],
  [112, 10],
  [126, 70],
  [104, 118],
  [16, 95],
  [-6, 140],
  [-70, 132],
  [-120, 108],
  [-136, 50],
  [-130, -12],
];
/** a quanti metri dal centro tiene la destra */
const LANE = 1.8;
const STEP = 1;

export interface VanPose {
  x: number;
  z: number;
  yaw: number;
}
/** una posa per metro, con le curve ammorbidite */
export const VAN_PATH: VanPose[] = (() => {
  const raw: P2[] = [];
  LOOP.forEach((a, i) => {
    const b = LOOP[(i + 1) % LOOP.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    // la destra di chi va verso (dx, dz), con x a est e z a sud
    for (let s = 0; s < len; s += STEP)
      raw.push([a[0] + dx * s - dz * LANE, a[1] + dz * s + dx * LANE]);
  });
  const n = raw.length;
  const soft = raw.map((_, i): P2 => {
    let [x, z, w] = [0, 0, 0];
    for (let k = -7; k <= 7; k++) {
      const q = raw[(i + k + n) % n]!;
      const m = 8 - Math.abs(k);
      x += q[0] * m;
      z += q[1] * m;
      w += m;
    }
    return [x / w, z / w];
  });
  return soft.map(([x, z], i) => {
    const [a, b] = [soft[(i - 2 + n) % n]!, soft[(i + 2) % n]!];
    return { x, z, yaw: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
  });
})();

/** le fermate: l'autista scarica un po' e riparte. È lì che è facile prenderlo */
const STOPS: { at: P2; name: Txt }[] = [
  { at: [-20, -4], name: T(() => L('sul viale, in centro', 'on the avenue, downtown')) },
  { at: [112, 10], name: T(() => L('sulla strada a est', 'on the east road')) },
  { at: [5, 118], name: T(() => L('dietro il mercato, a sud', 'behind the market, south')) },
  { at: [-128, 80], name: T(() => L('vicino al garage', 'near the garage')) },
];
const nearest = ([x, z]: P2) =>
  VAN_PATH.reduce(
    (b, p, i) => {
      const d = Math.hypot(p.x - x, p.z - z);
      return d < b.d ? { d, i } : b;
    },
    { d: Infinity, i: 0 },
  ).i;
export const VAN_STOPS = STOPS.map((s) => ({ s: nearest(s.at), name: s.name }));
/** quanto sta fermo a una consegna, quanto va piano di solito e quando scappa (m/s) */
export const VAN_WAIT_MS = 22_000;
export const VAN_SPEED = 8;
export const VAN_FLEE = 13;
/** a che punto del giro comincia la notte */
export const vanStart = (seed: number) =>
  Math.floor(mulberry32(hashSeed(seed, 'colpo/van'))() * VAN_PATH.length);
/** gira circa due notti su cinque */
export const vanTonight = (seed: number) => mulberry32(hashSeed(seed, 'colpo/van-notte'))() < 0.4;
/** la zona dove sta: la fermata più vicina lungo il giro */
export const vanZone = (x: number, z: number) =>
  STOPS.reduce((b, s) =>
    Math.hypot(s.at[0] - x, s.at[1] - z) < Math.hypot(b.at[0] - x, b.at[1] - z) ? s : b,
  ).name;

// ------------------------------------------------------------ l'auto della fuga

export interface JobSpot {
  at: P2;
  yaw: number;
  name: Txt;
}
export const AUTO_SPOTS: JobSpot[] = [
  {
    at: [-87.5, -30.6],
    yaw: 0,
    name: T(() => L('nel cortile a nord del viale', 'in the yard north of the avenue')),
  },
  {
    at: [-63, -84.4],
    yaw: 0,
    name: T(() => L('fra i palazzi a nord', 'between the buildings up north')),
  },
  {
    at: [47, -142.6],
    yaw: 0,
    name: T(() => L('dietro le torri, a nord-est', 'behind the towers, north-east')),
  },
  {
    at: [77, 59.2],
    yaw: 0,
    name: T(() => L('nei cortili a est del mercato', 'in the yards east of the market')),
  },
  {
    at: [73, 135.8],
    yaw: 0,
    name: T(() => L('nell’angolo a sud-est', 'in the south-east corner')),
  },
];
export const autoSpot = (seed: number) =>
  AUTO_SPOTS[Math.floor(mulberry32(hashSeed(seed, 'colpo/auto'))() * AUTO_SPOTS.length)]!;
/** quanto ci vuole a forzarla (s) */
export const AUTO_TIME = { scassinatore: 4, chiunque: 9 };

// ------------------------------------------------------------ il trapano

export const DRILL_SPOTS: JobSpot[] = [
  {
    at: [135.6, -98.8],
    yaw: 0.6,
    name: T(() =>
      L('nel cantiere fermo a est, accanto alla baracca', 'at the dead building site, by the hut'),
    ),
  },
  {
    at: [55.4, -70.6],
    yaw: 2,
    name: T(() =>
      L(
        'ai lavori dietro il viale, fra le bobine',
        'at the roadworks behind the avenue, by the reels',
      ),
    ),
  },
  {
    at: [52.3, -132.2],
    yaw: -1,
    name: T(() => L('allo scavo vicino alle torri', 'at the dig near the towers')),
  },
];
export const drillSpot = (seed: number) =>
  DRILL_SPOTS[Math.floor(mulberry32(hashSeed(seed, 'colpo/trapano'))() * DRILL_SPOTS.length)]!;
/** «appartamento» finto del trapano, come OFFICE_APT per l'ufficio */
export const JOB_APT = 'colpo';
export const DRILL_ITEM = `${JOB_APT}:0`;

/** lo scatolone dei sacchi per cadaveri: ogni notte sul retro della farmacia [proposta] */
export const BAGS_SPOT: { at: P2; yaw: number } = { at: [47, 30.4], yaw: 0.2 };
export const BAGS_ITEM = `${JOB_APT}:1`;
/** il samovar d'oro del caveau: si trascina, come un televisore */
export const SAMOVAR_ITEM = `${JOB_APT}:2`;
/** quanti ne ha ognuno durante il colpo (Phil, 23 dicembre: massimo due) */
export const SACKS_EACH = 2;

// ------------------------------------------------------------ il tornitore

/** fuori dal cancello della fabbrica di Navi */
export const TURNER: { pos: P2; yaw: number } = { pos: [465.8, -52.6], yaw: Math.PI };
/** i silenziatori sono pronti? (la notte dopo che ha avuto il termosifone) */
export const silencersReady = (p: HeistPrep, nights: number) =>
  p.parts !== undefined && nights > p.parts && !p.done.includes('silenziatori');

// ------------------------------------------------------------ le schede della lavagna

export interface SetupCard {
  name: Txt;
  what: Txt;
  steps: Txt;
  tip: Txt;
}
export const SETUP_CARD: Record<HeistSetup, SetupCard> = {
  van: {
    name: T(() => L('Il furgone delle armi', 'The weapons van')),
    what: T(() =>
      L(
        'Pistole 9mm per tutti e la mitraglietta dell’Armato.',
        '9mm pistols for everyone, and the Gunner’s submachine gun.',
      ),
    ),
    steps: T(() =>
      L(
        'Un furgone bianco con la scritta FRIGO-SERVIS gira per la città. Fermatelo, tenete E per tirare giù l’autista e portatelo davanti al garage.',
        'A white van marked FRIGO-SERVIS drives around town. Stop it, hold E to pull the driver out, and bring it to the front of the garage.',
      ),
    ),
    tip: T(() =>
      L(
        'Si ferma alle consegne. Oppure mettetevi davanti, a piedi o di traverso con la macchina. Se sparate, scappa e chiama la milizia.',
        'It stops for deliveries. Or stand in its way, on foot or with your car across the road. If you shoot, it flees and calls the police.',
      ),
    ),
  },
  auto: {
    name: T(() => L('L’auto della fuga', 'The getaway car')),
    what: T(() =>
      L(
        'Una berlina bassa e squadrata, più veloce e più morbida della vostra. Nel colpo si usa solo questa.',
        'A low, boxy hatchback, faster and smoother than yours. It’s the only car you use in the heist.',
      ),
    ),
    steps: T(() =>
      L(
        'È parcheggiata ogni notte in un posto diverso. Tenete E per forzarla, poi guidatela fin davanti al garage.',
        'It’s parked somewhere different every night. Hold E to break in, then drive it to the front of the garage.',
      ),
    ),
    tip: T(() =>
      L(
        'Ha l’antifurto: appena parte suona e sveglia i vicini. Lo Scassinatore ci mette la metà.',
        'It has an alarm: once it starts, it wails and wakes the neighbours. The Lockpick takes half the time.',
      ),
    ),
  },
  trapano: {
    name: T(() => L('Il trapano', 'The drill')),
    what: T(() =>
      L(
        'Apre il caveau quando il codice non si può usare. Rubato una volta, resta vostro.',
        'It opens the vault when the code can’t be used. Steal it once and it’s yours to keep.',
      ),
    ),
    steps: T(() =>
      L(
        'Sta in un cantiere, giallo, sul treppiede. Prendetelo in braccio e portatelo alla base.',
        'It’s on a building site, yellow, on its tripod. Pick it up and take it to the base.',
      ),
    ),
    tip: T(() =>
      L(
        'Pesa come un termosifone: portate la macchina vicino, nel baule ci sta.',
        'It’s as heavy as a radiator: park close, it fits in the trunk.',
      ),
    ),
  },
  recon: {
    name: T(() => L('Il sopralluogo', 'The recon')),
    what: T(() =>
      L(
        'Facoltativo. Quello che fotografate è segnato nel punto esatto durante il colpo.',
        'Optional. What you photograph is marked in its exact spot during the heist.',
      ),
    ),
    steps: T(() =>
      L(
        'Di giorno la banca di Navi è aperta: entrate da clienti e tenete E davanti alle cinque cose della lista.',
        'By day the bank in Navi is open: walk in as customers and hold E in front of the five things on the list.',
      ),
    ),
    tip: T(() =>
      L(
        'Dove il pubblico non va le guardie vi sbattono fuori: aspettate che si girino.',
        'In the staff area the guards throw you out: wait until they look away.',
      ),
    ),
  },
  silenziatori: {
    name: T(() => L('I silenziatori', 'The silencers')),
    what: T(() =>
      L(
        'Facoltativi. Otto colpi a testa che non fanno scattare l’allarme.',
        'Optional. Eight shots each that don’t set off the alarm.',
      ),
    ),
    steps: T(() =>
      L(
        'Di notte il tornitore aspetta fuori dal cancello della fabbrica di Navi. Portategli un termosifone di ghisa e tornate da lui un’altra notte.',
        'At night the turner waits outside the Navi factory gate. Bring him a cast-iron radiator and come back to him another night.',
      ),
    ),
    tip: T(() =>
      L(
        'Il ponte va pagato. I termosifoni si staccano dai muri degli appartamenti, col Forte o con la chiave a tubo.',
        'You need to pay for the bridge. Radiators come off apartment walls, with the Muscle or a pipe wrench.',
      ),
    ),
  },
  sacchi: {
    name: T(() => L('I sacchi per cadaveri', 'The body bags')),
    what: T(() =>
      L(
        'Facoltativi. Due a testa: una guardia chiusa in un sacco non la nota più nessuno.',
        'Optional. Two each: once a guard is in a bag, nobody notices them any more.',
      ),
    ),
    steps: T(() =>
      L(
        'Di notte sul retro della farmacia c’è uno scatolone di sacchi neri. Prendetelo in braccio e portatelo alla base.',
        'At night there’s a box of black bags behind the pharmacy. Pick it up and take it to the base.',
      ),
    ),
    tip: T(() =>
      L(
        'Nel colpo stendete la guardia, poi tenete E sul corpo. Usateli per chi cade dove passano le altre guardie.',
        'In the heist, knock the guard out, then hold E on the body. Use them where the other guards walk by.',
      ),
    ),
  },
};
