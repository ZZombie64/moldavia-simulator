// La stash del garage (shared/src/depot.ts): all'alba la roba pesante ci va da sola, di giorno si vende allo Sputnik.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  BASE_ZONE,
  CAR_HOME,
  DEPOT_SIZE,
  FENCE_CUT,
  ITEMS,
  MARKET_CASHIER,
  TRUNK_TAIL,
  depotId,
  depotItem,
  fitsTrunk,
  itemKindOf,
  sputnikPays,
  type GangState,
  type ItemKind,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { Player, band, closeAll, live, loot, saved, start } from './banco.js';

afterEach(closeAll);

const HOME = [(BASE_ZONE.x0 + BASE_ZONE.x1) / 2, 0, (BASE_ZONE.z0 + BASE_ZONE.z1) / 2];
const TAIL = [CAR_HOME.pos[0], 0, CAR_HOME.pos[2] + TRUNK_TAIL.berlina - 0.5];
const dawn = (room: string, allOut = false) => rooms.get(room)!.dawn.finish(allOut);
const at = (room: string, id: string) => rooms.get(room)!.world.items[id];
/** roba della notte messa dove si vuole, senza andarla a prendere */
function bring(room: string, n: number, state: 'trunk' | 'floor', heavy = true) {
  const { world } = rooms.get(room)!;
  const out: { id: string; kind: ItemKind; value: number }[] = [];
  for (const l of loot(world.lootSeed)) {
    if (out.length === n) break;
    if (world.items[l.id] || fitsTrunk(itemKindOf(world.lootSeed, l.id)!) !== heavy) continue;
    world.items[l.id] =
      state === 'trunk' ? { at: 'trunk' } : { at: 'world', pos: HOME as [number, number, number] };
    out.push(l);
  }
  assert.equal(out.length, n);
  return out;
}
const TV = depotId('televisore', 200, 1);
const RUG = depotId('tappeto', 100, 2);

test('dal baule e da terra, all’alba: tre nel box, quelle che valgono di più; il resto a Tolea', async () => {
  const [a] = await band('alba', ['a'], { garage: 1 });
  start([a!]);
  const big = [...bring('alba', 2, 'trunk'), ...bring('alba', 2, 'floor')];
  const small = bring('alba', 2, 'floor', false);
  dawn('alba');
  const gang = saved('alba');
  const best = big.map((x) => x.value).sort((x, y) => y - x);
  assert.equal(DEPOT_SIZE[1], 3);
  assert.deepEqual(
    gang.depot!.map((id) => depotItem(id)!.value),
    best.slice(0, 3),
  );
  const night = a!.lobby.lastNight!;
  assert.equal(night.kept!.length, 3);
  assert.equal(night.stashed.length, 3, 'l’altra e la roba piccola si vendono');
  const sold = [...best.slice(3), ...small.map((x) => x.value)].reduce((x, y) => x + y, 0);
  assert.ok(night.worth! <= sold && night.worth! > sold * 0.6);
  assert.equal(gang.money, Math.round(night.worth! * FENCE_CUT));
  assert.ok(gang.earned! > gang.money, 'per il grado conta anche quella nella stash');

  // la notte dopo è piena: si vende tutto
  start([a!]);
  bring('alba', 2, 'trunk');
  dawn('alba');
  assert.equal(saved('alba').depot!.length, 3);
  assert.equal(a!.lobby.lastNight!.kept, undefined);
  assert.equal(a!.lobby.lastNight!.stashed.length, 2);
});

test('la macchina lontana, o tutti presi: niente nella stash', async () => {
  const [a] = await band('fuori', ['a'], { garage: 2, money: 5000 });
  start([a!]);
  bring('fuori', 2, 'trunk');
  rooms.get('fuori')!.car.pos = [0, 0.6, 0];
  dawn('fuori');
  assert.equal(saved('fuori').depot, undefined);
  live('fuori').depot = [TV];
  start([a!]);
  bring('fuori', 2, 'floor');
  dawn('fuori', true);
  assert.deepEqual(saved('fuori').depot, [TV], 'quella di prima la milizia non la trova');
});

test('di giorno: dallo scaffale allo Sputnik, che paga più di Tolea; uno alla volta e una volta sola', async () => {
  const [a, b] = await band('vendi', ['a', 'b'], { garage: 1, depot: [TV, RUG] });
  const sell = (p: Player, item = TV) => p.say({ t: 'depotSell', item });
  a!.go([0, 0, 0]);
  a!.say({ t: 'pick', item: TV });
  assert.equal(at('vendi', TV), undefined, 'si prende solo in garage');
  a!.go(HOME);
  a!.say({ t: 'pick', item: TV });
  b!.go(HOME);
  b!.say({ t: 'pick', item: TV });
  assert.deepEqual(at('vendi', TV), { at: 'held', by: 'a' });
  sell(a!);
  assert.equal(live('vendi').money, 0, 'solo al bancone');
  a!.go(MARKET_CASHIER);
  b!.go(MARKET_CASHIER);
  sell(b!);
  assert.equal(live('vendi').money, 0, 'solo chi ce l’ha in mano');
  sell(a!);
  sell(a!);
  assert.equal(saved('vendi').money, 180);
  assert.equal(sputnikPays(TV), 180);
  assert.ok(sputnikPays(TV) > 200 * FENCE_CUT);
  assert.deepEqual(saved('vendi').depot, [RUG]);
  sell(a!, depotId('televisore', 99999, 7));
  assert.equal(saved('vendi').money, 180, 'la roba inventata non si vende');
});

