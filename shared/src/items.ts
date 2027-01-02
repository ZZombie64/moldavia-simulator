import { depotItem } from './depot';
import type { ToolId } from './gear';
import { tl } from './lang';
import { OFFICE_APT, officeLoot } from './office';
import { isPlace, placeLoot } from './places';
import { annexLoot, annexVilla } from './annexes';
import { JOB_ITEMS, SAMOVAR_ITEM } from './heistJobs';
import { MECHANIC_VILLA } from './mechanic';
import { hashSeed, mulberry32 } from './rng';
import {
  SHIFT_TIPS,
  outingAt,
  payNight,
  rollShift,
  rollSon,
  type HomeShift,
  type Outing,
  type Whereabouts,
} from './shifts';

// Catalogo del bottino. Ogni oggetto ha una forma (righe di celle: X piena, . vuota)
// che deve entrare nelle tasche/borse; quelli "in mano" si portano solo a braccia.

export type ItemKind =
  | 'orologio'
  | 'anello'
  | 'banconote'
  | 'videocassetta'
  | 'walkman'
  | 'macchinaFoto'
  | 'cognac'
  | 'vodka'
  | 'telefono'
  | 'cellulare'
  | 'cristalli'
  | 'radio'
  | 'videoregistratore'
  | 'servizio'
  | 'pelliccia'
  | 'icona'
  | 'televisore'
  | 'tappeto'
  | 'macchinaScrivere'
  | 'ferroStiro'
  | 'mangianastri'
  | 'medaglie'
  | 'fisarmonica'
  | 'binocolo'
  | 'violino'
  | 'videogioco'
  | 'proiettore'
  | 'matrioska'
  | 'trapano'
  | 'calzino'
  | 'cetriolini'
  | 'samovar'
  | 'collana'
  | 'rame'
  | 'termosifone'
  | 'pistolaVecchia'
  | 'fucileCaccia'
  // la roba della cucina (Phil, 17 dicembre: almeno 50 lei, fatta in Blender: blender/cucina/cucina.py)
  | 'caviale'
  | 'tritacarne'
  | 'pentolaPressione'
  // le buste del regalo di nozze, sul cuscino ricamato dei padrini: solo alla festa di una villetta
  | 'regalo'
  // la cantina delle villette: il vino di casa e il salame appeso (solo lì)
  | 'damigiana'
  | 'salameCasa'
  | 'motocoltivatore'
  // la moto col sidecar della villetta: non si porta, si guida fino alla base (vehicles/sidecar.ts)
  | 'motoSidecar'
  // il trapano del colpo in banca, da un cantiere (heistJobs.ts): alla base non si vende, è un setup
  | 'trapanoCaveau'
  // le altre strade dei setup: il trapano vecchio, la cassa dei contrabbandieri, le piante dal municipio
  | 'trapanoVecchio'
  | 'cassaArmi'
  | 'pianteBanca'
  | 'sacchiCadaveri'
  // il samovar d'oro del caveau (heist.ts): si trascina fino all'auto, non passa dal ricettatore
  | 'samovarOro'
  // l'ufficio NAVI di notte (shared/src/office.ts): i banchi di memoria dei computer e i server della sala macchine
  | 'ram'
  | 'server'
  // il porto di Navi (docs/porto.md)
  | 'cassaSigarette'
  | 'cassaVodka'
  | 'bussola'
  | 'timone'
  // municipio, chiesa e mercato di Navi (shared/src/places.ts) [valori proposti]
  | 'candeliere'
  | 'calice'
  | 'timbri'
  | 'cassettaSoldi'
  // attorno alle villette nuove (shared/src/annexes.ts) [valori proposti]
  | 'batteria'
  | 'vinoBuono'
  | 'motoreAuto'
  | 'generatore'
  // le case degli operai di Navi (shared/src/shifts.ts) [valori proposti]
  | 'cognacNudo'
  | 'cassaVino'
  | 'maialeArrosto'
  | 'tanicaAlcol'
  | 'bustaPaga'
  // suona in casa finché non la si prende (Phil, 22 dicembre; client/src/audio/houseRadio.ts)
  | 'radioSovietica'
  // la roba moldava (Phil, 1 gennaio)
  | 'nai'
  | 'camiciaRicamata'
  | 'brocca'
  // un attrezzo da cintura dimenticato in casa, rarissimo: quale, sta in `tool` (rollApartment)
  | 'attrezzo';

export interface ItemDef {
  name: string;
  /** righe della forma, X = cella occupata */
  shape: string[];
  /** prezzo dal ricettatore, in lei */
  value: number;
  /**
   * nelle borse dell'inventario: il lato più lungo del modellino, in metri (le borse: catalog/oggetti/borse.ts).
   * Quasi vero; le cose piccole un po' più grandi, se no la mano non le prende. Niente: 11 cm per casella
   */
  size?: number;
  /** oggetti grossi: solo in mano, rallentano */
  hands?: boolean;
  /** colore principale del modellino */
  color: [number, number, number];
  /** probabilità relativa di trovarlo */
  weight: number;
}

