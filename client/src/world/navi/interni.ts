import { PLACES, mulberry32, type PlaceId } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { addLight, movedContext, solid, type BuildContext } from '../context';

// Dentro il municipio (il piano terra), la chiesa e la baracca del mercato (Phil, 23 dicembre). Muri di fuori e
// pavimenti sono nei modelli (assets/catalog/navi/citta.ts), i mobili nuovi in blender/navi/interni.py; porte, custodi,
// gente e banchi del mercato in npc/places.ts; dove sta la roba in shared/src/places.ts, che conta sui piani d'appoggio
// messi qui. Coordinate del modello: davanti +x, y dal pavimento.

const E = 0,
  W = Math.PI,
  /** verso +z e verso −z, nel modello */
  S = -Math.PI / 2,
  N = Math.PI / 2;
const WALL: RGB = [0.78, 0.76, 0.66];
const DADO: RGB = [0.36, 0.48, 0.42];
const WOOD: RGB = [0.44, 0.29, 0.17];
const WOOD_L: RGB = [0.58, 0.42, 0.26];
const LINO: RGB = [0.5, 0.42, 0.32];
const NIGHT: RGB = [0.16, 0.2, 0.28];
const GOLD: RGB = [0.8, 0.62, 0.22];
const NEON: RGB = [0.95, 0.95, 0.85];

/** un mobile: nome, x, y dal pavimento, z, verso, altro */
type Piece = [string, number, number, number, number, AssetOpts?];

function inside(ctx: BuildContext, id: PlaceId, seed: number) {
  const p = PLACES[id];
  const m = movedContext(ctx, p.x, p.z, p.yaw, ctx.heightAt(p.x, p.z) + p.floor);
  let n = seed;
  return {
    ...m,
    put: (list: Piece[]) => {
      for (const [asset, x, y, z, yaw, o] of list)
        stampAsset(m.ctx, asset, x, y, z, yaw, { rnd: mulberry32(n++), ...o });
    },
    /** una scatola solida dai limiti */
    box: (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB) =>
      solid(m.ctx, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c),
    /** solo da vedere */
    look: (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB) =>
      m.ctx.clay.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c),
    /** un tavolo col piano a quota h */
    table(x: number, z: number, w: number, d: number, h: number, c = WOOD_L) {
      this.box(x - w / 2, x + w / 2, h - 0.05, h, z - d / 2, z + d / 2, c);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          this.box(
            x + sx * (w / 2 - 0.08) - 0.03,
            x + sx * (w / 2 - 0.08) + 0.03,
            0,
            h - 0.05,
            z + sz * (d / 2 - 0.08) - 0.03,
            z + sz * (d / 2 - 0.08) + 0.03,
            WOOD,
          );
    },
  };
}

export function buildInteriors(ctx: BuildContext) {
  municipio(ctx);
  chiesa(ctx);
  baracca(ctx);
}

