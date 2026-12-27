// I tre garage (shared/src/garage.ts): si parte dal box, si cresce uno alla volta, e le bande di prima non perdono niente.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  GARAGE_INFO,
  GARAGE_LEVELS,
  LUXURY,
  LUXURY_IDS,
  LUXURY_MODES,
  LUXURY_SOLD,
  RANKS,
  garageOf,
  inBase,
  tvTime,
  type GangState,
} from '@game/shared';
import { loadGang, resetGang } from '../src/gangs.js';
import { rooms } from '../src/game.js';
import { band, closeAll, saved, live } from './banco.js';

afterEach(closeAll);

const HOME = [-97, 0, 27];
const TOP = 1e6;

test('chi comincia ha il box; chi giocava già tiene l’officina', async () => {
  await band('vecchia', []);
  assert.equal(garageOf(loadGang('vecchia')), 2);
  assert.equal(garageOf(loadGang('nuova')), 1);
  const g = loadGang('vecchia');
  resetGang(g);
  assert.equal(garageOf(g), 1, 'la banda sciolta ricomincia dal box');
});

test('uno alla volta, coi soldi e il grado giusti', async () => {
  const cash = GARAGE_INFO[2].price + GARAGE_INFO[3].price;
  const start: Partial<GangState> = { garage: 1, money: cash, earned: 0 };
  const [a] = await band('cresce', ['a'], start);
  const grow = () => a!.say({ t: 'garage', action: { do: 'grow' } });
  a!.go(HOME);
  grow();
  assert.equal(saved('cresce').money, cash, 'senza grado niente');
  live('cresce').earned = RANKS[GARAGE_INFO[2].rank]!.at;
  grow();
  assert.deepEqual([saved('cresce').garage, saved('cresce').money], [2, GARAGE_INFO[3].price]);
  grow();
  assert.equal(saved('cresce').garage, 2, 'per il capannone il grado non basta');
  live('cresce').earned = TOP;
  live('cresce').money--;
  grow();
  assert.equal(saved('cresce').garage, 2, 'manca un leu');
  live('cresce').money++;
  a!.go([0, 0, 0]);
  grow();
  assert.equal(saved('cresce').garage, 2, 'da fuori no');
  a!.go(HOME);
  grow();
  grow();
  assert.deepEqual([saved('cresce').garage, saved('cresce').money], [3, 0]);
});

test('di notte i muratori non lavorano', async () => {
  const [a] = await band('notturna', ['a'], { garage: 1, money: 9999, earned: TOP });
  a!.go(HOME);
  a!.say({ t: 'role', role: 'forte' });
  a!.say({ t: 'start' });
  a!.say({ t: 'garage', action: { do: 'grow' } });
  assert.equal(garageOf(a!.lobby.gang), 1);
});

test('il salotto del capannone è base, il cortile lì davanti no', () => {
  assert.ok(inBase([-82, 0, 24]));
  assert.ok(!inBase([-82, 0, 31]));
  assert.ok(inBase([-95.5, 0, 31]));
});

test('il poster della capitana c’è già nel box, senza comprarlo', async () => {
  const [a] = await band('poster', ['a'], { garage: 1, money: 0 });
  a!.go(HOME);
  a!.say({ t: 'garage', action: { do: 'luxury', id: 'poster' } });
  assert.equal(a!.lobby.gang.luxury, undefined);
  a!.say({ t: 'garage', action: { do: 'deco', id: 'poster' } });
  a!.say({ t: 'garage', action: { do: 'deco', id: 'quadro' } });
  assert.deepEqual(rooms.get('poster')!.garage.state.deco, { poster: 1 });
});

test('gli abbellimenti: ognuno dal suo garage in su, una volta sola, coi soldi', async () => {
  for (const garage of GARAGE_LEVELS) {
    const open = LUXURY_SOLD.filter((id) => LUXURY[id].garage <= garage);
    assert.ok(open.length);
    const all = open.reduce((n, id) => n + LUXURY[id].price, 0);
    const [a] = await band(`lusso${garage}`, ['a'], { garage, money: all - 1 });
    a!.go(HOME);
    for (const id of [...LUXURY_IDS, LUXURY_IDS[0]!, 'toString'])
      a!.say({ t: 'garage', action: { do: 'luxury', id } });
    // manca un leu per l'ultimo
    assert.deepEqual(a!.lobby.gang.luxury, open.slice(0, -1));
    assert.equal(a!.lobby.gang.money, LUXURY[open.at(-1)!].price - 1);
  }
});

test('gli abbellimenti si usano solo se comprati e da dentro; i modi girano, le volte si contano', async () => {
  const [a] = await band('arredo', ['a'], { garage: 3, luxury: ['tv', 'acquario', 'biliardo'] });
  const deco = () => rooms.get('arredo')!.garage.state.deco;
  const use = (id: string) => a!.say({ t: 'garage', action: { do: 'deco', id } });
  a!.go([0, 0, 0]);
  use('tv');
  assert.deepEqual(deco(), {}, 'da fuori no');
  a!.go(HOME);
  use('neon');
  use('biliardo');
  use('toString');
  assert.deepEqual(deco(), {}, 'niente da usare');
  for (let i = 0; i < LUXURY_MODES.tv! + 1; i++) use('tv');
  for (let i = 0; i < 7; i++) use('acquario');
  assert.deepEqual(deco(), { tv: 1, acquario: 7 });
});

test('il televisore: un video per tutti, in pausa e avanti; coi canali se ne va', async () => {
  const [a, b] = await band('tele', ['a', 'b'], { garage: 3, luxury: ['tv'] });
  const state = () => rooms.get('tele')!.garage.state;
  const tv = (act: object) => a!.say({ t: 'garage', action: { do: 'tv', ...act } } as never);
  a!.go([0, 0, 0]);
  tv({ id: 'jNQXAC9IVRw' });
  assert.equal(state().tv, undefined, 'da fuori no');
  a!.go(HOME);
  b!.go(HOME);
  tv({ id: 'non un video' });
  assert.equal(state().tv, undefined);
  tv({ id: 'jNQXAC9IVRw' });
  assert.equal(state().tv!.id, 'jNQXAC9IVRw');
  tv({ skip: 40 });
  tv({ play: false });
  assert.ok(Math.abs(state().tv!.stop! - 40) < 1);
  tv({ skip: -15 });
  assert.ok(Math.abs(state().tv!.stop! - 25) < 1, 'in pausa si sposta e resta fermo');
  b!.say({ t: 'garage', action: { do: 'tv', play: true } });
  assert.ok(Math.abs(tvTime(state().tv!, Date.now()) - 25) < 1);
  a!.say({ t: 'garage', action: { do: 'deco', id: 'tv' } });
  assert.equal(state().tv, undefined);
  assert.equal(state().deco.tv ?? 0, 0);
  tv({ id: 'jNQXAC9IVRw' });
  tv({ off: true });
  assert.deepEqual([state().tv, state().deco.tv], [undefined, LUXURY_MODES.tv! - 1]);
});
