import { L, tl } from './lang';
import type { GarageLevel } from './garage';

// I pezzi della macchina della banda (docs/auto/README.md): si comprano da Ponchutov con la cassa della banda,
// si vedono montati e cambiano come va. Descritti qui una volta sola, per client e server; carStats() dà i
// numeri finali. Si salvano per nome (GangState.carParts), mai per posizione. Nomi, effetti e prezzi: [proposta].
// [deciso da Phil, 15 dicembre] I pezzi si devono sentire tanto: fra di serie e livello 3 c'è un'altra macchina
// (motore 3 circa +66% di coppia, ruote 3 +50% di aderenza e freni); gli ammortizzatori buoni fermano l'ondeggiare
// (damp); lo spoiler non toglie velocità. I numeri esatti restano da tarare in gioco.

/** dove va un pezzo: uno solo montato per posto */
export type PartSlot =
  | 'motore'
  | 'marmitta'
  | 'ruote'
  | 'ammortizzatori'
  | 'spoiler'
  | 'minigonne'
  | 'paraurti'
  | 'paraurti-dietro'
  | 'presa';

export const PART_SLOTS: readonly PartSlot[] = [
  'motore',
  'marmitta',
  'ruote',
  'ammortizzatori',
  'spoiler',
  'minigonne',
  'paraurti',
  'paraurti-dietro',
  'presa',
];
/** quelli che hanno un pezzo di serie e tre livelli; gli altri sono pezzi della scocca, da soli */
export const LEVEL_SLOTS: readonly PartSlot[] = ['motore', 'marmitta', 'ruote', 'ammortizzatori'];

/** cosa cambia un pezzo; quelli montati si combinano (moltiplicano, o si sommano dove è scritto) */
export interface PartEffect {
  /** coppia del motore */
  torque?: number;
  /** giri in più prima del limitatore (si sommano) */
  revs?: number;
  /** aderenza delle gomme */
  grip?: number;
  /** freni */
  brake?: number;
  /** molle e ammortizzatori più duri: meno tuffo, meno rollio */
  stiff?: number;
  /** barre antirollio */
  antiroll?: number;
  /** assetto più basso, in metri (si sommano; al massimo 3 cm) */
  lower?: number;
  /** resistenza dell'aria */
  drag?: number;
  /** spinta verso il basso del dietro, N per (m/s)² (si sommano) */
  downforce?: number;
  /** quanto si sente di notte il motore */
  noise?: number;
  /** chili in più (si sommano) */
  mass?: number;
  /** ammortizzatori: quanto frenano l'ondeggiare della scocca (1 = di serie; più alto, si ferma prima) */
  damp?: number;
}

export interface CarPart {
  id: string;
  slot: PartSlot;
  /** 0 = di serie (gratis, sempre suo); poi 1–3 per i posti a livelli, 1 per la scocca */
  level: number;
  name: string;
  desc: string;
  price: number;
  /** da che garage in su si monta (locks.ts): i livelli 2 dall'officina, i 3 dal capannone */
  garage?: GarageLevel;
  /** come si vede: la variante del modello (motore, marmitta, ruota, molla) */
  look: string;
  effect: PartEffect;
}

type PartText = { name: string; desc: string };
const part = (p: CarPart, en: PartText, es: PartText) => tl(p, en, es);

