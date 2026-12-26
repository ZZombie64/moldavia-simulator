import * as THREE from 'three';
import {
  tl,
  L,
  ITEMS,
  rollApartment,
  type GangState,
  upgradeLevel,
  CLOTHES_SHOP,
  WORKSHOP,
  OFFICE,
  NAVI_VILLAS,
  inNavi,
  isVilla,
  villaAway,
  villaId,
  GARAGE_INFO,
  garageOf,
} from '@game/shared';
import { digitRects, digitsWidth } from '../assets/digits';
import { clayMaterial, type RGB } from '../render/clay';
import { StaticBatch } from '../world/batch';
import type { City } from '../world/city/city';
import type { ApartmentInfo } from '../world/apartments/apartment';
import { HILL, HILL_ROADS, KNOLL } from '../world/navi/collina';
import { ALLOTMENTS, SUNFLOWERS, TOWER_PATH, VINES_V4, WALNUTS, YARD_6 } from '../world/navi/prati';
import { PUBLIC, VINEYARDS } from '../world/navi/citta';
import {
  BRIDGE,
  EDGE as NAVI_EDGE,
  LAND,
  NAVI_BUILDINGS,
  NAVI_ROADS,
  NAVI_VILLA_LOTS,
  BOATYARD,
  PIERS,
  QUAY,
  SHIPS,
  WAREHOUSES,
  WAREHOUSE_X,
  SHORE_E,
  SHORE_W,
  SQUARE,
} from '../world/navi/layout';
import { BUILDINGS, buildingNumber, doorNumber, DITCH, PATHS, PLACES } from '../world/city/plan';

// La mappa del quartiere disegnata a mano: la stessa pianta sta sulla lavagna del garage e sulla
// mappa di carta che si tira fuori con M. Pianta fissa (viali, palazzi, garage) e segni che
// cambiano: dove sei, i compagni, le case delle soffiate, la milizia.
// I palazzi hanno lo stesso numero che portano scritto sui muri; le soffiate una lettera, spiegata
// nell'elenco accanto. Piano locale XY: x = est, y = nord (−z del mondo); la mappa è larga `size`.

/** quanto è chiara la carta sulla lavagna (il materiale senza luci la scurisce fino a metà: 1 = piena) */
const CHALK = 0.8;
const PAPER: RGB = [0.93, 0.89, 0.76];
const YARD: RGB = [0.8, 0.85, 0.7];
const ROAD: RGB = [0.97, 0.95, 0.88];
const EDGE: RGB = [0.58, 0.54, 0.46];
const BLOCK: RGB = [0.4, 0.38, 0.36];
const OPEN: RGB = [0.92, 0.48, 0.08];
const SHED: RGB = [0.66, 0.66, 0.6];
const SHOP: RGB = [0.36, 0.6, 0.62];
const INK: RGB = [0.1, 0.1, 0.13];
const RED: RGB = [0.78, 0.12, 0.1];
const BLUE: RGB = [0.1, 0.25, 0.85];
const CAR: RGB = [0.55, 0.2, 0.65];
/** il negozio di vestiti */
const CLOTHES: RGB = [0.92, 0.35, 0.62];
const MECHANIC: RGB = [0.16, 0.33, 0.58];
const MECHANIC_P: RGB = [0.95, 0.76, 0.2];
/** i posti (PLACES in plan.ts), ognuno col suo colore */
const PLACE: Record<string, RGB> = {
  piazza: [0.88, 0.84, 0.72],
  cortile: [0.72, 0.8, 0.6],
  alberi: [0.6, 0.72, 0.48],
  campo: [0.66, 0.82, 0.52],
  cantiere: [0.74, 0.62, 0.46],
  spiaggia: [0.93, 0.83, 0.58],
};
const TREE: RGB = [0.32, 0.48, 0.28];
const WATER: RGB = [0.42, 0.62, 0.86];
const PATH: RGB = [0.72, 0.62, 0.46];
const FENCE: RGB = [0.5, 0.36, 0.22];
const GARDEN: RGB = [0.62, 0.76, 0.5];

export interface MapMarks {
  self?: { x: number; z: number; yaw: number };
  mates: { x: number; z: number; color: RGB }[];
  cops: { x: number; z: number }[];
  /** la macchina della banda */
  car?: { x: number; z: number; yaw: number };
  /** le soffiate, nell'ordine delle lettere */
  tips: readonly { apt: { id: string } }[];
}

/**
 * Le case più ricche della prossima notte (o di quella in corso): quante ne dice il portinaio. Le villette sono più
 * ricche di tutto, ma il portinaio sta nelle palazzine [deciso da Davide, 18 dicembre]: al più una villetta (aperta)
 * fra le soffiate, e nessuna se la soffiata è una sola
 */
export function tipsFor(gang: GangState, lootSeed: number, apartments: ApartmentInfo[]) {
  const n = ([1, 3, 5, 8][upgradeLevel(gang, 'soffiate')] ?? 1) + GARAGE_INFO[garageOf(gang)].tips;
  let villas = n > 1 ? 1 : 0;
  const best = apartments
    .filter((a) => !gang.sealed?.[a.id] && !villaAway(lootSeed, a.id))
    // di Navi il portinaio parla solo se stanotte il ponte è pagato: se no non ci si arriva
    .filter((a) => gang.bridge || !inNavi(a.id))
    .map((a) => {
      const roll = rollApartment(lootSeed, a.id);
      const value = roll.items.reduce((s, i) => s + ITEMS[i.kind].value, 0);
      return {
        apt: a,
        value,
        kinds: roll.items.map((i) => i.kind),
        resident: roll.resident,
        awake: roll.awake,
        // le soffiate dicono sempre se hanno un'arma e se c'è il cane (deciso da Phil, 16 dicembre)
        armed: roll.armed,
        dog: roll.traps.includes('cane'),
      };
    })
    .sort((a, b) => b.value - a.value)
    .filter((t) => !isVilla(t.apt.id) || villas-- > 0)
    .slice(0, n);
  // quelle dello stesso palazzo in fila: sulla carta fanno un cartellino solo (A B C) e nell'elenco un gruppo
  const first = (t: (typeof best)[number]) =>
    best.findIndex((o) => houseOf(o.apt.id) === houseOf(t.apt.id));
  return [...best].sort((a, b) => first(a) - first(b) || b.value - a.value);
}

