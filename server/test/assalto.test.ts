// L'assalto alla banca: il ritmo delle ondate, lo scudo, il tank, e quanto è dura da soli o in tanti.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import {
  HEIST_NEEDS,
  HEIST_ROLES,
  bankClear,
  bankFree,
  bankPlan,
  bankSees,
  bankWorld,
  doorOf,
  freshPrep,
  vaultLeaf,
  type GuardKind,
  type ServerMessage,
  type Vec3,
  type WavePhase,
} from '@game/shared';
import { HeistRun } from '../src/heist.js';
import { yawTo, type Guard } from '../src/assalto.js';

// il caso è sempre lo stesso a ogni giro: se no ogni tanto una prova cade per sfortuna (le squadre scelgono tirando a sorte)
beforeEach(() => {
  mock.timers.enable({ apis: ['Date'], now: 1e9 });
  let s = 12345;
  mock.method(Math, 'random', () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  });
});
afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

interface Inner {
  guards: Guard[];
  guard(k: string, kind: GuardKind, x: number, z: number, loop: string[]): Guard;
  assault: { leave(g: Guard): void };
}
/** una banca con tanta gente ferma nei suoi posti; tough: nessuno cade, si conta solo il male che prenderebbero */
function bank(crew: number, seed = 7, tough = true) {
  const plan = bankPlan(seed);
  const spots = [
    plan.trapani.blindata,
    plan.quadro,
    plan.note[0]!,
    plan.chiavi,
    plan.munizioni,
  ].map((s) => bankClear(plan, s));
  const people = Array.from({ length: crew }, (_, i) => ({
    id: `p${i}`,
    pos: bankWorld(spots[i]!) as Vec3,
    crouch: false,
    out: false,
  }));
  const msgs: ServerMessage[] = [];
  const run = new HeistRun(
    {
      people: () => people,
      broadcast: (m) => void msgs.push(m),
      dead: () => {},
      police: () => {},
      car: () => [0, 0, 0],
      escort: () => {},
      trunk: () => false,
      sunk: () => {},
    },
    { ...freshPrep(seed), done: [...HEIST_NEEDS] },
    Object.fromEntries(people.map((p, i) => [p.id, HEIST_ROLES[i]!])),
    false,
  );
  const inner = run as unknown as Inner;
  let hurt = 0;
  const step = (s: number, each?: () => void) => {
    for (let t = 0; t < s - 1e-6; t += 0.1) {
      mock.timers.tick(100);
      run.tick(Date.now());
      if (tough)
        for (const m of Object.values(run.state.men)) {
          hurt += 100 - Math.min(100, m.hp);
          m.hp = 100;
          delete m.down;
        }
      each?.();
    }
  };
  const quiet = () => (inner.guards = []);
  const shoot = (k: string, from: { x: number; z: number }, head = false, auto = false) =>
    run.shot(
      'p0',
      bankWorld({ ...from, y: 1.5 }),
      bankWorld({ ...from, y: 1.5 }),
      [head ? { who: 'banca', k, head } : { who: 'banca', k }],
      auto,
      false,
    );
  return { run, plan, spots, people, msgs, inner, step, shoot, quiet, hurt: () => hurt };
}
/** ogni squadra che entra: da una porta, o da una grata o un varco */
const waves = (
  msgs: ServerMessage[],
): { n: number; first: boolean; kinds?: GuardKind[]; way: string }[] =>
  msgs.flatMap((m): { n: number; first: boolean; kinds?: GuardKind[]; way: string }[] =>
    m.t === 'heistWave'
      ? [{ ...m, way: m.gate as string }]
      : m.t === 'heistBreach'
        ? [{ ...m, way: `buco ${m.i}` }]
        : [],
  );
const POLICE = ['milite', 'assalto', 'scudo', 'tank'];

test('il ritmo: calma, arrivo, assalto, ritirata, e poi da capo più lungo', () => {
  const b = bank(2);
  b.run.alarm('guardia');
  const seen: { phase: WavePhase; at: number }[] = [];
  const t0 = Date.now();
  let after = 0;
  b.step(320, () => {
    const w = b.run.state.wave;
    if (seen.at(-1)?.phase !== w.phase) seen.push({ phase: w.phase, at: (Date.now() - t0) / 1000 });
    const alive = b.inner.guards.filter((g) => POLICE.includes(g.kind)).length;
    if (w.phase === 'calma') assert.equal(w.left, alive, 'nella calma non c’è nessuno in coda');
    // alla fine della calma: quando comincia, chi si ritira sta ancora camminando verso la porta
    if (w.phase === 'calma' && w.n && w.until - Date.now() < 1000) after = Math.max(after, alive);
    assert.ok(w.left >= alive - 3);
  });
  assert.deepEqual(
    seen.slice(0, 7).map((s) => s.phase),
    ['calma', 'arrivo', 'assalto', 'ritirata', 'calma', 'arrivo', 'assalto'],
  );
  const hold = seen[3]!.at - seen[2]!.at;
  assert.ok(hold > 85 && hold < 95, `la prima dura ${hold}`);
  assert.ok(after <= 2, 'nella calma se ne sono andati quasi tutti');
  assert.equal(waves(b.msgs).filter((m) => m.n === 1 && m.first).length, 1);
  assert.ok(new Set(waves(b.msgs).map((m) => m.way)).size >= 4, 'da tante parti');
  const pause = seen[6]!.at - seen[3]!.at;
  assert.ok(pause < 22, `fra un assalto e l’altro ${pause} s`);
});