export const ITEMS: Record<ItemKind, ItemDef> = {
  orologio: tl(
    {
      name: 'Orologio da polso',
      shape: ['X'],
      value: 50,
      size: 0.08,
      color: [0.75, 0.62, 0.25],
      weight: 6,
    },
    { name: 'Wristwatch' },
    { name: 'Reloj de pulsera' },
  ),
  anello: tl(
    {
      name: "Anello d'oro",
      shape: ['X'],
      value: 90,
      size: 0.05,
      color: [0.9, 0.72, 0.2],
      weight: 3,
    },
    { name: 'Gold ring' },
    { name: 'Anillo de oro' },
  ),
  banconote: tl(
    {
      name: 'Mazzetta di banconote',
      shape: ['X'],
      value: 90,
      size: 0.12,
      color: [0.45, 0.6, 0.4],
      weight: 4,
    },
    { name: 'Wad of banknotes' },
    { name: 'Fajo de billetes' },
  ),
  calzino: tl(
    {
      name: 'Calzino coi risparmi',
      shape: ['X', 'X'],
      value: 70,
      size: 0.24,
      color: [0.6, 0.55, 0.5],
      weight: 3,
    },
    { name: 'Sock full of savings' },
    { name: 'Calcetín con los ahorros' },
  ),
  videocassetta: tl(
    {
      name: 'Videocassetta',
      shape: ['XX'],
      value: 25,
      size: 0.19,
      color: [0.1, 0.1, 0.12],
      weight: 7,
    },
    { name: 'Videotape' },
    { name: 'Cinta de vídeo' },
  ),
  walkman: {
    name: 'Walkman',
    shape: ['XX'],
    value: 50,
    // con le cuffie e il filo accanto (blender/bottino-walkman)
    size: 0.17,
    color: [0.2, 0.25, 0.5],
    weight: 5,
  },
  macchinaFoto: tl(
    {
      name: 'Macchina fotografica',
      shape: ['XX', 'XX'],
      value: 90,
      size: 0.14,
      color: [0.15, 0.15, 0.15],
      weight: 4,
    },
    { name: 'Camera' },
    { name: 'Cámara de fotos' },
  ),
  cognac: tl(
    {
      name: 'Bottiglia di cognac',
      shape: ['X', 'X', 'X'],
      value: 35,
      size: 0.29,
      color: [0.55, 0.3, 0.1],
      weight: 6,
    },
    { name: 'Bottle of cognac' },
    { name: 'Botella de coñac' },
  ),
  vodka: tl(
    {
      name: 'Bottiglia di vodka',
      shape: ['X', 'X', 'X'],
      value: 25,
      // alta come il cognac: entra negli stessi posti
      size: 0.29,
      color: [0.8, 0.88, 0.9],
      weight: 6,
    },
    { name: 'Bottle of vodka' },
    { name: 'Botella de vodka' },
  ),
  cetriolini: tl(
    {
      name: 'Barattolo di cetriolini',
      shape: ['X', 'X'],
      value: 5,
      size: 0.16,
      color: [0.35, 0.5, 0.2],
      weight: 6,
    },
    { name: 'Jar of pickles' },
    { name: 'Tarro de pepinillos' },
  ),
  telefono: tl(
    {
      name: 'Telefono a disco',
      shape: ['XX', 'XX'],
      value: 35,
      size: 0.23,
      color: [0.65, 0.15, 0.12],
      weight: 4,
    },
    { name: 'Rotary phone' },
    { name: 'Teléfono de disco' },
  ),
  // il telefonino a mattone: nel 1996, a Chișinău, ce l'ha solo chi ha i soldi (case ricche) [proposta]
  cellulare: tl(
    {
      name: 'Telefonino a mattone',
      shape: ['X', 'X', 'X'],
      value: 160,
      size: 0.24,
      color: [0.12, 0.12, 0.13],
      weight: 2,
    },
    { name: 'Brick phone' },
    { name: 'Móvil ladrillo' },
  ),
  cristalli: tl(
    {
      name: 'Vaso di cristallo',
      shape: ['.X.', 'XXX'],
      value: 70,
      size: 0.24,
      color: [0.75, 0.85, 0.9],
      weight: 4,
    },
    { name: 'Crystal vase' },
    { name: 'Jarrón de cristal' },
  ),
  icona: tl(
    {
      name: 'Icona antica',
      shape: ['XX', 'XX', 'XX'],
      value: 200,
      size: 0.3,
      color: [0.8, 0.6, 0.2],
      weight: 1,
    },
    { name: 'Old icon' },
    { name: 'Icono antiguo' },
  ),
  trapano: tl(
    {
      name: 'Trapano',
      shape: ['XXX', 'X..'],
      value: 60,
      size: 0.27,
      color: [0.25, 0.4, 0.3],
      weight: 3,
    },
    { name: 'Power drill' },
    { name: 'Taladro' },
  ),
  radio: tl(
    {
      name: 'Radio a cassette',
      shape: ['XXX', 'XXX'],
      value: 110,
      size: 0.4,
      color: [0.25, 0.25, 0.28],
      weight: 4,
    },
    { name: 'Cassette radio' },
    { name: 'Radiocasete' },
  ),
  videoregistratore: tl(
    {
      name: 'Videoregistratore',
      shape: ['XXXX', 'XXXX'],
      value: 180,
      size: 0.42,
      color: [0.2, 0.2, 0.22],
      weight: 3,
    },
    { name: 'VCR' },
    { name: 'Aparato de vídeo' },
  ),
  servizio: tl(
    {
      name: 'Servizio di piatti buono',
      shape: ['XXX', 'XX.'],
      value: 75,
      size: 0.3,
      color: [0.92, 0.9, 0.85],
      weight: 3,
    },
    { name: 'The good dinner set' },
    { name: 'La vajilla buena' },
  ),
  pelliccia: tl(
    {
      name: 'Pelliccia della nonna',
      shape: ['XXX', 'XXX', 'X.X'],
      value: 150,
      size: 0.42,
      color: [0.4, 0.28, 0.18],
      weight: 2,
    },
    { name: 'Granny’s fur coat' },
    { name: 'Abrigo de piel de la abuela' },
  ),
  samovar: {
    name: 'Samovar',
    shape: ['XX', 'XX'],
    value: 130,
    hands: true,
    color: [0.75, 0.55, 0.3],
    weight: 2,
  },
  televisore: tl(
    {
      name: 'Televisore',
      shape: ['X'],
      value: 260,
      hands: true,
      color: [0.35, 0.25, 0.18],
      weight: 3,
    },
    { name: 'Television' },
    { name: 'Televisor' },
  ),
  tappeto: tl(
    {
      name: 'Tappeto da parete',
      shape: ['X'],
      value: 180,
      hands: true,
      color: [0.55, 0.15, 0.12],
      weight: 3,
    },
    { name: 'Wall carpet' },
    { name: 'Alfombra de pared' },
  ),
  // i cinque nuovi della lista di fred (blender/bottino/bottino2.py) [proposta]
  macchinaScrivere: tl(
    {
      name: 'Macchina da scrivere',
      shape: ['XXX', 'XXX'],
      value: 120,
      // 20% più piccola del modello di prima (Phil, 17 dicembre)
      size: 0.37,
      color: [0.33, 0.42, 0.37],
      weight: 2,
    },
    { name: 'Typewriter' },
    { name: 'Máquina de escribir' },
  ),
  ferroStiro: tl(
    {
      name: 'Ferro da stiro',
      shape: ['XX'],
      value: 30,
      size: 0.26,
      color: [0.8, 0.2, 0.15],
      weight: 4,
    },
    { name: 'Clothes iron' },
    { name: 'Plancha' },
  ),
  mangianastri: tl(
    {
      name: 'Mangianastri doppio',
      shape: ['XXXX', 'XXXX'],
      value: 150,
      size: 0.56,
      color: [0.16, 0.16, 0.18],
      weight: 2,
    },
    { name: 'Twin-deck boombox' },
    { name: 'Radiocasete de doble pletina' },
  ),
  medaglie: tl(
    {
      name: 'Scatola di medaglie',
      shape: ['XX'],
      value: 170,
      size: 0.2,
      color: [0.35, 0.18, 0.1],
      weight: 1,
    },
    { name: 'Box of medals' },
    { name: 'Caja de medallas' },
  ),
  fisarmonica: tl(
    {
      name: 'Fisarmonica',
      shape: ['XXX', 'XXX', 'XXX'],
      value: 210,
      // 20% più piccola del modello di prima (Phil, 17 dicembre)
      size: 0.46,
      color: [0.7, 0.12, 0.12],
      weight: 1,
    },
    { name: 'Accordion' },
    { name: 'Acordeón' },
  ),
  // altri cinque (Phil, 22 dicembre; blender/bottino/bottino3.py) [proposta, prezzi e forme]
  binocolo: tl(
    {
      name: 'Binocolo militare',
      shape: ['XX'],
      value: 95,
      size: 0.25,
      color: [0.27, 0.32, 0.2],
      weight: 2,
    },
    { name: 'Army binoculars' },
    { name: 'Prismáticos militares' },
  ),
  violino: tl(
    {
      name: 'Violino',
      shape: ['XXXX', 'XX..'],
      value: 230,
      size: 0.57,
      color: [0.62, 0.27, 0.1],
      weight: 1,
    },
    { name: 'Violin' },
    { name: 'Violín' },
  ),
  videogioco: tl(
    {
      name: 'Videogioco tascabile',
      shape: ['X'],
      value: 65,
      size: 0.15,
      color: [0.86, 0.3, 0.12],
      weight: 3,
    },
    { name: 'Pocket video game' },
    { name: 'Videojuego de bolsillo' },
  ),
  proiettore: tl(
    {
      name: 'Proiettore di filmini',
      shape: ['XX', 'XX'],
      value: 140,
      size: 0.38,
      color: [0.46, 0.52, 0.5],
      weight: 2,
    },
    { name: 'Home-movie projector' },
    { name: 'Proyector de cine casero' },
  ),
  matrioska: tl(
    {
      name: 'Matrioske',
      shape: ['XX'],
      value: 45,
      size: 0.23,
      color: [0.8, 0.12, 0.1],
      weight: 4,
    },
    { name: 'Nesting dolls' },
    { name: 'Matrioskas' },
  ),
  // la roba moldava (Phil, 1 gennaio) [quali, prezzi e forme: proposta]
  nai: tl(
    {
      name: 'Nai (flauto di Pan)',
      shape: ['XX', 'X.'],
      value: 150,
      size: 0.3,
      color: [0.66, 0.46, 0.23],
      weight: 1,
    },
    { name: 'Nai (pan flute)' },
    { name: 'Nai (flauta de Pan)' },
  ),
  camiciaRicamata: tl(
    {
      name: 'Camicia ricamata (ie)',
      shape: ['XX'],
      value: 95,
      size: 0.34,
      color: [0.84, 0.79, 0.67],
      weight: 2,
    },
    { name: 'Embroidered blouse (ie)' },
    { name: 'Blusa bordada (ie)' },
  ),
  brocca: tl(
    {
      name: 'Brocca di terracotta',
      shape: ['X', 'X'],
      value: 50,
      size: 0.26,
      color: [0.58, 0.29, 0.16],
      weight: 4,
    },
    { name: 'Painted clay jug' },
    { name: 'Jarra de barro pintada' },
  ),
  // non si porta allo Zio Tolea: resta a chi lo trova (TOOL_ODDS)
  attrezzo: tl(
    {
      name: 'Attrezzo',
      shape: ['X'],
      value: 0,
      size: 0.3,
      color: [0.62, 0.64, 0.66],
      weight: 0,
    },
    { name: 'Tool' },
    { name: 'Herramienta' },
  ),
  // la roba della cucina: sul piano, sul frigo, nei pensili; il caviale anche nel congelatore
  caviale: tl(
    {
      name: 'Barattolo di caviale nero',
      shape: ['X'],
      value: 90,
      size: 0.1,
      color: [0.2, 0.32, 0.55],
      weight: 3,
    },
    { name: 'Tin of black caviar' },
    { name: 'Lata de caviar negro' },
  ),
  tritacarne: tl(
    {
      name: 'Tritacarne elettrico',
      shape: ['XX', 'XX'],
      value: 65,
      size: 0.28,
      color: [0.85, 0.82, 0.72],
      weight: 3,
    },
    { name: 'Electric meat grinder' },
    { name: 'Picadora eléctrica' },
  ),
  pentolaPressione: tl(
    {
      name: 'Pentola a pressione',
      shape: ['XX', 'XX'],
      value: 55,
      size: 0.32,
      color: [0.7, 0.71, 0.72],
      weight: 3,
    },
    { name: 'Pressure cooker' },
    { name: 'Olla a presión' },
  ),
  // solo nei posti chiusi (vedi SECRETS): peso 0, in giro per casa non si trovano
  collana: tl(
    {
      name: 'Collana di perle',
      shape: ['X'],
      value: 340,
      size: 0.1,
      color: [0.92, 0.88, 0.8],
      weight: 0,
    },
    { name: 'Pearl necklace' },
    { name: 'Collar de perlas' },
  ),
  // alla festa di nozze (docs/design.md, «Le villette», colpo 2): le buste degli invitati sul cuscino dei padrini
  // [proposta]
  regalo: tl(
    {
      name: 'Buste del regalo di nozze',
      shape: ['XX', 'XX'],
      value: 450,
      size: 0.42,
      color: [0.82, 0.16, 0.18],
      weight: 0,
    },
    { name: 'Wedding gift envelopes' },
    { name: 'Sobres del regalo de boda' },
  ),
  damigiana: tl(
    {
      name: 'Damigiana di vino di casa',
      shape: ['X'],
      value: 70,
      hands: true,
      color: [0.3, 0.42, 0.28],
      weight: 0,
    },
    { name: 'Demijohn of home-made wine' },
    { name: 'Garrafa de vino casero' },
  ),
  // il motocoltivatore del capanno delle villette: pesa, lo spinge bene solo il Forte (items/grab.ts)
  motocoltivatore: tl(
    {
      name: 'Motocoltivatore',
      shape: ['X'],
      value: 320,
      hands: true,
      color: [0.62, 0.16, 0.12],
      weight: 0,
    },
    { name: 'Two-wheel tractor' },
    { name: 'Motocultor' },
  ),
  motoSidecar: tl(
    {
      name: 'Moto col sidecar',
      shape: ['X'],
      value: 900,
      hands: true,
      color: [0.25, 0.32, 0.22],
      weight: 0,
    },
    { name: 'Motorbike with sidecar' },
    { name: 'Moto con sidecar' },
  ),
  sacchiCadaveri: tl(
    {
      name: 'Scatola di sacchi per cadaveri',
      shape: ['X'],
      value: 0,
      hands: true,
      color: [0.66, 0.49, 0.3],
      weight: 0,
    },
    { name: 'Box of body bags' },
    { name: 'Caja de bolsas para cadáveres' },
  ),
  samovarOro: tl(
    {
      name: 'Samovar d’oro',
      shape: ['X'],
      value: 0,
      hands: true,
      color: [0.95, 0.72, 0.16],
      weight: 0,
    },
    { name: 'Golden samovar' },
    { name: 'Samovar de oro' },
  ),
  trapanoCaveau: tl(
    {
      name: 'Trapano da caveau',
      shape: ['X'],
      value: 0,
      hands: true,
      color: [0.92, 0.74, 0.16],
      weight: 0,
    },
    { name: 'Vault drill' },
    { name: 'Taladro para cámaras' },
  ),
  trapanoVecchio: tl(
    {
      name: 'Trapano vecchio',
      shape: ['X'],
      value: 0,
      hands: true,
      color: [0.45, 0.25, 0.15],
      weight: 0,
    },
    { name: 'Old drill' },
    { name: 'Taladro viejo' },
  ),
  cassaArmi: tl(
    {
      name: 'Cassa di pistole',
      shape: ['X'],
      value: 0,
      hands: true,
      color: [0.25, 0.32, 0.2],
      weight: 0,
    },
    { name: 'Crate of pistols' },
    { name: 'Caja de pistolas' },
  ),
  pianteBanca: tl(
    {
      name: 'Piante della banca',
      shape: ['XXX'],
      value: 0,
      size: 0.6,
      color: [0.16, 0.3, 0.55],
      weight: 0,
    },
    { name: 'Bank blueprints' },
    { name: 'Planos del banco' },
  ),
  // l'ufficio NAVI (Davide, 19 dicembre): la RAM si sfila dai computer, il server si porta via a braccia
  ram: tl(
    {
      name: 'Banco di RAM',
      shape: ['X'],
      value: 60,
      size: 0.13,
      color: [0.12, 0.42, 0.2],
      weight: 0,
    },
    { name: 'RAM stick' },
    { name: 'Módulo de RAM' },
  ),
  server: tl(
    {
      name: 'Server',
      shape: ['X'],
      value: 380,
      hands: true,
      color: [0.48, 0.48, 0.52],
      weight: 0,
    },
    { name: 'Server' },
    { name: 'Servidor' },
  ),
  // il porto di Navi (docs/porto.md) [valori proposti]
  cassaSigarette: tl(
    {
      name: 'Cassa di sigarette',
      shape: ['X'],
      value: 260,
      hands: true,
      color: [0.62, 0.48, 0.3],
      weight: 0,
    },
    { name: 'Crate of cigarettes' },
    { name: 'Caja de cigarrillos' },
  ),
  cassaVodka: tl(
    {
      name: 'Cassa di vodka',
      shape: ['X'],
      value: 180,
      hands: true,
      color: [0.55, 0.42, 0.28],
      weight: 0,
    },
    { name: 'Crate of vodka' },
    { name: 'Caja de vodka' },
  ),
  bussola: tl(
    {
      name: 'Bussola di bordo',
      shape: ['X'],
      value: 230,
      hands: true,
      color: [0.7, 0.52, 0.2],
      weight: 0,
    },
    { name: 'Ship’s compass' },
    { name: 'Brújula de barco' },
  ),
  timone: tl(
    {
      name: 'Timone di legno',
      shape: ['X'],
      value: 190,
      hands: true,
      color: [0.45, 0.28, 0.15],
      weight: 0,
    },
    { name: 'Wooden ship’s wheel' },
    { name: 'Timón de madera' },
  ),
  batteria: tl(
    {
      name: 'Batteria di macchina',
      shape: ['XX'],
      value: 60,
      size: 0.24,
      color: [0.16, 0.17, 0.2],
      weight: 0,
    },
    { name: 'Car battery' },
    { name: 'Batería de coche' },
  ),
  vinoBuono: tl(
    {
      name: 'Cassetta di vino buono',
      shape: ['XX', 'XX'],
      value: 150,
      size: 0.4,
      color: [0.45, 0.32, 0.18],
      weight: 0,
    },
    { name: 'Crate of good wine' },
    { name: 'Caja de vino bueno' },
  ),
  motoreAuto: tl(
    {
      name: 'Motore di macchina',
      shape: ['X'],
      value: 340,
      hands: true,
      color: [0.5, 0.5, 0.49],
      weight: 0,
    },
    { name: 'Car engine' },
    { name: 'Motor de coche' },
  ),
  generatore: tl(
    {
      name: 'Generatore',
      shape: ['X'],
      value: 280,
      hands: true,
      color: [0.62, 0.14, 0.1],
      weight: 0,
    },
    { name: 'Generator' },
    { name: 'Generador' },
  ),
  // la roba portata via dalla fabbrica, nelle case degli operai di Navi (docs/turni-navi.md)
  cognacNudo: tl(
    {
      name: 'Cognac senza etichetta',
      shape: ['X', 'X', 'X'],
      value: 60,
      size: 0.29,
      color: [0.5, 0.26, 0.08],
      weight: 0,
    },
    { name: 'Unlabelled cognac' },
    { name: 'Coñac sin etiqueta' },
  ),
  tanicaAlcol: tl(
    {
      name: 'Tanica di alcol',
      shape: ['XX', 'XX'],
      value: 90,
      size: 0.36,
      color: [0.75, 0.75, 0.7],
      weight: 0,
    },
    { name: 'Canister of alcohol' },
    { name: 'Bidón de alcohol' },
  ),
  // la festa di nozze: si porta via a due mani, sotto gli occhi di tutti (docs/turni-navi.md)
  cassaVino: tl(
    {
      name: 'Cassa di vino della festa',
      shape: ['X'],
      value: 160,
      hands: true,
      color: [0.5, 0.3, 0.2],
      weight: 0,
    },
    { name: 'Crate of wedding wine' },
    { name: 'Caja de vino de la boda' },
  ),
  maialeArrosto: tl(
    {
      name: 'Maiale arrosto',
      shape: ['X'],
      value: 210,
      hands: true,
      color: [0.6, 0.32, 0.14],
      weight: 0,
    },
    { name: 'Roast pig' },
    { name: 'Cerdo asado' },
  ),
  bustaPaga: tl(
    {
      name: 'Busta paga',
      shape: ['X'],
      value: 140,
      size: 0.18,
      color: [0.72, 0.6, 0.42],
      weight: 0,
    },
    { name: 'Pay packet' },
    { name: 'Sobre de la paga' },
  ),
  candeliere: tl(
    {
      name: "Candeliere d'argento",
      shape: ['X', 'X'],
      value: 170,
      size: 0.34,
      color: [0.7, 0.71, 0.74],
      weight: 0,
    },
    { name: 'Silver candelabrum' },
    { name: 'Candelabro de plata' },
  ),
  calice: tl(
    {
      name: 'Calice della messa',
      shape: ['X'],
      value: 260,
      size: 0.26,
      color: [0.8, 0.6, 0.2],
      weight: 0,
    },
    { name: 'Communion chalice' },
    { name: 'Cáliz de misa' },
  ),
  timbri: tl(
    {
      name: 'Timbri del municipio',
      shape: ['XX'],
      value: 140,
      size: 0.3,
      color: [0.45, 0.3, 0.18],
      weight: 0,
    },
    { name: 'Town hall stamps' },
    { name: 'Sellos del ayuntamiento' },
  ),
  cassettaSoldi: tl(
    {
      name: 'Cassetta dei soldi',
      shape: ['XX', 'XX'],
      value: 420,
      size: 0.36,
      color: [0.2, 0.34, 0.24],
      weight: 0,
    },
    { name: 'Cash box' },
    { name: 'Caja del dinero' },
  ),
  salameCasa: tl(
    {
      name: 'Salame di casa',
      shape: ['XX'],
      value: 50,
      size: 0.3,
      color: [0.55, 0.2, 0.16],
      weight: 0,
    },
    { name: 'Home-made salami' },
    { name: 'Salchichón casero' },
  ),
  rame: tl(
    {
      name: 'Tubi di rame',
      shape: ['XX'],
      value: 75,
      size: 0.36,
      color: [0.78, 0.42, 0.22],
      weight: 0,
    },
    { name: 'Copper pipes' },
    { name: 'Tuberías de cobre' },
  ),
  // va da sola con la sua canzone finché non la si prende: la tira rollApartment, a parte (RADIO_ODDS)
  // [prezzo e forma: proposta]
  radioSovietica: tl(
    {
      name: 'Radio sovietica',
      shape: ['XX', 'XX'],
      value: 120,
      size: 0.45,
      color: [0.44, 0.23, 0.11],
      weight: 0,
    },
    { name: 'Soviet radio' },
    { name: 'Radio soviética' },
  ),
  // sotto le finestre di ogni casa (rollApartment ne tira uno o due, il client ne mostra quanti ci stanno): ghisa da
  // rottamaio, pesante, solo a braccia [proposta]
  termosifone: tl(
    {
      name: 'Termosifone di ghisa',
      shape: ['XXX', 'XXX'],
      value: 85,
      hands: true,
      color: [0.88, 0.85, 0.75],
      weight: 0,
    },
    { name: 'Cast-iron radiator' },
    { name: 'Radiador de hierro fundido' },
  ),
  // l'arma dell'abitante armato (rollApartment: armed): non sta in casa, ce l'ha in mano lui; steso, gli cade e si
  // ruba [proposta]
  pistolaVecchia: tl(
    {
      name: 'Vecchia pistola',
      shape: ['XX'],
      value: 90,
      size: 0.2,
      color: [0.22, 0.22, 0.24],
      weight: 0,
    },
    { name: 'Old pistol' },
    { name: 'Pistola vieja' },
  ),
  fucileCaccia: tl(
    {
      name: 'Fucile da caccia',
      shape: ['XXXX'],
      value: 140,
      size: 1.05,
      color: [0.42, 0.26, 0.14],
      weight: 0,
    },
    { name: 'Hunting rifle' },
    { name: 'Escopeta de caza' },
  ),
};

