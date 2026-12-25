// Gli attrezzi si consumano: quando, quanto, e cosa costa rimetterli a nuovo.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  APT_ID,
  CITY_SEED,
  NO_GEAR,
  SECRETS,
  TOOLS,
  TOOL_IDS,
  TOOL_USES,
  offerOf,
  refillPrice,
  rollApartment,
  usesLeft,
  villaAway,
  withOffer,
  withUse,
  type Gear,
  type GangState,
  type Role,
  type ToolId,
} from '@game/shared';
import { Player, band, closeAll, saved, until } from './banco.js';

afterEach(closeAll);

const kit = (tools: ToolId[], wear: Gear['wear'] = {}): Gear => ({
  ...NO_GEAR,
  tools: [...tools],
  equip: [...tools],
  wear,
});
const APTS = [3, 4, 5, 10, 16, 19].flatMap((b) =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].flatMap((f) =>
    ['L', 'R'].map((side) => `a${b}-${f}-${side}`).filter((a) => APT_ID.test(a)),
  ),
);

test('si consumano tutti tranne le pinze, e all’ultimo uso l’attrezzo sparisce', () => {
  assert.deepEqual(
    TOOL_IDS.filter((t) => usesLeft(NO_GEAR, t) === null),
    ['pinze'],
  );
  for (const t of TOOL_IDS) {
    let g = kit(['pinze', t].filter((x, i, all) => all.indexOf(x) === i) as ToolId[]);
    const uses = TOOL_USES[t];
    for (let i = 0; i < (uses ?? 50) - 1; i++) g = withUse(g, t);
    assert.ok(g.equip.includes(t), `${t} dura fino alla fine`);
    g = withUse(g, t);
    assert.equal(g.tools.includes(t), uses === undefined, t);
    assert.equal(g.equip.includes(t), uses === undefined, t);
    assert.ok(g.tools.includes('pinze'));
    // ricomprato, è nuovo
    if (uses) assert.equal(usesLeft(withOffer(g, `tool:${t}`), t), uses);
  }
});

test('rimetterlo a nuovo costa solo quello che manca, mai più di uno nuovo', () => {
  for (const t of TOOL_IDS.filter((x) => TOOL_USES[x])) {
    assert.equal(offerOf(kit([t]), `tool:${t}`)!.owned, true);
    let last = 0;
    for (let used = 1; used < TOOL_USES[t]!; used++) {
      const g = kit([t], { [t]: used });
      const o = offerOf(g, `tool:${t}`)!;
      assert.ok(o.refill && !o.owned && o.price === refillPrice(g, t));
      assert.ok(o.price >= last && o.price > 0 && o.price <= TOOLS[t].price, `${t} ${used}`);
      last = o.price;
      const now = withOffer(g, `tool:${t}`);
      assert.equal(usesLeft(now, t), TOOL_USES[t]);
      assert.deepEqual([now.tools, now.equip], [[t], [t]]);
    }
  }
});

/** una notte con questa roba e questo ruolo */
async function night(room: string, role: Role, gear: Gear, more: Partial<GangState> = {}) {
  const [a] = (await band(room, ['a'], { gear: { a: gear }, ...more })) as [Player];
  a.say({ t: 'role', role });
  a.say({ t: 'ready' } as never);
  a.say({ t: 'start' } as never);
  assert.ok(
    until(() => a.lobby.phase === 'night', 30),
    'la notte parte',
  );
  const seed = a.world.lootSeed;
  const left = (t: ToolId) => usesLeft(saved(room).gear!.a!, t);
  return { a, left, seed, apts: APTS.filter((x) => !villaAway(seed, x)) };
}

