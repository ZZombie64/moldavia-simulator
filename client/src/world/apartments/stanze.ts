import { CITY_SEED, hashSeed, mulberry32, type RoomKind } from '@game/shared';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import {
  Skin,
  blur,
  cellHash,
  clamp,
  cuts,
  mix,
  onFloor,
  onWall,
  shade,
  smooth,
  type Hole,
} from '../grime';
import { THEMES } from './temi';
import type { Plan, Room } from './apartmentPlans';
import type { Taken } from './furnish';

// Le stanze vissute: ogni camera ha la sua carta da parati (a righe, a rombi, liscia coi teli che non combaciano), le
// cucine e i corridoi la vernice a olio fino a mezza parete, i bagni le piastrelle che mancano; per terra assi
// verniciate, linoleum a scacchi, cemento; soffitti gialli di fumo, con le crepe e le macchie d'acqua di quelli di sopra.
// Ogni casa ha numeri suoi (`/usura`): non tocca quelli che decidono piante, mobili e colori.

/** una parete vista da dentro: corre lungo `axis` alla coordinata `at`, e guarda verso `n` */
interface Surface {
  axis: 'u' | 'v';
  at: number;
  n: 1 | -1;
  a: number;
  b: number;
  holes: Hole[];
  /** dà fuori o sulla scala: lì viene l'umido */
  outer: boolean;
}

export interface RoomsFrame {
  id: string;
  plan: Plan;
  /** da coordinate della casa a coordinate del mondo */
  X(u: number): number;
  Z(v: number): number;
  y: number;
  side: -1 | 1;
  /** l'interno: da u0 a u1, da v0 a v1, alto `ceil` */
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  ceil: number;
  /** buchi nei muri di fuori: la porta di casa (in v) e la portafinestra del balcone (in u) */
  door: Hole;
  balcony: Hole | null;
  /** mezzo spessore dei tramezzi e misure delle porte interne */
  half: number;
  gap: number;
  gapH: number;
}

type Paper = readonly [base: RGB, second: RGB, border: RGB];
/** carte da parati di vent'anni fa, sbiadite: fondo, disegno, bordura sotto il soffitto */
const PAPERS: readonly Paper[] = [
  [
    [0.62, 0.53, 0.35],
    [0.5, 0.39, 0.23],
    [0.42, 0.27, 0.16],
  ],
  [
    [0.5, 0.55, 0.43],
    [0.38, 0.45, 0.34],
    [0.52, 0.44, 0.24],
  ],
  [
    [0.62, 0.47, 0.4],
    [0.5, 0.34, 0.29],
    [0.42, 0.24, 0.2],
  ],
  [
    [0.47, 0.51, 0.57],
    [0.36, 0.4, 0.49],
    [0.56, 0.5, 0.36],
  ],
  [
    [0.67, 0.6, 0.46],
    [0.57, 0.45, 0.3],
    [0.45, 0.35, 0.22],
  ],
  [
    [0.55, 0.4, 0.26],
    [0.66, 0.52, 0.33],
    [0.32, 0.2, 0.13],
  ],
  [
    [0.6, 0.56, 0.5],
    [0.52, 0.4, 0.38],
    [0.4, 0.42, 0.34],
  ],
];
/** vernice a olio di cucine e corridoi: quella che si trovava in cantiere */
const OIL: readonly RGB[] = [
  [0.33, 0.45, 0.42],
  [0.36, 0.46, 0.34],
  [0.56, 0.45, 0.27],
  [0.37, 0.44, 0.54],
  [0.5, 0.33, 0.26],
];
const TILES: readonly (readonly [RGB, RGB])[] = [
  [
    [0.62, 0.66, 0.66],
    [0.5, 0.58, 0.6],
  ],
  [
    [0.66, 0.63, 0.55],
    [0.58, 0.52, 0.42],
  ],
  [
    [0.48, 0.58, 0.53],
    [0.6, 0.64, 0.58],
  ],
];
const BOARDS: readonly RGB[] = [
  [0.4, 0.21, 0.13],
  [0.46, 0.29, 0.16],
  [0.36, 0.25, 0.17],
];
/** linoleum a scacchi: due toni vicini, mai lucidi */
const LINO: readonly (readonly [RGB, RGB])[] = [
  [
    [0.46, 0.35, 0.23],
    [0.35, 0.25, 0.17],
  ],
  [
    [0.42, 0.43, 0.37],
    [0.31, 0.33, 0.29],
  ],
  [
    [0.5, 0.42, 0.31],
    [0.42, 0.24, 0.18],
  ],
];
const LIME: RGB = [0.7, 0.66, 0.55];
const SMOKE: RGB = [0.52, 0.42, 0.24];
const PLASTER: RGB = [0.5, 0.46, 0.38];
const NEWSPAPER: RGB = [0.6, 0.57, 0.47];
const MOULD: RGB = [0.19, 0.2, 0.15];
const RUSTY: RGB = [0.42, 0.29, 0.15];
const SKIRT: RGB = [0.26, 0.16, 0.1];
const GREASE: RGB = [0.33, 0.25, 0.14];
const CEMENT: RGB = [0.4, 0.38, 0.35];
const WORN: RGB = [0.5, 0.44, 0.35];