/** quelli che si trovano in giro per casa */
export const ITEM_KINDS = (Object.keys(ITEMS) as ItemKind[]).filter((k) => ITEMS[k].weight > 0);

/** le stanze delle piante (client/src/world/apartments/apartmentPlans.ts) */
export type RoomKind =
  'soggiorno' | 'cucina' | 'camera' | 'cameretta' | 'corridoio' | 'studio' | 'bagno' | 'officina';
const ALL_ROOMS: readonly RoomKind[] = [
  'soggiorno',
  'cucina',
  'camera',
  'cameretta',
  'corridoio',
  'studio',
  'bagno',
  'officina',
];
/**
 * Dove può stare ogni oggetto, quando sta in giro per casa (non nei posti chiusi né nei cassetti): il client
 * sceglie il posto solo fra quelli di queste stanze [proposta di XVII, 16 dicembre]. Se nella pianta non ce n'è
 * nessuno libero, va nelle stanze vicine di senso (ROOM_NEAR) della prima della lista.
 */
export const ITEM_ROOMS: Record<ItemKind, readonly RoomKind[]> = {
  orologio: ['camera', 'soggiorno', 'studio'],
  anello: ['camera', 'bagno'],
  banconote: ['camera', 'studio', 'cucina'],
  calzino: ['camera', 'cameretta'],
  videocassetta: ['soggiorno', 'camera', 'cameretta'],
  macchinaFoto: ['soggiorno', 'studio', 'camera'],
  cognac: ['soggiorno', 'cucina'],
  vodka: ['cucina', 'soggiorno'],
  // anche sullo scaffale delle conserve, nella cantina delle villette (lì la stanza è «officina»)
  cetriolini: ['cucina', 'officina'],
  telefono: ['corridoio', 'soggiorno', 'studio'],
  cellulare: ['studio', 'soggiorno', 'camera'],
  cristalli: ['soggiorno', 'cucina'],
  icona: ['camera', 'soggiorno'],
  trapano: ['officina', 'corridoio', 'studio'],
  radio: ['cucina', 'soggiorno', 'camera', 'studio'],
  videoregistratore: ['soggiorno', 'camera'],
  servizio: ['cucina', 'soggiorno'],
  samovar: ['cucina', 'soggiorno'],
  walkman: ['cameretta', 'camera', 'soggiorno'],
  pelliccia: ['camera', 'corridoio'],
  televisore: ['soggiorno', 'camera', 'cameretta'],
  tappeto: ['soggiorno', 'camera', 'cameretta', 'studio', 'corridoio', 'cucina'],
  macchinaScrivere: ['studio', 'soggiorno', 'camera'],
  ferroStiro: ['cucina', 'camera', 'bagno'],
  mangianastri: ['cameretta', 'soggiorno', 'camera'],
  medaglie: ['soggiorno', 'studio', 'camera'],
  fisarmonica: ['soggiorno', 'camera', 'cameretta'],
  binocolo: ['studio', 'soggiorno', 'corridoio', 'officina'],
  violino: ['cameretta', 'soggiorno', 'studio'],
  videogioco: ['cameretta', 'soggiorno'],
  proiettore: ['soggiorno', 'studio', 'camera'],
  matrioska: ['soggiorno', 'cameretta', 'camera'],
  nai: ['soggiorno', 'cameretta', 'studio'],
  camiciaRicamata: ['camera', 'soggiorno'],
  brocca: ['cucina', 'soggiorno'],
  attrezzo: ['cucina', 'officina', 'corridoio', 'studio', 'soggiorno'],
  collana: ['camera', 'bagno'],
  rame: ['officina', 'bagno', 'cucina'],
  termosifone: ALL_ROOMS,
  pistolaVecchia: ['camera', 'soggiorno', 'corridoio'],
  fucileCaccia: ['camera', 'soggiorno', 'corridoio'],
  caviale: ['cucina'],
  tritacarne: ['cucina'],
  pentolaPressione: ['cucina'],
  regalo: ['soggiorno'],
  // la cantina delle villette (world/apartments/villa.ts: lì la stanza è «officina»)
  damigiana: ['officina'],
  salameCasa: ['officina'],
  // sta fuori, davanti al capanno (yard): la stanza non conta
  motocoltivatore: ['officina'],
  motoSidecar: ['officina'],
  trapanoCaveau: ['officina'],
  trapanoVecchio: ['officina'],
  cassaArmi: ['officina'],
  pianteBanca: ['studio'],
  sacchiCadaveri: ['officina'],
  samovarOro: ['officina'],
  // l'ufficio NAVI: hanno il loro posto (officeLoot), la stanza non conta
  ram: ['studio'],
  radioSovietica: ['cucina', 'soggiorno', 'camera'],
  server: ['studio'],
  cassaSigarette: ['officina'],
  cassaVodka: ['officina'],
  bussola: ['studio'],
  timone: ['studio'],
  candeliere: ['studio'],
  calice: ['studio'],
  timbri: ['studio'],
  cassettaSoldi: ['studio'],
  batteria: ['officina'],
  vinoBuono: ['officina'],
  motoreAuto: ['officina'],
  generatore: ['officina'],
  cognacNudo: ['cucina', 'soggiorno'],
  cassaVino: ['soggiorno'],
  maialeArrosto: ['soggiorno'],
  tanicaAlcol: ['cucina', 'corridoio', 'camera'],
  bustaPaga: ['camera'],
};
/** se nella stanza giusta non c'è posto: quelle che le somigliano di più, in ordine (mai il bagno per ripiego) */
export const ROOM_NEAR: Record<RoomKind, readonly RoomKind[]> = {
  soggiorno: ['studio', 'camera', 'cameretta', 'cucina', 'corridoio'],
  cucina: ['soggiorno', 'corridoio'],
  camera: ['cameretta', 'soggiorno', 'studio'],
  cameretta: ['camera', 'soggiorno'],
  corridoio: ['soggiorno', 'cucina'],
  studio: ['soggiorno', 'camera'],
  bagno: ['corridoio', 'camera'],
  officina: ['corridoio', 'cucina', 'soggiorno'],
};