export const CAR_PARTS: CarPart[] = [
  // ---- motore: si vede a cofano aperto
  part(
    {
      id: 'motore-0',
      slot: 'motore',
      level: 0,
      name: 'Motore di serie',
      desc: 'Un 1.2 stanco, sporco d’olio',
      price: 0,
      look: 'serie',
      effect: {},
    },
    { name: 'Stock engine', desc: 'A tired 1.2, covered in oil' },
    { name: 'Motor de serie', desc: 'Un 1.2 cansado, lleno de aceite' },
  ),
  part(
    {
      id: 'motore-1',
      slot: 'motore',
      level: 1,
      name: 'Motore rifatto',
      desc: 'Fasce e guarnizioni nuove: tira di nuovo',
      price: 300,
      look: 'rifatto',
      effect: { torque: 1.2 },
    },
    { name: 'Rebuilt engine', desc: 'New rings and gaskets: it pulls again' },
    { name: 'Motor reconstruido', desc: 'Segmentos y juntas nuevos: vuelve a tirar' },
  ),
  part(
    {
      id: 'motore-2',
      slot: 'motore',
      level: 2,
      name: 'Motore elaborato',
      desc: 'Carburatore grosso e filtro sportivo',
      price: 700,
      garage: 2,
      look: 'elaborato',
      effect: { torque: 1.4, revs: 300, noise: 1.1 },
    },
    { name: 'Tuned engine', desc: 'Big carburettor and a sports filter' },
    { name: 'Motor preparado', desc: 'Carburador grande y filtro deportivo' },
  ),
  part(
    {
      id: 'motore-3',
      slot: 'motore',
      level: 3,
      name: 'Motore grosso',
      desc: 'Un 1.6 lucido, due carburatori. Pesa',
      price: 1400,
      garage: 3,
      look: 'grosso',
      effect: { torque: 1.66, revs: 500, noise: 1.2, mass: 60 },
    },
    { name: 'Big engine', desc: 'A shiny 1.6, twin carburettors. It’s heavy' },
    { name: 'Motor grande', desc: 'Un 1.6 reluciente, dos carburadores. Pesa' },
  ),
  // ---- marmitta: terminale e tubo sotto la coda; cambia il suono e il rumore di notte. Di partenza è bucata
  // (rumorosa e fiacca): quella di serie, nuova, è il primo acquisto
  part(
    {
      id: 'marmitta-0',
      slot: 'marmitta',
      level: 0,
      name: 'Marmitta bucata',
      desc: 'Rauca e tossisce: fa un gran rumore e il motore tira meno',
      price: 0,
      look: 'bucata',
      effect: { torque: 0.94, revs: -250, noise: 1.5 },
    },
    { name: 'Holed exhaust', desc: 'Raspy and coughing: loud, and the engine pulls less' },
    { name: 'Escape agujereado', desc: 'Ronco y con tos: hace mucho ruido y el motor tira menos' },
  ),
  part(
    {
      id: 'marmitta-1',
      slot: 'marmitta',
      level: 1,
      name: 'Marmitta di serie',
      desc: 'Un tubo nero nuovo, discreto: il motore torna a tirare',
      price: 300,
      look: 'serie',
      effect: {},
    },
    { name: 'Stock exhaust', desc: 'A new black pipe, quiet enough: the engine pulls again' },
    { name: 'Escape de serie', desc: 'Un tubo negro nuevo, discreto: el motor vuelve a tirar' },
  ),
  part(
    {
      id: 'marmitta-2',
      slot: 'marmitta',
      level: 2,
      name: 'Marmitta sportiva',
      desc: 'Bassa e piena, borbotta quando molli',
      price: 700,
      garage: 2,
      look: 'sportiva',
      effect: { torque: 1.1, revs: 150, noise: 1.3 },
    },
    { name: 'Sports exhaust', desc: 'Deep and full, burbles when you lift off' },
    { name: 'Escape deportivo', desc: 'Grave y lleno, borbotea al soltar gas' },
  ),
  part(
    {
      id: 'marmitta-3',
      slot: 'marmitta',
      level: 3,
      name: 'Doppio terminale cromato',
      desc: 'Profonda, scoppietta in rilascio. Sveglia il quartiere',
      price: 1400,
      garage: 3,
      look: 'doppia',
      effect: { torque: 1.18, revs: 300, noise: 1.6 },
    },
    { name: 'Twin chrome tailpipes', desc: 'Deep, pops on lift-off. Wakes the whole block' },
    {
      name: 'Doble salida cromada',
      desc: 'Grave, petardea al soltar gas. Despierta a todo el barrio',
    },
  ),
  // ---- ruote: stesso raggio, cerchi e gomme diverse
  part(
    {
      id: 'ruote-0',
      slot: 'ruote',
      level: 0,
      name: 'Ruote di serie',
      desc: 'Coppe cromate e gomme lisce',
      price: 0,
      look: 'serie',
      effect: {},
    },
    { name: 'Stock wheels', desc: 'Chrome hubcaps and bald tyres' },
    { name: 'Ruedas de serie', desc: 'Tapacubos cromados y neumáticos lisos' },
  ),
  part(
    {
      id: 'ruote-1',
      slot: 'ruote',
      level: 1,
      name: 'Gomme nuove',
      desc: 'Cerchi neri di lamiera, gomme che tengono',
      price: 300,
      look: 'sportive',
      effect: { grip: 1.15, brake: 1.15 },
    },
    { name: 'New tyres', desc: 'Black steel rims, tyres that grip' },
    { name: 'Neumáticos nuevos', desc: 'Llantas negras de chapa, neumáticos que agarran' },
  ),
  part(
    {
      id: 'ruote-2',
      slot: 'ruote',
      level: 2,
      name: 'Cerchi in lega',
      desc: 'A razze, gomme morbide',
      price: 700,
      garage: 2,
      look: 'lega',
      effect: { grip: 1.3, brake: 1.3 },
    },
    { name: 'Alloy wheels', desc: 'Spoked, with soft tyres' },
    { name: 'Llantas de aleación', desc: 'De radios, con neumáticos blandos' },
  ),
  part(
    {
      id: 'ruote-3',
      slot: 'ruote',
      level: 3,
      name: 'Ruote da corsa',
      desc: 'Cerchi dorati a canale, gomme da pista',
      price: 1400,
      garage: 3,
      look: 'corsa',
      effect: { grip: 1.5, brake: 1.5 },
    },
    { name: 'Racing wheels', desc: 'Deep gold rims, track tyres' },
    { name: 'Ruedas de carreras', desc: 'Llantas doradas y hondas, neumáticos de circuito' },
  ),
  // ---- ammortizzatori: più duri e più bassi (al massimo 3 cm): meno rollio, meno tuffo
  part(
    {
      id: 'ammortizzatori-0',
      slot: 'ammortizzatori',
      level: 0,
      name: 'Ammortizzatori di serie',
      desc: 'Molli e stanchi: si piega tanto, si tuffa, ondeggia',
      price: 0,
      look: 'serie',
      // più morbide delle altre: in curva si corica e dopo una buca dondola (quanto si piega: vehicles/car/chassis.ts)
      effect: { stiff: 0.75, antiroll: 0.5, damp: 0.6 },
    },
    { name: 'Stock suspension', desc: 'Tired and soft: it leans a lot, dives and sways' },
    {
      name: 'Amortiguadores de serie',
      desc: 'Blandos y cansados: se inclina mucho, cabecea y se balancea',
    },
  ),
  part(
    {
      id: 'ammortizzatori-1',
      slot: 'ammortizzatori',
      level: 1,
      name: 'Ammortizzatori rinforzati',
      desc: 'Molle gialle, un centimetro più bassa',
      price: 300,
      look: 'gialle',
      effect: { stiff: 1.1, antiroll: 1.3, lower: 0.01, damp: 1.4 },
    },
    { name: 'Uprated suspension', desc: 'Yellow springs, a centimetre lower' },
    { name: 'Amortiguadores reforzados', desc: 'Muelles amarillos, un centímetro más bajo' },
  ),
  part(
    {
      id: 'ammortizzatori-2',
      slot: 'ammortizzatori',
      level: 2,
      name: 'Assetto sportivo',
      desc: 'Molle bianche, due centimetri più bassa',
      price: 700,
      garage: 2,
      look: 'bianche',
      effect: { stiff: 1.2, antiroll: 1.6, lower: 0.02, damp: 2 },
    },
    { name: 'Sports suspension', desc: 'White springs, two centimetres lower' },
    { name: 'Suspensión deportiva', desc: 'Muelles blancos, dos centímetros más bajo' },
  ),
  part(
    {
      id: 'ammortizzatori-3',
      slot: 'ammortizzatori',
      level: 3,
      name: 'Assetto da corsa',
      desc: 'Molle blu, tre centimetri: quasi piatta in curva',
      price: 1400,
      garage: 3,
      look: 'blu',
      effect: { stiff: 1.3, antiroll: 1.9, lower: 0.03, damp: 2.8 },
    },
    { name: 'Racing suspension', desc: 'Blue springs, three centimetres: almost flat in corners' },
    {
      name: 'Suspensión de carreras',
      desc: 'Muelles azules, tres centímetros: casi plano en las curvas',
    },
  ),
  // ---- scocca: pezzi singoli, del colore della carrozzeria
  part(
    {
      id: 'spoiler',
      slot: 'spoiler',
      level: 1,
      name: 'Spoiler',
      desc: 'Sul baule: tiene giù il dietro quando si corre',
      price: 450,
      garage: 2,
      look: 'spoiler',
      effect: { downforce: 1.6, drag: 1.01 },
    },
    { name: 'Spoiler', desc: 'On the boot: keeps the rear down at speed' },
    { name: 'Spoiler', desc: 'En el maletero: sujeta la parte de atrás cuando corres' },
  ),
  part(
    {
      id: 'minigonne',
      slot: 'minigonne',
      level: 1,
      name: 'Minigonne',
      desc: 'Lungo i fianchi. Servono a farla bella',
      price: 250,
      look: 'minigonne',
      effect: { drag: 0.98 },
    },
    { name: 'Side skirts', desc: 'Along the sides. They’re there to look good' },
    { name: 'Faldones laterales', desc: 'A los lados. Están para que quede bonito' },
  ),
  part(
    {
      id: 'paraurti',
      slot: 'paraurti',
      level: 1,
      name: 'Paraurti sportivo',
      desc: 'Davanti, al posto della barra cromata: presa d’aria, fendinebbia e labbro sotto',
      price: 350,
      look: 'paraurti',
      effect: { drag: 0.98 },
    },
    {
      name: 'Sports bumper',
      desc: 'At the front, instead of the chrome bar: air intake, fog lamps and a lip',
    },
    {
      name: 'Parachoques deportivo',
      desc: 'Delante, en lugar de la barra cromada: toma de aire, antiniebla y labio inferior',
    },
  ),
  part(
    {
      id: 'paraurti-dietro',
      slot: 'paraurti-dietro',
      level: 1,
      name: 'Paraurti sportivo dietro',
      desc: 'Al posto della barra cromata: estrattore nero, e il buco per la marmitta. Tiene un filo giù il dietro',
      price: 350,
      look: 'paraurti-dietro',
      effect: { downforce: 0.4 },
    },
    {
      name: 'Rear sports bumper',
      desc: 'Instead of the chrome bar: black diffuser, with a gap for the exhaust. Holds the rear down a touch',
    },
    {
      name: 'Parachoques deportivo trasero',
      desc: 'En lugar de la barra cromada: difusor negro y hueco para el escape. Sujeta un pelín la parte de atrás',
    },
  ),
  part(
    {
      id: 'presa',
      slot: 'presa',
      level: 1,
      name: 'Presa d’aria',
      desc: 'Sul cofano. Un filo di fiato al motore',
      price: 600,
      garage: 2,
      look: 'presa',
      effect: { torque: 1.02 },
    },
    { name: 'Bonnet scoop', desc: 'On the bonnet. A breath of air for the engine' },
    { name: 'Toma de aire', desc: 'En el capó. Un poco de aliento para el motor' },
  ),
];