/** l'atrio col custode; a destra di chi entra (−z) la sala del consiglio, a sinistra l'anagrafe e poi il sindaco */
function municipio(ctx: BuildContext) {
  const m = inside(ctx, 'municipio', 7100);
  const H = 3.6;
  const [X, Z] = [6.7, 17.7];
  // i pavimenti, l'intonaco verde a mezza altezza, i muri di mezzo con i vani delle porte
  m.ctx.decal.box(0, 0.006, 0, X * 2, 0.01, Z * 2, LINO);
  for (const s of [-1, 1]) {
    m.look(s > 0 ? X - 0.02 : -X, s > 0 ? X : -X + 0.02, 0, 1.2, s > 0 ? 1.3 : -Z, Z, DADO);
    if (s > 0) m.look(X - 0.02, X, 0, 1.2, -Z, -1.3, DADO);
    m.look(-X, X, 0, 1.2, s > 0 ? Z - 0.02 : -Z, s > 0 ? Z : -Z + 0.02, DADO);
  }
  const wall = (z: number, a: number, b: number) => {
    m.box(-X, a, 0, H, z - 0.1, z + 0.1, WALL);
    m.box(b, X, 0, H, z - 0.1, z + 0.1, WALL);
    m.box(a, b, 2.3, H, z - 0.1, z + 0.1, WALL);
    for (const [x0, x1] of [
      [-X, a],
      [b, X],
    ] as const)
      m.look(x0, x1, 0, 1.2, z - 0.115, z + 0.115, DADO);
    for (const x of [a, b]) m.look(x - 0.05, x + 0.05, 0, 2.35, z - 0.14, z + 0.14, WOOD);
    m.look(a - 0.05, b + 0.05, 2.28, 2.38, z - 0.14, z + 0.14, WOOD);
  };
  wall(-5.1, 4, 5.4);
  wall(5.1, 4, 5.4);
  wall(11.1, -5.1, -3.7);
  // l'atrio
  m.table(-3.9, 0, 0.7, 2.6, 0.75);
  m.box(-3.6, -3.52, 0, 0.75, -1.3, 1.3, WOOD);
  m.put([
    ['sedia', -4.7, 0, 0, E],
    ['ritratto-sindaco', -X, 2.3, 0, E],
    ['tappeto-corsia', 1.5, 0.01, 0, E],
    ['panca-banca', 1.2, 0, -4.6, S],
    ['panca-banca', 1.2, 0, 4.6, N],
    ['manifesti-banca', -2.2, 1.35, 4.98, N],
    ['manifesti-banca', -2.2, 1.35, -4.98, S],
    ['orologio-banca', 3.3, 2.7, 4.98, N],
    ['palma-banca', -6, 0, -4.2, 0.6],
    ['palma-banca', -6, 0, 4.2, 2],
    ['porta-interna', -X, 0, 2.6, E],
    ['porta-interna', -X, 0, -2.6, E],
    ['lampadario-banca', 1.4, H, 0, 0],
    ['cestino', -3, 0, -4.7, S],
  ]);
  // l'anagrafe: il bancone, due tavoli, gli schedari
  m.box(0.9, 1.3, 0, 1.05, 6.6, 11, WOOD_L);
  m.box(0.8, 1.45, 1.05, 1.1, 6.6, 11, WOOD);
  for (const z of [7.6, 9.8]) m.look(1.05, 1.09, 1.1, 1.9, z - 0.7, z + 0.7, [0.5, 0.6, 0.62]);
  m.table(-1.9, 7.1, 0.8, 1.3, 0.75);
  m.table(-1.9, 8.9, 0.8, 1.3, 0.75);
  m.put([
    ['sedia', -2.75, 0, 7.1, E],
    ['sedia', -2.75, 0, 8.9, E],
    ...[6, 6.5, 7, 7.5, 8, 8.5].map((z): Piece => ['schedario', -6.08, 0, z, E]),
    ['scaffale-archivio', -0.7, 0, 10.98, N],
    ['finestra-banca', X, 0, 8, W],
    ['panca-banca', 6.3, 0, 9.9, W],
    ['calendario', -3, 0, 5.22, S],
    ['scatoloni', -5.9, 0, 9.7, E],
    ['plafoniera', 0, H, 8, 0],
  ]);
  // il sindaco
  m.put([
    ['tappeto', -1.2, 0.01, 14.3, E],
    ['scrivania-sindaco', -3.9, 0, 14.3, E],
    ['poltrona', -5.3, 0, 14.3, E],
    ['ritratto-sindaco', -X, 2.35, 14.3, E],
    ['libreria-direzione', 1.6, 0, Z, N],
    ['finestra-banca', X, 0, 14.4, W],
    ['poltrona', 0.4, 0, 13.3, W],
    ['poltrona', 0.4, 0, 15.3, W],
    ['palma-banca', 6, 0, 17, 1],
    ['mobile-bar', 4, 0, 11.22, S],
    ['lampadario-banca', -1.2, H, 14.3, 0],
  ]);
  // l'urto della cassaforte (la disegna npc/places.ts, chiusa o aperta)
  m.ctx.phys.still(-6.42, 0.31, 16.6, 0.23, 0.31, 0.26);
  // la sala del consiglio: il tavolo lungo, le sedie, il leggio, le bandiere
  m.table(-0.1, -11.4, 1.3, 6.4, 0.75, WOOD);
  const chairs: Piece[] = [];
  for (let i = 0; i < 5; i++)
    chairs.push(['sedia', -1.15, 0, -13.8 + i * 1.2, E], ['sedia', 0.95, 0, -13.8 + i * 1.2, W]);
  m.put([
    ...chairs,
    ['poltrona', -0.1, 0, -15.6, S],
    // le panche del pubblico, il tappeto
    ...[-7.2, -9.6, -12, -14.4].map((z): Piece => ['panca-banca', 4.6, 0, z, W]),
    ['tappeto-corsia', 2.6, 0.01, -8, S],
    ['tappeto-corsia', 2.6, 0.01, -12, S],
    ['manifesti-banca', -3.6, 1.35, -5.22, N],
    ['scaffale-archivio', -X, 0, -11.2, E],
    ['ritratto-sindaco', -0.1, 2.35, -Z, S],
    ['finestra-banca', X, 0, -8.5, W],
    ['finestra-banca', X, 0, -14, W],
    ['finestra-banca', -X, 0, -8.5, E],
    ['finestra-banca', -X, 0, -14, E],
    ['libreria-direzione', -3.6, 0, -Z, S],
    ['palma-banca', 6, 0, -17, 1],
    ['orologio-banca', -1, 2.7, -5.22, N],
    ['lampadario-banca', -0.1, H, -9.8, 0],
    ['lampadario-banca', -0.1, H, -13.2, 0],
  ]);
  for (const [x, z] of [
    [-1.6, -17.2],
    [1.4, -17.2],
    [-6.1, 13],
  ] as const) {
    // le aste col tricolore che pende
    m.look(x - 0.02, x + 0.02, 0, 2.5, z - 0.02, z + 0.02, GOLD);
    m.look(x - 0.16, x + 0.16, 0, 0.06, z - 0.16, z + 0.16, WOOD);
    (
      [
        [0.14, 0.26, 0.55],
        [0.85, 0.68, 0.18],
        [0.6, 0.12, 0.1],
      ] as RGB[]
    ).forEach((c, i) =>
      m.look(x + 0.02 + i * 0.1, x + 0.12 + i * 0.1, 1.2, 2.4, z - 0.02, z + 0.03, c),
    );
  }
  for (const [x, z, i] of [
    [1.4, 0, 3],
    [0, 8, 3],
    [-1.2, 14.3, 2.8],
    [-0.1, -11.5, 3.4],
  ] as const)
    addLight(m.ctx, x, H - 0.9, z, [1, 0.86, 0.62], i, 10);
  m.done();
}