/** il palazzo (o la villetta) di un appartamento, dal suo id */
const houseOf = (id: string) => Number(/^a(\d+)/.exec(id)?.[1] ?? -1);

export type Tip = ReturnType<typeof tipsFor>[number];

/** la lettera della soffiata, uguale sulla mappa e nell'elenco */
export const tipLetter = (i: number) => 'ABCDEFGHIJKL'[i] ?? '';

const flatOf = (id: string) => {
  const [, f, s] = /^a\d+-(\d+)-([LRV])$/.exec(id) ?? [];
  return { floor: Number(f), side: s };
};
/** «palazzo 7»: il numero scritto sul muro */
function aptHouse(id: string) {
  const b = houseOf(id);
  if (flatOf(id).side === 'V') {
    const navi = NAVI_VILLAS.findIndex((n) => n === b) + 1;
    if (navi)
      return L(
        `la villetta V${navi} di Navi`,
        `cottage V${navi} in Navi`,
        `el chalé V${navi} de Navi`,
      );
    // le villette non hanno un numero sul muro: si chiamano col loro numero nella pianta (k1…k6)
    const k = BUILDINGS.find((x) => x.bi === b)?.id.slice(1) ?? '';
    return L(`la villetta ${k}`, `cottage ${k}`, `el chalé ${k}`);
  }
  const bn = buildingNumber(b);
  return L(`palazzo ${bn}`, `building ${bn}`, `bloque ${bn}`);
}
/** «int. 5 (3° piano, sinistra)»: il numero scritto sulla porta. Una villetta non ne ha */
function aptFlat(id: string) {
  const { floor, side } = flatOf(id);
  if (side === 'V') return '';
  const dn = doorNumber(floor, side === 'L' ? -1 : 1);
  return L(
    `int. ${dn} (${floor ? `${floor}° piano` : 'piano terra'}, ${side === 'L' ? 'sinistra' : 'destra'})`,
    `flat ${dn} (${floor ? `floor ${floor}` : 'ground floor'}, ${side === 'L' ? 'left' : 'right'})`,
    `piso ${dn} (${floor ? `planta ${floor}` : 'planta baja'}, ${side === 'L' ? 'izquierda' : 'derecha'})`,
  );
}
/** «a4-2-L» → «palazzo 7, int. 5 (3° piano, sinistra)» */
export const aptName = (id: string) => [aptHouse(id), aptFlat(id)].filter(Boolean).join(', ');

const RESIDENT_NAME = tl(
  {
    nonna: 'la nonna',
    nonno: 'il nonno',
    ubriaco: 'un ubriaco',
    padre: 'tutta la famiglia',
    madre: 'la madre',
  },
  {
    nonna: 'granny',
    nonno: 'grandpa',
    ubriaco: 'a drunk',
    padre: 'the whole family',
    madre: 'the mother',
  },
  {
    nonna: 'la abuela',
    nonno: 'el abuelo',
    ubriaco: 'un borracho',
    padre: 'toda la familia',
    madre: 'la madre',
  },
);
/**
 * L'elenco delle soffiate in HTML: lo stesso sulla lavagna e accanto alla mappa di carta. Quelle dello stesso palazzo
 * stanno insieme sotto il suo numero; in ogni riga prima i pericoli, poi chi c'è, poi la roba
 */
