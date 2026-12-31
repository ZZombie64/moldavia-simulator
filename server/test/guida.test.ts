// La guida (client/src/vehicles), senza grafica: le ruote della macchina (car/wheels.ts) e i mezzi che seguono la strada
// da soli (glide.ts con probe.ts). Il difetto da non far tornare: coi pezzi al massimo la macchina si piantava su strada
// piana o girava su sé stessa, e furgone e moto restavano incastrati fra due muri.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  AUTO_TUNE,
  Glide,
  MOTO,
  VAN_TUNE,
  type GlideTune,
} from '../../client/src/vehicles/glide.js';
import { createProbe } from '../../client/src/vehicles/probe.js';
import { Wheels } from '../../client/src/vehicles/car/wheels.js';
import { createPhysics, type Physics } from '../../client/src/world/physics.js';

const DT = 1 / 60;
const MASS = 1600;
async function ground() {
  const phys = await createPhysics();
  const { world } = phys;
  world.timestep = DT;
  phys.box(0, -0.5, 0, 900, 0.5, 900);
  return { world, phys, RAPIER: phys.RAPIER };
}

/** una scocca su quattro ruote, col motore dietro */
function car(phys: Physics) {
  const { RAPIER, world } = phys;
  const body = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 0.6, 0).setCanSleep(false),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(2.1, 0.3, 0.75).setTranslation(0, 0.05, 0).setMass(MASS),
    body,
  );
  const wheels = new Wheels(phys, body);
  for (const x of [1.2, -1.2])
    for (const z of [-0.65, 0.65])
      wheels.add({ at: new THREE.Vector3(x, 0, z), front: x > 0, radius: 0.3, rest: 0.42 });
  for (const w of wheels.list) w.grip = 1.8;
  return { body, wheels };
}

test('col motore più forte che si può la pancia non tocca e la macchina va dritta', async () => {
  const { phys, world } = await ground();
  const { body, wheels } = car(phys);
  for (let i = 0; i < 240; i++) {
    for (const w of wheels.list) w.drive = w.front || i < 60 ? 0 : 9000;
    wheels.step(DT);
    world.step();
    if (i < 60) continue;
    // la scocca arriva 0.25 sotto l'origine
    assert.ok(body.translation().y > 0.3, `pancia a ${body.translation().y.toFixed(2)}`);
    assert.ok(Math.abs(body.angvel().y) < 0.05);
  }
  assert.ok(wheels.speed > 15, `solo ${wheels.speed.toFixed(1)} m/s`);
});

test('gas e sterzo a fondo: allarga o stringe, non gira su sé stessa', async () => {
  const { phys, world } = await ground();
  const { body, wheels } = car(phys);
  body.setLinvel({ x: 20, y: 0, z: 0 }, true);
  for (let i = 0; i < 240; i++) {
    for (const w of wheels.list) {
      w.drive = w.front ? 0 : 6000;
      w.steer = w.front ? 0.25 : 0;
    }
    wheels.step(DT);
    world.step();
    assert.ok(Math.abs(body.angvel().y) < 2, `gira a ${body.angvel().y.toFixed(1)} rad/s`);
  }
  assert.ok(wheels.speed > 8);
});

test('le ruote non guidano su quello che sta nel baule o rotola sotto', async () => {
  const { phys, world, RAPIER } = await ground();
  const { wheels, body } = car(phys);
  const run = () => {
    for (let i = 0; i < 90; i++) {
      wheels.step(DT);
      world.step();
    }
    return body.translation().y;
  };
  const y = run();
  const box = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(-1.2, 0.12, 0.65).lockTranslations(),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, 0.1, 0.1).setCollisionGroups(0x00020002),
    box,
  );
  assert.ok(Math.abs(run() - y) < 0.01);
});

