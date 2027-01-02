// Ogni cosa pesante in ogni passaggio: in mano, per terra, baule, motorino, sidecar, barca, stash, Sputnik. Ognuna di
// queste strade ha il suo codice, e un errore si vede solo con la cosa giusta nel posto giusto (il termosifone nella
// stash, 1 gennaio).
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  BASE_ZONE,
  BOAT_LOAD,
  CAR_HOME,
  GANG_MOTO_ID,
  ITEMS,
  MARKET_CASHIER,
  MOPED_HOME,
  TRUNK_TAIL,
  depotId,
  fitsMoped,
  fitsTrunk,
  itemKindOf,
  type ItemKind,
  type Vec3,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { band, closeAll, live, loot, saved, start, type Player } from './banco.js';

afterEach(closeAll);

const HOME: Vec3 = [(BASE_ZONE.x0 + BASE_ZONE.x1) / 2, 0, (BASE_ZONE.z0 + BASE_ZONE.z1) / 2];
const TAIL: Vec3 = [CAR_HOME.pos[0], 0, CAR_HOME.pos[2] + TRUNK_TAIL.berlina - 0.5];
const FAR: Vec3 = [0, 0, 0];
const HEAVY = (Object.keys(ITEMS) as ItemKind[]).filter((k) => fitsTrunk(k) && k !== 'motoSidecar');
const room = (name: string) => rooms.get(name)!;
const at = (name: string, id: string) => room(name).world.items[id];
const held = (p: Player) => ({ at: 'held', by: p.id });
/** di notte: quella cosa è già in mano a uno */
const give = (name: string, p: Player, kind: ItemKind, n = 1) => {
  const id = depotId(kind, 100, n);
  room(name).world.items[id] = { at: 'held', by: p.id };
  return id;
};
/** la moto della banda, ferma dove si vuole */
const moto = (name: string, pos: Vec3) => Object.assign(room(name).bikes.own!, { pos, speed: 0 });

for (const kind of HEAVY)
  test(`di giorno, ${kind}: stash, terra, baule, motorino, sidecar, Sputnik`, async () => {
    const id = depotId(kind, 100, 1);
    const [a, b] = await band(`g-${kind}`, ['a', 'b'], { garage: 1, moto: true, depot: [id] });
    const r = `g-${kind}`;
    const pick = (why: string) => {
      a!.say({ t: 'pick', item: id });
      assert.deepEqual(at(r, id), held(a!), why);
    };
    a!.go(HOME);
    b!.go(HOME);
    pick('dallo scaffale, senza ruolo e senza attrezzi');
    b!.say({ t: 'pick', item: id });
    assert.deepEqual(at(r, id), held(a!), 'non si strappa di mano');
    a!.say({ t: 'stash', items: [id] });
    assert.equal(at(r, id), undefined, 'rimessa sullo scaffale');
    pick('di nuovo dallo scaffale');
    a!.say({ t: 'drop', item: id, pos: HOME });
    pick('da terra');

    a!.go(TAIL);
    a!.say({ t: 'trunk', act: 'load', item: id });
    assert.deepEqual(at(r, id), { at: 'trunk' });
    a!.say({ t: 'trunk', act: 'unload' });
    pick('tirata giù dal baule');

    a!.go(MOPED_HOME.pos);
    a!.say({ t: 'mopedTie', item: id });
    if (fitsMoped(kind)) {
      assert.deepEqual(at(r, id), { at: 'moped' });
      pick('slegata dal motorino');
    } else assert.deepEqual(at(r, id), held(a!), 'sul motorino non ci sta');

    const m = room(r).bikes.own!;
    a!.go(m.pos!);
    a!.say({ t: 'sidecarLoad', item: id, apt: GANG_MOTO_ID });
    if (fitsMoped(kind)) {
      assert.deepEqual(at(r, id), { at: 'sidecar', apt: GANG_MOTO_ID });
      pick('dal sidecar');
    } else assert.deepEqual(at(r, id), held(a!), 'nel sidecar non ci sta');

    a!.go(MARKET_CASHIER);
    a!.say({ t: 'depotSell', item: id });
    assert.equal(saved(r).money, 90);
    assert.deepEqual(saved(r).depot, []);
  });

