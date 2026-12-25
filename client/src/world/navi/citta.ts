import { stampAsset } from '../../assets';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { lot } from '../spiazzo';
import { DRIVES, HILL_ROADS, MEZZACOSTA, PADS, SALITA, nearestOn, type HillRoad } from './collina';
import { villaTurn } from '../apartments/villa';
import { PLACES, villaId, villaKind } from '@game/shared';
import { BOATYARD, LAKE_WATER, NAVI_ROADS, NAVI_VILLA_LOTS } from './layout';

// La città di Navi dalla cartina di Davide (docs/mappa/navi/README.md): gli edifici pubblici attorno alla
// piazza e lungo le strade; la torre dell'acqua sul dosso; il cantiere delle barche; sulla collina i filari, i
// muretti, i pochi lampioni e la chiesa. I modelli sono in assets/catalog/navi/citta.ts, il terreno in collina.ts.

const PAVING: RGB = [0.56, 0.54, 0.5];
const facing = (dx: number, dz: number) => Math.atan2(-dz, dx);
const S = facing(0, 1),
  E = facing(1, 0),
  W = facing(-1, 0);

export interface PublicBuilding {
  id: string;
  x: number;
  z: number;
  /** ingombro lungo x e lungo z */
  w: number;
  d: number;
  yaw: number;
}
const at = (id: keyof typeof PLACES) => ({ x: PLACES[id].x, z: PLACES[id].z, yaw: PLACES[id].yaw });
/**
 * Gli edifici pubblici. Rispetto alla cartina: banca e mercato stanno di là dalla strada del ponte, perché al loro
 * posto c'è l'ufficio NAVI; il municipio è un po' meno profondo, se no copriva le porte del blocco dietro; la posta
 * è sulla strada di mezzo e mensa e circolo qualche metro più a est, per non toccare i magazzini
 */
export const PUBLIC: PublicBuilding[] = [
  // municipio, mercato e chiesa si aprono: il posto è in shared/src/places.ts, l'interno in interni.ts
  { id: 'municipio-navi', ...at('municipio'), w: 36, d: 14 },
  { id: 'banca-navi', x: 428, z: -76.5, w: 20, d: 12, yaw: S },
  { id: 'mercato-navi', ...at('mercato'), w: 24, d: 16 },
  { id: 'milizia-navi', x: 396, z: 22, w: 10, d: 20, yaw: E },
  { id: 'posta-navi', x: 397, z: -120, w: 10, d: 12, yaw: E },
  { id: 'mensa-navi', x: 365, z: -173, w: 36, d: 16, yaw: S },
  { id: 'circolo-navi', x: 361, z: -207, w: 28, d: 14, yaw: S },
  { id: 'scuola-navi', x: 444, z: -173, w: 38, d: 16, yaw: S },
  { id: 'benzina-navi', x: 334, z: -80, w: 12, d: 14, yaw: W },
  { id: 'torre-acqua', x: PADS.torre.x, z: PADS.torre.z, w: 11, d: 11, yaw: S },
  { id: 'chiesa-navi', ...at('chiesa'), w: 20, d: 9 },
];

/** i campi di vigna: rettangoli, i filari corrono lungo x (di traverso al pendio) ogni 3.2 m */
export const VINEYARDS = [
  { x0: 338, x1: 398, z0: 122, z1: 144 },
  { x0: 418, x1: 464, z0: 122, z1: 146 },
  { x0: 376, x1: 392, z0: 150, z1: 176 },
  { x0: 446, x1: 466, z0: 178, z1: 190 },
  { x0: 376, x1: 416, z0: 196, z1: 226 },
  { x0: 330, x1: 372, z0: 230, z1: 258 },
];

