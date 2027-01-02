import {
  MONEY_STEPS,
  type NightSummary,
  inBase,
  MOPED_HOME,
  itemKindOf,
  ITEMS,
  FENCE_CUT,
  BAIL,
  FUNERAL,
  NAVI_SHORE_X,
  TOW_PRICE,
  rankOf,
  APT_ID,
  buildingOf,
  aptOfKey,
  SEAL_NIGHTS,
  type ItemKind,
} from '@game/shared';
import { saveGangs } from '../gangs.js';
import type { Room } from '../room.js';

/** L’alba: si vende, si paga, si fa il resoconto. */
export class Dawn {
  constructor(private readonly room: Room) {}

  /** gli achievement che si decidono all'alba: soldi, chi scappa, l'allarme, quanto si è venduto */
  private award(earned: number, arrested: number, kept: readonly { by: string }[]) {
    const by = [...this.room.clients.keys()][0] ?? '';
    // chi ha portato a casa (il primo che ha depositato), se no chiunque
    const first = (this.room.loot.stashedBy[0] ?? kept[0])?.by;
    const who = [...this.room.clients].find(([, c]) => c.state.name === first)?.[0] ?? by;
    this.money(earned, who);
    if (earned >= 500 && this.room.alarm.peak < 50) this.room.trophies.give('nessunoVisto', who);
    const free = [...this.room.clients].filter(([, c]) => !c.state.arrested);
    if (free.length === 1 && arrested >= 1) this.room.trophies.give('unoScappa', free[0]![0]);
    // la pelliccia della nonna venduta: il merito è di chi l'ha portata
    const fur = this.room.loot.stashedBy.find((s) => s.kind === 'pelliccia');
    if (fur && earned > 0)
      this.room.trophies.give(
        'pelliccia',
        [...this.room.clients].find(([, c]) => c.state.name === fur.by)?.[0] ?? who,
      );
    if (this.room.loot.stashedBy.length)
      this.room.trophies.tally('sold', who, this.room.loot.stashedBy.length);
  }

  /** quanto si è portato a casa in una volta: vale anche il colpo in banca (job.ts) */
  money(earned: number, who: string) {
    if (earned > 0) this.room.trophies.give('primoColpo', who);
    for (const [id, need] of MONEY_STEPS) if (earned >= need) this.room.trophies.give(id, who);
  }

