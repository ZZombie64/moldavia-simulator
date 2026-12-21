import * as THREE from 'three';
import {
  CITY_SEED,
  SECRET_KINDS,
  hasAttic,
  hashSeed,
  mulberry32,
  rollApartment,
  villaId,
  villaPlan,
  type RoomKind,
  type SecretKind,
} from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { addLight, movedContext, type BuildContext } from '../context';
import type { StaticBatch } from '../batch';
import type { Building, Side } from '../city/plan';
import type { ApartmentInfo, AptPoint, LootSpot } from './apartment';

// Le villette (docs/design.md, «Le villette»): la casetta di fred (blender/villette/casa.py) aperta, con dentro
// la famiglia. Per il resto del gioco è un appartamento con l'id «a<palazzo>-0-V» (shared/items.ts): porta,
// bottino, cassetti, posti chiusi, trappole, telefono, armadio e milizia funzionano come nei palazzi. In più ha
// la cantina sotto la cucina: ci si entra strisciando dalla finestrella sul retro, e dalla botola si sale in
// cucina (game/villas.ts).
//
// Coordinate della casa: davanti (la porta) +x, il centro in zero, a terra y = 0; il pavimento di casa è a 0,6.

/** misure della casetta (come in casa.py) */
export const VILLA = {
  /** mezza profondità e mezza lunghezza, fuori dai muri */
  dx: 4,
  dz: 5,
  /** il pavimento di casa e quello della cantina */
  floor: 0.6,
  cellar: -2,
  /** la cantina, dentro i muri (x0, x1, z0, z1) */
  cellarRect: [-3.7, -0.3, -4.7, -0.8] as const,
  /** quanto intorno alla casa la terra è battuta (e il prato sotto è scavato per la cantina) */
  apron: 3,
};
const F = VILLA.floor;
/** la catena del cane in cortile (m) [proposta] */
const CHAIN = 2.6;
const CEIL = 3.15;
/**
 * La casa con la soffitta abitata (blender/villette/soffitta.py): il pavimento di sopra, la scala nella stanza dietro a
 * +z (dal piede x0 alla cima x1, lungo il muro), la cima del tetto
 */
const UP = 3.3;
const STAIRS = { x0: -2.9, x1: 0.3, z0: 3.7, z1: 4.7, z: 4.2 };
const ROOF = 7.6;

/**
 * La festa di nozze (docs/design.md, «Le villette», colpo 2), nelle coordinate della casa: il cortile davanti è
 * stretto (dal portichetto allo steccato, a x = 8, ci sono due metri), e come nei paesi il tendone si monta sul prato
 * davanti al cancello (x 8,3–13,9; il cancello è a z ±1). Due tavolate lungo lo steccato con in mezzo il passaggio
 * dal cancello; a z + la tavola degli sposi coi padrini e le buste del regalo; davanti, il cerchio del ballo e la
 * banda. Lo monta game/party.ts, solo la notte della festa (partyVilla in shared/items.ts)
 */
export const PARTY = {
  /** il tendone (10 × 8, girato: i 10 lungo lo steccato, gli 8 schiacciati a 5,6) */
  tent: { x: 11.1, z: 0, depth: 0.7 },
  /** le due tavolate (4 m, girate lungo z); la seconda è quella degli sposi */
  tables: [
    { x: 9.35, z: -3.0 },
    { x: 9.35, z: 3.0 },
  ],
  /** il piano della tavolata, sopra la terra */
  top: 0.77,
  /** le buste, sulla tavola degli sposi in fondo, e il maiale arrosto sull'altra */
  gift: { x: 9.35, z: 4.55 },
  pig: { x: 9.35, z: -3.0 },
  /** il cerchio del ballo e la banda */
  dance: { x: 12.0, z: -2.0, r: 1.5 },
  band: { x: 12.9, z: 2.2, step: 0.9 },
  /** sotto il tendone: chi c'è quando parte il ballo viene preso per mano (x0, x1, z0, z1) */
  area: [8.2, 14.0, -5.2, 5.2] as const,
};

