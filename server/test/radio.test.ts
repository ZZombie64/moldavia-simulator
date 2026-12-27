// La radio: la musica dell'assalto in banca si prende solo dopo un colpo riuscito, in macchina e in garage.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  RADIO_LOUD,
  RADIO_NAMES,
  RADIO_TAPE,
  freshPrep,
  nextStation,
  type RadioHas,
} from '@game/shared';
import { band, closeAll, live, pass } from './banco.js';

afterEach(closeAll);

/** un giro intero di manopola, da spenta a spenta */
function turn(has: RadioHas) {
  const heard = [];
  for (let s = nextStation(0, has); s; s = nextStation(s, has)) heard.push(s);
  return heard;
}

test('girando la manopola si salta quello che non si ha', () => {
  assert.equal(RADIO_NAMES.length, RADIO_TAPE + 1);
  assert.deepEqual(turn({ won: false }), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(turn({ won: true }), [1, 2, 3, 4, 5, 6, 7, 8, RADIO_LOUD]);
  assert.deepEqual(turn({ won: false, tape: true }), [1, 2, 3, 4, 5, 6, 7, 8, RADIO_TAPE]);
  assert.equal(turn({ won: true, tape: true }).length, RADIO_TAPE);
});

test('la stazione dell’assalto: il server la dà solo a chi ha battuto il colpo', async () => {
  const [a] = await band('radio-assalto', ['a'], {});
  pass(0.2);
  const car = () => a!.last('snapshot')!.car;
  const [x, , z] = car().pos;
  a!.go([x + 1.5, 0, z]);
  a!.say({ t: 'seat', seat: 0 });
  const tune = (radio: number) => {
    a!.say({ t: 'carCtl', radio });
    pass(0.2);
    return car().radio;
  };
  assert.equal(tune(8), 8);
  assert.equal(tune(RADIO_LOUD), 8, 'ancora chiusa');
  assert.equal(tune(RADIO_TAPE), 8, 'nessuna cassetta');
  live('radio-assalto').heist = { ...freshPrep(1), wins: 1 };
  assert.equal(tune(RADIO_LOUD), RADIO_LOUD);
});

test('la stazione dell’assalto, alla radio del garage', async () => {
  const [a] = await band('radio-garage', ['a'], {});
  a!.go([-97, 0, 27]);
  const tune = (station: number) => {
    a!.say({ t: 'garage', action: { do: 'radio', station } });
    pass(0.2);
    return a!.last('snapshot')!.garage.radio;
  };
  assert.equal(tune(2), 2);
  assert.equal(tune(RADIO_LOUD), 2, 'ancora chiusa');
  assert.equal(tune(RADIO_TAPE), 2, 'il garage non ha cassette');
  live('radio-garage').heist = { ...freshPrep(1), wins: 1 };
  assert.equal(tune(RADIO_LOUD), RADIO_LOUD);
});
