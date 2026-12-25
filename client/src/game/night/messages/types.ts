import type { ServerMessage } from '@game/shared';

/** cosa fare per ogni messaggio del server (tipi in shared/src/index.ts) */
export type Handlers = {
  [K in ServerMessage['t']]?: (msg: Extract<ServerMessage, { t: K }>) => void;
};
