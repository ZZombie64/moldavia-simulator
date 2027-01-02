// Le volanti come corpi (client/src/npc/militia/carBody.ts e patrols.ts) contro la macchina vera della banda: un
// tamponamento la sposta e non la lancia, e un'auto vuota non si attraversa.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { bench } from './auto-banco.js';
const { createPatrols } = await import('../../client/src/npc/militia/patrols.js');
type Deps = Parameters<typeof createPatrols>[0];
type Squad = Parameters<typeof createPatrols>[1];
type Crew =
  Parameters<ReturnType<typeof createPatrols>['skid']>[0] extends Iterable<infer C> ? C : never;

/** una volante che tira dritta verso +x a `speed`, dal capo; `fps`: quanti fotogrammi fa il gioco */
async function street(empty: boolean, speed: number, off = 0, fps = 60, raw = false) {
  const b = await bench();
  b.run(1);
  const { car } = b;
  if (empty) car.apply({ ...b.state, seats: b.state.seats.map(() => null) }, [b.me]);
  const scene = new THREE.Scene();
  const nav = { heightAt: () => 0, walkClear: () => true };
  const deps = {
    scene,
    phys: b.phys,
    nav,
    isHost: () => true,
    rides: () => [
      {
        key: 'auto',
        pos: car.position,
        speed: 0,
        body: car.collider.parent()?.handle,
        occupants: empty ? [] : ['io'],
      },
    ],
  } as unknown as Deps;
  const squad = { st: { rides: [], clock: 0 } } as unknown as Squad;
  const p = createPatrols(deps, squad);
  const yaw = -Math.PI / 2;
  const c = {
    id: 'v',
    pos: new THREE.Vector3(-14, 0, off),
    yaw,
    drive: { wheel: { x: -14, z: off, yaw, speed, turn: 0 } },
    gone: false,
    flats: 0,
    dents: 0,
    skid: { x: 0, z: 0, spin: 0 },
  } as unknown as Crew;
  const dt = 1 / fps;
  const subs = Math.ceil(dt * 60 - 0.01);
  const start = car.position.clone();
  const seen = { up: 0, tilt: 0, fast: 0, gap: Infinity };
  const last = new THREE.Vector3().copy(start);
  for (let t = 0; t < 4; t += dt) {
    squad.st.clock += dt;
    p.feel([c]);
    const w = c.drive!.wheel;
    // tira dritto: il gas di chi guida
    w.speed = Math.min(speed, w.speed + 9.5 * dt);
    c.pos.x -= Math.sin(c.yaw) * w.speed * dt;
    c.pos.z -= Math.cos(c.yaw) * w.speed * dt;
    p.skid([c], dt);
    p.placeCar('v', c.pos, c.yaw);
    p.rollCars(dt);
    for (let i = 0; i < subs; i++) {
      car.preStep(dt / subs);
      b.world.timestep = dt / subs;
      b.world.step();
    }
    seen.up = Math.max(seen.up, car.position.y - start.y);
    seen.tilt = Math.max(seen.tilt, Math.abs(b.tilt()));
    seen.fast = Math.max(seen.fast, car.position.distanceTo(last) / dt);
    last.copy(car.position);
    const v = p.cars.get('v')!.solid.at(new THREE.Vector3());
    seen.gap = Math.min(seen.gap, Math.hypot(v.x - car.position.x, v.z - car.position.z));
  }
  const moved = car.position.distanceTo(start);
  if (raw) console.log(seen, moved, c.dents, c.pos, c.yaw);
  return { ...seen, moved, c };
}

for (const fps of [60, 20])
  test(`tamponata a tutta (${fps} al secondo): spinta avanti, non in cielo`, async () => {
    const r = await street(false, 22, 0, fps, !!process.env.VEDI);
    assert.ok(r.up < 0.45, `si è alzata di ${r.up}`);
    assert.ok(r.fast > 4 && r.fast < 22, `va a ${r.fast}`);
    assert.ok(r.moved > 2);
    assert.ok(r.c.dents > 2, 'si ammacca anche lei');
  });

test('presa su uno spigolo: gira, non decolla', async () => {
  const r = await street(false, 18, 1.2, 60, !!process.env.VEDI);
  assert.ok(r.up < 0.45 && r.tilt < 0.6, `su ${r.up}, piega ${r.tilt}`);
});

for (const fps of [60, 20])
  test(`vuota (${fps} al secondo): la volante ci sbatte e si ferma, non la attraversa`, async () => {
    const r = await street(true, 15, 0.3, fps, !!process.env.VEDI);
    assert.ok(r.gap > 2.5, `dentro fino a ${r.gap}`);
    assert.ok(r.moved < 0.05);
  });