/** di quanto il pavimento e il soffitto stanno staccati dal solaio, e le macchie dalla parete */
const FLOOR_Y = 0.02,
  SPOT = 0.003;

interface Look {
  finish: 'righe' | 'rombi' | 'teli' | 'vernice' | 'piastrelle' | 'grezzo';
  paper: Paper;
  oil: RGB;
  tiles: readonly [RGB, RGB];
  /** fin dove arrivano vernice e piastrelle */
  line: number;
  floor: 'assi' | 'linoleum' | 'piastrelle' | 'cemento';
  under: readonly [RGB, RGB];
  seed: number;
}

export interface Rooms {
  /** le macchie: dopo i mobili, perché quelle di cucina stanno dietro ai fornelli */
  stains(taken: readonly Taken[]): void;
}

/** pareti, pavimenti e soffitti di una casa: fogli al posto delle scatole a tinta unita, sugli stessi piani */
export function finishRooms(ctx: BuildContext, f: RoomsFrame): Rooms {
  const rnd = mulberry32(hashSeed(CITY_SEED, f.id + '/usura'));
  rnd();
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!;
  const { plan, ceil } = f;
  /** quanto è malandata la casa */
  const poor = 0.35 + rnd() * 0.65;

  const looks = new Map<Room, Look>();
  let last: Paper | null = null;
  plan.rooms.forEach((r, i) => {
    // due stanze di fila non hanno mai la stessa carta
    let paper = pick(PAPERS);
    if (paper === last) paper = PAPERS[(PAPERS.indexOf(paper) + 3) % PAPERS.length]!;
    last = paper;
    const k = rnd();
    const [q, seed] = [rnd(), Math.floor(rnd() * 1e6) + i];
    const papered = k < 0.4 ? 'righe' : k < 0.7 ? 'rombi' : 'teli';
    const by: Record<RoomKind, [Look['finish'], Look['floor']]> = {
      soggiorno: [papered, 'assi'],
      camera: [papered, 'assi'],
      cameretta: [papered, q < 0.5 ? 'assi' : 'linoleum'],
      studio: [papered, 'assi'],
      corridoio: [q < 0.55 ? 'vernice' : 'teli', 'linoleum'],
      cucina: ['vernice', 'linoleum'],
      bagno: ['piastrelle', 'piastrelle'],
      officina: [q < 0.5 ? 'vernice' : 'grezzo', 'cemento'],
    };
    const own = r.theme && THEMES[r.theme].look;
    const [finish, floor] = own ? [own.finish, own.floor] : by[r.kind];
    const oil = own?.oil ?? pick(OIL);
    const tiles = pick(TILES);
    const board = pick(BOARDS);
    looks.set(r, {
      finish,
      paper,
      oil,
      tiles,
      line: own?.line ?? (finish === 'piastrelle' ? 1.62 : 1.3 + Math.round(q * 3) * 0.08),
      floor,
      under: floor === 'assi' ? [board, board] : floor === 'linoleum' ? pick(LINO) : tiles,
      seed,
    });
  });
  const roomAt = (u: number, v: number) => {
    let best = plan.rooms[0]!;
    let d = Infinity;
    for (const r of plan.rooms) {
      const e = Math.hypot(Math.max(r.u0 - u, 0, u - r.u1), Math.max(r.v0 - v, 0, v - r.v1));
      if (e < d) [best, d] = [r, e];
    }
    return best;
  };

  // ---- le pareti ----
  const walls: Surface[] = [];
  const wall = (
    axis: 'u' | 'v',
    at: number,
    n: 1 | -1,
    a: number,
    b: number,
    holes: Hole[] = [],
    outer = false,
  ) => walls.push({ axis, at, n, a, b, holes, outer });
  const solids = (plan.solids ?? []).map((s) => s.box);
  const [in0, in1, inA, inB] = [f.u0 + 0.02, f.u1 - 0.02, f.v0 + 0.02, f.v1 - 0.02];
  wall('v', in1, -1, f.v0, f.v1, [], true);
  wall('v', in0, 1, f.v0, f.v1, [f.door]);
  wall('u', inA, 1, f.u0, f.u1, [], true);
  wall('u', inB, -1, f.u0, f.u1, f.balcony ? [f.balcony] : [], true);
  for (const w of plan.walls) {
    const [lo, hi] = w.axis === 'u' ? [f.u0, f.u1] : [f.v0, f.v1];
    const holes = (w.gaps ?? []).map((g): Hole => [g - f.gap / 2, g + f.gap / 2, -1, f.gapH]);
    for (const n of [-1, 1] as const)
      wall(w.axis, w.at + n * f.half, n, Math.max(w.a, lo), Math.min(w.b, hi), holes);
  }
  for (const [a, b, c, d] of solids) {
    if (a > f.u0 + 0.1) wall('v', a, -1, c, d);
    if (b < f.u1 - 0.1) wall('v', b, 1, c, d);
    if (c > f.v0 + 0.1) wall('u', c, -1, a, b);
    if (d < f.v1 - 0.1) wall('u', d, 1, a, b);
  }
  const place = (s: Surface) =>
    s.axis === 'u'
      ? onWall([f.X(0), f.y, f.Z(s.at)], [f.side, 0], [0, s.n])
      : onWall([f.X(s.at), f.y, f.Z(0)], [0, 1], [f.side * s.n, 0]);
  /** il punto della stanza davanti alla parete, a `t` metri dal suo zero */
  const before = (s: Surface, t: number, d = 0.12) =>
    s.axis === 'u' ? ([t, s.at + s.n * d] as const) : ([s.at + s.n * d, t] as const);
  const buried = (u: number, v: number) =>
    solids.some(([a, b, c, d]) => u > a && u < b && v > c && v < d);

  const sheets = walls.map((s, i) => ({ s, skin: new Skin(ctx.clay, place(s)), seed: 17 * i + 3 }));
  for (const { s, skin, seed } of sheets) {
    // la parete cambia faccia dove cambia stanza
    const ends = plan.rooms.flatMap((r) => (s.axis === 'u' ? [r.u0, r.u1] : [r.v0, r.v1]));
    const stops = cuts(s.a, s.b, 99, [
      ...new Set([...ends, ...s.holes.flatMap((h) => [h[0], h[1]])]),
    ]);
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = [stops[i - 1]!, stops[i]!];
      if (b - a < 0.02) continue;
      const mid = before(s, (a + b) / 2);
      if (buried(...mid)) continue;
      const look = looks.get(roomAt(...mid))!;
      const { finish } = look;
      const step =
        finish === 'righe' ? 0.27 : finish === 'piastrelle' ? 0.3 : finish === 'rombi' ? 0.6 : 0.53;
      const rows =
        finish === 'piastrelle'
          ? [...cuts(FLOOR_Y, look.line, 0.27), 2.05, ceil - 0.02]
          : finish === 'vernice' || finish === 'grezzo'
            ? [FLOOR_Y, 0.11, 0.6, look.line, look.line + 0.05, 1.95, 2.3, ceil - 0.02]
            : [FLOOR_Y, 0.11, 0.5, 1.2, 1.9, 2.36, ceil - 0.02];
      const tone = wallTone(look, s.outer, seed, poor, ceil, s.holes);
      skin.sheet(
        cuts(a, b, step),
        cuts(rows[0]!, rows.at(-1)!, 9, rows.concat(f.gapH)),
        0,
        tone,
        s.holes,
      );
    }
    skin.done();
  }

  // ---- per terra ----
  for (const r of plan.rooms) {
    const look = looks.get(r)!;
    const skin = new Skin(ctx.clay, onFloor(f.X(0), f.y + FLOOR_Y, f.Z(0)));
    // qui u è +x del mondo: nelle case a sinistra della scala si specchia
    const [a, b] = f.side > 0 ? [r.u0, r.u1] : [-r.u1, -r.u0];
    layFloor(skin, look, a, b, r.v0, r.v1, poor);
    skin.done();
  }

  // ---- il soffitto ----
  const top = new Skin(ctx.clay, onFloor(f.X(0), f.y + ceil - 0.02, f.Z(0), -1));
  const [ca, cb] = f.side > 0 ? [f.u0, f.u1] : [-f.u1, -f.u0];
  const cs = Math.floor(rnd() * 1e6);
  /** dove perde il bagno di quelli di sopra */
  const leaks = Array.from(
    { length: rnd() < 0.35 + poor * 0.4 ? (rnd() < 0.3 ? 2 : 1) : 0 },
    () => {
      const u = rnd() < 0.5 ? f.u1 - 0.3 - rnd() * 0.7 : f.u0 + 1 + rnd() * 4.5;
      const v = f.v0 + 0.6 + rnd() * (f.v1 - f.v0 - 1.2);
      return { u, v, r: 0.45 + rnd() * 0.5 };
    },
  ).filter((l) => !buried(l.u, l.v));
  const plafond = (u: number, v: number): RGB => {
    const kind = roomAt(u * f.side, v).kind;
    const c = shade(LIME, 0.9 + 0.2 * blur(u / 1.7, v / 1.7, cs));
    // il fumo: di più in cucina, e a chiazze
    return mix(
      c,
      SMOKE,
      (kind === 'cucina' ? 0.42 : 0.16) + 0.4 * smooth(blur(u / 2.6, v / 2.6, cs + 1) * 1.6 - 0.6),
    );
  };
  top.sheet(cuts(ca, cb, 1.05), cuts(f.v0, f.v1, 1.05), 0, plafond);
  top.done();

  return { stains };

  function stains(taken: readonly Taken[]) {
    const up = new Skin(ctx.decal, onFloor(f.X(0), f.y + ceil - 0.02, f.Z(0), -1));
    // i giunti fra le lastre del solaio: una riga scura che attraversa la casa, qua e là aperta
    for (const v of [-2.9 + rnd() * 0.3, 2.7 + rnd() * 0.3])
      up.ribbon(
        cuts(ca, cb, 0.55).map((u): [number, number] => [u, v + (rnd() - 0.5) * 0.03]),
        () => 0.012 + rnd() * 0.028,
        SPOT,
        (u, w) => shade(plafond(u, w), 0.5),
      );
    for (const l of leaks) {
      const [u, v] = [l.u * f.side, l.v];
      // l'acqua si asciuga verso il bordo: in mezzo chiaro, attorno l'anello bruno
      const ring = (p: number, q: number) => mix(plafond(p, q), RUSTY, 0.72);
      const heart = (p: number, q: number) => mix(plafond(p, q), RUSTY, 0.2);
      up.blob(u, v, l.r, l.r * 0.8, SPOT, heart, ring, rnd, 11);
      up.blob(u + l.r * 0.2, v - l.r * 0.1, l.r * 0.55, l.r * 0.5, SPOT * 2.4, heart, ring, rnd, 9);
      up.crack(u, v, rnd() * 6.28, 0.9 + rnd() * 1.2, 0.03, SPOT * 3.6, shade(SMOKE, 0.4), rnd);
    }
    up.done();

    for (const { s, skin: base, seed } of sheets) {
      void base;
      const skin = new Skin(ctx.decal, place(s));
      const toneAt = (t: number) =>
        wallTone(looks.get(roomAt(...before(s, t)))!, s.outer, seed, poor, ceil, s.holes);
      const wallAt = (t: number, h: number) => toneAt(t)(t, h, t, h);
      const free = (t: number, half: number) =>
        t - half > s.a + 0.05 &&
        t + half < s.b - 0.05 &&
        !buried(...before(s, t)) &&
        !s.holes.some((h) => t + half > h[0] - 0.06 && t - half < h[1] + 0.06) &&
        // tutto davanti alla stessa stanza
        roomAt(...before(s, t - half)) === roomAt(...before(s, t + half));
      const spot = (half: number) => {
        for (let k = 0; k < 6; k++) {
          const t = s.a + half + rnd() * (s.b - s.a - 2 * half);
          if (free(t, half)) return t;
        }
        return null;
      };

      // l'acqua del soffitto scende sul muro vicino
      for (const l of leaks) {
        const [d, t] = s.axis === 'u' ? [(l.v - s.at) * s.n, l.u] : [(l.u - s.at) * s.n, l.v];
        if (d < 0 || d > l.r + 0.35 || t < s.a || t > s.b || !free(t, 0.2)) continue;
        for (let i = 0; i < 4; i++) {
          const at = t + (rnd() - 0.5) * l.r * 1.6;
          if (!free(at, 0.12)) continue;
          skin.drip(
            at,
            ceil - 0.02,
            0.2 + rnd() * 0.22,
            0.5 + rnd() * 1.3,
            SPOT * (1 + i * 0.4),
            RUSTY,
            wallAt,
          );
        }
      }

      // i rombi della carta: uno per casella, a file sfalsate
      const inside = plan.rooms.filter((r) => looks.get(r)!.finish === 'rombi');
      for (const r of inside) {
        const [lo, hi] = s.axis === 'u' ? [r.u0, r.u1] : [r.v0, r.v1];
        const [a, b] = [Math.max(lo, s.a), Math.min(hi, s.b)];
        const look = looks.get(r)!;
        if (b - a < 0.5 || roomAt(...before(s, (a + b) / 2)) !== r) continue;
        const n = Math.max(1, Math.round((b - a) / 0.5));
        for (let i = 0; i < n; i++)
          for (let j = 0; j < 4; j++) {
            const t = a + ((i + (j % 2 ? 0.75 : 0.25)) * (b - a)) / n;
            const h = 0.42 + j * 0.54;
            if (s.holes.some((o) => t > o[0] - 0.14 && t < o[1] + 0.14 && h < o[3] + 0.2)) continue;
            if (buried(...before(s, t))) continue;
            const faded = mix(look.paper[1], wallAt(t, h), 0.15 + 0.5 * cellHash(i, j, look.seed));
            const pts: [number, number][] = [
              [t - 0.085, h],
              [t, h - 0.15],
              [t + 0.085, h],
              [t, h + 0.15],
            ];
            skin.add(
              pts,
              SPOT * 0.6,
              pts.map(() => faded),
              [0, 1, 2, 0, 2, 3],
            );
          }
      }

      const len = s.b - s.a;
      const finish = (t: number) => looks.get(roomAt(...before(s, t)))!.finish;
      // dove stava appeso un quadro la carta è rimasta del suo colore
      if (len > 1.6 && rnd() < 0.45) {
        const t = spot(0.4);
        if (t !== null && finish(t) !== 'piastrelle') {
          const [w, h, m] = [0.2 + rnd() * 0.16, 0.18 + rnd() * 0.16, 1.55 + rnd() * 0.25];
          const dusty: (u: number, v: number) => RGB = (u, v) => shade(wallAt(u, v), 0.74);
          skin.rect(t - w - 0.03, t + w + 0.03, m - h - 0.03, m + h + 0.03, SPOT * 1.8, dusty);
          skin.rect(t - w, t + w, m - h, m + h, SPOT * 2.8, (u, v) => shade(wallAt(u, v), 1.22));
        }
      }
      // la carta che si stacca: sotto, il giornale o l'intonaco; il lembo pende col rovescio chiaro
      if (len > 1.2 && rnd() < 0.12 + poor * 0.4) {
        const t = spot(0.35);
        if (t !== null) {
          const high = rnd() < 0.6;
          const h = high ? 2.12 + rnd() * 0.2 : 0.35 + rnd() * 0.5;
          const papered = ['righe', 'rombi', 'teli'].includes(finish(t));
          const under = papered && rnd() < 0.6 ? NEWSPAPER : PLASTER;
          const [ru, rv] = [0.2 + rnd() * 0.2, 0.18 + rnd() * 0.18];
          const rim = (u: number, v: number) => shade(wallAt(u, v), 0.7);
          skin.blob(
            t,
            h,
            ru + 0.025,
            rv + 0.025,
            SPOT * 1.8,
            rim,
            rim,
            mulberry32(seed + 5),
            14,
            0.65,
          );
          skin.blob(
            t,
            h,
            ru,
            rv,
            SPOT * 3,
            under,
            shade(under, 0.86),
            mulberry32(seed + 5),
            14,
            0.65,
          );
          if (under === NEWSPAPER)
            // le righe del giornale incollato sotto
            for (let i = -2; i < 3; i++)
              skin.rect(
                t - ru * (0.5 - Math.abs(i) * 0.12),
                t + ru * (0.1 + rnd() * 0.3),
                h + i * rv * 0.26,
                h + i * rv * 0.26 + 0.014,
                SPOT * 4,
                shade(NEWSPAPER, 0.5),
              );
          if (papered && high) {
            // il lembo strappato: pende storto, attaccato da una parte sola
            const to = rnd() < 0.5 ? 1 : -1;
            const drop = 0.24 + rnd() * 0.22;
            skin.add(
              [
                [t - to * ru * 0.95, h - rv * 0.15],
                [t - to * ru * 0.2, h - rv * 0.75],
                [t - to * ru * 0.35, h - rv * 0.75 - drop],
                [t - to * ru * 0.95, h - rv * 0.5 - drop * 0.6],
              ],
              SPOT * 5,
              [1.15, 1.25, 0.95, 0.75].map((k) => shade(NEWSPAPER, k)),
              [0, 1, 2, 0, 2, 3],
            );
          }
        }
      }
      // le crepe partono dagli angoli delle porte
      for (const h of s.holes)
        if (h[3] > 1.9 && rnd() < 0.55 * poor + 0.2) {
          const left = rnd() < 0.5;
          const t = left ? h[0] - 0.02 : h[1] + 0.02;
          if (free(left ? t - 0.4 : t + 0.4, 0.3))
            skin.crack(
              t,
              h[3] + 0.02,
              left ? 2.2 : 0.95,
              0.55,
              0.026,
              SPOT * 2,
              (u, v) => shade(wallAt(u, v), 0.42),
              rnd,
            );
        }
      // la muffa negli angoli in alto dei muri di fuori
      if (s.outer)
        for (const t of [s.a + 0.3, s.b - 0.3])
          if (rnd() < 0.25 + poor * 0.45 && !buried(...before(s, t)))
            for (let i = 0; i < 3; i++)
              skin.blob(
                t + (rnd() - 0.5) * 0.3,
                2.3 - rnd() * 0.35,
                0.14 + rnd() * 0.14,
                0.12 + rnd() * 0.12,
                SPOT * (1.8 + i * 0.6),
                (u, v) => mix(wallAt(u, v), MOULD, 0.8),
                wallAt,
                rnd,
                7,
              );
      // dietro ai fornelli e sopra i divani: l'unto
      for (const q of taken) {
        if (!q.id || !(q.id in GREASY)) continue;
        const [c0, c1, back] =
          s.axis === 'u'
            ? [q.u0, q.u1, s.n > 0 ? q.v0 - s.at : s.at - q.v1]
            : [q.v0, q.v1, s.n > 0 ? q.u0 - s.at : s.at - q.u1];
        const t = (c0 + c1) / 2;
        if (Math.abs(back) > 0.22 || t < s.a || t > s.b || buried(...before(s, t))) continue;
        if (roomAt(...before(s, t, 0.3)) !== roomAt((q.u0 + q.u1) / 2, (q.v0 + q.v1) / 2)) continue;
        const [h, rv, k] = GREASY[q.id]!;
        const ru = Math.min(0.75, (c1 - c0) / 2 + 0.05);
        for (const [i, dt] of [-0.35, 0.3].entries())
          if (free(t + dt * ru, ru * 0.8))
            skin.blob(
              t + dt * ru,
              h + (rnd() - 0.5) * 0.1,
              ru * 0.85,
              rv,
              SPOT * (1.8 + i * 0.7),
              (u, v) => mix(wallAt(u, v), GREASE, k),
              wallAt,
              rnd,
              8,
            );
      }
      skin.done();
    }
  }
}

