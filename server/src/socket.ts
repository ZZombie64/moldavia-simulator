// Quello che la stanza usa di una connessione: lo hanno sia i socket di \`ws\` (Node) sia quelli di Cloudflare
// (vedi worker.ts). Così room.ts non sa dove gira.
export interface GameSocket {
  readonly readyState: number;
  readonly OPEN: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
}
