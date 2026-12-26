import { L, OFFICE, villaAway, villaId } from '@game/shared';
import type { P2 } from '../../world/city/roads';
import { PUBLIC, VINEYARDS } from '../../world/navi/citta';
import { HILL, HILL_ROADS, KNOLL } from '../../world/navi/collina';
import {
  BOATYARD,
  BRIDGE,
  EDGE,
  LAND,
  NAVI_BUILDINGS,
  NAVI_ROADS,
  NAVI_VILLA_LOTS,
  PIERS,
  QUAY,
  SHIPS,
  SHORE_E,
  SQUARE,
  WAREHOUSES,
  WAREHOUSE_X,
} from '../../world/navi/layout';
import { ALLOTMENTS, SUNFLOWERS, TOWER_PATH, VINES_V4, WALNUTS } from '../../world/navi/prati';
import { INK, MAP, PAPER, type Box, type Busy, type Page, type Pen } from './pen';
import { cottage } from './quarter';
import type { Drawing } from './sheet';

// Il foglio di Navi: alto e stretto come la città. I nomi stanno ai margini, sul lago e dietro il muro della fabbrica,
// con una riga fino all'edificio: niente lettere da cercare in un elenco.

export const NAVI_PAGE: Page = { x0: 196, x1: 580, z0: -302, z1: 272 };
const H = 11.4;
/** dove finiscono i nomi a sinistra e cominciano quelli a destra */
const [LEFT, RIGHT] = [282, 484];

type Kind = 'enter' | 'plain' | 'bank';
/** nome, edificio, da che parte e a che altezza sta il nome, e cosa ci si fa */
const names = (): [string, x: number, z: number, side: -1 | 1, at: number, Kind][] => {
  const of = (id: string) => PUBLIC.find((b) => b.id === id)!;
  const by = (
    id: string,
    s: string,
    side: -1 | 1,
    at?: number,
    kind: Kind = 'plain',
  ): [string, number, number, -1 | 1, number, Kind] => {
    const b = of(id);
    return [s, b.x + (side * b.w) / 2, b.z, side, at ?? b.z, kind];
  };
  return [
    by('circolo-navi', L('CIRCOLO', 'CLUB', 'CLUB'), -1),
    by('mensa-navi', L('MENSA', 'CANTEEN', 'COMEDOR'), -1),
    [L('PORTO', 'PORT', 'PUERTO'), SHORE_E + 9, -146, -1, -146, 'plain'],
    by('municipio-navi', L('MUNICIPIO', 'TOWN HALL', 'AYUNTAM.'), -1, -112, 'enter'),
    by('benzina-navi', L('BENZINA', 'PETROL', 'GASOLINA'), -1, -84),
    [L('BARCHE', 'BOATYARD', 'BARCAS'), BOATYARD.x - 5, BOATYARD.z, -1, BOATYARD.z, 'plain'],
    by('torre-acqua', L('TORRE ACQUA', 'WATER TOWER', 'DEPÓSITO'), 1),
    by('scuola-navi', L('SCUOLA', 'SCHOOL', 'ESCUELA'), 1),
    by('posta-navi', L('POSTA', 'POST OFFICE', 'CORREOS'), 1),
    // la riga passa sopra al mercato, che le sta accanto
    [L('BANCA', 'BANK', 'BANCO'), of('banca-navi').x + 4, -83, 1, -98, 'bank'],
    by('mercato-navi', L('MERCATO', 'MARKET', 'MERCADO'), 1, undefined, 'enter'),
    [
      L('UFFICIO NAVI', 'NAVI OFFICE', 'OFICINA NAVI'),
      OFFICE.x + OFFICE.hx,
      OFFICE.z,
      1,
      OFFICE.z,
      'enter',
    ],
    by('milizia-navi', L('MILIZIA', 'POLICE', 'MILICIA'), 1, 42),
    by('chiesa-navi', L('CHIESA', 'CHURCH', 'IGLESIA'), 1, undefined, 'enter'),
  ];
};

