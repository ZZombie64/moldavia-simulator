// Prima di riconoscervi un agente ci mette un attimo [chiesto da Phil, 2 gennaio]: «Chi è là?», si ferma e guarda. Da vicino
// quasi niente, al limite della vista un paio di secondi: il tempo di buttarsi giù o girare l'angolo. Solo numeri.

export interface Doubt {
  /** di chi, quanto (a 1 l'ha riconosciuto), e dove l'ha intravisto */
  id: string;
  n: number;
  at: { x: number; y: number; z: number };
  /** lo sta guardando adesso */
  live: boolean;
}

/** secondi per riconoscere: a due passi, e al limite della vista */
const TAKES = { near: 0.35, far: 1.9 };
/** chi sta già cercando è più sveglio; chi aspetta una macchina e vede altro (voi a piedi, un altro mezzo) meno */
const KEEN = 0.65;
const STRANGE = 1.7;
/** quanto cala al secondo se non vi vede più */
const FADE = 0.35;
/** sopra questo, sparito chi guardava, va a vedere */
export const CURIOUS = 0.35;

/** quanti secondi servono; `k`: 0 addosso, 1 al limite della vista */
export const takes = (k: number, keen: boolean, strange: boolean) =>
  (TAKES.near + (TAKES.far - TAKES.near) * Math.max(0, Math.min(1, k))) *
  (keen ? KEEN : 1) *
  (strange ? STRANGE : 1);

/** un passo: chi intravede (o nessuno) e quanto ci vuole. Rende il dubbio nuovo; a 1 l'ha riconosciuto */
export function wonder(
  was: Doubt | null,
  dt: number,
  who: { id: string; at: Doubt['at']; takes: number } | null,
): Doubt | null {
  if (!who) {
    if (!was) return null;
    const n = was.n - FADE * dt;
    return n > 0 ? { ...was, n, live: false } : null;
  }
  // uno della stessa banda che passa al posto di un altro non fa ripartire da zero
  return { id: who.id, n: Math.min(1, (was?.n ?? 0) + dt / who.takes), at: who.at, live: true };
}

/** di notte conta dove si sta: sotto un lampione si è in vetrina, lontano da tutti si è un'ombra */
export const LIT = 1.25;
export const DARK = 0.7;
/** a fari spenti un mezzo si nota da molto meno lontano, anche da chi gli sta già dietro */
export const LIGHTS_OFF = { look: 0.45, chase: 0.55 };