/** Livello della serratura: 0 porta socchiusa, 1 normale, 2 blindata. */
export type LockLevel = 0 | 1 | 2;

/** chi abita l'appartamento: la nonna urla e fa chiamare la milizia, il nonno ti viene addosso con la
 * scopa, l'ubriaco dorme pesante sul divano. Padre e madre stanno solo nelle villette (la famiglia): il padre
 * ti viene addosso come il nonno, la madre corre al telefono come la nonna. Operaio e moglie stanno nelle case dei
 * portuali di Navi, coi turni (shifts.ts): lui come il padre, lei come la madre. Il figlio è quello grande delle villette,
 * che torna ubriaco dal bar (rollSon) */
export type ResidentKind =
  'nonna' | 'nonno' | 'ubriaco' | 'padre' | 'madre' | 'operaio' | 'moglie' | 'figlio';
/** chi non insegue: se ti vede va al telefono */
export const PHONES_FIRST: readonly ResidentKind[] = ['nonna', 'madre', 'moglie'];
/** trappole fatte in casa contro i ladri */
export type TrapKind =
  | 'bottiglie'
  | 'barattoli'
  | 'parquet'
  | 'topi'
  | 'cane'
  | 'vetri'
  | 'corrente'
  | 'tagliola'
  | 'mina'
  | 'secchio'
  | 'colla'
  | 'biglie'
  | 'campanello'
  | 'pappagallo';
/** quanto spesso si trovano: [casa povera, casa ricca], e quanto salgono per ogni grado della banda [proposta] */
const TRAP_CHANCE = {
  bottiglie: [0.42, 0.55, 0.01],
  barattoli: [0.42, 0.55, 0.02],
  parquet: [0.5, 0.6, 0],
  topi: [0.8, 0.9, 0],
  cane: [0.24, 0.36, 0.02],
  vetri: [0.45, 0.6, 0.02],
  corrente: [0.3, 0.45, 0.02],
  tagliola: [0.14, 0.3, 0.03],
  mina: [0.05, 0.13, 0.02],
} satisfies Partial<Record<TrapKind, readonly [number, number, number]>>;
/**
 * Quelle del 27 dicembre (Phil: «aggiungi più trappole»), stessi numeri [proposta]. Si tirano a parte, in fondo
 * (moreTraps): il resto della casa resta quello che era
 */
const NEW_TRAPS = {
  secchio: [0.26, 0.34, 0.01],
  colla: [0.24, 0.3, 0.02],
  biglie: [0.24, 0.3, 0.01],
  campanello: [0.2, 0.34, 0.02],
  pappagallo: [0.14, 0.24, 0.01],
} satisfies Partial<Record<TrapKind, readonly [number, number, number]>>;
/** quante ne può avere una casa al massimo: oltre, nelle case piccole non si passa più [proposta] */
export const TRAP_MAX = 8;
/** di queste ce ne può essere più d'una: probabilità della seconda (e della terza) [casa povera, casa ricca] */
const TRAP_MORE: Partial<Record<TrapKind, readonly [number, number]>> = {
  topi: [0.4, 0.65],
  vetri: [0.15, 0.4],
};
const TRAP_KINDS = Object.keys(TRAP_CHANCE) as (keyof typeof TRAP_CHANCE)[];
/** quanta roba c'è come minimo: [casa povera, casa ricca] */
const TRAP_MIN = [3, 5] as const;
/** la trappola garantita in ogni casa non è mai una di quelle che ammazzano o bloccano */
const MILD_TRAPS: TrapKind[] = TRAP_KINDS.filter((k) => k !== 'mina' && k !== 'tagliola');
/** aggiunge quelle nuove, e se la casa ne ha troppe toglie prima i doppioni e poi le ultime tirate */
function moreTraps(traps: TrapKind[], citySeed: number, aptId: string, rich: boolean) {
  const rnd = mulberry32(hashSeed(citySeed, `${aptId}/altre-trappole`));
  rnd();
  const tier = tierOf(citySeed);
  for (const [k, [poor, good, more]] of Object.entries(NEW_TRAPS))
    if (rnd() < (rich ? good : poor) + more * tier) traps.push(k as TrapKind);
  while (traps.length > TRAP_MAX) {
    const twin = traps.reduce((at, k, i) => (traps.indexOf(k) < i ? i : at), -1);
    traps.splice(twin < 0 ? traps.length - 1 : twin, 1);
  }
}
/** queste non si consumano: fanno rumore ogni volta che ci si mette il piede */
export const REUSABLE_TRAPS: readonly TrapKind[] = ['parquet', 'vetri'];

/** quanto è facile svegliarlo (rumore per unità di sonno) */
export const RESIDENT_SENSE: Record<ResidentKind, number> = {
  nonna: 1,
  nonno: 0.8,
  ubriaco: 0.3,
  // il padre lavora in fabbrica e dorme sodo; la madre ha il sonno leggero dei bambini piccoli [proposta]
  padre: 0.6,
  madre: 1.1,
  operaio: 0.6,
  moglie: 1,
  // dorme la sbornia, e più ancora dopo il rientro (DEEP_SLEEP)
  figlio: 0.4,
};

/**
 * Posti chiusi dentro gli appartamenti: la roba lì dentro si prende solo con l'attrezzo giusto o
 * con l'abilità giusta (vedi TOOLS e canOpen in gear.ts).
 */
export type SecretKind = 'cassaforte' | 'baule' | 'vetrina' | 'tubi';
export const SECRET_KINDS: readonly SecretKind[] = ['cassaforte', 'baule', 'vetrina', 'tubi'];
const SECRET_CHANCE: Record<SecretKind, readonly [number, number]> = {
  cassaforte: [0.05, 0.4],
  baule: [0.22, 0.4],
  vetrina: [0.14, 0.45],
  tubi: [0.35, 0.3],
};
const SECRET_LOOT: Record<SecretKind, readonly ItemKind[]> = {
  cassaforte: ['collana', 'collana', 'anello', 'banconote'],
  baule: [
    'pelliccia',
    'cognac',
    'vodka',
    'macchinaFoto',
    'calzino',
    'icona',
    'medaglie',
    'binocolo',
  ],
  vetrina: ['cristalli', 'servizio', 'orologio', 'cristalli', 'matrioska', 'brocca'],
  tubi: ['rame'],
};

