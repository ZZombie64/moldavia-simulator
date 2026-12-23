// Il colpo in banca: i setup, il giro in silenzio fino all'oro in garage, e come può andare male.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BANK_OUT,
  BASE_ZONE,
  HEIST_NEEDS,
  HEIST_PHOTOS,
  HEIST_ROLES,
  LOAD_VALUE,
  SAMOVAR_VALUE,
  bankClear,
  bankPlan,
  bankRoute,
  bankWorld,
  doorOf,
  freshPrep,
  loadsOf,
  type HeistAct,
  type HeistPrep,
} from '@game/shared';
import { Player, band, pass, saved, until } from './banco.js';

const HOME = [(BASE_ZONE.x0 + BASE_ZONE.x1) / 2, 0, (BASE_ZONE.z0 + BASE_ZONE.z1) / 2];
// l'interno della banca sta a parte, sotto la mappa: la strada è a quota zero
const STREET = [BANK_OUT.strada.x, 0, BANK_OUT.strada.z + 2];
const SEED = 7;
const plan = bankPlan(SEED);

const ready = (more: Partial<HeistPrep> = {}) => ({
  earned: 1e6,
  heist: { ...freshPrep(SEED), done: [...HEIST_NEEDS], ...more },
});
/** va in un punto della banca e fa una cosa */
function at(p: Player, spot: { x: number; z: number }, ...acts: HeistAct[]) {
  p.go(bankWorld({ x: spot.x, z: spot.z }));
  for (const act of acts) p.say({ t: 'heist', act });
}
function start(all: Player[], roles = HEIST_ROLES) {
  all.forEach((p, i) => p.say({ t: 'heist', act: { a: 'role', role: roles[i]! } }));
  all[0]!.say({ t: 'heist', act: { a: 'start' } });
  assert.equal(all[0]!.lobby.phase, 'night');
}
const heist = (p: Player) => (pass(0.2), p.last('heist')!.heist);

test('in ogni banca si arriva a piedi dappertutto', () => {
  const doors = ['banco', 'sbarre', 'caveau'];
  for (let seed = 1; seed <= 150; seed++) {
    const b = bankPlan(seed);
    const from = bankClear(b, doorOf(b, 'strada'));
    const spots = {
      quadro: b.quadro,
      nota: b.nota,
      chiavi: b.chiavi,
      monitor: b.monitor,
      tastierino: b.tastierino,
      trapano: b.trapano,
      teca: b.teca,
      retro: doorOf(b, 'retro'),
    };
    for (const [name, s] of [
      ...Object.entries(spots),
      ...b.piles.map((q, i) => [`pila ${i}`, q] as const),
    ])
      assert.ok(
        bankRoute(b, doors, from, bankClear(b, s)),
        `banca ${seed}: non si arriva a ${name}`,
      );
  }
});

test('senza i setup il colpo non parte', async () => {
  for (const [i, gang] of [{ ...ready(), earned: 0 }, ready({ done: ['van'] })].entries()) {
    const [a] = await band(`setup${i}`, ['a'], gang);
    a!.say({ t: 'heist', act: { a: 'role', role: 'forte' } });
    a!.say({ t: 'heist', act: { a: 'start' } });
    assert.equal(a!.lobby.phase, 'lobby');
    assert.ok(a!.last('error'));
  }
});

test('di giorno: cinque foto e il sopralluogo è fatto', async () => {
  const [a] = await band('foto', ['a'], ready({ done: [] }));
  a!.go(STREET);
  a!.say({ t: 'heist', act: { a: 'photo', what: 'retro' } });
  assert.equal(a!.last('heistPhoto'), undefined, 'da fuori non vale');
  for (const what of HEIST_PHOTOS) at(a!, doorOf(plan, 'strada'), { a: 'photo', what });
  assert.deepEqual(saved('foto').heist!.done, ['recon']);
});

