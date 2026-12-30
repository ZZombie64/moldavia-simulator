import {
  type ItemKind,
  itemOf,
  JOB_ITEMS,
  jobItemsTonight,
  PLANS_ITEM,
  SAMOVAR_ITEM,
  canUnbolt,
  RADIATOR,
  gearOf,
  rollApartment,
  type Vec3,
  inBase,
  itemKindOf,
  ITEMS,
  type ItemState,
} from '@game/shared';
import { isVec } from './kit.js';
import type { Room } from '../room.js';

/** chi «tiene» la roba affondata: nessun giocatore, così sparisce per tutti e all'alba è persa */
const LAKE = 'lago';

/** La roba: chi la prende, dove la lascia, quanto vale alla base. */
export class Loot {
  constructor(private readonly room: Room) {}

  stashedBy: { kind: ItemKind; by: string }[] = [];
  /** la roba finita in fondo al lago, e chi la portava (per il resoconto dell'alba) */
  sunk = new Map<string, string>();
  /** chi ha toccato per ultimo ogni oggetto (per il resoconto dell'alba) */
  lastHolder = new Map<string, string>();
  /** stanotte quanti pezzi per tipo sono già andati al ricettatore */
  soldTonight: Partial<Record<ItemKind, number>> = {};

  /** la notte ricomincia da zero */
  reset() {
    this.stashedBy = [];
    this.sunk.clear();
    this.lastHolder.clear();
    this.soldTonight = {};
  }

  /** a nuoto nel lago: quello che aveva in mano e nelle borse va a fondo, non lo ripesca nessuno */
  sink(userId: string, items: unknown) {
    if (this.room.phase !== 'night' || !Array.isArray(items)) return;
    for (const item of items) {
      if (typeof item !== 'string') continue;
      const s = this.room.world.items[item];
      if (s?.at !== 'held' || s.by !== userId) continue;
      this.sunk.set(item, userId);
      this.room.world.items[item] = { at: 'held', by: LAKE };
      this.room.broadcast({ t: 'item', item, state: { at: 'held', by: LAKE }, by: LAKE });
    }
  }

  pick(userId: string, item: string) {
    const it = itemOf(this.room.world.lootSeed, item);
    if (this.room.phase !== 'night' || !it) return;
    const s = this.room.world.items[item];
    const apt = item.split(':')[0]!;
    // l'arma dell'abitante: finché ce l'ha in mano, no
    if (!s && it.carried) return;
    // la roba dei setup c'è solo quando serve, e solo se stanotte c'è (shared/src/heistJobs.ts)
    const job = Object.hasOwn(JOB_ITEMS, item) ? JOB_ITEMS[item] : undefined;
    if (job && (!this.room.job.setups || this.room.job.prep.done.includes(job.what))) return;
    if (job && !jobItemsTonight(this.room.world.lootSeed).some((j) => j.id === item)) return;
    // le piante sono chiuse in municipio
    if (item === PLANS_ITEM && !this.room.world.openDoors.includes('municipio')) return;
    // il samovar d'oro: solo nel colpo, e solo a teca rotta
    if (item === SAMOVAR_ITEM && !this.room.world.heist?.glass) return;
    // chiuso in cassaforte (o nel baule, o ancora attaccato al muro): prima bisogna aprire
    if (!s && it.secret && !this.room.world.opened.includes(`${apt}:${it.secret}`)) return;
    // dentro un cassetto: prima qualcuno deve aver frugato in un mobile di quella casa (quale mobile lo sa il
    // client, che sa com'è arredata)
    if (
      !s &&
      it.drawer !== undefined &&
      !this.room.world.opened.some((k) => k.startsWith(`${apt}:m`))
    )
      return;
    // il termosifone ancora attaccato al muro: si stacca solo con la chiave a tubo (o da autista)
    const who = this.room.clients.get(userId);
    if (
      !s &&
      it.kind === 'termosifone' &&
      (!who || !canUnbolt(who.state.role ?? null, gearOf(this.room.gang, userId)))
    )
      return;
    // si prende solo ciò che è a terra, nel baule aperto (da vicino), o ancora al suo posto in un
    // appartamento aperto
    const c = this.room.clients.get(userId);
    const fromTrunk =
      s?.at === 'trunk' && this.room.car.trunk && !!c && this.room.driving.near(c.state.pos);
    // la roba del cortile delle villette (yard) si prende anche con la casa chiusa
    // slegato dal motorino: da vicino, e solo da fermo
    const fromMoped =
      s?.at === 'moped' &&
      !this.room.bikes.moped.rider &&
      !!c &&
      this.room.bikes.nearMoped(c.state.pos);
    const fromBoat = s?.at === 'barca' && !!c && this.room.harbour.near(c.state.pos);
    if (
      s
        ? s.at !== 'world' && !fromTrunk && !fromMoped && !fromBoat
        : !this.room.world.openDoors.includes(apt) && !it.yard
    )
      return;
    this.set(item, { at: 'held', by: userId }, userId);
    if (
      it.kind === 'televisore' &&
      rollApartment(this.room.world.lootSeed, apt).resident === 'nonna'
    )
      this.room.trophies.give('tvNonna', userId);
    if (it.kind === 'cellulare') this.room.trophies.give('phone', userId);
    if (it.kind === 'termosifone') this.room.trophies.give('termosifone', userId);
    // staccato adesso dal muro
    if (it.kind === 'termosifone' && !s) this.room.shops.useTool(userId, RADIATOR.tool);
  }

