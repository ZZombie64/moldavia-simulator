// Il porto di Navi (docs/porto.md): chi fa il giro sulle navi, la sirena, le stive, la barca rubata.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BOAT_HOME,
  BOAT_ID,
  BOAT_LANDING,
  BOAT_LOAD,
  HEARD_REST,
  LADDERS,
  NIGHT_REAL_MS,
  PLACES,
  ROUNDS,
  placeAt,
  placeDoors,
  placeLocal,
  placeLoot,
  placeWorld,
  roundTime,
  watchAt,
  type PlaceId,
  type Vec3,
} from '@game/shared';
import { band, pass, start, until } from './banco.js';

const BOARD: Vec3 = [BOAT_HOME.pos[0], -0.6, BOAT_HOME.pos[2] + 1.5];
/** un punto davanti alla porta di quel posto, dalla parte giusta */
const atDoor = (id: PlaceId): Vec3 => {
  const { at, out } = placeDoors(id)[0]!;
  const [x, z] = placeWorld(id, at[0] + out[0] * 0.8, at[1] + out[1] * 0.8);
  return [x, 0, z];
};

test('chi fa il giro resta sulla sua nave, senza saltare da un punto all’altro', () => {
  for (const r of ROUNDS) {
    let was = watchAt(r, 0);
    for (let t = 0; t < roundTime(r) + 5; t += 0.1) {
      const w = watchAt(r, t);
      assert.equal(placeAt(w.x, w.z), r.place, `${r.bi} al secondo ${t}`);
      assert.ok(Math.hypot(w.x - was.x, w.z - was.z) < r.speed * 0.1 + 1e-6, `${r.bi} salta`);
      assert.ok(Math.hypot(...w.look) > 0.01);
      was = w;
    }
  }
});

test('sentito un rumore si ferma a guardarlo, poi riprende da dov’era', () => {
  for (const r of ROUNDS)
    for (const t of [5, 23, 41, 60]) {
      const at = watchAt(r, t);
      const noise: [number, number, number] = [t, at.x + 3, at.z];
      const still = watchAt(r, t + HEARD_REST / 2, [noise]);
      assert.ok(Math.hypot(still.x - at.x, still.z - at.z) < 1e-6, 'resta lì');
      assert.ok(still.look[0] > 2.9, 'guarda da quella parte');
      const later = watchAt(r, t + HEARD_REST + 4, [noise]);
      const same = watchAt(r, t + 4);
      assert.ok(Math.hypot(later.x - same.x, later.z - same.z) < 1e-6, 'riprende il giro');
    }
});

test('le navi e la torre non si pestano i piedi, e la roba sta dentro', () => {
  const ids = Object.keys(PLACES) as PlaceId[];
  for (const id of ids)
    for (const seed of [1, 7, 99])
      for (const l of placeLoot(seed, id)) {
        const [x, z] = placeWorld(id, l.at[0], l.at[2]);
        assert.equal(placeAt(x, z), id, l.id);
        const [lx, lz] = placeLocal(id, x, z);
        assert.ok(Math.abs(lx - l.at[0]) + Math.abs(lz - l.at[2]) < 1e-6);
      }
  assert.equal(new Set(ROUNDS.map((r) => r.bi)).size, ROUNDS.length);
  for (const l of LADDERS) assert.ok(l.top[1] - l.low[1] > 1);
});

test('un rumore lo sentono tutti nello stesso momento, e non due di fila', async () => {
  const [a, b] = await band('porto-rumore', ['a', 'b']);
  start([a!, b!]);
  pass(20);
  const r = ROUNDS[1]!;
  const w = watchAt(r, 20);
  a!.go([0, 0, 0]);
  a!.say({ t: 'heard', bi: r.bi });
  assert.equal(b!.last('heard'), undefined, 'da lontano non sente');
  a!.go([w.x + 4, 0.8, w.z]);
  a!.say({ t: 'heard', bi: r.bi });
  a!.say({ t: 'heard', bi: r.bi });
  assert.equal(b!.all('heard').length, 1);
  assert.deepEqual(b!.last('heard'), a!.last('heard'));
  pass(HEARD_REST + 4);
  const again = watchAt(r, 20 + HEARD_REST + 4, [b!.last('heard')!.noise]);
  a!.go([again.x, 0.8, again.z]);
  a!.say({ t: 'heard', bi: r.bi });
  assert.equal(b!.all('heard').length, 2);
  a!.say({ t: 'heard', bi: 42 });
  assert.equal(b!.all('heard').length, 2, 'solo chi fa il giro');
});

test('visti sulla nave: prima si può fermare, poi suona la sirena e arriva la milizia', async () => {
  const [a, b] = await band('porto-sirena', ['a', 'b']);
  start([a!, b!]);
  a!.go([PLACES.chiatta.x, 0.2, PLACES.chiatta.z]);
  a!.say({ t: 'porter', bi: 195 });
  assert.equal(b!.last('porter')!.bi, 195);
  assert.equal(b!.last('siren'), undefined);
  assert.ok(until(() => !!b!.last('siren'), 15));
  pass(5);
  assert.equal(b!.all('siren').length, 1);
});

test('anche il custode del battello suona la sirena', async () => {
  const [a, b] = await band('porto-battello', ['a', 'b']);
  start([a!, b!]);
  a!.go([PLACES.battello.x, 0, PLACES.battello.z]);
  a!.say({ t: 'porter', bi: PLACES.battello.keeper!.bi });
  assert.ok(until(() => !!b!.last('siren'), 15));
});

