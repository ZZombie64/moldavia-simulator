// Il furgone della banda (shared/src/van.ts): rotto a Navi, trascinato con la corda, aggiustato, e caricato di notte.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  JOB_DROP,
  NIGHT_REAL_MS,
  RANKS,
  ROPE,
  VAN,
  VAN_HOME,
  VAN_PARTS,
  VAN_TAIL,
  VAN_WRECK,
  ahead,
  hitchOf,
  ropeGap,
  towStep,
  vanSpace,
  type GangState,
  type SidecarState,
  type Vec3,
} from '@game/shared';
import { band, closeAll, loot, pass, saved, start, type Player } from './banco.js';

afterEach(closeAll);

const HOME = [-97, 0, 27];
const RICH: Partial<GangState> = { garage: 3, money: 30000, earned: RANKS[VAN.rank]!.at };
const van = (p: Player) => {
  pass(0.2);
  return p.last('snapshot')!.van as SidecarState | null;
};
/** mette la macchina in `pos`, che guarda a ovest; chi parla deve già guidarla */
const carAt = (p: Player, x: number, z: number, speed = 0) => {
  p.go([x, 0, z]);
  p.say({
    t: 'car',
    pos: [x, 0.6, z],
    rot: [0, 1, 0, 0],
    vel: [-speed, 0, 0],
    throttle: 0,
    steer: 0,
    horn: false,
    hand: false,
  });
};
function drive(p: Player) {
  const [x, , z] = p.last('snapshot')!.car.pos;
  p.go([x + 1.5, 0, z]);
  p.say({ t: 'seat', seat: 0 });
}
/** la macchina col baule davanti al muso del furgone */
const HOOKED = VAN_WRECK.pos[0] - 6;

test('la corda: lenta non tira, tesa il furgone segue la macchina, troppo lontano si spezza', () => {
  const v = { pos: [0, 0, 0] as Vec3, yaw: 0 };
  assert.ok(towStep(v, { pos: [5.5, 0, 0], yaw: 0 }));
  assert.deepEqual(v.pos, [0, 0, 0]);
  // una curva intera: la corda non si allunga mai e il muso finisce dietro alla macchina
  const car = { pos: [5.5, 0, 0] as Vec3, yaw: 0 };
  for (let i = 0; i < 400; i++) {
    car.yaw += 0.004;
    car.pos = [car.pos[0] + Math.cos(car.yaw) * 0.1, 0, car.pos[2] - Math.sin(car.yaw) * 0.1];
    assert.ok(towStep(v, car));
    assert.ok(ropeGap(v, car) < ROPE.length + 0.01);
  }
  assert.ok(Math.abs(car.yaw - v.yaw) < 0.4, `${car.yaw} ${v.yaw}`);
  assert.ok(Math.hypot(v.pos[0] - hitchOf(car)[0], v.pos[2] - hitchOf(car)[2]) < 5);
  assert.equal(towStep(v, { pos: [400, 0, 0], yaw: 0 }), false);
});

test('senza capannone non si aggancia', async () => {
  const [a] = await band('stretti', ['a'], { ...RICH, garage: 2 });
  pass(0.2);
  drive(a!);
  carAt(a!, HOOKED, VAN_WRECK.pos[2]);
  a!.go(VAN_WRECK.pos);
  a!.say({ t: 'van', act: 'hook' });
  assert.match(JSON.stringify(a!.last('error')), /capannone/);
  assert.ok(!van(a!)!.tow);
});

test('si aggancia a Navi, si trascina fino al garage e resta lì', async () => {
  const [a, b] = await band('traino', ['a', 'b'], RICH);
  assert.deepEqual(van(a!)!.pos, VAN_WRECK.pos);
  b!.go(VAN_WRECK.pos);
  b!.say({ t: 'van', act: 'hook' });
  assert.ok(!van(a!)!.tow, 'la macchina è a casa');
  b!.say({ t: 'van', act: 'ride' });
  assert.equal(van(a!)!.rider, null, 'rotto non si guida');
  drive(a!);
  carAt(a!, HOOKED, VAN_WRECK.pos[2]);
  b!.say({ t: 'van', act: 'hook' });
  assert.ok(van(a!)!.tow);
  // di traverso fino all'altezza del garage, poi dritti
  for (let i = 0; i < 80; i++)
    carAt(a!, HOOKED - i * 2, VAN_WRECK.pos[2] + ((JOB_DROP.z - VAN_WRECK.pos[2]) * i) / 80, 10);
  for (let x = HOOKED - 160; x > JOB_DROP.x - 5; x -= 2) carAt(a!, x, JOB_DROP.z, 10);
  const v = van(a!)!;
  assert.ok(v.tow && Math.hypot(v.pos![0] - JOB_DROP.x, v.pos![2] - JOB_DROP.z) < JOB_DROP.r);
  assert.equal(saved('traino').van, undefined, 'in corsa non conta');
  carAt(a!, JOB_DROP.x - 5, JOB_DROP.z);
  assert.equal(van(a!), null);
  assert.deepEqual(saved('traino').van, {});
});

