// L'officina: l'auto della fuga si compra dopo il colpo, e tiene pezzi e vernice suoi.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GETAWAY_CAR, LIFT, partById } from '@game/shared';
import { type Player, band, pass, saved } from './banco.js';

const LIFT_AT = [LIFT.x - 2, 0, LIFT.z];
const heist = (wins: number) => ({ seed: 1, done: [], photos: [], wins });
const MONEY = 20_000;

/** davanti al ponte, con l'auto già su */
async function workshop(name: string, wins: number) {
  const [a] = await band(name, ['a'], { money: MONEY, heist: heist(wins) } as never);
  a!.go(LIFT_AT);
  a!.say({ t: 'garage', action: { do: 'lift', up: true } });
  pass(LIFT.seconds + 1);
  return a as Player;
}

test('l’auto della fuga si compra solo dopo un colpo riuscito', async () => {
  const a = await workshop('officina0', 0);
  a.say({ t: 'garage', action: { do: 'getaway' } });
  a.say({ t: 'garage', action: { do: 'car', fuga: true } });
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
  a.say({ t: 'garage', action: { do: 'paint', paint: 2 } });
  assert.deepEqual(gang().getaway?.parts?.owned, ['spoiler']);
  assert.equal(gang().getaway?.paint, 2);
  assert.deepEqual(gang().carParts?.owned, ['motore-1'], 'quelli della berlina non si toccano');
  assert.notEqual(gang().carPaint, 2);
  a.say({ t: 'garage', action: { do: 'car', fuga: false } });
  assert.equal(gang().getaway?.on, false);
  assert.equal(gang().getaway?.paint, 2, 'resta sua anche da ferma');
  const spent = GETAWAY_CAR.price + partById('motore-1')!.price + partById('spoiler')!.price;
  assert.ok(
    gang().money <= MONEY - spent && gang().money > MONEY - spent - 2000,
    'pagata una volta',
  );
});
