import { mulberry32 } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { addLight, solid, type BuildContext } from '../context';

// L'ufficio NAVI (Davide, 19 dicembre): la sede di una squadra di videogiocatori, piena di impiegati con le cuffie, all'angolo fra la strada del ponte
// e la strada di mezzo, guarda la strada del ponte (−z). Tre piani, sempre aperto, sporco e in disordine:
//   - piano terra: l'ingresso con la reception e le coppe, a ovest la sala break, a est i server;
//   - primo piano: la sala grande, quattro file di postazioni da gioco con le luci colorate, i manifesti;
//   - secondo piano: gli uffici (direttore, contabilità, amministrazione), la sala riunioni, l'archivio.
// La scala a due rampe sta in fondo a est. I modelli sono in assets/catalog/navi/ufficio.ts.

/** il centro della pianta e le mezze misure (lungo x, lungo z) */
export const OFFICE = { x: 440, z: -30, hx: 16.5, hz: 9 };
/** altezza di un piano, spessore dei muri e dei solai */
const FH = 3;
const T = 0.3;
const SLAB = 0.2;
const FLOORS = 3;
/** la scala: le due rampe (A sale verso +z, B torna verso −z) e il pianerottolo, in coordinate dell'ufficio */
const STAIR = { x0: 10.6, mid0: 13.3, mid1: 13.7, x1: 16.2, z0: -1, z1: 1.64, land: 3.6 };
const STEPS = 8;
const RISE = FH / 2 / STEPS;
const RUN = (STAIR.z1 - STAIR.z0) / STEPS;

const PLASTER: RGB = [0.7, 0.68, 0.6];
const PLINTH: RGB = [0.34, 0.33, 0.31];
const INSIDE: RGB = [0.78, 0.76, 0.68];
const CONCRETE: RGB = [0.52, 0.5, 0.47];
const LINO: RGB = [0.55, 0.5, 0.4];
const CARPET: RGB = [0.22, 0.24, 0.29];
const GLASS: RGB = [0.1, 0.12, 0.15];
const RAIL: RGB = [0.3, 0.3, 0.32];
const NEON: RGB = [0.9, 0.95, 1];

const N = Math.PI / 2,
  S = -Math.PI / 2,
  E = 0,
  W = Math.PI;

