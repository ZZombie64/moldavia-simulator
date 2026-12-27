import { DRAWER_FURNITURE } from '@game/shared';
import type { RGB } from '../../render/clay';
import { assetBounds, type AssetOpts } from '../../assets';
import type { Face, P2, Plan, Room } from './apartmentPlans';
import { THEMES, type themesOf } from './temi';

// L'arredo che cambia da casa a casa: dopo i mobili della pianta (apartmentPlans.ts), qui si prova a
// mettere lungo i muri qualche mobile in più, e cose appese dove il muro è libero. Niente finisce sul
// giro degli abitanti, davanti a porte e finestre, sopra la roba da rubare o sui punti delle trappole.

/** un ingombro in coordinate dell'appartamento */
export interface Taken {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  y0: number;
  y1: number;
  wall?: boolean;
  /** che mobile è e dove guarda (per il controllo delle piante, scripts/controlla-piante.ts) */
  id?: string;
  face?: Face;
  opts?: AssetOpts;
  at?: readonly [number, number, number];
}

type Kind = Room['kind'];
const FLOOR: Record<Kind, string[]> = {
  soggiorno: [
    'credenza',
    'stufa-ceramica',
    'radiogrammofono',
    'secretaire',
    'dondolo',
    'acquario',
    'tavolo-tondo',
    'ventilatore',
    'vaso-grande',
    'lampada-stelo',
    'pianta',
    'poltrona',
    'libreria',
    'etajere',
    'divano-letto',
    'mobile-bar',
  ],
  cucina: [
    'dispensa',
    'damigiane',
    'cassetta-patate',
    'cucina-economica',
    'bombola',
    'pianta',
    'sedia',
    'panca-cucina',
    'scaffale-conserve',
    'congelatore',
    'base-cucina',
  ],
  camera: [
    'toeletta',
    'cassapanca',
    'paravento',
    'stendino',
    'asse-stiro',
    'culla',
    'sedia-vestiti',
    'secretaire',
    'valigia',
    'scatoloni',
    'lampada-stelo',
    'cesto-panni',
    'box-bambino',
  ],
  cameretta: [
    'cassapanca',
    'mappamondo',
    'scatoloni',
    'sedia-vestiti',
    'valigia',
    'pianta',
    'stendino',
    'letto-castello',
    'scrivania-bambino',
    'box-bambino',
  ],
  bagno: ['stendino', 'pianta', 'cesto-panni'],
  officina: [
    'scatoloni',
    'cassetta-patate',
    'ventilatore',
    'damigiane',
    'lampada-stelo',
    'valigia',
    'scaffale-conserve',
    'banco-sgabuzzino',
    'scaffale-attrezzi',
    'congelatore',
  ],
  corridoio: [
    'portaombrelli',
    'scatoloni',
    'cassapanca',
    'scarpiera',
    'vaso-grande',
    'damigiane',
    'passeggino',
    'tavolino-telefono',
    'scaffale-conserve',
    'specchiera-ingresso',
  ],
  studio: [
    'mappamondo',
    'secretaire',
    'libreria',
    'ventilatore',
    'sedia-vestiti',
    'scatoloni',
    'pianta',
    'etajere',
  ],
};
const WALL: Record<Kind, string[]> = {
  soggiorno: ['quadro', 'quadro', 'foto-famiglia', 'mensola-ricordi', 'cucu', 'specchio-parete'],
  cucina: ['piatti-dipinti', 'mensola-spezie', 'calendario-casa', 'cucu'],
  camera: ['icona-parete', 'quadro', 'foto-famiglia', 'mensola-ricordi', 'specchio-parete'],
  cameretta: ['quadro', 'foto-famiglia', 'calendario-casa', 'mensola-ricordi'],
  bagno: ['specchio-parete', 'calendario-casa', 'armadietto-bagno'],
  officina: ['bici-appesa', 'calendario-casa', 'quadro', 'cucu'],
  corridoio: ['bici-appesa', 'specchio-parete', 'foto-famiglia', 'quadro', 'calendario-casa'],
  studio: ['quadro', 'foto-famiglia', 'mensola-ricordi', 'calendario-casa'],
};
const QUADRI = ['paesaggio', 'ritratto', 'natura-morta'];
/** mobili con un piano dove può stare la roba: [quanto in fuori dal centro, altezza, di lato] */
const TOPS: Record<string, readonly [number, number, number]> = {
  credenza: [0.1, 0.94, 0.2],
  radiogrammofono: [0, 0.83, 0.28],
  secretaire: [0, 0.76, -0.2],
  'tavolo-tondo': [0.1, 0.71, -0.1],
  toeletta: [0.06, 0.73, 0.02],
  cassapanca: [0.05, 0.51, 0.02],
};
const OPENS = new Set<string>(DRAWER_FURNITURE);
/** quanto resta libero di qua e di là dal giro degli abitanti (m) */
const PATH = 0.45;

