// L'ufficio NAVI vivo (Davide, 19 dicembre): di giorno è aperto, con gli impiegati alle scrivanie e le guardie che
// girano; di notte è chiuso, la porta a vetri sbarrata e dentro nessuno. Qui ci sono le misure, i posti, le strade di
// chi scappa, i telefoni, i tempi e lo stato, uguali per client e server. Le regole le applica server/src/office.ts,
// quello che si vede e si muove sta in client/src/npc/office.ts, i muri e l'arredo in client/src/world/navi/ufficio.ts.
//
// Come va di giorno: se uno della banda spara dentro o punta l'arma a qualcuno, scatta l'allarme. Ogni impiegato fa la sua cosa, sempre la stessa (`react`): alza le mani, scappa giù per le scale e fuori,
// o telefona alla milizia (dalla sua scrivania, o dal telefono a muro più vicino). Chi è puntato con l'arma alza le
// mani e smette di fare il numero. Se uno finisce la chiamata, la milizia arriva dopo OFFICE_RAID_MS: chi è ancora
// dentro è preso. Le guardie sparano solo se la banda ammazza qualcuno: allora prendono la mira e sparano a chi della
// banda vedono. Si possono uccidere
// tutti, impiegati e guardie. Di giorno nessuno finisce in cella: chi è preso o colpito si risveglia alla base e la
// banda paga.

import { hashSeed, mulberry32 } from './rng';

type P3 = [number, number, number];

/** centro della pianta nel mondo e mezze misure (lungo x, lungo z); il davanti guarda la strada del ponte (−z) */
export const OFFICE = { x: 440, z: -30, hx: 16.5, hz: 9 };
/** altezza di un piano e quanti sono */
export const OFFICE_FH = 3;
export const OFFICE_FLOORS = 3;
/** la scala: due rampe per piano (A sale verso +z, B torna verso −z) e il pianerottolo, in coordinate dell'ufficio */
export const OFFICE_STAIR = {
  x0: 10.6,
  mid0: 13.3,
  mid1: 13.7,
  x1: 16.2,
  z0: -1,
  z1: 1.64,
  land: 3.6,
};
/** quota del pavimento del piano f, sopra il terreno (a Navi il terreno è piano) */
export const officeLevel = (f: number) => 0.15 + f * OFFICE_FH;

/** dentro l'ufficio (posizione nel mondo): per chi spara, per chi è preso dalla milizia */
export function inOffice(p: readonly number[]) {
  return (
    Math.abs(p[0]! - OFFICE.x) < OFFICE.hx &&
    Math.abs(p[2]! - OFFICE.z) < OFFICE.hz &&
    p[1]! < officeLevel(OFFICE_FLOORS) + 2
  );
}

/** la sala grande del primo piano: z del bordo di chi siede, yaw della scrivania, z della sedia */
export const OFFICE_ROWS: readonly (readonly [number, number, number])[] = [
  [-5.4, -Math.PI / 2, -4.9],
  [-0.7, Math.PI / 2, -1.2],
  [0.8, -Math.PI / 2, 1.3],
  [6, Math.PI / 2, 5.5],
];
/** le dieci postazioni di una fila */
export const officeDeskX = (i: number) => -14 + i * 2.35;
/** la sedia un po' storta */
export const officeTurn = (i: number, rz: number) => ((i * 7 + rz * 3) % 5) * 0.12 - 0.24;

/** i telefoni a muro (quelli sulle scrivanie sono nei modelli): dove sono, dove guardano, dove sta chi telefona */
export interface OfficePhone {
  x: number;
  f: number;
  z: number;
  /** yaw del modello telefono-muro (il davanti è +x) */
  yaw: number;
  stand: [number, number];
}
export const OFFICE_PHONES: OfficePhone[] = [
  // primo piano, sul muro a est vicino alla scala
  { x: 16.33, f: 1, z: -3.4, yaw: Math.PI, stand: [15.7, -3.4] },
  { x: 16.33, f: 1, z: -6.2, yaw: Math.PI, stand: [15.7, -6.2] },
  // piano terra, sul tramezzo della sala break, dalla parte dell'ingresso
  { x: -5.93, f: 0, z: -1.6, yaw: 0, stand: [-5.3, -1.6] },
  // secondo piano, nel corridoio
  { x: 7, f: 2, z: -0.93, yaw: -Math.PI / 2, stand: [7, -0.3] },
];

