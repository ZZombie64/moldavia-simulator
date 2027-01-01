// La roba moldava (Phil, 1 gennaio): gli attrezzi dimenticati nelle case, la pelliccia della nonna venduta, il «palazzo 0».
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  BASE_ZONE,
  ITEMS,
  NAVI_VILLAS,
  OUTFIT,
  TOOL_IDS,
  gearOf,
  itemOf,
  ownsCloth,
  rollApartment,
  toolSlots,
  usesLeft,
  type ToolId,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { hotHouses } from '../../client/src/game/map/tips.js';
import { BUILDINGS } from '../../client/src/world/city/plan.js';
import { band, closeAll, live, loot, saved, start } from './banco.js';

afterEach(closeAll);

const HOME = [(BASE_ZONE.x0 + BASE_ZONE.x1) / 2, 0, (BASE_ZONE.z0 + BASE_ZONE.z1) / 2] as const;
const FLATS = Array.from(
  { length: 10 },
  (_, i) => `a${[0, 1, 8, 9, 12][i % 5]}-${i % 5}-${i < 5 ? 'L' : 'R'}`,
);

test('gli attrezzi nelle case: rarissimi, tutti e sette, in fondo alla lista', () => {
  let homes = 0;
  const found = new Map<ToolId, number>();
  for (let seed = 64; seed < 64 * 3000; seed += 64)
    for (const apt of FLATS) {
      homes++;
      const { items } = rollApartment(seed, apt);
      const tools = items.filter((i) => i.kind === 'attrezzo');
      assert.ok(tools.length <= 1);
      if (!tools[0]) continue;
      assert.equal(items.at(-1), tools[0]);
      assert.equal(itemOf(seed, tools[0].id)!.tool, tools[0].tool);
      found.set(tools[0].tool!, (found.get(tools[0].tool!) ?? 0) + 1);
    }
  const n = [...found.values()].reduce((a, b) => a + b, 0);
  assert.ok(n / homes > 1 / 95 && n / homes < 1 / 68, `uno ogni ${homes / n} case`);
  assert.deepEqual([...found.keys()].sort(), [...TOOL_IDS].sort());
});

/** la stanza con un attrezzo dimenticato in una casa aperta, e dove sta */
async function lost(room: string) {
  const all = await band(room, ['a', 'b'], { garage: 1 });
  start(all);
  const { world } = rooms.get(room)!;
  for (let seed = world.lootSeed; ; seed += 64)
    for (const apt of FLATS) {
      const it = rollApartment(seed, apt).items.find((i) => i.tool);
      if (!it) continue;
      world.lootSeed = seed;
      world.openDoors.push(apt);
      return { a: all[0]!, b: all[1]!, id: it.id, tool: it.tool! };
    }
}
const idOf = (p: { lobby: { players: { id: string; name: string }[] } }, name: string) =>
  p.lobby.players.find((x) => x.name === name)!.id;

test('chi prende un attrezzo se lo tiene: sparisce per tutti, non si vende, resta salvato', async () => {
  const { a, b, id, tool } = await lost('trovato');
  const me = idOf(a, 'a');
  a.say({ t: 'pick', item: id });
  assert.deepEqual(a.last('foundTool'), { t: 'foundTool', tool, belt: true });
  assert.ok(!b.last('foundTool'));
  assert.equal(b.last('item')!.item, id);
  assert.notEqual(b.last('item')!.state?.at, 'world');
  const gear = gearOf(saved('trovato'), me);
  assert.ok(gear.tools.includes(tool) && gear.equip.includes(tool));
  assert.equal(rooms.get('trovato')!.world.stashValue, 0);
  // un altro non lo può più prendere
  b.say({ t: 'pick', item: id });
  assert.ok(!gearOf(live('trovato'), idOf(a, 'b')).tools.length);
});

