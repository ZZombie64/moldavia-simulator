import { hashSeed, mulberry32 } from './rng';
import type { Vec3 } from './index';
import type { GunWork, HeistPrep, HeistSetup } from './heist';
import { L, T, pick, type Txt } from './lang';
import { PLACES } from './places';
import type { ItemKind } from './items';

// I setup del colpo in banca nelle notti normali (docs/colpo-banca.md): il furgone delle armi che gira per la città, l'auto
// della fuga parcheggiata ogni notte in un posto diverso, il trapano nei cantieri, il tornitore a Navi. Dove sta ogni
// cosa lo decide il seme della notte: lo sanno il server, i client e la lavagna del colpo.
// Ogni setup ha più strade (Phil, 24 dicembre: «troppo lineari e guidati»): ne basta una, e quella più comoda di solito
// costa qualcosa nel colpo. La lavagna dice le voci che girano (setupRumor), non il punto: il punto si segna da vicino.

type P2 = [number, number];
export type JobRide = 'van' | 'auto' | 'moto';
export const JOB_RIDES: JobRide[] = ['van', 'auto', 'moto'];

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
  {
    at: [-20, -4],
    name: T(() =>
      L('sul viale, in centro', 'on the avenue, downtown', 'por la avenida, en el centro'),
    ),
  },
  {
    at: [112, 10],
    name: T(() => L('sulla strada a est', 'on the east road', 'por la carretera del este')),
  },
  {
    at: [5, 118],
    name: T(() =>
      L('dietro il mercato, a sud', 'behind the market, south', 'detrás del mercado, al sur'),
    ),
  },
  { at: [-128, 80], name: T(() => L('vicino al garage', 'near the garage', 'cerca del garaje')) },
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
    name: T(() =>
      L(
        'nel cortile a nord del viale',
        'in the yard north of the avenue',
        'en el patio al norte de la avenida',
      ),
    ),
  },
  {
    at: [-63, -84.4],
    yaw: 0,
    name: T(() =>
      L('fra i palazzi a nord', 'between the buildings up north', 'entre los bloques del norte'),
    ),
  },
  {
    at: [47, -142.6],
    yaw: 0,
    name: T(() =>
      L(
        'dietro le torri, a nord-est',
        'behind the towers, north-east',
        'detrás de las torres, al noreste',
      ),
    ),
  },
  {
    at: [77, 59.2],
    yaw: 0,
    name: T(() =>
      L(
        'nei cortili a est del mercato',
        'in the yards east of the market',
        'en los patios al este del mercado',
      ),
    ),
  },
  {
    at: [73, 135.8],
    yaw: 0,
    name: T(() => L('nell’angolo a sud-est', 'in the south-east corner', 'en la esquina sureste')),
  },
];
export const autoSpot = (seed: number) =>
  AUTO_SPOTS[Math.floor(mulberry32(hashSeed(seed, 'colpo/auto'))() * AUTO_SPOTS.length)]!;
/** quanto ci vuole a forzarla (s); con le pinze prima si tagliano i fili dell'antifurto: più lento, ma non suona [proposta] */
export const AUTO_TIME = { scassinatore: 4, chiunque: 9, fili: 6 };

// ------------------------------------------------------------ la moto del quinto

/** una vecchia moto col sidecar, dove la lascia il padrone: serve solo se si è in cinque [proposta] */
export const MOTO_SPOTS: JobSpot[] = [
  {
    at: [-51.7, -95.7],
    yaw: 0,
    name: T(() =>
      L(
        'sotto un albero accanto al palazzo 3, a nord',
        'under a tree by block 3, up north',
        'bajo un árbol junto al bloque 3, al norte',
      ),
    ),
  },
  {
    at: [88.3, 70.5],
    yaw: 0,
    name: T(() =>
      L(
        'sul sentiero dietro i palazzi, a est del mercato',
        'on the path behind the blocks, east of the market',
        'en el sendero detrás de los bloques, al este del mercado',
      ),
    ),
  },
  {
    at: [-75.5, -30.6],
    yaw: 0,
    name: T(() =>
      L(
        'sul prato dietro il palazzo 4',
        'on the grass behind block 4',
        'en el césped detrás del bloque 4',
      ),
    ),
  },
  {
    at: [-28.5, 51.5],
    yaw: 0,
    name: T(() =>
      L('nel cortile del palazzo 11', 'in the yard of block 11', 'en el patio del bloque 11'),
    ),
  },
];
export const motoSpot = (seed: number) =>
  MOTO_SPOTS[Math.floor(mulberry32(hashSeed(seed, 'colpo/moto'))() * MOTO_SPOTS.length)]!;