export function tipsHtml(tips: Tip[], gang: GangState) {
  const full = upgradeLevel(gang, 'soffiate') >= 2;
  const li = tips.map((t, i) => {
    const bits: string[] = [];
    if (t.armed) bits.push(L('<em>ARMATO</em>', '<em>ARMED</em>', '<em>ARMADO</em>'));
    if (t.dog) bits.push(L('<em>c’è il cane</em>', '<em>there’s a dog</em>', '<em>hay perro</em>'));
    bits.push(
      t.resident
        ? L(
            `in casa ${RESIDENT_NAME[t.resident]}${full ? (t.awake ? ', che non dorme' : ', che dorme') : ''}`,
            `${RESIDENT_NAME[t.resident]} at home${full ? (t.awake ? ', awake' : ', asleep') : ''}`,
            `en casa ${RESIDENT_NAME[t.resident]}${full ? (t.awake ? ', sin dormir' : ', durmiendo') : ''}`,
          )
        : L('vuoto, sono in dacia', 'empty, they’re at the dacha', 'vacío, están en la dacha'),
    );
    if (t.resident && !t.armed) bits.push(L('disarmato', 'unarmed', 'sin armas'));
    if (t.apt.balcony) bits.push(L('col balcone', 'with a balcony', 'con balcón'));
    const stuff = full
      ? `<small class="stuff">${[...new Set(t.kinds.map((k) => ITEMS[k].name))].slice(0, 3).join(', ')}</small>`
      : '';
    const house = houseOf(t.apt.id);
    const mates = tips.filter((o) => houseOf(o.apt.id) === house).length;
    const [head, flat] = [aptHouse(t.apt.id), aptFlat(t.apt.id)];
    const group =
      mates > 1 && houseOf(tips[i - 1]?.apt.id ?? '') !== house
        ? `<li class="house">${head}</li>`
        : '';
    const name = mates > 1 ? flat : aptName(t.apt.id);
    return `${group}<li${mates > 1 ? '' : ' class="solo"'}><b>${tipLetter(i)}</b><span><span class="flat">${name}<u>${t.value} lei</u></span><small>${bits.join(' · ')}</small>${stuff}</span></li>`;
  });
  const hot = Object.entries(gang.hot ?? {})
    .filter(([, n]) => n > 0)
    .map(([b]) => buildingNumber(Number(b)))
    .sort((a, b) => a - b);
  const sealed = Object.entries(gang.sealed ?? {}).map(
    ([a, n]) =>
      `${aptName(a).replace(/ \(.*/, '')} (${n === 1 ? L('ancora 1 notte', '1 more night', 'queda 1 noche') : L(`ancora ${n} notti`, `${n} more nights`, `quedan ${n} noches`)})`,
  );
  return (
    `<ul class="tips">${li.join('')}</ul>` +
    (hot.length
      ? `<p class="hot">${L('Vicini ancora svegli: palazzo', 'Neighbours still awake: building', 'Vecinos aún despiertos: bloque')} ${hot.join(', ')}</p>`
      : '') +
    (sealed.length
      ? `<p class="hot">${L('Sigilli della milizia', 'Police seals', 'Precintos de la milicia')}: ${sealed.join('; ')}</p>`
      : '')
  );
}

/**
 * `seed`: il seme della notte (in corso, o di giorno quella in arrivo): con quello le villette aperte stanotte sono
 * arancioni come i palazzi aperti. Senza, grigie
 */
