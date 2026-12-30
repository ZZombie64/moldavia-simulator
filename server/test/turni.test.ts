// Le case dei portuali di Navi coi turni (docs/turni-navi.md): chi c'è a che ora, chi rientra, la porta accostata.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CITY_SEED,
  NAVI_FLATS,
  bodyKey,
  itemOf,
  openVillas,
  partyVilla,
  SHIFT_TIPS,
  SHIFT_TIP_PRICE,
  WIND_DOWN,
  gangSeed,
  nightSecs,
  outingOf,
  payNight,
  residentKey,
  residentKeys,
  rollApartment,
  rollShift,
  shiftTips,
  whereIs,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { band, live, pass, start } from './banco.js';

const FLATS = NAVI_FLATS.flatMap((b) =>
  [0, 1, 2, 3].flatMap((f) => ['L', 'R'].map((s) => `a${b}-${f}-${s}`)),
).filter((a) => !a.startsWith(`a${NAVI_FLATS[1]}-3`));
/** la banda che ha come prossima notte quella dove una casa fa quel turno */
const nights = (want: (seed: number) => string | undefined) => {
  for (let n = 0; n < 400; n++) {
    const apt = want(gangSeed(CITY_SEED, { nights: n } as never));
    if (apt) return { nights: n, apt };
  }
  throw new Error('nessuna notte');
};
const late = (seed: number) => FLATS.find((a) => rollShift(seed, a)?.shift === 'sera');

test('i turni: chi fa la notte esce e non torna, chi ha fatto la sera rientra e poi dorme', () => {
  let shifts = 0;
  for (let seed = 1; seed < 300; seed++)
    for (const apt of FLATS) {
      const o = rollShift(seed, apt);
      if (!o) continue;
      shifts++;
      assert.equal(rollApartment(seed, apt).resident, 'operaio');
      const at = (s: number) => whereIs(seed, apt, s);
      if (o.leaves !== undefined) {
        assert.ok(o.leaves >= nightSecs(1 + 20 / 60) - 1 && o.leaves <= nightSecs(1 + 35 / 60) + 1);
        assert.deepEqual([at(5), at(o.leaves + 1), at(500)], ['sveglio', 'via', 'via']);
      } else {
        const r = o.returns!;
        assert.deepEqual(
          [at(5), at(r - 1), at(r + 1), at(r + WIND_DOWN + 1)],
          ['via', 'via', 'sveglio', 'dorme'],
        );
      }
      const wife = residentKey(apt, 1);
      assert.equal(whereIs(seed, wife, 400), o.wife ? 'sveglio' : null);
      assert.equal(residentKeys(seed, apt).length, o.wife ? 2 : 1);
    }
  const part = shifts / (299 * FLATS.length);
  assert.ok(part > 0.6 && part < 0.72, `case coi turni: ${part}`);
});

test('la notte della paga: buste nei cassetti di chi lavora, e solo quella', () => {
  let pay = 0;
  for (let seed = 1; seed < 400; seed++) {
    if (payNight(seed)) pay++;
    for (const apt of FLATS) {
      const n = rollApartment(seed, apt).items.filter((i) => i.kind === 'bustaPaga').length;
      if (payNight(seed) && rollShift(seed, apt)) assert.ok(n === 1 || n === 2);
      else assert.equal(n, 0);
    }
  }
  assert.ok(pay > 70 && pay < 130, `notti di paga: ${pay}`);
});

test('la soffiata dello Zio Tolea: solo col ponte pagato, vale una notte, e segna case vuote davvero', async () => {
  const [a] = await band('turni-soffiata', ['a'], { money: 5000 });
  a!.say({ t: 'shiftTip' });
  assert.ok(!live('turni-soffiata').shiftTip);
  live('turni-soffiata').bridge = true;
  const before = live('turni-soffiata').money;
  a!.say({ t: 'shiftTip' });
  a!.say({ t: 'shiftTip' });
  assert.equal(live('turni-soffiata').money, before - SHIFT_TIP_PRICE);
  start([a!]);
  const seed = a!.world.lootSeed;
  const tips = shiftTips(seed);
  assert.ok(tips.length <= SHIFT_TIPS && tips.length > 0);
  for (const t of tips) assert.ok(FLATS.includes(t.apt) && outingOf(seed, t.apt));
  pass(530);
  assert.ok(!live('turni-soffiata').shiftTip, 'all’alba è finita');
});

