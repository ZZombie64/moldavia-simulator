// Chi si sente in una sparatoria (client/src/audio/voci.ts): posti contati, i più forti e i propri vincono.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Voices } from '../../client/src/audio/voci.js';

test('i posti sono contati e il più debole cede il suo', () => {
  const v = new Voices(3);
  const cut: string[] = [];
  const add = (name: string, weight: number, at: number) => {
    const got = v.admit(weight, at, at, 1);
    if (got) got.stop = () => cut.push(name);
    return !!got;
  };
  assert.ok(add('a', 0.5, 0));
  assert.ok(add('b', 0.2, 0));
  assert.ok(add('c', 0.9, 0));
  assert.equal(add('lontano', 0.1, 0), false);
  assert.deepEqual(cut, []);
  assert.ok(add('vicino', 0.6, 0));
  assert.deepEqual(cut, ['b']);
  assert.equal(v.size, 3);
});

test('la coda di uno sparo vale meno di un colpo nuovo, e chi ha finito libera il posto', () => {
  const v = new Voices(1);
  assert.ok(v.admit(1, 0, 0, 1));
  assert.equal(v.admit(0.5, 0.2, 0.2, 1), null);
  assert.ok(v.admit(0.5, 0.7, 0.7, 1));
  assert.ok(v.admit(0.01, 1.8, 1.8, 1));
  assert.equal(v.size, 1);
});

test('due spari quasi insieme ne fanno uno, ma non i propri né uno più forte', () => {
  const v = new Voices(9, 0.022);
  assert.ok(v.admit(0.5, 0, 0, 1));
  assert.equal(v.admit(0.4, 0.01, 0.01, 1), null);
  assert.ok(v.admit(0.8, 0.01, 0.01, 1));
  assert.ok(v.admit(0.4, 0.05, 0.05, 1));
  assert.ok(v.admit(0.1, 0.05, 0.05, 1, true));
});

test('fuori portata o con una posizione rotta non si prende nessun posto', () => {
  const v = new Voices(9);
  assert.equal(v.admit(0, 0, 0, 1), null);
  assert.equal(v.admit(NaN, 0, 0, 1), null);
  assert.equal(v.size, 0);
});

test('a raffica i propri colpi passano tutti, anche con dieci guardie che sparano', () => {
  const v = new Voices(14, 0.022);
  let mine = 0;
  for (let ms = 0; ms < 6000; ms++) {
    const t = ms / 1000;
    if (ms % 43 === 0 && v.admit(2, t, t, 0.45, true)) mine++;
    if (ms % 20 === 0) v.admit(0.2 + ((ms * 7) % 80) / 100, t, t, 0.8);
    assert.ok(v.size <= 14);
  }
  assert.equal(mine, Math.ceil(6000 / 43));
});