/** quanto ci vuole a collegare i fili (s); poi il motore sveglia i vicini lo stesso [proposta] */
export const MOTO_TIME = { scassinatore: 3, chiunque: 6 };
/** nel colpo aspetta qui, fuori dal garage; `apt` finto della moto del colpo */
export const HEIST_MOTO = 'moto';
export const MOTO_HOME: { pos: Vec3; yaw: number } = { pos: [-99.6, 0, 32.4], yaw: -Math.PI / 2 };

// ------------------------------------------------------------ il trapano

export const DRILL_SPOTS: JobSpot[] = [
  {
    at: [135.6, -98.8],
    yaw: 0.6,
    name: T(() =>
      L(
        'nel cantiere fermo a est, accanto alla baracca',
        'at the dead building site, by the hut',
        'en la obra parada del este, junto a la caseta',
      ),
    ),
  },
  {
    at: [55.4, -70.6],
    yaw: 2,
    name: T(() =>
      L(
        'ai lavori dietro il viale, fra le bobine',
        'at the roadworks behind the avenue, by the reels',
        'en las obras detrás de la avenida, entre las bobinas',
      ),
    ),
  },
  {
    at: [52.3, -132.2],
    yaw: -1,
    name: T(() =>
      L(
        'allo scavo vicino alle torri',
        'at the dig near the towers',
        'en la zanja cerca de las torres',
      ),
    ),
  },
];
export const drillSpot = (seed: number) =>
  DRILL_SPOTS[Math.floor(mulberry32(hashSeed(seed, 'colpo/trapano'))() * DRILL_SPOTS.length)]!;
/** in un altro cantiere ce n'è uno vecchio: buca, ma piano e s'inceppa [proposta] */
export const oldDrillSpot = (seed: number) => {
  const rest = DRILL_SPOTS.filter((s) => s !== drillSpot(seed));
  return rest[Math.floor(mulberry32(hashSeed(seed, 'colpo/vecchio'))() * rest.length)]!;
};
/** col trapano vecchio: quanto ci mette in più, e quanto prima s'inceppa */
export const OLD_DRILL = { slow: 1.35, jam: 0.7 };

// ------------------------------------------------------------ le altre strade

/** la cassa di pistole dei contrabbandieri: al posto del furgone, ma con meno munizioni di scorta [proposta] */
export const CRATE_SPOTS: JobSpot[] = [
  {
    at: [309.9, -127.4],
    yaw: 0.3,
    name: T(() =>
      L(
        'al porto di Navi, sotto un telone',
        'at the Navi docks, by a tarpaulin',
        'en el puerto de Navi, bajo una lona',
      ),
    ),
  },
  {
    at: [311, -172.6],
    yaw: 1.2,
    name: T(() =>
      L(
        'in fondo alla banchina di Navi',
        'at the far end of the Navi quay',
        'al final del muelle de Navi',
      ),
    ),
  },
  {
    at: [129.6, -71.5],
    yaw: 0.4,
    name: T(() =>
      L(
        'all’autobus abbandonato, a est',
        'at the abandoned bus, out east',
        'junto al autobús abandonado, al este',
      ),
    ),
  },
];
export const crateSpot = (seed: number) =>
  CRATE_SPOTS[Math.floor(mulberry32(hashSeed(seed, 'colpo/cassa'))() * CRATE_SPOTS.length)]!;
/** c'è sempre quando il furgone non gira, e a volte anche insieme: le armi si possono cercare ogni notte */
export const crateTonight = (seed: number) =>
  !vanTonight(seed) || mulberry32(hashSeed(seed, 'colpo/cassa-notte'))() < 0.35;

