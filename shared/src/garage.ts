import { tl } from './lang';
import { carKind, type CarKind, type OwnedGetaway } from './carParts';
import type { CarState, Vec3 } from './index';
import type { OwnedVan } from './van';

// Il garage della banda: dove sta, il ponte che solleva la macchina, la saracinesca, la luce, la radio e le
// vernici. Qui ci sono misure, stato e controlli uguali per client e server; le regole le applica
// server/src/garage.ts, quello che si vede e si tocca sta in client/src/garage/.

/** centro del palazzo del garage nel mondo: le misure «locali» partono da qui (x est, z sud) */
export const GARAGE_AT = { x: -70, z: 24 };

/**
 * I tre garage [deciso da Phil, 25 dicembre; prezzi e gradi: proposta]: il box da cui si parte, l'officina, il
 * capannone. Le bande di prima hanno già l'officina. Muri e arredo stanno in client/src/world/garage/.
 */
export type GarageLevel = 1 | 2 | 3;
export const GARAGE_LEVELS: readonly GarageLevel[] = [1, 2, 3];
export const garageOf = (gang: { garage?: GarageLevel }): GarageLevel => gang.garage ?? 2;
/** quanto costa, da che grado (RANKS), quante soffiate in più porta, e cosa si comincia a vendere (locks.ts) */
export const GARAGE_INFO: Record<
  GarageLevel,
  { name: string; desc: string; opens: string; price: number; rank: number; tips: number }
> = {
  1: tl(
    { name: 'Box', desc: 'Basso, stretto e umido', opens: '', price: 0, rank: 0, tips: 0 },
    { name: 'Lock-up', desc: 'Low, narrow and damp' },
    { name: 'Cochera', desc: 'Baja, estrecha y húmeda' },
  ),
  2: tl(
    {
      name: 'Officina',
      desc: 'Più larga e più alta, con un angolo per stare. Una soffiata in più ogni notte',
      opens:
        'Apre: i secondi livelli di tutto, doppietta, pelle e gessato, motorino da 70, auto della fuga',
      price: 4000,
      rank: 2,
      tips: 1,
    },
    {
      name: 'Workshop',
      desc: 'Wider and taller, with a corner to sit in. One more tip-off every night',
      opens:
        'Opens: second levels of everything, shotgun, leather and pinstripes, 70cc scooter, getaway car',
    },
    {
      name: 'Taller',
      desc: 'Más ancho y más alto, con un rincón para estar. Un soplo más cada noche',
      opens:
        'Abre: los segundos niveles de todo, escopeta, cuero y raya diplomática, ciclomotor de 70, coche de la fuga',
    },
  ),
  3: tl(
    {
      name: 'Capannone',
      desc: 'Si butta giù il muro: posto per tre mezzi e un salotto. Tre soffiate in più ogni notte',
      opens:
        'Apre: i terzi livelli di tutto, pezzi da corsa, cappotti e oro, il furgone, il biliardo',
      price: 18000,
      rank: 5,
      tips: 3,
    },
    {
      name: 'Warehouse',
      desc: 'The wall comes down: room for three vehicles and a lounge. Three more tip-offs every night',
      opens:
        'Opens: third levels of everything, racing parts, long coats and gold, the van, the billiard table',
    },
    {
      name: 'Nave',
      desc: 'Se tira el muro: sitio para tres vehículos y un salón. Tres soplos más cada noche',
      opens:
        'Abre: los terceros niveles de todo, piezas de carreras, abrigos y oro, la furgoneta, el billar',
    },
  ),
};

/**
 * Gli abbellimenti [chiesti da Phil, 25 dicembre; cosa e prezzi: proposta]: facoltativi, si vedono e basta (al biliardo si
 * gioca: billiards.ts). `garage` è da quale in su si comprano; quando il garage cresce vengono dietro. Dove stanno:
 * client/src/garage/luxury.ts
 */
export type LuxuryId =
  | 'poster'
  | 'quadro'
  | 'lucine'
  | 'cucu'
  | 'ventilatore'
  | 'acquario'
  | 'pendolo'
  | 'bar'
  | 'neon'
  | 'tv'
  | 'biliardo';