export function createMapModel(
  city: City,
  size: number,
  opts: { overlay: boolean; seed?: number; navi?: boolean },
) {
  const { plan } = city;
  // il foglio di Navi: la stessa carta, centrata di là dal lago e un po' più larga
  const page = opts.navi ? NAVI_PAGE : { x: 0, z: 0, half: plan.half };
  const k = size / (page.half * 2);
  const P = (x: number, z: number) => [(x - page.x) * k, -(z - page.z) * k] as const;
  /** sta su questo foglio (chi è sull'altro non si disegna fuori dalla carta) */
  const onPage = (x: number, z: number) =>
    Math.abs(x - page.x) < page.half + 6 && Math.abs(z - page.z) < page.half + 6;
  const group = new THREE.Group();
  const depth = opts.overlay ? 0 : 0.003;

  // senza luci anche sulla lavagna: sotto la lampada del garage i colori chiari (prato, strade, carta) diventavano
  // tutti bianchi. Lì un po' in penombra (CHALK), in mano sempre piena
  const mat = clayMaterial({
    vertexColors: true,
    amp: opts.overlay ? 0.0015 : 0,
    freq: 30,
    unlit: true,
  });
  if (!opts.overlay) mat.uniforms.uNight = { value: CHALK };
  if (opts.overlay) {
    // in mano: sempre leggibile e sopra tutto, niente oscuramento di giorno
    mat.depthTest = false;
    mat.depthWrite = false;
    mat.uniforms.uNight = { value: 1 };
  }
  // un pezzo solo: con riquadri da 1e6 la carta si divideva in due a x = 0 (metà sinistra sopra la destra, a
  // prescindere dagli strati) e i palazzi a cavallo perdevano mezzi numeri e bordi
  const batch = new StaticBatch(Infinity);
  /** rettangolo piatto sulla carta; `lay` = strato (un filo più sopra per ogni strato) */
  const rect = (x: number, z: number, w: number, d: number, c: RGB, lay: number, rot = 0) => {
    const [u, v] = P(x, z);
    batch.box(u, v, lay * depth, w * k, d * k, depth || 0.001, c, [0, 0, rot]);
  };

  const text = (x: number, z: number, n: number | string, h: number, c: RGB, lay: number) => {
    for (const r of digitRects(n)) rect(x + r.u * h, z - r.v * h, r.w * h, r.h * h, c, lay);
  };

  // la carta, col bordo; i cortili verdi e i viali chiari fra due righe scure
  const pw = size * 1.06;
  batch.box(0, 0, 0, pw + 0.02 * size, pw + 0.02 * size, depth || 0.001, [0.45, 0.38, 0.26]);
  batch.box(0, 0, depth, pw, pw, depth || 0.001, PAPER);
  const wells = city.stairwells.filter((s) => city.isOpen(s.bi));
  /** i cartellini coi numeri dei palazzi: le lettere delle soffiate non li coprono */
  const numbers: { x: number; z: number; w: number; h: number; cost: number }[] = [];
  const drawQuarter = () => {
    const full = plan.half * 2;
    rect(0, 0, full, full, YARD, 2);
    // i posti: piazze, cortili, frutteto e orti (coi puntini degli alberi), il campo della scuola, il cantiere
    for (const p of PLACES) {
      rect(p.x, p.z, p.w, p.d, PLACE[p.kind] ?? YARD, 2.3);
      if (p.kind === 'alberi')
        for (let x = p.x - p.w / 2 + 4; x < p.x + p.w / 2 - 2; x += 8)
          for (let z = p.z - p.d / 2 + 3.5; z < p.z + p.d / 2 - 2; z += 7)
            rect(x, z, 3.5, 3.5, TREE, 2.6);
      if (p.kind === 'campo') {
        // le righe bianche del campo
        rect(p.x, p.z, p.w - 6, 1.2, ROAD, 2.6);
        rect(p.x, p.z, 1.2, p.d - 6, ROAD, 2.6);
      }
      if (p.kind === 'cantiere')
        // il tratteggio resta dentro al posto: le righe sono storte e uscivano dal bordo
        for (let m = p.d * 0.28 + 2, x = p.x - p.w / 2 + m; x <= p.x + p.w / 2 - m; x += 9)
          rect(x, p.z, 2, p.d - 6, EDGE, 2.6, 0.6);
    }
    // il recinto sul limite (fuori.ts): le strade che escono gli passano sopra, a est c'è il lago
    const rim = plan.half - 1.5;
    rect(0, -rim, full, 3, FENCE, 2.7);
    rect(0, rim, full, 3, FENCE, 2.7);
    rect(-rim, 0, 3, full, FENCE, 2.7);
    rect(rim, 0, 3, full, WATER, 2.75);
    // il fosso e le scorciatoie a piedi
    strip(rect, DITCH.p, 9, WATER, 2.8);
    for (const p of PATHS) strip(rect, p.p, 2.2, PATH, 2.8, 4);
    // strade un po' più larghe del vero: si devono leggere a colpo d'occhio
    const roads = (extra: number, c: RGB, lay: number) =>
      plan.roads.lines.forEach(({ p }, i) => {
        const w = plan.roads.roads[i]!.w + extra;
        for (let k = 1; k < p.length; k++) {
          const [ax, az] = p[k - 1]!;
          const [bx, bz] = p[k]!;
          // nelle curve i pezzi si accavallano un po', così non restano spicchi vuoti
          const lap = p.length > 2 ? 1 : 0;
          const len = Math.hypot(bx - ax, bz - az) + lap;
          rect((ax + bx) / 2, (az + bz) / 2, len, w, c, lay, Math.atan2(az - bz, bx - ax));
        }
      });
    roads(7, EDGE, 3);
    roads(4, ROAD, 4);
    // palazzi: arancioni quelli in cui si entra, con una tacca scura sul portone
    /** aperto stanotte: i palazzi con la scala aperta, le villette aperte (openVillas) */
    const isOpen = (b: (typeof plan.buildings)[number]) =>
      b.small === 'casetta'
        ? opts.seed !== undefined && !villaAway(opts.seed, villaId(b.bi))
        : !!b.open;
    for (const b of plan.buildings) {
      // sulla carta (v = -z) l'orario visto dall'alto resta orario: angolo negativo attorno a z
      const turn = (-b.yaw * Math.PI) / 180;
      if (b.small === 'casetta') {
        cottage(rect, b, isOpen(b), turn);
        continue;
      }
      if (!b.garage) rect(b.x, b.z, b.w + 3, b.d + 3, INK, 5, turn);
      const fill = isOpen(b)
        ? OPEN
        : b.small === 'negozio'
          ? SHOP
          : b.garage || b.small
            ? SHED
            : BLOCK;
      rect(b.x, b.z, b.w, b.d, fill, 6, turn);
    }
    for (const s of wells) rect(s.x, s.z + s.fz + 1, 5, 5, INK, 7);
    // il numero su un cartellino chiaro, più grande del palazzo: si deve leggere a colpo d'occhio
    for (const b of plan.buildings) {
      if (!b.num) continue;
      // sulla lavagna si guarda da più lontano
      const h = opts.overlay ? 15 : 20;
      const w = digitsWidth(b.num) * h + 7;
      rect(b.x, b.z, w + 2.5, h + 8.5, INK, 8);
      numbers.push({ x: b.x, z: b.z, w: w + 2.5, h: h + 8.5, cost: 10 });
      // il cartellino ha il colore di chi si apre: il numero copre quasi tutto il palazzo
      rect(b.x, b.z, w, h + 6, isOpen(b) ? OPEN : PAPER, 9);
      text(b.x, b.z, b.num, h, INK, 10);
    }
    // la base: una casetta rossa davanti alla porta del garage
    const hx = city.baseDoor.out.x,
      hz = city.baseDoor.out.z + (city.baseDoor.out.z > city.baseDoor.in.z ? 8 : -8);
    rect(hx, hz - 4, 12.5, 12.5, RED, 8, Math.PI / 4);
    rect(hx, hz + 2, 13, 11, RED, 8);
    rect(hx, hz + 4, 4.5, 7, PAPER, 9);
    // di là dal ponte c'è Navi, che ha un foglio suo
    rect(plan.half - 26, BRIDGE.z, 48, 17, INK, 8);
    rect(plan.half - 26, BRIDGE.z, 45.5, 14.5, SHOP, 9);
    text(plan.half - 26, BRIDGE.z, 'NAVI', 11, INK, 10);
    // il chiosco
    rect(plan.kiosk.x, plan.kiosk.z, 7, 7, [0.12, 0.5, 0.28], 8);
    // il negozio di vestiti: un cartellino rosa col bordo, sopra il negozio
    rect(CLOTHES_SHOP.x, CLOTHES_SHOP.z, 13, 13, INK, 8);
    rect(CLOTHES_SHOP.x, CLOTHES_SHOP.z, 10.5, 10.5, CLOTHES, 9);
    // l'officina di Ponchutov: un cartellino blu con la P gialla, come la sua insegna
    rect(WORKSHOP.x, WORKSHOP.z, 17, 20, INK, 8);
    rect(WORKSHOP.x, WORKSHOP.z, 14.5, 17.5, MECHANIC, 9);
    text(WORKSHOP.x, WORKSHOP.z, 'P', 13, MECHANIC_P, 10);
  };
  if (opts.navi)
    drawNavi(rect, text, (b) => opts.seed !== undefined && !villaAway(opts.seed, villaId(b)));
  else drawQuarter();
  if (opts.overlay) {
    // pollici che tengono la carta
    const skin: RGB = [0.85, 0.62, 0.5];
    batch.box(-size * 0.47, -size * 0.5, 0.01, size * 0.12, size * 0.08, 0.004, skin);
    batch.box(size * 0.47, -size * 0.5, 0.01, size * 0.12, size * 0.08, 0.004, skin);
  }
  const paper = batch.build(mat);
  group.add(paper);

  // segni che si muovono: un mazzo di piccoli pezzi riusati
  const markMat = clayMaterial({ color: [1, 1, 1], amp: 0.001, freq: 30, unlit: true });
  if (opts.overlay) {
    markMat.depthTest = false;
    markMat.depthWrite = false;
    markMat.uniforms.uNight = { value: 1 };
  } else markMat.uniforms.uNight = { value: CHALK };
  const markGeo = new THREE.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2);
  const arrowGeo = new THREE.ConeGeometry(1, 2.2, 3).rotateZ(0);
  const MAX = 40;
  const marks = new THREE.InstancedMesh(markGeo, markMat, MAX);
  marks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  const arrow = new THREE.Mesh(
    arrowGeo,
    clayMaterial({ color: RED, amp: 0, freq: 1, unlit: true }),
  );
  if (opts.overlay) {
    (arrow.material as THREE.ShaderMaterial).depthTest = false;
    (arrow.material as THREE.ShaderMaterial).uniforms.uNight = { value: 1 };
  }
  // il bordo scuro della freccia, che si vede anche sopra il rosso della base
  const rim = new THREE.Mesh(arrowGeo, clayMaterial({ color: INK, amp: 0, freq: 1, unlit: true }));
  if (opts.overlay) {
    (rim.material as THREE.ShaderMaterial).depthTest = false;
    (rim.material as THREE.ShaderMaterial).uniforms.uNight = { value: 1 };
  }
  const mz = 11 * depth + 0.002;
  // i cartellini con la lettera delle soffiate e la macchina: rettangoli
  const MAX_TAGS = 130;
  const tagGeo = new THREE.BoxGeometry(1, 1, 1);
  const tags = new THREE.InstancedMesh(tagGeo, markMat, MAX_TAGS);
  tags.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_TAGS * 3), 3);
  // i segni si spostano: niente scarto col volume calcolato la prima volta
  marks.frustumCulled = tags.frustumCulled = false;
  group.add(tags, marks, rim, arrow);
  const tmp = new THREE.Object3D();
  const col = new THREE.Color();

  if (opts.overlay) {
    // senza depth test conta l'ordine: la carta (primo pezzo) sotto, poi i segni nell'ordine in cui sono stati messi
    paper.children.forEach((o, i) => (o.renderOrder = 1000 + i));
    arrow.renderOrder = 1101;
    rim.renderOrder = 1100;
    marks.renderOrder = 1099;
    tags.renderOrder = 1098;
  }

  // ---- le soffiate: un cartellino rosso per palazzo con le sue lettere, dove non copre numeri e altri segni
  const TAG_H = opts.overlay ? 16 : 18;
  interface Box {
    x: number;
    z: number;
    w: number;
    h: number;
  }
  const over = (a: Box, b: Box) =>
    Math.max(0, (a.w + b.w) / 2 - Math.abs(a.x - b.x)) *
    Math.max(0, (a.h + b.h) / 2 - Math.abs(a.z - b.z));
  /** cosa non si deve coprire: i cartellini dei numeri, la base e il negozio (peso 10), i palazzi (poco) */
  const busy: (Box & { cost: number })[] = opts.navi
    ? [
        ...PUBLIC.map((b) => ({ x: b.x, z: b.z, w: b.w + 4, h: b.d + 4, cost: 10 })),
        { x: OFFICE.x, z: OFFICE.z, w: OFFICE.hx * 2 + 4, h: OFFICE.hz * 2 + 4, cost: 10 },
        ...NAVI_VILLA_LOTS.map((b) => ({ x: b.x, z: b.z, w: 18, h: 18, cost: 6 })),
      ]
    : [
        ...numbers,
        { x: city.baseDoor.out.x, z: city.baseDoor.out.z, w: 18, h: 32, cost: 10 },
        { x: CLOTHES_SHOP.x, z: CLOTHES_SHOP.z, w: 13, h: 13, cost: 6 },
        { x: WORKSHOP.x, z: WORKSHOP.z, w: 17, h: 20, cost: 6 },
        ...plan.buildings.map((b) => {
          const flat = Math.abs(Math.round(b.yaw / 90)) % 2 === 1;
          return { x: b.x, z: b.z, w: flat ? b.d : b.w, h: flat ? b.w : b.d, cost: 0.8 };
        }),
      ];
  const homes = opts.navi ? NAVI_VILLA_LOTS : plan.buildings;
  let laidFor: MapMarks['tips'] | null = null;
  let laid: (Box & { lines: string[] })[] = [];
  const layTips = (tips: MapMarks['tips']) => {
    if (
      laidFor &&
      laidFor.length === tips.length &&
      laidFor.every((t, i) => t.apt.id === tips[i]!.apt.id)
    )
      return laid;
    laidFor = [...tips];
    laid = [];
    const rows = new Map<number, string>();
    tips.forEach((t, i) => {
      const bi = houseOf(t.apt.id);
      // quelle di Navi, sul foglio del quartiere, stanno in fondo al ponte; a Navi quelle del quartiere non servono, e
      // le lettere lì sono già degli edifici
      const key = homes.some((b) => b.bi === bi) ? bi : -1;
      if (key < 0 && opts.navi) return;
      rows.set(key, (rows.get(key) ?? '') + tipLetter(i));
    });
    for (const [bi, letters] of rows) {
      const lines = letters.length > 5 ? [letters.slice(0, 4), letters.slice(4)] : [letters];
      const w = digitsWidth(lines[0]!) * TAG_H + 7;
      const h = lines.length * (TAG_H + 4) + 3;
      const edge = page.half - w / 2 - 3;
      const home = homes.find((b) => b.bi === bi);
      if (!home) {
        laid.push({ x: page.x + edge, z: BRIDGE.z + h / 2 + 15, w, h, lines });
        continue;
      }
      const own = numbers.find((n) => n.x === home.x && n.z === home.z) ?? { w: 18, h: 18 };
      const [dx, dz] = [(own.w + w) / 2 + 1.5, (own.h + h) / 2 + 1.5];
      let best = { x: home.x, z: home.z + dz, w, h },
        least = Infinity;
      for (const far of [1, 1.35, 1.8])
        for (const [sx, sz] of [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
          [0.7, 1],
          [-0.7, 1],
          [0.7, -1],
          [-0.7, -1],
        ] as const) {
          const at = { x: home.x + sx * dx * far, z: home.z + sz * dz * far, w, h };
          if (Math.abs(at.x - page.x) > edge || Math.abs(at.z - page.z) > page.half - h / 2 - 3)
            continue;
          const cost =
            busy.reduce((a, b) => a + over(at, b) * b.cost, 0) +
            laid.reduce((a, b) => a + over(at, b) * 20, 0) +
            (far - 1) * 700;
          if (cost < least) ((least = cost), (best = at));
        }
      laid.push({ ...best, lines });
    }
    return laid;
  };

  return {
    group,
    update(m: MapMarks, t: number) {
      let n = 0;
      const put = (x: number, z: number, r: number, c: RGB) => {
        if (n >= MAX || !onPage(x, z)) return;
        const [u, v] = P(x, z);
        tmp.position.set(u, v, mz);
        tmp.rotation.set(0, 0, 0);
        tmp.scale.set(r * k, r * k, 0.002);
        tmp.updateMatrix();
        marks.setMatrixAt(n, tmp.matrix);
        marks.setColorAt(n, col.setRGB(...c));
        n++;
      };
      let q = 0;
      const tag = (x: number, z: number, w: number, h: number, c: RGB, lay: number, rot = 0) => {
        if (q >= MAX_TAGS || !onPage(x, z)) return;
        const [u, v] = P(x, z);
        tmp.position.set(u, v, mz + lay * 0.0015);
        tmp.rotation.set(0, 0, rot);
        tmp.scale.set(w * k, h * k, 0.001);
        tmp.updateMatrix();
        tags.setMatrixAt(q, tmp.matrix);
        tags.setColorAt(q, col.setRGB(...c));
        q++;
      };
      for (const { x, z, w, h, lines } of layTips(m.tips)) {
        tag(x, z, w + 2.5, h + 2.5, INK, 0);
        tag(x, z, w, h, RED, 1);
        lines.forEach((text, i) => {
          const at = z + (i - (lines.length - 1) / 2) * (TAG_H + 4);
          for (const r of digitRects(text))
            tag(x + r.u * TAG_H, at - r.v * TAG_H, r.w * TAG_H, r.h * TAG_H, PAPER, 2);
        });
      }
      if (m.car) {
        tag(m.car.x, m.car.z, 12, 18, INK, 0, m.car.yaw);
        tag(m.car.x, m.car.z, 9.5, 15.5, CAR, 1, m.car.yaw);
      }
      tags.count = q;
      tags.instanceMatrix.needsUpdate = true;
      tags.instanceColor!.needsUpdate = true;
      for (const c of m.cops) {
        put(c.x, c.z, 8.5, PAPER);
        put(c.x, c.z, 7 + Math.sin(t * 8), BLUE);
      }
      for (const p of m.mates) {
        put(p.x, p.z, 8, INK);
        put(p.x, p.z, 6.5, p.color);
      }
      marks.count = n;
      marks.instanceMatrix.needsUpdate = true;
      if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
      arrow.visible = rim.visible = !!m.self;
      if (m.self) {
        const [u, v] = P(m.self.x, m.self.z);
        arrow.position.set(u, v, mz + 0.001);
        // la punta del cono indica dove guardi (yaw 0 = nord = +y sulla carta)
        arrow.rotation.set(0, 0, m.self.yaw);
        const s = 10 * k * (1 + Math.sin(t * 6) * 0.12);
        arrow.scale.set(s, s, 0.002);
        rim.position.copy(arrow.position).setZ(arrow.position.z - 0.0005);
        rim.rotation.copy(arrow.rotation);
        rim.scale.set(s * 1.35, s * 1.35, 0.002);
      }
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
    },
  };
}

