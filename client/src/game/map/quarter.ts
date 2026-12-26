import { CLOTHES_SHOP, L, MARKET, WORKSHOP, villaAway, villaId } from '@game/shared';
import type { City } from '../../world/city/city';
import { BUILDINGS, DITCH, HALF, PATHS, PLACES } from '../../world/city/plan';
import { BRIDGE } from '../../world/navi/layout';
import { INK, MAP, PAPER, placeBy, type Box, type Busy, type Page, type Pen } from './pen';
import type { Drawing } from './sheet';

// Il foglio del quartiere. Il fondo è spento; pieni di colore solo i palazzi dove si entra stanotte, la base e i posti
// dove si compra, che hanno il nome scritto accanto: così la legenda resta di una riga.

export const QUARTER_PAGE: Page = { x0: -HALF, x1: HALF, z0: -HALF, z1: HALF };

const GROUND: Record<string, string> = {
  piazza: MAP.yard,
  cortile: MAP.green,
  alberi: MAP.green,
  campo: MAP.green,
  cantiere: MAP.site,
  spiaggia: MAP.sand,
};

type Built = City['plan']['buildings'][number];
/** il nome nella pianta: k1…k6 le villette, sputnik, vestiti */
const idOf = (b: Built) => BUILDINGS.find((o) => o.bi === b.bi)?.id ?? '';

/** i posti che aiutano a orientarsi, scritti piano: non ci si fa niente */
const landmarks = (): [string, number, number][] => [
  [L('scuola', 'school', 'escuela'), 86, 146],
  [L('campo', 'pitch', 'campo'), 146, 140],
  [L('cantiere', 'building site', 'obra'), 148, -100],
  [L('luna park', 'funfair', 'feria'), 156, -160],
  [L('sfasciacarrozze', 'scrapyard', 'desguace'), -150, -172],
  [L('frutteto', 'orchard', 'frutales'), -104, -108],
  [L('orti', 'allotments', 'huertos'), -120, 168],
  [L('teatro', 'theatre', 'teatro'), 42, -42],
];

/** la villetta sulla carta: una casetta col tetto a punta e il suo numero, un po' più grande del vero */
export function cottage(pen: Pen, x: number, z: number, name: string, open: boolean, h: number) {
  const g = pen.g;
  const [w, d] = [h * 0.95, h * 0.72];
  g.beginPath();
  for (const [u, v] of [
    [-w, d],
    [-w, -d * 0.45],
    [0, -d * 1.5],
    [w, -d * 0.45],
    [w, d],
  ] as const)
    g.lineTo(x + u, z + v);
  g.closePath();
  g.fillStyle = open ? MAP.open : MAP.shut;
  g.fill();
  g.strokeStyle = open ? INK : MAP.shutEdge;
  g.lineWidth = open ? 1.6 : 1;
  g.stroke();
  pen.text(name, x, z + h * 0.1, h, open ? INK : MAP.shutInk);
}

/** gira il palazzo di 90 o no: quanto è largo e profondo visto sulla carta */
const boxOf = (b: Built): Box => {
  const side = Math.abs(Math.round((b.yaw ?? 0) / 90)) % 2 === 1;
  return { x: b.x, z: b.z, w: side ? b.d : b.w, h: side ? b.w : b.d };
};