test('un cordolo preso forte non la lancia', async () => {
  const { phys, world, RAPIER } = await ground();
  const { body, wheels } = car(phys);
  world.createCollider(RAPIER.ColliderDesc.cuboid(3, 0.07, 9).setTranslation(20, 0.07, 0));
  body.setLinvel({ x: 18, y: 0, z: 0 }, true);
  let top = 0;
  for (let i = 0; i < 180; i++) {
    wheels.step(DT);
    world.step();
    top = Math.max(top, body.translation().y);
  }
  assert.ok(top < 1.1, `in aria a ${top.toFixed(2)}`);
  assert.ok(body.translation().x > 30);
});

const RIDES: [string, GlideTune, [number, number, number], number][] = [
  ['moto', MOTO, [1.05, 0.45, 0.8], 0.75],
  ['furgone', VAN_TUNE, [2.45, 0.8, 0.95], 1.45],
  ['auto', AUTO_TUNE, [2.03, 0.45, 0.8], 1.2],
];
for (const [name, tune, half, axle] of RIDES)
  test(`${name}: in un vicolo fra due muri non si incastra, qualunque cosa si schiacci`, async () => {
    const { phys, world, RAPIER } = await ground();
    const wall = (x: number, z: number, hx: number, hz: number) =>
      world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 2, hz).setTranslation(x, 2, z));
    // un vicolo più stretto del mezzo di traverso, coi paletti in mezzo
    wall(0, -2.1, 30, 0.2);
    wall(0, 2.1, 30, 0.2);
    for (const x of [-12, 5, 14]) wall(x, 1.75, 0.08, 0.08);
    const collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(...half),
      world.createRigidBody(
        RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0),
      ),
    );
    world.step();
    const box = { half, at: [0, half[1] + 0.05, 0] as [number, number, number], axle };
    const nothing = () => {};
    const go = new Glide(
      new THREE.Vector3(),
      0,
      { ...tune },
      box,
      createProbe(phys, collider, () => 0),
      {
        hit: nothing,
        land: nothing,
        rescued: nothing,
      },
    );
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 40; k++) {
      // a caso contro i muri, poi dritto indietro o avanti: da una parte si deve uscire
      const [gas, steer] = [rnd() > 0.4 ? 1 : 0, Math.floor(rnd() * 3) - 1];
      for (let i = 0; i < 50; i++) go.step(DT, { gas, brk: 1 - gas, steer, hand: false });
      assert.ok(Math.abs(go.pos.z) < 2, 'dentro al muro');
      if (Math.abs(go.pos.x) > 22) {
        go.pos.set(0, 0, 0);
        go.yaw = 0;
        go.stop();
      }
      const from = go.pos.clone();
      const { yaw } = go;
      let moved = 0;
      for (const [g, s] of [
        [1, 0],
        [0, 0],
        [1, 1],
        [0, 1],
        [1, -1],
        [0, -1],
      ] as const) {
        go.pos.copy(from);
        go.yaw = yaw;
        go.stop();
        for (let i = 0; i < 90; i++) go.step(DT, { gas: g, brk: 1 - g, steer: s, hand: false });
        moved = Math.max(moved, go.pos.distanceTo(from));
      }
      go.pos.copy(from);
      go.yaw = yaw;
      go.stop();
      assert.ok(
        moved > 0.7,
        `fermo a ${from.x.toFixed(1)}, ${from.z.toFixed(1)} girato ${yaw.toFixed(2)}`,
      );
    }
  });

test('in curva a tavoletta non si passa la punta', async () => {
  const { phys, world, RAPIER } = await ground();
  const collider = world.createCollider(
    RAPIER.ColliderDesc.ball(0.1),
    world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0)),
  );
  world.step();
  const box = { half: [1.05, 0.45, 0.8], at: [0, 0.5, 0], axle: 0.75 } as const;
  const none = () => {};
  const go = new Glide(
    new THREE.Vector3(),
    0,
    { ...MOTO },
    { ...box, half: [...box.half], at: [...box.at] },
    createProbe(phys, collider, () => 0),
    { hit: none, land: none, rescued: none },
  );
  for (let i = 0; i < 900; i++) {
    go.step(DT, { gas: 1, brk: 0, steer: i > 300 ? 1 : 0, hand: false });
    assert.ok(go.speed <= MOTO.top);
  }
});