export const partById = (id: string) => CAR_PARTS.find((p) => p.id === id);
export const partsOf = (slot: PartSlot) => CAR_PARTS.filter((p) => p.slot === slot);

/** i pezzi della banda: comprati, e montato per posto (niente = di serie, o niente scocca) */
export interface CarParts {
  /** l'auto su cui stanno: niente = la berlina di sempre */
  car?: 'fuga' | 'furgone';
  owned: string[];
  on: Partial<Record<PartSlot, string>>;
}
export const NO_PARTS: CarParts = { owned: [], on: {} };

/**
 * L'auto della fuga della banda (docs/auto/README.md, sezione 8): dopo un colpo in banca riuscito si compra da Ponchutov
 * e prende il posto della berlina, che resta sua: si cambia quando si vuole. Vernice e pezzi sono a parte, per ognuna.
 */
export interface OwnedGetaway {
  /** si usa questa al posto della berlina */
  on: boolean;
  /** vernice (0 o niente: il rosso di fabbrica) */
  paint?: number;
  parts?: CarParts;
}
type Cars = { carParts?: CarParts; getaway?: OwnedGetaway; van?: { on?: boolean } };
/** il mezzo che la banda usa adesso: la berlina, l'auto della fuga o il furgone aggiustato */
export type CarKind = 'berlina' | 'fuga' | 'furgone';
export const carKind = (gang: Cars): CarKind =>
  gang.van?.on ? 'furgone' : gang.getaway?.on ? 'fuga' : 'berlina';
