import type { NoiseCause } from '@game/shared';
import type { Focus } from '../aim';

/** qualcosa che si fa tenendo E premuto: quanto ci vuole e quanto rumore fa */
export interface Hold {
  key: string;
  time(): number;
  noise: number;
  /** di cosa è fatto il rumore, per la colpa */
  why: NoiseCause;
  sound?(): void;
  done(): void;
}

/** Una cosa che si può usare: la scritta sotto il mirino e cosa succede con E, insieme. Una per ogni tipo di `Focus`. */
export interface Action<F> {
  /** la scritta sotto il mirino ('' = niente) */
  prompt(f: F): string;
  /** E premuto, a mani vuote */
  press?(f: F): void;
  /** E premuto anche con qualcosa di pesante in mano, prima di tutto il resto: true se ha fatto qualcosa */
  early?(f: F): boolean;
  /** come `early`, ma dopo la ringhiera del ballatoio */
  hands?(f: F): boolean;
  /** E tenuto premuto (solo di notte) */
  hold?(f: F): Hold | null;
}

export type Actions = { [K in Focus['type']]: Action<Extract<Focus, { type: K }>> };

/** un punto dove si agisce per dove si sta, non per cosa si guarda (cancelli, porte dell'ufficio, barricate) */
export interface Spot {
  prompt(): string;
  hold(): Hold | null;
}