export function buildOffice(ctx: BuildContext) {
  const X = (lx: number) => OFFICE.x + lx;
  const Z = (lz: number) => OFFICE.z + lz;
  const y0 = ctx.heightAt(OFFICE.x, OFFICE.z);
  const { hx, hz } = OFFICE;
  /** quota del pavimento del piano f */
  const level = (f: number) => y0 + 0.15 + f * FH;
  const ix0 = -hx + T,
    ix1 = hx - T,
    iz0 = -hz + T,
    iz1 = hz - T;
  /** un blocco solido dai limiti, in coordinate dell'ufficio */
  const block = (x0: number, x1: number, ya: number, yb: number, z0: number, z1: number, c: RGB) =>
    solid(ctx, X((x0 + x1) / 2), (ya + yb) / 2, Z((z0 + z1) / 2), x1 - x0, yb - ya, z1 - z0, c);
  let seed = 9100;
  const put = (id: string, lx: number, y: number, lz: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, X(lx), y, Z(lz), yaw, { rnd: mulberry32(seed++), ...o });

  // ---- il basamento e i solai (col buco della scala ai piani di sopra) ----
  block(-hx, hx, y0 - 0.3, level(0), -hz, hz, CONCRETE);
  for (let f = 1; f <= FLOORS; f++) {
    const top = level(f),
      bot = top - SLAB;
    if (f === FLOORS) {
      block(-hx, hx, bot, top, -hz, hz, CONCRETE);
      continue;
    }
    block(-hx, STAIR.x0, bot, top, -hz, hz, CONCRETE);
    block(STAIR.x0, hx, bot, top, -hz, STAIR.z0, CONCRETE);
    block(STAIR.x0, hx, bot, top, STAIR.land, hz, CONCRETE);
  }
  // i pavimenti: linoleum, la moquette blu nella sala da gioco
  for (let f = 0; f < FLOORS; f++) {
    const y = level(f) + 0.004;
    const col = f === 1 ? CARPET : LINO;
    ctx.decal.box(X((ix0 + STAIR.x0) / 2), y, Z(0), STAIR.x0 - ix0, 0.008, iz1 - iz0, col);
    for (const [a, b] of [
      [iz0, STAIR.z0],
      [STAIR.land, iz1],
    ] as const)
      ctx.decal.box(X((STAIR.x0 + ix1) / 2), y, Z((a + b) / 2), ix1 - STAIR.x0, 0.008, b - a, col);
  }

  // ---- i muri di fuori, a finestre: ogni 3 m un pilastro da 1,2 e una finestra da 1,8 ----
  const SILL = 0.9,
    HEAD = 2.3;
  /** una facciata: lungo x (z fisso) o lungo z (x fisso); `door` = centro della porta al piano terra */
  const facade = (axis: 'x' | 'z', at: number, half: number, door?: number) => {
    const n = Math.round((2 * half) / 3);
    for (let f = 0; f < FLOORS; f++) {
      const base = level(f) - (f ? SLAB : 0.15);
      const top = level(f + 1) - SLAB;
      for (let i = 0; i < n; i++) {
        const c = -half + 1.5 + i * 3;
        const seg = (a: number, b: number, ya: number, yb: number, col: RGB) =>
          axis === 'x'
            ? block(a, b, ya, yb, at - T / 2, at + T / 2, col)
            : block(at - T / 2, at + T / 2, ya, yb, a, b, col);
        seg(c - 1.5, c - 0.9, base, top, PLASTER);
        seg(c + 0.9, c + 1.5, base, top, PLASTER);
        const isDoor = f === 0 && door !== undefined && Math.abs(c - door) < 0.1;
        if (isDoor) {
          seg(c - 0.9, c + 0.9, level(0) + 2.5, top, PLASTER);
          continue;
        }
        seg(c - 0.9, c + 0.9, base, level(f) + SILL, PLASTER);
        seg(c - 0.9, c + 0.9, level(f) + HEAD, top, PLASTER);
        seg(c - 0.9, c + 0.9, level(f) + SILL, level(f) + HEAD, GLASS);
      }
    }
    // la fascia scura in basso e il marcapiano
    const band = (y: number, h: number, col: RGB) =>
      axis === 'x'
        ? ctx.decal.box(X(0), y, Z(at + Math.sign(at) * (T / 2 + 0.004)), 2 * half, h, 0.008, col)
        : ctx.decal.box(X(at + Math.sign(at) * (T / 2 + 0.004)), y, Z(0), 0.008, h, 2 * half, col);
    band(y0 + 0.35, 0.7, PLINTH);
  };
  facade('x', -hz, hx, 0);
  facade('x', hz, hx);
  facade('z', -hx, hz);
  facade('z', hx, hz);
  // il tetto: il parapetto
  const roof = level(FLOORS);
  for (const s of [-1, 1]) {
    block(-hx, hx, roof, roof + 0.9, s * hz - T / 2, s * hz + T / 2, PLASTER);
    block(s * hx - T / 2, s * hx + T / 2, roof, roof + 0.9, -hz, hz, PLASTER);
  }
  // la pensilina sopra la porta e il gradino
  ctx.clay.box(X(0), level(0) + 2.7, Z(-hz - 0.8), 3.4, 0.15, 1.6, CONCRETE);
  block(-1.4, 1.4, y0, level(0), -hz - 0.9, -hz, CONCRETE);

  // ---- l'insegna sul tetto, verso la strada del ponte; una più piccola verso la piazza ----
  put('insegna-ufficio-navi', 0, roof + 0.3, -hz - 0.2, N);
  for (const s of [-2.6, 2.6])
    block(s - 0.1, s + 0.1, roof, roof + 0.4, -hz + 0.05, -hz + 0.6, RAIL);
  put('insegna-ufficio-navi', -hx - 0.2, roof + 0.3, 0, W, { scale: 0.55 });

  // ---- la scala: due rampe per piano, il pianerottolo, il muretto in mezzo, le ringhiere ----
  for (let f = 0; f < FLOORS - 1; f++) {
    const L = level(f);
    for (let j = 0; j < STEPS; j++) {
      // rampa A, verso +z
      const za = STAIR.z0 + RUN * j;
      block(STAIR.x0, STAIR.mid0, L + RISE * j, L + RISE * (j + 1), za, za + RUN, CONCRETE);
      // rampa B, verso −z, dal pianerottolo al piano di sopra
      const zb = STAIR.z1 - RUN * (j + 1);
      block(
        STAIR.mid1,
        STAIR.x1,
        L + FH / 2 + RISE * j,
        L + FH / 2 + RISE * (j + 1),
        zb,
        zb + RUN,
        CONCRETE,
      );
    }
    block(STAIR.x0, STAIR.x1, L + FH / 2 - 0.15, L + FH / 2, STAIR.z1, STAIR.land, CONCRETE);
    block(STAIR.mid0, STAIR.mid1, L, L + FH - SLAB, STAIR.z0, STAIR.z1, INSIDE);
  }
  // sotto la rampa B del piano terra non si passa
  block(STAIR.mid0, STAIR.x1, level(0), level(1) - SLAB, STAIR.z0 - 0.15, STAIR.z0 - 0.05, INSIDE);
  // le ringhiere attorno al buco della scala, ai piani di sopra
  const rail = (x0: number, x1: number, z0: number, z1: number, y: number) => {
    block(x0, x1, y + 0.95, y + 1.0, z0, z1, RAIL);
    ctx.phys.box(X((x0 + x1) / 2), y + 0.5, Z((z0 + z1) / 2), (x1 - x0) / 2, 0.5, (z1 - z0) / 2);
    const len = Math.max(x1 - x0, z1 - z0);
    for (let t = 0; t <= len; t += 0.5) {
      const px = x1 - x0 > z1 - z0 ? x0 + t : (x0 + x1) / 2;
      const pz = x1 - x0 > z1 - z0 ? (z0 + z1) / 2 : z0 + t;
      ctx.clay.box(X(px), y + 0.48, Z(pz), 0.03, 0.95, 0.03, RAIL);
    }
  };
  for (let f = 1; f < FLOORS; f++) {
    const y = level(f);
    rail(STAIR.x0 - 0.05, STAIR.x0, STAIR.z0, STAIR.land, y);
    rail(STAIR.x0, ix1, STAIR.land, STAIR.land + 0.05, y);
    if (f === FLOORS - 1) rail(STAIR.x0, STAIR.mid1, STAIR.z0 - 0.05, STAIR.z0, y);
  }

  // ---- i tramezzi, con le porte (vani da 1 m) ----
  /** tramezzo lungo z a x fisso, da z0 a z1, con le porte centrate in `doors` */
  const wallZ = (f: number, x: number, z0: number, z1: number, doors: number[] = []) => {
    const ya = level(f),
      yb = level(f + 1) - SLAB;
    let a = z0;
    for (const d of [...doors].sort((p, q) => p - q)) {
      block(x - 0.06, x + 0.06, ya, yb, a, d - 0.5, INSIDE);
      block(x - 0.06, x + 0.06, ya + 2.1, yb, d - 0.5, d + 0.5, INSIDE);
      a = d + 0.5;
    }
    block(x - 0.06, x + 0.06, ya, yb, a, z1, INSIDE);
  };
  const wallX = (f: number, z: number, x0: number, x1: number, doors: number[] = []) => {
    const ya = level(f),
      yb = level(f + 1) - SLAB;
    let a = x0;
    for (const d of [...doors].sort((p, q) => p - q)) {
      block(a, d - 0.5, ya, yb, z - 0.06, z + 0.06, INSIDE);
      block(d - 0.5, d + 0.5, ya + 2.1, yb, z - 0.06, z + 0.06, INSIDE);
      a = d + 0.5;
    }
    block(a, x1, ya, yb, z - 0.06, z + 0.06, INSIDE);
  };

  // ---- le luci: i neon al soffitto, qualche lampadina colorata nella sala da gioco ----
  for (let f = 0; f < FLOORS; f++) {
    const ceil = level(f + 1) - SLAB;
    for (const lx of [-12, -4, 4])
      for (const lz of [-5, 4]) {
        put('neon', lx, ceil, lz, 0);
        ctx.glow.box(X(lx), ceil - 0.04, Z(lz), 1.2, 0.02, 0.12, NEON);
      }
    for (const lx of [-10, 2])
      addLight(ctx, X(lx), ceil - 0.4, Z(0), [0.85, 0.9, 1], f === 1 ? 0.7 : 1.1, 11);
  }
  addLight(ctx, X(13.4), level(1) + 1.5, Z(-4), [0.85, 0.9, 1], 0.9, 9);
  addLight(ctx, X(-13), level(1) + 1.2, Z(7), [1, 0.2, 0.8], 1.2, 7);
  addLight(ctx, X(5), level(1) + 1.2, Z(-7), [0.2, 0.8, 1], 1.2, 7);

  // ---- sporco fuori ----
  for (const [lx, lz, yaw, w] of [
    [-12, -hz - 0.16, N, 2.2],
    [7, -hz - 0.16, N, 1.8],
    [-hx - 0.16, -4, W, 2],
    [-hx - 0.16, 5, W, 1.6],
    [4, hz + 0.16, S, 2.4],
  ] as const)
    put('sporco-muro', lx, y0, lz, yaw, { variant: 'colature', n: w });
  put('sacco-spazzatura', 2.6, y0, -hz - 1.2, N);
  put('sacco-spazzatura', 3.3, y0, -hz - 0.9, N);
  put('cassonetto', 6, y0, -hz - 1.6, N);

  // ---- sporco dentro: muffa in basso, colature, l'intonaco caduto ----
  for (let f = 0; f < FLOORS; f++) {
    const y = level(f);
    for (const lx of [-14, -8, -2, 4])
      put('sporco-muro', lx, y, iz1 - 0.01, S, { variant: f % 2 ? 'colature' : 'muffa', n: 1.8 });
    for (const lx of [-11, -5, 7])
      put('sporco-muro', lx, y, iz0 + 0.01, N, { variant: 'muffa', n: 1.4 });
    for (const lz of [-6, 3])
      put('sporco-muro', ix0 + 0.01, y, lz, E, { variant: 'colature', n: 1.6 });
    put('intonaco-scrostato', ix0 + 0.01, y, -1 + f * 2, E);
    put('intonaco-scrostato', 1 - f * 4, y, iz1 - 0.01, S);
  }

  groundFloor(level(0), put, wallZ, wallX, ix0, iz0, iz1);
  gamingFloor(level(1), put, ix0, iz1);
  adminFloor(level(2), put, wallZ, wallX, ix0, iz0, iz1);
}

