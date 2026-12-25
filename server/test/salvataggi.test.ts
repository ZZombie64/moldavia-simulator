import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { SAVE_SLOTS, type GangState } from '@game/shared';
import { rooms } from '../src/game.js';
import { Player, band, closeAll, live, onDisk, pass, saved, start } from './banco.js';

afterEach(closeAll);

const MOCK = { garage: 2, money: 500, nights: 7 } satisfies Partial<GangState>;
const slots = (p: Player) => {
  p.say({ t: 'save', act: 'list' });
  return p.last('saves')!.saves;
};

test('la banda di prima arriva sul profilo di chi apre, e l’originale non si tocca', async () => {
  const [a, b] = await band('server', ['a', 'b'], MOCK);
  assert.deepEqual(a!.lobby.save, { owner: 'a', slot: 1 });
  assert.equal(a!.lobby.gang.money, 500);
  live('server').money = 1;
  closeAll();
  pass(1);
  // un altro della banda apre lui: anche lui ha la sua copia, non i soldi spesi da `a`
  const b2 = await Player.join('b', 'server');
  assert.deepEqual(b2.lobby.save, { owner: 'b', slot: 1 });
  assert.equal(b2.lobby.gang.money, 500);
  b2.hangUp();
  assert.equal(onDisk().server!.money, 500);
  assert.deepEqual(onDisk().server!.taken, ['a', 'b']);
  assert.equal(b!.lobby.save.owner, 'a');
  // la seconda volta `a` ritrova la sua, non un'altra copia
  const a2 = await Player.join('a', 'server');
  assert.equal(a2.lobby.gang.money, 1);
  assert.equal(slots(a2).length, 1);
  a2.hangUp();
});

test('il salvataggio segue chi ospita, in qualunque stanza', async () => {
  const [a] = await band('casa', ['a'], MOCK);
  a!.hangUp();
  pass(1);
  const b = await Player.join('b', 'altrove');
  assert.equal(b.lobby.gang.money, 0, 'b non ha mai giocato: banda nuova');
  b.hangUp();
  const a2 = await Player.join('a', 'altrove');
  assert.equal(a2.lobby.gang.money, 500);
  a2.hangUp();
});

test('il capo cambia salvataggio di giorno: passano tutti, quello di prima resta', async () => {
  const [a, b] = await band('cambio', ['a', 'b'], {
    ...MOCK,
    outfits: {
      b: { hat: 1, jacket: 0, pants: 0, shoes: 0, extra: 0, shirt: 0, neck: 0, hands: 0 },
    },
  });
  b!.say({ t: 'save', act: 'load', slot: 2 });
  assert.equal(b!.lobby.save.slot, 1, 'non è il capo');
  assert.equal(b!.last('saves'), undefined);
  a!.say({ t: 'save', act: 'load', slot: SAVE_SLOTS + 1 });
  assert.equal(a!.lobby.save.slot, 1);

  pass(1);
  a!.say({ t: 'save', act: 'load', slot: 2 });
  assert.deepEqual(b!.lobby.save, { owner: 'a', slot: 2 });
  assert.equal(b!.lobby.gang.money, 0);
  assert.equal(rooms.get('cambio')!.clients.get('b')!.state.outfit, undefined);
  // chi tiene in mano la banda (garage, Sputnik, biliardo) guarda quella nuova
  assert.equal(rooms.get('cambio')!.gang, live('cambio'));
  assert.deepEqual(
    slots(a!).map((s) => [s.slot, s.money, s.garage]),
    [
      [1, 500, 2],
      [2, 0, 1],
    ],
  );

  a!.say({ t: 'save', act: 'delete', slot: 2 });
  assert.equal(slots(a!).length, 2, 'quello in uso non si cancella');
  start([a!, b!]);
  a!.say({ t: 'save', act: 'load', slot: 1 });
  assert.equal(a!.lobby.save.slot, 2, 'di notte no');
  a!.say({ t: 'save', act: 'delete', slot: 1 });
  assert.deepEqual(
    slots(a!).map((s) => s.slot),
    [2],
  );
  // di notte la stanza aspetta un minuto chi è caduto, e intanto tiene il salvataggio
  closeAll();
  pass(70);
});

test('dopo il cambio si compra coi soldi del salvataggio nuovo', async () => {
  const [a] = await band('soldi', ['a'], { ...MOCK, garage: 1, money: 1e6, earned: 1e6 });
  a!.say({ t: 'save', act: 'load', slot: 2 });
  a!.go([-97, 0, 27]);
  a!.say({ t: 'garage', action: { do: 'grow' } });
  assert.equal(onDisk()['a/1']!.garage, 1);
  assert.equal(onDisk()['a/1']!.money, 1e6);
  assert.equal(onDisk()['a/2']!.garage, 1, 'senza soldi niente');
});

test('un salvataggio aperto in un’altra partita non si tocca', async () => {
  const [a, b] = await band('prima', ['a', 'b'], MOCK);
  a!.hangUp(); // b resta a giocare sul salvataggio di a
  assert.deepEqual([b!.lobby.hostId, b!.lobby.save.owner], ['b', 'a']);
  const a2 = await Player.join('a', 'seconda');
  a2.say({ t: 'save', act: 'load', slot: 2 });
  a2.say({ t: 'save', act: 'delete', slot: 1 });
  assert.equal(slots(a2).length, 2);
  b!.hangUp();
  a2.say({ t: 'save', act: 'delete', slot: 1 });
  assert.equal(slots(a2).length, 1, 'chiusa quella partita, si può');
  a2.hangUp();
});

test('chi torna sulla sua partita torna capo', async () => {
  const [a, b] = await band('torna', ['a', 'b'], MOCK);
  a!.hangUp();
  assert.equal(b!.lobby.hostId, 'b');
  const a2 = await Player.join('a', 'torna');
  assert.equal(b!.lobby.hostId, 'a');
  a2.hangUp();
});

test('il server si riavvia: chi rientra per primo ritrova il salvataggio di quella partita', async () => {
  const [a, b] = await band('riavvio', ['a', 'b'], MOCK);
  const key = b!.key;
  a!.hangUp();
  b!.hangUp();
  const b2 = await Player.join('b', 'riavvio', key);
  assert.deepEqual(b2.lobby.save, { owner: 'a', slot: 1 });
  b2.hangUp();
});

test('con un nome di banda inventato non si copia il salvataggio di un altro', async () => {
  await band('vittima', ['a'], MOCK);
  const p = await Player.join('ladro', 'a/1');
  assert.equal(p.lobby.gang.money, 0);
  p.hangUp();
  assert.equal(saved('vittima').money, 500);
});
