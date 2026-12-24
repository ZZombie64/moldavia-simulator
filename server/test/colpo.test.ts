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
  SAMOVAR_ITEM,
  SAMOVAR_VALUE,
  pileLoads,
  bankFree,
  bankLocal,
  foesMax,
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
  const doors = ['banco', 'blindata', 'caveau'];
  for (let seed = 1; seed <= 150; seed++) {
    const b = bankPlan(seed);
    const from = bankClear(b, doorOf(b, 'strada'));
    // le due porte da trapanare: senza la prima non si arriva al caveau, e davanti c'è posto per il trapano
    for (const d of ['blindata', 'caveau'] as const)
      assert.ok(
        bankRoute(b, ['banco', 'blindata'].slice(0, d === 'caveau' ? 2 : 1), from, b.trapani[d]),
        `banca ${seed}: al trapano (${d}) non si arriva`,
      );
    assert.equal(bankRoute(b, ['banco'], from, b.trapani.caveau), null);
    const spots = {
      quadro: b.quadro,
      nota: b.nota,
      chiavi: b.chiavi,
      monitor: b.monitor,
      tastierino: b.tastierino,
      blindata: b.trapani.blindata,
      caveau: b.trapani.caveau,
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

/** al baule dell'auto, aperto */
function trunk(p: Player, ...acts: HeistAct[]) {
  pass(0.2);
  const car = p.last('snapshot')!.car;
  p.go([car.pos[0] - 2.5, car.pos[1], car.pos[2]]);
  if (!car.trunk) p.say({ t: 'carCtl', trunk: true });
  for (const act of acts) p.say({ t: 'heist', act });
}
/** monta il trapano e lo rimette in moto ogni volta che s'inceppa; intanto si aspetta fuori */
function drill(p: Player, door: 'blindata' | 'caveau') {
  at(p, plan.trapani[door], { a: 'drill' });
  p.go(STREET);
  const open = until(() => {
    const h = p.last('heist')!.heist;
    if (h.drill?.jam) {
      at(p, plan.trapani[door], { a: 'drill' });
      p.go(STREET);
    }
    return h.open.includes(door);
  }, 400);
  assert.ok(open, `il trapano apre: ${door}`);
}

test('in silenzio: due porte trapanate, oro nel baule, samovar trascinato, e tutti a casa', async () => {
  const [a, b] = await band(
    'liscio',
    ['a', 'b'],
    ready({ done: [...HEIST_NEEDS, 'sacchi', 'silenziatori'] }),
  );
  start([a!, b!], ['hacker', 'forte'] as never);
  // le guardie subito a terra, col silenziatore: qui interessa il resto del giro
  at(b!, plan.trapani.blindata);
  pass(0.1);
  const from = bankWorld(plan.trapani.blindata);
  for (const g of b!.last('snapshot')!.bank!)
    b!.say({
      t: 'shot',
      weapon: 'pistola9',
      from,
      to: from,
      hits: [{ who: 'banca', k: g.k }],
      quiet: true,
    });
  assert.equal(Object.keys(heist(b!).fallen).length, plan.guards.length);
  at(a!, plan.trapani.caveau, { a: 'gold', i: 0 });
  at(a!, plan.quadro, { a: 'alarm' });
  at(a!, plan.trapani.blindata, { a: 'drill' });
  let h = heist(a!);
  assert.ok(h.alarmOff && !h.drill, 'senza trapano in mano non si monta niente');
  assert.equal(h.piles[0], pileLoads(2), 'in due c’è più oro');
  b!.say({ t: 'heist', act: { a: 'tool' } });
  assert.ok(!heist(a!).men.b!.tool, 'col baule chiuso il trapano non si prende');
  trunk(b!, { a: 'tool' });
  assert.ok(heist(a!).men.b!.tool);
  a!.go(STREET);
  drill(b!, 'blindata');
  at(b!, plan.trapani.caveau, { a: 'drill' });
  assert.ok(!heist(b!).drill, 'il trapano è rimasto davanti alla prima porta');
  at(b!, plan.trapani.blindata, { a: 'tool' });
  // il codice accorcia il secondo giro
  at(a!, plan.nota, { a: 'code' });
  at(a!, plan.tastierino, { a: 'open', d: 'caveau', how: 'codice' });
  a!.go(STREET);
  h = heist(a!);
  assert.ok(h.bolts && !h.open.includes('caveau'), 'il codice da solo non apre');
  drill(b!, 'caveau');
  for (const p of [a!, b!])
    plan.piles.forEach((s, i) => at(p, s, ...Array<HeistAct>(3).fill({ a: 'gold', i })));
  b!.say({ t: 'pick', item: SAMOVAR_ITEM });
  assert.equal(heist(b!).samovar, 'teca', 'la teca è intera');
  at(b!, plan.teca, { a: 'glass' });
  b!.say({ t: 'pick', item: SAMOVAR_ITEM });
  assert.equal(heist(b!).samovar, 'preso');
  trunk(b!, { a: 'load' });
  b!.say({ t: 'stow', item: SAMOVAR_ITEM, pos: [-1.6, 0.4, 0], rot: [0, 0, 0, 1] });
  a!.go(STREET);
  b!.go(HOME);
  h = heist(a!);
  assert.equal(h.loud, 0, 'nessuno si è accorto di niente');
  assert.equal(h.samovar, 'auto');
  assert.equal(h.men.a!.bag, loadsOf('hacker'));
  assert.equal(h.car, loadsOf('forte'));
  pass(4);
  assert.equal(a!.lobby.phase, 'night', 'manca ancora uno');
  a!.go(HOME);
  pass(4);
  assert.equal(a!.lobby.phase, 'lobby');
  const loads = loadsOf('hacker') + loadsOf('forte');
  assert.deepEqual(a!.lobby.lastNight!.heist, {
    won: true,
    loads,
    samovar: true,
    loud: false,
    crew: 2,
  });
  const g = saved('liscio');
  assert.equal(g.money, loads * LOAD_VALUE + SAMOVAR_VALUE);
  assert.deepEqual(g.heist!.done, [], 'i setup vanno rifatti tutti, trapano compreso');
  assert.equal(g.heist!.wins, 1);
});

test('più si è, più si porta via: da soli si guadagna meno di tutti', () => {
  const all = (n: number) => 4 * pileLoads(n) * LOAD_VALUE + SAMOVAR_VALUE;
  for (let n = 2; n <= 5; n++) assert.ok(all(n) > all(n - 1) * 1.2, `in ${n}`);
});

test('l’assalto: ondate che crescono, nessuno addosso all’altro, nessuno fermo a guardare', async () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const b = bankPlan(seed);
    const names = ['a', 'b', 'c', 'd'].slice(0, 1 + (seed % 4));
    const all = await band(`assalto${seed}`, names, {
      earned: 1e6,
      heist: { ...freshPrep(seed), done: [...HEIST_NEEDS] },
    });
    start(all);
    const spots = [b.quadro, b.nota, b.chiavi, doorOf(b, 'strada')].map((s) => bankClear(b, s));
    all.forEach((p, i) => p.go(bankWorld(spots[i]!)));
    all[0]!.say({
      t: 'shot',
      weapon: 'pistola9',
      from: bankWorld(spots[0]!),
      to: bankWorld(spots[0]!),
      hits: [],
    } as never);
    let ticks = 0,
      close = 0,
      stuck = 0,
      pairs = 0,
      wall = 0,
      most = 0;
    const since = new Map<string, { x: number; z: number; t: number }>();
    for (let t = 0; t < 1200; t++) {
      pass(0.1);
      // qui non si muore: interessa come si muovono loro
      const h = all[0]!.last('heist')?.heist;
      for (const p of all)
        if (h?.men[p.id]?.down) {
          p.say({ t: 'heist', act: { a: 'self' } });
          for (const q of all)
            if (q !== p) {
              q.go(bankWorld(spots[all.indexOf(p)]!));
              q.say({ t: 'heist', act: { a: 'revive', id: p.id } });
              q.go(bankWorld(spots[all.indexOf(q)]!));
            }
        }
      if (all[0]!.lobby.phase !== 'night') break;
      const up = all.some((p) => h?.men[p.id] && !h.men[p.id]!.down && h.men[p.id]!.hp > 0);
      const men = all[0]!.last('snapshot')!.bank ?? [];
      most = Math.max(most, men.length);
      ticks++;
      men.forEach((g, i) => {
        if (!bankFree(b, ['banco'], g, 0.02)) wall++;
        for (const o of men.slice(i + 1)) {
          pairs++;
          if (Math.hypot(o.x - g.x, o.z - g.z) < 0.5) close++;
        }
        const was = since.get(g.k);
        if (!was || Math.hypot(was.x - g.x, was.z - g.z) > 0.4)
          since.set(g.k, { x: g.x, z: g.z, t });
        else if (up && g.mode === 'fermo' && t - was.t > 60) stuck++;
      });
      for (const p of all) {
        const keep = [p.last('lobby')!, p.last('heist')!];
        p.got.splice(0, Math.max(0, p.got.length - 100), ...keep.filter(Boolean));
      }
    }
    assert.ok(close <= pairs * 0.01, 'si sovrappongono');
    assert.ok(stuck < ticks * 0.05, 'stanno fermi');
    assert.ok(most <= foesMax(names.length) + b.guards.length, 'troppi insieme');
  }
  assert.ok(bankLocal(bankWorld({ x: 1, z: 1 }))[0] === 1);
});