for (const shut of [false, true])
  test(`chi rientra ${shut ? 'e trova la porta accostata non si accorge' : 'e trova la porta aperta si sveglia'}`, async () => {
    const { nights: n, apt } = nights(late);
    const room = `turni-rientro-${shut}`;
    const [a, b] = await band(room, ['a', 'b'], { nights: n });
    start([a!, b!]);
    assert.equal(late(a!.world.lootSeed), apt);
    const back = rollShift(a!.world.lootSeed, apt)!.returns!;
    a!.say({ t: 'open', door: apt });
    if (shut) {
      a!.say({ t: 'close', door: apt });
      assert.equal(b!.last('shut')?.door, apt);
    }
    // troppo presto: non è ancora arrivato
    a!.say({ t: 'rientro', apt, at: [0, 0, 0] });
    assert.ok(!b!.last('resident'));
    // mentre è via non sente niente
    a!.say({ t: 'disturb', apt, amount: 50 });
    assert.ok(!b!.last('resident'));
    pass(back + 1);
    a!.say({ t: 'rientro', apt, at: [0, 0, 0] });
    b!.say({ t: 'rientro', apt, at: [0, 0, 0] });
    if (shut) {
      assert.ok(!b!.last('resident'));
      // si riapre senza scasso
      a!.say({ t: 'open', door: apt });
      assert.equal(b!.last('door')?.door, apt);
    } else {
      assert.equal(b!.all('resident').filter((m) => m.level === 2).length, 1);
      assert.equal(b!.last('rmode')?.state?.mode, 'controlla');
    }
  });

test('visto per le scale mentre torna: corre a telefonare, e resta in casa sveglio', async () => {
  const { nights: n, apt } = nights(late);
  const [a] = await band('turni-scale', ['a'], { nights: n });
  start([a!]);
  const back = rollShift(a!.world.lootSeed, apt)!.returns!;
  // ancora in fabbrica: non lo si può vedere
  a!.say({ t: 'spot', apt, at: [0, 0, 0] });
  assert.ok(!a!.last('rmode'));
  pass(back - 15);
  a!.say({ t: 'spot', apt, at: [0, 0, 0] });
  assert.equal(a!.last('rmode')?.state?.mode, 'telefona');
  const w = live('turni-scale') && a!;
  pass(14);
  assert.equal(w.last('rmode')?.state?.mode, 'telefona', 'per le scale ci mette di più');
});

/** la villetta aperta col figlio al bar */
const son = (seed: number) =>
  openVillas(seed).find((a) => rollApartment(seed, a).family?.some((f) => f.kind === 'figlio'));

test('il figlio grande delle villette: in una aperta su due, torna fra l’1:45 e le 3, mai dove c’è la festa', () => {
  let open = 0;
  let sons = 0;
  for (let seed = 1; seed < 400; seed++) {
    const party = partyVilla(seed);
    for (const apt of openVillas(seed)) {
      const f = rollApartment(seed, apt).family!.find((m) => m.kind === 'figlio');
      if (apt === party) {
        assert.ok(!f);
        continue;
      }
      open++;
      if (!f) continue;
      sons++;
      const key = residentKey(apt, f.slot);
      const back = outingOf(seed, key)!.returns!;
      assert.ok(back >= nightSecs(1.75) && back <= nightSecs(3));
      assert.deepEqual(
        [back - 1, back + 1, back + 30].map((s) => whereIs(seed, key, s)),
        ['via', 'sveglio', 'dorme'],
      );
    }
  }
  assert.ok(sons / open > 0.42 && sons / open < 0.58, `figli: ${sons / open}`);
});

for (const how of ['tranquillo', 'porta aperta', 'senza cane'] as const)
  test(`il figlio torna dal bar: ${how}`, async () => {
    const { nights: n, apt } = nights(son);
    const room = `figlio-${how}`;
    const [a, b] = await band(room, ['a', 'b'], { nights: n });
    start([a!, b!]);
    const seed = a!.world.lootSeed;
    assert.equal(son(seed), apt);
    const key = residentKey(apt, 4);
    if (how === 'porta aperta') a!.say({ t: 'open', door: apt });
    pass(outingOf(seed, key)!.returns! + 1);
    if (how === 'senza cane')
      rooms.get(room)!.world.bodies[bodyKey('cane', apt)] = { pos: [0, 0, 0] } as never;
    a!.say({ t: 'rientro', apt: key, at: [0, 0, 0] });
    b!.say({ t: 'rientro', apt: key, at: [0, 0, 0] });
    if (how === 'tranquillo') {
      assert.equal(b!.all('unlocked').length, 1);
      assert.equal(b!.last('unlocked')?.door, apt);
      assert.ok(!b!.last('resident'));
    } else {
      assert.ok(!b!.last('unlocked'));
      assert.equal(b!.last('resident')?.level, 2);
      pass(12);
      assert.ok(b!.all('resident').length > 1, 'gli altri li chiama lui');
    }
  });

test('la festa: due casse di vino e il maiale, oltre alle buste', () => {
  const seed = Array.from({ length: 200 }, (_, i) => i + 1).find((s) => partyVilla(s))!;
  const apt = partyVilla(seed)!;
  const out = rollApartment(seed, apt).items.filter((i) => i.party);
  assert.deepEqual(
    out.map((i) => i.kind),
    ['regalo', 'cassaVino', 'cassaVino', 'maialeArrosto'],
  );
  for (const i of out) assert.equal(itemOf(seed, i.id)?.kind, i.kind);
});