/** di quanto girare perché +x guardi da quella parte (come SIDE_YAW in city/small.ts) */
const SIDE: Record<Side, number> = { e: 0, n: Math.PI / 2, w: Math.PI, s: -Math.PI / 2 };
/** l'angolo della casa nel mondo (rotation.y): il davanti verso il lato della pianta */
export const villaTurn = (b: Building) => SIDE[b.side] - ((b.yaw ?? 0) * Math.PI) / 180;
/** un punto del mondo nelle coordinate della casa */
export function villaLocal(b: Building, x: number, z: number): [number, number] {
  const t = villaTurn(b);
  const dx = x - b.x,
    dz = z - b.z;
  return [dx * Math.cos(t) - dz * Math.sin(t), dx * Math.sin(t) + dz * Math.cos(t)];
}

/** quello che serve per le cose della villetta che non sono di un appartamento (game/villas.ts) */
export interface VillaInfo {
  apt: string;
  /** da fuori: dove si striscia (davanti alla finestrella) e dove si arriva in cantina */
  windowOut: THREE.Vector3;
  windowIn: THREE.Vector3;
  /** la botola: il coperchio, dove si arriva sopra (in cucina, accanto al buco) e sotto (in cantina) */
  hatch: THREE.Vector3;
  hatchUp: THREE.Vector3;
  hatchDown: THREE.Vector3;
  /** il televisore del nonno, e il cane alla catena con la sua cuccia */
  tv: THREE.Vector3;
  dog: THREE.Vector3;
  dogYaw: number;
  /** la cantina, nel mondo: per sapere se uno è sotto */
  inCellar(p: THREE.Vector3): boolean;
  /** dentro casa (piano terra), per sapere se uno è sopra */
  inHouse(p: THREE.Vector3): boolean;
  /** l'abbaino della casa con la soffitta: dove si sta sotto la grondaia e cosa si guarda, dove si arriva di sopra */
  dormer?: {
    out: THREE.Vector3;
    pipe: THREE.Vector3;
    in: THREE.Vector3;
    window: THREE.Vector3;
    onStairs(p: THREE.Vector3): boolean;
  };
  /** l'angolo della casa nel mondo, e un punto della casa (x, z) nel mondo, alla quota di terra (game/party.ts) */
  turn: number;
  world(x: number, z: number): THREE.Vector3;
  /** un punto del mondo nelle coordinate della casa ([x, z]) */
  local(p: THREE.Vector3): [number, number];
}

/** i colori dell'intonaco e del tetto, uno per casa */
const LOOKS: { muro: RGB; tetto: RGB }[] = [
  { muro: [0.86, 0.8, 0.62], tetto: [0.5, 0.26, 0.18] },
  { muro: [0.62, 0.74, 0.78], tetto: [0.42, 0.42, 0.44] },
  { muro: [0.84, 0.84, 0.8], tetto: [0.52, 0.3, 0.2] },
  { muro: [0.72, 0.82, 0.62], tetto: [0.46, 0.28, 0.2] },
  { muro: [0.86, 0.72, 0.6], tetto: [0.4, 0.4, 0.42] },
];
/** la casa con la soffitta: intonaco celeste e tetto di lamiera grigia */
const ATTIC_LOOK: { muro: RGB; tetto: RGB } = {
  muro: [0.62, 0.74, 0.78],
  tetto: [0.44, 0.46, 0.48],
};
const DIRT: RGB = [0.37, 0.3, 0.22];

/**
 * stanze della casa (roomAt): 0 soggiorno, 1 cucina, 2 stanza della stufa, 3 camera (o la stanza della scala),
 * 4 corridoio; di sopra 5 camera dei genitori, 6 camera dei figli, 7 pianerottolo
 */
function roomIndex(lx: number, lz: number, up = false) {
  if (Math.abs(lx) > 3.76 || Math.abs(lz) > 4.76) return -1;
  if (up) return lz < -0.3 ? 5 : lx > 1.4 ? 6 : 7;
  if (Math.abs(lz) < 0.7) return 4;
  return lz < 0 ? (lx > 0.5 ? 0 : 1) : lx > 0.5 ? 2 : 3;
}

/**
 * Costruisce una villetta: la casa, l'arredo, il cortile, e la mette fra gli appartamenti. `outside` è il
 * contesto della città (terra battuta), `inner` quello dei palazzi (plastilina più ferma).
 */
