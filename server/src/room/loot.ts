import {
  type ItemKind,
  depotItem,
  itemValue,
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
  type ItemState,
} from '@game/shared';
import { isVec } from './kit.js';
import type { Room } from '../room.js';

/** chi «tiene» la roba affondata: nessun giocatore, così sparisce per tutti e all'alba è persa */
const LAKE = 'lago';
/** quanto si stufa il ricettatore a ogni pezzo uguale */
const BORED = 0.2;

/** La roba: chi la prende, dove la lascia, quanto vale alla base. */
export class Loot {
  constructor(private readonly room: Room) {}

  stashedBy: { kind: ItemKind; by: string; value: number }[] = [];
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
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (typeof item !== 'string') continue;
      const s = this.room.world.items[item];
      if (s?.at !== 'held' || s.by !== userId) continue;
      // quella della stash non si perde: di giorno la ripescano
      if (this.room.depot.out(item)) this.room.depot.back(item, userId);
      if (this.room.phase !== 'night') continue;
      this.sunk.set(item, userId);
      this.room.world.items[item] = { at: 'held', by: LAKE };
      this.room.broadcast({ t: 'item', item, state: { at: 'held', by: LAKE }, by: LAKE });
    }
  }

  pick(userId: string, item: string) {
    const it = itemOf(this.room.world.lootSeed, item);
    // di giorno si prende solo la roba della stash, e di notte quella sta ferma (depot.ts)
    const day = this.room.depot.out(item);
    if (!it || (depotItem(item) ? !day : this.room.phase !== 'night')) return;
    const s = this.room.world.items[item];
    const at = this.room.clients.get(userId)?.state.pos;
    if (day && !s && !(at && inBase(at))) return;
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
    // il termosifone ancora attaccato al muro: si stacca solo con la chiave a tubo (o da autista). Quello nella stash
    // è già staccato
    const who = this.room.clients.get(userId);
    if (
      !s &&
      !day &&
      it.kind === 'termosifone' &&
      (!who || !canUnbolt(who.state.role ?? null, gearOf(this.room.gang, userId)))
    )
      return;
    // si prende solo ciò che è a terra, o ancora al suo posto in un appartamento aperto (dal baule si tira giù: trunk.ts)
    const c = this.room.clients.get(userId);
    // la roba del cortile delle villette (yard) si prende anche con la casa chiusa
    // slegato dal motorino: da vicino, e solo da fermo
    const fromMoped =
      s?.at === 'moped' &&
      !this.room.bikes.moped.rider &&
      !!c &&
      this.room.bikes.nearMoped(c.state.pos);
    const fromBoat = s?.at === 'barca' && !!c && this.room.harbour.near(c.state.pos);
    const fromTub = s?.at === 'sidecar' && !!c && this.room.bikes.nearTub(c.state.pos, s.apt);
    if (
      s
        ? s.at !== 'world' && !fromMoped && !fromBoat && !fromTub
        : !this.room.world.openDoors.includes(apt) && !it.yard
    )
      return;
    // un attrezzo dimenticato: non è bottino, va a chi lo prende
    if (it.tool) {
      if (!s && this.room.shops.foundTool(userId, it.tool)) this.set(item, { at: 'stash' }, userId);
      return;
    }
    this.set(item, { at: 'held', by: userId }, userId);
    // dalla stash: non è stata rubata adesso, niente achievement e niente attrezzi consumati
    if (day) return;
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

  /** è giorno: quello rimasto a bordo lontano da casa è perso, e non torna fuori dal mezzo riportato indietro */
  clearRides() {
    const { items } = this.room.world;
    const tubs = Object.keys(items).filter((id) => items[id]!.at === 'sidecar');
    for (const item of [...this.room.trunk.items(), ...tubs]) {
      this.room.world.items[item] = { at: 'held', by: LAKE };
      this.room.broadcast({ t: 'item', item, state: { at: 'held', by: LAKE }, by: LAKE });
    }
  }

  /** si può muovere: tutto di notte, di giorno la roba della stash */
  live(item: unknown) {
    return this.room.phase === 'night' || this.room.depot.out(item);
  }

  drop(userId: string, item: string, pos: Vec3) {
    const s = this.room.world.items[item];
    if (!this.live(item) || s?.at !== 'held' || s.by !== userId || !isVec(pos)) return;
    this.set(item, { at: 'world', pos }, userId);
  }

  /** quello che userId aveva addosso cade a terra lì */
  dropAll(userId: string, pos: Vec3) {
    for (const [item, s] of Object.entries(this.room.world.items))
      if (s.at === 'held' && s.by === userId) this.set(item, { at: 'world', pos }, userId);
  }

  stash(userId: string, items: string[]) {
    const c = this.room.clients.get(userId);
    if (!c || !inBase(c.state.pos)) return;
    let n = 0;
    for (const item of items) {
      const s = this.room.world.items[item];
      if (s?.at !== 'held' || s.by !== userId) continue;
      // di giorno: rimessa nella stash
      if (this.room.depot.out(item)) this.room.depot.back(item, userId);
      if (this.room.phase !== 'night') continue;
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
    const value = itemValue(item, kind);
    this.room.world.stashValue += Math.round(value / (1 + BORED * seen));
    this.soldTonight[kind] = (this.soldTonight[kind] ?? 0) + 1;
    this.stashedBy.push({ kind, by: this.room.names.get(by) ?? by, value });
    this.set(item, { at: 'stash' }, by);
  }

  /** all'alba una parte è andata nella stash: i conti del ricettatore si rifanno su quello che resta */
  settle(sold: Loot['stashedBy']) {
    this.stashedBy = sold;
    this.soldTonight = {};
    this.room.world.stashValue = 0;
    for (const { kind, value } of sold) {
      const n = this.soldTonight[kind] ?? 0;
      const seen = (this.room.gang.market?.[kind] ?? 0) + n;
      this.room.world.stashValue += Math.round(value / (1 + BORED * seen));
      this.soldTonight[kind] = n + 1;
    }
  }

  set(item: string, state: ItemState, by: string) {
    this.room.world.items[item] = state;
    if (state.at === 'held') this.lastHolder.set(item, state.by);
    this.room.broadcast({ t: 'item', item, state, by });
    if (item === SAMOVAR_ITEM)
      this.room.heist?.samovarAt(state.at, state.at === 'world' && inBase(state.pos));
  }
}