type Put = (id: string, lx: number, y: number, lz: number, yaw?: number, o?: AssetOpts) => void;
type WallZ = (f: number, x: number, z0: number, z1: number, doors?: number[]) => void;
type WallX = (f: number, z: number, x0: number, x1: number, doors?: number[]) => void;

/** sporco per terra e per i muri di un piano: chiazze, cartacce, lattine */
function mess(put: Put, y: number, spots: [number, number][]) {
  spots.forEach(([x, z], i) => {
    put('lattine-sparse', x, y, z, 0, { n: 0.7 + (i % 3) * 0.3 });
    if (i % 2) put('sporco-pavimento', x + 0.8, y, z - 0.6, 0, { variant: 'chiazze', n: 0.9 });
    else put('sporco-pavimento', x - 0.5, y, z + 0.5, 0, { variant: 'cartacce', n: 0.8 });
  });
}

/** piano terra: ingresso e reception, sala break a ovest, i server a est */
function groundFloor(
  y: number,
  put: Put,
  wallZ: WallZ,
  wallX: WallX,
  ix0: number,
  iz0: number,
  iz1: number,
) {
  // la sala break, dietro un tramezzo a x = −6 con due porte
  wallZ(0, -6, iz0, iz1, [-5, 4]);
  put('bancone-break', ix0 + 0.02, y, -2.5, E);
  put('frigo', ix0 + 0.35, y, 0.4, E);
  put('distributore-bibite', ix0 + 0.82, y, 2.4, E);
  put('divano-sfondato', -8.6, y, 6.8, S, { colors: { stoffa: [0.3, 0.2, 0.35] } });
  put('tavolino', -8.6, y, 5.2, 0);
  put('cartoni-pizza', -8.5, y + 0.45, 5.2, 0.3, { variant: 'aperto' });
  put('tavolo-pranzo', -11, y, -5, 0);
  for (const [dx, dz, yaw] of [
    [-0.9, 0, E],
    [0.9, 0, W],
    [0, -0.8, S],
  ] as const)
    put('sedia', -11 + dx, y, -5 + dz, yaw);
  put('cartoni-pizza', -12.5, y, 7.8, 0.2);
  put('cartoni-pizza', -11.8, y, 8, -0.3);
  put('sacco-spazzatura', -15.4, y, 7.9, 0);
  put('sacco-spazzatura', -14.7, y, 8.1, 0.6);
  put('cestino', -7, y, -7.8, 0);
  put('manifesto-tattico', -6.07, y + 1.6, 1.5, W, { variant: 'classifica' });
  put('manifesto-tattico', ix0 + 0.01, y + 1.6, 5.5, E, { variant: 'squadra' });
  // reception: il bancone davanti a chi entra, le coppe dietro, il divanetto per chi aspetta
  put('scrivania-ufficio', 0.8, y, -3.6, W);
  put('sedia-gaming', 1.4, y, -3.6, W);
  put('impiegato-navi', 1.4, y, -3.6, N);
  put('mensola-coppe', 0, y + 1.5, iz1 - 0.01, S);
  put('mensola-coppe', 3, y + 1.9, iz1 - 0.01, S);
  put('manifesto-tattico', -3, y + 1.6, iz1 - 0.01, S, { variant: 'mirino' });
  put('divano-sfondato', -4.6, y, -6.5, E, { colors: { stoffa: [0.15, 0.2, 0.35] } });
  put('pianta', -4.8, y, -8.1, 0);
  put('striscia-rgb', 0, y + 2.6, iz1 - 0.03, S, { n: 10 });
  // i server, dietro un tramezzo, a est (prima della scala)
  wallX(0, 4, 4.5, 16.2, [6]);
  wallZ(0, 4.5, 4, iz1);
  for (const lx of [6.2, 7.6, 9]) put('armadio-server', lx, y, iz1 - 0.02, S);
  put('groviglio-cavi', 7.5, y, 6.5, N, { n: 3 });
  put('scatoloni', 5.6, y, 5, 0);
  put('scatoloni', 9.6, y, 5, 0.4);
  // scatoloni di monitor ancora da aprire accanto alla scala
  put('scatoloni', 9.4, y, -7.6, 0.2);
  put('scatoloni', 8.4, y, -7.9, -0.3);
  mess(put, y, [
    [-9, 1.5],
    [-13.5, 3],
    [-2, 2],
    [2.6, -6.4],
  ]);
}