  /** quello che viaggia sulla macchina: nel baule, o nel vano del furgone */
  aboard() {
    const { items } = this.room.world;
    return Object.keys(items).filter((id) => ['trunk', 'van'].includes(items[id]!.at));
  }

  /** è giorno: quello rimasto a bordo lontano da casa è perso, e non torna fuori dal mezzo riportato indietro */
  clearRides() {
    for (const item of this.aboard()) {
      this.room.world.items[item] = { at: 'held', by: LAKE };
      this.room.broadcast({ t: 'item', item, state: { at: 'held', by: LAKE }, by: LAKE });
    }
  }

  drop(userId: string, item: string, pos: Vec3) {
    const s = this.room.world.items[item];
    if (this.room.phase !== 'night' || s?.at !== 'held' || s.by !== userId || !isVec(pos)) return;
    this.set(item, { at: 'world', pos }, userId);
  }

  /** quello che userId aveva addosso cade a terra lì */
  dropAll(userId: string, pos: Vec3) {
    for (const [item, s] of Object.entries(this.room.world.items))
      if (s.at === 'held' && s.by === userId) this.set(item, { at: 'world', pos }, userId);
  }

  stash(userId: string, items: string[]) {
    const c = this.room.clients.get(userId);
    if (!c || this.room.phase !== 'night' || !inBase(c.state.pos)) return;
    let n = 0;
    for (const item of items) {
      const s = this.room.world.items[item];
      if (s?.at !== 'held' || s.by !== userId) continue;
      this.stashItem(item, userId);
      n++;
    }
    if (n) this.room.broadcast({ t: 'stashValue', value: this.room.world.stashValue });
  }

  stashItem(item: string, by: string) {
    const kind = itemKindOf(this.room.world.lootSeed, item)!;
    // la roba dei setup non si vende, e il samovar si conta a parte (finishHeist)
    if (kind === 'samovarOro') return this.set(item, { at: 'stash' }, by);
    const job = Object.hasOwn(JOB_ITEMS, item) ? JOB_ITEMS[item] : undefined;
    if (job) {
      this.set(item, { at: 'stash' }, by);
      return this.room.job.setupDone(job.what, by, job.way);
    }
    // il ricettatore si stufa: ogni pezzo dello stesso tipo (stanotte e nelle notti appena passate) vale meno
    const seen = (this.room.gang.market?.[kind] ?? 0) + (this.soldTonight[kind] ?? 0);
    this.room.world.stashValue += Math.round(ITEMS[kind].value / (1 + 0.2 * seen));
    this.soldTonight[kind] = (this.soldTonight[kind] ?? 0) + 1;
    this.stashedBy.push({ kind, by: this.room.names.get(by) ?? by });
    this.set(item, { at: 'stash' }, by);
  }

  set(item: string, state: ItemState, by: string) {
    this.room.world.items[item] = state;
    if (state.at === 'held') this.lastHolder.set(item, state.by);
    this.room.broadcast({ t: 'item', item, state, by });
    if (item === SAMOVAR_ITEM)
      this.room.heist?.samovarAt(state.at, state.at === 'world' && inBase(state.pos));
  }
}