/** la moto su un piano, coi muri che si vogliono */
async function bike(build?: (w: Awaited<ReturnType<typeof ground>>) => void) {
  const all = await ground();
  const { phys, world, RAPIER } = all;
  build?.(all);
  const collider = world.createCollider(
    RAPIER.ColliderDesc.ball(0.1),
    world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0)),
  );
  world.step();
  const none = () => {};
  const drops: number[] = [];
  const go = new Glide(
    new THREE.Vector3(),
    0,
    { ...MOTO },
    { half: [1.05, 0.45, 0.8], at: [0, 0.5, 0.45], axle: 0.75 },
    createProbe(phys, collider, () => 0),
    { hit: none, land: none, rescued: none, dropped: (v) => drops.push(v) },
  );
  const run = (s: number, gas: number, brk: number, steer: number, each?: () => void) => {
    for (let i = 0; i < s / DT; i++) {
      go.step(DT, { gas, brk, steer, hand: false });
      each?.();
    }
  };
  return { go, run, drops, third: go.third! };
}

test('la moto: il gas tira verso il sidecar, il freno dall’altra parte', async () => {
  const { go, run } = await bike();
  run(1.2, 1, 0, 0);
  // yaw cresce a sinistra, e il sidecar è a destra
  assert.ok(go.yaw < -0.02 && go.yaw > -0.15, `gas ${go.yaw.toFixed(3)}`);
  run(3, 1, 0, 0);
  const { yaw } = go;
  run(1, 0, 1, 0);
  assert.ok(go.yaw - yaw > 0.02 && go.yaw - yaw < 0.15, `freno ${(go.yaw - yaw).toFixed(3)}`);
});

test('la moto: a destra il sidecar si alza e non si ribalta, mollando ricade; a sinistra resta giù', async () => {
  const { run, third, drops, go } = await bike();
  run(3, 1, 0, 0);
  let top = 0;
  run(5, 0.6, 0, -1, () => (top = Math.max(top, third.tilt)));
  assert.ok(top > 0.12 && top < 0.45, `alzato di ${top.toFixed(2)}`);
  assert.ok(go.speed > 5);
  run(1.2, 0, 0, 0);
  assert.ok(third.lift < 0.01 && drops.length > 0, `ancora su ${third.lift.toFixed(2)}`);
  run(2, 1, 0, 0);
  run(4, 1, 0, 1, () => assert.ok(third.lift < 0.02, `su a sinistra ${third.lift}`));
});

test('la moto: piano non si alza, e coi carichi si alza meno', async () => {
  const slow = await bike();
  slow.run(1, 0.5, 0, 0);
  slow.run(4, 0.1, 0, -1, () => assert.ok(slow.go.speed > 6 || slow.third.lift < 0.05));
  const top = async (loads: number) => {
    const b = await bike();
    b.third.loads = loads;
    let t = 0;
    b.run(2.5, 1, 0, 0);
    b.run(4, 0.6, 0, -1, () => (t = Math.max(t, b.third.tilt)));
    return t;
  };
  const [none, gold] = [await top(0), await top(8)];
  assert.ok(gold < none, `${gold} ${none}`);
});

test('la moto: un cordolo sotto la sola ruota del sidecar alza solo quella', async () => {
  const { go, run, third } = await bike(({ world, RAPIER }) => {
    world.createCollider(RAPIER.ColliderDesc.cuboid(40, 0.075, 0.6).setTranslation(50, 0.075, 1.4));
  });
  run(4.2, 0.5, 0, 0, () => (go.yaw = 0));
  assert.ok(go.pos.x > 12);
  assert.ok(go.pos.y < 0.02, `la moto è salita di ${go.pos.y}`);
  assert.ok(Math.abs(third.tilt - Math.atan2(0.15, 1.15)) < 0.05, `inclinata ${third.tilt}`);
});