/** primo piano: la sala grande con le postazioni da gioco */
function gamingFloor(y: number, put: Put, ix0: number, iz1: number) {
  // quattro file da dieci: due lungo le finestre (gli schermi verso il muro), due schiena contro schiena in mezzo
  const rows: [number, number, number][] = [
    // z del bordo di chi siede, yaw della scrivania, z della sedia
    [-5.4, S, -4.9],
    [-0.7, N, -1.2],
    [0.8, S, 1.3],
    [6, N, 5.5],
  ];
  for (const [rz, yaw, cz] of rows)
    for (let i = 0; i < 10; i++) {
      const x = -14 + i * 2.35;
      put('postazione-gaming', x, y, rz, yaw);
      // la sedia guarda gli schermi; qualcuna storta, spinta indietro
      const turn = ((i * 7 + rz * 3) % 5) * 0.12 - 0.24;
      put(
        'sedia-gaming',
        x,
        y,
        cz + (i % 3 === 1 ? Math.sign(cz - rz) * 0.4 : 0),
        yaw + Math.PI + turn,
        {
          colors: { fascia: i % 2 ? [0.95, 0.45, 0.1] : [0.15, 0.6, 0.9] },
        },
      );
      // gli impiegati con le cuffie, sulle sedie al loro posto (quelle spinte indietro sono vuote)
      if (i % 3 !== 1) put('impiegato-navi', x, y, cz, yaw + Math.PI / 2 + turn);
    }
  for (const [rz] of rows) put('groviglio-cavi', -3, y, rz + (rz < 0 ? -0.4 : 0.4), N, { n: 20 });
  // la lavagna della tattica, i manifesti, le luci lungo i muri
  put('lavagna-tattica', ix0 + 0.6, y, -2.5, E);
  put('lavagna-tattica', 9.8, y, 3, W);
  const posters = ['mirino', 'bomba', 'squadra', 'pianta', 'classifica'];
  for (let i = 0; i < 8; i++)
    put('manifesto-tattico', -14 + i * 3, y + 1.7, iz1 - 0.01, S, {
      variant: posters[i % posters.length],
    });
  [-6, 0, 5.5].forEach((lz, i) =>
    put('manifesto-tattico', ix0 + 0.01, y + 1.7, lz, E, {
      variant: posters[(i + 3) % posters.length],
    }),
  );
  put('striscia-rgb', -3, y + 2.7, iz1 - 0.03, S, { n: 26 });
  put('striscia-rgb', ix0 + 0.03, y + 2.7, 0, E, { n: 17 });
  // pizza, lattine, scatoloni, un divano per chi dorme qui
  put('divano-sfondato', -15.4, y, 3.2, E, { colors: { stoffa: [0.4, 0.15, 0.15] } });
  put('cartoni-pizza', 9.8, y, -7.8, 0.3);
  put('cartoni-pizza', -5.2, y + 0.74, -6.1, 0.2, { variant: 'aperto' });
  put('cartoni-pizza', 4.2, y + 0.74, 6.3, -0.4);
  put('scatoloni', 9.6, y, 7.6, 0.1);
  put('scatoloni', 8.6, y, 7.9, -0.2);
  put('sacco-spazzatura', -15.5, y, -8, 0);
  put('cestino', 9.9, y, -4, 0);
  mess(put, y, [
    [-12, -3],
    [-6, -3],
    [0, -3],
    [6, -3],
    [-9, 3.4],
    [-2, 3.4],
    [5, 3.4],
    [-13, 7.6],
  ]);
}

