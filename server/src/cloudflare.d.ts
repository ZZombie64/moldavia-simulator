// Solo i pezzi del runtime di Cloudflare che usa worker.ts (i tipi completi andrebbero in conflitto con quelli
// di Node usati dal resto del server).
declare module 'cloudflare:workers' {
  export abstract class DurableObject<Env = unknown> {
    protected ctx: CfObjectState;
    protected env: Env;
    constructor(ctx: CfObjectState, env: Env);
  }
}

interface CfObjectState {
  storage: {
    /** chiave/valore sincrono degli oggetti con SQLite */
    kv: { get<T = unknown>(key: string): T | undefined; put(key: string, value: unknown): void };
  };
}

interface CfObjectNamespace {
  idFromName(name: string): unknown;
  get(id: unknown): { fetch(req: Request): Promise<Response> };
}

interface CfFetcher {
  fetch(req: Request): Promise<Response>;
}

interface CfWebSocket {
  readonly readyState: number;
  accept(): void;
  /** come arrivano i messaggi non di testo */
  binaryType: 'blob' | 'arraybuffer';
  send(data: string | Uint8Array): void;
  close(code?: number, reason?: string): void;
  addEventListener(type: 'message', cb: (e: { data: string | ArrayBuffer }) => void): void;
  addEventListener(type: 'close' | 'error', cb: () => void): void;
}

declare const WebSocketPair: { new (): { 0: CfWebSocket; 1: CfWebSocket } };
