import { villaId, villaKind } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { lot, type Ground } from '../spiazzo';
import {
  BENCHES,
  BRIDGES,
  CASTLES,
  DOMINOS,
  DUMPSTERS,
  PARKED,
  SANDBOXES,
  SWINGS,
  type Spot,
} from './places';
import { ASPHALT, DIRT, DITCH, HALF, PATHS, PIPES, PLACES, roadNet, type Building } from './plan';
import { SIDE_YAW, buildSkeleton } from './small';
import { villaLocal } from '../apartments/villa';
import { KEPT_EST } from './quartiere-est';
import { atWorkshop } from './ponchutov';
import { KEPT_OVEST } from './quartiere-ovest';
import { car, tree } from './streets';
import { wearSite } from './suolo';
import { createWear } from './terrain';

/** dove hanno già messo qualcosa quartiere-ovest.ts e quartiere-est.ts */
const KEPT = [...KEPT_OVEST, ...KEPT_EST];

// Tutto quello che sta fuori dalle strade: i cortili (uno diverso dall'altro), il campo della scuola, gli
// orti, il cantiere fermo, il fosso, i tubi del riscaldamento, gli alberi. Dove si siede la gente lo dice
// places.ts; qui ci sono i modelli.

const LINE: RGB = [0.78, 0.76, 0.68];
const E = 0,
  N = Math.PI / 2,
  W = Math.PI;

/** c'è già qualcosa (palazzo, strada, piazza…)? `r` = quanto posto serve attorno */
type Busy = (x: number, z: number, r: number) => boolean;

