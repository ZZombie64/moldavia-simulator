// La quota della settimana (shared/src/quota.ts): sette notti, si versa di giorno, due mancate e la banda è finita.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { QUOTAS, WEEK_NIGHTS, quotaDue, quotaOf, type GangState, type Quota } from '@game/shared';
import { rooms } from '../src/game.js';
import { band, closeAll, live, saved, start, type Player } from './banco.js';

afterEach(closeAll);

const week = (q: Partial<Quota>): Partial<GangState> => ({
  quota: { week: 0, night: 0, paid: 0, streak: 0, ...q },
});
const last = { night: WEEK_NIGHTS - 1, crew: 1 };
const dawn = (room: string, allOut = false) => rooms.get(room)!.dawn.finish(allOut);
/** una notte vuota, dall'uscita all'alba */
function night(room: string, all: Player[]) {
  start(all);
  dawn(room);
}
const news = (p: Player) => p.lobby.lastNight!.quota!;

test('le cifre: salgono fino al tetto, e in meno persone si paga meno', () => {
  const due = (w: number, n: number) => quotaDue({ week: w, night: 0, paid: 0, streak: 0 }, n);
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((n) => due(0, n)),
    [300, 420, 510, 600, 600],
  );
  for (let w = 1; w < QUOTAS.length; w++) assert.ok(due(w, 4) > due(w - 1, 4));
  assert.equal(due(50, 5), QUOTAS.at(-1));
});

test('si versa a pezzi, mai più del dovuto né di quello che c’è, e solo di giorno', async () => {
  const [a] = await band('versa', ['a'], { money: 250 });
  for (const amount of [-5, 0.5, NaN, 0]) a!.say({ t: 'quota', amount });
  assert.equal(saved('versa').money, 250);
  a!.say({ t: 'quota', amount: 100 });
  assert.equal(saved('versa').quota!.paid, 100);
  a!.say({ t: 'quota', amount: 9999 });
  assert.deepEqual([saved('versa').money, saved('versa').quota!.paid], [0, 250]);
  live('versa').money = 1000;
  a!.say({ t: 'quota', amount: 9999 });
  a!.say({ t: 'quota', amount: 9999 });
  assert.deepEqual([live('versa').money, live('versa').quota!.paid], [950, 300]);
  start([a!]);
  live('versa').quota!.paid = 0;
  a!.say({ t: 'quota', amount: 100 });
  assert.equal(live('versa').quota!.paid, 0, 'di notte Tolea dorme');
});

test('una settimana intera senza versare: avviso, stessa cifra, e poi game over', async () => {
  const [a] = await band('pigri', ['a']);
  for (let i = 1; i < WEEK_NIGHTS; i++) {
    night('pigri', [a!]);
    assert.deepEqual([news(a!).left, news(a!).end], [WEEK_NIGHTS - i, undefined]);
  }
  night('pigri', [a!]);
  assert.equal(news(a!).end, 'avviso');
  assert.ok(!a!.lobby.lastNight!.gameOver);
  assert.deepEqual(live('pigri').quota, { week: 0, night: 0, paid: 0, streak: 0, warned: true });
  Object.assign(live('pigri'), { upgrades: ['radio'], earned: 900 });
  for (let i = 0; i < WEEK_NIGHTS; i++) night('pigri', [a!]);
  assert.equal(news(a!).end, 'fine');
  assert.ok(a!.lobby.lastNight!.gameOver);
  assert.deepEqual(
    [live('pigri').upgrades, live('pigri').nights, live('pigri').quota],
    [[], 0, undefined],
  );
  assert.equal(a!.lobby.phase, 'lobby');
});

test('già pagata: all’alba della settima si passa alla settimana dopo', async () => {
  const [a] = await band('bravi', ['a'], { money: 40, ...week({ ...last, paid: 300 }) });
  night('bravi', [a!]);
  assert.equal(news(a!).end, 'pagata');
  assert.equal(live('bravi').money, 40);
  assert.deepEqual(live('bravi').quota, { week: 1, night: 0, paid: 0, streak: 1 });
});

test('l’ultimo giorno: se in cassa ci sono, quello che manca lo prende lo Zio Tolea', async () => {
  const [a] = await band('ultimo', ['a'], { money: 500, ...week({ ...last, paid: 100 }) });
  night('ultimo', [a!]);
  assert.deepEqual([news(a!).left, news(a!).end], [0, undefined]);
  assert.equal(live('ultimo').money, 500, 'c’è ancora un giorno');
  start([a!]);
  assert.equal(live('ultimo').money, 300);
  assert.deepEqual(live('ultimo').quota, { week: 1, night: 0, paid: 0, streak: 1, crew: 1 });
});

test('l’ultimo giorno, soldi spesi in altro: con l’avviso addosso è finita e non si esce', async () => {
  const [a] = await band('spreconi', ['a'], { money: 500, ...week({ ...last, warned: true }) });
  night('spreconi', [a!]);
  live('spreconi').money = 20;
  a!.say({ t: 'role', role: 'forte' });
  a!.say({ t: 'start' });
  assert.equal(a!.lobby.phase, 'lobby');
  assert.ok(a!.lobby.lastNight!.gameOver);
  assert.equal(news(a!).end, 'fine');
  assert.deepEqual([live('spreconi').money, live('spreconi').quota], [0, undefined]);
  // la banda nuova può uscire subito
  start([a!]);
});

test('tre pagate di fila tolgono l’avviso, una mancata in mezzo no', async () => {
  const [a] = await band('tenaci', ['a'], week({ ...last, paid: 1e5, warned: true }));
  const ends: (string | undefined)[] = [];
  for (let i = 0; i < 3; i++) {
    Object.assign(live('tenaci').quota!, { night: WEEK_NIGHTS - 1, paid: 1e5 });
    night('tenaci', [a!]);
    ends.push(news(a!).end);
  }
  assert.deepEqual(ends, ['pagata', 'pagata', 'tolto']);
  assert.equal(live('tenaci').quota!.warned, undefined);
  Object.assign(live('tenaci').quota!, { night: WEEK_NIGHTS - 1 });
  night('tenaci', [a!]);
  assert.equal(news(a!).end, 'avviso', 'dopo che è tolto si riparte da un avviso');
  assert.equal(live('tenaci').quota!.streak, 0);
});

test('conta chi c’è la prima notte: se uno esce la quota scende, se entra non sale', async () => {
  const [a, b] = await band('gente', ['a', 'b']);
  night('gente', [a!, b!]);
  assert.equal(quotaDue(quotaOf(live('gente')), 2), 420);
  b!.hangUp();
  night('gente', [a!]);
  assert.equal(quotaDue(quotaOf(live('gente')), 1), 300);
  const { Player: P } = await import('./banco.js');
  const c = await P.join('c', 'gente');
  night('gente', [a!, c]);
  assert.equal(quotaDue(quotaOf(live('gente')), 2), 300);
  c.hangUp();
});

test('presi tutti senza cauzione: game over come sempre, e la quota riparte', async () => {
  const [a] = await band('presi', ['a'], week({ night: 3, paid: 50 }));
  start([a!]);
  const r = rooms.get('presi')!;
  r.takeOut('a', 'x', false);
  if (a!.lobby.phase === 'night') dawn('presi', true);
  assert.ok(a!.lobby.lastNight!.gameOver);
  assert.equal(a!.lobby.lastNight!.quota, undefined);
  assert.equal(live('presi').quota, undefined);
});