/** [proposta]: prezzo; altezze da terra rispetto a quella normale (bassa, normale, alta); quanto sta più giù della berlina
 * (ruote da 60 cm invece di 66); velocità oltre cui, da alta, torna normale da sola (m/s) */
export const GETAWAY_CAR = {
  price: 3500,
  garage: 2 as GarageLevel,
  ride: [-0.07, 0, 0.1],
  sink: 0.03,
  rideMax: 14,
} as const;
export const usesGetaway = (gang: Cars) => !!gang.getaway?.on;
/** si può comprare dopo il primo colpo in banca riuscito */
export const getawayUnlocked = (gang: { heist?: { wins: number } }) => (gang.heist?.wins ?? 0) > 0;

/** i pezzi di un'auto della banda: quella che sta usando, o quella che dico io */
export const carPartsOf = (gang: Cars, fuga = usesGetaway(gang)): CarParts => {
  const own = fuga ? gang.getaway?.parts : gang.carParts;
  const parts: CarParts = { owned: own?.owned ?? [], on: own?.on ?? {} };
  if (fuga) parts.car = 'fuga';
  return parts;
};
/** li rimette nella banda, sull'auto a cui appartengono */
export function keepCarParts(gang: Cars, parts: CarParts) {
  if (parts.car === 'fuga') gang.getaway!.parts = parts;
  else gang.carParts = parts;
}