/** secondo piano: corridoio in mezzo, uffici a nord, sala riunioni e archivio a sud */
function adminFloor(
  y: number,
  put: Put,
  wallZ: WallZ,
  wallX: WallX,
  ix0: number,
  iz0: number,
  iz1: number,
) {
  // il corridoio da z −1 a 1; a nord gli uffici fino a x = 8, poi l'arrivo della scala
  wallX(2, -1, ix0, 8, [-13, -7, -1, 5]);
  wallX(2, 1, ix0, 10.6, [-11, -2, 6]);
  for (const x of [-10, -4, 2]) wallZ(2, x, iz0, -1);
  wallZ(2, 8, iz0, -1);
  for (const x of [-6, 2]) wallZ(2, x, 1, iz1);
  // il direttore: la scrivania, la cassaforte, lo schedario, le coppe
  put('scrivania-ufficio', -13, y, -5.6, S);
  put('sedia-gaming', -13, y, -4.9, S, { colors: { fascia: [0.8, 0.65, 0.2] } });
  put('impiegato-navi', -13, y, -4.9, W);
  put('cassaforte', ix0 + 0.4, y, -7.6, E);
  put('schedario', -10.5, y, -7.6, W);
  put('mensola-coppe', -13, y + 1.6, iz0 + 0.01, N);
  put('manifesto-tattico', ix0 + 0.01, y + 1.6, -3, E, { variant: 'classifica' });
  // la contabilità: due scrivanie e gli schedari
  put('scrivania-ufficio', -8.6, y, -6.4, E);
  put('scrivania-ufficio', -5.4, y, -6.4, W);
  // chi siede alle scrivanie dell'amministrazione: la sedia guarda la scrivania, la persona è girata come la sedia
  for (const [x, z, yaw] of [
    [-7.9, -6.4, W],
    [-6.1, -6.4, E],
    [-1, -5.7, N],
  ] as const) {
    put('sedia-gaming', x, y, z, yaw, { colors: { fascia: [0.3, 0.3, 0.32] } });
    put('impiegato-navi', x, y, z, yaw - Math.PI / 2);
  }
  for (const z of [-2, -3]) put('schedario', -4.45, y, z, W);
  // l'amministrazione
  put('scrivania-ufficio', -1, y, -6.4, S);
  put('schedario', 1.55, y, -7.6, W);
  put('schedario', 1.55, y, -6.9, W);
  put('scatoloni', -3, y, -2, 0.3);
  // la stanza delle fotocopie e della roba, verso la scala
  put('scatoloni', 4, y, -7.5, 0);
  put('scatoloni', 5, y, -7.8, 0.5);
  put('armadio-server', 7.5, y, -5, W);
  // la sala riunioni: il tavolo, le sedie, la lavagna
  put('tavolo-pranzo', -11, y, 5, 0, { stretch: [1.6, 1, 1.4] });
  for (const [dx, dz, yaw] of [
    [-1.6, 0, E],
    [1.6, 0, W],
    [-0.6, -1.1, S],
    [0.6, -1.1, S],
    [-0.6, 1.1, N],
    [0.6, 1.1, N],
  ] as const) {
    put('sedia-gaming', -11 + dx, y, 5 + dz, yaw);
    put('impiegato-navi', -11 + dx, y, 5 + dz, yaw - Math.PI / 2);
  }
  put('lavagna-tattica', ix0 + 0.6, y, 5, E);
  put('cartoni-pizza', -10.6, y + 0.75, 5, 0.6, { variant: 'aperto' });
  put('manifesto-tattico', -8, y + 1.6, iz1 - 0.01, S, { variant: 'pianta' });
  // l'archivio
  for (let i = 0; i < 6; i++) put('schedario', -5.3 + i * 0.75, y, iz1 - 0.65, S);
  put('scatoloni', -1, y, 3, 0.2);
  put('scatoloni', -3, y, 2.6, -0.3);
  // la stanza in fondo: scrivania vuota, roba ammucchiata
  put('scrivania-ufficio', 5, y, 7.4, N);
  put('scatoloni', 8.5, y, 4.5, 0.1);
  mess(put, y, [
    [-12, -2.6],
    [-7, -3.4],
    [-2, -3.6],
    [-14, 0],
    [3, 0],
    [-9, 7.6],
    [0, 6],
  ]);
}
