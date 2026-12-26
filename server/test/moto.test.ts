// La moto col sidecar della banda (shared/src/mechanic.ts): si sblocca col colpo, si compra da Ponchutov, si guida sempre.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  APRON,
  GANG_MOTO,
  GANG_MOTO_ID,
  MOTO_HOME,
  freshPrep,
  type GangState,
  type Vec3,
} from '@game/shared';
import { band, closeAll, live, pass, saved, start, type Player } from './banco.js';

afterEach(closeAll);

const open = (money: number): Partial<GangState> => ({
  money,
  heist: { ...freshPrep(3), wins: 1, moto: true },
});
const moto = (p: Player) => {
  pass(0.2);
  return p.last('snapshot')!.moto ?? null;
};
const buy = (p: Player) => {
  p.go(APRON);
  p.say({ t: 'garage', action: { do: 'moto' } });
};
const ride = (p: Player, on = true) => p.say({ t: 'sidecarRide', on, which: GANG_MOTO_ID });

test('senza un colpo riuscito con la moto pronta non si vende', async () => {
  const [a] = await band('chiusa', ['a'], { money: 9000, heist: { ...freshPrep(3), wins: 2 } });
  buy(a!);
  assert.match(JSON.stringify(a!.last('error')), /preparate la moto/);
  assert.equal(live('chiusa').money, 9000);
  assert.equal(moto(a!), null);
});

test('si paga una volta sola, solo da lui, e resta sul salvataggio', async () => {
  const [a] = await band('compra', ['a'], open(GANG_MOTO.price * 2));
  a!.go([-97, 0, 27]);
  a!.say({ t: 'garage', action: { do: 'moto' } });
  assert.ok(!live('compra').moto, 'dal garage no');
  buy(a!);
  buy(a!);
  assert.equal(GANG_MOTO.price, 5000);
  assert.equal(saved('compra').money, GANG_MOTO.price);
  assert.equal(saved('compra').moto, true);
  assert.deepEqual(moto(a!)!.pos, MOTO_HOME.pos);
});

test('senza soldi niente', async () => {
  const [a] = await band('poveri', ['a'], open(GANG_MOTO.price - 1));
  buy(a!);
  assert.match(JSON.stringify(a!.last('error')), /Non bastano/);
  assert.equal(moto(a!), null);
});

test('ci sale uno alla volta, di giorno e di notte, e all’alba è di nuovo a casa', async () => {
  const [a, b] = await band('guida', ['a', 'b'], { ...open(0), moto: true });
  a!.go([0, 0, 0]);
  ride(a!);
  assert.equal(moto(a!)!.rider, null, 'da lontano no');
  for (const p of [a!, b!]) p.go(MOTO_HOME.pos);
  ride(a!);
  ride(b!);
  assert.equal(moto(a!)!.rider, 'a');
  const far: Vec3 = [20, 0, 40];
  const at = { t: 'sidecar', pos: far, yaw: 1, speed: 9, throttle: 1, steer: 0 } as const;
  b!.say(at);
  assert.deepEqual(moto(a!)!.pos, MOTO_HOME.pos, 'non la muove chi non la guida');
  a!.say(at);
  assert.deepEqual(moto(a!)!.pos, far);
  ride(a!, false);
  assert.equal(moto(a!)!.rider, null);
  start([a!, b!]);
  assert.deepEqual(moto(a!)!.pos, MOTO_HOME.pos);
  a!.go(MOTO_HOME.pos);
  ride(a!);
  assert.equal(moto(a!)!.rider, 'a', 'anche di notte');
});