export type OfficeReact = 'mani' | 'scappa' | 'telefona';

/** un impiegato: dove siede, dove guarda (yaw delle persone: davanti −z), cosa fa con l'allarme */
export interface OfficeSeat {
  x: number;
  z: number;
  f: number;
  yaw: number;
  /** quanto è alto il sedile (le persone sedute) */
  seat: number;
  react: OfficeReact;
  /** telefona dal telefono a muro numero… (assente: da quello sulla scrivania, seduto) */
  phone?: number;
  /** scappa o va al telefono: da dove si alza fino a dove arriva (x, quota sopra il terreno, z) */
  path: P3[];
  /** dopo quanto dall'allarme si muove (ms): chi capisce prima e chi dopo */
  delay: number;
}

/** chi scappa corre, chi va al telefono cammina svelto (m/s) */
export const OFFICE_FLEE_SPEED = 3.4;
export const OFFICE_WALK_SPEED = 2.2;
/** quanto ci mette a fare il numero e dire dove (ms) [proposta] */
export const OFFICE_DIAL_MS = 8000;
/** dalla chiamata a quando arriva la milizia (ms) [proposta] */
export const OFFICE_RAID_MS = 45000;
/** la guardia prende la mira prima di sparare, e aspetta fra un colpo e l'altro (ms) */
export const OFFICE_AIM_MS = 1300;
export const OFFICE_GUARD_COOL_MS = 900;
/** fin dove arriva il colpo di una guardia (m) */
export const OFFICE_GUARD_RANGE = 22;
/** quanto paga la banda: chi è preso dalla milizia (multa e avvocato), chi è colpito (l'ospedale) [proposta] */
export const OFFICE_FINE_CAUGHT = 150;
export const OFFICE_FINE_SHOT = 90;

const y = officeLevel;
const S = OFFICE_STAIR;

/** dal punto in cima alla scala del piano f giù fino al piano terra, ai piedi della scala */
function downstairs(f: number): P3[] {
  const out: P3[] = [];
  for (let g = f; g > 0; g--) {
    const top = y(g),
      mid = top - OFFICE_FH / 2,
      low = y(g - 1);
    out.push(
      [15, top, -2],
      [15, top, S.z0],
      [15, mid, S.z1],
      [15, mid, 2.6],
      [12, mid, 2.6],
      [12, mid, S.z1],
      [12, low, S.z0],
      [12, low, -1.6],
    );
  }
  return out;
}
/** dai piedi della scala (o dalla reception) fuori dalla porta, fino al marciapiede */
const OUT: P3[] = [
  [8, y(0), -2.2],
  [-0.4, y(0), -2.2],
  [-0.4, y(0), -8.4],
  [-0.4, 0, -10.6],
  [-2.5, 0, -15],
];

