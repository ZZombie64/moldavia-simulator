// Il furgone della banda (shared/src/van.ts): rotto a Navi, trascinato con la corda, aggiustato, e poi al posto della
// macchina: scambio, posti, carico, pezzi, e i salvataggi di quando era un mezzo a parte.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  ART_PRICE,
  ART_SIZE,
  packArt,
  unpackArt,
  APRON,
  CAR_HOME,
  CAR_SINK,
  DEV_PASSWORD,
  HEIST_ROLES,
  NIGHT_REAL_MS,
  RANKS,
  ROPE,
  VAN,
  VAN_HOME,
  VAN_SHELVES,
  VAN_TAIL,
  VAN_WRECK,
  carBars,
  carKind,
  carPartsOf,
  carStats,
  hitchOf,
  mountedPart,
  paintOf,
  partById,
  partOn,
  TROPHIES,
  ropeGap,
  towStep,
  vanDelivered,
  trunkSpace,
  TRUNK,
  TRUNK_SHELVES,
  ITEMS,
  itemKindOf,
  itemValue,
  fitsTrunk,
  type GangState,
  type SidecarState,
  type Vec3,
} from '@game/shared';
import { rooms } from '../src/game.js';
import {
  band,
  closeAll,
  live,
  loot,
  pass,
  saved,
  start,
  toMechanic,
  type Player,
} from './banco.js';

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