test('la corda si spezza, si slega, e a metà strada torna a Navi', async () => {
  const [a] = await band('corda', ['a'], RICH);
  pass(0.2);
  drive(a!);
  const hook = () => {
    carAt(a!, HOOKED, VAN_WRECK.pos[2]);
    a!.go(VAN_WRECK.pos);
    a!.say({ t: 'van', act: 'hook' });
  };
  hook();
  assert.ok(van(a!)!.tow);
  a!.say({ t: 'van', act: 'hook' });
  assert.ok(!van(a!)!.tow, 'slegato');
  hook();
  carAt(a!, 0, 0);
  assert.ok(!van(a!)!.tow, 'spezzata');
  hook();
  for (let x = HOOKED; x > 250; x -= 2) carAt(a!, x, VAN_WRECK.pos[2], 10);
  assert.ok(van(a!)!.pos![0] < 260);
  start([a!]);
  assert.deepEqual(van(a!)!.pos, VAN_WRECK.pos);
});

test('aggiustarlo: coi soldi, il grado, di giorno e in garage; poi i pezzi', async () => {
  const [a] = await band('officina-v', ['a'], {
    ...RICH,
    money: VAN.price - 1,
    earned: 0,
    van: {},
  });
  const gang = () => saved('officina-v');
  const fix = () => a!.say({ t: 'garage', action: { do: 'van' } });
  a!.go(HOME);
  fix();
  assert.match(JSON.stringify(a!.last('error')), new RegExp(RANKS[VAN.rank]!.name));
  assert.ok(!a!.lobby.gang.van!.fixed);
  closeAll();

  const [b] = await band('officina-v', ['b'], { ...RICH, van: {} });
  b!.go([0, 0, 0]);
  b!.say({ t: 'garage', action: { do: 'van' } });
  b!.go(HOME);
  b!.say({ t: 'garage', action: { do: 'vanPart', id: 'motore' } });
  assert.equal(gang().money, RICH.money, 'da fuori no, e i pezzi solo dopo');
  b!.say({ t: 'garage', action: { do: 'van' } });
  b!.say({ t: 'garage', action: { do: 'van' } });
  assert.deepEqual([gang().van, gang().money], [{ fixed: true }, RICH.money! - VAN.price]);
  for (const id of ['scaffali', 'scaffali', 'constructor'])
    b!.say({ t: 'garage', action: { do: 'vanPart', id } });
  assert.deepEqual(gang().van!.parts, ['scaffali']);
  assert.equal(gang().money, RICH.money! - VAN.price - VAN_PARTS.scaffali.price);
  assert.equal(vanSpace(gang().van), VAN.space + VAN.shelves);
  assert.equal(van(b!), null, 'di giorno sta dentro');
});

test('di notte ci si sale in cinque, e quello che c’è dentro si vende se torna', async () => {
  const names = ['a', 'b', 'c', 'd', 'e'];
  for (const back of [true, false]) {
    const all = await band(`carico-${back}`, names, { ...RICH, van: { fixed: true } });
    start(all);
    const a = all[0]!;
    assert.deepEqual(van(a)!.pos, VAN_HOME.pos);
    const { apt, id } = loot(a.world.lootSeed).next().value!;
    a.say({ t: 'open', door: apt });
    a.say({ t: 'pick', item: id });
    a.go([0, 0, 0]);
    a.say({ t: 'van', act: 'load', items: [id] });
    assert.equal(itemAt(a, id), 'held', 'da lontano no');
    a.go(ahead(VAN_HOME, VAN_TAIL - 1));
    a.say({ t: 'van', act: 'load', items: [id] });
    assert.equal(itemAt(a, id), 'van');
    a.say({ t: 'van', act: 'unload' });
    assert.equal(itemAt(a, id), 'world');
    a.say({ t: 'pick', item: id });
    a.say({ t: 'van', act: 'load', items: [id] });
    for (const p of all) {
      p.go(VAN_HOME.pos);
      p.say({ t: 'van', act: 'ride' });
    }
    assert.deepEqual(
      [van(a)!.rider, ...van(a)!.mates!],
      names.map((n) => a.lobby.players.find((p) => p.name === n)!.id),
    );
    if (!back) a.say({ t: 'sidecar', pos: [60, 0, 0], yaw: 0, speed: 0, throttle: 0, steer: 0 });
    a.say({ t: 'sidecarRide', on: false });
    assert.equal(van(a)!.rider, null);
    const money = a.lobby.gang.money;
    pass(NIGHT_REAL_MS / 1000 + 1);
    assert.equal(a.lobby.gang.money > money, back);
    closeAll();
  }
});
const itemAt = (p: Player, item: string) =>
  p
    .all('item')
    .filter((m) => m.item === item)
    .at(-1)?.state?.at;