export function buildTown(ctx: BuildContext, rnd: () => number) {
  const h = ctx.heightAt;
  const put = (
    id: string,
    x: number,
    z: number,
    yaw = 0,
    o: Parameters<typeof stampAsset>[6] = {},
  ) => stampAsset(ctx, id, x, h(x, z), z, yaw, { rnd, ...o });

  for (const b of PUBLIC) {
    put(b.id, b.x, b.z, b.yaw);
    // davanti all'ingresso le lastre, fino alla strada
    const [dx, dz] = [Math.round(Math.cos(b.yaw)), -Math.round(Math.sin(b.yaw))];
    if (b.id === 'torre-acqua' || b.id === 'chiesa-navi' || b.id === 'benzina-navi') continue;
    const deep = b.id === 'milizia-navi' || b.id === 'posta-navi' ? 2.2 : 3.5;
    const cx = b.x + dx * (b.w / 2 + deep / 2),
      cz = b.z + dz * (b.d / 2 + deep / 2);
    const [hw, hd] = [(dx ? deep : b.w * 0.6) / 2, (dz ? deep : b.d * 0.6) / 2];
    lot(ctx.decal, [cx - hw, cx + hw, cz - hd, cz + hd], 0.04, PAVING, 'lastre');
  }
  // la volante della stazione, e l'arredo attorno agli ingressi
  put('fuoristrada-milizia', 397, 37, E);
  for (const x of [350, 394]) put('panchina', x, -69, S);
  for (const [x, z, yaw] of [
    [391, -76, W],
    [384, -165, S],
    [441, -86, 0],
  ] as const)
    put('cassonetto', x, z, yaw);

  buildBoatyard(ctx, put);
  buildHill(ctx, put, rnd);
}

type Put = (
  id: string,
  x: number,
  z: number,
  yaw?: number,
  o?: Parameters<typeof stampAsset>[6],
) => unknown;

/** il cantiere sulla riva sud: lo scivolo, le barche sui cavalletti, il capanno, la stradina */
function buildBoatyard(ctx: BuildContext, put: Put) {
  const { x, z, hz } = BOATYARD;
  put('scivolo-barche', x - 5, z + 6, W);
  put('capanno-barche', x + 2, z - 12, W);
  for (const [bx, bz, yaw] of [
    [x + 2, z - 4, 0.15],
    [x + 2, z + 0.5, -0.1],
    [x + 2.5, z + 13, 1.4],
  ] as const)
    put('barca-secco', bx, bz, yaw);
  put('tanica', x + 4.4, z - 7.5, 1);
  stampAsset(ctx, 'barca-motore', x - 21, LAKE_WATER, z + 13, 0.4);
  put('lampione-cortile', x + 5.5, z + 9, W, { variant: 'cappello' });
  // la stradina dalla strada del molo: ghiaia fin dentro il piazzale
  const road = NAVI_ROADS[1]!;
  const x1 = road.at - road.w / 2 - (road.walk ?? 1.8);
  lot(ctx.decal, [x, x1, z + 3.5, z + 8.5], 0.04, [0.4, 0.37, 0.32], 'terra');
  // il muretto verso la strada, col passo aperto
  for (let q = z - hz + 1.5; q < z + hz; q += 3)
    if (Math.abs(q - (z + 6)) > 4) put('muretto-secco', x1 - 0.6, q, 0);
}