test('stesi tutti prima del tempo si respira subito', () => {
  const b = bank(1);
  b.quiet();
  b.run.alarm('guardia');
  b.step(140, () => {
    for (const g of [...b.inner.guards]) {
      g.mode = 'corre';
      g.kind = 'milite';
      b.shoot(g.k, b.spots[0]!, true);
    }
  });
  const w = b.run.state.wave;
  assert.ok(w.n >= 3, `ne arrivano subito altre: ${w.n} ${w.phase}`);
});

test('da soli scudo e tank arrivano dalla seconda e dalla terza', () => {
  const b = bank(1);
  b.run.alarm('guardia');
  const kinds = new Map<number, Set<string>>();
  let tanks = 0;
  b.step(560, () => {
    tanks = Math.max(tanks, b.inner.guards.filter((g) => g.kind === 'tank').length);
    // se no il tetto resta pieno: ogni tanto se ne va qualcuno
    if (Math.random() < 0.01) b.inner.guards.shift();
  });
  for (const m of waves(b.msgs))
    kinds.set(m.n, new Set([...(kinds.get(m.n) ?? []), ...(m.kinds ?? [])]));
  assert.ok(!kinds.get(1)!.has('scudo') && !kinds.get(1)!.has('tank'));
  assert.ok(kinds.get(2)!.has('scudo') && !kinds.get(2)!.has('tank'));
  assert.ok(kinds.get(3)!.has('tank'));
  assert.equal(tanks, 1, 'uno per volta');
  // in due o più si finisce prima: il tank c'è già alla seconda
  const d = bank(2);
  d.run.alarm('guardia');
  d.step(320, () => {
    if (Math.random() < 0.02) d.inner.guards.shift();
  });
  assert.ok(waves(d.msgs).some((m) => m.n === 2 && m.kinds?.includes('tank')));
});

test('lo scudo ferma i colpi da davanti, si spacca, e di lato passa', () => {
  const b = bank(1);
  b.quiet();
  b.run.alarm('guardia');
  const put = (k: string) => {
    const at = b.spots[0]!;
    const g = b.inner.guard(k, 'scudo', at.x, at.z, ['zona']);
    g.mode = 'avanza';
    b.inner.guards.push(g);
    return g;
  };
  const g = put('s1');
  // guarda verso −z: davanti è lì
  const front = { x: g.x, z: g.z - 4 };
  let n = 0;
  while (g.shield && n < 60) {
    assert.deepEqual(b.shoot('s1', front)!.good, [], 'niente sangue');
    n++;
  }
  assert.ok(n >= 32 && n <= 36, `si spacca dopo ${n}`);
  const last = b.msgs.flatMap((m) => (m.t === 'heistBlock' ? [m] : [])).at(-1)!;
  assert.deepEqual([last.what, last.left, last.broke], ['scudo', 0, true]);
  assert.equal(g.mode, 'stordito');
  assert.equal(b.run.net.find((q) => q.k === 's1')!.shield, undefined);
  assert.equal(b.shoot('s1', front)!.good.length, 1, 'senza scudo passa');
  const h = put('s2');
  assert.equal(b.shoot('s2', { x: h.x + 4, z: h.z })!.good.length, 1, 'di lato passa');
  h.mode = 'spara';
  assert.equal(b.shoot('s2', { x: h.x, z: h.z - 4 })!.good.length, 1, 'mentre spara passa');
});