type Rect = (x: number, z: number, w: number, d: number, c: RGB, lay: number, rot?: number) => void;
type Text = (x: number, z: number, n: number | string, h: number, c: RGB, lay: number) => void;

/** una linea sulla carta; `dash`: tratteggiata, coi pezzi lunghi così */
function strip(
  rect: Rect,
  p: readonly (readonly [number, number])[],
  w: number,
  c: RGB,
  lay: number,
  dash = 0,
) {
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1]!;
    const [bx, bz] = p[i]!;
    const len = Math.hypot(bx - ax, bz - az);
    const rot = Math.atan2(az - bz, bx - ax);
    if (!dash) {
      rect((ax + bx) / 2, (az + bz) / 2, len + w, w, c, lay, rot);
      continue;
    }
    for (let t = 0; t < len; t += dash * 2) {
      const m = Math.min(dash, len - t);
      const k = (t + m / 2) / len;
      rect(ax + (bx - ax) * k, az + (bz - az) * k, m, w, c, lay, rot);
    }
  }
}

/** il foglio di Navi: dal bordo del quartiere alla fabbrica, dal dosso alla collina */
const NAVI_PAGE = { x: 385, z: -15, half: 283 };
/** gli edifici con la lettera sulla carta, nell'ordine delle lettere */
const NAVI_LETTERS = [
  'municipio-navi',
  'banca-navi',
  'mercato-navi',
  'milizia-navi',
  'posta-navi',
  'mensa-navi',
  'circolo-navi',
  'scuola-navi',
];
const NAVI_NAMES = tl(
  [
    'municipio',
    'banca',
    'mercato',
    'milizia',
    'posta',
    'mensa',
    'circolo',
    'scuola',
    'ufficio NAVI',
  ],
  [
    'town hall',
    'bank',
    'market',
    'police',
    'post office',
    'canteen',
    'club',
    'school',
    'NAVI office',
  ],
  [
    'ayuntamiento',
    'banco',
    'mercado',
    'milicia',
    'correos',
    'comedor',
    'club',
    'escuela',
    'oficina NAVI',
  ],
);
/** L'elenco accanto al foglio di Navi, in HTML. */
export const naviHtml = (tips: Tip[]) =>
  // le lettere degli edifici come sulla carta, chiare; rosse restano le soffiate
  `<ul class="tips">${NAVI_NAMES.map(
    (name, i) => `<li><b class="place">${'ABCDEFGHN'[i]}</b><span>${name}</span></li>`,
  ).join('')}${tips
    .map((t, i) =>
      inNavi(t.apt.id)
        ? `<li><b>${tipLetter(i)}</b><span>${L('soffiata', 'tip', 'chivatazo')}: ${aptName(t.apt.id)}<small>≈ ${t.value} lei</small></span></li>`
        : '',
    )
    .join('')}</ul><p>${L(
    'Croce: la chiesa. Tondo blu: la torre dell’acqua, ci si sale dal tratteggio. Rosso alla testa del ponte: la benzina. Bianche sull’acqua: le navi del porto.',
    'Cross: the church. Blue dot: the water tower, up the dotted path. Red by the bridge: the petrol station. White on the water: the ships in the port.',
    'Cruz: la iglesia. Punto azul: el depósito de agua, se sube por el sendero de puntos. Rojo junto al puente: la gasolinera. Blancos en el agua: los barcos del puerto.',
  )}</p>`;