/**
 * Mobili da frugare: cassetti e ante che apre chiunque, a mano, facendo un po' di rumore. Quali ci sono in
 * casa lo sa la pianta (client); qui si tira solo la roba che c'è dentro, e il client la mette nel mobile
 * numero `drawer % quanti ce ne sono`.
 */
export const DRAWER_FURNITURE = [
  'comodino',
  'scrivania',
  'valigia',
  'toeletta',
  'cassapanca',
  'cassettiera',
  'secretaire',
  'credenza',
  'mobile-tv',
  'scarpiera',
  // le mensole della cucina: il pensile sopra il lavello e la mensola delle spezie
  'pensile',
  'mensola-spezie',
  // i mobili nuovi della lista di fred (blender/casa/mobili2.py)
  'scrivania-bambino',
  'specchiera-ingresso',
  'mobile-bar',
  'congelatore',
  'banco-sgabuzzino',
  'base-cucina',
  // le villette: i soldi nascosti nel cassetto della cenere della stufa (blender/villette/casa.py), nel materasso
  // della nonna, nella scatola dei bottoni, dietro l'icona (catalog/casa/nascondigli.ts)
  'stufa-mattoni',
  'materasso-nonna',
  'scatola-bottoni',
  'icona-nascondiglio',
] as const;
/** i nascondigli dei soldi delle villette (docs/design.md, «Le villette»): uno o due per casa, mai gli stessi */
export const VILLA_STASHES = [
  'stufa-mattoni',
  'materasso-nonna',
  'scatola-bottoni',
  'icona-nascondiglio',
] as const;
export type VillaStash = (typeof VILLA_STASHES)[number];
/** cosa c'è in un nascondiglio: soldi e oro di famiglia [proposta] */
const STASH_LOOT: readonly ItemKind[] = [
  'banconote',
  'banconote',
  'banconote',
  'anello',
  'collana',
  'orologio',
];
/** la roba in più di una villetta (una famiglia intera ha più roba di un appartamento) [proposta] */
const VILLA_MORE = [3, 3] as const;
const VILLA_DRAWERS = [2, 2] as const;
export type DrawerFurniture = (typeof DRAWER_FURNITURE)[number];
/** roba piccola da cassetto [proposta] */
const DRAWER_LOOT: readonly ItemKind[] = [
  'banconote',
  'banconote',
  'orologio',
  'anello',
  'calzino',
  'calzino',
  'videocassetta',
  'walkman',
  'videogioco',
  'collana',
  'icona',
  'cognac',
  'vodka',
  // nei mobili della cucina e nel congelatore (items/drawers.ts: DRAWER_FITS)
  'caviale',
  'caviale',
];
/** quanta roba nei cassetti: [minimo, in più a caso] per casa povera e ricca [proposta] */
const DRAWER_COUNT = [
  [1, 2],
  [2, 3],
] as const;

export interface ApartmentRoll {
  lock: LockLevel;
  /**
   * oggetti dell'appartamento: id stabile, tipo e indice del punto in cui sta; `secret`: in un posto chiuso;
   * `drawer`: dentro un mobile da frugare
   */
  items: {
    id: string;
    kind: ItemKind;
    spot: number;
    secret?: SecretKind;
    drawer?: number;
    /** ce l'ha in mano l'abitante (la sua arma): non sta da nessuna parte finché non gli cade */
    carried?: boolean;
    /** sta fuori, alla festa nel cortile (le buste del regalo, sul tavolo dei padrini) */
    party?: boolean;
    /** le villette: i soldi nascosti, in quel nascondiglio (un mobile da frugare; `drawer` c'è lo stesso) */
    stash?: VillaStash;
    /** le villette: sta in cortile, davanti al capanno (si vede e si prende senza aprire la casa) */
    yard?: boolean;
    /** un attrezzo dimenticato: chi lo prende se lo tiene */
    tool?: ToolId;
  }[];
  /** posti chiusi che ci sono in casa */
  secrets: SecretKind[];
  /** pochi appartamenti per palazzo hanno roba buona; gli altri poca e da poco */
  rich: boolean;
  /** chi c'è in casa stanotte (null: al lavoro, in dacia, all'ospedale) */
  resident: ResidentKind | null;
  /** dove dorme */
  bed: 'letto' | 'divano';
  /** non dorme: gira per casa con la lampada in mano */
  awake: boolean;
  /** raro: chi abita la casa ha un'arma, e ti spara (null: niente). È anche fra gli items, `carried` */
  armed: 'pistolaVecchia' | 'fucileCaccia' | null;
  /** un tipo può comparire più volte: ognuna si chiama col suo numero in questa lista (trapKey) */
  traps: TrapKind[];
  /**
   * le villette: la famiglia, persona per persona (la prima è anche `resident`). `slot` è il posto fisso in casa
   * (0 padre, 1 madre, 2 nonno, 3 nonna, 4 figlio) e dà la chiave della persona (residentKey). Negli appartamenti non c'è, tranne
   * a Navi quando in casa resta la moglie (0 operaio, 1 moglie)
   */
  family?: FamilyMember[];
  /** le case dei portuali di Navi: il turno di chi ci abita (shifts.ts); senza, riposa */
  shift?: HomeShift;
}

export interface FamilyMember {
  kind: ResidentKind;
  slot: number;
  bed: 'letto' | 'divano';
  awake: boolean;
}

/** Id stabile di un appartamento: palazzo-piano-lato. */
export const apartmentId = (building: number, floor: number, side: number) =>
  `a${building}-${floor}-${side < 0 ? 'L' : 'R'}`;

/**
 * La scala crollata (docs/design.md, «Tipi di scala»): palazzo (numero interno) → piano da cui parte la rampa
 * crollata, chiusa dalla barricata. I palazzi 18 e 8 (c12 e c3, nove piani): crolla la rampa fra il quinto e il
 * sesto; il 15 (c10, cinque piani): quella fra il terzo e il quarto.
 * Il tipo di scala sta nella pianta del client (`"scala": "crollata"`); il piano sta qui perché serve al bottino.
 */
export const COLLAPSED_STAIRS: Readonly<Record<number, number>> = { 31: 4, 22: 4, 29: 2 };
/** l'appartamento sta sopra la rampa crollata: ci si arriva solo sfondando la barricata o dai balconi */
export const aboveCollapse = (apt: string) => {
  const m = /^a(\d+)-(\d+)-/.exec(apt);
  const f = m ? COLLAPSED_STAIRS[Number(m[1])] : undefined;
  return f !== undefined && Number(m![2]) > f;
};

/** L'indice del palazzo scritto nell'id di un appartamento. */
export const buildingOf = (apt: string) => Number(/^a(\d+)-/.exec(apt)?.[1] ?? -1);

/**
 * Le villette (docs/design.md, «Le villette») sono case intere: il loro id è come quello di un appartamento al
 * piano terra, ma con V al posto del lato («a57-0-V»).
 */
export const villaId = (building: number) => `a${building}-0-V`;
/**
 * Le piante delle villette (Phil, 17 dicembre: erano tutte uguali dentro). I muri sono quelli della casetta di fred,
 * quattro stanze attorno al corridoio, e la cantina sta sotto la stanza dietro a −z: cambia quale stanza è dove.
 * `front` scambia le due stanze davanti (soggiorno e stanza della stufa), `back` le due dietro (cucina e camera:
 * con `back` la botola è in camera, sotto il letto dei genitori). `wealth`: −1 povera (meno mobili e meno roba),
 * 1 ricca (il tappeto appeso, l'orologio a pendolo, più roba) [proposta]
 */
export const VILLA_PLANS = [
  { name: 'solita', front: false, back: false, wealth: 0 },
  { name: 'ricca', front: true, back: false, wealth: 1 },
  { name: 'povera', front: false, back: true, wealth: -1 },
  { name: 'rovesciata', front: true, back: true, wealth: 0 },
] as const;
export type VillaPlan = (typeof VILLA_PLANS)[number];
/** la pianta di una villetta: dal numero del palazzo, così le sei case vicine sono tutte diverse */
export const villaPlan = (aptId: string): VillaPlan =>
  VILLA_PLANS[(Number(/^a(\d+)-/.exec(aptId)?.[1]) || 0) % VILLA_PLANS.length]!;
export const isVilla = (apt: string) => apt.endsWith('-V');
/**
 * I tipi di casa (docs/design.md, «Sei villette diverse»): la casetta con la veranda e la soffitta delle cianfrusaglie, la
 * casa con la soffitta abitata e l'abbaino, la casa di paese col portico. Sotto, una di tre cantine: di terra, a volta
 * con le botti, la distilleria a due stanze.
 * Le quattro del 23 dicembre: il funzionario (dentro è la casa con la soffitta), il vignaiolo (dentro è quella col
 * portico), il meccanico e il cantiere (dentro la casetta; il cantiere di sopra è il primo piano grezzo)
 */
export type VillaType =
  'casetta' | 'soffitta' | 'portico' | 'funzionario' | 'vignaiolo' | 'meccanico' | 'cantiere';
export type VillaCellar = 'terra' | 'volta' | 'distilleria';
/** quale casa e quale cantina ha ogni villetta: tutti i tipi ci sono sia nel quartiere sia a Navi [proposta] */
const VILLA_KINDS: Record<string, { type: VillaType; cellar: VillaCellar }> = {
  // il quartiere (VILLA_BUILDINGS)
  [villaId(136)]: { type: 'meccanico', cellar: 'distilleria' },
  [villaId(137)]: { type: 'portico', cellar: 'volta' },
  [villaId(138)]: { type: 'cantiere', cellar: 'terra' },
  [villaId(139)]: { type: 'vignaiolo', cellar: 'distilleria' },
  [villaId(140)]: { type: 'soffitta', cellar: 'volta' },
  [villaId(141)]: { type: 'funzionario', cellar: 'volta' },
  // Navi, V1–V5 (NAVI_VILLAS)
  [villaId(950)]: { type: 'portico', cellar: 'terra' },
  [villaId(951)]: { type: 'vignaiolo', cellar: 'volta' },
  [villaId(952)]: { type: 'casetta', cellar: 'distilleria' },
  [villaId(953)]: { type: 'funzionario', cellar: 'distilleria' },
  [villaId(954)]: { type: 'soffitta', cellar: 'volta' },
};
export const villaKind = (apt: string) =>
  VILLA_KINDS[apt] ?? { type: 'casetta' as const, cellar: 'terra' as const };
/** id di un appartamento o di una villetta */
export const APT_ID = /^a\d+-\d+-[LRV]$/;
/**
 * Chi abita una casa si chiama con la chiave della casa; nelle villette la famiglia è di più persone: la prima
 * (il padre, slot 0) ha la chiave della casa, le altre «a57-0-V~2» (lo slot dopo la tilde)
 */