/** gli stessi posti, livelli e prezzi montati sull'auto della fuga: cambiano nome, aspetto o effetto dove è scritto */
const ON_GETAWAY: Record<string, () => Partial<CarPart>> = {
  'motore-0': () => ({
    desc: L('Un 1.9 in piena forma', 'A 1.9 in fine shape', 'Un 1.9 en plena forma'),
  }),
  'motore-3': () => ({
    name: L('Motore a sedici valvole', 'Sixteen-valve engine', 'Motor de dieciséis válvulas'),
    desc: L(
      'Testa lucida, canta in alto. Pesa',
      'Shiny head, sings up high. It’s heavy',
      'Culata reluciente, canta arriba. Pesa',
    ),
  }),
  'marmitta-0': () => ({
    name: L('Marmitta di serie', 'Stock exhaust', 'Escape de serie'),
    desc: L(
      'Un tubo discreto, non sveglia nessuno',
      'A quiet pipe, wakes nobody',
      'Un tubo discreto, no despierta a nadie',
    ),
    look: '',
    effect: {},
  }),
  'marmitta-1': () => ({
    name: L('Marmitta libera', 'Free-flow exhaust', 'Escape libre'),
    desc: L(
      'Un silenziatore in meno: respira un filo meglio',
      'One silencer less: breathes a bit better',
      'Un silenciador menos: respira algo mejor',
    ),
    effect: { torque: 1.05, noise: 1.12 },
  }),
  'ruote-0': () => ({
    desc: L('Coppe di plastica grigia', 'Grey plastic wheel covers', 'Tapacubos de plástico gris'),
  }),
  'ruote-1': () => ({
    name: L('Cerchi scuri', 'Dark alloys', 'Llantas oscuras'),
    desc: L(
      'In lega, bordo lucido, gomme nuove',
      'Alloys with a polished rim, new tyres',
      'De aleación, borde pulido, neumáticos nuevos',
    ),
  }),
  'ruote-2': () => ({
    desc: L(
      'Otto razze larghe, gomme morbide',
      'Eight wide spokes, soft tyres',
      'Ocho radios anchos, neumáticos blandos',
    ),
  }),
  'ruote-3': () => ({
    desc: L(
      'A rete dorata, canale lucido, gomme da pista',
      'Gold mesh, polished lip, track tyres',
      'De malla dorada, borde pulido, neumáticos de circuito',
    ),
  }),
  'ammortizzatori-0': () => ({
    name: L('Sospensioni idrauliche', 'Hydraulic suspension', 'Suspensión hidráulica'),
    desc: L(
      'Un divano. Si alza e si abbassa dal posto di guida (K e J)',
      'Like a sofa. Goes up and down from the driver’s seat (K and J)',
      'Un sofá. Sube y baja desde el asiento del conductor (K y J)',
    ),
    effect: { antiroll: 0.5 },
  }),
  spoiler: () => ({
    name: L('Alettone', 'Rear wing', 'Alerón'),
    desc: L(
      'Staccato dal lunotto, da parte a parte: tiene giù il dietro',
      'Raised off the rear window, side to side: keeps the rear down',
      'Separado de la luneta, de lado a lado: sujeta la parte de atrás',
    ),
  }),
  minigonne: () => ({
    desc: L(
      'Sottoporta bombati e archi allargati',
      'Bulging sills and flared arches',
      'Taloneras abombadas y aletas ensanchadas',
    ),
  }),
  paraurti: () => ({
    desc: L(
      'Più basso, col filetto rosso: presa d’aria larga e fendinebbia',
      'Lower, with a red pinstripe: wide air intake and fog lamps',
      'Más bajo, con el filete rojo: toma de aire ancha y antiniebla',
    ),
  }),
  'paraurti-dietro': () => ({
    desc: L(
      'Avvolgente, col filetto rosso e l’estrattore nero. Tiene un filo giù il dietro',
      'Wraparound, red pinstripe and black diffuser. Holds the rear down a touch',
      'Envolvente, con el filete rojo y el difusor negro. Sujeta un pelín la parte de atrás',
    ),
  }),
};
/** un pezzo com'è sull'auto a cui lo si monta */
export const partOn = (p: CarPart, car: CarParts['car']): CarPart =>
  car === 'fuga' && ON_GETAWAY[p.id] ? { ...p, ...ON_GETAWAY[p.id]!() } : p;