test('il tank: corazza, ventiquattro colpi alla visiera, poi in testa cade', () => {
  const b = bank(1);
  b.quiet();
  b.run.alarm('guardia');
  const at = b.spots[0]!;
  const g = b.inner.guard('t', 'tank', at.x, at.z, ['zona']);
  b.inner.guards.push(g);
  const from = { x: at.x, z: at.z - 4 };
  b.shoot('t', from);
  assert.ok(Math.abs(g.hp - (g.full - 36 / 5)) < 0.01, 'un quinto del danno');
  for (let i = 0; i < 24; i++) assert.deepEqual(b.shoot('t', from, true)!.good, []);
  assert.equal(b.run.net[0]!.bare, true);
  assert.equal(g.mode, 'stordito');
  let n = 0;
  while (b.inner.guards.includes(g) && n < 30) (b.shoot('t', from, true), n++);
  assert.ok(n >= 13 && n <= 17, `${n} colpi in testa`);
  assert.ok(b.run.state.fallen.t);
});

test('il tank avvisa prima di sparare, e lo scudo sta sempre di fronte', () => {
  const b = bank(1);
  b.quiet();
  b.run.alarm('guardia');
  // nella stessa stanza di chi gioca, dove lo si vede
  const me = b.spots[0]!;
  let at = me;
  for (let k = 0; k < 400; k++) {
    const a = k * 0.4,
      d = 3.5 + (k % 5) * 0.6;
    const p = { x: me.x + Math.cos(a) * d, z: me.z + Math.sin(a) * d };
    if (bankFree(b.plan, [], p) && bankSees(b.plan, [], p, me, 0.9)) at = p;
  }
  assert.notEqual(at, me);
  for (const kind of ['tank', 'scudo'] as const) {
    b.quiet();
    b.run.state.wave.phase = 'calma';
    b.run.state.wave.until = Date.now() + 1e6;
    const g = b.inner.guard(kind, kind, at.x, at.z, ['zona']);
    b.inner.guards.push(g);
    g.yaw = yawTo(me.x - at.x, me.z - at.z) + 2;
    const modes: string[] = [];
    b.step(14, () => {
      if (modes.at(-1) !== g.mode) modes.push(g.mode);
    });
    const i = modes.indexOf('spara');
    assert.ok(i > 0, `${kind}: ${modes.join()}`);
    if (kind === 'tank') assert.equal(modes[i - 1], 'scalda');
    else assert.equal(modes[i - 1], 'avanza');
    const off = yawTo(me.x - g.x, me.z - g.z) - g.yaw;
    assert.ok(Math.cos(off) > 0.8, 'lo ha di fronte');
  }
});

test('entrano davvero: da fuori della porta o giù per la corda, e finché non sono dentro non sparano', () => {
  const b = bank(3);
  b.quiet();
  b.run.alarm('guardia');
  const ways = new Map<string, Set<string>>();
  const start = new Map<string, { x: number; z: number }>();
  let early = 0;
  b.step(110, () => {
    for (const g of b.inner.guards) {
      if (!POLICE.includes(g.kind)) continue;
      if (!start.has(g.k)) start.set(g.k, { x: g.x, z: g.z });
      (ways.get(g.k) ?? ways.set(g.k, new Set()).get(g.k)!).add(g.mode);
      if (g.enter && ['spara', 'scalda'].includes(g.mode)) early++;
    }
  });
  assert.ok(start.size > 10);
  assert.equal(early, 0);
  const vents = b.plan.breaches.filter((h) => h.kind === 'grata');
  let ropes = 0;
  for (const [k, p] of start) {
    const seen = ways.get(k)!;
    const vent = vents.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 0.1);
    if (vent) ropes++;
    assert.ok(seen.has(vent ? 'cala' : 'entra'), `${k}: ${[...seen]}`);
    // chi non scende dal soffitto parte da fuori: nessuno compare in mezzo alla stanza
    if (!vent) assert.ok(!bankFree(b.plan, [], p) || Math.abs(p.x) > 1, k);
  }
  assert.ok(ropes > 0, 'qualcuno scende');
  assert.ok(b.inner.guards.filter((g) => g.enter).length < 6, 'nessuno resta sulla soglia');
});

test('l’anta del caveau aperta ripara: di là non si vede, dal varco sì', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const plan = bankPlan(seed);
    const d = doorOf(plan, 'caveau');
    const r = vaultLeaf(d);
    const x = (r.x0 + r.x1) / 2;
    const a = { x, z: r.z0 - 0.3 },
      c = { x, z: r.z1 + 0.3 };
    assert.ok(bankSees(plan, [], a, c, 1.5), 'da chiusa non c’è');
    assert.ok(!bankSees(plan, ['caveau'], a, c, 1.5), 'da aperta ferma lo sguardo');
    assert.ok(!bankFree(plan, ['caveau'], { x, z: (r.z0 + r.z1) / 2 }), 'non ci si passa');
    const thru = [-0.8, 0.8].map((k) => ({ x: d.x + k, z: d.z }));
    assert.ok(bankSees(plan, ['caveau'], thru[0]!, thru[1]!, 1.5), 'dal varco si vede');
    assert.ok(
      thru.every((p) => bankFree(plan, ['caveau'], p)),
      'dal varco si passa',
    );
  }
});