test('in silenzio: trapano, oro, samovar e tutti a casa', async () => {
  const [a, b] = await band(
    'liscio',
    ['a', 'b'],
    ready({ done: [...HEIST_NEEDS, 'sacchi', 'silenziatori'] }),
  );
  start([a!, b!], ['hacker', 'forte'] as never);
  b!.go(STREET);
  at(a!, plan.trapano, { a: 'gold', i: 0 });
  at(a!, plan.quadro, { a: 'alarm' });
  at(a!, plan.trapano, { a: 'drill' });
  // fuori ad aspettare: ogni volta che s'inceppa si torna a sbloccarlo
  a!.go(STREET);
  let h = heist(a!);
  assert.ok(h.alarmOff && h.drill, 'quadro staccato e trapano montato');
  assert.equal(h.men.a!.bag, 0, 'col caveau chiuso l’oro non si tocca');
  const open = until(() => {
    h = a!.last('heist')!.heist;
    if (h.drill?.jam) {
      at(a!, plan.trapano, { a: 'drill' });
      a!.go(STREET);
    }
    return h.open.includes('caveau');
  }, 400);
  assert.ok(open, 'il trapano finisce');
  for (const p of [a!, b!])
    plan.piles.forEach((s, i) => at(p, s, ...Array<HeistAct>(3).fill({ a: 'gold', i })));
  at(b!, plan.teca, { a: 'samovar' });
  at(b!, plan.teca, { a: 'glass' }, { a: 'samovar' });
  a!.go(STREET);
  b!.go(HOME);
  h = heist(a!);
  assert.equal(h.loud, 0, 'nessuno si è accorto di niente');
  assert.equal(h.men.a!.bag, loadsOf('hacker'));
  assert.equal(h.men.b!.bag, loadsOf('forte'));
  pass(4);
  assert.equal(a!.lobby.phase, 'night', 'manca ancora uno');
  a!.go(HOME);
  pass(4);
  assert.equal(a!.lobby.phase, 'lobby');
  const loads = loadsOf('hacker') + loadsOf('forte');
  assert.deepEqual(a!.lobby.lastNight!.heist, { won: true, loads, samovar: true, loud: false });
  const g = saved('liscio');
  assert.equal(g.money, loads * LOAD_VALUE + SAMOVAR_VALUE);
  assert.deepEqual(g.heist!.done, ['trapano'], 'il resto dei setup va rifatto');
  assert.equal(g.heist!.wins, 1);
});

test('uno sparo e arrivano: chi cade si rialza, chi resta giù muore, e si perdono furgone e auto', async () => {
  const [a, b] = await band('rumore', ['a', 'b'], ready());
  start([a!, b!]);
  const door = doorOf(plan, 'strada');
  const spot = bankClear(plan, { x: door.x, z: door.z - 2 });
  at(a!, spot);
  b!.go(STREET);
  a!.say({
    t: 'shot',
    weapon: 'pistola9',
    from: bankWorld(spot),
    to: bankWorld(spot),
    hits: [],
  } as never);
  assert.equal(heist(a!).why, 'sparo');
  // fuori ad aspettare: la squadra entra solo se dentro c'è qualcuno
  a!.go(STREET);
  pass(30);
  assert.equal(a!.all('heistWave').length, 0);
  a!.go(bankWorld(spot));
  pass(1);
  assert.equal(a!.all('heistWave').length, 1, 'la squadra arriva');
  assert.ok(
    until(() => !!a!.last('heist')!.heist.men.a!.down, 120),
    'chi resta lì cade',
  );
  at(b!, spot, { a: 'revive', id: 'a' });
  assert.equal(heist(a!).men.a!.down, undefined, 'il compagno lo rialza');
  assert.ok(
    until(() => a!.lobby.phase === 'lobby', 400),
    'caduti tutti, è finita',
  );
  const night = a!.lobby.lastNight!;
  assert.equal(night.heist!.won, false);
  assert.equal(night.dead.length, 2);
  assert.deepEqual(saved('rumore').heist!.done, ['trapano']);
});

test('una guardia che ti vede chiama; di giorno ti accompagna fuori', async () => {
  const g = plan.guards[0]!;
  const room = plan.rooms.find((r) => r.id === g.loop[0])!;
  const mid = { x: (room.x0 + room.x1) / 2, z: (room.z0 + room.z1) / 2 };
  const [a] = await band('vista', ['a'], ready());
  start([a!]);
  at(a!, { x: mid.x + 0.5, z: mid.z });
  assert.ok(until(() => !!a!.last('heist')?.heist.loud, 30));
  assert.equal(a!.last('heist')!.heist.why, 'guardia');
});
