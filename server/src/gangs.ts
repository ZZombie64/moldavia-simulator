import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NO_GEAR, type GangState } from '@game/shared';

// Progressione della banda, una per server Discord: soldi, notti, acquisti.
// Per ora un file JSON accanto al server; basta finché gira un solo processo (la versione per Discord
// usa una cartella sua, DATA_DIR: vedi scripts/live.mjs).

const dir = process.env.DATA_DIR
  ? `${process.env.DATA_DIR}/`
  : fileURLToPath(new URL('../data/', import.meta.url));
const file = `${dir}gangs.json`;
let gangs: Record<string, GangState> = {};
try {
  if (existsSync(file)) gangs = JSON.parse(readFileSync(file, 'utf8')) as Record<string, GangState>;
} catch (err) {
  console.error(
    'gangs.json illeggibile, si riparte da zero (quello vecchio resta in gangs.json.rotto)',
    err,
  );
  renameSync(file, `${file}.rotto`);
}

/** borsone e scarpe erano della banda: ora ognuno compra le sue, e i soldi spesi tornano in cassa */
const OLD_PRICES: Record<string, number[]> = { borsone: [300, 550, 900], scarpe: [250, 450, 800] };

export function loadGang(key: string): GangState {
  const g = (gangs[key] ??= { money: 0, nights: 0, upgrades: [] });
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
  Object.assign(g, { money: 0, nights: 0, upgrades: [], gear: {} } satisfies GangState);
}

export function saveGangs() {
  try {
    mkdirSync(dir, { recursive: true });
    // prima accanto, poi al suo posto: se il server muore a metà, il file buono resta intero
    writeFileSync(`${file}.tmp`, JSON.stringify(gangs, null, 2));
    renameSync(`${file}.tmp`, file);
  } catch (err) {
    console.error('salvataggio della banda fallito', err);
  }
}