  /** All'alba: si vende ciò che è nella base, si perde ciò che è rimasto fuori. */
  finish(allOut = false) {
    if (this.room.heist && this.room.phase === 'night') return this.room.job.finish(false);
    const lost: NightSummary['lost'] = [];
    const gone = (item: string, by: string) =>
      lost.push({
        kind: itemKindOf(this.room.world.lootSeed, item)!,
        by: this.room.names.get(by) ?? by,
      });
    for (const [item, s] of Object.entries(this.room.world.items)) {
      // la roba trascinata dentro la base e lasciata a terra conta come depositata
      if (s.at === 'world' && !allOut && inBase(s.pos)) {
        this.room.loot.stashItem(item, this.room.loot.lastHolder.get(item) ?? '');
        continue;
      }
      // nel baule, o nel vano del furgone: vale anche parcheggiato lì davanti
      if (s.at === 'trunk') {
        const by = this.room.loot.lastHolder.get(item) ?? '';
        if (!allOut && this.room.trunk.home()) this.room.loot.stashItem(item, by);
        else gone(item, by);
        continue;
      }
      // legato sul motorino riportato al garage (dentro, o al suo posto lì davanti)
      if (s.at === 'moped') {
        const by = this.room.loot.lastHolder.get(item) ?? '';
        const [x, , z] = this.room.bikes.moped.pos;
        const home = Math.hypot(x - MOPED_HOME.pos[0], z - MOPED_HOME.pos[2]) < 8;
        if (!allOut && (home || inBase(this.room.bikes.moped.pos)))
          this.room.loot.stashItem(item, by);
        else gone(item, by);
        continue;
      }
      // rimasto sulla barca: è perso
      if (s.at === 'barca') {
        gone(item, this.room.loot.lastHolder.get(item) ?? '');
        continue;
      }
      // nel sidecar: vale se la moto è tornata al garage
      if (s.at === 'sidecar') {
        const by = this.room.loot.lastHolder.get(item) ?? '';
        if (!allOut && this.room.bikes.tubHome(s.apt)) this.room.loot.stashItem(item, by);
        else gone(item, by);
        continue;
      }
      if (s.at !== 'held') continue;
      const c = this.room.clients.get(s.by);
      if (c && inBase(c.state.pos)) this.room.loot.stashItem(item, s.by);
      else gone(item, this.room.loot.sunk.get(item) ?? s.by);
    }
    // la moto col sidecar guidata fino alla base: si vende come la roba grossa
    const sc = this.room.bikes.sidecar;
    if (sc?.pos && !allOut && inBase(sc.pos)) {
      const seen =
        (this.room.gang.market?.motoSidecar ?? 0) + (this.room.loot.soldTonight.motoSidecar ?? 0);
      this.room.world.stashValue += Math.round(ITEMS.motoSidecar.value / (1 + 0.2 * seen));
      this.room.loot.soldTonight.motoSidecar = (this.room.loot.soldTonight.motoSidecar ?? 0) + 1;
      this.room.loot.stashedBy.push({
        kind: 'motoSidecar',
        by: this.room.names.get(sc.rider ?? '') ?? '',
        value: ITEMS.motoSidecar.value,
      });
    }
    this.room.bikes.sidecar = null;
    this.room.harbour.boat = null;
    // quello che è stato rubato conta tutto per il grado, anche se va nella stash e diventa soldi dopo
    const stolen = allOut ? 0 : Math.round(this.room.world.stashValue * FENCE_CUT);
    const { kept, sold } = this.room.depot.keep(allOut ? [] : this.room.loot.stashedBy);
    if (kept.length) this.room.loot.settle(sold);
    this.room.job.setups = null;
    // banda arrestata al completo: la milizia sequestra anche la base (non la stash: quella è nascosta bene)
    const earned = allOut ? 0 : Math.round(this.room.world.stashValue * FENCE_CUT);
    const out = [...this.room.clients.values()].filter((c) => c.state.arrested);
    const dead = out.filter((c) => c.state.dead).map((c) => c.state.name);
    const arrested = out.filter((c) => !c.state.dead).map((c) => c.state.name);
    // in cella tutti e la cassa non basta: prima ci si gioca la stash
    const short = arrested.length * BAIL - this.room.gang.money - earned;
    if (allOut && short > 0) this.room.depot.cover(short);
    // game over (si perde tutto) solo se sono stati presi TUTTI e la cassa non copre la cauzione; se no si paga
    // quello che c'è e si va avanti
    const purse = this.room.gang.money + earned;
    const caught = allOut && arrested.length * BAIL > purse;
    const bail = Math.min(purse, arrested.length * BAIL);
    const night = this.room.gang.nights + 1;
    // i funerali li paga la cassa finché ce n'è: non sciolgono la banda
    const funerals = Math.min(purse - bail, dead.length * FUNERAL);
    // la macchina rimasta di là dal lago: lo Zio Tolea la riporta, per quello che c'è in cassa
    const tow =
      !caught && this.room.car.pos[0] > NAVI_SHORE_X
        ? Math.min(purse - bail - funerals, TOW_PRICE)
        : undefined;
    const total = purse - bail - funerals - (tow ?? 0);
    const rankWas = rankOf(this.room.gang);
    if (caught) {
      // nessuno paga la cauzione: la banda si scioglie e si ricomincia da zero
      // con la banda se ne vanno anche gli achievement e i conti per prenderli (deciso da Phil, 15 dicembre)
      this.room.disband();
    } else {
      this.room.gang.earned = (this.room.gang.earned ?? 0) + stolen;
      this.room.depot.store(kept);
      this.room.gang.money = total;
      delete this.room.gang.bridge;
      delete this.room.gang.shiftTip;
      delete this.room.gang.bribe;
      this.room.gang.nights = night;
      // i palazzi rapinati restano in allarme per due notti; il ricettatore dimentica a metà ogni notte
      const hot: Record<string, number> = {};
      for (const [b, n] of Object.entries(this.room.gang.hot ?? {})) if (n > 1) hot[b] = n - 1;
      for (const d of this.room.world.openDoors) if (APT_ID.test(d)) hot[buildingOf(d)] = 2;
      // e quelli che hanno chiamato la milizia
      for (const b of this.room.alarm.callers()) hot[b] = 2;
      this.room.gang.hot = hot;
      // i sigilli: prima cala chi c'era, poi si aggiungono le case coi morti di stanotte (tre notti piene)
      const sealed: Record<string, number> = {};
      for (const [a, n] of Object.entries(this.room.gang.sealed ?? {}))
        if (n > 1) sealed[a] = n - 1;
      for (const [a, m] of Object.entries(this.room.world.rmode))
        if (m.mode === 'morto') sealed[aptOfKey(a)] = SEAL_NIGHTS;
      this.room.gang.sealed = sealed;
      const market: Partial<Record<ItemKind, number>> = {};
      for (const [k, n] of Object.entries(this.room.gang.market ?? {}) as [ItemKind, number][])
        if (n / 2 >= 0.5) market[k] = n / 2;
      for (const [k, n] of Object.entries(this.room.loot.soldTonight) as [ItemKind, number][])
        market[k] = (market[k] ?? 0) + n;
      this.room.gang.market = market;
    }
    // coi soldi della notte in cassa: alla settima si chiude la settimana (quota.ts)
    const quota = caught ? undefined : this.room.quota.dawn();
    const gameOver = caught || quota?.end === 'fine';
    if (gameOver && !caught) this.room.disband();
    // la banda si è sciolta: la roba appena messa nella stash è persa col resto
    if (gameOver) lost.push(...kept.splice(0).map(({ kind, by }) => ({ kind, by })));
    const wish = gameOver ? undefined : this.room.depot.askAgain();
    if (!gameOver) this.award(stolen, arrested.length, kept);
    saveGangs();
    this.room.lastNight = {
      at: Date.now(),
      night,
      stashed: this.room.loot.stashedBy,
      kept: kept.length ? kept : undefined,
      lost,
      worth: allOut ? undefined : this.room.world.stashValue,
      earned,
      arrested,
      dead,
      quota,
      wish,
      funerals: caught ? 0 : funerals,
      promoted: !gameOver && rankOf(this.room.gang) > rankWas ? rankOf(this.room.gang) : undefined,
      bail: caught ? 0 : bail,
      tow,
      allOut,
      gameOver,
    };
    this.room.backToDay();
  }
}
