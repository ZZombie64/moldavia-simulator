import {
  CASHIER_NAME,
  CITY_SEED,
  DEPOT_SIZE,
  FENCE_CUT,
  ITEMS,
  L,
  T,
  canWish,
  depotId,
  depotItem,
  fitsTrunk,
  garageOf,
  gangSeed,
  nearCashier,
  filippPays,
  newWish,
  type ItemKind,
} from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

interface Brought {
  kind: ItemKind;
  by: string;
  value: number;
}

/**
 * La stash del garage (shared/src/depot.ts). Nel salvataggio c'è l'elenco (`gang.depot`); di giorno, dove sta ogni cosa lo
 * dice `world.items`, come per la roba della notte: senza niente scritto è sullo scaffale. Uscendo ci torna da sola.
 */
export class Depot {
  constructor(private readonly room: Room) {}

  private get items() {
    return this.room.gang.depot ?? [];
  }

  /** è roba della stash, e di giorno: si può prendere, posare e caricare */
  out(item: unknown): item is string {
    return this.room.phase === 'lobby' && typeof item === 'string' && this.items.includes(item);
  }

  /**
   * L'alba: della roba pesante riportata va sullo scaffale quella che vale di più, finché ci sta. Torna quella tenuta e
   * quella che resta allo Zio Tolea
   */
  keep(brought: readonly Brought[]) {
    const free = DEPOT_SIZE[garageOf(this.room.gang)] - this.items.length;
    const kept = brought
      // la moto col sidecar non si porta a mano: quella si vende e basta
      .filter((b) => fitsTrunk(b.kind) && b.kind !== 'motoSidecar')
      .sort((a, b) => b.value - a.value)
      .slice(0, Math.max(0, free));
    return { kept, sold: brought.filter((b) => !kept.includes(b)) };
  }
  store(kept: readonly Brought[]) {
    let n = Math.max(0, ...this.items.map((id) => Number(id.split(':').at(-1))));
    if (kept.length)
      this.room.gang.depot = [...this.items, ...kept.map((k) => depotId(k.kind, k.value, ++n))];
  }

  /** a Filipp, al bancone dello Sputnik: quello che uno ha in mano */
  sell(userId: string, item: unknown) {
    const c = this.room.clients.get(userId);
    if (!c || !this.out(item)) return;
    const s = this.room.world.items[item];
    if (s?.at !== 'held' || s.by !== userId || !nearCashier(c.state.pos)) return;
    const { kind } = depotItem(item)!;
    const paid = filippPays(item, this.room.gang);
    const wished = kind === this.room.gang.wish?.kind;
    if (wished) delete this.room.gang.wish;
    this.room.gang.money += paid;
    this.remove(item);
    this.room.loot.set(item, { at: 'stash' }, userId);
    this.room.trophies.tally('sold', userId, 1);
    saveGangs();
    const { name } = c.state;
    this.room.toast(
      T(() =>
        L(
          `${name} ha venduto a ${CASHIER_NAME}: ${ITEMS[kind].name} (+${paid} lei${wished ? ', era quello che cercava' : ''})`,
          `${name} sold to ${CASHIER_NAME}: ${ITEMS[kind].name} (+${paid} lei${wished ? ', just what he was after' : ''})`,
          `${name} ha vendido a ${CASHIER_NAME}: ${ITEMS[kind].name} (+${paid} lei${wished ? ', justo lo que buscaba' : ''})`,
        ),
      ),
    );
    this.room.broadcastLobby();
  }

  private remove(item: string) {
    this.room.gang.depot = this.items.filter((id) => id !== item);
  }

  /** rimessa sullo scaffale */
  back(item: string, by: string) {
    delete this.room.world.items[item];
    this.room.broadcast({ t: 'item', item, state: null, by });
  }

  /** quanto se ne fa ancora in tutto, portandola allo Sputnik */
  worth() {
    // di quello che cerca ne compra uno solo a prezzo pieno
    const { wish } = this.room.gang;
    const best = this.items
      .filter((id) => depotItem(id)?.kind === wish?.kind)
      .sort((a, b) => depotItem(b)!.value - depotItem(a)!.value)[0];
    return this.items.reduce((n, id) => n + filippPays(id, id === best ? { wish } : {}), 0);
  }

  /**
   * È passata una notte: il biglietto di Filipp ne ha una di meno, e scaduto se ne va. Se non ce n'era uno, ogni tanto ne
   * scrive uno nuovo: torna che cosa cerca
   */
  askAgain(): ItemKind | undefined {
    const { gang } = this.room;
    if (gang.wish) {
      if (gang.wish.nights > 0) gang.wish = { ...gang.wish, nights: gang.wish.nights - 1 };
      else delete gang.wish;
      return;
    }
    if (!canWish(gang)) return;
    const wish = newWish(gangSeed(CITY_SEED, gang), gang);
    if (!wish) return;
    gang.wish = wish;
    gang.wishAt = gang.nights;
    return wish.kind;
  }

  /**
   * In cassa manca qualcosa che non può mancare (la cauzione di tutti, la quota): lo Zio Tolea si compra al suo prezzo la
   * roba della stash, da quella che vale meno, finché basta. Torna quanto ha messo in cassa
   */
  cover(need: number) {
    let got = 0;
    const cheap = [...this.items].sort((a, b) => depotItem(a)!.value - depotItem(b)!.value);
    if (cheap.reduce((n, id) => n + this.fence(id), 0) < need) return 0;
    for (const id of cheap) {
      if (got >= need) break;
      got += this.fence(id);
      this.remove(id);
    }
    if (got) {
      this.room.gang.money += got;
      this.room.toast(
        T(() =>
          L(
            `In cassa non bastava: lo Zio Tolea si è preso roba dalla stash per ${got} lei.`,
            `The cash box came up short: Uncle Tolea took ${got} lei of stuff from the stash.`,
            `En la caja no alcanzaba: el tío Tolea se ha quedado cosas del alijo por ${got} lei.`,
          ),
        ),
      );
    }
    return got;
  }
  private fence(id: string) {
    return Math.round(depotItem(id)!.value * FENCE_CUT);
  }
}
