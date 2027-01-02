// Le richieste di Filipp (shared/src/wish.ts): ogni tanto cerca una cosa pesante, e la paga più del suo valore.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  CITY_SEED,
  FILIPP_WAITS,
  ITEMS,
  MARKET_CASHIER,
  WEEK_NIGHTS,
  WISH_CUT,
  WISH_FIRST,
  WISH_NIGHTS,
  depotId,
  depotItem,
  fitsTrunk,
  gangSeed,
  hasKind,
  newWish,
  openHomes,
  rollApartment,
  sputnikPays,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { band, closeAll, live, pass, saved, start } from './banco.js';

afterEach(closeAll);

const TV = depotId('televisore', 260, 1);
const TV2 = depotId('televisore', 312, 2);
const seeds = Array.from({ length: 300 }, (_, nights) =>
  gangSeed(CITY_SEED, { nights, earned: nights * 900 }),
);

test('circa una volta su due scrive, e chiede solo roba pesante che si trova', () => {
  const got = seeds.map((s) => ({ s, w: newWish(s) })).filter((x) => x.w);
  assert.ok(got.length > 110 && got.length < 190, `${got.length} su 300`);
  assert.ok(new Set(got.map((x) => x.w!.kind)).size >= 5, 'non sempre la stessa');
  for (const { s, w } of got) {
    assert.ok(fitsTrunk(w!.kind) && ITEMS[w!.kind].value > 0);
    assert.equal(w!.nights, WISH_NIGHTS);
    assert.ok(
      openHomes(s).some((h) => hasKind(rollApartment(s, h), w!.kind)),
      `${w!.kind}: stanotte non c’è da nessuna parte`,
    );
  }
});

test('non chiede quello che è già nella stash', () => {
  for (const s of seeds) assert.notEqual(newWish(s, { depot: [TV] })?.kind, 'televisore');
});

test('il biglietto resta tre notti, più il giorno dopo per portargliela; poi se ne va', async () => {
  const [a] = await band('scade', ['a'], { garage: 1, money: 1e5 });
  live('scade').wish = { kind: 'televisore', nights: WISH_NIGHTS };
  for (let left = WISH_NIGHTS - 1; left >= 0; left--) {
    start([a!]);
    rooms.get('scade')!.dawn.finish();
    assert.deepEqual(saved('scade').wish, { kind: 'televisore', nights: left });
    assert.equal(a!.lobby.lastNight!.wish, undefined, 'non è una novità');
  }
  start([a!]);
  rooms.get('scade')!.dawn.finish();
  assert.equal(saved('scade').wish, undefined);
});

/** una notte a vuoto, senza il conto della quota: qui non c'entra */
const dawn = (room: string, a: Awaited<ReturnType<typeof band>>[number]) => {
  delete live(room).quota;
  start([a!]);
  rooms.get(room)!.dawn.finish();
};

test('scrive al massimo una volta a settimana, mai il primo giorno, e si legge nel riepilogo', async () => {
  const [a] = await band('scrive', ['a'], { garage: 1, money: 1e6 });
  assert.equal(a!.lobby.filipp, undefined);
  const wrote: number[] = [];
  for (let n = 0; n < 60; n++) {
    dawn('scrive', a!);
    const news = a!.lobby.lastNight!.wish;
    // viene al garage solo la mattina che scrive
    assert.equal(!!a!.lobby.filipp, !!news);
    if (!news) continue;
    assert.equal(live('scrive').wish!.kind, news);
    wrote.push(live('scrive').nights);
  }
  assert.ok(wrote.length >= 4, `${wrote.length} in 60 notti`);
  assert.ok(wrote[0]! >= WISH_FIRST, `la prima: notte ${wrote[0]}`);
  wrote.slice(1).forEach((n, i) => assert.ok(n - wrote[i]! >= WEEK_NIGHTS, wrote.join(' ')));
});

test('riparte quando l’hanno visto tutti, e chi non guarda lo fa aspettare solo un po’', async () => {
  const [a, b] = await band('torna', ['a', 'b'], { garage: 1, money: 1e6 });
  const room = rooms.get('torna')!;
  const comes = () => {
    live('torna').wish = { kind: 'televisore', nights: WISH_NIGHTS };
    room.lastNight = { ...room.lastNight!, wish: 'televisore' };
    room.backToDay();
  };
  comes();
  assert.deepEqual(a!.lobby.filipp, {});
  const t0 = Date.now();
  a!.say({ t: 'filippSeen' });
  assert.equal(b!.lobby.filipp!.leaves, t0 + FILIPP_WAITS);
  pass(5);
  a!.say({ t: 'filippSeen' });
  assert.equal(b!.lobby.filipp!.leaves, t0 + FILIPP_WAITS, 'due volte non conta');
  b!.say({ t: 'filippSeen' });
  assert.equal(a!.lobby.filipp!.leaves, Date.now());
  // uno non risponde: quando arriva tardi lui è già partito, e non torna indietro
  comes();
  const t1 = Date.now();
  a!.say({ t: 'filippSeen' });
  pass(60);
  b!.say({ t: 'filippSeen' });
  assert.equal(a!.lobby.filipp!.leaves, t1 + FILIPP_WAITS);
  start([a!, b!]);
  assert.equal(a!.lobby.filipp, undefined);
});

test('la paga una volta e mezzo, una sola: la seconda al prezzo di sempre', async () => {
  const [a] = await band('vende', ['a'], { garage: 1, money: 0, depot: [TV, TV2] });
  live('vende').wish = { kind: 'televisore', nights: 1 };
  const sell = (id: string) => {
    const was = live('vende').money;
    rooms.get('vende')!.world.items[id] = { at: 'held', by: 'a' };
    a!.go(MARKET_CASHIER);
    a!.say({ t: 'depotSell', item: id });
    return live('vende').money - was;
  };
  const worth = Math.round(312 * WISH_CUT) + sputnikPays(TV);
  assert.equal(rooms.get('vende')!.depot.worth(), worth, 'la quota conta quello che si può fare');
  assert.equal(sell(TV2), Math.round(depotItem(TV2)!.value * WISH_CUT));
  assert.equal(saved('vende').wish, undefined);
  assert.equal(sell(TV), sputnikPays(TV));
});