test('non sanno sempre dove siete: chi sparisce lo cercano', () => {
  const b = bank(1);
  b.run.alarm('guardia');
  b.step(3);
  const mem = (b.inner.assault as unknown as { memory: Map<string, { x: number; z: number }> })
    .memory;
  // dall'altra parte della banca in un attimo, dietro porte chiuse
  b.people[0]!.pos = bankWorld(bankClear(b.plan, b.plan.piles[0]!));
  b.step(1);
  const m = mem.get('p0')!;
  const real = b.plan.piles[0]!;
  assert.ok(Math.hypot(m.x - real.x, m.z - real.z) > 3, 'credono che sia ancora di là');
});

test('vengono a prendervi: non restano ferme dove non vi vedono', (t) => {
  let still = 0,
    all = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const b = bank(2, seed);
    b.run.alarm('guardia');
    const at = new Map<string, { x: number; z: number; t: number }>();
    let next = 0;
    b.step(150, () => {
      if (b.run.state.wave.phase !== 'assalto') return;
      // un colpo al mezzo secondo su chi si vede: sono i feriti quelli che andavano a nascondersi
      if (Date.now() >= next) {
        next = Date.now() + 500;
        const me = b.spots[Math.floor(Math.random() * 2)]!;
        const hit = b.inner.guards.find((q) => bankSees(b.plan, b.run.state.open, me, q, 1.5));
        if (hit) b.shoot(hit.k, me);
      }
      for (const g of b.inner.guards) {
        if (g.enter || g.doing === 'via' || g.kind === 'vecchio') continue;
        all++;
        const was = at.get(g.k);
        if (!was || Math.hypot(was.x - g.x, was.z - g.z) > 0.3)
          at.set(g.k, { x: g.x, z: g.z, t: Date.now() });
        else if (
          Date.now() - was.t > 2500 &&
          !b.spots.slice(0, 2).some((p) => bankSees(b.plan, b.run.state.open, g, p, 1.5))
        )
          still++;
      }
    });
  }
  t.diagnostic(`ferme fuori vista: ${((100 * still) / all).toFixed(1)}%`);
  assert.ok(still < all * 0.015, `ferme fuori vista ${still} su ${all}`);
});

test('quanto è dura da soli, in due, in quattro, in cinque', (t) => {
  const table = [1, 2, 4, 5].map((crew) => {
    let inn = 0,
      hurt = 0,
      most = 0,
      mins = 0,
      stuck = 0,
      ticks = 0;
    for (const seed of [1, 2, 3]) {
      const b = bank(crew, seed);
      b.run.alarm('guardia');
      const at = new Map<string, { x: number; z: number; t: number }>();
      let next = 0;
      b.step(300, () => {
        const now = Date.now();
        const men = b.inner.guards;
        most = Math.max(most, men.length);
        ticks += men.length;
        for (const g of men) {
          const was = at.get(g.k);
          if (!was || Math.hypot(was.x - g.x, was.z - g.z) > 0.3 || g.mode !== 'fermo')
            at.set(g.k, { x: g.x, z: g.z, t: now });
          else if (now - was.t > 6000) stuck++;
        }
        // chi gioca, a testa: un colpo buono al secondo su chi vede, uno su cinque in testa
        if (now < next) return;
        next = now + 1000 / crew;
        const me = b.spots[Math.floor(Math.random() * crew)]!;
        const g = men
          .filter((q) => bankSees(b.plan, b.run.state.open, me, q, 1.5))
          .sort(
            (x, y) => Math.hypot(x.x - me.x, x.z - me.z) - Math.hypot(y.x - me.x, y.z - me.z),
          )[0];
        if (g) b.shoot(g.k, me, Math.random() < 0.2);
      });
      inn += waves(b.msgs).reduce((n, m) => n + (m.kinds?.length ?? 0), 0);
      hurt += b.hurt();
      mins += 5;
    }
    assert.ok(stuck < ticks * 0.05, `in ${crew} stanno fermi (${stuck} su ${ticks})`);
    return { crew, entrano: inn / mins, danno: hurt / mins / crew, insieme: most };
  });
  for (const r of table)
    t.diagnostic(
      `in ${r.crew}: ${r.entrano.toFixed(1)} al minuto, ${r.danno.toFixed(0)} di danno a testa al minuto, ${r.insieme} insieme`,
    );
  assert.ok(table[2]!.entrano > table[0]!.entrano * 1.5, 'più si è, più ne arrivano');
});