/** mobili che ungono il muro dietro: a che altezza, quanto in su, quanto scuro */
const GREASY: Record<string, readonly [h: number, up: number, k: number]> = {
  fornello: [1.2, 0.5, 0.7],
  'cucina-economica': [1.35, 0.7, 0.85],
  lavello: [1.1, 0.22, 0.4],
  divano: [0.98, 0.2, 0.42],
  'divano-letto': [0.98, 0.2, 0.42],
  'divano-sfondato': [0.95, 0.22, 0.55],
  letto: [0.95, 0.24, 0.35],
  'letto-singolo': [0.85, 0.22, 0.35],
  lavandino: [1.0, 0.2, 0.35],
};

/** il colore di una parete punto per punto, senza le macchie */
function wallTone(
  look: Look,
  outer: boolean,
  seed: number,
  poor: number,
  ceil: number,
  holes: readonly Hole[],
) {
  const { finish, paper, oil, tiles, line } = look;
  const s = look.seed + seed;
  return (t: number, h: number, ct: number, ch: number): RGB => {
    let c: RGB;
    if (ch < 0.11 && finish !== 'piastrelle' && finish !== 'grezzo')
      return shade(SKIRT, 0.85 + 0.4 * blur(t * 1.6, 0, s));
    if (finish === 'piastrelle') {
      const [i, j] = [Math.round(ct / 0.3), Math.floor(ch / 0.27)];
      const q = cellHash(i, j, s);
      // le piastrelle cadute: resta la malta
      if (ch < line)
        c = q < 0.03 + poor * 0.07 ? PLASTER : shade(tiles[(i + j) & 1]!, 0.84 + 0.3 * q);
      else c = LIME;
    } else if (finish === 'vernice') {
      // la riga scura fra vernice e calce, tirata a mano
      c = ch < line ? oil : ch < line + 0.05 ? shade(oil, 0.55) : LIME;
      if (ch < line)
        c = mix(c, PLASTER, 0.75 * smooth((blur(t * 1.5, h * 1.9, s + 2) - 0.72) * 6) * poor);
    } else if (finish === 'grezzo') {
      c = shade(PLASTER, 0.85 + 0.35 * blur(t * 0.9, h * 0.9, s));
    } else if (ch > 2.36) {
      c = paper[2];
    } else if (finish === 'righe') {
      c = Math.round(ct / 0.27) & 1 ? paper[1] : paper[0];
    } else {
      // i teli non vengono mai dello stesso colore
      c = shade(paper[0], 0.9 + 0.2 * cellHash(Math.floor(ct / 0.53), 1, s));
    }
    c = shade(c, 0.86 + 0.28 * blur(t * 0.8, h * 0.8, s + 1));
    // il fumo sale: in alto è più giallo; in basso i calci e lo straccio
    c = mix(c, SMOKE, 0.34 * smooth((h - 1.5) / (ceil - 1.5)));
    if (h < 0.6) c = shade(c, 0.8 + (0.2 * h) / 0.6);
    // le mani attorno alle porte
    for (const o of holes) {
      const d = Math.max(o[0] - t, 0, t - o[1]);
      if (d < 0.35 && h > 0.5 && h < 1.7) c = mix(c, GREASE, 0.4 * (1 - d / 0.35));
    }
    // l'umido risale nei muri di fuori
    if (outer)
      c = mix(c, MOULD, 0.5 * poor * clamp(1 - h / (0.35 + 1.1 * blur(t * 0.7, 3, s + 4))));
    return c;
  };
}