test('di notte si consuma solo l’attrezzo che è servito', async () => {
  const all: ToolId[] = [
    'pinze',
    'piede',
    'chiave',
    'salame',
    'scotch',
    'tagliavetro',
    'stetoscopio',
  ];
  const { a, left, seed, apts } = await night('usi', 'forte', kit(all));
  const plain = apts.find((x) => rollApartment(CITY_SEED, x).lock === 1)!;
  a.say({ t: 'open', door: plain });
  assert.equal(left('piede'), 12, 'le porte normali non lo consumano');
  a.say({ t: 'open', door: apts.find((x) => rollApartment(CITY_SEED, x).lock === 2)! });
  assert.equal(left('piede'), 11, 'quelle blindate sì');
  // solo porte normali, se no il piede di porco si rompe prima del baule
  const soft = apts.filter((x) => rollApartment(CITY_SEED, x).lock < 2);
  for (const x of soft) a.say({ t: 'open', door: x });
  for (const kind of ['cassaforte', 'baule', 'vetrina', 'tubi'] as const) {
    const apt = soft.find((x) => rollApartment(seed, x).secrets.includes(kind))!;
    const { tool } = SECRETS[kind];
    const was = left(tool)!;
    a.say({ t: 'unlock', apt, secret: kind });
    a.say({ t: 'unlock', apt, secret: kind });
    assert.equal(left(tool), was - 1, `${kind}: un uso solo, anche a chiederlo due volte`);
    assert.deepEqual(a.last('worn'), { t: 'worn', tool, left: was - 1 });
  }
  const radiator = rollApartment(seed, soft[0]!).items.find((x) => x.kind === 'termosifone')!;
  a.say({ t: 'pick', item: radiator.id });
  assert.equal(left('chiave'), 8, 'staccato dal muro');
  a.say({ t: 'drop', item: radiator.id, pos: [0, 0, 0] });
  a.say({ t: 'pick', item: radiator.id });
  assert.equal(left('chiave'), 8, 'da terra si raccoglie e basta');
  const dog = apts.find((x) => rollApartment(seed, x).traps.includes('cane'))!;
  a.say({ t: 'disarm', apt: dog, n: rollApartment(seed, dog).traps.indexOf('cane') });
  assert.equal(left('salame'), 2);
  const wire = apts.find((x) => rollApartment(seed, x).traps.includes('barattoli'))!;
  a.say({ t: 'disarm', apt: wire, n: rollApartment(seed, wire).traps.indexOf('barattoli') });
  assert.ok(a.world && saved('usi').gear!.a!.tools.includes('pinze'));
  assert.equal(saved('usi').gear!.a!.wear?.pinze, undefined);
});

test('rotto, non apre più; ai cani di Fred il salame non serve', async () => {
  const { a, seed, apts } = await night(
    'rotto',
    'fred',
    kit(['stetoscopio', 'salame'], { stetoscopio: 7 }),
  );
  for (const x of apts) a.say({ t: 'open', door: x });
  const [one, two] = apts.filter((x) => rollApartment(seed, x).secrets.includes('cassaforte'));
  a.say({ t: 'unlock', apt: one!, secret: 'cassaforte' });
  assert.deepEqual(a.last('worn'), { t: 'worn', tool: 'stetoscopio', left: 0 });
  assert.deepEqual(a.lobby.gang.gear!.a!.equip, ['salame']);
  a.say({ t: 'unlock', apt: two!, secret: 'cassaforte' });
  assert.equal(a.all('opened').length, 1);
  const dog = apts.find((x) => rollApartment(seed, x).traps.includes('cane'))!;
  a.say({ t: 'disarm', apt: dog, n: rollApartment(seed, dog).traps.indexOf('cane') });
  assert.equal(a.all('disarmed').length, 1);
  assert.equal(usesLeft(saved('rotto').gear!.a!, 'salame'), 3);
});

test('all’armadio si paga la parte consumata, e non due volte', async () => {
  const [a] = (await band('nuovo', ['a'], {
    money: 500,
    gear: { a: kit(['piede'], { piede: 6 }) },
  })) as [Player];
  a.say({ t: 'gear', buy: 'tool:piede' });
  assert.equal(saved('nuovo').money, 500 - 55);
  assert.equal(usesLeft(saved('nuovo').gear!.a!, 'piede'), 12);
  a.say({ t: 'gear', buy: 'tool:piede' });
  assert.equal(saved('nuovo').money, 500 - 55);
  assert.deepEqual(saved('nuovo').gear!.a!.tools, ['piede']);
});
