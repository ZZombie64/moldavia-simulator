// La moto col sidecar della banda (shared/src/mechanic.ts): si sblocca col colpo, si compra da Ponchutov, si guida sempre.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  APRON,
  GANG_MOTO,
  GANG_MOTO_ID,
  ITEMS,
  MOTO_HOME,
  NIGHT_REAL_MS,
  freshPrep,
  itemKindOf,
  type GangState,
  type Vec3,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { band, closeAll, live, loot, pass, saved, start, type Player } from './banco.js';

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

test('la guida uno alla volta, di giorno e di notte, e all’alba è di nuovo a casa', async () => {
  const [a, b] = await band('guida', ['a', 'b'], { ...open(0), moto: true });
  a!.go([0, 0, 0]);
  ride(a!);
  assert.equal(moto(a!)!.rider, null, 'da lontano no');
  for (const p of [a!, b!]) p.go(MOTO_HOME.pos);
  ride(a!);
  ride(b!);
  assert.equal(moto(a!)!.rider, 'a');
  assert.deepEqual(moto(a!)!.crew, ['b'], 'il secondo si siede nel sidecar, anche di giorno');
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

/** in mano a chi parla: la prima roba pesante di stanotte che va bene */
function hold(p: Player, room: string, ok: (kind: string) => boolean, skip = '') {
  const { lootSeed, items } = rooms.get(room)!.world;
  for (const l of loot(lootSeed)) {
    const kind = itemKindOf(lootSeed, l.id)!;
    if (l.id === skip || items[l.id] || !ITEMS[kind].hands || !ok(kind)) continue;
    items[l.id] = { at: 'held', by: p.id };
    return l.id;
  }
  throw new Error('niente di pesante');
}
const at = (room: string, id: string) => rooms.get(room)!.world.items[id]!;
const still = { t: 'sidecar', yaw: 0, speed: 0, throttle: 0, steer: 0 } as const;

test('nel sidecar un posto solo: resta seduto se chi guida scende, e il terzo non ci sta', async () => {
  const [a, b, c] = await band('posto', ['a', 'b', 'c'], { ...open(0), moto: true });
  start([a!, b!, c!]);
  for (const p of [a!, b!, c!]) p.go(MOTO_HOME.pos);
  ride(a!);
  a!.say({ ...still, speed: 9, pos: MOTO_HOME.pos });
  ride(b!);
  assert.ok(!moto(a!)!.crew?.length, 'in corsa non si sale');
  a!.say({ ...still, pos: MOTO_HOME.pos });
  ride(b!);
  ride(c!);
  assert.deepEqual(moto(a!)!.crew, ['b']);
  b!.say({ ...still, pos: [0, 0, 0] });
  assert.deepEqual(moto(a!)!.pos, MOTO_HOME.pos, 'dal sidecar non si guida');
  const id = hold(c!, 'posto', () => true);
  c!.say({ t: 'sidecarLoad', item: id, apt: GANG_MOTO_ID });
  assert.equal(at('posto', id).at, 'held', 'con uno seduto la roba non ci sta');
  ride(a!, false);
  assert.equal(moto(a!)!.rider, null);
  assert.deepEqual(moto(a!)!.crew, ['b'], 'lui resta lì');
  ride(b!);
  assert.equal(moto(a!)!.rider, null, 'prima scende');
  ride(b!, false);
  ride(b!);
  assert.equal(moto(a!)!.rider, 'b');
  assert.deepEqual(moto(a!)!.crew, []);
  ride(c!);
  a!.say({ t: 'arrest', id: 'c', by: 'm1' });
  assert.deepEqual(moto(a!)!.crew, [], 'preso: giù');
});

test('una cosa pesante nel sidecar: si riprende da fermi, e all’alba vale se la moto è a casa', async () => {
  for (const back of [true, false]) {
    const room = `carico-moto-${back}`;
    const [a, b] = await band(room, ['a', 'b'], { ...open(0), moto: true });
    start([a!, b!]);
    const big = hold(a!, room, (k) => k !== 'motocoltivatore');
    const load = (item: string) => a!.say({ t: 'sidecarLoad', item, apt: GANG_MOTO_ID });
    a!.go([0, 0, 0]);
    load(big);
    assert.equal(at(room, big).at, 'held', 'da lontano no');
    a!.go(MOTO_HOME.pos);
    load(big);
    assert.deepEqual(at(room, big), { at: 'sidecar', apt: GANG_MOTO_ID });
    const two = hold(a!, room, (k) => k !== 'motocoltivatore', big);
    load(two);
    assert.equal(at(room, two).at, 'held', 'una sola');
    delete rooms.get(room)!.world.items[two];
    ride(a!);
    b!.go(MOTO_HOME.pos);
    ride(b!);
    assert.ok(!moto(a!)!.crew?.length, 'con la roba dentro non ci si siede');
    a!.say({ ...still, speed: 9, pos: MOTO_HOME.pos });
    b!.say({ t: 'pick', item: big });
    assert.equal(at(room, big).at, 'sidecar', 'in corsa non si tira giù');
    a!.say({ ...still, pos: MOTO_HOME.pos });
    b!.say({ t: 'pick', item: big });
    assert.deepEqual(at(room, big), { at: 'held', by: 'b' });
    b!.say({ t: 'sidecarLoad', item: big, apt: GANG_MOTO_ID });
    if (!back) a!.say({ ...still, pos: [40, 0, 40] });
    pass(NIGHT_REAL_MS / 1000 + 1);
    const { kept, lost } = a!.lobby.lastNight!;
    assert.equal(kept?.length, back ? 1 : undefined, 'va nella stash');
    assert.equal(lost.length, back ? 0 : 1);
    assert.equal(at(room, big).at, back ? 'stash' : 'held', 'di giorno non è più sulla moto');
  }
});

test('la moto di una villetta, ancora nel cortile: si carica e poi si guida via con la roba', async () => {
  const [a, b] = await band('villa-moto', ['a', 'b']);
  start([a!, b!]);
  const { bikes } = rooms.get('villa-moto')!;
  // certe notti c'è: qui sempre
  bikes.sidecar = { apt: 'v1', speed: 0, throttle: 0, steer: 0, rider: null };
  const id = hold(a!, 'villa-moto', (k) => k !== 'motocoltivatore');
  a!.say({ t: 'sidecarLoad', item: id, apt: 'v1' });
  assert.deepEqual(at('villa-moto', id), { at: 'sidecar', apt: 'v1' });
  a!.say({ t: 'sidecarRide', on: true });
  assert.equal(bikes.sidecar.rider, 'a');
  b!.say({ t: 'sidecarRide', on: true });
  assert.ok(!bikes.sidecar.crew?.length, 'il posto l’ha preso la roba');
  a!.say({ ...still, pos: MOTO_HOME.pos });
  pass(NIGHT_REAL_MS / 1000 + 1);
  assert.equal(a!.lobby.lastNight!.lost.length, 0);
  assert.equal(a!.lobby.lastNight!.kept?.length, 1, 'riportata a casa va nella stash');
});