export const LUXURY: Record<
  LuxuryId,
  { name: string; desc: string; price: number; garage: GarageLevel }
> = {
  // a zero lei: c'è già quando si comincia
  poster: tl(
    {
      name: 'Poster della capitana',
      desc: 'Era già qui: strappato, scolorito, e comanda ancora lei',
      price: 0,
      garage: 1 as GarageLevel,
    },
    { name: 'The captain’s poster', desc: 'It was already here: torn, faded, still in charge' },
    {
      name: 'Póster de la capitana',
      desc: 'Ya estaba aquí: roto, descolorido, y sigue mandando ella',
    },
  ),
  quadro: tl(
    {
      name: 'Quadro',
      desc: 'Dal mercatino, un po’ storto. Copre la muffa',
      price: 150,
      garage: 1 as GarageLevel,
    },
    { name: 'Painting', desc: 'From the flea market, slightly crooked. Hides the mould' },
    { name: 'Cuadro', desc: 'Del mercadillo, algo torcido. Tapa el moho' },
  ),
  lucine: tl(
    {
      name: 'Lucine di Natale',
      desc: 'Colorate, tutto l’anno. Metà ha già ceduto',
      price: 200,
      garage: 1 as GarageLevel,
    },
    { name: 'Christmas lights', desc: 'Coloured, all year round. Half of them have given up' },
    { name: 'Luces de Navidad', desc: 'De colores, todo el año. La mitad ya no va' },
  ),
  cucu: tl(
    {
      name: 'Orologio a cucù',
      desc: 'Va avanti di venti minuti. Tirate la catenella e canta',
      price: 350,
      garage: 1 as GarageLevel,
    },
    { name: 'Cuckoo clock', desc: 'Twenty minutes fast. Pull the chain and it sings' },
    { name: 'Reloj de cuco', desc: 'Va veinte minutos adelantado. Tirad de la cadena y canta' },
  ),
  ventilatore: tl(
    {
      name: 'Ventilatore',
      desc: 'Per lo Zio Tolea, che d’estate suda sulle ricevute',
      price: 400,
      garage: 2 as GarageLevel,
    },
    { name: 'Fan', desc: 'For Uncle Tolea, who sweats on the receipts in summer' },
    { name: 'Ventilador', desc: 'Para el tío Tolea, que en verano suda sobre los recibos' },
  ),
  acquario: tl(
    {
      name: 'Acquario',
      desc: 'Acceso giorno e notte. I pesci hanno sempre fame',
      price: 900,
      garage: 2 as GarageLevel,
    },
    { name: 'Aquarium', desc: 'Lit day and night. The fish are always hungry' },
    { name: 'Acuario', desc: 'Encendido día y noche. Los peces siempre tienen hambre' },
  ),
  pendolo: tl(
    {
      name: 'Orologio a pendolo',
      desc: 'Di noce, alto come una persona. Non chiedete di chi era',
      price: 1200,
      garage: 3 as GarageLevel,
    },
    { name: 'Grandfather clock', desc: 'Walnut, as tall as a person. Don’t ask whose it was' },
    {
      name: 'Reloj de péndulo',
      desc: 'De nogal, alto como una persona. No preguntéis de quién era',
    },
  ),
  bar: tl(
    {
      name: 'Mobile bar',
      desc: 'Con lo specchio dentro. Le bottiglie sono comprese',
      price: 1800,
      garage: 3 as GarageLevel,
    },
    { name: 'Drinks cabinet', desc: 'With a mirror inside. Bottles included' },
    { name: 'Mueble bar', desc: 'Con espejo por dentro. Botellas incluidas' },
  ),
  neon: tl(
    {
      name: 'Insegna al neon',
      desc: '«ГАРАЖ», rosa. Così non vi sbagliate',
      price: 2200,
      garage: 3 as GarageLevel,
    },
    { name: 'Neon sign', desc: '“ГАРАЖ”, in pink. In case you forget where you are' },
    { name: 'Letrero de neón', desc: '«ГАРАЖ», en rosa. Para no perderse' },
  ),
  tv: tl(
    {
      name: 'Televisore gigante',
      desc: 'Grande come un armadio. Prende quattro canali, e i video di YouTube',
      price: 2800,
      garage: 3 as GarageLevel,
    },
    { name: 'Giant TV', desc: 'As big as a wardrobe. It gets four channels, and YouTube videos' },
    {
      name: 'Tele gigante',
      desc: 'Grande como un armario. Pilla cuatro canales, y los vídeos de YouTube',
    },
  ),
  biliardo: tl(
    {
      name: 'Biliardo',
      desc: 'Piramide russa: chi ne imbuca otto ha vinto. Si gioca, con E',
      price: 3000,
      garage: 3 as GarageLevel,
    },
    { name: 'Billiard table', desc: 'Russian pyramid: first to pot eight wins. Press E to play' },
    { name: 'Billar', desc: 'Pirámide rusa: gana quien mete ocho. Se juega, con E' },
  ),
};
export const LUXURY_IDS = Object.keys(LUXURY) as LuxuryId[];
/** quelli che si comprano */
export const LUXURY_SOLD = LUXURY_IDS.filter((id) => LUXURY[id].price > 0);
/** ce l'hanno: comprato, o di quelli che c'erano già */
export const hasLuxury = (gang: { luxury?: LuxuryId[] }, id: LuxuryId) =>
  !LUXURY[id].price || !!gang.luxury?.includes(id);

