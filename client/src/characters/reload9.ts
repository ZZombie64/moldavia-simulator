// La ricarica delle 9mm del colpo in prima persona, a tappe (viewmodel.ts la mette sulle mani, game/night/guns.ts ci
// lega i suoni e quando i colpi contano). Tutto va da 0 a 1, quanto dura lo dicono le armi (shared/src/gear.ts).
//
//   pistola       l'arma si alza e si corica, il caricatore scivola fuori e cade; la sinistra sale con quello pieno, lo
//                 appoggia al pozzetto e lo batte dentro col palmo; se era vuota tira e lascia il carrello
//   mitraglietta  la sinistra sgancia il caricatore ruotandolo in avanti e lo butta, aggancia il pieno e lo ruota
//                 dentro; se era vuota tira la leva che sta a sinistra
//
// Le posizioni sono in unità dell'arma (x a destra, y su, canna verso −z); gli angoli in radianti.

export type Nine = 'pistola9' | 'mitra9';
/** [quando, valori…] */
type Key = readonly [number, ...number[]];

/**
 * Una curva morbida per i punti, che non li supera mai e non si ferma a ognuno (cubica monotona): le mani scorrono, e
 * dove due punti sono vicini fanno uno scatto
 */
function track(keys: readonly Key[]) {
  const n = keys.length;
  const size = keys[0]!.length - 1;
  const slope = (i: number, c: number) =>
    (keys[i + 1]![c]! - keys[i]![c]!) / (keys[i + 1]![0] - keys[i]![0]);
  const tangent = keys.map((_, i) =>
    Array.from({ length: size }, (_, k) => {
      if (i === 0 || i === n - 1) return 0;
      const a = slope(i - 1, k + 1);
      const b = slope(i, k + 1);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }),
  );
  const out = new Array<number>(size).fill(0);
  return (p: number): readonly number[] => {
    let i = 0;
    while (i < n - 2 && p >= keys[i + 1]![0]) i++;
    const [a, b] = [keys[i]!, keys[i + 1]!];
    const w = b[0] - a[0];
    const t = Math.min(1, Math.max(0, (p - a[0]) / w));
    const [t2, t3] = [t * t, t * t * t];
    for (let k = 0; k < size; k++)
      out[k] =
        a[k + 1]! * (2 * t3 - 3 * t2 + 1) +
        tangent[i]![k]! * w * (t3 - 2 * t2 + t) +
        b[k + 1]! * (3 * t2 - 2 * t3) +
        tangent[i + 1]![k]! * w * (t3 - t2);
    return out;
  };
}

/** la mano che tiene il caricatore: gli sta sotto, e va dove va lui */
const holding = (
  mag: readonly Key[],
  from: number,
  to: number,
  [x, y, z]: number[],
  rot: number[],
) =>
  mag
    .filter((k) => k[0] >= from && k[0] <= to)
    .map((k): Key => [
      k[0],
      k[1]! + x!,
      k[2]! + y!,
      k[3]! + z!,
      ...rot.slice(0, 2),
      rot[2]! + k[5]!,
      1,
    ]);

/** il caricatore: spostamento, quanto è ruotato in avanti (rx) e di lato (rz) */
const PISTOL_MAG: Key[] = [
  [0, 0, 0, 0, 0, 0],
  [0.09, 0, 0, 0, 0, 0],
  [0.17, 0, -0.12, 0.033, 0, 0],
  // il pieno, dalla cintura
  [0.24, -0.2, -0.36, 0.16, 0.5, -0.7],
  [0.32, -0.16, -0.3, 0.14, 0.45, -0.6],
  [0.47, -0.006, -0.125, 0.04, 0.12, -0.08],
  [0.53, 0, -0.092, 0.0255, 0, 0],
  [0.58, 0, -0.03, 0.008, 0, 0],
  [0.62, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0],
];
const SMG_MAG: Key[] = [
  [0, 0, 0, 0, 0, 0],
  [0.12, 0, 0, 0, 0, 0],
  [0.19, 0, -0.008, 0, 0.42, 0],
  [0.29, -0.13, -0.2, 0, 0.7, -0.5],
  // il pieno: prima il dente davanti, poi si ruota indietro finché scatta
  [0.36, -0.2, -0.36, 0.08, 0.6, -0.6],
  [0.4, -0.18, -0.32, 0.07, 0.6, -0.55],
  [0.51, -0.012, -0.085, 0, 0.45, -0.08],
  [0.57, 0, -0.012, 0, 0.4, 0],
  [0.6, 0, -0.008, 0, 0.34, 0],
  [0.64, 0, 0, 0, 0, 0],
  [1, 0, 0, 0, 0, 0],
];

