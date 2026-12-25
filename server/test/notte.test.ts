// La notte dall'inizio alla fine: si parte, si ruba, si vende, si finisce dentro.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AWAY_MS,
  BAIL,
  BASE_ZONE,
  FENCE_CUT,
  ITEMS,
  NIGHT_REAL_MS,
  ROLES,
  rollApartment,
} from '@game/shared';
import { Player, band, pass, saved, until } from './banco.js';

const HOME = [(BASE_ZONE.x0 + BASE_ZONE.x1) / 2, 0, (BASE_ZONE.z0 + BASE_ZONE.z1) / 2];
const AWAY = [0, 0, 0];
const NIGHT_S = NIGHT_REAL_MS / 1000;

/** tutti scelgono un ruolo, sono pronti, e il primo dà il via */
function start(all: Player[]) {
  all.forEach((p, i) => {
    p.say({ t: 'role', role: ROLES[i]! });
    p.say({ t: 'ready', ready: true });
  });
  all[0]!.say({ t: 'start' });
  assert.equal(all[0]!.lobby.phase, 'night');
}
/** la roba che si prende senza attrezzi, casa per casa */
function* loot(seed: number) {
  for (let b = 0; b < 12; b++)
    for (let f = 1; f < 5; f++)
      for (const side of ['L', 'R']) {
        const apt = `a${b}-${f}-${side}`;
        for (const it of rollApartment(seed, apt).items)
          if (!it.secret && it.drawer === undefined && !it.carried && it.kind !== 'termosifone')
            yield { apt, id: it.id, value: ITEMS[it.kind].value, kind: it.kind };
      }
}

test('si parte solo tutti insieme, e il via lo dà il capo', async () => {
  const [a, b] = await band('via', ['a', 'b']);
  a!.say({ t: 'role', role: ROLES[0]! });
  b!.say({ t: 'role', role: ROLES[0]! });
  assert.ok(b!.last('error'), 'due con lo stesso ruolo');
  a!.say({ t: 'start' });
  assert.equal(a!.lobby.phase, 'lobby');
  b!.say({ t: 'role', role: ROLES[1]! });
  b!.say({ t: 'ready', ready: true });
  b!.say({ t: 'start' });
  assert.equal(a!.lobby.phase, 'lobby', 'chi non è il capo non fa partire niente');
  a!.say({ t: 'start' });
  assert.equal(a!.lobby.phase, 'night');
});

test('quello che è in garage si vende, quello che è fuori si perde', async () => {
  const [a, b] = await band('bottino', ['a', 'b']);
  start([a!, b!]);
  const [x, y] = [...loot(a!.world.lootSeed)].filter(
    (it, i, all) => all.findIndex((o) => o.kind === it.kind) === i,
  );
  a!.say({ t: 'pick', item: x!.id });
  a!.go(HOME);
  a!.say({ t: 'stash', items: [x!.id] });
  assert.equal(a!.last('stashValue'), undefined, 'la porta è ancora chiusa');

  a!.say({ t: 'open', door: x!.apt });
  b!.say({ t: 'open', door: y!.apt });
  a!.say({ t: 'pick', item: x!.id });
  b!.say({ t: 'pick', item: x!.id });
  b!.say({ t: 'pick', item: y!.id });
  a!.go(AWAY);
  a!.say({ t: 'stash', items: [x!.id] });
  assert.equal(a!.last('stashValue'), undefined, 'si deposita solo in garage');
  a!.go(HOME);
  b!.go(AWAY);
  a!.say({ t: 'stash', items: [x!.id, y!.id] });
  assert.equal(a!.last('stashValue')!.value, x!.value, 'si deposita solo la propria roba');

  pass(NIGHT_S + 1);
  const night = a!.lobby.lastNight!;
  assert.equal(a!.lobby.phase, 'lobby', 'all’alba si torna di giorno');
  assert.equal(night.earned, Math.round(x!.value * FENCE_CUT));
  assert.deepEqual(night.lost, [{ kind: y!.kind, by: 'b' }]);
  assert.equal(saved('bottino').money, night.earned);
  assert.equal(saved('bottino').nights, 1);
});