test('il termosifone nella stash è già staccato: lo prende chiunque, senza chiave a tubo', async () => {
  const IRON = depotId('termosifone', 150, 1);
  const [a] = await band('ghisa', ['a'], { garage: 1, depot: [IRON] });
  a!.go(HOME);
  a!.say({ t: 'pick', item: IRON });
  assert.deepEqual(at('ghisa', IRON), { at: 'held', by: 'a' });
  a!.go(MARKET_CASHIER);
  a!.say({ t: 'depotSell', item: IRON });
  assert.equal(saved('ghisa').money, 135);
});

test('di giorno si carica nel baule, si posa e si rimette a posto; la sera torna tutta sullo scaffale', async () => {
  const [a] = await band('giro', ['a'], { garage: 1, depot: [TV, RUG] });
  a!.go(HOME);
  a!.say({ t: 'pick', item: TV });
  a!.say({ t: 'stash', items: [TV] });
  assert.equal(at('giro', TV), undefined, 'rimessa a posto');
  a!.say({ t: 'pick', item: TV });
  a!.go(TAIL);
  a!.say({ t: 'trunk', act: 'load', item: TV });
  assert.deepEqual(at('giro', TV), { at: 'trunk' });
  a!.say({ t: 'trunk', act: 'unload' });
  assert.equal(at('giro', TV)!.at, 'world');
  a!.say({ t: 'pick', item: TV });
  a!.say({ t: 'sink', items: [TV] });
  assert.equal(at('giro', TV), undefined, 'nel lago non si perde');
  a!.go(HOME);
  a!.say({ t: 'pick', item: TV });
  start([a!]);
  assert.equal(at('giro', TV), undefined);
  a!.go(HOME);
  a!.say({ t: 'pick', item: TV });
  assert.equal(at('giro', TV), undefined, 'di notte non si tocca');
  dawn('giro');
  assert.deepEqual(saved('giro').depot, [TV, RUG]);
});

test('di giorno la roba della notte prima non si muove', async () => {
  const [a] = await band('ieri', ['a'], { garage: 1 });
  start([a!]);
  const [x] = bring('ieri', 1, 'floor', false);
  rooms.get('ieri')!.world.items[x!.id] = { at: 'held', by: 'a' };
  a!.go([0, 0, 0]);
  dawn('ieri');
  a!.say({ t: 'drop', item: x!.id, pos: [0, 0, 0] });
  assert.equal(at('ieri', x!.id)!.at, 'held');
});

test('cauzione e quota: se la cassa non basta lo Zio Tolea si prende la stash, e non è la fine', async () => {
  const rich: Partial<GangState> = {
    garage: 1,
    money: 0,
    depot: [depotId('server', 5000, 1), RUG],
  };
  const [a] = await band('cella', ['a'], rich);
  start([a!]);
  rooms.get('cella')!.takeOut('a', 'm0', false);
  dawn('cella', true);
  assert.equal(a!.lobby.lastNight!.gameOver, false);
  assert.ok((saved('cella').depot ?? []).length < 2);

  const quota = { week: 0, night: 6, paid: 0, streak: 0, crew: 1, warned: true as const };
  const [b] = await band('quota', ['b'], { ...rich, quota });
  start([b!]);
  dawn('quota');
  assert.equal(b!.lobby.lastNight!.quota!.end, undefined, 'c’è ancora un giorno per vendere');
  start([b!]);
  assert.equal(live('quota').quota!.week, 1);
  assert.ok(live('quota').money >= 0);
});

test('due quote mancate: la roba di stanotte è persa, non «nella stash»', async () => {
  const quota = { week: 9, night: 6, paid: 0, streak: 0, crew: 4, warned: true as const };
  const [a] = await band('fine', ['a'], { garage: 1, money: 0, quota });
  start([a!]);
  const [x] = bring('fine', 1, 'trunk');
  dawn('fine');
  const night = a!.lobby.lastNight!;
  assert.equal(night.gameOver, true);
  assert.equal(night.kept, undefined);
  assert.deepEqual(
    night.lost.map((l) => l.kind),
    [itemKindOf(rooms.get('fine')!.world.lootSeed, x!.id)],
  );
});

test('i valori delle cose nella stash tornano interi', () => {
  for (const kind of Object.keys(ITEMS) as ItemKind[])
    assert.equal(depotItem(depotId(kind, 123, 4))!.value, 123);
  for (const bad of ['deposito:televisore', 'deposito:televisore:-5:1', 'a1-2-L:3', ''])
    assert.equal(depotItem(bad), null);
});
