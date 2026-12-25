// Il traffico sul ponte di Navi (client/src/npc/traffic.ts), senza grafica: chi ci passa fa una corsa sola, quindi in
// mezzo al ponte nessuno appare, sparisce, salta o cambia andatura di colpo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTraffic, overlap, type Vehicle } from '../../client/src/npc/traffic.js';
import { NAVI_LAPS } from '../../client/src/npc/navi.js';
import { HALF, TRAFFIC, roadNet } from '../../client/src/world/city/plan.js';
import { BRIDGE } from '../../client/src/world/navi/layout.js';

const SHUTTLE = { hl: 2.6, hw: 1.15 };
const traffic = () => createTraffic(roadNet, TRAFFIC, { ...NAVI_LAPS, shuttleSize: SHUTTLE });
/** da un po' prima del ponte a tutta Navi */
const beyond = (x: number) => x > BRIDGE.x0 - 25;
/** quanto va adesso (m/s) */
const speed = (v: Vehicle) => v.rate * v.trip.speed(v.d);

test('nessuna corsa comincia o finisce sul ponte o a Navi', () => {
  const { trips } = traffic();
  assert.ok(trips.some((t) => t.bridge));
  for (const t of trips)
    for (const p of [t.at(0), t.at(t.len)]) {
      assert.ok(!beyond(p.x), `capo a x ${p.x.toFixed(0)}`);
      assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) > HALF, 'capo dentro il quartiere');
    }
  for (const t of trips)
    assert.equal(
      t.poses.some((p) => beyond(p.x)),
      t.bridge,
    );
});

test('sul ponte posizione e velocità sono continue, a ogni luce', () => {
  const DT = 0.05;
  const { vehicles, update, period } = traffic();
  const before = new Map<Vehicle, { shown: boolean; x: number; z: number; v: number }>();
  const crossed = new Set<Vehicle>();
  const time = period * 3 * 4;
  for (let t = 0; t < time; t += DT) {
    // pieno giorno, tramonto, notte, e di nuovo giorno
    const light = Math.abs(1 - (2 * t) / time);
    update(5000 + t, light, []);
    for (const v of vehicles) {
      const [old, { x, z }] = [before.get(v), v.pose];
      before.set(v, { shown: v.shown, x, z, v: speed(v) });
      if (!old || !beyond(x)) continue;
      assert.equal(v.shown, old.shown, `appare o sparisce a x ${x.toFixed(0)}`);
      if (!v.shown) continue;
      crossed.add(v);
      const far = Math.hypot(x - old.x, z - old.z);
      assert.ok(far < speed(v) * DT + 0.1, `salto di ${far.toFixed(2)} m a x ${x.toFixed(0)}`);
      assert.ok(Math.abs(speed(v) - old.v) < 3 * DT, `scatto a x ${x.toFixed(0)}`);
    }
  }
  assert.equal(crossed.size, vehicles.filter((v) => v.trip.bridge).length);
});

test('in orario nessuno si tocca', () => {
  const { vehicles, update, period } = traffic();
  for (let t = 0; t < period * 3; t += 0.25) {
    update(5000 + t, 1, []);
    const on = vehicles.filter((v) => v.shown);
    on.forEach((a, i) => {
      for (const b of on.slice(i + 1))
        assert.ok(!overlap(a.pose, a.trip.size, b.pose, b.trip.size), `si toccano a ${t} s`);
    });
  }
});

test('col ponte alzato non ci passa nessuno, e col giorno ripartono al loro posto', () => {
  const { vehicles, update } = traffic();
  update(5000, 1, []);
  assert.ok(vehicles.some((v) => v.shown && beyond(v.pose.x)));
  for (let t = 0.1; t < 200; t += 0.1) {
    update(5000 + t, 1, [], true);
    assert.ok(!vehicles.some((v) => v.shown && v.trip.bridge));
  }
  update(5200.1, 1, []);
  const other = traffic();
  other.update(5200.1, 1, []);
  vehicles.forEach((v, i) => {
    const o = other.vehicles[i]!;
    assert.equal(v.shown, o.shown);
    // chi è già per strada può essere avanti di un passo (0,1 s)
    if (v.shown) assert.ok(Math.hypot(v.pose.x - o.pose.x, v.pose.z - o.pose.z) < 1.2);
  });
});