test('in testa fa più male, e l’arma dei compagni si vede', async () => {
  const [a] = await band('testa', ['a'], ready());
  start([a!], ['armato'] as never);
  at(a!, plan.trapani.blindata);
  const from = bankWorld(plan.trapani.blindata);
  const shoot = (k: string, head?: true) =>
    a!.say({ t: 'shot', weapon: 'pistola9', from, to: from, hits: [{ who: 'banca', k, head }] });
  // il primo sparo dà l'allarme: da qui le guardie reggono più di un colpo
  a!.say({ t: 'shot', weapon: 'pistola9', from, to: from, hits: [] });
  pass(0.1);
  const [one, two] = a!.last('snapshot')!.bank!.filter((g) => g.kind !== 'assalto');
  shoot(one!.k);
  assert.ok(!heist(a!).fallen[one!.k], 'un colpo al busto non basta');
  shoot(two!.k, true);
  assert.ok(heist(a!).fallen[two!.k], 'uno in testa sì');
  assert.deepEqual(a!.last('shot')!.hits, [{ who: 'banca', k: two!.k, head: true }]);
  a!.say({ t: 'move', pos: from, yaw: 0, carry: null, weapon: 'mitra9', pitch: 9, reload: true });
  pass(0.2);
  const me = a!.last('snapshot')!.players[0]!;
  assert.equal(me.weapon, 'mitra9');
  assert.equal(me.pitch, 1.5);
  assert.equal(me.reload, true);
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
  assert.deepEqual(saved('rumore').heist!.done, []);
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