/** lo scatolone dei sacchi per cadaveri: dietro la farmacia, o dietro la chiesa di Navi per i funerali [proposta] */
export const BAGS_SPOTS: JobSpot[] = [
  {
    at: [47, 30.4],
    yaw: 0.2,
    name: T(() => L('dietro la farmacia', 'behind the pharmacy', 'detrás de la farmacia')),
  },
  {
    at: [469.5, 241],
    yaw: 1.4,
    name: T(() =>
      L('dietro la chiesa di Navi', 'behind the church in Navi', 'detrás de la iglesia de Navi'),
    ),
  },
];
export const bagsSpot = (seed: number) =>
  BAGS_SPOTS[Math.floor(mulberry32(hashSeed(seed, 'colpo/sacchi'))() * BAGS_SPOTS.length)]!;

// ------------------------------------------------------------ la roba dei setup, da portare alla base

/** «appartamento» finto della roba dei setup, come OFFICE_APT per l'ufficio */
export const JOB_APT = 'colpo';
export const DRILL_ITEM = `${JOB_APT}:0`;
export const BAGS_ITEM = `${JOB_APT}:1`;
/** il samovar d'oro del caveau: si trascina, come un televisore */
export const SAMOVAR_ITEM = `${JOB_APT}:2`;
export const CRATE_ITEM = `${JOB_APT}:3`;
/** le piante della banca, sul tavolo del consiglio in municipio: valgono tutte e cinque le foto [proposta] */
export const PLANS_ITEM = `${JOB_APT}:4`;
export const OLD_DRILL_ITEM = `${JOB_APT}:5`;
/** quanti ne ha ognuno durante il colpo (Phil, 23 dicembre: massimo due) */
export const SACKS_EACH = 2;

/** la strada più comoda, che nel colpo si paga (HeistPrep.how) */
export type SetupWay = 'cassa' | 'vecchio';
export interface JobItem {
  kind: ItemKind;
  /** quale setup chiude quando arriva alla base */
  what: HeistSetup;
  way?: SetupWay;
}
export const JOB_ITEMS: Record<string, JobItem> = {
  [DRILL_ITEM]: { kind: 'trapanoCaveau', what: 'trapano' },
  [OLD_DRILL_ITEM]: { kind: 'trapanoVecchio', what: 'trapano', way: 'vecchio' },
  [BAGS_ITEM]: { kind: 'sacchiCadaveri', what: 'sacchi' },
  [CRATE_ITEM]: { kind: 'cassaArmi', what: 'van', way: 'cassa' },
  [PLANS_ITEM]: { kind: 'pianteBanca', what: 'recon' },
};
/** dove sta stanotte ogni pezzo, e a quanto da terra; chi non c'è stanotte manca */
export function jobItemsTonight(seed: number) {
  const m = PLACES.municipio;
  const [c, s] = [Math.cos(m.yaw), Math.sin(m.yaw)];
  const [lx, lz] = [-0.1, -12.4];
  const out: { id: string; at: P2; y: number; yaw: number }[] = [
    { id: DRILL_ITEM, ...drillSpot(seed), y: 0.05 },
    { id: OLD_DRILL_ITEM, ...oldDrillSpot(seed), y: 0.05 },
    { id: BAGS_ITEM, ...bagsSpot(seed), y: 0.05 },
    { id: PLANS_ITEM, at: [m.x + lx * c + lz * s, m.z - lx * s + lz * c], y: 1.66, yaw: m.yaw },
  ];
  if (crateTonight(seed)) out.push({ id: CRATE_ITEM, ...crateSpot(seed), y: 0.05 });
  return out;
}

// ------------------------------------------------------------ il tornitore

/** fuori dal cancello della fabbrica di Navi */
export const TURNER: { pos: P2; yaw: number } = { pos: [465.8, -52.6], yaw: Math.PI };
/** senza aspettare: li ha già fatti per un altro, e si fa pagare [valore proposto] */
export const TURNER_PRICE = 800;
/** cosa gli si chiede: silenziatori o mirini. Chi non ha scelto tiene quello che ha, o i silenziatori */
export const gunWork = (p: HeistPrep): GunWork =>
  p.order ?? (p.done.includes('mirini') ? 'mirini' : 'silenziatori');
/** ha avuto il termosifone, e il lavoro non è ancora stato ritirato: non si cambia più idea */
export const turnerBusy = (p: HeistPrep) => p.parts !== undefined && !p.done.includes(gunWork(p));
/** il lavoro è pronto? (la notte dopo che ha avuto il termosifone) */
export const workReady = (p: HeistPrep, nights: number) => turnerBusy(p) && nights > p.parts!;

// ------------------------------------------------------------ le schede della lavagna