/** la navata: il banco delle candele all'ingresso, i candelabri, il leggio, l'iconostasi e dietro l'altare */
function chiesa(ctx: BuildContext) {
  const m = inside(ctx, 'chiesa', 7300);
  m.put([
    ['iconostasi', -3.6, 0, 0, E],
    ['altare-chiesa', -5.35, 0, 0, E],
    ['candelabro-chiesa', -2.5, 0, 1.35, E],
    ['candelabro-chiesa', -2.5, 0, -0.75, E],
    ['leggio-chiesa', -0.9, 0, 0, E],
    ['banco-candele', 3.75, 0, -2.9, W],
    ['lampadario-banca', 0.6, 4.55, 0, 0, { scale: 1.3 }],
    ['tappeto-corsia', 2.4, 0.01, 0, E],
    ['sedia', -2.7, 0, 3.1, Math.atan2(0.25, 1)],
    ['panca-cucina', 1.4, 0, 3.55, N],
    ['candelabro-chiesa', 0.6, 0, -3.3, E],
    ['icona-parete', 1.6, 0, 3.9, N],
    ['icona-parete', -0.6, 0, 3.9, N],
    ['icona-parete', 2.4, 0, -3.9, S],
  ]);
  m.table(-1.6, -3.55, 1.5, 0.6, 0.75, WOOD);
  m.look(-2.37, -0.83, 0.751, 0.757, -3.86, -3.24, [0.86, 0.83, 0.74]);
  // le finestre strette, le stelle d'oro sul soffitto azzurro
  for (const s of [-1, 1])
    for (const x of [-5, -2.4, 0.4, 3]) {
      m.look(x - 0.4, x + 0.4, 1.7, 3.5, s * 3.9 - 0.03, s * 3.9 + 0.03, WOOD);
      m.look(x - 0.33, x + 0.33, 1.77, 3.43, s * 3.9 - 0.04, s * 3.9 + 0.04, NIGHT);
    }
  const r = mulberry32(7399);
  for (let i = 0; i < 46; i++) {
    const [x, z, d] = [-6.4 + r() * 11, -3.6 + r() * 7.2, 0.03 + r() * 0.05];
    m.ctx.clay.box(x, 4.57, z, d, 0.02, d, GOLD, [0, Math.PI / 4, 0]);
  }
  addLight(m.ctx, -2.2, 1.9, 0.3, [1, 0.68, 0.34], 3, 7);
  addLight(m.ctx, 0.6, 3.2, 0, [1, 0.78, 0.5], 3, 9);
  addLight(m.ctx, -5.6, 2.6, 0, [1, 0.62, 0.32], 1.8, 5);
  m.done();
}

/** la baracca dell'amministrazione del mercato: un tavolo, la sedia, il calendario, la lampadina; fuori la griglia */
function baracca(ctx: BuildContext) {
  const m = inside(ctx, 'mercato', 7500);
  m.table(-6.95, 9.75, 1.3, 0.8, 0.79);
  m.put([
    ['sedia', -6.9, 0, 9, S],
    ['calendario', -7.75, 0, 8.6, E],
    ['scatoloni', -5.1, 0, 9.9, W],
    ['sedia', -2.4, 0, 6, W],
    ['griglia-bidone', -3.4, 0, 6.85, W],
  ]);
  m.ctx.glow.box(-6.2, 2.3, 8.8, 0.09, 0.12, 0.09, NEON);
  addLight(m.ctx, -6.2, 2.1, 8.8, [1, 0.8, 0.5], 3, 4.5);
  addLight(m.ctx, -3.4, 1.5, 6.6, [1, 0.5, 0.2], 2.5, 5);
  m.done();
}