function seats(): OfficeSeat[] {
  const list: OfficeSeat[] = [];
  const hash = (n: number) => {
    let h = Math.imul(n + 0x9e37, 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const add = (s: Omit<OfficeSeat, 'delay' | 'seat'> & { seat?: number }) =>
    list.push({ seat: 0.5, ...s, delay: 300 + Math.floor(hash(list.length) * 1400) });

  // piano terra: la reception, dietro il bancone, guarda la porta; ha il telefono sul bancone
  add({ x: 2.6, z: -4.0, f: 0, yaw: 0.3, react: 'telefona', path: [] });

  // primo piano: chi siede alle postazioni (quelle con la sedia spinta indietro sono vuote)
  OFFICE_ROWS.forEach(([rz, yaw, cz], row) => {
    const aisle = row < 2 ? -3.05 : 3.4;
    for (let i = 0; i < 10; i++) {
      if (i % 3 === 1) continue;
      const x = officeDeskX(i);
      const L = y(1);
      const toAisle: P3[] = [
        [x, L, cz],
        [x, L, aisle],
      ];
      // verso la scala: le due file di dietro passano dal fondo a est
      const east: P3[] =
        row < 2
          ? [[9.3, L, aisle]]
          : [
              [9.3, L, aisle],
              [9.3, L, -2.4],
            ];
      // i due più vicini alla scala, nelle file davanti, vanno ai telefoni a muro
      const phone = i === 9 && row < 2 ? row : undefined;
      if (phone !== undefined) {
        const p = OFFICE_PHONES[phone]!;
        add({
          x,
          z: cz,
          f: 1,
          yaw: yaw + Math.PI / 2 + officeTurn(i, rz),
          react: 'telefona',
          phone,
          path: [...toAisle, ...east, [p.stand[0], L, p.stand[1]]],
        });
        continue;
      }
      add({
        x,
        z: cz,
        f: 1,
        yaw: yaw + Math.PI / 2 + officeTurn(i, rz),
        react: hash(row * 10 + i + 77) < 0.6 ? 'scappa' : 'mani',
        path: [...toAisle, ...east, ...downstairs(1), ...OUT],
      });
    }
  });

  // secondo piano: dalla stanza alla porta, nel corridoio, fino alla scala
  const L = y(2);
  const corridor = (x: number): P3[] => [
    [x, L, 0],
    [9.3, L, 0],
    [9.3, L, -2.2],
  ];
  const office2 = (
    x: number,
    z: number,
    yaw: number,
    react: OfficeReact,
    door: number,
    via: [number, number][] = [],
  ) =>
    add({
      x,
      z,
      f: 2,
      yaw,
      react,
      path:
        react === 'telefona'
          ? []
          : [
              [x, L, z],
              ...via.map(([a, b]): P3 => [a, L, b]),
              [door, L, z < 0 ? -1.6 : 1.6],
              ...corridor(door),
              ...downstairs(2),
              ...OUT,
            ],
    });
  // il direttore, la contabilità, l'amministrazione
  office2(-13, -4.9, 0, 'telefona', -13);
  office2(-7.9, -6.4, Math.PI / 2, 'telefona', -7);
  office2(-6.1, -6.4, -Math.PI / 2, 'scappa', -7, [[-6.8, -5.2]]);
  office2(-1, -5.7, 0, 'telefona', -1);
  // la sala riunioni: uno telefona dal telefono sul tavolo, gli altri scappano o alzano le mani
  const T = { x: -11, z: 5 };
  (
    [
      [-1.6, 0, 0, 'scappa', [[-13.4, 5]]],
      [1.6, 0, Math.PI, 'telefona', []],
      [-0.6, -1.1, -Math.PI / 2, 'mani', []],
      [0.6, -1.1, -Math.PI / 2, 'scappa', [[-10.4, 2.6]]],
      [-0.6, 1.1, Math.PI / 2, 'mani', []],
      [
        0.6,
        1.1,
        Math.PI / 2,
        'scappa',
        [
          [-8.6, 6.1],
          [-8.6, 2.6],
        ],
      ],
    ] as const
  ).forEach(([dx, dz, chair, react, via]) => {
    const x = T.x + dx,
      z = T.z + dz;
    office2(
      x,
      z,
      chair - Math.PI / 2,
      react,
      -11,
      react === 'scappa' ? [...via.map(([a, b]): [number, number] => [a, b]), [-11, 2.6]] : [],
    );
  });
  return list;
}

/** i trentanove impiegati, sempre negli stessi posti */
export const OFFICE_SEATS: OfficeSeat[] = seats();

/** quanto è lunga una strada */
export function pathLength(path: readonly P3[]) {
  let n = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!,
      b = path[i]!;
    n += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return n;
}

/** chi telefona: dopo quanto dall'allarme finisce il numero (ms), se nessuno lo ferma */
export function officeCallMs(i: number) {
  const s = OFFICE_SEATS[i];
  if (!s || s.react !== 'telefona') return Infinity;
  const walk = s.phone === undefined ? 0 : (pathLength(s.path) / OFFICE_WALK_SPEED) * 1000;
  return s.delay + walk + OFFICE_DIAL_MS + (i % 4) * 1200;
}

/** le guardie: quante di giorno e di notte (Davide, 19 dicembre: di notte molte di più), e quanti colpi a testa */
export const OFFICE_GUARDS = 3;
export const OFFICE_NIGHT_GUARDS = 8;
export const officeGuards = (night: boolean) => (night ? OFFICE_NIGHT_GUARDS : OFFICE_GUARDS);
export const OFFICE_GUARD_SHOTS = 12;

/** Lo stato dell'ufficio, deciso dal server, uguale per tutti. I tempi sono l'ora del server (ms). */
export interface OfficeState {
  /** quando è scattato l'allarme; 0 = tutto tranquillo */
  alert: number;
  /** chi è a terra: «w3» impiegato, «g1» guardia */
  dead: string[];
  /** impiegati che hanno alzato le mani perché puntati: da quando */
  hands: Record<number, number>;
  /** guardie che prendono la mira: a chi, e da quando */
  aims: Record<number, { target: string; at: number }>;
  /** quando arriva la milizia; 0 = nessuno ha chiamato */
  police: number;
  /** chi ha finito la chiamata; −1 nessuno */
  caller: number;
  /** la milizia è arrivata: fino a stasera chi entra è preso */
  raided: boolean;
  /**
   * da quando le guardie sparano; 0 = no. Di giorno quando uno della banda ammazza qualcuno, di notte appena una
   * guardia vede chi è entrato (o sente sparare)
   */
  hostile: number;
  /** di notte: la porta a vetri scassinata */
  open: boolean;
}

export const freshOffice = (): OfficeState => ({
  alert: 0,
  dead: [],
  hands: {},
  aims: {},
  police: 0,
  caller: -1,
  raided: false,
  hostile: 0,
  open: false,
});

/** quello che un client dice al server: la guardia g mi vede; punto l'arma all'impiegato w; la guardia mi ha sparato */
export type OfficeAction =
  | { a: 'seen'; g: number; gun: boolean }
  | { a: 'aim'; w: number }
  | { a: 'gshot'; g: number; hit: boolean }
  /** di notte: ha scassinato la porta a vetri */
  | { a: 'unlock' };

/** chiave di chi è nell'ufficio: impiegato o guardia */
export const officeKey = (kind: 'w' | 'g', i: number) => `${kind}${i}`;
export const OFFICE_KEY = /^[wg]\d{1,2}$/;

// ---- di notte (Davide, 19 dicembre): chiuso, la porta si scassina, dentro solo guardie; la RAM e i server ----

/** l'ufficio fra i posti da scassinare (world.openDoors) e il prefisso della sua roba («navi:3») */
export const OFFICE_APT = 'navi';
/** la serratura della porta a vetri (come una porta imbottita: 0 legno, 1 imbottita, 2 blindata) */
export const OFFICE_LOCK = 1;
/** il centro della porta, nel mondo (a terra): lì davanti si scassina */
export const OFFICE_DOOR = { x: OFFICE.x, z: OFFICE.z - OFFICE.hz };
/** da quanto vicino alla porta (m) */
export const OFFICE_DOOR_REACH = 2.6;

/** un pezzo di roba dell'ufficio: dove sta (coordinate dell'ufficio, y sopra il terreno) e com'è girato */
export interface OfficeLoot {
  id: string;
  kind: 'ram' | 'server';
  at: P3;
  yaw: number;
}

/** i computer da cui si sfila la RAM: la sala grande (primo piano) e gli uffici del secondo */
const RAM_DESKS: [x: number, f: number, z: number, yaw: number][] = [];
OFFICE_ROWS.forEach(([rz, yaw]) => {
  for (let i = 0; i < 10; i++) RAM_DESKS.push([officeDeskX(i), 1, rz, yaw]);
});
/** i server: davanti ai tre armadi del piano terra e a quello del secondo piano */
const SERVER_SPOTS: P3[] = [
  [6.2, 0, 7.5],
  [7.6, 0, 7.5],
  [9, 0, 7.5],
  [6.7, 2, -5],
];

/** la roba dell'ufficio stanotte: sempre i server, la RAM su qualche computer (uguale per tutti dal seed) */
export function officeLoot(seed: number): OfficeLoot[] {
  const r = mulberry32(hashSeed(seed, 'navi/roba'));
  const out: OfficeLoot[] = [];
  const add = (kind: OfficeLoot['kind'], at: P3, yaw: number) =>
    out.push({ id: `${OFFICE_APT}:${out.length}`, kind, at, yaw });
  for (const [x, f, z] of SERVER_SPOTS) add('server', [x, officeLevel(f), z], r() * 0.4 - 0.2);
  const desks = [...RAM_DESKS];
  const n = 7 + Math.floor(r() * 4);
  for (let k = 0; k < n && desks.length; k++) {
    const [x, f, z, yaw] = desks.splice(Math.floor(r() * desks.length), 1)[0]!;
    // sulla scrivania, nell'angolo dietro (la scrivania va da −0,8 a 0 davanti e da −0,8 a 0,8 di lato)
    const lx = -0.62,
      lz = 0.6;
    add(
      'ram',
      [
        x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
        officeLevel(f) + 0.75,
        z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
      ],
      yaw + r(),
    );
  }
  return out;
}
