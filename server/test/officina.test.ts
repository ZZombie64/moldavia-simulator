// L'officina: l'auto della fuga si compra dopo il colpo, e tiene pezzi e vernice suoi.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  APRON,
  EXTRAS,
  GETAWAY_CAR,
  LIFT,
  MECHANIC_VILLA,
  freshHeist,
  partById,
  partyVilla,
  sidecarVilla,
  villaAway,
  villaId,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { type Player, band, live, loot, pass, saved, toMechanic } from './banco.js';

const LIFT_AT = [LIFT.x - 2, 0, LIFT.z];
const heist = (wins: number) => ({ seed: 1, done: [], photos: [], wins });
const MONEY = 20_000;

/** da Ponchutov, con l'auto sul piazzale */
async function workshop(name: string, wins: number) {
  const [a] = await band(name, ['a'], { money: MONEY, heist: heist(wins) } as never);
  pass(0.2);
  toMechanic(a!);
  return a as Player;
}
/** al garage, davanti al ponte, con l'auto già su */
async function lifted(name: string, wins: number) {
  const [a] = await band(name, ['a'], { money: MONEY, heist: heist(wins) } as never);
  a!.go(LIFT_AT);
  a!.say({ t: 'garage', action: { do: 'lift', up: true } });
  pass(LIFT.seconds + 1);
  return a as Player;
}

test('l’auto della fuga si compra solo dopo un colpo riuscito', async () => {
  const a = await workshop('officina0', 0);
  a.say({ t: 'garage', action: { do: 'getaway' } });
  a.say({ t: 'garage', action: { do: 'car', kind: 'fuga' } });
  assert.equal(saved('officina0').getaway, undefined);
  assert.equal(saved('officina0').money, MONEY);
});

test('comprata, prende il posto della berlina: pezzi e vernice restano di ognuna', async () => {
  const a = await workshop('officina1', 1);
  const gang = () => saved('officina1');
  a.say({ t: 'garage', action: { do: 'part', id: 'motore-1' } });
  a.say({ t: 'garage', action: { do: 'getaway' } });
  assert.equal(gang().getaway?.on, true);
  a.say({ t: 'garage', action: { do: 'getaway' } });
  a.say({ t: 'garage', action: { do: 'part', id: 'spoiler' } });
  live('officina1').getaway!.paint = 2;
  assert.deepEqual(gang().getaway?.parts?.owned, ['spoiler']);
  assert.equal(live('officina1').getaway?.paint, 2);
  assert.deepEqual(gang().carParts?.owned, ['motore-1'], 'quelli della berlina non si toccano');
  assert.notEqual(gang().carPaint, 2);
  a.say({ t: 'garage', action: { do: 'car', kind: 'berlina' } });
  assert.equal(gang().getaway?.on, false);
  assert.equal(gang().getaway?.paint, 2, 'resta sua anche da ferma');
  const spent = GETAWAY_CAR.price + partById('motore-1')!.price + partById('spoiler')!.price;
  assert.ok(
    gang().money <= MONEY - spent && gang().money > MONEY - spent - 2000,
    'pagata una volta',
  );
});

test('al garage non si compra più: si rimonta e si vernicia quello che la banda ha già', async () => {
  const a = await lifted('officina2', 1);
  const gang = () => saved('officina2');
  a.say({ t: 'garage', action: { do: 'part', id: 'motore-1' } });
  assert.match(JSON.stringify(a.last('error')), /Ponchutov/);
  a.say({ t: 'garage', action: { do: 'getaway' } });
  assert.equal(live('officina2').getaway, undefined);
  assert.equal(live('officina2').money, MONEY);
  live('officina2').carParts = { owned: ['motore-1'], on: {} };
  a.say({ t: 'garage', action: { do: 'part', id: 'motore-1' } });
  assert.equal(gang().carParts!.on.motore, 'motore-1');
  a.say({ t: 'garage', action: { do: 'paint', paint: 2 } });
  assert.equal(gang().carPaint, 2);
});

test('da lui, ma con la macchina rimasta a casa o con qualcuno dentro, no', async () => {
  const [a] = await band('officina3', ['a'], { money: MONEY });
  a!.go(APRON);
  a!.say({ t: 'garage', action: { do: 'part', id: 'motore-1' } });
  assert.match(JSON.stringify(a!.last('error')), /davanti all’officina/);
  pass(0.2);
  toMechanic(a!);
  a!.say({ t: 'seat', seat: 0 });
  a!.say({ t: 'garage', action: { do: 'part', id: 'motore-1' } });
  assert.equal(live('officina3').money, MONEY);
  a!.say({ t: 'seat', seat: null });
  a!.say({ t: 'garage', action: { do: 'part', id: 'motore-1' } });
  assert.ok(live('officina3').money < MONEY);
});

const READY = { money: 1000, earned: 1e6 };

test('lamiere: seicento lei da lui, una volta, e il colpo le vede', async () => {
  const [a] = await band('lamiere', ['a'], READY);
  a!.say({ t: 'extra', buy: 'lamiere' });
  assert.equal(live('lamiere').money, READY.money, 'dalla lavagna no');
  a!.go(APRON);
  a!.say({ t: 'extra', buy: 'lamiere' });
  a!.say({ t: 'extra', buy: 'lamiere' });
  assert.equal(saved('lamiere').money, READY.money - EXTRAS.lamiere.price);
  const prep = saved('lamiere').heist!;
  assert.equal(prep.extras!.lamiere, 1);
  assert.equal(freshHeist(prep, false, 1).plates, true);
  assert.equal(freshHeist({ ...prep, extras: {} }, false, 1).plates, undefined);
});

test('un samovar rubato, di notte: le lamiere sono gratis e il samovar se lo tiene', async () => {
  const [a] = await band('samovar', ['a'], READY);
  a!.say({ t: 'role', role: 'forte' });
  a!.say({ t: 'start' });
  const { world } = rooms.get('samovar')!;
  let id = '';
  for (let seed = 1; !id; seed++)
    for (const l of loot(seed))
      if (l.kind === 'samovar') {
        world.lootSeed = seed;
        id = l.id;
        break;
      }
  a!.go(APRON);
  a!.say({ t: 'extra', buy: 'lamiere' });
  assert.ok(!live('samovar').heist?.extras?.lamiere, 'a mani vuote no');
  world.items[id] = { at: 'held', by: 'a' };
  a!.go([0, 0, 0]);
  a!.say({ t: 'extra', buy: 'lamiere' });
  assert.ok(!live('samovar').heist?.extras?.lamiere, 'da lontano no');
  a!.go(APRON);
  a!.say({ t: 'extra', buy: 'lamiere' });
  assert.equal(saved('samovar').heist!.extras!.lamiere, 1);
  assert.equal(live('samovar').money, READY.money);
  assert.equal(world.items[id]!.at, 'stash');
  assert.equal(world.stashValue, 0, 'non si vende');
});

test('casa sua non si svaligia mai', () => {
  const his = villaId(MECHANIC_VILLA);
  for (let seed = 1; seed < 400; seed++) {
    assert.ok(villaAway(seed, his));
    assert.notEqual(partyVilla(seed), his);
    assert.notEqual(sidecarVilla(seed), his);
  }
});