test('ce l’ha già nuovo: resta lì per un compagno; consumato: torna nuovo; cintura piena: va all’armadio', async () => {
  const { a, b, id, tool } = await lost('doppio');
  const me = idOf(a, 'a');
  const gang = live('doppio');
  const mine = { ...gearOf(gang, me), tools: [tool], equip: [tool] };
  (gang.gear ??= {})[me] = mine;
  a.say({ t: 'pick', item: id });
  assert.ok(!a.last('foundTool'));
  assert.ok(!rooms.get('doppio')!.world.items[id]);
  const full = TOOL_IDS.filter((t) => t !== tool).slice(0, toolSlots(mine));
  gang.gear[idOf(a, 'b')] = { ...gearOf(gang, 'x'), tools: full, equip: full };
  b.say({ t: 'pick', item: id });
  assert.deepEqual(b.last('foundTool'), { t: 'foundTool', tool, belt: false });
  assert.ok(gearOf(gang, idOf(a, 'b')).tools.includes(tool));

  const worn = await lost('consumato');
  const who = idOf(worn.a, 'a');
  const g2 = live('consumato');
  const used = {
    ...gearOf(g2, who),
    tools: [worn.tool],
    equip: [worn.tool],
    wear: { [worn.tool]: 1 },
  };
  (g2.gear ??= {})[who] = used;
  worn.a.say({ t: 'pick', item: worn.id });
  assert.ok(worn.a.last('foundTool'));
  assert.ok(!gearOf(g2, who).wear?.[worn.tool]);
  assert.ok(usesLeft(gearOf(g2, who), worn.tool) !== 0);
});

test('la pelliccia della nonna: venduta all’alba dà l’achievement e si sblocca la giacca', async () => {
  const [a, b] = await band('nonna', ['a', 'b'], { garage: 1, money: 1e5 });
  start([a!, b!]);
  const room = rooms.get('nonna')!;
  const coat = () => [...loot(room.world.lootSeed)].find((l) => l.kind === 'pelliccia');
  while (!coat()) room.world.lootSeed += 64;
  const jacket = OUTFIT.jacket.findIndex((c) => c.trophy === 'pelliccia');
  assert.ok(jacket > 0 && OUTFIT.jacket[jacket]!.price > 0);
  assert.ok(!live('nonna').trophies?.pelliccia);
  const { id } = coat()!;
  room.world.items[id] = { at: 'world', pos: [...HOME] };
  room.loot.lastHolder.set(id, idOf(a!, 'b'));
  room.dawn.finish();
  assert.equal(saved('nonna').trophies?.pelliccia?.by, 'b');
  assert.equal(a!.last('trophy') && a!.all('trophy').some((t) => t.id === 'pelliccia'), true);
  assert.ok(
    !ownsCloth(gearOf(live('nonna'), idOf(a!, 'a')), 'jacket', jacket),
    'si sblocca, non si regala',
  );
});

test('rubata ma non portata a casa: niente achievement', async () => {
  const [a] = await band('persa', ['a'], { garage: 1, money: 1e5 });
  start([a!]);
  const room = rooms.get('persa')!;
  const coat = () => [...loot(room.world.lootSeed)].find((l) => l.kind === 'pelliccia');
  while (!coat()) room.world.lootSeed += 64;
  room.world.items[coat()!.id] = { at: 'world', pos: [0, 0, 0] };
  room.dawn.finish();
  assert.ok(!live('persa').trophies?.pelliccia);
});

test('i vicini svegli: mai «palazzo 0», le villette col loro nome', () => {
  const villas = BUILDINGS.filter((b) => b.id.startsWith('k')).map((b) => b.bi);
  const every = [...BUILDINGS.map((b) => b.bi), ...NAVI_VILLAS];
  const text = hotHouses(Object.fromEntries(every.map((b) => [b, 2]))).join('; ');
  assert.doesNotMatch(text, /palazzo 0|, 0\b|undefined|NaN/);
  assert.equal(text.match(/villetta/g)!.length, villas.length + NAVI_VILLAS.length);
  assert.deepEqual(hotHouses({ [villas[0]!]: 1 }), ['villetta 1']);
  assert.deepEqual(hotHouses({ 1: 2, 0: 1, 8: 0 }), ['palazzo 3, 4']);
});

test('i tre oggetti moldavi escono nelle case, la brocca anche in quelle povere', () => {
  const seen = { nai: 0, camiciaRicamata: 0, brocca: 0 };
  let poor = 0;
  for (let seed = 64; seed < 64 * 600; seed += 64)
    for (const apt of FLATS) {
      const r = rollApartment(seed, apt);
      for (const { kind } of r.items)
        if (Object.hasOwn(seen, kind)) {
          seen[kind as keyof typeof seen]++;
          if (!r.rich) poor += Number(kind === 'brocca');
        }
    }
  assert.ok(seen.nai > 5 && seen.camiciaRicamata > seen.nai && seen.brocca > seen.camiciaRicamata);
  assert.ok(poor > 0 && ITEMS.brocca.value <= 70);
});