/** suo: comprato, o di serie */
export const ownsPart = (parts: CarParts, id: string) =>
  partById(id)?.level === 0 || parts.owned.includes(id);
/** il pezzo montato in un posto (di serie se non c'è niente); null per la scocca senza pezzo */
export function mountedPart(parts: CarParts, slot: PartSlot): CarPart | null {
  const p = partById(parts.on[slot] ?? '');
  if (p && p.slot === slot) return partOn(p, parts.car);
  return LEVEL_SLOTS.includes(slot) ? partOn(partById(`${slot}-0`)!, parts.car) : null;
}

/** I numeri finali della macchina coi pezzi montati (1 = di serie). */
export interface CarStats {
  torque: number;
  revs: number;
  grip: number;
  brake: number;
  stiff: number;
  antiroll: number;
  lower: number;
  drag: number;
  downforce: number;
  noise: number;
  mass: number;
  damp: number;
  /** come si vedono e si sentono: variante per posto ('' = niente) */
  looks: Record<PartSlot, string>;
}

/** l'auto della fuga rispetto alla berlina di serie [proposta]: assorbe il salto del ponte */
const GETAWAY_BASE = {
  torque: 1.5,
  revs: 500,
  grip: 1.18,
  brake: 1.35,
  stiff: 1.15,
  damp: 1.5,
  drag: 0.8,
};
/** parte già più avanti: gli stessi pezzi su di lei contano meno (esponente), così al massimo resta appena davanti */
const GETAWAY_GAIN = 0.6;