test('presi tutti: con la cauzione si va avanti, senza si ricomincia da zero', async () => {
  for (const money of [BAIL * 2 + 50, BAIL]) {
    const [a, b] = await band(`dentro${money}`, ['a', 'b'], { money, nights: 4, earned: 900 });
    start([a!, b!]);
    b!.say({ t: 'arrest', id: 'a', by: 'm0' });
    assert.equal(b!.last('arrested'), undefined, 'gli arresti li dice solo il capo');
    a!.say({ t: 'arrest', id: 'b', by: 'm0' });
    a!.say({ t: 'arrest', id: 'a', by: 'm0' });
    pass(6);
    assert.equal(a!.lobby.phase, 'lobby');
    const broke = money < BAIL * 2;
    assert.equal(a!.lobby.lastNight!.gameOver, broke);
    assert.equal(saved(`dentro${money}`).money, broke ? 0 : 50);
    assert.equal(saved(`dentro${money}`).nights, broke ? 0 : 5);
  }
});

test('il baccano chiama la milizia, al massimo tre volte', async () => {
  const [a] = await band('baccano', ['a']);
  start([a!]);
  pass(60);
  assert.equal(a!.all('call').length, 0, 'in silenzio non viene nessuno');
  for (let s = 0; s < 400; s++) {
    a!.say({ t: 'noise', pos: [0, 0, 0], amount: 30 });
    pass(1);
  }
  assert.equal(a!.all('call').length, 3);
});

test('chi disturba sveglia: prima si gira nel letto, poi è in piedi', async () => {
  const [a] = await band('sonno', ['a']);
  start([a!]);
  const apt = 'a1-2-L';
  const level = () =>
    a!
      .all('resident')
      .filter((m) => m.apt === apt)
      .at(-1)?.level ?? 0;
  assert.ok(until(() => (a!.say({ t: 'disturb', apt, amount: 2 }), level() >= 1), 60));
  assert.ok(until(() => (a!.say({ t: 'disturb', apt, amount: 10 }), level() === 2), 60));
});

test('cade la linea: il posto resta per un minuto, poi la roba cade a terra', async () => {
  const [a, b] = await band('linea', ['a', 'b']);
  start([a!, b!]);
  const it = loot(a!.world.lootSeed).next().value!;
  b!.say({ t: 'open', door: it.apt });
  b!.say({ t: 'pick', item: it.id });
  b!.hangUp();
  pass(AWAY_MS / 1000 - 5);
  const back = await Player.join('b', 'linea', b!.key);
  assert.deepEqual(back.world.items[it.id], { at: 'held', by: 'b' }, 'ce l’ha ancora in mano');
  back.hangUp();
  pass(AWAY_MS / 1000 + 1);
  assert.equal(a!.lobby.players.length, 1);
  const s = a!
    .all('item')
    .filter((m) => m.item === it.id)
    .at(-1)!.state;
  assert.equal(s?.at, 'world');
});

test('i messaggi storti si buttano e la partita continua', async (t) => {
  t.mock.method(console, 'error', () => {});
  const [a] = await band('storti', ['a']);
  start([a!]);
  const types =
    'role ready buy gear arm equip open pick drop stash noise outfit shot spot suspect aim resShot disturb trap disarm smash tank tie ko unlock rummage walker kid kidMist cry npcs arrest fall whack seat car mopedRide mopedTie moped sidecarRide sidecar carCtl elevator garage lift hurl landed stow heist office place porter barricade gate headlights guard guardShot partyCaos sink eat grocery extra move';
  for (const kind of types.split(' '))
    for (const junk of [
      '',
      ',"pos":null,"items":7,"act":5,"hits":{},"npcs":"x"',
      ',"apt":[],"item":{},"body":{},"door":3,"id":null',
    ])
      a!.raw(`{"t":"${kind}"${junk}}`);
  a!.raw('non è json');
  await Promise.resolve();
  pass(5);
  const before = a!.all('snapshot').length;
  pass(1);
  assert.ok(a!.all('snapshot').length >= before + 19, 'il server gira ancora');
});
