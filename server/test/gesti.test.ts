import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ACTS,
  LOW,
  actPose,
  endOf,
  mirror,
  mix,
  workOf,
  type Act,
} from '../../client/src/characters/gestures.js';

test('mani: ogni gesto parte e finisce a mani giù', () => {
  for (const act of Object.keys(ACTS) as Act[]) {
    assert.equal(actPose(act, 0).weight, 0);
    assert.equal(actPose(act, 1).weight, 0);
    assert.equal(actPose(act, 0.5).weight, 1);
  }
});

test('mani: il gesto non fa salti', () => {
  for (const act of Object.keys(ACTS) as Act[]) {
    const at = (t: number) => {
      const { pose, weight } = actPose(act, t);
      return mix(LOW, pose, weight);
    };
    for (let i = 0; i < 100; i++) {
      const a = at(i / 100),
        b = at((i + 1) / 100);
      const step = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      assert.ok(step < 0.06, `${act} a ${i}%: ${step.toFixed(3)} m`);
    }
  }
});

test('mani: il lavoro si capisce dalla chiave', () => {
  assert.equal(workOf('ko:apt3'), 'grab');
  assert.equal(workOf('barricata:2'), 'heave');
  assert.equal(workOf('motorino'), 'pick');
  assert.equal(workOf('cane:apt3:2'), 'feed');
  assert.equal(workOf('apt3:cassaforte'), 'pick');
  assert.equal(endOf('apt3', 'porta'), 'push');
  assert.equal(endOf('apt3:m2', 'cassetti'), 'take');
});

test('mani: la sinistra è lo specchio della destra', () => {
  assert.deepEqual(mirror(mirror(LOW)), LOW);
  assert.equal(mirror(LOW)[0], -LOW[0]);
});