test('si aggancia a Navi, si trascina fino da Ponchutov e resta lì', async () => {
  const [a, b] = await band('traino', ['a', 'b'], RICH);
  assert.deepEqual(van(a!)!.pos, VAN_WRECK.pos);
  b!.go(VAN_WRECK.pos);
  b!.say({ t: 'van', act: 'hook' });
  assert.ok(!van(a!)!.tow, 'la macchina è a casa');
  drive(a!);
  carAt(a!, HOOKED, VAN_WRECK.pos[2]);
  b!.say({ t: 'van', act: 'hook' });
  assert.ok(van(a!)!.tow);
  // di traverso fino all'altezza dell'officina, poi dritti
  for (let i = 0; i < 80; i++)
    carAt(a!, HOOKED - i * 2, VAN_WRECK.pos[2] + ((APRON[2] - VAN_WRECK.pos[2]) * i) / 80, 10);
  for (let x = HOOKED - 160; x > APRON[0] - 5; x -= 2) carAt(a!, x, APRON[2], 10);
  const v = van(a!)!;
  assert.ok(v.tow && vanDelivered(v.pos!));
  assert.equal(saved('traino').van, undefined, 'in corsa non conta');
  carAt(a!, APRON[0] - 5, APRON[2]);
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

test('aggiustarlo: coi soldi, il grado, di giorno e da Ponchutov; poi gli scaffali', async () => {
  const [a] = await band('officina-v', ['a'], {
    ...RICH,
    money: VAN.price - 1,
    earned: 0,
    van: {},
  });
  const gang = () => saved('officina-v');
  const fix = () => a!.say({ t: 'garage', action: { do: 'van' } });
  a!.go(APRON);
  fix();
  assert.match(JSON.stringify(a!.last('error')), new RegExp(RANKS[VAN.rank]!.name));
  assert.ok(!a!.lobby.gang.van!.fixed);
  closeAll();

  const [b] = await band('officina-v', ['b'], { ...RICH, van: {} });
  b!.go(HOME);
  b!.say({ t: 'garage', action: { do: 'van' } });
  b!.go(APRON);
  b!.say({ t: 'garage', action: { do: 'shelves' } });
  b!.say({ t: 'garage', action: { do: 'car', kind: 'furgone' } });
  assert.equal(gang().money, RICH.money, 'da fuori no, e i pezzi solo dopo');
  b!.say({ t: 'garage', action: { do: 'van' } });
  b!.say({ t: 'garage', action: { do: 'van' } });
  assert.deepEqual([gang().van, gang().money], [{ fixed: true }, RICH.money! - VAN.price]);
  b!.say({ t: 'garage', action: { do: 'shelves' } });
  b!.say({ t: 'garage', action: { do: 'shelves' } });
  assert.deepEqual(gang().van!.parts, ['scaffali']);
  assert.equal(gang().money, RICH.money! - VAN.price - VAN_SHELVES.price);
  assert.equal(trunkSpace(gang(), 'furgone'), TRUNK.furgone + TRUNK_SHELVES);
  assert.equal(van(b!), null, 'il relitto non c’è più');
  assert.equal(carKind(gang()), 'berlina', 'finché non lo si sceglie si usa la macchina');
});

const itemAt = (p: Player, item: string) =>
  p
    .all('item')
    .filter((m) => m.item === item)
    .at(-1)?.state?.at;
const car = (p: Player) => {
  pass(0.2);
  return p.last('snapshot')!.car;
};
const use = (p: Player, kind: 'berlina' | 'fuga' | 'furgone') =>
  p.say({ t: 'garage', action: { do: 'car', kind } });
const FIVE = ['a', 'b', 'c', 'd', 'e'];
/** aggiustato e già scelto */
const ON: Partial<GangState> = { ...RICH, van: { fixed: true, on: true } };
/** dove si carica, col furgone sul ponte: il muso guarda fuori (sud) */
const TAIL = [CAR_HOME.pos[0], 0, CAR_HOME.pos[2] + VAN_TAIL - 0.5];
/** di notte, un po' di roba (pesante, o da borsa) in mano a chi parla, senza andarla a prendere */
function give(p: Player, room: string, n: number, heavy = true) {
  const { world, loot: state } = rooms.get(room)!;
  const ids: string[] = [];
  for (const l of loot(world.lootSeed)) {
    if (ids.length === n) break;
    if (fitsTrunk(itemKindOf(world.lootSeed, l.id)!) !== heavy) continue;
    world.items[l.id] = { at: 'held', by: p.id };
    state.lastHolder.set(l.id, p.id);
    ids.push(l.id);
  }
  return ids;
}

test('lo scambio: uno solo in uso, coi suoi posti, la sua altezza, i suoi pezzi e la sua vernice', async () => {
  const [a] = await band('scambio', ['a'], {
    ...RICH,
    carPaint: 3,
    van: { fixed: true },
    getaway: { on: true, paint: 2 },
  });
  const gang = () => saved('scambio');
  use(a!, 'furgone');
  assert.equal(carKind(live('scambio')), 'fuga', 'da lontano no');
  pass(0.2);
  toMechanic(a!);
  a!.say({ t: 'seat', seat: 1 });
  use(a!, 'furgone');
  assert.equal(carKind(live('scambio')), 'fuga', 'con qualcuno a bordo no');
  a!.say({ t: 'seat', seat: null });
  const y = car(a!).pos[1];
  use(a!, 'furgone');
  assert.deepEqual([gang().van!.on, gang().getaway!.on], [true, false]);
  assert.deepEqual([car(a!).seats.length, car(a!).windows.length], [5, 5]);
  assert.ok(Math.abs(car(a!).pos[1] - (y + CAR_SINK.fuga - CAR_SINK.furgone)) < 1e-9);
  assert.equal(paintOf(gang()), 0);
  // un pezzo montato sul furgone è solo suo, e costa come sul furgone
  const { money } = gang();
  a!.say({ t: 'garage', action: { do: 'part', id: 'motore-1' } });
  const price = partOn(partById('motore-1')!, 'furgone').price;
  assert.equal(money - gang().money, price);
  assert.ok(price > partById('motore-1')!.price);
  assert.deepEqual(gang().van!.mods, { owned: ['motore-1'], on: { motore: 'motore-1' } });
  assert.equal(gang().carParts, undefined);
  use(a!, 'berlina');
  assert.deepEqual([gang().van!.on, gang().getaway!.on], [false, false]);
  assert.deepEqual([car(a!).seats.length, car(a!).windows.length], [4, 4]);
  assert.ok(Math.abs(car(a!).pos[1] - (y + CAR_SINK.fuga)) < 1e-9);
  assert.deepEqual([paintOf(gang()), carPartsOf(gang()).owned], [3, []]);
  use(a!, 'furgone');
  assert.equal(mountedPart(carPartsOf(gang()), 'motore')!.id, 'motore-1', 'ritrovato montato');
  a!.say({ t: 'garage', action: { do: 'car', kind: 'constructor' as never } });
  assert.equal(carKind(live('scambio')), 'furgone');
});

test('niente scambio col furgone ancora rotto, né con roba dentro', async () => {
  const [a] = await band('scambio-no', ['a'], { ...RICH, van: {} });
  pass(0.2);
  toMechanic(a!);
  use(a!, 'furgone');
  use(a!, 'fuga');
  assert.equal(carKind(live('scambio-no')), 'berlina');
  live('scambio-no').van!.fixed = true;
  const { items } = rooms.get('scambio-no')!.world;
  items.prova = { at: 'trunk' };
  use(a!, 'furgone');
  assert.equal(carKind(live('scambio-no')), 'berlina');
  assert.match(JSON.stringify(a!.last('error')), /scaricata/);
  delete items.prova;
  use(a!, 'furgone');
  assert.equal(carKind(live('scambio-no')), 'furgone');
});

test('la vernice del furgone: la sua, e si può tornare a quella di fabbrica', async () => {
  const [a] = await band('vernice', ['a'], { ...ON, carPaint: 4 });
  a!.go([CAR_HOME.pos[0] - 2, 0, CAR_HOME.pos[2]]);
  for (const paint of [5, 0]) {
    a!.say({ t: 'garage', action: { do: 'paint', paint } });
    assert.deepEqual([saved('vernice').van!.paint, saved('vernice').carPaint], [paint, 4]);
  }
  a!.say({ t: 'garage', action: { do: 'mattress', on: false } });
  assert.notEqual(live('vernice').carMattress, false, 'il materasso è della berlina');
});

test('chi aveva già motore e marmitta del furgone li ritrova montati, e tutti i livelli sono suoi', async () => {
  const [a] = await band('vecchi', ['a'], {
    ...RICH,
    van: { fixed: true, parts: ['motore', 'scaffali', 'marmitta'] },
  });
  const { money } = live('vecchi');
  assert.equal(carKind(live('vecchi')), 'berlina', 'si parte da quello che si usava');
  pass(0.2);
  toMechanic(a!);
  use(a!, 'furgone');
  const parts = () => carPartsOf(saved('vecchi'));
  assert.equal(parts().owned.length, 6);
  assert.deepEqual(parts().on, { motore: 'motore-3', marmitta: 'marmitta-1' });
  assert.equal(trunkSpace(saved('vecchi'), 'furgone'), TRUNK.furgone + TRUNK_SHELVES);
  // rimontarli è gratis, e smontati restano smontati
  a!.say({ t: 'garage', action: { do: 'part', id: 'motore-2' } });
  a!.say({ t: 'garage', action: { do: 'part', id: 'marmitta-0' } });
  assert.deepEqual(parts().on, { motore: 'motore-2' });
  assert.equal(parts().owned.length, 6);
  assert.equal(saved('vecchi').money, money);
  assert.equal(TROPHIES.bolide.goal!.now(saved('vecchi')), 1);
});

test('i numeri: pesa di più, spinge da sotto, e la marmitta nuova si sente la metà', () => {
  const at = (car: 'furgone' | undefined, on = {}) => carStats({ car, owned: [], on });
  const [v, b] = [at('furgone'), at(undefined)];
  assert.ok(v.mass > b.mass && v.torque > b.torque && v.revs < b.revs && v.noise > b.noise);
  assert.equal(at('furgone', { marmitta: 'marmitta-1' }).noise, v.noise / 2);
  const best = {
    motore: 'motore-3',
    marmitta: 'marmitta-3',
    ruote: 'ruote-3',
    ammortizzatori: 'ammortizzatori-3',
  };
  // le barre si muovono e non finiscono mai fuori scala; al massimo resta dietro alla berlina
  const [low, top, car] = [v, at('furgone', best), at(undefined, best)].map((s) => carBars(s!));
  for (const k of ['speed', 'accel', 'grip', 'brakes'] as const) {
    assert.ok(low![k] > 0.05 && low![k] < top![k] && top![k] < 1, `${k} ${low![k]} ${top![k]}`);
    assert.ok(top![k] < car![k], k);
  }
});

test('in cinque sul furgone, in quattro sulla macchina', async () => {
  const all = await band('posti', FIVE, ON);
  const [x, , z] = car(all[0]!).pos;
  all.forEach((p, seat) => {
    p.go([x + 1.5, 0, z]);
    p.say({ t: 'seat', seat });
  });
  assert.deepEqual(car(all[0]!).seats, FIVE);
  assert.ok(saved('posti').trophies?.pieno);
  all[0]!.say({ t: 'seat', seat: 5 });
  assert.equal(car(all[0]!).seats[0], 'a');
  all[4]!.say({ t: 'carCtl', window: 1, radio: 3 });
  assert.deepEqual([car(all[0]!).windows, car(all[0]!).radio], [[0, 0, 0, 0, 1], 0]);
  // si comincia la notte: tutti giù, e i posti restano cinque
  start(all);
  assert.deepEqual(car(all[0]!).seats, Array(5).fill(null));
  all[4]!.go([x + 1.5, 0, z]);
  all[4]!.say({ t: 'seat', seat: 4 });
  all[0]!.say({ t: 'arrest', id: 'e', by: 'm1' });
  assert.equal(car(all[0]!).seats[4], null, 'preso: giù');
  all[3]!.go([x + 1.5, 0, z]);
  all[3]!.say({ t: 'seat', seat: 4 });
  assert.equal(car(all[0]!).seats[4], 'd');
  all[3]!.hangUp();
  assert.equal(car(all[0]!).seats[4], null, 'caduta la linea: giù');
  closeAll();

  const [q] = await band('posti-4', ['a'], RICH);
  q!.go([x + 1.5, 0, z]);
  pass(0.2);
  q!.say({ t: 'seat', seat: 4 });
  assert.ok(!car(q!).seats.includes('a'));
});

test('il carico: solo roba pesante, finché ci sta, e all’alba si vende se il mezzo è tornato', async () => {
  for (const kind of ['berlina', 'fuga', 'furgone'] as const)
    for (const back of [true, false]) {
      const room = `carico-${kind}-${back}`;
      const gang: Partial<GangState> = {
        ...RICH,
        van: { fixed: true, on: kind === 'furgone' },
        getaway: { on: kind === 'fuga' },
      };
      const [a] = await band(room, ['a'], gang);
      start([a!]);
      assert.equal(van(a!), null, 'di mezzi ce n’è uno solo');
      const space = TRUNK[kind];
      const ids = give(a!, room, space + 1);
      const load = (item: string) => a!.say({ t: 'trunk', act: 'load', item });
      a!.go([0, 0, 0]);
      load(ids[0]!);
      assert.equal(itemAt(a!, ids[0]!), undefined, 'da lontano no');
      a!.go(TAIL);
      const [small] = give(a!, room, 1, false);
      load(small!);
      a!.say({ t: 'carCtl', trunk: true });
      a!.say({ t: 'stow', item: small! });
      assert.equal(itemAt(a!, small!), undefined, 'la roba da borsa non ci va');
      a!.say({ t: 'carCtl', trunk: false });
      for (const id of ids) load(id);
      assert.equal(itemAt(a!, ids[space - 1]!), 'trunk');
      assert.equal(itemAt(a!, ids[space]!), undefined, 'una in più resta in mano');
      assert.match(JSON.stringify(a!.last('error')), /pieno/);
      assert.ok(car(a!).trunk, 'si è aperto da solo');
      // lanciata dentro quando è pieno: rotola fuori
      const extra = ids[space]!;
      a!.say({ t: 'stow', item: extra });
      assert.equal(itemAt(a!, extra), 'world');
      a!.say({ t: 'trunk', act: 'unload' });
      assert.equal(itemAt(a!, ids[space - 1]!), 'world', 'giù viene l’ultima');
      a!.say({ t: 'pick', item: extra });
      a!.say({ t: 'stow', item: extra });
      assert.equal(itemAt(a!, extra), 'trunk');
      a!.say({ t: 'pick', item: extra });
      assert.equal(itemAt(a!, extra), 'trunk', 'da dentro si tira giù, non si pesca');
      // si parte: si chiude da solo
      drive(a!);
      const [x, z] = back ? [VAN_HOME.pos[0], VAN_HOME.pos[2]] : [60, 0];
      carAt(a!, x, z, 10);
      assert.ok(!car(a!).trunk);
      a!.say({ t: 'trunk', act: 'unload' });
      assert.equal(itemAt(a!, extra), 'trunk', 'dal volante no');
      a!.say({ t: 'drop', item: small!, pos: [0, 0, 200] });
      a!.say({ t: 'seat', seat: null });
      a!.go([0, 0, 200]);
      const { money } = a!.lobby.gang;
      pass(NIGHT_REAL_MS / 1000 + 1);
      assert.equal(a!.lobby.phase, 'lobby');
      // quello tirato giù è rimasto sul pavimento del garage, e vale lo stesso
      // (la pesante finché ci sta va nella stash: stash.test.ts)
      const { stashed, kept = [] } = a!.lobby.lastNight!;
      assert.equal(stashed.length + kept.length, back ? space + 1 : 1);
      assert.ok(a!.lobby.gang.money + kept.length > money);
      // quella rimasta a bordo lontano da casa è persa, e il riepilogo lo dice
      const { lost } = a!.lobby.lastNight!;
      assert.equal(lost.length, back ? 0 : space);
      assert.ok(lost.every((l) => l.by === a!.lobby.players[0]!.name));
      // al mattino è sul ponte, vuoto, e si può scambiare
      assert.deepEqual(car(a!).pos, [
        CAR_HOME.pos[0],
        CAR_HOME.pos[1] - CAR_SINK[kind],
        CAR_HOME.pos[2],
      ]);
      a!.go([CAR_HOME.pos[0] - 2, 0, CAR_HOME.pos[2]]);
      const other = kind === 'berlina' ? 'fuga' : 'berlina';
      use(a!, other);
      assert.equal(carKind(live(room)), other);
      closeAll();
    }
});

test('la roba delle case di Navi vale un quinto in più, quella del quartiere e delle navi no', () => {
  const v = ITEMS.televisore.value;
  assert.equal(itemValue('a901-0-L:0', 'televisore'), Math.round(v * 1.2));
  assert.equal(itemValue('a950-0-V:3', 'televisore'), Math.round(v * 1.2));
  for (const id of ['a16-0-L:0', 'a138-0-V:1', 'chiatta:0', 'municipio:1', 'annesso138:0'])
    assert.equal(itemValue(id, 'televisore'), v, id);
});

test('il colpo in banca si fa sempre con l’auto rubata: quattro posti, e dopo torna il furgone', async () => {
  const [a] = await band('banca-v', ['a'], ON);
  const dev = (act: 'colpo' | 'tempo') => a!.say({ t: 'dev', pass: DEV_PASSWORD, act });
  dev('colpo');
  a!.say({ t: 'heist', act: { a: 'role', role: HEIST_ROLES[0]! } });
  a!.say({ t: 'heist', act: { a: 'start' } });
  assert.ok(a!.world.heist);
  assert.deepEqual([car(a!).seats.length, car(a!).windows.length], [4, 4]);
  assert.ok(Math.abs(car(a!).pos[1] - (CAR_HOME.pos[1] - CAR_SINK.fuga)) < 1e-9);
  dev('tempo');
  assert.equal(a!.lobby.phase, 'lobby');
  assert.equal(car(a!).seats.length, 5);
  assert.equal(carKind(live('banca-v')), 'furgone');
});

test('il disegno sui fianchi: 200 lei la prima volta, poi si cambia gratis; lo vedono tutti', async () => {
  const cells = new Uint8Array(ART_SIZE * ART_SIZE);
  cells.fill(4, 100, 900);
  cells[4095] = 15;
  const art = packArt(cells);
  assert.deepEqual(unpackArt(art), cells);
  assert.equal(packArt(new Uint8Array(ART_SIZE * ART_SIZE)), '');

  const [a, b] = await band('disegno', ['a', 'b'], { ...ON, money: ART_PRICE + 50 });
  const gang = () => saved('disegno');
  const draw = (p: Player, v: unknown) =>
    p.say({ t: 'garage', action: { do: 'art', art: v as string } });
  a!.go(HOME);
  for (const bad of ['<b>ciao</b>', `${art}A`, art.slice(4), 7, null, undefined, { length: 2732 }])
    draw(a!, bad);
  assert.equal(gang().van!.art, undefined);
  draw(a!, art);
  assert.deepEqual([gang().van!.art, gang().money], [art, 50]);
  assert.equal(b!.lobby.gang.van!.art, art);
  // da lontano no, e la seconda volta non si paga
  b!.go(APRON);
  draw(b!, '');
  assert.equal(gang().van!.art, art);
  b!.go(HOME);
  draw(b!, '');
  assert.deepEqual([gang().van!.art, gang().money], ['', 50]);
  draw(b!, art);
  assert.deepEqual([gang().van!.art, gang().money], [art, 50]);
  // chi entra dopo lo trova già lì
  closeAll();
  const [c] = await band('disegno', ['c'], gang());
  assert.equal(c!.lobby.gang.van!.art, art);
  closeAll();

  // senza soldi, o con la berlina sul ponte: niente
  const [d] = await band('disegno-no', ['d'], { ...ON, money: ART_PRICE - 1 });
  d!.go(HOME);
  draw(d!, art);
  assert.equal(saved('disegno-no').van!.art, undefined);
  closeAll();
  const [e] = await band('disegno-no', ['e'], { ...RICH, van: { fixed: true } });
  e!.go(HOME);
  draw(e!, art);
  assert.equal(saved('disegno-no').van!.art, undefined);
});