const hits = (a: Taken, b: Taken, m = 0.03) =>
  a.u0 < b.u1 + m &&
  a.u1 > b.u0 - m &&
  a.v0 < b.v1 + m &&
  a.v1 > b.v0 - m &&
  a.y0 < b.y1 + m &&
  a.y1 > b.y0 - m;
/** distanza di un punto da un ingombro, in pianta */
const away = (t: Taken, [u, v]: P2) =>
  Math.hypot(Math.max(t.u0 - u, 0, u - t.u1), Math.max(t.v0 - v, 0, v - t.v1));

const cache = new Map<string, ReturnType<typeof assetBounds>>();
/** ingombro di un asset piazzato col davanti verso `face` */
export function footprint(
  id: string,
  u: number,
  v: number,
  face: Face,
  o: AssetOpts = {},
  y = 0,
): Taken {
  const key = `${id}|${o.variant ?? ''}`;
  let b = cache.get(key);
  if (!b) cache.set(key, (b = assetBounds(id, { variant: o.variant })));
  const [x0, x1, y0, y1, z0, z1] = b;
  // la larghezza si prende simmetrica: non importa da che parte gira l'asset
  const w = Math.max(-z0, z1);
  const s = face === 'u+' || face === 'v+' ? 1 : -1;
  const a = Math.min(s * x0, s * x1),
    c = Math.max(s * x0, s * x1);
  return face === 'u+' || face === 'u-'
    ? { u0: u + a, u1: u + c, v0: v - w, v1: v + w, y0: y + y0, y1: y + y1 }
    : { u0: u - w, u1: u + w, v0: v + a, v1: v + c, y0: y + y0, y1: y + y1 };
}