/**
 * la villetta: il giardino con lo steccato (16 × 16 attorno alla casa) e la casa col bordo, un po' più grande del
 * vero, se no sulla carta è un puntino
 */
function cottage(
  rect: Rect,
  b: { x: number; z: number; w: number; d: number },
  open: boolean,
  turn = 0,
) {
  rect(b.x, b.z, 18, 18, FENCE, 4.4, turn);
  rect(b.x, b.z, 16, 16, GARDEN, 4.6, turn);
  rect(b.x, b.z, b.w + 5, b.d + 5, INK, 5, turn);
  rect(b.x, b.z, b.w + 2, b.d + 2, open ? OPEN : SHED, 6, turn);
}

/** Navi sulla carta, come nella cartina di Davide: il lago col ponte, il dosso e la collina, le strade, gli edifici */
function drawNavi(rect: Rect, text: Text, isOpen: (bi: number) => boolean) {
  const { x, z, half } = NAVI_PAGE;
  const [x0, x1, z0, z1] = [x - half, x + half, z - half, z + half];
  /** rettangolo dai limiti */
  const area = (a: number, b: number, c: number, d: number, col: RGB, lay: number) =>
    rect((a + b) / 2, (c + d) / 2, b - a, d - c, col, lay);
  area(x0, x1, z0, z1, YARD, 2);
  area(SHORE_W, SHORE_E, z0, z1, WATER, 2.2);
  // la collina e il dosso: ogni curva di livello un verde un po' più scuro, a strisce
  for (const m of [HILL, KNOLL])
    m.rings
      .map(([e]) => e)
      .reverse()
      .forEach((e, i) => {
        const g = 1 - i * 0.06;
        for (let q = -m.rz * e + 2; q < m.rz * e; q += 4) {
          const w = m.rx * Math.sqrt(Math.max(0, e * e - (q / m.rz) ** 2));
          const [a, b] = [Math.max(SHORE_E + 6, m.x - w), Math.min(NAVI_EDGE.east, m.x + w)];
          const y = m.z + q;
          if (b > a && y > LAND.z0 && y < LAND.z1)
            area(a, b, y - 2, y + 2, [0.68 * g, 0.78 * g, 0.5 * g], 2.4 + i * 0.05);
        }
      });
  // il verde: i noceti e gli orti coi puntini, i filari a righe, i girasoli, il cortile dietro al 6
  type Area = { x0: number; x1: number; z0: number; z1: number };
  const green = (a: Area, c: RGB, dot?: RGB, step = 7) => {
    area(a.x0, a.x1, a.z0, a.z1, c, 2.75);
    if (dot)
      for (let q = a.x0 + step / 2; q < a.x1 - 1; q += step)
        for (let r = a.z0 + step / 2; r < a.z1 - 1; r += step)
          rect(q, r, step * 0.45, step * 0.45, dot, 2.8);
  };
  green(WALNUTS, PLACE.alberi!, TREE);
  green(ALLOTMENTS, PLACE.alberi!, TREE, 4);
  green(SUNFLOWERS, PLACE.alberi!, [0.93, 0.74, 0.16], 5);
  green(YARD_6, PLACE.spiaggia!);
  for (const v of [...VINEYARDS, VINES_V4])
    for (let q = v.z0; q <= v.z1 + 0.1; q += 5) area(v.x0, v.x1, q - 0.9, q + 0.9, TREE, 2.8);
  // il sentiero che sale alla torre dell'acqua
  strip(rect, TOWER_PATH.p, 3.2, EDGE, 2.85, 4);
  // il porto: la banchina, le navi, i magazzini; a sud i pontili e il cantiere delle barche
  area(SHORE_E, SHORE_E + 18.5, QUAY.z0, QUAY.z1, SHED, 2.75);
  for (const [, beam, len, q] of SHIPS) {
    const sx = SHORE_E - 1 - beam / 2;
    rect(sx, q, beam + 3, len + 3, INK, 2.8);
    rect(sx, q, beam, len, PAPER, 2.9);
  }
  for (const q of PIERS) area(SHORE_E - 7, SHORE_E + 5, q - 1.6, q + 1.6, FENCE, 2.8);
  rect(BOATYARD.x, BOATYARD.z, BOATYARD.hx * 2, BOATYARD.hz * 2, PLACE.cantiere!, 2.8);
  for (const q of WAREHOUSES) {
    rect(WAREHOUSE_X, q, 12, 18, INK, 5);
    rect(WAREHOUSE_X, q, 9.5, 15.5, SHED, 6);
  }
  // la fabbrica dietro il muro
  area(NAVI_EDGE.east, x1, z0, z1, SHED, 2.6);
  area(NAVI_EDGE.east - 1.5, NAVI_EDGE.east + 1.5, z0, z1, INK, 2.7);
  // le strade: il ponte col suo viale, quelle dritte, quelle della collina
  const line = (
    a: number,
    b: number,
    at: number,
    w: number,
    axis: 'x' | 'z',
    c: RGB,
    lay: number,
  ) => (axis === 'x' ? area(a, b, at - w, at + w, c, lay) : area(at - w, at + w, a, b, c, lay));
  for (const [extra, c, lay] of [
    [4, EDGE, 3],
    [2.4, ROAD, 4],
  ] as const) {
    line(x0, SHORE_E, BRIDGE.z, 7 + extra, 'x', c, lay);
    for (const r of NAVI_ROADS)
      line(r.from, Math.min(r.to, NAVI_EDGE.east), r.at, r.w / 2 + extra, r.axis, c, lay);
    for (const r of HILL_ROADS)
      for (let i = 4; i < r.pts.length + 3; i += 4) {
        const a = r.pts[i - 4]!,
          b = r.pts[Math.min(i, r.pts.length - 1)]!;
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        rect(
          (a.x + b.x) / 2,
          (a.z + b.z) / 2,
          len + 2,
          r.w + extra * 2 - 1,
          c,
          lay,
          Math.atan2(a.z - b.z, b.x - a.x),
        );
      }
  }
  area(SQUARE.x0, SQUARE.x1, SQUARE.z0, SQUARE.z1, PLACE.piazza!, 4.5);
  for (const b of NAVI_BUILDINGS) {
    rect(b.x, b.z, b.w + 3, b.d + 3, INK, 5);
    rect(b.x, b.z, b.w, b.d, BLOCK, 6);
  }
  for (const b of NAVI_VILLA_LOTS) cottage(rect, b, isOpen(b.bi));
  // l'ufficio NAVI e gli edifici pubblici: più chiari, con la lettera
  const card = (px: number, pz: number, w: number, d: number, letter: string) => {
    rect(px, pz, w + 4, d + 4, INK, 5);
    rect(px, pz, w, d, SHOP, 6);
    rect(px, pz, 19, 23, INK, 8);
    rect(px, pz, 16, 20, PAPER, 9);
    text(px, pz, letter, 15, INK, 10);
  };
  card(OFFICE.x, OFFICE.z, OFFICE.hx * 2, OFFICE.hz * 2, 'N');
  for (const b of PUBLIC) {
    const letter = NAVI_LETTERS.indexOf(b.id);
    if (letter >= 0) card(b.x, b.z, b.w, b.d, tipLetter(letter));
    else if (b.id === 'chiesa-navi') {
      rect(b.x, b.z, 22, 22, INK, 5);
      rect(b.x, b.z, 18, 18, PAPER, 6);
      rect(b.x, b.z, 3.5, 15, RED, 7);
      rect(b.x, b.z - 2, 11, 3.5, RED, 7);
    } else {
      const c = b.id === 'torre-acqua' ? BLUE : RED;
      rect(b.x, b.z, 17, 17, INK, 5, Math.PI / 4);
      rect(b.x, b.z, 17, 17, INK, 5);
      rect(b.x, b.z, 13, 13, c, 6, Math.PI / 4);
      rect(b.x, b.z, 13, 13, c, 6);
    }
  }
}

export type MapModel = ReturnType<typeof createMapModel>;