export const RESIDENT_KEY = /^a\d+-\d+-[LRV](?:~[1-4])?$/;
export const residentKey = (apt: string, slot: number) => (slot ? `${apt}~${slot}` : apt);
/** la casa di una chiave di abitante */
export const aptOfKey = (key: string) => key.split('~')[0]!;
const slotOfKey = (key: string) => Number(key.split('~')[1] ?? 0);
/** Chi è la persona di una chiave, stanotte: null se in quella casa non c'è. */
export function residentRoll(citySeed: number, key: string) {
  const roll = rollApartment(citySeed, aptOfKey(key));
  const slot = slotOfKey(key);
  if (!roll.family)
    return !slot && roll.resident
      ? { kind: roll.resident, awake: roll.awake, armed: roll.armed }
      : null;
  const m = roll.family.find((f) => f.slot === slot);
  // l'arma ce l'ha solo il padre (chi ha la chiave della casa)
  return m ? { kind: m.kind, awake: m.awake, armed: slot ? null : roll.armed } : null;
}
/** Le chiavi di chi abita una casa stanotte (una sola negli appartamenti, la famiglia nelle villette). */
export function residentKeys(citySeed: number, apt: string) {
  const roll = rollApartment(citySeed, apt);
  if (roll.family) return roll.family.map((f) => residentKey(apt, f.slot));
  return roll.resident ? [apt] : [];
}

/**
 * Il nonno di guardia (docs/design.md, «Le villette», colpo 3) [proposta, i numeri]: in poco più di metà delle
 * villette col nonno, d'estate, dorme sulla branda del capanno per fare la guardia all'orto; uno su sette col fucile
 */
// tolto da Davide il 19 dicembre: nel cortile non si poteva né colpire né sollevare. Il nonno dorme sempre in casa
const GUARD_ODDS = 0;
/** una notte su tre la moto col sidecar sta nel cortile di una villetta (mai quella della festa) [proposta] */
const SIDECAR_ODDS = 1 / 3;
/** La villetta con la moto col sidecar in cortile stanotte, o null. */
export function sidecarVilla(citySeed: number): string | null {
  const r = mulberry32(hashSeed(citySeed, 'sidecar'));
  if (r() >= SIDECAR_ODDS) return null;
  const party = partyVilla(citySeed);
  const free = ROB_VILLAS.map(villaId).filter((a) => a !== party);
  return free[Math.floor(r() * free.length)] ?? null;
}
/** quanto prende la mira il nonno del capanno col fucile (ms) [proposta] */
export const GUARD_AIM_MS = 1800;
const GUARD_ARMED = 0.15;
function guardRoll(citySeed: number, aptId: string) {
  const r = mulberry32(hashSeed(citySeed, `${aptId}/capanno`));
  return r() < GUARD_ODDS ? { armed: r() < GUARD_ARMED } : null;
}
/** Il nonno che dorme nel capanno della villetta stanotte, o null (niente nonno, o è in casa, o c'è la festa). */
export function shedGuard(citySeed: number, aptId: string): { armed: boolean } | null {
  if (!isVilla(aptId) || partyVilla(citySeed) === aptId) return null;
  const rf = mulberry32(hashSeed(citySeed, `${aptId}/famiglia`));
  rf(); // la madre sveglia
  if (rf() >= 0.8) return null; // niente nonno
  return guardRoll(citySeed, aptId);
}

/** il figlio grande è fuori, al bar (shifts.ts): solo nelle villette aperte, e non in quella della festa */
const sonOf = (citySeed: number, aptId: string) =>
  partyVilla(citySeed) === aptId || villaAway(citySeed, aptId) ? null : rollSon(citySeed, aptId);

/** la famiglia di una villetta: padre e madre sempre, i nonni quasi sempre [proposta] */
function rollFamily(citySeed: number, aptId: string): FamilyMember[] {
  const rf = mulberry32(hashSeed(citySeed, `${aptId}/famiglia`));
  const out: FamilyMember[] = [
    { kind: 'padre', slot: 0, bed: 'letto', awake: false },
    // la madre a volte è in piedi col bambino che non dorme
    { kind: 'madre', slot: 1, bed: 'letto', awake: rf() < 0.2 },
  ];
  // il nonno russa sul divano davanti al televisore acceso, la nonna dorme nella stanza della stufa; se fa la
  // guardia all'orto, il nonno dorme nel capanno (shedGuard) e in casa non c'è
  if (rf() < 0.8 && !guardRoll(citySeed, aptId))
    out.push({ kind: 'nonno', slot: 2, bed: 'divano', awake: false });
  if (rf() < 0.8) out.push({ kind: 'nonna', slot: 3, bed: 'letto', awake: false });
  if (sonOf(citySeed, aptId)) out.push({ kind: 'figlio', slot: 4, bed: 'letto', awake: false });
  return out;
}

/**
 * Le casette in pianta (`"tipo": "casetta"` in client/src/world/city/pianta.json), per indice di palazzo: il server
 * non legge la pianta, plan.ts controlla all'avvio che siano ancora queste.
 */
export const VILLA_BUILDINGS = [136, 137, 138, 139, 140, 141] as const;
/** quelle dove si ruba: casa di Ponchutov no [deciso da Phil, 26 dicembre] */
const ROB_VILLAS = VILLA_BUILDINGS.filter((b) => b !== MECHANIC_VILLA);
export const mechanicHome = (apt: string) => apt === villaId(MECHANIC_VILLA);
/**
 * Le cinque villette sulla collina di Navi, V1–V5 (dove stanno: client/src/world/navi/layout.ts, che controlla
 * all'avvio che siano queste). Fuori dall'elenco qui sopra: la festa e la moto col sidecar restano nel quartiere
 */
export const NAVI_VILLAS = [950, 951, 952, 953, 954] as const;
/**
 * Le due case dei portuali di Navi (numeri interni; dove stanno: client/src/world/navi/layout.ts, che controlla all'avvio
 * che siano queste): aperte tutte le notti, tanto ci si arriva solo pagando il ponte [chiesto da Phil, 26 dicembre: due
 * palazzine da derubare a Navi; sempre aperte: proposta]
 */
export const NAVI_FLATS = [901, 903] as const;
/** la casa sta di là dal lago: ci si arriva solo col ponte abbassato */
export const inNavi = (apt: string) =>
  [...NAVI_VILLAS, ...NAVI_FLATS].some((b) => b === buildingOf(apt));
/**
 * La roba delle case di Navi vale un quinto in più [deciso da Phil, 30 dicembre: per ripagare i 500 lei del ponte]: case dei
 * portuali, villette sulla collina e quello che hanno attorno (annexes.ts). Le navi e i posti pubblici no
 */
export const NAVI_WORTH = 1.2;
/** quanto vale quella cosa per lo Zio Tolea, prima che si stufi e si tenga la sua parte */
export const itemValue = (id: string, kind: ItemKind) => {
  const kept = depotItem(id);
  if (kept) return kept.value;
  const from = id.split(':')[0]!;
  const home = annexVilla(from) ?? from;
  return Math.round(ITEMS[kind].value * (APT_ID.test(home) && inNavi(home) ? NAVI_WORTH : 1));
};
/** dove si può fare la festa: le tre (non quella di Ponchutov) sulla strada sterrata, col prato davanti al cancello per il tendone */
const PARTY_VILLAS = [137, 138, 139] as const;
/** una notte su quattro c'è una festa di nozze in una villetta (docs/design.md, «Le villette», colpo 2) [proposta] */
export const PARTY_ODDS = 0.25;
/** La villetta con la festa di nozze stanotte, o null se stanotte non c'è festa. */
export function partyVilla(citySeed: number): string | null {
  const r = mulberry32(hashSeed(citySeed, 'festa'));
  if (r() >= PARTY_ODDS) return null;
  return villaId(PARTY_VILLAS[Math.floor(r() * PARTY_VILLAS.length)]!);
}

/**
 * I palazzi che certe notti si aprono (numeri interni) e quanti piani hanno, nell'ordine della pianta: il server non la
 * legge, plan.ts controlla all'avvio che siano ancora questi
 */
export const OPEN_BLOCKS: readonly (readonly [bi: number, floors: number])[] = [
  [0, 5],
  [1, 5],
  [8, 9],
  [9, 5],
  [12, 5],
  [13, 9],
  [20, 5],
  [21, 5],
  [22, 9],
  [23, 12],
  [24, 9],
  [25, 5],
  [27, 5],
  [29, 5],
  [30, 5],
  [31, 9],
];
/** quanti palazzi sono aperti ogni notte */
const OPEN_COUNT = 3;
/**
 * In quali palazzi si entra stanotte: a caso dal seme della notte, uguali per tutti. Gli altri hanno il portone chiuso.
 */
export function openTonight(seed: number): number[] {
  const rnd = mulberry32(hashSeed(seed, 'portoni'));
  const pool = OPEN_BLOCKS.map(([bi]) => bi);
  const out: number[] = [];
  while (out.length < OPEN_COUNT) out.push(...pool.splice(Math.floor(rnd() * pool.length), 1));
  return out.sort((a, b) => a - b);
}
/** tutte le case del quartiere in cui si entra stanotte: quelle dei palazzi aperti e le villette */
export const openHomes = (seed: number): string[] => [
  ...openTonight(seed).flatMap((b) =>
    Array.from({ length: OPEN_BLOCKS.find(([bi]) => bi === b)![1] }, (_, f) => [
      apartmentId(b, f, -1),
      apartmentId(b, f, 1),
    ]).flat(),
  ),
  ...openVillas(seed).filter((v) => !inNavi(v)),
];

/** quante villette sono aperte ogni notte, con la famiglia in casa [deciso da Davide, 18 dicembre] */
export const OPEN_VILLAS = 2;
/** e quante delle cinque di Navi, per chi ha pagato il ponte [deciso da Phil, 21 dicembre] */
const OPEN_NAVI = 2;
/**
 * Le villette aperte stanotte: quella della festa, se c'è, e le altre a sorte con la notte. Nelle altre la famiglia
 * è via: porta e finestrella sbarrate, dentro non c'è nessuno, e non escono nelle soffiate. Da Ponchutov non si ruba mai
 */