const PALM_UP = [1.05, -0.35, 0];
const PISTOL_GRIP = [-0.012, -0.108, 0.05];
const SMG_GRIP = [-0.02, -0.125, -0.045];
/** le mani: dov'è la sinistra sull'arma, com'è girata, e quanto (1) o per niente (0) ha lasciato la sua presa */
const PISTOL_HAND: Key[] = [
  [0, -0.03, -0.06, 0.03, 0.4, -0.3, 0, 0],
  [0.16, -0.17, -0.36, 0.2, 0.8, -0.3, -0.5, 1],
  ...holding(PISTOL_MAG, 0.24, 0.62, PISTOL_GRIP, PALM_UP),
  [0.68, -0.014, -0.112, 0.052, 1.05, -0.35, 0, 1],
];
const SMG_HAND: Key[] = [
  [0, -0.03, 0, -0.15, 0.3, -0.2, 0, 0],
  ...holding(SMG_MAG, 0.12, 0.64, SMG_GRIP, PALM_UP),
  [0.69, -0.03, -0.13, -0.04, 1, -0.4, 0, 1],
];
const back = (h: Key[]): Key[] =>
  [...h, [0.9, ...h.at(-1)!.slice(1, 7), 0], [1, ...h[0]!.slice(1)]] as Key[];
/** da vuota: la mano sul dietro del carrello, o sulla leva; tira, lascia, torna */
const PISTOL_RACK: Key[] = [
  [0.77, -0.062, 0.074, 0.03, 0.45, -1.05, -0.5, 1],
  [0.8, -0.05, 0.074, 0.022, 0.45, -1.05, -0.5, 1],
  [0.86, -0.05, 0.074, 0.05, 0.5, -1.05, -0.5, 1],
  [0.89, -0.066, 0.072, 0.075, 0.55, -1, -0.45, 1],
  [1, -0.03, -0.06, 0.03, 0.4, -0.3, 0, 0],
];
const SMG_RACK: Key[] = [
  [0.77, -0.075, 0.088, -0.075, 0.25, -0.55, -0.5, 1],
  [0.8, -0.066, 0.086, -0.08, 0.25, -0.55, -0.5, 1],
  [0.86, -0.066, 0.086, -0.032, 0.3, -0.55, -0.5, 1],
  [0.89, -0.08, 0.088, -0.02, 0.3, -0.5, -0.5, 1],
  [1, -0.03, 0, -0.15, 0.3, -0.2, 0, 0],
];

/** la destra: quanto si sposta (m) e gira l'arma, sopra la posa al fianco */
const PISTOL_GUN: Key[] = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.09, -0.05, 0.09, 0.03, 0.34, 0.1, -0.5],
  [0.17, -0.06, 0.075, 0.05, 0.26, 0.14, -0.38],
  [0.47, -0.065, 0.13, 0.04, 0.34, 0.16, -0.46],
  [0.58, -0.065, 0.118, 0.04, 0.31, 0.16, -0.43],
  [0.62, -0.06, 0.142, 0.035, 0.38, 0.14, -0.36],
  [0.72, -0.05, 0.075, 0.03, 0.12, 0.1, -0.12],
];
const SMG_GUN: Key[] = [
  [0, 0, 0, 0, 0, 0, 0],
  [0.12, -0.06, 0.07, 0.02, 0.24, 0.16, -0.42],
  [0.19, -0.065, 0.055, 0.02, 0.2, 0.2, -0.48],
  [0.51, -0.07, 0.08, 0.03, 0.27, 0.2, -0.46],
  [0.6, -0.07, 0.07, 0.03, 0.25, 0.18, -0.42],
  [0.64, -0.06, 0.09, 0.03, 0.29, 0.16, -0.36],
  [0.73, -0.05, 0.06, 0.02, 0.1, 0.1, 0.08],
];
const calm = (g: Key[]): Key[] => [...g, [1, 0, 0, 0, 0, 0, 0]];
/** tirando il carrello l'arma va incontro alla mano, poi scatta in avanti */
const pulled = (g: Key[], roll: number): Key[] => [
  ...g,
  [0.8, -0.05, 0.05, 0.02, 0.1, 0.12, roll],
  [0.86, -0.05, 0.05, -0.02, 0.06, 0.12, roll],
  [0.89, -0.045, 0.045, -0.035, 0.02, 0.1, roll * 0.8],
  [1, 0, 0, 0, 0, 0, 0],
];