function layFloor(
  skin: Skin,
  look: Look,
  a: number,
  b: number,
  c: number,
  d: number,
  poor: number,
) {
  const { floor, under, seed } = look;
  const [mu, mv] = [(a + b) / 2, (c + d) / 2];
  /** consumato in mezzo, dove si passa; annerito lungo i muri */
  const use = (u: number, v: number, col: RGB): RGB => {
    const edge = Math.min(u - a, b - u, v - c, d - v);
    const w = smooth(blur(u * 0.8, v * 0.8, seed + 3) * 1.7 - 0.6) * clamp(edge / 0.7);
    return shade(
      mix(col, floor === 'assi' ? WORN : shade(CEMENT, 0.9), 0.5 * poor * w),
      0.74 + 0.26 * clamp(edge / 0.35),
    );
  };
  if (floor === 'assi') {
    // assi lunghe nel verso della stanza, con la fessura in mezzo (sotto c'è il nero)
    const along = d - c > b - a;
    const [p0, p1, q0, q1] = along ? [a, b, c, d] : [c, d, a, b];
    const n = Math.max(2, Math.round((p1 - p0) / 0.25));
    const w = (p1 - p0) / n;
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [p0 + i * w + 0.007, p0 + (i + 1) * w - 0.007];
      const shift = 0.35 + cellHash(i, 0, seed) * 1.3;
      const stops = [q0];
      for (let q = q0 + shift; q < q1 - 0.35; q += 1.7) stops.push(q);
      stops.push(q1);
      for (let j = 1; j < stops.length; j++) {
        const col = shade(under[0], 0.74 + 0.5 * cellHash(i, j, seed));
        const [y0, y1] = [stops[j - 1]! + 0.008, stops[j]! - 0.008];
        const tone = (u: number, v: number) => use(u, v, col);
        const mid = cuts(y0, y1, 1);
        if (along) skin.sheet([x0, x1], mid, 0, tone);
        else skin.sheet(mid, [x0, x1], 0, tone);
      }
    }
    return;
  }
  const step = floor === 'linoleum' ? 0.46 : floor === 'piastrelle' ? 0.32 : 0.9;
  skin.sheet(cuts(a, b, step), cuts(c, d, step), 0, (u, v, cu, cv) => {
    if (floor === 'cemento') {
      const oil = smooth((blur(u * 1.1, v * 1.1, seed + 9) - 0.6) * 5);
      return mix(
        shade(CEMENT, 0.8 + 0.35 * blur(u * 0.7, v * 0.7, seed)),
        shade(CEMENT, 0.4),
        oil * 0.8,
      );
    }
    const [i, j] = [Math.round((cu - mu) / step), Math.round((cv - mv) / step)];
    const q = cellHash(i, j, seed);
    if (q < 0.015 + 0.04 * poor) return use(u, v, shade(PLASTER, 0.75));
    return use(u, v, shade(under[(i + j) & 1]!, 0.86 + 0.24 * q));
  });
}