export function openVillas(lootSeed: number): string[] {
  const party = partyVilla(lootSeed);
  const rest: string[] = ROB_VILLAS.map(villaId).filter((a) => a !== party);
  const navi: string[] = NAVI_VILLAS.map(villaId);
  // ognuna col suo seme: aggiungere Navi non ha cambiato quali si aprono nel quartiere
  for (const [list, salt] of [
    [rest, 'ville aperte'],
    [navi, 'ville aperte di Navi'],
  ] as const) {
    const r = mulberry32(hashSeed(lootSeed, salt));
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
  }
  return [
    ...[...(party ? [party] : []), ...rest].slice(0, OPEN_VILLAS),
    ...navi.slice(0, OPEN_NAVI),
  ];
}
/** una villetta chiusa stanotte (openVillas) */
export const villaAway = (lootSeed: number, apt: string) =>
  isVilla(apt) && !openVillas(lootSeed).includes(apt);

const MAX_ITEMS = 7;
/**
 * Quanto spesso chi è in casa è armato [proposta]: una casa abitata su 70, una volta e mezza nelle case ricche, e
 * il 10% in più per ogni grado della banda (al grado più alto, più o meno una su 30 fra le ricche)
 */
const ARMED_ODDS = 1 / 70;
/**
 * La radio sovietica accesa: al massimo una per palazzo o villetta [deciso da Phil, 22 dicembre], e di rado
 * [deciso da Phil, 24 dicembre: prima era due volte su tre e sembrava esserci sempre]: una su dodici [proposta]. Nei palazzi alti sta nei primi cinque piani, quelli che hanno tutti.
 */
const RADIO_ODDS = 1 / 12;
const RADIO_FLOORS = 5;
/** la casa di quel palazzo dove stanotte c'è la radio */
function radioHome(citySeed: number, building: number) {
  const r = mulberry32(hashSeed(citySeed, `a${building}/radio`));
  if (r() >= RADIO_ODDS) return null;
  return `${Math.floor(r() * RADIO_FLOORS)}-${r() < 0.5 ? 'L' : 'R'}`;
}
/**
 * «molto molto raramente» (Phil, 1 gennaio) in casa c'è un attrezzo di quelli da cintura: una casa su 80 [proposta]. Uno
 * qualunque, con la stessa probabilità
 */
const TOOL_ODDS = 1 / 80;
const LOST_TOOLS: readonly ToolId[] = [
  'pinze',
  'piede',
  'chiave',
  'salame',
  'scotch',
  'tagliavetro',
  'stetoscopio',
];
const ARMED_RICH = 1.5;
const ARMED_PER_RANK = 0.1;
/**
 * Paura in città (deciso da Phil, 16 dicembre: se si ammazza tanta gente, è più probabile trovarli armati) [numeri:
 * proposta]: ogni casa coi sigilli della milizia (ci è morto qualcuno nelle ultime notti) alza le probabilità del 60%,
 * fino a 7 case (×5,2)
 */
const ARMED_PER_FEAR = 0.6;
/**
 * termosifoni per casa: due in metà delle case, uno nelle altre, uno e mezzo in media [proposta di XVII, 16 dicembre]
 * (quanti posti sotto le finestre ci sono lo sa la pianta: il client mette solo quelli che ci stanno)
 */
const RADIATORS = [1, 2] as const;

/**
 * Il seme della notte: cambia ogni notte e porta con sé il grado della banda (0..7) e la paura (0..7, le case coi
 * morti delle ultime notti), così client e server tirano le stesse case senza passarsi altro.
 */
export const nightSeed = (citySeed: number, nights: number, rank: number, fear = 0) =>
  ((citySeed * 31 + nights) * 8 + Math.min(7, fear)) * 8 + Math.min(7, rank);
const tierOf = (seed: number) => seed % 8;
const fearOf = (seed: number) => Math.floor(seed / 8) % 8;

/**
 * Cosa c'è in un appartamento. Funzione pura: client e server ottengono lo stesso risultato
 * (il server per i valori, il client per mostrare gli oggetti).
 */
export function rollApartment(citySeed: number, aptId: string): ApartmentRoll {
  const roll = rollHome(citySeed, aptId);
  // la radio accesa: in fondo alla lista, così il resto della casa (e i suoi id) resta com'era
  const radio = radioHome(citySeed, buildingOf(aptId));
  if (radio && (isVilla(aptId) || aptId.endsWith(`-${radio}`)))
    roll.items.push({
      id: `${aptId}:${roll.items.length}`,
      kind: 'radioSovietica',
      spot: hashSeed(citySeed, `${aptId}/radio`) % 1000,
    });
  // e l'attrezzo dimenticato, allo stesso modo
  const r = mulberry32(hashSeed(citySeed, `${aptId}/attrezzo`));
  if (r() < TOOL_ODDS)
    roll.items.push({
      id: `${aptId}:${roll.items.length}`,
      kind: 'attrezzo',
      tool: LOST_TOOLS[Math.floor(r() * LOST_TOOLS.length)]!,
      spot: Math.floor(r() * 1000),
    });
  return roll;
}

function rollHome(citySeed: number, aptId: string): ApartmentRoll {
  const tier = tierOf(citySeed);
  const rnd = mulberry32(hashSeed(citySeed, aptId));
  const r = rnd();
  const lock: LockLevel = r < 0.12 ? 0 : r < 0.75 ? 1 : 2;
  // uno su cinque è "buono": in un palazzo da 10-18 appartamenti ce ne sono 2 o 3, gli altri sono poveri
  // sopra la scala crollata le case ricche sono più della metà: chi ci abita non scende da mesi [proposta]
  const rich = rnd() < (aboveCollapse(aptId) ? 0.6 : 0.2 + tier * 0.02);
  const count = rich
    ? 3 + Math.floor(rnd() * (MAX_ITEMS - 2)) + (lock === 2 ? 1 : 0)
    : Math.floor(rnd() * 3);
  const kinds = rich ? ITEM_KINDS : ITEM_KINDS.filter((k) => ITEMS[k].value <= 70);
  const total = kinds.reduce((s, k) => s + ITEMS[k].weight, 0);
  const items: ApartmentRoll['items'] = [];
  for (let i = 0; i < Math.min(count, MAX_ITEMS); i++) {
    let x = rnd() * total;
    let kind = kinds[0]!;
    for (const k of kinds) {
      x -= ITEMS[k].weight;
      if (x <= 0) {
        kind = k;
        break;
      }
    }
    items.push({ id: `${aptId}:${i}`, kind, spot: Math.floor(rnd() * 1000) });
  }
  // Chi è in casa: nei ricchi un po' più spesso nessuno (dacia), ma più trappole. [proposta]
  const home = rnd() < (rich ? 0.6 : 0.7);
  const k = rnd();
  let resident: ResidentKind | null = home
    ? k < 0.45
      ? 'nonna'
      : k < 0.75
        ? 'nonno'
        : 'ubriaco'
    : null;
  const traps: TrapKind[] = TRAP_KINDS.flatMap((k) => {
    const [poor, good, more] = TRAP_CHANCE[k];
    if (rnd() >= (rich ? good : poor) + more * tier) return [];
    const again = TRAP_MORE[k]?.[rich ? 1 : 0] ?? 0;
    return rnd() < again ? (rnd() < again ? [k, k, k] : [k, k]) : [k];
  });
  let awake = !!resident && rnd() < (resident === 'ubriaco' ? 0.3 : 0.55);
  // nessuna casa è mai tranquilla
  while (traps.filter((k) => MILD_TRAPS.includes(k)).length < TRAP_MIN[rich ? 1 : 0]) {
    const t = MILD_TRAPS[Math.floor(rnd() * MILD_TRAPS.length)]!;
    if (!traps.includes(t) || t === 'topi') traps.push(t);
  }
  moreTraps(traps, citySeed, aptId, rich);
  // i posti chiusi, e cosa c'è dentro
  const secrets = SECRET_KINDS.filter((k) => rnd() < SECRET_CHANCE[k][rich ? 1 : 0]);
  // il funzionario la cassaforte ce l'ha sempre (la combinazione è dietro il calendario, annexes.ts)
  if (villaKind(aptId).type === 'funzionario' && !secrets.includes('cassaforte'))
    secrets.unshift('cassaforte');
  for (const secret of secrets) {
    const pool = SECRET_LOOT[secret];
    const n = secret === 'tubi' || rich ? 2 : 1;
    for (let i = 0; i < n; i++)
      items.push({
        id: `${aptId}:${items.length}`,
        kind: pool[Math.floor(rnd() * pool.length)]!,
        spot: i,
        secret,
      });
  }
  // la roba nei cassetti: un generatore suo, così il resto della casa resta com'era
  const rd = mulberry32(hashSeed(citySeed, `${aptId}/cassetti`));
  const [min, more] = DRAWER_COUNT[rich ? 1 : 0];
  const nd = min + Math.floor(rd() * (more + 1));
  for (let i = 0; i < nd; i++)
    items.push({
      id: `${aptId}:${items.length}`,
      kind: DRAWER_LOOT[Math.floor(rd() * DRAWER_LOOT.length)]!,
      spot: i,
      drawer: Math.floor(rd() * 1000),
    });
  // i termosifoni sotto le finestre: uno o due per casa, con un generatore suo, così il resto della casa resta com'era
  const rt = mulberry32(hashSeed(citySeed, `${aptId}/termosifoni`));
  const radiators = RADIATORS[rt() < 0.5 ? 0 : 1];
  for (let i = 0; i < radiators; i++)
    items.push({ id: `${aptId}:${items.length}`, kind: 'termosifone', spot: i });
  // le case dei portuali: chi lavora stanotte e quello che si è portato a casa. Tutto in fondo, e con generatori suoi
  const shift = isShiftHome(aptId) ? rollShift(citySeed, aptId) : null;
  if (shift) {
    resident = 'operaio';
    awake = shift.shift === 'notte';
    factoryLoot(citySeed, aptId, items);
  } else if (isShiftHome(aptId) && resident && payNight(citySeed)) {
    // la notte della paga dorme meno gente
    awake ||= mulberry32(hashSeed(citySeed, `${aptId}/paga sveglio`))() < 0.4;
  }
  // l'abitante armato: un generatore suo, così il resto della casa resta com'era
  const ra = mulberry32(hashSeed(citySeed, `${aptId}/arma`));
  const odds =
    ARMED_ODDS *
    (rich ? ARMED_RICH : 1) *
    (1 + tier * ARMED_PER_RANK) *
    (1 + fearOf(citySeed) * ARMED_PER_FEAR);
  const armed =
    resident && !shift && ra() < odds ? (ra() < 0.6 ? 'pistolaVecchia' : 'fucileCaccia') : null;
  if (armed) items.push({ id: `${aptId}:${items.length}`, kind: armed, spot: 0, carried: true });
  if (isVilla(aptId)) {
    // la villetta: c'è sempre la famiglia (deciso da Phil); l'arma, se c'è, ce l'ha il padre
    const family = rollFamily(citySeed, aptId);
    const head = family[0]!;
    const gun = armed ?? (ra() < odds ? (ra() < 0.3 ? 'pistolaVecchia' : 'fucileCaccia') : null);
    if (gun && !armed)
      items.push({ id: `${aptId}:${items.length}`, kind: gun, spot: 0, carried: true });
    // la notte della festa: tutti svegli e fuori, e sul tavolo dei padrini le buste del regalo
    if (partyVilla(citySeed) === aptId) {
      for (const m of family) m.awake = true;
      // le buste, le due casse di vino e il maiale: `spot` è il posto (partySpots in villa.ts)
      (['regalo', 'cassaVino', 'cassaVino', 'maialeArrosto'] as const).forEach((kind, spot) =>
        items.push({ id: `${aptId}:${items.length}`, kind, spot, party: true }),
      );
    }
    villaLoot(citySeed, aptId, items);
    // il cane alla catena in cortile: c'è sempre, ed è la trappola «cane» degli appartamenti (uno solo per casa)
    const yard = [...traps.filter((t) => t !== 'cane'), 'cane' as const];
    return {
      lock,
      items,
      secrets,
      rich,
      resident: head.kind,
      bed: head.bed,
      awake: head.awake,
      armed: gun,
      traps: yard,
      family,
    };
  }
  return {
    lock,
    items,
    secrets,
    rich,
    resident,
    bed: resident === 'ubriaco' ? 'divano' : 'letto',
    awake,
    armed,
    traps,
    ...(shift ? { shift } : {}),
    ...(shift?.wife
      ? {
          family: [
            { kind: 'operaio' as const, slot: 0, bed: 'letto' as const, awake },
            { kind: 'moglie' as const, slot: 1, bed: 'divano' as const, awake: true },
          ],
        }
      : {}),
  };
}

