// Le spese facoltative (shared/src/extras.ts): si pagano una volta, servono una volta, e non obbligano nessuno.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  EXTRAS,
  HEIST_HP,
  HEIST_HP_ARMATO,
  HEIST_NEEDS,
  HELMET,
  OUTFIT,
  VEST_HP,
  fullOutfit,
  bankPlan,
  boxLoads,
  freshHeist,
  freshPrep,
  heistMission,
  type GangState,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { band, closeAll, pass, saved } from './banco.js';

afterEach(closeAll);

const SEED = 7;
const rich = (money: number): Partial<GangState> => ({
  money,
  earned: 1e6,
  heist: { ...freshPrep(SEED), done: [...HEIST_NEEDS] },
});

test('la mazzetta si paga una volta, e all’alba è finita', async () => {
  const [a] = await band('mazzetta', ['a'], { money: 1000 });
  a!.say({ t: 'extra', buy: 'mazzetta' });
  a!.say({ t: 'extra', buy: 'mazzetta' });
  assert.equal(saved('mazzetta').money, 1000 - EXTRAS.mazzetta.price);
  assert.ok(a!.lobby.gang.bribe);
  // quelle del colpo, prima del grado giusto, no
  a!.say({ t: 'extra', buy: 'basista' });
  assert.equal(saved('mazzetta').money, 1000 - EXTRAS.mazzetta.price);
  a!.say({ t: 'role', role: 'forte' });
  a!.say({ t: 'start' });
  assert.equal(a!.lobby.phase, 'night');
  assert.ok(a!.lobby.gang.bribe, 'vale per tutta la notte');
  (rooms.get('mazzetta') as unknown as { dawn: { finish(): void } }).dawn.finish();
  assert.ok(!saved('mazzetta').bribe);
});

test('giubbotti: uno a testa, e nel colpo si vedono', async () => {
  const [a, b] = await band('giubbotti', ['a', 'b'], rich(2000));
  for (let i = 0; i < 4; i++) a!.say({ t: 'extra', buy: 'giubbotti' });
  assert.equal(
    saved('giubbotti').money,
    2000 - 2 * EXTRAS.giubbotti.price,
    'mai più di uno a testa',
  );
  a!.say({ t: 'heist', act: { a: 'role', role: 'armato' } });
  b!.say({ t: 'heist', act: { a: 'role', role: 'forte' } });
  a!.say({ t: 'heist', act: { a: 'start' } });
  pass(0.2);
  const { men } = a!.last('heist')!.heist;
  assert.deepEqual([men.a!.hp, men.b!.hp], [HEIST_HP_ARMATO + VEST_HP, HEIST_HP + VEST_HP]);
  // mai entrati: quello che è pagato resta per la prossima volta
  const r = rooms.get('giubbotti') as unknown as {
    job: { finish(won: boolean): void };
    heist: { state: { inside: boolean } };
  };
  r.job.finish(false);
  assert.equal(saved('giubbotti').heist!.extras!.giubbotti, 2);
});

test('i vestiti sono solo da vedere: corpetto ed elmetto non danno vita', async () => {
  const jacket = OUTFIT.jacket.findIndex((c) => c.shape === 'tattica');
  assert.ok(jacket > 0);
  const [a] = await band('vestiti', ['a'], {
    ...rich(0),
    outfits: { a: fullOutfit({ jacket, hat: HELMET }) },
  });
  assert.equal(a!.lobby.gang.outfits!.a!.jacket, jacket, 'il corpetto ce l’ha addosso');
  a!.say({ t: 'heist', act: { a: 'role', role: 'forte' } });
  a!.say({ t: 'heist', act: { a: 'start' } });
  pass(0.2);
  assert.equal(a!.last('heist')!.heist.men.a!.hp, HEIST_HP);
});

test('andata male o bene, le spese del colpo si sono usate', async () => {
  const [a] = await band('usate', ['a'], rich(2000));
  for (const buy of ['basista', 'riserva', 'giubbotti'] as const) a!.say({ t: 'extra', buy });
  assert.deepEqual(saved('usate').heist!.extras, { basista: 1, riserva: 1, giubbotti: 1 });
  a!.say({ t: 'heist', act: { a: 'role', role: 'forte' } });
  a!.say({ t: 'heist', act: { a: 'start' } });
  const r = rooms.get('usate') as unknown as {
    job: { finish(won: boolean): void };
    heist: { state: { inside: boolean; tip?: boolean; spare?: boolean } };
  };
  assert.ok(r.heist.state.tip && r.heist.state.spare);
  r.heist.state.inside = true;
  r.job.finish(false);
  assert.equal(saved('usate').heist!.extras, undefined);
});

test('il basista: si segnano solo le cassette con l’oro', () => {
  const n = bankPlan(SEED).cassette.length;
  for (let crew = 1; crew <= 5; crew++) {
    const gold = boxLoads(SEED, crew, n).filter(Boolean).length;
    const goal = (tip: boolean, boxes: number[]) => {
      const h = freshHeist(
        { ...freshPrep(SEED), ...(tip ? { extras: { basista: 1 } } : {}) },
        false,
        crew,
      );
      h.open = ['strada', 'banco', 'cancello', 'blindata', 'caveau'];
      h.inside = true;
      h.boxes = boxes;
      h.men = { a: { role: 'forte', hp: 100, bag: 0, quiet: 0, sacks: 0 } };
      return heistMission(h, {} as never).goals.find((g) => g.id === 'cassette')!;
    };
    assert.equal(goal(false, []).at!.length, n);
    assert.equal(goal(true, []).at!.length, gold);
    const full = boxLoads(SEED, crew, n).flatMap((x, i) => (x ? [i] : []));
    assert.equal(goal(true, full).done, true);
    assert.equal(goal(false, full).done, full.length === n);
  }
});