export function buildYards(
  ctx: BuildContext,
  buildings: Building[],
  inBuilding: (x: number, z: number) => boolean,
  rnd: () => number,
) {
  const put = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, x, ctx.heightAt(x, z), z, yaw, { rnd, ...o });
  const all = (id: string, spots: Spot[]) => spots.forEach(([x, z, yaw]) => put(id, x, z, yaw));
  const flat = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    c: RGB,
    kind: Ground = 'riga',
  ) => lot(ctx.decal, [x - w / 2, x + w / 2, z - d / 2, z + d / 2], y + 0.005, c, kind);
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)]!;
  /** una fila di pezzi lunghi `step` da a a b; `skip` dice quali non mettere */
  const fence = (
    id: string,
    [ax, az]: [number, number],
    [bx, bz]: [number, number],
    step: number,
    variant: () => string | null,
  ) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.round(len / step);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const v = variant();
      // i pezzi sono lunghi lungo z
      if (v !== null)
        put(id, ax + (bx - ax) * t, az + (bz - az) * t, Math.atan2(bx - ax, bz - az), {
          variant: v,
        });
    }
  };

  all('panchina', BENCHES);
  all('tavolo-domino', DOMINOS);
  // catene e sedile li muove npc/life.ts, col bambino sopra
  for (const [x, z, yaw] of SWINGS) put('altalena', x, z, yaw, { skip: ['dondolo'] });
  all('castello-scivolo', CASTLES);
  all('sabbiera', SANDBOXES);
  for (const [x, z] of DUMPSTERS) {
    for (let i = 0; i < 3; i++)
      put('cassonetto', x + i * 1.8, z, N, {
        colors: { colore: [0.25, 0.35, 0.25] },
        // sul primo ci dorme il gatto: ha il coperchio chiuso
        variant: i ? pick(['', 'aperto', 'bruciato', 'senza-ruota']) || undefined : undefined,
      });
    for (let i = 0; i < 4; i++) put('sacco-spazzatura', x - 1.6 - rnd() * 1.6, z + rnd() - 0.5);
  }
  for (const [x, z, yaw] of PARKED) car(ctx, x, z, yaw + (rnd() - 0.5) * 0.12, rnd);

  // --- cortile della banda: campetto di terra, panni, piccionaia
  pitch(-70, 82, 17, 11, DIRT);
  put('stendipanni', -46, 88, N);
  put('piccionaia', -42, 77);
  put('panchina', -45.5, 79, W);
  put('battitappeti', -86, 54, N);
  put('campana', -75, 57);
  put('bicicletta', -84, 88.5, N);
  put('tv-rotta', -80.6, 90.4, N);
  put('divano-sfondato', -91.5, 88, N, { colors: { stoffa: [0.5, 0.3, 0.25] } });
  for (let i = 0; i < 7; i++)
    put('copertone-fiori', -56 + i * 2.2, 49.5, 0, {
      colors: {
        vernice: pick<RGB>([
          [0.9, 0.9, 0.85],
          [0.3, 0.45, 0.75],
          [0.85, 0.3, 0.25],
          [0.85, 0.75, 0.25],
        ]),
      },
    });

  // --- cortile lungo: la pergola dove si beve il vino, l'orto, il pozzo
  put('pergola', -129, -64);
  put('orto', -136, -60.5);
  put('pozzo', -90, -73);
  put('panchina', -93.4, -73, E);
  put('stendipanni', -104, -59, N);
  put('battitappeti', -116, -77, N);
  put('tv-rotta', -139.5, -76.2);

  // --- piazzale delle torri: la piastra del basket fra le due torri
  flat(66, 0.02, -70, 15, 9, ASPHALT, 'asfalto');
  for (const s of [-1, 1]) {
    put('canestro', 66 + s * 6.6, -70, s < 0 ? E : W);
    flat(66 + s * 4.9, 0.035, -70, 0.1, 3.4, LINE);
  }
  flat(66, 0.035, -70, 0.1, 9, LINE);
  put('divano-sfondato', 57.5, -56.5, 0.4, { colors: { stoffa: [0.35, 0.42, 0.3] } });

  // --- il campo della scuola, col muro scritto dietro la porta
  pitch(146, 140, 34, 20, DIRT);
  fence('muro-cemento', [167, 127], [167, 154], 3, () => pick(['intero', 'scritto', 'scritto']));
  put('campana', 112, 133);

  // --- box di lamiera e cabina elettrica dietro ai palazzi
  const TIN: RGB[] = [
    [0.34, 0.42, 0.4],
    [0.5, 0.3, 0.22],
    [0.3, 0.38, 0.5],
    [0.5, 0.48, 0.4],
  ];
  TIN.forEach((c, i) =>
    put('box-lamiera', -164 + i * 3.4, 120 - 12, N, { colors: { lamiera: c } }),
  );
  put('gomme', -149.5, 107);
  put('tanica', -166.5, 106);
  put('cabina-elettrica', 100, -84, W);
  put('cabina-elettrica', -60, 118, N);

  // --- il cantiere fermo: lo scheletro di un palazzo, il recinto mezzo caduto
  buildSkeleton(ctx, 150, -102);
  wearSite(ctx, createWear([]));
  const broken = () => (rnd() < 0.12 ? null : pick(['intero', 'intero', 'scritto', 'rotto']));
  fence('muro-cemento', [128, -117], [168, -117], 3, broken);
  fence('muro-cemento', [128, -117], [128, -84], 3, broken);
  fence('muro-cemento', [168, -117], [168, -84], 3, broken);
  fence('muro-cemento', [128, -84], [139, -84], 3, broken);
  fence('muro-cemento', [146, -84], [168, -84], 3, broken);
  put('cancello', 142.5, -84, N, { variant: 'scardinato' });
  for (const [x, z] of [
    [134, -92],
    [160, -90],
    [163, -108],
    [136, -108],
  ])
    put('mucchio-rottami', x!, z!, rnd() * 6);
  put('gomme', 157, -88);

  // --- gli orti oltre il fosso
  fence('steccato', [-154, 159.5], [-120, 161.5], 2, () =>
    rnd() < 0.08 ? null : pick(['intero', 'storto', 'assi-mancanti']),
  );
  fence('steccato', [-116, 161.7], [-86, 163], 2, () =>
    rnd() < 0.08 ? null : pick(['intero', 'storto', 'assi-mancanti']),
  );
  for (let x = -149; x <= -90; x += 9.5)
    for (const z of [167, 173]) if (rnd() < 0.8) put('orto', x, z);
  // passerella sul fosso, in fondo alla scorciatoia
  for (const q of BRIDGES) {
    const yaw = Math.atan2(q.dx, q.dz) + N;
    stampAsset(ctx, 'ponticello', q.x, 0.02, q.z, yaw, { variant: 'passerella', rnd });
  }
  // canne lungo l'acqua
  for (let s = 4; s < DITCH.len; s += 3.5) {
    const q = DITCH.at(s + rnd() * 2, (rnd() < 0.5 ? -1 : 1) * (2.4 + rnd()));
    if (ctx.heightAt(q.x, q.z) > -0.5 || BRIDGES.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < 4))
      continue;
    put('canne', q.x, q.z, rnd() * 6, { variant: pick(['ciuffo-1', 'ciuffo-2']) });
  }

  // --- i tubi del riscaldamento: seguono la loro linea e scavalcano le strade con un arco
  const bends = PIPES.p.map(([x, z]) => PIPES.nearest(x, z).s);
  for (let i = 1; i < bends.length; i++) {
    const [a, b] = [bends[i - 1]!, bends[i]!];
    const arches: number[] = [];
    for (const c of PIPE_ARCHES) if (c - 6 >= a - 3 && c + 6 <= b + 3) arches.push(c);
    let from = a;
    const run = (to: number) => {
      const n = Math.ceil((to - from) / 6 - 0.15);
      for (let k = 0; k < n; k++) {
        // i pezzi sono di sei metri: se avanza, gli ultimi si accavallano un poco
        const s = n > 1 ? from + 3 + (k * (to - from - 6)) / (n - 1) : (from + to) / 2;
        pipe(s, rnd() < 0.12 ? 'rotto' : 'dritto');
      }
    };
    for (const c of arches) {
      run(c - 6);
      pipe(c, 'arco');
      from = c + 6;
    }
    run(b);
  }
  function pipe(s: number, variant: string) {
    const q = PIPES.at(s);
    // al centro del pezzo la direzione è quella del tratto
    put('tubi-calore', q.x, q.z, Math.atan2(q.dx, q.dz), { variant });
  }

  // --- gli steccati delle casette: davanti al giardino, col cancelletto
  for (const b of buildings) {
    if (b.small !== 'casetta') continue;
    const turn = SIDE_YAW[b.side] - ((b.yaw ?? 0) * Math.PI) / 180;
    const world = (lx: number, lz: number): [number, number] => [
      b.x + lx * Math.cos(turn) + lz * Math.sin(turn),
      b.z - lx * Math.sin(turn) + lz * Math.cos(turn),
    ];
    const piece = (lx: number, lz: number, yaw: number) => {
      const [x, z] = world(lx, lz);
      if (roadNet.fromEdge(x, z) < 0.8 || inBuilding(x, z)) return;
      put('steccato', x, z, turn + yaw, { variant: pick(['intero', 'storto', 'assi-mancanti']) });
    };
    // il funzionario ha il muro di cinta (world/apartments/villa.ts)
    if (villaKind(villaId(b.bi)).type !== 'funzionario') {
      for (let z = -7; z <= 7; z += 2) if (z !== 1 && z !== -1) piece(8, z, 0);
      for (let x = -5; x <= 7; x += 2) for (const s of [-1, 1]) piece(x, s * 8, N);
    }
    const [ox, oz] = world(-7.2, 0);
    if (roadNet.fromEdge(ox, oz) > 3 && !inBuilding(ox, oz)) put('orto', ox, oz, turn + N);
  }

  // --- verde: alberi e cespugli dove non c'è altro, più fitti nel frutteto e agli orti
  const busy: Busy = (x, z, r) =>
    Math.max(Math.abs(x), Math.abs(z)) > HALF - 3 ||
    roadNet.fromEdge(x, z) < r ||
    buildings.some((b) => Math.hypot(x - b.x, z - b.z) < Math.hypot(b.w, b.d) / 2 + r + 1) ||
    // la rimessa e il muro in fondo alle villette (world/apartments/villa.ts)
    buildings.some((b) => {
      if (b.small !== 'casetta' || Math.hypot(x - b.x, z - b.z) > 20) return false;
      const [lx, lz] = villaLocal(b, x, z);
      return lx > -12.4 - r && lx < 8.4 + r && Math.abs(lz) < 9.2 + r;
    }) ||
    PLACES.some((p) => Math.abs(x - p.x) < p.w / 2 + r && Math.abs(z - p.z) < p.d / 2 + r) ||
    PATHS.some((p) => p.nearest(x, z).d < r) ||
    PIPES.nearest(x, z).d < r + 0.5 ||
    DITCH.nearest(x, z).d < 6 + r ||
    atWorkshop(x, z, r) ||
    KEPT.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) ||
    [...PARKED, ...DUMPSTERS].some(([px, pz]) => Math.hypot(x - px!, z - pz!) < 3 + r);
  const orchard = PLACES.find((p) => p.name === 'Frutteto')!;
  for (let x = orchard.x - orchard.w / 2 + 3; x < orchard.x + orchard.w / 2; x += 6)
    for (const dz of [-4, 2]) if (rnd() < 0.85) tree(ctx, x + rnd(), orchard.z + dz + rnd(), rnd);
  // ombra nei cortili, dove non si gioca
  for (const [x, z] of COURT_TREES) tree(ctx, x, z, rnd);
  const at = () => (rnd() - 0.5) * 2 * (HALF - 4);
  for (let i = 0, n = 0; i < 1500 && n < 110; i++) {
    const [x, z] = [at(), at()];
    if (busy(x, z, 2)) continue;
    tree(ctx, x, z, rnd);
    n++;
  }
  for (let i = 0, n = 0; i < 1500 && n < 130; i++) {
    const [x, z] = [at(), at()];
    if (busy(x, z, 1.2)) continue;
    if (n++ % 2) put('cespuglio', x, z);
    else put('erba-alta', x, z, rnd() * 6, { variant: pick(['ciuffo-1', 'ciuffo-2', 'ciuffo-3']) });
  }

  /** campetto di terra: due porte, righe di gesso */
  function pitch(x: number, z: number, w: number, d: number, c: RGB) {
    flat(x, 0.02, z, w, d, c, 'terra');
    for (const s of [-1, 1]) {
      put('porta-calcio', x + s * (w / 2 - 0.7), z, s < 0 ? E : W);
      flat(x, 0.035, z + s * (d / 2 - 0.3), w - 1, 0.1, LINE);
      flat(x + s * (w / 2 - 0.5), 0.035, z, 0.1, d - 0.6, LINE);
    }
    flat(x, 0.035, z, 0.1, d - 0.6, LINE);
  }
}

const COURT_TREES: [number, number][] = [
  [-90, 68],
  [-84, 72],
  [-55, 76],
  [-36, 70],
  [-48, 62],
  [-72, 50],
  [-114, -73],
  [-102, -66],
  [-88, -64],
  [-134, -71],
  [-112, -59],
  [57, -51],
  [72, -51],
  [128, 151],
  [160, 152],
];

/** dove i tubi scavalcano una strada o lasciano passare la gente (metri lungo la linea) */
const PIPE_ARCHES = [
  ...roadNet.lines.flatMap((l, i) => {
    // prima e dopo l'incrocio si sta da una parte e dall'altra della strada
    const out: number[] = [];
    let was = 0;
    for (let s = 8; s < PIPES.len - 6; s += 0.5) {
      const q = PIPES.at(s);
      const n = l.nearest(q.x, q.z);
      if (n.d < 3 && was && was !== n.side && roadNet.roads[i]!.walk) out.push(s);
      was = n.side;
    }
    return out;
  }),
  PIPES.len - 18,
];