export interface SetupCard {
  name: Txt;
  what: Txt;
  /** le strade: ne basta una */
  ways: Txt[];
}
export const SETUP_CARD: Record<HeistSetup, SetupCard> = {
  van: {
    name: T(() => L('Le armi', 'The guns', 'Las armas')),
    what: T(() =>
      L(
        'Pistole 9mm per tutti e la mitraglietta dell’Armato.',
        '9mm pistols for everyone, and the Gunman’s submachine gun.',
        'Pistolas de 9 mm para todos y el subfusil del Pistolero.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Il furgone FRIGO-SERVIS, quando gira: sotto le cassette ha armi e munizioni a volontà. L’autista ha paura degli spari e il telefono facile.',
          'The FRIGO-SERVIS van, when it’s out: guns and plenty of ammo under the crates. The driver fears gunfire and is quick to call.',
          'La furgoneta FRIGO-SERVIS, cuando circula: bajo las cajas lleva armas y munición de sobra. Al conductor le asustan los tiros y llama enseguida.',
        ),
      ),
      T(() =>
        L(
          'Una cassa verde dei contrabbandieri, da portare via a braccia. Le armi ci sono, ma con metà delle munizioni di scorta.',
          'A smugglers’ green crate, carried off by hand. The guns are there, but with half the spare ammo.',
          'Una caja verde de los contrabandistas, que se lleva a pulso. Las armas están, pero con la mitad de munición de reserva.',
        ),
      ),
    ],
  },
  auto: {
    name: T(() => L('L’auto della fuga', 'The getaway car', 'El coche de la fuga')),
    what: T(() =>
      L(
        'Una berlina bassa e squadrata, più veloce e più morbida della vostra. Nel colpo si usa solo questa.',
        'A low, boxy saloon, faster and smoother than yours. It’s the only car you use in the heist.',
        'Una berlina baja y cuadrada, más rápida y más suave que la vuestra. En el golpe solo se usa esta.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Di forza: si fa in fretta, lo Scassinatore ancora di più. Ma l’antifurto sveglia i vicini.',
          'By force: it’s quick, quicker still for the Lockpicker. But the alarm wakes the neighbours.',
          'Por la fuerza: es rápido, y con el Cerrajero aún más. Pero la alarma despierta a los vecinos.',
        ),
      ),
      T(() =>
        L(
          'Con le pinze addosso: prima si tagliano i fili. Ci vuole di più, e non se ne accorge nessuno.',
          'With the pliers on you: cut the wires first. It takes longer, and nobody notices.',
          'Con los alicates encima: primero se cortan los cables. Se tarda más y nadie se entera.',
        ),
      ),
    ],
  },
  moto: {
    name: T(() => L('La moto del quinto', 'The fifth one’s bike', 'La moto del quinto')),
    what: T(() =>
      L(
        'Serve solo se siete in cinque: in auto ci si sta in quattro. Il quinto carica l’oro nel sidecar e scappa con quella. Se poi il colpo riesce, Ponchutov ne vende una anche a voi.',
        'Only needed if there are five of you: the car seats four. The fifth loads gold into the sidecar and escapes on it. Pull the heist off and Ponchutov will sell you one of your own.',
        'Solo hace falta si sois cinco: en el coche caben cuatro. El quinto carga el oro en el sidecar y huye con ella. Si el golpe sale bien, Ponchutov os vende una.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Una vecchia moto verde col sidecar, lasciata fuori la notte. Si collegano i fili in un attimo, ma il motore lo sentono tutti.',
          'An old green motorbike with a sidecar, left outside at night. Hot-wiring it is quick, but everyone hears the engine.',
          'Una vieja moto verde con sidecar, que pasa la noche en la calle. Se le hace el puente en un momento, pero el motor lo oye todo el mundo.',
        ),
      ),
    ],
  },
  trapano: {
    name: T(() => L('Il trapano', 'The drill', 'El taladro')),
    what: T(() =>
      L(
        'Apre la porta corazzata, e il caveau. Rubato una volta, resta vostro finché non lo usate.',
        'It opens the armoured door, and the vault. Steal it once and it’s yours until you use it.',
        'Abre la puerta acorazada y la cámara. Una vez robado, es vuestro hasta que lo uséis.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Quello nuovo, coi piedi gialli.',
          'The new one, with yellow legs.',
          'El nuevo, con los pies amarillos.',
        ),
      ),
      T(() =>
        L(
          'Quello vecchio, tutto ruggine: buca lo stesso, ma ci mette un terzo in più e s’inceppa spesso.',
          'The old one, all rust: it still drills, but takes a third longer and jams a lot.',
          'El viejo, todo óxido: perfora igual, pero tarda un tercio más y se atasca mucho.',
        ),
      ),
    ],
  },
  recon: {
    name: T(() => L('Il sopralluogo', 'The recon', 'El reconocimiento')),
    what: T(() =>
      L(
        'Facoltativo. Quello che conoscete della banca è segnato nel punto esatto durante il colpo.',
        'Optional. What you know about the bank is marked in its exact spot during the heist.',
        'Opcional. Lo que sepáis del banco sale marcado en su sitio exacto durante el golpe.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Di giorno, da clienti: cinque foto. Dove il pubblico non va, le guardie vi sbattono fuori.',
          'By day, as customers: five photos. In the staff area the guards throw you out.',
          'De día, como clientes: cinco fotos. Donde no entra el público, los guardias os echan.',
        ),
      ),
      T(() =>
        L(
          'Di notte, in municipio: sul tavolo del consiglio ci sono le piante della banca, con tutto segnato. Il custode ha il sonno leggero.',
          'By night, in the town hall: the bank’s plans are on the council table, with everything on them. The caretaker is a light sleeper.',
          'De noche, en el ayuntamiento: en la mesa del pleno están los planos del banco, con todo marcado. El conserje tiene el sueño ligero.',
        ),
      ),
    ],
  },
  silenziatori: {
    name: T(() => L('I silenziatori', 'The silencers', 'Los silenciadores')),
    what: T(() =>
      L(
        'Facoltativi, per fare piano. Otto colpi a testa che non fanno scattare l’allarme. O questi o i mirini.',
        'Optional, for going in quiet. Eight shots each that don’t set off the alarm. Either these or the sights.',
        'Opcionales, para ir en silencio. Ocho disparos por cabeza que no hacen saltar la alarma. O estos o las miras.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Il tornitore, fuori dalla fabbrica di Navi, li fa con un termosifone di ghisa. Gratis, ma ci lavora fino a un’altra notte.',
          'The turner, outside the Navi factory, makes them from a cast-iron radiator. Free, but it takes him until another night.',
          'El tornero, fuera de la fábrica de Navi, los hace con un radiador de hierro fundido. Gratis, pero tarda hasta otra noche.',
        ),
      ),
      T(() =>
        L(
          'Ne ha già un paio pronti per un altro cliente: con 800 lei ha cambiato cliente.',
          'He already has a few ready for another client: for 800 lei, he has a new client.',
          'Ya tiene un par listos para otro cliente: por 800 lei, cambia de cliente.',
        ),
      ),
    ],
  },
  mirini: {
    name: T(() => L('I mirini', 'The sights', 'Las miras')),
    what: T(() =>
      L(
        'Facoltativi, per fare rumore. Punto rosso sulla pistola, olografico sulla mitraglietta, e le canne ripassate al tornio: le armi di tutti fanno il 20% di danno in più. O questi o i silenziatori.',
        'Optional, for going in loud. A red dot on the pistol, a holo sight on the SMG, and the barrels trued up on the lathe: everyone’s guns do 20% more damage. Either these or the silencers.',
        'Opcionales, para ir a tiros. Punto rojo en la pistola, holográfica en el subfusil, y los cañones repasados al torno: las armas de todos hacen un 20% más de daño. O estas o los silenciadores.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Il tornitore, fuori dalla fabbrica di Navi: gli serve un termosifone di ghisa per gli attacchi. Gratis, ma ci lavora fino a un’altra notte.',
          'The turner, outside the Navi factory: he needs a cast-iron radiator for the mounts. Free, but it takes him until another night.',
          'El tornero, fuera de la fábrica de Navi: necesita un radiador de hierro fundido para las monturas. Gratis, pero tarda hasta otra noche.',
        ),
      ),
      T(() =>
        L(
          'Un paio li ha nel cassetto, «venuti via da un tribunale». Con 800 lei sono vostri subito.',
          'He keeps a pair in the drawer, “fell off a courthouse”. For 800 lei they’re yours right away.',
          'Tiene un par en el cajón, «se cayeron de un juzgado». Por 800 lei son vuestras al momento.',
        ),
      ),
    ],
  },
  sacchi: {
    name: T(() => L('I sacchi per cadaveri', 'The body bags', 'Las bolsas para cadáveres')),
    what: T(() =>
      L(
        'Facoltativi. Due a testa: una guardia chiusa in un sacco non la nota più nessuno.',
        'Optional. Two each: once a guard is in a bag, nobody notices them any more.',
        'Opcionales. Dos por cabeza: a un guardia metido en una bolsa ya no lo ve nadie.',
      ),
    ),
    ways: [
      T(() =>
        L(
          'Uno scatolone di sacchi neri, lasciato fuori di notte da chi ne usa tanti.',
          'A box of black bags, left outside at night by people who use a lot of them.',
          'Un cajón de bolsas negras, que deja fuera de noche quien gasta muchas.',
        ),
      ),
    ],
  },
};