/**
 * Un compagno che ricarica, visto da fuori (remotePlayers.ts): la spalla sinistra (in su, in dentro), di quanto cala
 * l'arma e quanto si corica. La mano va al caricatore, alla cintura, torna su, poi al carrello
 */
export const othersReload = track([
  [0, 1.36, -0.6, 0, 0],
  [0.12, 1.05, -0.62, -0.18, 0.4],
  [0.3, 0.1, -0.05, -0.22, 0.45],
  [0.4, 0.05, 0, -0.2, 0.45],
  [0.58, 0.95, -0.6, -0.16, 0.42],
  [0.63, 1.1, -0.62, -0.08, 0.35],
  [0.78, 1.42, -0.68, -0.1, 0.1],
  [0.86, 1.3, -0.5, -0.12, 0.1],
  [1, 1.36, -0.6, 0, 0],
]);

/**
 * Le tappe, per i suoni e per i colpi: free il caricatore è sganciato, out è fuori e va per terra, in il pieno è entrato,
 * grab e pull la mano prende e finisce di tirare il carrello, drop lo lascia andare
 */
export const RELOAD9 = {
  pistola9: { free: 0.09, out: 0.17, fresh: 0.24, in: 0.62, grab: 0.8, pull: 0.86, drop: 0.875 },
  mitra9: { free: 0.12, out: 0.29, fresh: 0.36, in: 0.64, grab: 0.8, pull: 0.86, drop: 0.875 },
} as const satisfies Record<Nine, object>;

const MOVES = {
  pistola9: {
    mag: track(PISTOL_MAG),
    gun: [track(calm(PISTOL_GUN)), track(pulled(PISTOL_GUN, 0.12))],
    hand: [track(back(PISTOL_HAND)), track([...PISTOL_HAND, ...PISTOL_RACK])],
  },
  mitra9: {
    mag: track(SMG_MAG),
    gun: [track(calm(SMG_GUN)), track(pulled(SMG_GUN, 0.3))],
    hand: [track(back(SMG_HAND)), track([...SMG_HAND, ...SMG_RACK])],
  },
} as const;

/** a che punto sono arma, caricatore e mano sinistra al momento p (0…1) della ricarica; dry: il caricatore era vuoto */
export function reloadPose(w: Nine, p: number, dry: boolean) {
  const m = MOVES[w];
  const t = RELOAD9[w];
  return {
    /** [x, y, z, rx, ry, rz] */
    gun: m.gun[dry ? 1 : 0]!(p),
    /** [x, y, z, rx, rz] */
    mag: m.mag(p),
    /** [x, y, z, rx, ry, rz, quanto] */
    hand: m.hand[dry ? 1 : 0]!(p),
    /** fra quando il vecchio è per terra e quando arriva il nuovo non c'è niente da vedere */
    shown: p < t.out || p > t.fresh,
    /** il carrello: 1 tutto indietro com'era rimasto a vuoto, poco di più mentre lo si tira, 0 a posto */
    bolt: !dry
      ? 0
      : w === 'pistola9'
        ? p < t.grab
          ? 1
          : p < t.drop
            ? 1 + 0.2 * ((p - t.grab) / (t.drop - t.grab))
            : 0
        : p < t.grab || p >= t.drop
          ? 0
          : Math.min(1, (p - t.grab) / (t.pull - t.grab)),
  };
}