/** `big`: per la lavagna, che si guarda da lontano: numeri grandi e pochi nomi */
export function drawQuarter(
  pen: Pen,
  city: City,
  o: { seed?: number; bridge?: boolean; big?: boolean },
): Drawing {
  const { plan } = city;
  const { page } = pen;
  const busy: Busy[] = [];
  const homes = new Map<number, Box>();
  const NUM = o.big ? 19 : 10.5;
  const NAME = o.big ? 17 : 8.6;

  // ---- il fondo: terra, posti, fosso, scorciatoie, strade
  pen.area(page.x0, page.x1, page.z0, page.z1, MAP.ground);
  for (const p of PLACES) {
    pen.box(p.x, p.z, p.w, p.d, GROUND[p.kind] ?? MAP.ground);
    if (p.kind === 'alberi')
      pen.trees(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2, 7);
  }
  pen.area(page.x1 - 4, page.x1, page.z0, page.z1, MAP.water);
  pen.line(DITCH.p, 7, MAP.water);
  if (!o.big) for (const p of PATHS) pen.line(p.p, 1.3, MAP.path, [3, 3.4]);
  for (const [extra, c] of [
    [4, MAP.roadEdge],
    [2, MAP.road],
  ] as const)
    plan.roads.lines.forEach(({ p }, i) => pen.line(p, plan.roads.roads[i]!.w + extra, c));

  // ---- i palazzi: grigi quelli chiusi, arancioni dove si entra stanotte
  const villaOpen = (b: Built) => o.seed !== undefined && !villaAway(o.seed, villaId(b.bi));
  const shops = new Set(['vestiti', 'sputnik']);
  for (const b of plan.buildings) {
    const box = boxOf(b);
    if (b.small === 'casetta') {
      const h = o.big ? 13 : 9.5;
      cottage(pen, b.x, b.z, o.big ? '' : idOf(b).slice(1), villaOpen(b), h);
      const home = { x: b.x, z: b.z - h * 0.18, w: h * 2, h: h * 1.9 };
      homes.set(b.bi, home);
      busy.push({ ...home, cost: 8 });
      continue;
    }
    homes.set(b.bi, box);
    const open = b.open;
    const [fill, edge] = b.base
      ? [MAP.base, INK]
      : open
        ? [MAP.open, INK]
        : shops.has(idOf(b))
          ? [MAP.shop, INK]
          : [MAP.shut, MAP.shutEdge];
    pen.box(b.x, b.z, b.w, b.d, fill, edge, edge === INK ? 1.8 : 1, b.yaw);
    busy.push({ ...box, cost: edge === INK ? 5 : 0.6 });
  }
  // il portone da cui si entra: una freccetta che lo indica
  for (const s of city.stairwells)
    if (plan.buildings.some((b) => b.bi === s.bi && b.open)) {
      const [x, z] = [s.x, s.z + s.fz + 1];
      const g = pen.g;
      g.beginPath();
      for (const [u, v] of [
        [-3.4, 5.4],
        [3.4, 5.4],
        [0, 0],
      ] as const)
        g.lineTo(x + u, z + v);
      g.closePath();
      g.fillStyle = INK;
      g.fill();
      busy.push({ x, z: z + 2.7, w: 8, h: 7, cost: 4 });
    }
  // il numero scritto sui muri
  for (const b of plan.buildings) {
    if (!b.num) continue;
    const open = b.open;
    if (b.base) {
      // a destra: a sinistra c'è il garage, e la macchina parcheggiata copriva la scritta
      const right = b.x + b.w / 2 - 3;
      pen.text(o.big ? 'BASE' : `BASE ${b.num}`, right, b.z, o.big ? 15 : NUM, INK, {
        align: 'right',
      });
      busy.push({ x: b.x, z: b.z, w: 60, h: NUM, cost: 10 });
      continue;
    }
    if (o.big && open) {
      // sulla lavagna il numero è più alto del palazzo: sta su un cartellino suo
      const n = String(b.num);
      const at = { x: b.x, z: b.z, ...pen.tagSize([n], NUM) };
      pen.tag(at, [n], NUM, MAP.open, INK);
      homes.set(b.bi, at);
      busy.push({ ...at, cost: 30 });
      continue;
    }
    const halo = open ? MAP.open : MAP.shut;
    pen.text(String(b.num), b.x, b.z, open ? NUM * 1.15 : NUM, open || o.big ? INK : MAP.shutInk, {
      halo,
    });
    busy.push({
      x: b.x,
      z: b.z,
      w: pen.wide(String(b.num), NUM * 1.15) + 2,
      h: NUM * 1.1,
      cost: 10,
    });
  }

  // ---- la porta del garage, il chiosco, l'officina
  const { baseDoor } = city;
  pen.dot(baseDoor.out.x, baseDoor.out.z + 3, 3.4, MAP.base, INK, 1.4);
  const kiosk = plan.kiosk;
  pen.box(kiosk.x, kiosk.z, 7, 7, MAP.shop, INK, 1.4);
  pen.box(WORKSHOP.x, WORKSHOP.z, 12, 9, MAP.shop, INK, 1.4, -80);

  // ---- i nomi: prima quelli che servono, poi piano quelli per orientarsi
  const name = (s: string, home: Box, fill = MAP.shop, c = PAPER) => {
    const at = placeBy(home, pen.tagSize([s], NAME), busy, page);
    pen.tag(at, [s], NAME, fill, c);
    busy.push({ ...at, cost: 20 });
  };
  for (const h of [
    { x: kiosk.x, z: kiosk.z, w: 9, h: 9 },
    { x: WORKSHOP.x, z: WORKSHOP.z, w: 12, h: 14 },
  ])
    busy.push({ ...h, cost: 10 });
  const bridgeName =
    o.bridge === false
      ? L('NAVI (ponte su)', 'NAVI (bridge up)', 'NAVI (puente alzado)')
      : 'NAVI ▸';
  const size = pen.tagSize([bridgeName], NAME);
  const navi: Box = { x: page.x1 - 3 - size.w / 2, z: BRIDGE.z, ...size };
  pen.tag(navi, [bridgeName], NAME, o.bridge === false ? MAP.shut : PAPER, INK);
  busy.push({ ...navi, cost: 20 });
  if (!o.big) {
    for (const [s, x, z] of landmarks())
      pen.text(s, x, z, 7, MAP.faint, { hand: true, halo: MAP.ground });
    name('PONCHUTOV', { x: WORKSHOP.x, z: WORKSHOP.z, w: 12, h: 14 });
    name('SPUTNIK', { x: MARKET.x, z: MARKET.z, w: MARKET.w, h: MARKET.d });
    name(L('VESTITI', 'CLOTHES', 'ROPA'), {
      x: CLOTHES_SHOP.x,
      z: CLOTHES_SHOP.z,
      w: CLOTHES_SHOP.w,
      h: CLOTHES_SHOP.d,
    });
    name(L('CHIOSCO', 'KIOSK', 'QUIOSCO'), { x: kiosk.x, z: kiosk.z, w: 8, h: 8 });
  }
  return { homes, busy, elsewhere: { ...navi } };
}
