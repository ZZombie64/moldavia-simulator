// L'ascensore sovietico del palazzo 19 (docs/persone-nuove.md, «Palazzo 19 rifatto»). Lo decide il server: a che
// piano è, dove va, quando è partito. I client lo muovono da quando arriva il messaggio, con gli stessi tempi di
// qui, così tutti lo vedono uguale: chiude le porte, sale o scende piano piano, apre le porte.

/** il palazzo con la chiocciola e l'ascensore (id della pianta) e quanti piani ha */
export const ELEVATOR_BUILDING = 'a13';
export const ELEVATOR_FLOORS = 9;
/** altezza di un piano (la stessa di FLOOR_H nel client): la roba in cabina sale o scende di tanto per piano */
export const ELEVATOR_FLOOR_H = 2.8;
/** secondi: per chiudere le porte prima di partire, per piano di viaggio, per aprirle all'arrivo */
export const ELEVATOR_CLOSE = 1.6;
export const ELEVATOR_PER_FLOOR = 2.6;
export const ELEVATOR_OPEN = 1.4;

/** stato dell'ascensore: da che piano parte, dove va, da quanti secondi (al momento del messaggio) */
export interface ElevatorState {
  from: number;
  to: number;
  /** secondi passati dalla partenza quando il server ha mandato il messaggio */
  t: number;
}

/** quanto dura un viaggio da `from` a `to`, porte comprese (fermo: solo riaprire le porte) */
export function elevatorDuration(from: number, to: number) {
  return ELEVATOR_CLOSE + Math.abs(to - from) * ELEVATOR_PER_FLOOR + ELEVATOR_OPEN;
}

/**
 * Dov'è l'ascensore dopo `t` secondi dalla partenza: `level` in piani (1,5 = a metà fra il primo e il secondo),
 * `doors` da 0 (chiuse) a 1 (aperte), `moving` se il motore gira.
 */
export function elevatorAt(s: { from: number; to: number }, t: number) {
  const n = Math.abs(s.to - s.from);
  if (n === 0) {
    // chiamato dove già sta: le porte si riaprono e basta
    return { level: s.to, doors: Math.min(1, t / ELEVATOR_OPEN), moving: false };
  }
  const travel = n * ELEVATOR_PER_FLOOR;
  if (t < ELEVATOR_CLOSE) return { level: s.from, doors: 1 - t / ELEVATOR_CLOSE, moving: false };
  const m = t - ELEVATOR_CLOSE;
  if (m < travel) {
    // parte e arriva piano: velocità a rampa per mezzo secondo ai due capi
    const k = smooth(m, travel);
    return { level: s.from + (s.to - s.from) * k, doors: 0, moving: true };
  }
  return { level: s.to, doors: Math.min(1, (m - travel) / ELEVATOR_OPEN), moving: false };
}

/** frazione di strada fatta, con mezzo secondo di accelerazione e di frenata */
function smooth(m: number, total: number) {
  const a = Math.min(0.5, total / 2);
  const v = 1 / (total - a);
  if (m < a) return (v * m * m) / (2 * a);
  if (m > total - a) {
    const r = total - m;
    return 1 - (v * r * r) / (2 * a);
  }
  return v * (m - a / 2);
}
