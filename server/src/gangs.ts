import { NO_GEAR, SAVE_SLOTS, garageOf, rankOf, type GangState, type SaveInfo } from '@game/shared';

// Progressione della banda: soldi, notti, acquisti. Sta sul profilo di chi apre la partita: SAVE_SLOTS salvataggi a testa,
// con chiave «idUtente/posto». Le chiavi senza «/» sono le bande di prima, una per server Discord: non si toccano, e
// chi apre una partita in quel server se ne ritrova una copia (openSave).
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

/** i salvataggi su cui si sta giocando, e in quante stanze */
const live = new Map<string, number>();
export const inUse = (key: string) => live.has(key);
export const hold = (key: string) => void live.set(key, (live.get(key) ?? 0) + 1);
export function release(key: string) {
  const n = (live.get(key) ?? 0) - 1;
  if (n > 0) live.set(key, n);
  else live.delete(key);
}

export function ownerOf(key: string) {
  const cut = key.lastIndexOf('/');
  return { owner: key.slice(0, cut), slot: Number(key.slice(cut + 1)) };
}

const keysOf = (userId: string) =>
  Array.from({ length: SAVE_SLOTS }, (_, i) => `${userId}/${i + 1}`);
const openedAt = (key: string) => all()[key]?.save?.at ?? 0;
const newest = (keys: string[]) =>
  keys.reduce<string | undefined>((a, b) => (a && openedAt(a) >= openedAt(b) ? a : b), undefined);

/**
 * Su quale salvataggio parte una stanza nuova: l'ultimo usato da chi la apre.
 * old: la banda di prima, di quel server Discord (adopt).
 * back: è uno che rientra in una partita che il server ha perso (si è riavviato): si riprende il salvataggio di quella
 * stanza, di chiunque sia.
 */
export function openSave(userId: string, room: string, old: string, back: boolean): string {
  const gangs = all();
  if (back) {
    const was = newest(
      Object.keys(gangs).filter((k) => k.includes('/') && gangs[k]!.save?.room === room),
    );
    if (was) return was;
  }
  adopt(userId, old);
  const mine = keysOf(userId);
  return newest(mine.filter((k) => gangs[k])) ?? mine[0]!;
}

/** la banda di prima, di quel server Discord: la prima volta se ne porta via una copia, se ha un posto libero */
export function adopt(userId: string, old: string) {
  const gangs = all();
  const free = keysOf(userId).find((k) => !gangs[k]);
  const before = !old.includes('/') && Object.hasOwn(gangs, old) ? gangs[old]! : undefined;
  if (before && free && !before.taken?.includes(userId)) {
    (before.taken ??= []).push(userId);
    const copy = structuredClone(before);
    delete copy.taken;
    copy.save = { at: Date.now(), room: '', name: '' };
    gangs[free] = copy;
  }
}

/** i salvataggi di uno, per la lista */
export const savesOf = (userId: string): SaveInfo[] =>
  keysOf(userId).flatMap((key) => {
    const g = all()[key];
    if (!g) return [];
    const { nights, money } = g;
    return {
      slot: ownerOf(key).slot,
      nights,
      money,
      rank: rankOf(g),
      garage: garageOf(g),
      at: openedAt(key),
    };
  });

export function deleteSave(key: string) {
  delete all()[key];
  saveGangs();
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
  const { save } = g; // resta il salvataggio di chi era
  for (const k of Object.keys(g)) delete (g as Partial<GangState>)[k as keyof GangState];
  Object.assign(g, {
    money: 0,
    nights: 0,
    upgrades: [],
    gear: {},
    garage: 1,
    save,
  } satisfies GangState);
}

export function saveGangs() {
  try {
    store?.write(JSON.stringify(all(), null, 2));
  } catch (err) {
    console.error('salvataggio della banda fallito', err);
  }
}