test('nel battello e nella baracca del pontone si entra scassinando', async () => {
  const [a] = await band('porto-nuove', ['a']);
  start([a!]);
  for (const id of ['battello', 'pontone'] as const) {
    const thing = placeLoot(a!.world.lootSeed, id).find((l) => !l.yard)!;
    a!.go(atDoor(id));
    a!.say({ t: 'pick', item: thing.id });
    assert.notEqual(a!.last('item')?.item, thing.id, `${id}: a porta chiusa`);
    a!.say({ t: 'place', place: id, act: 'porta' });
    assert.equal(a!.last('door')!.door, id);
    a!.say({ t: 'pick', item: thing.id });
    assert.equal(a!.last('item')!.item, thing.id);
    a!.say({ t: 'drop', item: thing.id, pos: atDoor(id) });
  }
});

test('la porta delle cabine si scassina da poppa o da prua, le casse in stiva no', async () => {
  const [a] = await band('porto-porte', ['a']);
  start([a!]);
  const seed = a!.world.lootSeed;
  const cabin = placeLoot(seed, 'crociera').find((l) => !l.yard)!;
  a!.say({ t: 'pick', item: cabin.id });
  assert.equal(a!.last('item'), undefined, 'a porta chiusa');
  const [bow] = placeDoors('crociera').slice(1);
  const [x, z] = placeWorld('crociera', bow!.at[0] + 0.8, bow!.at[1]);
  a!.go([x, 0.8, z]);
  a!.say({ t: 'place', place: 'crociera', act: 'porta' });
  assert.equal(a!.last('door')!.door, 'crociera');
  a!.say({ t: 'pick', item: cabin.id });
  assert.equal(a!.last('item')!.item, cabin.id);
  const crate = placeLoot(seed, 'chiatta').find((l) => l.yard)!;
  a!.say({ t: 'pick', item: crate.id });
  assert.equal(a!.last('item')!.item, crate.id, 'la stiva è aperta');
  a!.go(atDoor('torre'));
  a!.say({ t: 'place', place: 'torre', act: 'porta' });
  assert.equal(a!.last('door')!.door, 'torre');
});

test('la barca: uno guida, gli altri si siedono, e il timone passa', async () => {
  const [a, b, c] = await band('porto-barca', ['a', 'b', 'c']);
  start([a!, b!, c!]);
  const boat = () => (pass(0.2), a!.last('snapshot')!.boat!);
  a!.go([0, 0, 0]);
  a!.say({ t: 'sidecarRide', on: true, which: BOAT_ID });
  assert.equal(boat().rider, null, 'da lontano non si sale');
  for (const p of [a!, b!]) {
    p.go(BOARD);
    p.say({ t: 'sidecarRide', on: true, which: BOAT_ID });
  }
  assert.equal(boat().rider, 'a');
  assert.deepEqual(boat().crew, ['b']);
  const move = { t: 'sidecar', yaw: 1, speed: 5, throttle: 1, steer: 0 } as const;
  const there: Vec3 = [BOAT_LANDING.x + 4, -1.2, BOAT_LANDING.z];
  b!.say({ ...move, pos: [0, 0, 0] });
  assert.deepEqual(boat().pos, BOAT_HOME.pos, 'chi non guida non la muove');
  a!.say({ ...move, pos: there });
  assert.deepEqual(boat().pos, there);
  a!.say({ t: 'sidecarRide', on: false });
  assert.equal(boat().rider, 'b');
  assert.deepEqual(boat().crew, []);
  b!.hangUp();
  assert.ok(
    until(() => a!.last('snapshot')!.boat!.rider === null, 120),
    'chi se ne va la lascia',
  );
});

test('quattro casse sul fondo; a terra si riprendono, all’alba quello che resta a bordo è perso', async () => {
  const [a] = await band('porto-carico', ['a']);
  start([a!]);
  const seed = a!.world.lootSeed;
  const heavy = [
    ...placeLoot(seed, 'chiatta').filter((l) => l.yard),
    ...placeLoot(seed, 'crociera').filter((l) => l.yard),
  ].slice(0, BOAT_LOAD + 1);
  assert.equal(heavy.length, BOAT_LOAD + 1);
  a!.go(BOARD);
  for (const l of heavy) {
    a!.say({ t: 'pick', item: l.id });
    a!.say({ t: 'boatLoad', item: l.id });
    a!.say({ t: 'drop', item: l.id, pos: BOARD });
  }
  const at = (id: string) =>
    a!
      .all('item')
      .filter((m) => m.item === id)
      .at(-1)!.state!;
  assert.deepEqual(
    heavy.slice(0, BOAT_LOAD).map((l) => at(l.id)),
    [0, 1, 2, 3].map((n) => ({ at: 'barca', n })),
  );
  assert.equal(at(heavy[BOAT_LOAD]!.id).at, 'world', 'la quinta non ci sta');
  a!.go([0, 0, 0]);
  a!.say({ t: 'pick', item: heavy[0]!.id });
  assert.equal(at(heavy[0]!.id).at, 'barca', 'da lontano no');
  a!.go(BOARD);
  a!.say({ t: 'pick', item: heavy[0]!.id });
  assert.equal(at(heavy[0]!.id).at, 'held');
  a!.go([0, 0, 0]);
  pass(NIGHT_REAL_MS / 1000 + 1);
  assert.equal(a!.lobby.phase, 'lobby');
  assert.ok(a!.lobby.lastNight!.lost.length >= BOAT_LOAD);
  assert.equal(a!.lobby.lastNight!.worth, 0);
});