/**
 * Cosa fa E su un abbellimento: gira fra tanti modi (stampe, giochi di luce, canali: l'ultimo di quelli elettrici è
 * spento), oppure conta e basta le volte (0: una manciata ai pesci, un canto del cucù). Il biliardo fa da sé.
 */
export const LUXURY_MODES: Partial<Record<LuxuryId, number>> = {
  poster: 0,
  quadro: 3,
  lucine: 4,
  cucu: 0,
  ventilatore: 3,
  acquario: 0,
  pendolo: 0,
  bar: 0,
  neon: 4,
  tv: 6,
};

/** Il ponte: una pedana in fila col portone. Misure: mezza larghezza (x) e mezza lunghezza (z). */
export const LIFT = {
  x: GARAGE_AT.x - 25.5,
  z: GARAGE_AT.z - 1.6,
  hx: 1.05,
  hz: 2.2,
  /** spessore della pedana: a ponte giù la macchina sta già più in alto di così */
  deck: 0.1,
  /** di quanto sale (m), e in quanti secondi */
  travel: 1.1,
  seconds: 3.5,
};

/** Il portone: centro, mezza luce, altezza della saracinesca. */
export const GARAGE_DOOR = {
  x: GARAGE_AT.x - 25.5,
  z: GARAGE_AT.z + 5.85,
  half: 1.6,
  height: 2.3,
};

/** Stato del garage, deciso dal server e uguale per tutti (viaggia con lo snapshot). */
export interface GarageState {
  /** il ponte sta salendo o è su */
  up: boolean;
  /** quanto è salito: 0 a terra, 1 tutto su */
  height: number;
  /** saracinesca alzata */
  open: boolean;
  light: boolean;
  /** radio sul frigo: 0 spenta, poi le stazioni dell'autoradio */
  radio: number;
  /** gli abbellimenti: in che modo sono, o quante volte li si è usati (LUXURY_MODES) */
  deco: Partial<Record<LuxuryId, number>>;
  /** il video di YouTube sul televisore; niente = i canali di sempre */
  tv?: TvVideo;
}

/** Un video sul televisore: lo stesso momento per tutti. */
export interface TvVideo {
  id: string;
  /** l'ora del server (ms) in cui era al secondo zero */
  from: number;
  /** in pausa: fermo a questo secondo */
  stop?: number;
}
/** a che secondo è il video. now: l'ora del server (ms) */
export const tvTime = (v: TvVideo, now: number) => v.stop ?? Math.max(0, (now - v.from) / 1000);