/** `heist`: stanotte si fa il colpo, e la banca è l'unica cosa che conta */
export function drawNavi(pen: Pen, o: { seed?: number; heist?: boolean }): Drawing {
  const { page, g } = pen;
  const busy: Busy[] = [];
  const homes = new Map<number, Box>();

  // ---- il fondo: lago, terra, colline a curve, verde
  pen.area(page.x0, page.x1, page.z0, page.z1, MAP.water);
  pen.area(SHORE_E, page.x1, page.z0, page.z1, MAP.ground);
  g.save();
  g.beginPath();
  g.rect(SHORE_E + 4, LAND.z0, EDGE.east - SHORE_E - 4, LAND.z1 - LAND.z0);
  g.clip();
  for (const m of [HILL, KNOLL])
    [...m.rings].reverse().forEach(([e], i) => {
      g.beginPath();
      g.ellipse(m.x, m.z, m.rx * e, m.rz * e, 0, 0, Math.PI * 2);
      const v = 1 - i * 0.035;
      g.fillStyle = `rgb(${205 * v} ${208 * v} ${163 * v})`;
      g.fill();
    });
  g.restore();
  type Area = { x0: number; x1: number; z0: number; z1: number };
  const trees = (a: Area, step: number, c?: string) => pen.trees(a.x0, a.x1, a.z0, a.z1, step, c);
  trees(WALNUTS, 7);
  trees(ALLOTMENTS, 4);
  trees(SUNFLOWERS, 5, '#d9b23c');
  for (const v of [...VINEYARDS, VINES_V4])
    for (let z = v.z0; z <= v.z1 + 0.1; z += 5)
      pen.line(
        [
          [v.x0, z],
          [v.x1, z],
        ],
        1.2,
        MAP.tree,
      );
  pen.line(TOWER_PATH.p, 1.8, MAP.path, [3.5, 4]);

  // ---- porto, pontili, la fabbrica dietro il muro
  pen.area(SHORE_E, SHORE_E + 18, QUAY.z0, QUAY.z1, MAP.yard);
  for (const [, beam, len, z] of SHIPS)
    pen.box(SHORE_E - 1 - beam / 2, z, beam, len, PAPER, MAP.waterLine, 1.2);
  for (const z of PIERS) pen.box(SHORE_E - 1, z, 12, 3, MAP.path);
  pen.box(BOATYARD.x, BOATYARD.z, BOATYARD.hx * 2, BOATYARD.hz * 2, MAP.site);
  pen.area(EDGE.east, page.x1, page.z0, page.z1, '#cfc8b2');
  pen.line(
    [
      [EDGE.east, page.z0],
      [EDGE.east, page.z1],
    ],
    2,
    MAP.shutEdge,
  );

  // ---- le strade: prima tutti i bordi, poi tutte le carreggiate, così agli incroci non resta la riga
  for (const [extra, c] of [
    [4.6, MAP.roadEdge],
    [2.2, MAP.road],
  ] as const) {
    pen.g.lineCap = 'butt';
    pen.line(
      [
        [page.x0, BRIDGE.z],
        [SHORE_E + 2, BRIDGE.z],
      ],
      14 + extra,
      c,
    );
    pen.g.lineCap = 'round';
    for (const r of NAVI_ROADS) {
      const to = Math.min(r.to, EDGE.east - (r.axis === 'x' ? 8 : 0));
      const p: P2[] =
        r.axis === 'x'
          ? [
              [r.from, r.at],
              [to, r.at],
            ]
          : [
              [r.at, r.from],
              [r.at, to],
            ];
      pen.line(p, r.w + extra, c);
    }
    for (const r of HILL_ROADS)
      pen.line(
        r.pts.map((q): P2 => [q.x, q.z]),
        r.w + extra,
        c,
      );
  }
  pen.box(
    (SQUARE.x0 + SQUARE.x1) / 2,
    (SQUARE.z0 + SQUARE.z1) / 2,
    SQUARE.x1 - SQUARE.x0,
    SQUARE.z1 - SQUARE.z0,
    MAP.yard,
    MAP.roadEdge,
  );

  // ---- le righe dei nomi, sotto agli edifici
  const list = names();
  for (const [, x, z, side, at, kind] of list) {
    const end = side < 0 ? LEFT : RIGHT;
    const c = kind === 'plain' ? MAP.shutInk : INK;
    pen.line(
      [
        [x, z],
        [end, at],
      ],
      1.2,
      c,
    );
  }

  // ---- gli edifici
  for (const z of WAREHOUSES) pen.box(WAREHOUSE_X, z, 9, 15, MAP.shut, MAP.shutEdge);
  for (const b of NAVI_BUILDINGS) {
    // le case dei portuali: arancioni e col numero, come i palazzi aperti del quartiere
    const robbed = b.open !== undefined;
    pen.box(
      b.x,
      b.z,
      b.w,
      b.d,
      robbed ? MAP.open : MAP.shut,
      robbed ? INK : MAP.shutEdge,
      robbed ? 1.8 : 1,
    );
    if (robbed) {
      pen.text(String(b.num), b.x, b.z, H, INK);
      homes.set(b.bi, { x: b.x, z: b.z, w: b.w, h: b.d });
    }
    busy.push({ x: b.x, z: b.z, w: b.w, h: b.d, cost: robbed ? 6 : 0.6 });
  }
  const enter = new Set(['municipio-navi', 'mercato-navi', 'chiesa-navi']);
  for (const b of PUBLIC) {
    const bank = b.id === 'banca-navi';
    const fill = bank && o.heist ? MAP.tip : enter.has(b.id) || bank ? MAP.shop : '#8fa39a';
    pen.box(b.x, b.z, Math.max(b.w, 12), Math.max(b.d, 11), fill, INK, 1.5);
    busy.push({ x: b.x, z: b.z, w: b.w, h: b.d, cost: 6 });
  }
  pen.box(OFFICE.x, OFFICE.z, OFFICE.hx * 2, OFFICE.hz * 2, MAP.shop, INK, 1.5);
  busy.push({ x: OFFICE.x, z: OFFICE.z, w: OFFICE.hx * 2, h: OFFICE.hz * 2, cost: 6 });
  NAVI_VILLA_LOTS.forEach((b, i) => {
    const open = o.seed !== undefined && !villaAway(o.seed, villaId(b.bi));
    cottage(pen, b.x, b.z, `V${i + 1}`, open, 11);
    const home = { x: b.x, z: b.z - 2, w: 22, h: 21 };
    homes.set(b.bi, home);
    busy.push({ ...home, cost: 8 });
  });

  // ---- i nomi: pieni dove si entra, chiari gli altri
  for (const [s, , , side, at, kind] of list) {
    const size = pen.tagSize([s], H);
    const box = { x: side < 0 ? LEFT - size.w / 2 : RIGHT + size.w / 2, z: at, ...size };
    const hot = kind === 'bank' && o.heist;
    if (kind === 'plain') pen.tag(box, [s], H, PAPER, MAP.shutInk);
    else pen.tag(box, [s], H, hot ? MAP.tip : MAP.shop, PAPER);
    busy.push({ ...box, cost: 20 });
  }
  const home = `◂ ${L('QUARTIERE', 'HOME', 'BARRIO')}`;
  const size = pen.tagSize([home], H);
  pen.tag({ x: page.x0 + 4 + size.w / 2, z: BRIDGE.z, ...size }, [home], H, MAP.base, INK);
  const faint = (s: string, x: number, z: number, c = MAP.faint) =>
    pen.text(s, x, z, 9, c, { hand: true });
  faint(L('lago', 'lake', 'lago'), 240, 170, '#5d8799');
  faint(L('piazza', 'square', 'plaza'), 366, -27);
  faint(L('fabbrica', 'factory', 'fábrica'), 524, 130);
  return { homes, busy };
}
