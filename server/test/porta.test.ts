// La porta: si ospita sul proprio salvataggio o si entra da chi ospita; e cosa succede quando il padrone esce.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { BASE_ZONE, pick } from '@game/shared';
import { rooms } from '../src/game.js';
import { Player, band, onDisk, pass } from './banco.js';

const here: Player[] = [];
beforeEach(() => band('vuota', []));
afterEach(() => {
  here.splice(0).forEach((p) => p.hangUp());
  pass(61);
});

const games = (p: Player) => {
  p.say({ t: 'games' });
  return p.last('games')!;
};
const come = async (id: string, call: string, how: Parameters<typeof Player.join>[3]) => {
  const p = await Player.join(id, call, undefined, how);
  here.push(p);
  return p;
};
const host = (id: string, call: string, slot: number) => come(id, call, { host: slot });

/** in due: `a` ospita, `b` entra da lui, e si esce di notte */
async function night(call: string) {
  const a = await host('a', call, 1);
  const { room } = a.last('welcome')!;
  const b = await come('b', call, { game: room });
  a.say({ t: 'role', role: 'autista' });
  b.say({ t: 'role', role: 'forte' });
  b.say({ t: 'ready', ready: true });
  a.say({ t: 'start' });
  assert.equal(b.lobby.phase, 'night');
  return { a, b, room };
}

test('alla porta si vedono le partite della propria chiamata, e solo quelle', async () => {
  const see = await Player.look('c', 'porta1');
  assert.deepEqual(games(see).games, []);
  const a = await host('a', 'porta1', 2);
  const b = await host('b', 'porta1', 1);
  await host('d', 'altra', 1);
  assert.deepEqual(a.lobby.save, { owner: 'a', slot: 2 });
  assert.deepEqual(
    games(see).games.map((g) => g.owner.id),
    ['a', 'b'],
  );
  assert.deepEqual(games(see).saves, []);
  const c = await come('c', 'porta1', { game: b.last('welcome')!.room });
  assert.equal(c.lobby.save.owner, 'b');
  assert.equal(b.lobby.players.length, 2);
  // dall'altra chiamata non si entra qui
  const e = await come('e', 'altra', { game: b.last('welcome')!.room });
  assert.match(pick(e.last('error')!.message), /finita/);
  // un salvataggio aperto non si riapre e non si butta
  const twice = await host('a', 'altra', 2);
  assert.match(pick(twice.last('error')!.message), /aperto/);
  const mine = await Player.look('a', 'porta1');
  assert.deepEqual(games(mine).busy, [2]);
  mine.say({ t: 'games', drop: 2 });
  assert.ok(onDisk()['a/2']);
});

test('il padrone esce di notte: comanda un altro, si salva da lui e per la prossima lo si aspetta', async () => {
  const { a, b, room } = await night('porta2');
  a.hangUp();
  assert.equal(b.lobby.hostId, 'b');
  pass(61);
  assert.equal(b.lobby.phase, 'night', 'la notte va avanti');
  assert.equal(b.lobby.players.length, 1);
  b.go([(BASE_ZONE.x0 + BASE_ZONE.x1) / 2, 0, (BASE_ZONE.z0 + BASE_ZONE.z1) / 2]);
  b.say({ t: 'endNight' });
  assert.equal(b.lobby.phase, 'lobby');
  assert.equal(onDisk()['a/1']!.nights, 1, 'la notte è sul salvataggio di chi ospitava');
  assert.equal(onDisk()['b/1'], undefined);
  assert.equal(b.lobby.waiting, 'a');
  b.say({ t: 'start' });
  assert.equal(b.lobby.phase, 'lobby', 'senza di lui non si esce');
  b.say({ t: 'heist', act: { a: 'start' } });
  assert.equal(b.lobby.phase, 'lobby');
  const back = await come('a', 'porta2', { game: room });
  assert.equal(back.lobby.hostId, 'a');
  assert.equal(back.lobby.waiting, undefined);
  back.say({ t: 'role', role: 'autista' });
  b.say({ t: 'ready', ready: true });
  back.say({ t: 'start' });
  assert.equal(b.lobby.phase, 'night');
});

test('il padrone rientra a notte in corso e riprende il comando', async () => {
  const { a, b, room } = await night('porta3');
  a.hangUp();
  pass(61);
  const back = await come('a', 'porta3', { game: room });
  assert.equal(b.lobby.hostId, 'a');
  assert.equal(back.lobby.phase, 'night');
});

test('se escono tutti la notte si chiude e resta salvata da chi ospitava', async () => {
  const { a, b, room } = await night('porta4');
  a.hangUp();
  pass(61);
  b.hangUp();
  pass(61);
  assert.equal(rooms.has(room), false);
  assert.equal(onDisk()['a/1']!.nights, 1);
  // il salvataggio è di nuovo libero
  const again = await host('a', 'porta4', 1);
  assert.equal(again.lobby.gang.nights, 1);
});

test('chi ospita da solo e se ne va di notte non la conta', async () => {
  const a = await host('a', 'porta5', 1);
  a.say({ t: 'role', role: 'autista' });
  a.say({ t: 'start' });
  a.hangUp();
  pass(61);
  assert.equal(onDisk()['a/1']!.nights, 0);
});

test('chi perde la linea torna nella partita scelta, non in un’altra', async () => {
  const { b, room } = await night('porta6');
  b.hangUp();
  const back = await Player.join('b', room, b.key);
  here.push(back);
  assert.equal(back.last('welcome')!.room, room);
  assert.equal(back.lobby.players.length, 2);
});