/** il giro a passettini: per le distanze, e per i posti delle trappole */
export function routeSamples(plan: Plan, step = 0.25): P2[] {
  const pts = [[0.9, 4.95] as P2, ...plan.route, ...(plan.loop ? [plan.route[0]!] : [])];
  const out: P2[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++)
      out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** centro di ogni porta interna, col verso in cui la si attraversa */
export const doorsOf = (plan: Plan): { at: P2; face: Face }[] =>
  plan.walls.flatMap((w) =>
    (w.gaps ?? []).map((g) => ({
      at: (w.axis === 'u' ? [g, w.at] : [w.at, g]) as P2,
      face: (w.axis === 'u' ? 'v+' : 'u+') as Face,
    })),
  );

export interface FurnishDeps {
  plan: Plan;
  /** tutto quello che c'è già: muri, mobili, posti chiusi; i nuovi si aggiungono qui */
  taken: Taken[];
  spots: { u: number; y: number; v: number }[];
  put(id: string, u: number, v: number, face: Face, o?: AssetOpts): void;
  spot(u: number, y: number, v: number, face: Face): void;
  rnd(): number;
  wood: RGB;
  fabric(): RGB;
  front: number;
  back: number;
  /** le stanze a tema da provare, nelle piante che non ne hanno una fatta apposta (temi.ts) */
  themes: ReturnType<typeof themesOf>;
}

export function furnishMore(d: FurnishDeps) {
  const { plan, taken, rnd } = d;
  const path = routeSamples(plan);
  const doors = doorsOf(plan).map((x) => x.at);
  const keep: [P2, number][] = [
    ...doors.map((p): [P2, number] => [p, 0.75]),
    ...[plan.mine, plan.snare].map((p): [P2, number] => [p, 0.62]),
    [plan.dog, 0.4],
    ...(plan.keep ?? []).map((p): [P2, number] => [p, 0.4]),
  ];
  const ENTRY: Taken = { u0: 0.2, u1: 1.6, v0: 4.3, v1: 5.8, y0: 0, y1: 3 };
  // davanti all'armadio e ai posti chiusi ci si deve poter stare
  const fronts = [plan.hide, plan.phone, ...Object.values(plan.secrets)].map((m) => {
    const [u, v] = m.at;
    const r = 0.45;
    const du = m.face === 'u+' ? 0.6 : m.face === 'u-' ? -0.6 : 0,
      dv = m.face === 'v+' ? 0.6 : m.face === 'v-' ? -0.6 : 0;
    return { u0: u + du - r, u1: u + du + r, v0: v + dv - r, v1: v + dv + r, y0: 0, y1: 2 };
  });
  const windows: Taken[] = [
    ...plan.windows.front.map((u) => ({
      u0: u - 0.9,
      u1: u + 0.9,
      v0: d.front - 0.4,
      v1: d.front,
      y0: 0.8,
      y1: 2.6,
    })),
    ...plan.windows.back.map((u) => ({
      u0: u - 0.7,
      u1: u + 0.7,
      v0: d.back,
      v1: d.back + 0.4,
      y0: 0.8,
      y1: 2.3,
    })),
  ];
  const free = (t: Taken, r: Room) => {
    if (t.u0 < r.u0 - 0.01 || t.u1 > r.u1 + 0.01 || t.v0 < r.v0 - 0.01 || t.v1 > r.v1 + 0.01)
      return false;
    if (
      hits(t, ENTRY, 0) ||
      windows.some((w) => hits(t, w, 0)) ||
      taken.some((x) => hits(t, x, x.wall ? 0 : 0.03))
    )
      return false;
    if (
      d.spots.some((s) =>
        hits(
          t,
          {
            u0: s.u - 0.25,
            u1: s.u + 0.25,
            v0: s.v - 0.25,
            v1: s.v + 0.25,
            y0: s.y,
            y1: s.y + 0.45,
          },
          0,
        ),
      )
    )
      return false;
    // appeso e sottile: sotto e davanti ci si passa (la bici invece sporge, e conta come un mobile)
    // ma non sul vano di una porta, nemmeno appeso (la mensola delle spezie sporge e si fruga)
    if (t.y0 > 1 && Math.min(t.u1 - t.u0, t.v1 - t.v0) < 0.25)
      return doors.every(
        ([u, v]) =>
          !hits(t, { u0: u - 0.45, u1: u + 0.45, v0: v - 0.45, v1: v + 0.45, y0: 0, y1: 2 }, 0),
      );
    if (fronts.some((f) => hits(t, f, 0)) || path.some((p) => away(t, p) < PATH)) return false;
    // accanto alla roba da rubare ci si deve poter avvicinare (l'etajère chiudeva l'angolo del divano)
    if (d.spots.some((s) => away(t, [s.u, s.v]) < 0.55)) return false;
    return keep.every(([p, r0]) => away(t, p) > r0);
  };
  /** dietro c'è davvero un muro, da un capo all'altro (certe stanze finiscono nel vuoto) */
  const backed = (t: Taken, face: Face) => {
    const y = Math.min(1.5, (t.y0 + t.y1) / 2);
    const ends: P2[] =
      face === 'u+'
        ? [
            [t.u0 - 0.1, t.v0],
            [t.u0 - 0.1, t.v1],
          ]
        : face === 'u-'
          ? [
              [t.u1 + 0.1, t.v0],
              [t.u1 + 0.1, t.v1],
            ]
          : face === 'v+'
            ? [
                [t.u0, t.v0 - 0.1],
                [t.u1, t.v0 - 0.1],
              ]
            : [
                [t.u0, t.v1 + 0.1],
                [t.u1, t.v1 + 0.1],
              ];
    ends.push([(ends[0]![0] + ends[1]![0]) / 2, (ends[0]![1] + ends[1]![1]) / 2]);
    return ends.every(([u, v]) =>
      taken.some(
        (w) => w.wall && u >= w.u0 && u <= w.u1 && v >= w.v0 && v <= w.v1 && y >= w.y0 && y <= w.y1,
      ),
    );
  };
  /** un posto libero contro un muro della stanza per un ingombro qualsiasi */
  const corner = (r: Room, b: Taken, tries: number): { at: P2; face: Face } | null => {
    for (let i = 0; i < tries; i++) {
      const face = (['u+', 'u-', 'v+', 'v-'] as const)[Math.floor(rnd() * 4)]!;
      const s = face === 'u+' || face === 'v+' ? 1 : -1;
      const alongV = face === 'u+' || face === 'u-';
      const [lo, hi] = alongV ? [r.v0 + b.v1, r.v1 - b.v1] : [r.u0 + b.v1, r.u1 - b.v1];
      if (hi < lo) continue;
      const along = lo + rnd() * (hi - lo);
      const gap = 0.03 - b.u0;
      const wall = alongV ? (s > 0 ? r.u0 : r.u1) : s > 0 ? r.v0 : r.v1;
      const at: P2 = alongV ? [wall + s * gap, along] : [along, wall + s * gap];
      const [a, c] = [Math.min(s * b.u0, s * b.u1), Math.max(s * b.u0, s * b.u1)];
      const t: Taken = alongV
        ? { u0: at[0] + a, u1: at[0] + c, v0: at[1] - b.v1, v1: at[1] + b.v1, y0: 0, y1: b.y1 }
        : { u0: at[0] - b.v1, u1: at[0] + b.v1, v0: at[1] + a, v1: at[1] + c, y0: 0, y1: b.y1 };
      if (free(t, r) && backed(t, face)) return { at, face };
    }
    return null;
  };
  const used = new Set<string>();
  const place = (id: string, r: Room, tries: number) => {
    const o: AssetOpts = {
      rnd,
      colors: {
        legno: d.wood,
        stoffa: d.fabric(),
        coperta: d.fabric(),
        tovaglia: d.fabric(),
        cuscino: d.fabric(),
      },
      variant: id === 'quadro' ? QUADRI[Math.floor(rnd() * QUADRI.length)] : undefined,
    };
    if (id === 'cassapanca') delete o.colors!.legno;
    const b = footprint(id, 0, 0, 'u+', o);
    for (let i = 0; i < tries; i++) {
      const face = (['u+', 'u-', 'v+', 'v-'] as const)[Math.floor(rnd() * 4)]!;
      const alongV = face === 'u+' || face === 'u-';
      const [lo, hi] = alongV ? [r.v0 + b.v1, r.v1 - b.v1] : [r.u0 + b.v1, r.u1 - b.v1];
      const along = lo + rnd() * (hi - lo);
      if (hi < lo) continue;
      const gap = 0.025 - b.u0;
      const u = face === 'u+' ? r.u0 + gap : face === 'u-' ? r.u1 - gap : along;
      const v = face === 'v+' ? r.v0 + gap : face === 'v-' ? r.v1 - gap : along;
      const t = footprint(id, u, v, face, o);
      if (!free(t, r) || !backed(t, face)) continue;
      // quelli da frugare hanno bisogno di posto anche da aperti: la valigia si apriva dentro il letto
      const open = OPENS.has(id) && footprint(id, u, v, face, { variant: 'aperto' });
      if (open && taken.some((x) => hits(open, x, 0))) continue;
      d.put(id, u, v, face, o);
      if (open) taken.push(open);
      const top = TOPS[id];
      if (top) {
        const [out, y, sidew] = top;
        const s = face === 'u+' || face === 'v+' ? 1 : -1;
        if (alongV) d.spot(u + s * out, y, v - s * sidew, face);
        else d.spot(u + s * sidew, y, v + s * out, face);
      }
      used.add(id);
      return true;
    }
    return false;
  };
  const some = (list: string[], r: Room, n: number, tries: number) => {
    const bag = list.filter((id) => id === 'quadro' || !used.has(id));
    while (n > 0 && bag.length)
      if (place(bag.splice(Math.floor(rnd() * bag.length), 1)[0]!, r, tries)) n--;
  };
  // la mania di chi ci abita prende i muri migliori: se il mobile principale non ci sta, si prova la prossima
  for (const { room, theme } of d.themes) {
    const { floor, wall } = THEMES[theme];
    if (!place(floor[0]!, room, 120)) continue;
    for (const id of [...floor.slice(1), ...wall]) place(id, room, 60);
    break;
  }
  for (const r of plan.rooms) {
    const area = (r.u1 - r.u0) * (r.v1 - r.v0);
    some(FLOOR[r.kind], r, Math.max(1, Math.round(area / 7)) + (rnd() < 0.5 ? 1 : 0), 26);
    some(WALL[r.kind], r, Math.max(1, Math.round(area / 9)) + (rnd() < 0.5 ? 1 : 0), 18);
  }
  // l'ultimo angolo rimasto, meglio in soggiorno: lì una notte può stare il pappagallo (items/traps.ts)
  const cage = footprint('trappola-pappagallo', 0, 0, 'u+', { variant: 'gabbia' });
  const rooms = [...plan.rooms].sort(
    (a, b) => +(b.kind === 'soggiorno') - +(a.kind === 'soggiorno'),
  );
  for (const r of rooms) {
    if (r.kind === 'bagno') continue;
    const at = corner(r, cage, 60);
    if (at) return at;
  }
  return null;
}
