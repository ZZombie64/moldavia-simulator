import { NO_GEAR, type GangState } from '@game/shared';

// Progressione della banda, una per server Discord: soldi, notti, acquisti.
// Dove sta il salvataggio lo decide chi avvia il server (setGangStore): con Node un file JSON
// (server/data/gangs.json, o DATA_DIR: vedi scripts/live.mjs), su Cloudflare lo spazio del Durable Object.

export interface GangStore {
  /** il JSON salvato, o null se non c'è ancora */
  read(): string | null;
  write(json: string): void;
  /** il salvataggio è illeggibile: metterlo da parte prima di ripartire da zero */
  broken(): void;
}

let store: GangStore | null = null;
let gangs: Record<string, GangState> | null = null;

export function setGangStore(s: GangStore) {
  store = s;
  gangs = null;
}

function all(): Record<string, GangState> {
  if (gangs) return gangs;
  gangs = {};
  try {
    const json = store?.read();
    if (json) gangs = JSON.parse(json) as Record<string, GangState>;
  } catch (err) {
    console.error(
      'salvataggio delle bande illeggibile, si riparte da zero (il vecchio resta da parte)',
      err,
    );
    store?.broken();
  }
  return gangs;
}

/** quante bande ci sono nel salvataggio (per /api/health: si vede subito se i salvataggi ci sono) */
export const gangCount = () => Object.keys(all()).length;

/** borsone e scarpe erano della banda: ora ognuno compra le sue, e i soldi spesi tornano in cassa */
const OLD_PRICES: Record<string, number[]> = { borsone: [300, 550, 900], scarpe: [250, 450, 800] };

export function loadGang(key: string): GangState {
  const g = (all()[key] ??= { money: 0, nights: 0, upgrades: [], garage: 1 });
  for (const [id, prices] of Object.entries(OLD_PRICES)) {
    const n = g.upgrades.filter((u) => (u as string) === id).length;
    g.money += prices.slice(0, n).reduce((a, b) => a + b, 0);
  }
  g.upgrades = g.upgrades.filter((u) => !(u in OLD_PRICES));
  if (!g.gear) {
    // i vestiti che uno aveva già addosso restano suoi
    g.gear = {};
    for (const [id, o] of Object.entries(g.outfits ?? {}))
      g.gear[id] = {
        ...NO_GEAR,
        clothes: Object.entries(o)
          .filter(([, i]) => i > 0)
          .map(([k, i]) => `${k}:${i}`),
      };
  }
  return g;
}

/**
 * La banda si scioglie: via tutto, per tutti (anche chi stanotte non c'era). Soldi, notti, grado, acquisti,
 * attrezzi, armi, borse e vestiti. Si svuota sul posto: la stanza tiene in mano lo stesso oggetto.
 */
export function resetGang(g: GangState) {
  for (const k of Object.keys(g)) delete (g as Partial<GangState>)[k as keyof GangState];
  Object.assign(g, { money: 0, nights: 0, upgrades: [], gear: {}, garage: 1 } satisfies GangState);
}

export function saveGangs() {
  try {
    store?.write(JSON.stringify(all(), null, 2));
  } catch (err) {
    console.error('salvataggio della banda fallito', err);
  }
}
