// Le richieste di Filipp (shared/src/wish.ts): ogni tanto cerca una cosa pesante, e la paga più del suo valore.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  CITY_SEED,
  ITEMS,
  MARKET_CASHIER,
  WISH_CUT,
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
import { band, closeAll, live, saved, start } from './banco.js';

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

test('una mattina scrive, e si legge nel riepilogo', async () => {
  const [a] = await band('scrive', ['a'], { garage: 1, money: 1e6 });
  for (let n = 0; n < 12 && !live('scrive').wish; n++) {
    start([a!]);
    rooms.get('scrive')!.dawn.finish();
  }
  const { wish } = live('scrive');
  assert.ok(wish);
  assert.equal(a!.lobby.lastNight!.wish, wish.kind);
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