/** due posti, uno vero e uno no, in ordine a caso: «qua, o forse là» */
function twoSpots(seed: number, key: string, all: JobSpot[], real: JobSpot) {
  const r = mulberry32(hashSeed(seed, `colpo/voce-${key}`));
  const rest = all.filter((s) => s !== real);
  const two = [real, rest[Math.floor(r() * rest.length)]!];
  return (r() < 0.5 ? two : two.reverse()).map((s) => pick(s.name)) as [string, string];
}
/** le voci di stanotte su un setup (lingua di chi legge); null se non se ne sa niente di nuovo */
export function setupRumor(what: HeistSetup, seed: number): string | null {
  if (what === 'van') {
    const out: string[] = [];
    if (vanTonight(seed))
      out.push(
        L(
          'Il furgone stanotte lavora.',
          'The van is working tonight.',
          'La furgoneta trabaja esta noche.',
        ),
      );
    if (crateTonight(seed)) {
      const [a, b] = twoSpots(seed, 'cassa', CRATE_SPOTS, crateSpot(seed));
      out.push(
        L(
          `Una cassa verde l’hanno vista ${a}; c’è chi dice ${b}.`,
          `A green crate was seen ${a}; some say ${b}.`,
          `Han visto una caja verde ${a}; hay quien dice ${b}.`,
        ),
      );
    }
    return out.join(' ');
  }
  if (what === 'auto') {
    const [a, b] = twoSpots(seed, 'auto', AUTO_SPOTS, autoSpot(seed));
    return L(
      `Il padrone la lascia ${a}, o forse ${b}.`,
      `The owner leaves it ${a}, or maybe ${b}.`,
      `El dueño lo deja ${a}, o quizá ${b}.`,
    );
  }
  if (what === 'moto') {
    const [a, b] = twoSpots(seed, 'moto', MOTO_SPOTS, motoSpot(seed));
    return L(
      `Una moto col sidecar l’hanno sentita ${a}; o forse ${b}.`,
      `Someone heard a sidecar motorbike ${a}; or maybe ${b}.`,
      `Han oído una moto con sidecar ${a}; o quizá ${b}.`,
    );
  }
  if (what === 'trapano') {
    const two = DRILL_SPOTS.filter((s) => s === drillSpot(seed) || s === oldDrillSpot(seed));
    return L(
      `Ce n’è uno ${pick(two[0]!.name)}, e uno ${pick(two[1]!.name)}. Quale sia quello buono non lo sa nessuno.`,
      `There’s one ${pick(two[0]!.name)}, and one ${pick(two[1]!.name)}. Nobody knows which is the good one.`,
      `Hay uno ${pick(two[0]!.name)}, y otro ${pick(two[1]!.name)}. Cuál es el bueno no lo sabe nadie.`,
    );
  }
  if (what === 'sacchi')
    return L(
      `Stanotte lo scatolone è ${pick(BAGS_SPOTS[0]!.name)}, oppure ${pick(BAGS_SPOTS[1]!.name)}.`,
      `Tonight the box is ${pick(BAGS_SPOTS[0]!.name)}, or ${pick(BAGS_SPOTS[1]!.name)}.`,
      `Esta noche el cajón está ${pick(BAGS_SPOTS[0]!.name)}, o ${pick(BAGS_SPOTS[1]!.name)}.`,
    );
  return null;
}