/** Quello che si può fare nel garage. */
export type GarageAction =
  | { do: 'lift'; up: boolean }
  | { do: 'shutter'; open: boolean }
  | { do: 'light'; on: boolean }
  | { do: 'radio'; station: number }
  /** compra l'auto della fuga (dopo un colpo in banca riuscito), e poi quale mezzo usare: uno solo alla volta */
  | { do: 'getaway' }
  | { do: 'car'; kind: CarKind }
  /** il garage più grande, uno alla volta */
  | { do: 'grow' }
  /** rimettere in piedi il furgone portato da Navi, e i suoi scaffali (van.ts) */
  | { do: 'van' }
  | { do: 'shelves' }
  /** la moto col sidecar da Ponchutov (mechanic.ts) */
  | { do: 'moto' }
  /** al biliardo (billiards.ts): prendere la stecca, far vedere dove si mira, tirare, rifare la piramide */
  | { do: 'cue' }
  | { do: 'aim'; dx: number; dz: number; pull: number }
  | { do: 'shot'; dx: number; dz: number; power: number; side: number; top: number }
  | { do: 'rack' }
  /** roba di lusso da mettere in mostra (LUXURY) */
  | { do: 'luxury'; id: string }
  /** usare un abbellimento già comprato */
  | { do: 'deco'; id: string }
  /** il telecomando: un video di YouTube, pausa o riprendi, avanti o indietro di tot secondi, spegni */
  | { do: 'tv'; id?: string; play?: boolean; skip?: number; off?: true }
  /** vernice nuova: indice in CAR_PAINTS (mai la 0 per la berlina: è scassata, non si sceglie) */
  | { do: 'paint'; paint: number }
  /** quale profumino appendere allo specchietto (fresheners.ts) */
  | { do: 'freshener'; id: string }
  /** il materasso sul tetto: c'è o no */
  | { do: 'mattress'; on: boolean }
  /** un pezzo (CAR_PARTS): se non è della banda si compra, poi si monta */
  | { do: 'part'; id: string }
  /** toglie un pezzo della scocca (spoiler, minigonne…); i posti a livelli tornano di serie con 'part' */
  | { do: 'unpart'; slot: string };

/**
 * Vernici della macchina della banda. La 0 è com'è all'inizio: scassata, arrugginita, la portiera di un altro
 * colore; non si sceglie, e verniciandola di un altro colore diventa bella (docs/auto/README.md). Il colore salvato
 * è la posizione nella lista: quelli nuovi vanno in fondo, o le bande che esistono già cambiano colore.
 */
export const CAR_PAINTS: { name: string; color: [number, number, number] }[] = [
  tl({ name: 'Scassata', color: [0.74, 0.7, 0.6] }, { name: 'Wrecked' }, { name: 'Hecha polvo' }),
  tl(
    { name: 'Bianco latte', color: [0.88, 0.88, 0.85] },
    { name: 'Milk white' },
    { name: 'Blanco leche' },
  ),
  tl(
    { name: 'Rosso ciliegia', color: [0.55, 0.1, 0.1] },
    { name: 'Cherry red' },
    { name: 'Rojo cereza' },
  ),
  tl(
    { name: 'Arancio cantiere', color: [0.85, 0.42, 0.1] },
    { name: 'Roadworks orange' },
    { name: 'Naranja obra' },
  ),
  tl(
    { name: 'Giallo taxi', color: [0.88, 0.7, 0.14] },
    { name: 'Taxi yellow' },
    { name: 'Amarillo taxi' },
  ),
  tl(
    { name: 'Verde bottiglia', color: [0.12, 0.34, 0.2] },
    { name: 'Bottle green' },
    { name: 'Verde botella' },
  ),
  tl(
    { name: 'Azzurro cucina', color: [0.42, 0.63, 0.72] },
    { name: 'Kitchen blue' },
    { name: 'Azul cocina' },
  ),
  tl(
    { name: 'Blu notte', color: [0.1, 0.15, 0.36] },
    { name: 'Midnight blue' },
    { name: 'Azul noche' },
  ),
  tl(
    { name: 'Viola vinaccia', color: [0.32, 0.12, 0.3] },
    { name: 'Wine purple' },
    { name: 'Morado vino' },
  ),
  tl(
    { name: 'Nero funerale', color: [0.1, 0.1, 0.11] },
    { name: 'Funeral black' },
    { name: 'Negro funeral' },
  ),
  tl(
    { name: 'Beige di fabbrica', color: [0.82, 0.78, 0.66] },
    { name: 'Factory beige' },
    { name: 'Beige de fábrica' },
  ),
];
type Painted = {
  carPaint?: number;
  carMattress?: boolean;
  getaway?: OwnedGetaway;
  van?: OwnedVan;
};
type Paint = { name: string; color: [number, number, number] };
/** il colore di fabbrica dell'auto della fuga: per lei la vernice 0 è questa */
export const GETAWAY_PAINT: Paint = tl(
  { name: 'Rosso di fabbrica', color: [0.5, 0.1, 0.11] },
  { name: 'Factory red' },
  { name: 'Rojo de fábrica' },
);
/** e quello del furgone [proposta] */
export const VAN_PAINT: Paint = tl(
  { name: 'Bianco di fabbrica', color: [0.8, 0.79, 0.73] },
  { name: 'Factory white' },
  { name: 'Blanco de fábrica' },
);
/** una vernice com'è su quel mezzo: la 0 è quella con cui è nato */
export const paintOn = (paint: number, kind: CarKind): Paint =>
  (paint === 0 && { berlina: undefined, fuga: GETAWAY_PAINT, furgone: VAN_PAINT }[kind]) ||
  (CAR_PAINTS[paint] ?? CAR_PAINTS[0]!);
