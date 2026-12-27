import { type GameSocket as WebSocket } from '../socket.js';
import { type PlayerState, type Vec3, type TrapKind, type ServerMessage } from '@game/shared';

export interface Client {
  ws: WebSocket;
  state: PlayerState;
  ready: boolean;
  /** segreto fra lui e il server, per le richieste HTTP */
  key: string;
  /** gli è caduta la linea: se non torna entro AWAY_MS esce davvero */
  away?: ReturnType<typeof setTimeout>;
}
/** un punto più in basso di `by` metri */
export const lower = (p: Vec3, by: number): Vec3 => [p[0], p[1] - by, p[2]];
/** quanto alza l'allarme il suo sparo (come la pistola della banda, poco meno) */
export const RES_SHOT_ALARM = 30;
/** quanto alza la barra dei vicini ogni trappola (chiamano a ALARM_CALL, 60) [proposta] */
export const TRAP_LOUD: Record<TrapKind, number> = {
  bottiglie: 24,
  barattoli: 28,
  parquet: 6,
  topi: 14,
  cane: 26,
  vetri: 10,
  corrente: 14,
  tagliola: 20,
  mina: 60,
  secchio: 24,
  colla: 5,
  biglie: 18,
  // poi continua a suonare: Homes.tick
  campanello: 12,
  pappagallo: 26,
};
/** quanto alza la barra il campanello a ogni giro di RING_EVERY ms, finché suona [proposta] */
export const RING_LOUD = 3;
export const RING_EVERY = 2000;
export const isVec = (v: unknown): v is Vec3 =>
  Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));
export function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
}

/** fra -a e a */
export const within = (n: number, a: number) => Math.max(-a, Math.min(a, n));