/** la casa di un portuale di Navi, dove contano i turni */
export const isShiftHome = (apt: string) => NAVI_FLATS.some((b) => b === buildingOf(apt));

/** la roba della fabbrica in casa di un operaio, e la notte della paga le buste nei cassetti [proposta] */
function factoryLoot(citySeed: number, aptId: string, items: ApartmentRoll['items']) {
  const rf = mulberry32(hashSeed(citySeed, `${aptId}/fabbrica`));
  const add = (kind: ItemKind, more: Partial<ApartmentRoll['items'][number]> = {}) =>
    items.push({ id: `${aptId}:${items.length}`, kind, spot: Math.floor(rf() * 1000), ...more });
  if (rf() < 0.85) add('cognacNudo');
  if (rf() < 0.5) add('tanicaAlcol');
  // in una casa già piena di roba non ci sta
  const loose = items.filter(
    (i) => !i.secret && i.drawer === undefined && i.kind !== 'termosifone',
  );
  if (rf() < 0.25 && loose.length < 7) add('damigiana');
  if (!payNight(citySeed)) return;
  add('bustaPaga', { drawer: Math.floor(rf() * 1000) });
  if (rf() < 0.4) add('bustaPaga', { drawer: Math.floor(rf() * 1000) });
}

/** L'orario di una persona (chiave di abitante), se stanotte ne ha uno: chi lavora a Navi, il figlio grande delle villette. */
export function outingOf(citySeed: number, key: string): Outing | null {
  const apt = aptOfKey(key);
  if (isVilla(apt)) return slotOfKey(key) === 4 ? sonOf(citySeed, apt) : null;
  return isShiftHome(apt) && !slotOfKey(key) ? rollShift(citySeed, apt) : null;
}
/** Dov'è una persona a quel secondo della notte (null: in quella casa non c'è). `off`: il suo orario è saltato */
export function whereIs(
  citySeed: number,
  key: string,
  secs: number,
  off = false,
): Whereabouts | null {
  const who = residentRoll(citySeed, key);
  if (!who) return null;
  const o = outingOf(citySeed, key);
  return o ? outingAt(o, secs, off) : who.awake ? 'sveglio' : 'dorme';
}
/** Le case che segna la soffiata sui turni: le più a lungo vuote per prime, e fra quelle uguali prima chi è solo. */
export function shiftTips(citySeed: number): { apt: string; outing: HomeShift }[] {
  const all = NAVI_FLATS.flatMap((b) =>
    [0, 1, 2, 3].flatMap((f) => (['L', 'R'] as const).map((s) => `a${b}-${f}-${s}`)),
  ).filter((a) => !(buildingOf(a) === NAVI_FLATS[1] && a.includes('-3-')));
  const rank = (o: HomeShift) =>
    o.leaves !== undefined ? (o.wife ? 1000 : 2000) : (o.returns ?? 0);
  return all
    .flatMap((apt) => {
      const outing = rollShift(citySeed, apt);
      return outing ? [{ apt, outing }] : [];
    })
    .sort((a, b) => rank(b.outing) - rank(a.outing) || a.apt.localeCompare(b.apt))
    .slice(0, SHIFT_TIPS);
}

/**
 * Quello che una villetta ha in più di un appartamento (Phil, 17 dicembre: una famiglia ha più roba): altra roba in
 * casa e nei cassetti, i soldi in uno o due nascondigli, e in cantina il vino, il salame e le conserve. Un generatore
 * suo, così il resto della casa resta com'era.
 */
function villaLoot(citySeed: number, aptId: string, items: ApartmentRoll['items']) {
  const rv = mulberry32(hashSeed(citySeed, `${aptId}/villetta`));
  const add = (kind: ItemKind, more: Partial<ApartmentRoll['items'][number]> = {}) =>
    items.push({ id: `${aptId}:${items.length}`, kind, spot: Math.floor(rv() * 1000), ...more });
  const pick = <T>(a: readonly T[]) => a[Math.floor(rv() * a.length)]!;
  // la roba di casa, come in un appartamento buono (niente armi né termosifoni: quelli hanno le loro regole)
  const kinds = ITEM_KINDS.filter(
    (k) => k !== 'termosifone' && k !== 'pistolaVecchia' && k !== 'fucileCaccia',
  );
  const total = kinds.reduce((s, k) => s + ITEMS[k].weight, 0);
  // la casa ricca ha più roba, la povera meno (villaPlan)
  const wealth = villaPlan(aptId).wealth;
  const n = VILLA_MORE[0] + wealth * 2 + Math.floor(rv() * (VILLA_MORE[1] + 1));
  for (let i = 0; i < n; i++) {
    let x = rv() * total;
    let kind = kinds[0]!;
    for (const k of kinds) {
      x -= ITEMS[k].weight;
      if (x <= 0) {
        kind = k;
        break;
      }
    }
    add(kind);
  }
  const nd = VILLA_DRAWERS[0] + wealth + Math.floor(rv() * (VILLA_DRAWERS[1] + 1));
  for (let i = 0; i < nd; i++) add(pick(DRAWER_LOOT), { drawer: Math.floor(rv() * 1000) });
  // i nascondigli: uno o due, mai gli stessi
  const stashes = [...VILLA_STASHES];
  const ns = wealth > 0 ? 2 : wealth < 0 ? 1 : rv() < 0.5 ? 1 : 2;
  for (let s = 0; s < ns; s++) {
    const stash = stashes.splice(Math.floor(rv() * stashes.length), 1)[0]!;
    const k = 1 + (rv() < 0.5 ? 1 : 0);
    for (let i = 0; i < k; i++) add(pick(STASH_LOOT), { drawer: 0, stash });
  }
  // il cortile (il colpo con la macchina): davanti al capanno in una casa su cinque il motocoltivatore (Phil, 22
  // dicembre: prima era in tutte), e in una su due una damigiana
  if (rv() < 0.2) add('motocoltivatore', { yard: true });
  if (rv() < 0.5) add('damigiana', { yard: true });
  // la cantina: le damigiane, il salame appeso, i barattoli delle conserve
  // la cantina a volta ha una damigiana in più, la distilleria il rame dell'alambicco
  const { cellar } = villaKind(aptId);
  const wine = 1 + (rv() < 0.6 ? 1 : 0) + (cellar === 'volta' ? 1 : 0);
  if (cellar === 'distilleria') add('rame');
  for (let i = 0; i < wine; i++) add('damigiana');
  add('salameCasa');
  const jars = 1 + Math.floor(rv() * 2);
  for (let i = 0; i < jars; i++) add('cetriolini');
}

/** Ritrova un oggetto dal suo id ("aptId:n", o "navi:n" la roba dell'ufficio NAVI, "chiesa:n" quella dei posti di places.ts), o null se l'id non esiste. */
export function itemOf(citySeed: number, itemId: string) {
  const kept = depotItem(itemId);
  if (kept)
    return Object.hasOwn(ITEMS, kept.kind)
      ? { id: itemId, kind: kept.kind, spot: 0, yard: true }
      : null;
  const [apt, n] = itemId.split(':');
  if (apt === OFFICE_APT && n !== undefined && /^\d{1,3}$/.test(n)) {
    const it = officeLoot(citySeed)[Number(n)];
    return it ? { id: it.id, kind: it.kind, spot: 0 } : null;
  }
  if (apt && annexVilla(apt)) {
    const it = annexLoot(citySeed, apt)[Number(n)];
    return it ? { id: it.id, kind: it.kind, spot: 0, yard: it.yard } : null;
  }
  if (isPlace(apt!) && n !== undefined && /^\d{1,2}$/.test(n)) {
    const it = placeLoot(citySeed, apt)[Number(n)];
    return it
      ? { id: it.id, kind: it.kind, spot: it.spot, secret: it.secret, yard: it.yard }
      : null;
  }
  const job = Object.hasOwn(JOB_ITEMS, itemId) ? JOB_ITEMS[itemId] : undefined;
  if (job) return { id: itemId, kind: job.kind, spot: 0, yard: true };
  if (itemId === SAMOVAR_ITEM)
    return { id: itemId, kind: 'samovarOro' as const, spot: 0, yard: true };
  if (!apt || n === undefined || !APT_ID.test(apt)) return null;
  return rollApartment(citySeed, apt).items[Number(n)] ?? null;
}
export const itemKindOf = (citySeed: number, itemId: string): ItemKind | null =>
  itemOf(citySeed, itemId)?.kind ?? null;

/** Celle occupate da una forma, eventualmente ruotata di 90°. */
export function shapeCells(shape: string[], rotated = false): [number, number][] {
  const cells: [number, number][] = [];
  shape.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === 'X') cells.push(rotated ? [shape.length - 1 - y, x] : [x, y]);
    }),
  );
  return cells;
}