test('di notte, tutte: dal mezzo tornato a casa si vendono o vanno nella stash, da quello lontano sono perse e si legge', async () => {
  const ways = {
    baule(r: string, p: Player, id: string) {
      const { car } = room(r);
      p.go([car.pos[0], 0, car.pos[2] + TRUNK_TAIL.berlina - 0.5]);
      p.say({ t: 'trunk', act: 'load', item: id });
    },
    motorino(r: string, p: Player, id: string) {
      p.go(room(r).bikes.moped.pos);
      p.say({ t: 'mopedTie', item: id });
    },
    sidecar(r: string, p: Player, id: string) {
      p.go(room(r).bikes.own!.pos!);
      p.say({ t: 'sidecarLoad', item: id, apt: GANG_MOTO_ID });
    },
  };
  for (const [way, load] of Object.entries(ways))
    for (const home of [true, false]) {
      const r = `n-${way}-${home}`;
      const [a] = await band(r, ['a'], { garage: 1, moto: true });
      // il samovar d'oro c'è solo nel colpo, e si conta a parte
      const some = HEAVY.filter((k) => k !== 'samovarOro' && (way === 'baule' || fitsMoped(k)));
      for (const kind of some) {
        // coi soldi per la quota: se no dopo due settimane la banda si scioglie
        Object.assign(live(r), { depot: [], money: 1e6 });
        start([a!]);
        const id = give(r, a!, kind);
        load(r, a!, id);
        assert.notEqual(at(r, id)!.at, 'held', `${way}: ${kind} caricata`);
        if (!home) {
          room(r).car.pos = [0, 0.6, 0];
          room(r).bikes.moped.pos = FAR;
          moto(r, FAR);
        }
        a!.go(HOME);
        room(r).dawn.finish();
        const night = a!.lobby.lastNight!;
        const where = `${way}, ${home ? 'a casa' : 'lontano'}: ${kind}`;
        assert.deepEqual(
          night.lost.map((l) => l.kind),
          home ? [] : [kind],
          `persa, ${where}`,
        );
        assert.equal((night.kept ?? []).length + night.stashed.length, home ? 1 : 0, where);
      }
      closeAll();
    }
});

test('di notte, sulla barca: quattro posti, ognuna nel suo; quella che ci resta è persa', async () => {
  const [a] = await band('barca', ['a'], { garage: 1 });
  start([a!]);
  const { boat } = room('barca').harbour;
  assert.ok(boat);
  a!.go(boat.pos!);
  const ids = HEAVY.slice(0, BOAT_LOAD + 1).map((k, i) => give('barca', a!, k, i + 1));
  for (const item of ids) a!.say({ t: 'boatLoad', item });
  assert.deepEqual(
    ids.slice(0, BOAT_LOAD).map((id) => at('barca', id)),
    Array.from({ length: BOAT_LOAD }, (_, n) => ({ at: 'barca', n })),
  );
  assert.deepEqual(at('barca', ids.at(-1)!), held(a!), 'la quinta resta in mano');
  a!.go(HOME);
  room('barca').dawn.finish();
  assert.equal(a!.lobby.lastNight!.lost.length, BOAT_LOAD);
});

test('di notte, una cosa rubata: si riprende da motorino, sidecar e baule', async () => {
  const [a] = await band('ruba', ['a'], { garage: 1, moto: true });
  start([a!]);
  const { world, bikes, car } = room('ruba');
  const it = [...loot(world.lootSeed)].find((l) => {
    const kind = itemKindOf(world.lootSeed, l.id)!;
    return fitsMoped(kind);
  })!;
  const id = it.id;
  world.items[id] = { at: 'held', by: 'a' };
  const back = (why: string) => {
    a!.say({ t: 'pick', item: id });
    assert.deepEqual(at('ruba', id), held(a!), why);
  };
  a!.go(bikes.moped.pos);
  a!.say({ t: 'mopedTie', item: id });
  assert.equal(at('ruba', id)!.at, 'moped');
  a!.go(FAR);
  a!.say({ t: 'pick', item: id });
  assert.equal(at('ruba', id)!.at, 'moped', 'da lontano no');
  a!.go(bikes.moped.pos);
  back('dal motorino');
  a!.go(bikes.own!.pos!);
  a!.say({ t: 'sidecarLoad', item: id, apt: GANG_MOTO_ID });
  assert.equal(at('ruba', id)!.at, 'sidecar');
  back('dal sidecar');
  a!.go([car.pos[0], 0, car.pos[2] + TRUNK_TAIL.berlina - 0.5]);
  a!.say({ t: 'trunk', act: 'load', item: id });
  assert.equal(at('ruba', id)!.at, 'trunk');
  a!.say({ t: 'trunk', act: 'unload' });
  back('dal baule');
});

test('chi esce dal gioco con la roba in mano la lascia: non resta bloccata', async () => {
  const id = depotId('televisore', 100, 1);
  const [a, b] = await band('esce', ['a', 'b'], { garage: 1, depot: [id] });
  a!.go(HOME);
  a!.say({ t: 'pick', item: id });
  a!.hangUp();
  b!.go(HOME);
  b!.say({ t: 'pick', item: id });
  assert.deepEqual(at('esce', id), held(b!));
});
