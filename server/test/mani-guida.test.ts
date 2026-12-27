import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { DriverHands } from '../../client/src/characters/driverHands.js';

/** un volante a un metro, nel piano YZ, con le mani alle nove e un quarto */
function drive() {
  const frame = new THREE.Group();
  const wheel = new THREE.Group();
  wheel.position.set(1, 1, 0);
  frame.add(wheel);
  const at = [new THREE.Vector3(), new THREE.Vector3()] as const;
  const hands = new DriverHands(
    {
      rest: [new THREE.Vector3(1, 1, -0.18), new THREE.Vector3(1, 1, 0.18)],
      hands: (l, r) => {
        at[0].copy(l);
        at[1].copy(r);
      },
      mouth: () => new THREE.Vector3(0.2, 1.4, 0),
      foot: () => {},
      give: () => {},
    },
    frame,
    wheel,
  );
  const run = (secs: number) => {
    for (let t = 0; t < secs; t += 1 / 60) hands.update(1 / 60);
  };
  return { wheel, at, hands, run };
}

test('guida: le mani girano col volante', () => {
  const { wheel, at, run } = drive();
  run(0.1);
  wheel.rotation.x = -0.6;
  run(0.1);
  assert.ok(Math.abs(at[0].y - at[1].y) > 0.15);
  assert.ok(Math.abs(at[0].distanceTo(wheel.position) - 0.18) < 1e-6);
});

test('guida: girando tanto le mani riprendono il volante più in là e restano sulla corona', () => {
  const { wheel, at, run } = drive();
  run(0.1);
  for (let i = 0; i < 60; i++) {
    wheel.rotation.x -= 2.5 / 60;
    run(1 / 60);
  }
  run(1);
  for (const p of at) {
    assert.ok(Math.abs(p.distanceTo(wheel.position) - 0.18) < 1e-6);
    assert.ok(p.distanceTo(new THREE.Vector3(1, 1, p === at[0] ? -0.18 : 0.18)) < 0.2);
  }
});

test('guida: la mano tocca la leva e torna al volante, senza salti', () => {
  const { at, hands, run } = drive();
  const lever = new THREE.Vector3(0.6, 0.7, 0.4);
  run(0.1);
  hands.touch(1, 'cambio', () => lever, 0.3);
  let near = 9;
  const was = at[1].clone();
  for (let i = 0; i < 90; i++) {
    run(1 / 60);
    assert.ok(at[1].distanceTo(was) < 0.12);
    was.copy(at[1]);
    near = Math.min(near, at[1].distanceTo(lever));
  }
  assert.ok(near < 1e-6);
  assert.ok(at[1].distanceTo(new THREE.Vector3(1, 1, 0.18)) < 1e-6);
});
