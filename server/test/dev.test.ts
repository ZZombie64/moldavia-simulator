// I tasti della dev hour: giorno/notte e colpo pronto, da qualunque punto della mappa.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  BRIDGE_RANK,
  DEV_BANK,
  DEV_MONEY,
  DEV_PASSWORD,
  type DevAct,
  HEIST_ROLES,
  HEIST_SETUPS as ALL_SETUPS,
  OUTFIT,
  TROPHY_IDS,
  getawayUnlocked,
  lockOf,
  motoUnlocked,
  ownsCar,
  rankOf,
} from '@game/shared';
import { Player, band, closeAll, pass, saved } from './banco.js';

afterEach(closeAll);
/** tutto pronto: dei due lavori sulle armi, i silenziatori */
const HEIST_SETUPS = ALL_SETUPS.filter((s) => s !== 'mirini');

const dev = (p: Player, act: DevAct, pass = DEV_PASSWORD) => p.say({ t: 'dev', pass, act });

test('giorno e notte si scambiano anche lontano dalla base, e senza password no', async () => {
  const [a, b] = await band('dev-tempo', ['a', 'b']);
  dev(b!, 'tempo', 'sbagliata');
  assert.equal(a!.lobby.phase, 'lobby');
  // chi non è il capo, senza ruoli né pronti
  dev(b!, 'tempo');
  assert.equal(a!.lobby.phase, 'night');
  const roles = a!.lobby.players.map((p) => p.role);
  assert.ok(roles.every((r) => r) && new Set(roles).size === 2, 'a ognuno il suo ruolo');
  a!.go([300, 0, 40]);
  dev(a!, 'tempo');
  assert.equal(b!.lobby.phase, 'lobby');
  assert.equal(saved('dev-tempo').nights, 1);
  dev(a!, 'tempo');
  assert.equal(b!.lobby.phase, 'night');
});

test('il colpo è pronto subito, anche per una banda nuova, e saltandolo i setup restano', async () => {
  const [a] = await band('dev-colpo', ['a']);
  dev(a!, 'colpo', '');
  assert.ok(!a!.lobby.gang.heist?.done.length);
  dev(a!, 'tempo');
  dev(a!, 'colpo');
  assert.deepEqual(saved('dev-colpo').heist!.done, [...HEIST_SETUPS]);
  assert.equal(rankOf(saved('dev-colpo')), BRIDGE_RANK);
  dev(a!, 'tempo');
  a!.say({ t: 'heist', act: { a: 'role', role: HEIST_ROLES[0]! } });
  a!.say({ t: 'heist', act: { a: 'start' } });
  assert.equal(a!.lobby.phase, 'night');
  assert.ok(a!.world.heist, 'è il colpo');
  dev(a!, 'tempo');
  assert.equal(a!.lobby.phase, 'lobby');
  assert.deepEqual(saved('dev-colpo').heist!.done, [...HEIST_SETUPS]);
});

test('il colpo comincia già davanti alla banca, e ci si torna tutti con l’auto', async () => {
  const [a, b] = await band('dev-banca', ['a', 'b']);
  dev(a!, 'banca');
  assert.equal(a!.lobby.phase, 'lobby', 'senza colpo non succede niente');
  assert.ok(!a!.last('devTp'));
  // anche da una notte normale, e anche se lo chiede chi non è il capo
  dev(a!, 'tempo');
  dev(b!, 'via');
  assert.ok(a!.world.heist, 'è il colpo');
  assert.equal(Object.keys(a!.world.heist!.men).length, 2, 'un ruolo a testa');
  const tp = [a!, b!].map((p) => p.last('devTp')!);
  assert.ok(tp.every((t) => t.z === DEV_BANK.z) && tp[0]!.x !== tp[1]!.x);
  pass(0.1);
  assert.deepEqual(a!.last('snapshot')!.car.pos, DEV_BANK.car.pos);
  // più tardi: uno guida l'auto da un'altra parte, si torna lo stesso
  a!.go(DEV_BANK.car.pos);
  a!.say({ t: 'seat', seat: 0 });
  pass(0.1);
  assert.equal(a!.last('snapshot')!.car.seats[0], 'a');
  dev(b!, 'banca');
  pass(0.1);
  assert.equal(a!.last('snapshot')!.car.seats[0], null, 'giù dall’auto');
  assert.equal(b!.all('devTp').length, 2);
});

test('soldi e sblocchi: uno alla volta o tutto insieme, e solo con la password', async () => {
  const [a, b] = await band('dev-soldi', ['a', 'b'], { garage: 1, money: 5 });
  dev(a!, 'soldi', 'sbagliata');
  assert.equal(saved('dev-soldi').money, 5);
  dev(b!, 'soldi');
  dev(b!, 'soldi');
  assert.equal(a!.lobby.gang.money, 5 + 2 * DEV_MONEY.add);
  dev(a!, 'grado');
  assert.equal(rankOf(saved('dev-soldi')), 1);
  dev(a!, 'garage');
  assert.equal(saved('dev-soldi').garage, 2);
  assert.ok(saved('dev-soldi').trophies?.officina, 'l’achievement del garage arriva da solo');
  dev(a!, 'trofei');
  assert.deepEqual(Object.keys(saved('dev-soldi').trophies!).sort(), [...TROPHY_IDS].sort());
  // di notte i soldi sì, il garage no
  dev(a!, 'tempo');
  dev(a!, 'garage');
  dev(a!, 'tutto');
  assert.equal(a!.lobby.gang.garage, 2);
  dev(a!, 'tempo');
  dev(a!, 'tutto');
  const g = saved('dev-soldi');
  assert.ok(g.money >= DEV_MONEY.all && g.garage === 3 && g.van?.fixed);
  assert.ok(getawayUnlocked(g) && motoUnlocked(g));
  assert.ok(ownsCar(g, 'furgone'), 'si sceglie in officina');
  for (const list of Object.values(OUTFIT)) for (const c of list) assert.equal(lockOf(g, c), null);
  // al massimo non si va oltre
  dev(a!, 'garage');
  dev(a!, 'grado');
  assert.equal(saved('dev-soldi').garage, 3);
});