/** la vernice del mezzo che la banda sta usando, o di quello che dico io */
export const paintOf = (gang: Painted, kind = carKind(gang)) => {
  const paint = { berlina: gang.carPaint, fuga: gang.getaway?.paint, furgone: gang.van?.paint }[
    kind
  ];
  return paint && CAR_PAINTS[paint] ? paint : 0;
};
/** prezzi dell'officina, dalla cassa della banda: una vernice nuova, e togliere il materasso (rimetterlo è gratis) */
export const PAINT_PRICE = 100;
export const MATTRESS_OFF_PRICE = 50;
/** il materasso è sul tetto della berlina (le bande salvate prima non hanno il campo: ce l'hanno) */
export const hasMattress = (gang: Painted, kind = carKind(gang)) =>
  kind === 'berlina' && gang.carMattress !== false;

/** quaternione della macchina sul ponte: muso verso il portone (sud) o verso il fondo (nord) */
export function liftRotation(rot: CarState['rot']): CarState['rot'] {
  const h = (carForward(rot)[1] > 0 ? -1 : 1) * (Math.PI / 4);
  return [0, Math.sin(h), 0, Math.cos(h)];
}

/** verso del muso (x, z) e quanto la macchina è dritta (1 = sulle ruote) */
function carForward([x, y, z, w]: CarState['rot']): [number, number, number] {
  return [1 - 2 * (y * y + z * z), 2 * (x * z - w * y), 1 - 2 * (x * x + z * z)];
}

/** La macchina è sul ponte, abbastanza dritta da sollevarla? Di manica larga: poi si centra da sola. */
export function carOnLift(car: Pick<CarState, 'pos' | 'rot'>) {
  const [, fz, up] = carForward(car.rot);
  return (
    Math.abs(car.pos[0] - LIFT.x) < 1 &&
    Math.abs(car.pos[2] - LIFT.z) < 1.3 &&
    Math.abs(fz) > 0.88 &&
    up > 0.95
  );
}

/** qualcuno sul ponte, o così vicino che ci resterebbe sotto? */
export const nearLift = (p: Vec3) =>
  Math.abs(p[0] - LIFT.x) < LIFT.hx + 0.3 && Math.abs(p[2] - LIFT.z) < LIFT.hz + 0.3;

/** nel passaggio della saracinesca? (margin: mezzo ingombro di chi ci sta) */
export const inDoorway = (p: Vec3, margin: number) =>
  Math.abs(p[0] - GARAGE_DOOR.x) < GARAGE_DOOR.half + margin &&
  Math.abs(p[2] - GARAGE_DOOR.z) < margin;