export function buildVilla(
  outside: BuildContext,
  inner: BuildContext,
  b: Building,
  apartments: ApartmentInfo[],
  villas: VillaInfo[],
) {
  const id = villaId(b.bi);
  const turn = villaTurn(b);
  // la pianta (shared/items.ts, villaPlan): l'arredo di una metà della casa si specchia (z → −z) per scambiare le
  // sue due stanze. Vale solo dentro casa e solo dove `rooms` è acceso: muri, botola, cantina e cortile restano
  const plan = villaPlan(villaId(b.bi));
  const attic = hasAttic(id);
  let rooms = false;
  const flips = (x: number) =>
    rooms && Math.abs(x) < VILLA.dx && (x > 0.5 ? plan.front : plan.back);
  const rz = (x: number, z: number) => (flips(x) ? -z : z);
  const ryaw = (x: number, yaw: number) => (flips(x) ? -yaw : yaw);
  /** la quota di terra: qui sotto tutto è sopra o sotto di lei, W e i contesti spostati la aggiungono */
  const Y = b.y ?? 0;
  const place = new THREE.Matrix4().makeRotationY(turn).setPosition(b.x, Y, b.z);
  const W = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(place);
  const moved = movedContext(inner, b.x, b.z, turn, Y);
  const ctx = moved.ctx;
  const rnd = mulberry32(hashSeed(CITY_SEED, `${id}/arredo`));
  const put = (id: string, x: number, y: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, x, y, rz(x, z), ryaw(x, yaw), { rnd, ...o });
  // i mobili che si disegnano a parte (cassetti, culla): qui solo il collisore
  const sink = { add() {}, box() {} } as unknown as StaticBatch;
  const solidOnly: BuildContext = {
    ...ctx,
    clay: sink,
    glow: sink,
    decal: sink,
    detail: undefined,
  };
  const at = (x: number, y: number, z: number, yaw: number): AptPoint => ({
    pos: W(x, y, rz(x, z)),
    yaw: turn + ryaw(x, yaw),
  });

  // ---- la casa: la porta di casa la disegna loot.ts (si apre), qui si lascia fuori
  const look = attic ? ATTIC_LOOK : LOOKS[b.bi % LOOKS.length]!;
  put(attic ? 'casa-soffitta' : 'casetta', 0, 0, 0, 0, { colors: look, skip: ['porta'] });

  const drawers: ApartmentInfo['drawers'] = [];
  const cribs: ApartmentInfo['cribs'] = [];
  const drawer = (id: string, x: number, z: number, yaw: number, o: AssetOpts = {}, y = F) => {
    drawers.push({ id, ...at(x, y, z, yaw), opts: o });
    stampAsset(solidOnly, id, x, y, rz(x, z), ryaw(x, yaw), o);
  };
  const spots: LootSpot[] = [];
  const spot = (x: number, y: number, z: number, kind: LootSpot['kind'], room: RoomKind) =>
    spots.push({ pos: W(x, y, rz(x, z)), kind, yaw: turn + rnd() * 6.28, room });
  const wood: AssetOpts = { colors: { legno: [0.42, 0.27, 0.15] } };
  // i nascondigli dei soldi: si frugano come i cassetti, ma sono piccoli e senza collisore
  const stash = (id: string, x: number, y: number, z: number, yaw: number) =>
    drawers.push({ id, ...at(x, y, z, yaw), opts: {} });

  // Le stanze (dentro i muri): il corridoio fra z ±0,7 con le due porte per lato a x 1,85 e −0,55 (larghe 0,9);
  // il muro di mezzo a x 0,5. Finestre: davanti (x 3,7) a z ±2,7, dietro (x −3,7) a z ±2,7, ai lati (z ±4,7) a
  // x 2 e (sul lato +z) a x −2: davanti alle finestre solo roba bassa. Il soggiorno ha la vetrina (secretsAt) contro
  // il muro −z, la camera la cassaforte vicino alla porta e il baule sotto la finestra.

  /** la stanza della scala, e di sopra la camera dei genitori (z < −0,3), quella dei figli (x > 1,4), il pianerottolo */
  function furnishAttic() {
    drawer('cassettiera', 0.18, 2.75, Math.PI, wood);
    spot(-1.6, F + 0.02, 2.4, 'floor', 'corridoio');
    spot(-3.3, F + 0.02, 2.2, 'floor', 'corridoio');
    // i genitori: il letto sotto la finestra di testata, la culla dalla parte della mamma, la cassapanca e il baule
    // (secretsAt) sotto le falde, dove il tetto è basso
    put('letto', 0.6, UP, -3.6, -Math.PI / 2);
    drawer('comodino', -0.75, -4.4, -Math.PI / 2, wood, UP);
    cribs.push({ ...at(2.15, UP, -3.7, 0), opts: {} });
    stampAsset(solidOnly, 'culla', 2.15, UP, -3.7, 0);
    drawer('cassapanca', 3.4, -1.7, Math.PI, wood, UP);
    put('tappeto', -1.9, UP, -2.4, 0);
    spot(-1.9, UP + 0.02, -2.4, 'carpet', 'camera');
    spot(-2.6, UP + 0.02, -4.2, 'floor', 'camera');
    spot(-0.75, UP + 0.86, -4.4, 'surface', 'camera');
    spot(2.3, UP + 0.02, -1.0, 'floor', 'camera');
    // i figli: due letti e la scrivania coi libri di scuola
    put('letto-singolo', 3.2, UP, 3.55, Math.PI / 2);
    put('lettino', 2.0, UP, 4.2, 0);
    drawer('scrivania-bambino', 3.35, 1.0, Math.PI, {}, UP);
    spot(3.2, UP + 0.67, 1.0, 'surface', 'cameretta');
    spot(2.4, UP + 0.02, 2.6, 'floor', 'cameretta');
    spot(3.4, UP + 0.02, 0.1, 'floor', 'cameretta');
    spot(1.9, UP + 0.02, 3.2, 'floor', 'cameretta');
    // il pianerottolo sotto l'abbaino
    spot(-3.2, UP + 0.02, 0.4, 'floor', 'corridoio');
    addLight(ctx, -2.6, UP + 1.6, 2.0, [0.32, 0.38, 0.6], 0.9, 5);
    addLight(ctx, 0, UP + 1.6, -3.4, [0.32, 0.38, 0.6], 0.8, 5);
    addLight(ctx, 2.4, UP + 1.5, 3.4, [0.32, 0.38, 0.6], 0.7, 4);
    // la serra coi pomodori, di fianco alla casa
    put('serra', 1.2, ctx.heightAt(1.2, 6.7), 6.7, Math.PI / 2);
  }

  rooms = true;
  // ---- il soggiorno (x 0,5…3,7, z −4,7…−0,7): il divano contro il muro di casa davanti, di fronte il televisore
  // del nonno contro il muro di mezzo, la credenza accanto, la poltrona girata verso il televisore
  put('televisore-villetta', 0.95, F, -3.0, 0, { variant: 'programma' });
  put('divano', 3.3, F, -3.0, Math.PI);
  drawer('credenza', 0.84, -1.85, 0, wood);
  // la casa povera: niente poltrona, niente tappeto, la lampadina nuda; la ricca ha l'orologio a pendolo nell'angolo
  if (plan.wealth >= 0) {
    put('poltrona', 2.95, F, -1.3, 2.43);
    put('tappeto', 2.1, F, -2.8, Math.PI / 2);
    put('lampadario', 2.1, CEIL, -2.6);
  }
  if (plan.wealth > 0) put('orologio-pendolo', 3.35, F, -4.4, -Math.PI / 2, wood);
  spot(1.6, F + 0.02, -4.1, 'floor', 'soggiorno');
  spot(2.3, F + 0.02, -1.25, 'floor', 'soggiorno');
  spot(3.1, F + 0.02, -4.3, 'floor', 'soggiorno');
  spot(2.0, F + 0.02, -2.0, 'carpet', 'soggiorno');
  // ---- la cucina (x −3,7…0,5): la stufa a legna e il lavello contro il muro −z, il tavolo con due sedie, la
  // dispensa accanto alla porta, la botola della cantina in mezzo (x −2,2…−1,4, z −2,6…−1,8: lì non va niente)
  put('cucina-economica', -3.4, F, -4.2, 0);
  put('lavello', -1.6, F, -4.4, -Math.PI / 2);
  drawer('base-cucina', -2.6, -4.4, -Math.PI / 2, wood);
  put('tavolo-cucina', -0.3, F, -3.4, 0);
  put('sedia', -0.3, F, -2.6, Math.PI / 2);
  put('sedia', -1.15, F, -3.4, 0);
  put('dispensa', 0.26, F, -1.4, Math.PI, wood);
  // la scatola di latta dei bottoni, uno dei nascondigli dei soldi (catalog/casa/nascondigli.ts)
  stash('scatola-bottoni', -0.65, F + 0.77, -3.6, 0);
  // la botola resta dov'è la cantina (sotto la stanza dietro a −z), qualunque stanza ci sia sopra
  rooms = false;
  put('botola', -1.8, F, -2.2, 0, { variant: 'chiusa' });
  // la botola chiusa regge: un'asse sopra il buco
  ctx.phys.box(-1.8, F - 0.05, -2.2, 0.42, 0.05, 0.42);
  rooms = true;
  put('lampadario', -1.6, CEIL, -3.0);
  spot(-0.3, F + 0.77, -3.4, 'surface', 'cucina');
  spot(-3.0, F + 0.02, -1.5, 'floor', 'cucina');
  spot(-0.3, F + 0.02, -1.4, 'floor', 'cucina');
  spot(-2.6, F + 1.04, -4.4, 'surface', 'cucina');
  // ---- la stanza della stufa (x 0,5…3,7, z 0,7…4,7): la stufa contro il muro di mezzo con l'icona accanto, il
  // letto della nonna lungo il muro +z col cuscino verso la finestra davanti, il comodino lì, la cassapanca
  drawer('stufa-mattoni', 1.0, 2.6, 0);
  put('letto-singolo', 2.7, F, 4.2, Math.PI);
  drawer('comodino', 3.4, 3.45, Math.PI / 2, wood);
  drawer('cassapanca', 3.4, 1.5, Math.PI, wood);
  // i nascondigli (catalog/casa/nascondigli.ts): uno strappo ricucito nel materasso, l'icona appesa che copre un
  // buco nel muro (la scatola dei bottoni è sul tavolo della cucina)
  stash('materasso-nonna', 2.3, F, 3.75, Math.PI / 2);

  stash('icona-nascondiglio', 0.56, F, 3.85, 0);
  put('lampadario', 2.1, CEIL, 2.7);
  spot(2.0, F + 0.02, 1.4, 'floor', 'camera');
  spot(3.4, F + 0.86, 3.45, 'surface', 'camera');
  spot(1.4, F + 0.02, 3.5, 'floor', 'camera');
  // ---- la camera (x −3,7…0,5, z 0,7…4,7): il letto dei genitori con la testiera sotto la finestra +z, la culla
  // accanto alla mamma, l'armadio contro il muro del corridoio, il comodino del papà
  put('armadio', -2.55, F, 1.12, -Math.PI / 2, { ...wood, stretch: [1, 1, 0.8] });
  put('lampadario', -1.6, CEIL, 2.7);
  if (attic) furnishAttic();
  else {
    put('letto', -1.6, F, 3.6, Math.PI / 2);
    cribs.push({ ...at(-3.25, F, 3.7, 0), opts: {} });
    stampAsset(solidOnly, 'culla', -3.25, F, rz(-3.25, 3.7), 0);
    // la casa ricca: il tappeto appeso al muro di mezzo, sopra la cassaforte
    if (plan.wealth > 0) put('tappeto-parete', 0.48, F, 2.9, Math.PI);
    drawer('comodino', 0.12, 4.35, Math.PI / 2, wood);
    spot(-1.2, F + 0.02, 2.0, 'floor', 'camera');
    spot(0.12, F + 0.86, 4.35, 'surface', 'camera');
    spot(-0.2, F + 0.02, 2.9, 'floor', 'camera');
  }
  rooms = false;
  // ---- la cantina: lo scaffale delle conserve, una damigiana vuota (le piene sono bottino); la stanza delle cose
  // di casa grosse è «officina» (in shared/items.ts lì vanno vino, salame e conserve)
  put('scaffale-cantina', -0.6, VILLA.cellar, -2.8, Math.PI);
  put('damigiana', -0.75, VILLA.cellar, -4.3, 2, { variant: 'vuota' });
  spot(-3.2, VILLA.cellar + 0.02, -4.25, 'floor', 'officina');
  spot(-2.6, VILLA.cellar + 0.02, -4.35, 'floor', 'officina');
  spot(-1.6, VILLA.cellar + 0.02, -4.3, 'floor', 'officina');
  spot(-1.2, VILLA.cellar + 0.02, -1.35, 'floor', 'officina');
  spot(-3.2, VILLA.cellar + 0.02, -1.3, 'floor', 'officina');
  spot(-1.0, VILLA.cellar + 0.02, -3.6, 'floor', 'officina');
  addLight(ctx, -2.0, -0.4, -3.0, [0.32, 0.36, 0.5], 0.5, 4);
  // un po' di luna dalle finestre
  addLight(ctx, 2.2, F + 1.8, -2.6, [0.32, 0.38, 0.6], 0.8, 5);
  addLight(ctx, -1.8, F + 1.8, -2.6, [0.32, 0.38, 0.6], 0.7, 5);
  addLight(ctx, 2.2, F + 1.8, 2.6, [0.32, 0.38, 0.6], 0.7, 5);
  addLight(ctx, -1.8, F + 1.8, 2.6, [0.32, 0.38, 0.6], 0.8, 5);

  // ---- il cortile: la finestrella della cantina, il cane alla catena, il pollaio, il capanno
  const g = (x: number, z: number) => ctx.heightAt(x, z);
  put('finestrella-cantina', -VILLA.dx, 0, -2.275, Math.PI, { variant: 'chiusa' });
  put('cuccia', -5.4, g(-5.4, 3.6), 3.6, Math.PI / 2);
  put('pollaio', -6.0, g(-6, -6), -6.0, 0);
  put('capanno', -6.2, g(-6.2, 5.9), 5.9, 0);
  // la terra battuta tutto intorno: copre il prato che sotto la casa scende per far posto alla cantina
  // (world/city/terrain.ts); il collisore regge chi ci cammina
  const out = movedContext(outside, b.x, b.z, turn, Y).ctx;
  const A = VILLA.apron;
  const ring: [number, number, number, number][] = [
    [-VILLA.dx - A, -VILLA.dx, -VILLA.dz - A, VILLA.dz + A],
    [VILLA.dx, VILLA.dx + A, -VILLA.dz - A, VILLA.dz + A],
    [-VILLA.dx, VILLA.dx, -VILLA.dz - A, -VILLA.dz],
    [-VILLA.dx, VILLA.dx, VILLA.dz, VILLA.dz + A],
  ];
  for (const [x0, x1, z0, z1] of ring) {
    out.clay.box((x0 + x1) / 2, -0.14, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0, DIRT);
    out.phys.box((x0 + x1) / 2, -0.25, (z0 + z1) / 2, (x1 - x0) / 2, 0.25, (z1 - z0) / 2);
  }

  /** la terra battuta intorno alla casa sta appena sopra lo zero (il prato sotto è scavato per la cantina) */
  const yardY = (x: number, z: number) => Math.max(g(x, z), 0.01);
  // ---- per gli abitanti, la milizia e le trappole (le stanze secondo la pianta; il cane e la festa sono fuori)
  rooms = true;
  const ground: [number, number, number?][] = [
    [3.2, 0],
    [1.85, 0],
    [1.85, -1.4],
    [1.8, -3.6],
    [1.85, -1.4],
    [1.85, 0],
    [1.85, 1.4],
    [2.3, 2.9],
    [1.85, 1.4],
    [1.85, 0],
    [-0.55, 0],
    ...((attic
      ? []
      : [
          [-0.55, 1.4],
          [-1.3, 2.0],
          [-0.55, 1.4],
          [-0.55, 0],
        ]) as [number, number][]),
    [-0.55, -1.4],
    [-0.8, -2.2],
    [-0.55, -1.4],
    [-0.55, 0],
  ];
  // la casa con la soffitta: dopo il giro di sotto si sale (il piede e la cima della scala sono due punti: in mezzo si
  // va dritti sui gradini), e si finisce in camera dei genitori
  const upstairs: [number, number, number][] = [
    [-0.55, 1.4, F],
    [-1.6, 2.7, F],
    [-3.3, 3.3, F],
    [-3.25, STAIRS.z, F],
    [STAIRS.x0, STAIRS.z, F],
    [STAIRS.x1, STAIRS.z, UP],
    [0.72, STAIRS.z, UP],
    [0.68, 3.1, UP],
    [0.6, 0.95, UP],
    [2.2, 0.95, UP],
    [2.3, 2.4, UP],
    [2.2, 0.95, UP],
    [0.6, 0.95, UP],
    [-0.55, 0.5, UP],
    [-0.55, -1.2, UP],
    [0.4, -1.8, UP],
    [-0.55, -1.2, UP],
    [-1.0, -2.6, UP],
  ];
  const route = [...ground, ...(attic ? upstairs : [])].map(([x, z, y]) => W(x, y ?? F, rz(x, z)));
  const inStairs = (lx: number, lz: number) =>
    attic && lx > STAIRS.x0 && lx < STAIRS.x1 && lz > STAIRS.z0 && lz < STAIRS.z1;
  const onStairs = (p: THREE.Vector3) => {
    const [lx, lz] = villaLocal(b, p.x, p.z);
    return inStairs(lx, lz) && p.y - Y > F - 0.3 && p.y - Y < UP + 0.3;
  };
  const path: THREE.Vector3[] = [];
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1]!,
      c = route[i]!;
    const n = Math.max(1, Math.round(a.distanceTo(c) / 0.5));
    // niente trappole sui gradini
    if (Math.abs(a.y - c.y) > 0.1) continue;
    for (let k = 0; k < n; k++) path.push(a.clone().lerp(c, k / n));
  }
  const secretsAt: Record<SecretKind, AptPoint> = {
    vetrina: at(0.85, F, -4.25, 0),
    tubi: at(-3.65, F, -1.3, 0),
    baule: attic ? at(-3.4, UP, -1.6, 0) : at(-3.45, F, 2.6, 0),
    cassaforte: at(0.1, F, 1.55, Math.PI),
  };
  // l'armadio della camera (contro il muro del corridoio, le ante verso +z): gli occhi alle ante, si esce mezzo
  // metro davanti
  const hide = {
    eye: W(-2.55, F + 1.45, rz(-2.55, 1.12 + 0.36)),
    out: W(-2.55, F, rz(-2.55, 1.12 + 0.75)),
    // si guarda fuori dalle ante: verso +z, o verso −z se la camera è specchiata
    yaw: turn + (flips(-2.55) ? 0 : Math.PI),
  };
  const corners = [
    [-3.7, -4.7],
    [3.7, -4.7],
    [-3.7, 4.7],
    [3.7, 4.7],
  ].map(([x, z]) => W(x!, 0, z!));
  const bounds = new THREE.Box3().setFromPoints(corners);
  bounds.min.y = Y + F;
  bounds.max.y = Y + (attic ? ROOF : CEIL + 0.15);
  const roll = rollApartment(CITY_SEED, id);
  // la porta: l'anta di loot.ts gira attorno al cardine verso -x (dentro casa)
  const xd = VILLA.dx - 0.125;
  apartments.push({
    id,
    lock: roll.lock,
    hinge: W(xd, F, -0.44),
    side: -1,
    doorYaw: turn,
    doorCenter: W(xd, F + 1, 0.01),
    spots,
    bounds,
    plan: 'villetta',
    marks: {
      // il letto della nonna e il divano del nonno; padre e madre stanno nel letto grande (beds)
      bed: at(2.7, F, 4.2, Math.PI),
      sofa: at(3.3, F, -3.0, Math.PI),
      entry: at(3.3, F, 0, 0),
      // il cane alla catena, in cortile davanti alla cuccia (items/traps.ts, `chain` qui sotto)
      dog: at(-4.7, g(-4.7, 3.6), 3.6, Math.PI / 2),
      mine: at(1.85, F, -1.0, 0),
      snare: at(-0.55, F, 1.0, 0),
      phone: at(2.6, F, 0.62, Math.PI / 2),
    },
    // davanti al capanno, fuori dal giro del cane (la catena non arriva oltre z 4,9): il motocoltivatore, la damigiana
    yardSpots: [
      at(-4.45, yardY(-4.45, 6.5), 6.5, Math.PI / 2),
      at(-4.6, yardY(-4.6, 5.45), 5.45, 0),
    ],
    partySpot: at(PARTY.gift.x, g(PARTY.gift.x, PARTY.gift.z) + PARTY.top, PARTY.gift.z, 0),
    beds: [
      // padre e madre, uno per parte del letto grande; il nonno sul divano; la nonna nel suo letto
      ...(attic
        ? [at(0.1, UP, -3.6, -Math.PI / 2), at(1.1, UP, -3.6, -Math.PI / 2)]
        : [at(-2.1, F, 3.6, Math.PI / 2), at(-1.1, F, 3.6, Math.PI / 2)]),
      at(3.3, F, -3.0, Math.PI),
      at(2.7, F, 4.2, Math.PI),
    ],
    secrets: Object.fromEntries(SECRET_KINDS.map((k) => [k, secretsAt[k]])) as Record<
      SecretKind,
      AptPoint
    >,
    drawers,
    aquarium: null,
    cribs,
    doors: [
      at(1.85, F, -0.7, Math.PI / 2),
      at(1.85, F, 0.7, -Math.PI / 2),
      at(-0.55, F, -0.7, Math.PI / 2),
      at(-0.55, F, 0.7, -Math.PI / 2),
      ...(attic ? [at(-0.55, UP, -0.3, Math.PI / 2), at(1.4, UP, 0.95, 0)] : []),
    ],
    path,
    route,
    loop: false,
    hide,
    // il cane alla catena: il paletto davanti alla cuccia e quanto è lunga la catena; non entra nei muri di casa
    // né nel capanno
    chain: {
      at: W(-5.4, g(-5.4, 3.6), 3.6),
      r: CHAIN,
      roam: W(-6.3, g(-6.3, 2.0), 2.0),
      keep(p) {
        let [lx, lz] = villaLocal(b, p.x, p.z);
        const dx = lx + 5.4,
          dz = lz - 3.6,
          d = Math.hypot(dx, dz);
        if (d > CHAIN) {
          lx = -5.4 + (dx * CHAIN) / d;
          lz = 3.6 + (dz * CHAIN) / d;
        }
        lx = Math.min(lx, -VILLA.dx - 0.3);
        lz = Math.min(lz, 4.9);
        const q = W(lx, 0, lz);
        p.set(q.x, q.y + g(lx, lz), q.z);
      },
    },
    lamps: [],
    balcony: null,
    furniture: [],
    levels: attic
      ? {
          floorAt(x, z, y) {
            const [lx, lz] = villaLocal(b, x, z);
            if (inStairs(lx, lz))
              return Y + F + ((UP - F) * (lx - STAIRS.x0)) / (STAIRS.x1 - STAIRS.x0);
            return Y + (y - Y > (F + UP) / 2 ? UP : F);
          },
          onStairs,
        }
      : undefined,
    roomAt(x, z, y = Y + F) {
      const [lx, lz] = villaLocal(b, x, z);
      // le stanze dove sono davvero: rooms è acceso, flips guarda la pianta
      return roomIndex(lx, rz(lx, lz), attic && y - Y > UP - 0.6);
    },
  });
  const [c0x, c1x, c0z, c1z] = VILLA.cellarRect;
  const inRect = (p: THREE.Vector3, x0: number, x1: number, z0: number, z1: number) => {
    const [lx, lz] = villaLocal(b, p.x, p.z);
    return lx > x0 && lx < x1 && lz > z0 && lz < z1;
  };
  villas.push({
    apt: id,
    windowOut: W(-VILLA.dx - 0.7, 0, -2.275),
    // giù dalle cassette impilate sotto la finestrella, sul pavimento di terra
    windowIn: W(-2.0, VILLA.cellar, -3.2),
    hatch: W(-1.8, F, -2.2),
    hatchUp: W(-1.0, F, -1.6),
    hatchDown: W(-1.8, VILLA.cellar, -1.3),
    tv: W(0.95, F + 0.8, rz(0.95, -3.0)),
    dog: W(-4.6, g(-4.6, 3.6), 3.6),
    dogYaw: turn + Math.PI / 2,
    inCellar: (p) => p.y - Y < 0.2 && p.y - Y > VILLA.cellar - 0.5 && inRect(p, c0x, c1x, c0z, c1z),
    inHouse: (p) =>
      p.y - Y > F - 0.3 && p.y - Y < (attic ? ROOF : CEIL) && inRect(p, -3.7, 3.7, -4.7, 4.7),
    dormer: attic
      ? {
          out: W(-3.4, g(-3.4, 5.6), 5.6),
          pipe: W(-3.75, 1.5, 5.1),
          in: W(-2.7, UP, 2.0),
          window: W(-3.8, UP + 1.5, 2.0),
          onStairs,
        }
      : undefined,
    turn,
    world: (x, z) => W(x, 0, z),
    local: (p) => villaLocal(b, p.x, p.z),
  });
  moved.done();
}