/** la collina: i filari dove c'è posto, i muretti lungo la salita, quattro lampioni, il torchio, gli alberi */
function buildHill(ctx: BuildContext, put: Put, rnd: () => number) {
  const h = ctx.heightAt;
  /** libero da strade e terrazze, con un margine */
  const free = (x: number, z: number, m: number) =>
    HILL_ROADS.every((r) => nearestOn(r, x, z).d > r.w / 2 + m) &&
    Object.values(PADS).every((p) => Math.abs(x - p.x) > p.hx + m || Math.abs(z - p.z) > p.hz + m);
  for (const f of VINEYARDS)
    for (let z = f.z0; z <= f.z1; z += 3.2)
      for (let x = f.x0 + 2; x < f.x1; x += 4) {
        if (!free(x, z, 3)) continue;
        // il filare lungo x, inclinato come il prato sotto
        const tilt = Math.atan2(h(x + 2, z) - h(x - 2, z), 4);
        if (Math.abs(tilt) > 0.35) continue;
        put('filare-vite', x, z, Math.PI / 2, { stretch: [1, 1, 1 / Math.cos(tilt)] });
      }
  // gli steccati delle villette come nel quartiere (city/courtyards.ts), col buco per il cancello, e l'orto di dietro
  for (const b of NAVI_VILLA_LOTS) {
    const t = villaTurn(b);
    const piece = (id: string, lx: number, lz: number, yaw: number, variant?: string) =>
      put(
        id,
        b.x + lx * Math.cos(t) + lz * Math.sin(t),
        b.z - lx * Math.sin(t) + lz * Math.cos(t),
        t + yaw,
        { variant },
      );
    const look = () => ['intero', 'storto', 'assi-mancanti'][Math.floor(rnd() * 3)]!;
    if (villaKind(villaId(b.bi)).type !== 'funzionario') {
      for (let z = -7; z <= 7; z += 2) if (Math.abs(z) !== 1) piece('steccato', 8, z, 0, look());
      for (let x = -5; x <= 7; x += 2)
        for (const s of [-1, 1]) piece('steccato', x, s * 8, Math.PI / 2, look());
    }
    piece('orto', -7.2, 0, Math.PI / 2);
  }
  // i muretti a secco lungo il lato a valle, a tratti
  const along = (r: HillRoad, from: number, to: number, side: number) => {
    let next = from;
    r.pts.forEach((p, i) => {
      const q = r.pts[i + 1];
      if (!q || p.s < next || p.s > to) return;
      next = p.s + 2.9;
      const l = Math.hypot(q.x - p.x, q.z - p.z);
      const [ux, uz] = [(q.x - p.x) / l, (q.z - p.z) / l];
      const d = side * (r.w / 2 + 0.8);
      // il passo per i vialetti delle villette
      if (DRIVES.some((v) => nearestOn(v, p.x - uz * d, p.z + ux * d).d < v.w / 2 + 2)) return;
      put('muretto-secco', p.x - uz * d, p.z + ux * d, Math.atan2(ux, uz));
    });
  };
  along(SALITA, 28, 62, 1);
  along(SALITA, 96, 122, 1);
  along(MEZZACOSTA, 30, 58, 1);
  along(MEZZACOSTA, 76, 104, 1);
  // buia: un lampione all'attacco delle due strade, uno al bivio, uno davanti alla chiesa
  for (const [x, z, yaw] of [
    [414.5, 121, Math.PI],
    [318.2, 120, 0],
    [408, 190, 1],
    [437, 245, 0.6],
  ] as const)
    put('lampione-campagna', x, z, yaw);
  put('torchio-tettoia', 396, 180, W);
  put('pozzo', 446, 234, 0);
  for (const s of [-1, 1]) put('panchina', 441, PADS.chiesa.z + s * 6.5, W);
  // gli alberi: attorno alla chiesa e sparsi sul pendio
  for (const [x, z] of [
    [446, 250.5],
    [467, 231.5],
    [466, 251],
  ] as const)
    put('albero', x, z, rnd() * 6, { variant: 'tiglio' });
  for (let i = 0; i < 60; i++) {
    const x = 318 + rnd() * 146,
      z = 116 + rnd() * 144;
    const vines = VINEYARDS.some(
      (f) => x > f.x0 - 3 && x < f.x1 + 3 && z > f.z0 - 3 && z < f.z1 + 3,
    );
    if (!vines && free(x, z, 3.5)) put('albero', x, z, rnd() * 6, { variant: 'a-caso' });
  }
  // qualche albero anche sul dosso, bassi: la torre si deve vedere
  for (let i = 0; i < 14; i++) {
    const x = 330 + rnd() * 130,
      z = -290 + rnd() * 55;
    if (Math.hypot(x - PADS.torre.x, z - PADS.torre.z) > 18)
      put('cespuglio', x, z, rnd() * 6, { variant: 'a-caso' });
  }
}