export function carStats(parts: CarParts): CarStats {
  const fuga = parts.car === 'fuga';
  const k = (v = 1) => (fuga ? v ** GETAWAY_GAIN : v);
  const s: CarStats = {
    torque: 1,
    revs: 0,
    grip: 1,
    brake: 1,
    stiff: 1,
    antiroll: 1,
    lower: 0,
    drag: 1,
    downforce: 0,
    noise: 1,
    mass: 0,
    damp: 1,
    ...(fuga ? GETAWAY_BASE : {}),
    looks: {} as Record<PartSlot, string>,
  };
  for (const slot of PART_SLOTS) {
    const p = mountedPart(parts, slot);
    s.looks[slot] = p?.look ?? '';
    const e = p?.effect ?? {};
    s.torque *= k(e.torque);
    s.grip *= k(e.grip);
    s.brake *= k(e.brake);
    s.stiff *= k(e.stiff);
    s.antiroll *= k(e.antiroll);
    s.drag *= e.drag ?? 1;
    s.noise *= e.noise ?? 1;
    s.revs += e.revs ?? 0;
    s.lower += e.lower ?? 0;
    s.downforce += e.downforce ?? 0;
    s.mass += e.mass ?? 0;
    s.damp *= k(e.damp);
  }
  // al massimo 3 cm più bassa; con minigonne o paraurti sportivo (stanno a 18 cm da terra) solo 1, così non scendono
  // mai sotto i 17 cm e non grattano sui marciapiedi
  s.lower = Math.min(
    s.looks.minigonne || s.looks.paraurti || s.looks['paraurti-dietro'] ? 0.01 : 0.03,
    s.lower,
  );
  return s;
}

/**
 * Le barre del pannello (0–1), da confrontare fra com'è e come diventa: velocità, ripresa, tenuta, freni, rumore.
 * Sono una lettura dei numeri, non una misura. Tarate così: l'auto di partenza (marmitta bucata, ammortizzatori
 * stanchi) sta attorno a un terzo, tutti i pezzi al massimo vicino a 1 (ma non oltre), il livello 2 a metà strada.
 * Lo spoiler dà un filo di tenuta e toglie appena un paio di centesimi di velocità. Il rumore non è un pregio: la
 * marmitta di serie nuova è la più silenziosa (0,25), quella bucata di partenza già a due terzi.
 */
export function carBars(s: CarStats) {
  const c = (v: number) => Math.max(0.04, Math.min(1, v));
  // l'auto della fuga taglia l'aria di suo: conta poco nella barra, se no sarebbe sempre piena
  const air = s.drag < 0.9 ? (s.drag / GETAWAY_BASE.drag - 1) * 2 - 0.06 : (s.drag - 1) * 2;
  return {
    speed: c(0.39 + (s.torque - 1) * 0.38 + s.revs / 6000 - air),
    accel: c(0.37 + (s.torque - 1) * 0.7 - s.mass / 600),
    grip: c(0.38 + (s.grip - 1) * 0.92 + (s.antiroll - 1) * 0.1 + s.downforce * 0.025),
    brakes: c(0.33 + (s.brake - 1) * 1.1 + (s.grip - 1) * 0.2),
    noise: c(0.25 + (s.noise - 1) * 0.8),
  };
}
