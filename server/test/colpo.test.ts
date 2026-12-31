// Il colpo in banca: i setup, il giro in silenzio fino all'oro in garage, e come può andare male.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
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
  bankSees,
  bankPlan,
  bankRoute,
  bankTrouble,
  boxLoads,
  heistPay,
  heistCams,
  heistHp,
  heistSupplies,
  paneHit,
  paneX,
  type Vec3,
  roomAt,
  type HeistEvent,
  type HeistRole,
  type HeistState,
  bankWorld,
  doorOf,
  freshPrep,
  loadsOf,
  ROLES,
  gearOf,
  pick,
  placeWorld,
  AUTO_SPOTS,
  fitsMoped,
  heistNeeds,
  itemKindOf,
  motoSpot,
  BAGS_SPOTS,
  CRATE_ITEM,
  CRATE_SPOTS,
  DRILL_ITEM,
  JOB_DROP,
  OLD_DRILL_ITEM,
  PLANS_ITEM,
  TURNER_PRICE,
  TURNER,
  autoSpot,
  crateTonight,
  drillSpot,
  freshHeist,
  jobItemsTonight,
  oldDrillSpot,
  setupRumor,
  vanTonight,
  type HeistAct,
  type HeistPrep,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { HeistRun } from '../src/heist.js';
import { Player, band, closeAll, live, loot, pass, saved, until } from './banco.js';

afterEach(closeAll);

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
function start(all: Player[], roles: readonly HeistRole[] = HEIST_ROLES) {
  all.forEach((p, i) => p.say({ t: 'heist', act: { a: 'role', role: roles[i]! } }));
  all[0]!.say({ t: 'heist', act: { a: 'start' } });
  assert.equal(all[0]!.lobby.phase, 'night');
}
const heist = (p: Player) => (pass(0.2), p.last('heist')!.heist);

/** la missione dentro la stanza: qui serve per mettere le guardie dove si vuole */
interface Inner {
  heist: {
    guards: {
      k: string;
      kind: string;
      x: number;
      z: number;
      yaw: number;
      mode: string;
      path: unknown[];
      wait: number;
      loop: string[];
      post?: unknown;
    }[];
    events: { what: HeistEvent; at: number }[];
    breakCam(i: number): void;
  };
}
const run = (room: string) => (rooms.get(room) as unknown as Inner).heist;
/** solo queste guardie, e niente imprevisti */
function only(room: string, n: number) {
  const r = run(room);
  r.guards = r.guards.filter((g) => !g.post).slice(0, n);
  r.events = [];
  return r;
}

test('ogni banca è diversa, e a tutto si arriva', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 150; seed++) {
    const b = bankPlan(seed);
    assert.equal(bankTrouble(b), null, `banca ${seed}`);
    seen.add(b.rooms.map((r) => `${r.id}${r.x0},${r.z0}`).join());
    // senza le due porte trapanate al caveau non si arriva, e senza il cancello nemmeno alla corazzata
    const from = bankClear(b, doorOf(b, 'strada'));
    assert.equal(bankRoute(b, ['banco', 'cancello'], from, b.trapani.caveau), null);
    assert.equal(bankRoute(b, ['banco'], from, b.trapani.blindata), null);
    assert.ok(
      b.guards.length >= 4 && b.guards.length <= 6 && b.guards.filter((g) => g.post).length === 1,
    );
    assert.equal(b.guards.filter((g) => g.kind === 'capo').length, 1, 'uno solo ha la tessera');
    assert.equal(
      boxLoads(seed, 3, b.cassette.length).reduce((s, n) => s + n, 0),
      3,
    );
  }
  assert.ok(seen.size > 140, `solo ${seen.size} piante diverse`);
});

test('cercapersone: tre risposte, alla quarta guardia suona l’allarme', async () => {
  const [a] = await band('pager', ['a'], ready());
  start([a!]);
  at(a!, plan.teca);
  pass(0.2);
  const r = only('pager', 4);
  // questa banca ne ha tre in giro: la quarta si aggiunge
  while (r.guards.length < 4) r.guards.push({ ...r.guards[0]!, k: 'g9' });
  const from = bankWorld(plan.teca);
  const drop = (k: string) => {
    a!.say({
      t: 'shot',
      weapon: 'pistola9',
      from,
      to: from,
      hits: [{ who: 'banca', k }],
      quiet: true,
    });
    const h = heist(a!);
    assert.ok(h.pagers[k], 'il cercapersone suona');
    return h.fallen[k]!.at;
  };
  // i colpi silenziati servono: qui la banda non li ha, si danno a mano
  (rooms.get('pager') as unknown as { heist: { state: HeistState } }).heist.state.men.a!.quiet = 4;
  const keys = r.guards.map((g) => g.k);
  const away = plan.piles[0]!;
  // lontano dalle telecamere: nel caveau non ce n'è
  for (const g of r.guards) Object.assign(g, { ...away, path: [], wait: Infinity, yaw: 0 });
  r.guards.forEach((g, i) => (g.x += i * 0.8));
  for (const n of [1, 2, 3]) {
    const k = keys[n - 1]!;
    a!.go(drop(k), true);
    a!.say({ t: 'heist', act: { a: 'pager', k } });
    assert.equal(heist(a!).answered, n);
    assert.ok(!heist(a!).pagers[k] && !heist(a!).loud);
    a!.go(from, true);
  }
  a!.go(drop(keys[3]!), true);
  a!.say({ t: 'heist', act: { a: 'pager', k: keys[3]! } });
  assert.equal(heist(a!).why, 'centrale');
});

test('un cercapersone lasciato suonare è allarme', async () => {
  const [a] = await band('muto', ['a'], ready({ done: [...HEIST_NEEDS, 'silenziatori'] }));
  start([a!]);
  at(a!, plan.teca);
  pass(0.2);
  const r = only('muto', 1);
  Object.assign(r.guards[0]!, plan.piles[0]!);
  const from = bankWorld(plan.teca);
  a!.say({
    t: 'shot',
    weapon: 'pistola9',
    from,
    to: from,
    hits: [{ who: 'banca', k: r.guards[0]!.k }],
    quiet: true,
  });
  pass(5);
  assert.equal(heist(a!).loud, 0);
  assert.ok(until(() => !!a!.last('heist')!.heist.loud, 15));
  assert.equal(heist(a!).why, 'centrale');
});

test('i sacchi si vedono, da guardie e telecamere; nel cassone no', async () => {
  for (const how of ['guardia', 'telecamera', 'cassone'] as const) {
    const [a] = await band(
      `sacco-${how}`,
      ['a'],
      ready({ done: [...HEIST_NEEDS, 'silenziatori', 'sacchi'] }),
    );
    start([a!]);
    at(a!, plan.teca);
    pass(0.2);
    const r = only(`sacco-${how}`, 2);
    const [one, two] = r.guards;
    const from = bankWorld(plan.teca);
    Object.assign(one!, { ...plan.piles[0]!, path: [], wait: Infinity });
    Object.assign(two!, { ...plan.piles[1]!, path: [], wait: Infinity, yaw: 0 });
    // la seconda dorme in piedi, fuori dal giro, finché non serve
    r.guards = [one!];
    a!.say({
      t: 'shot',
      weapon: 'pistola9',
      from,
      to: from,
      hits: [{ who: 'banca', k: one!.k }],
      quiet: true,
    });
    a!.go(heist(a!).fallen[one!.k]!.at, true);
    for (const act of ['pager', 'sack', 'carry'] as const)
      a!.say({ t: 'heist', act: { a: act, k: one!.k } });
    let h = heist(a!);
    assert.equal(h.men.a!.body, one!.k, 'il sacco è in spalla');
    if (how === 'cassone') {
      at(a!, plan.cassoni[0]!, { a: 'lay', i: 0 });
      h = heist(a!);
      assert.equal(h.fallen[one!.k]!.hid, 0);
    } else {
      const cam = plan.telecamere[0]!;
      // in mezzo al corridoio, tre metri davanti alla telecamera
      // (o un po' più in là, se in mezzo c'è un mobile)
      const ahead = (k: number) => ({
        x: cam.x + Math.cos(cam.yaw) * k,
        z: cam.z - Math.sin(cam.yaw) * k,
      });
      const far = [3.5, 3, 2.5, 4, 4.5, 5].find(
        (k) => bankFree(plan, [], ahead(k)) && bankSees(plan, [], ahead(0.45), ahead(k), 0.35),
      )!;
      const spot = ahead(far);
      const wall = how === 'guardia' ? { x: cam.x - Math.cos(cam.yaw) * -14, z: cam.z } : spot;
      at(a!, wall, { a: 'lay' });
    }
    assert.ok(!heist(a!).men.a!.body);
    a!.go(from, true);
    if (how !== 'telecamera') {
      const f = bankLocal(heist(a!).fallen[one!.k]!.at);
      const to = bankClear(plan, { x: f[0] + (f[0] > 0 ? -3 : 3), z: f[2] });
      Object.assign(two!, { ...to, path: [], wait: 0, mode: 'giro' });
      two!.yaw = Math.atan2(-(f[0] - to.x), -(f[2] - to.z));
      two!.loop = [roomAt(plan, to.x, to.z)!.id];
      r.guards = [two!];
    }
    const found = until(() => !!a!.last('heist')!.heist.loud, 25);
    assert.equal(found, how !== 'cassone', how);
    if (found) assert.equal(heist(a!).why, how === 'guardia' ? 'sacco' : 'telecamera');
  }
});

test('una telecamera rotta si nota: vanno a vedere; due sono allarme', async () => {
  const [a] = await band('rotta', ['a'], ready());
  start([a!]);
  at(a!, plan.teca);
  pass(0.2);
  const r = run('rotta');
  r.events = [];
  r.breakCam(0);
  let went = false;
  until(() => {
    went ||= a!.last('snapshot')!.bank!.some((g) => g.mode === 'controlla');
    return a!.last('heist')!.heist.wary > 0;
  }, 90);
  assert.ok(went, 'qualcuno va a guardare');
  assert.equal(heist(a!).wary, 1);
  assert.equal(heist(a!).loud, 0, 'una sola non basta');
  r.breakCam(1);
  assert.ok(until(() => !!a!.last('heist')!.heist.loud, 90));
  assert.equal(heist(a!).why, 'rotta');
});

test('le leve dei raggi: tutte e due entro il tempo, se no risalgono', async () => {
  const [a] = await band('leve', ['a'], ready());
  start([a!]);
  at(a!, plan.teca);
  pass(0.2);
  only('leve', 0);
  at(a!, plan.leve[0]!, { a: 'lever', i: 0 });
  assert.ok(heist(a!).levers[0]);
  pass(46);
  assert.equal(heist(a!).levers[0], 0, 'è risalita');
  at(a!, plan.leve[0]!, { a: 'lever', i: 0 });
  at(a!, plan.leve[1]!, { a: 'lever', i: 1 });
  assert.ok(heist(a!).beamsOff);
  a!.say({ t: 'heist', act: { a: 'beam' } });
  assert.equal(heist(a!).loud, 0, 'spenti non suonano');
});

test('gli imprevisti: il telefono si alza, la ronda se ne va', async () => {
  const [a] = await band('caso', ['a'], ready());
  start([a!]);
  at(a!, plan.teca);
  pass(0.2);
  const r = only('caso', 1);
  r.events = [{ what: 'telefono', at: 0 }];
  assert.equal(heist(a!).event?.what, 'telefono');
  at(a!, plan.telefono, { a: 'phone' });
  assert.equal(heist(a!).event, undefined);
  a!.go(bankWorld(plan.teca), true);
  r.events = [{ what: 'telefono', at: 0 }];
  pass(22);
  assert.equal(heist(a!).wary, 1, 'nessuno ha alzato');
  r.events = [{ what: 'ronda', at: 0 }];
  pass(0.5);
  const round = () => a!.last('snapshot')!.bank!.some((g) => g.kind === 'milite');
  assert.ok(round());
  assert.ok(
    until(() => !round(), 200),
    'dopo il giro esce',
  );
  assert.equal(heist(a!).loud, 0);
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

/** una notte normale, da soli, con quello che manca ancora */
async function setupNight(room: string, more: Partial<HeistPrep> = {}, gang = {}) {
  const [a] = await band(room, ['a'], { ...ready({ done: [], ...more }), ...gang });
  a!.say({ t: 'role', role: ROLES[0]! });
  a!.say({ t: 'ready', ready: true });
  a!.say({ t: 'start' });
  assert.equal(a!.lobby.phase, 'night');
  return a!;
}
const grabHome = (p: Player, id: string) => {
  p.say({ t: 'pick', item: id });
  p.go(HOME);
  p.say({ t: 'stash', items: [id] });
};

test('i setup hanno più strade, e ogni notte qualcosa si può fare', () => {
  for (let seed = 1; seed <= 400; seed++) {
    assert.ok(vanTonight(seed) || crateTonight(seed), 'le armi si possono cercare ogni notte');
    assert.notEqual(drillSpot(seed), oldDrillSpot(seed));
    for (const what of ['van', 'auto', 'trapano', 'sacchi'] as const)
      assert.ok(setupRumor(what, seed), `${what}: una voce c’è sempre`);
    // la voce dell'auto nomina il posto vero, ma non solo quello
    const named = AUTO_SPOTS.filter((s) => setupRumor('auto', seed)!.includes(pick(s.name)));
    assert.ok(named.includes(autoSpot(seed)) && named.length === 2);
  }
  assert.ok(CRATE_SPOTS.length > 1 && BAGS_SPOTS.length > 1);
});

test('la strada comoda si paga: trapano vecchio e cassa dei contrabbandieri', async () => {
  let a = await setupNight('vecchio');
  grabHome(a, OLD_DRILL_ITEM);
  assert.deepEqual(saved('vecchio').heist!.done, ['trapano']);
  assert.deepEqual(saved('vecchio').heist!.how, ['vecchio']);
  a.say({ t: 'pick', item: DRILL_ITEM });
  assert.equal(a.world.items[DRILL_ITEM], undefined, 'fatto uno, l’altro non serve più');

  a = await setupNight('cassa');
  const there = jobItemsTonight(a.world.lootSeed).some((x) => x.id === CRATE_ITEM);
  grabHome(a, CRATE_ITEM);
  assert.deepEqual(saved('cassa').heist!.done, there ? ['van'] : []);
  const full = freshHeist(freshPrep(SEED), false, 2).stock.ammo;
  assert.equal(freshHeist({ ...freshPrep(SEED), how: ['cassa'] }, false, 2).stock.ammo, full / 2);
});

test('le piante del municipio valgono il sopralluogo, ma prima si apre la porta', async () => {
  const a = await setupNight('piante');
  a.say({ t: 'pick', item: PLANS_ITEM });
  assert.equal(a.world.items[PLANS_ITEM], undefined, 'il municipio è chiuso');
  a.go([...placeWorld('municipio', 8, 0)].flatMap((v, i) => (i ? [0, v] : [v])));
  a.say({ t: 'place', place: 'municipio', act: 'porta' });
  grabHome(a, PLANS_ITEM);
  assert.deepEqual(saved('piante').heist!.done, ['recon']);
  assert.deepEqual(saved('piante').heist!.photos, [...HEIST_PHOTOS]);
});

test('i silenziatori: pagati si hanno subito, senza soldi no', async () => {
  for (const [room, money] of [
    ['paga', TURNER_PRICE + 10],
    ['povero', TURNER_PRICE - 1],
  ] as const) {
    const a = await setupNight(room, {}, { money });
    a.go([TURNER.pos[0], 0, TURNER.pos[1]]);
    a.say({ t: 'heist', act: { a: 'pay' } });
    const rich = room === 'paga';
    assert.deepEqual(a.lobby.gang.heist!.done, rich ? ['silenziatori'] : []);
    assert.equal(a.lobby.gang.money, rich ? 10 : money);
  }
});

test('mirini o silenziatori: si sceglie sulla lavagna, e sulle armi ci sta un lavoro solo', async () => {
  const money = TURNER_PRICE * 2;
  const [a] = await band('scelta', ['a'], {
    ...ready({ done: ['silenziatori'], parts: 0 }),
    money,
  });
  a!.say({ t: 'heist', act: { a: 'order', what: 'mirini' } });
  let p = saved('scelta').heist!;
  assert.equal(p.order, 'mirini');
  assert.equal(p.parts, undefined, 'il termosifone dei silenziatori non vale anche per i mirini');
  assert.deepEqual(p.done, ['silenziatori'], 'finché non si ritirano i mirini restano quelli');
  a!.say({ t: 'role', role: ROLES[0]! });
  a!.say({ t: 'ready', ready: true });
  a!.say({ t: 'start' });
  // di notte non si cambia, e niente di pronto da ritirare
  a!.say({ t: 'heist', act: { a: 'order', what: 'silenziatori' } });
  a!.go([TURNER.pos[0], 0, TURNER.pos[1]]);
  a!.say({ t: 'heist', act: { a: 'pickup' } });
  assert.deepEqual(saved('scelta').heist!.done, ['silenziatori']);
  a!.say({ t: 'heist', act: { a: 'pay' } });
  p = saved('scelta').heist!;
  assert.deepEqual(p.done, ['mirini']);
  assert.equal(a!.lobby.gang.money, money - TURNER_PRICE);
  // già fatti: non si pagano due volte
  a!.say({ t: 'heist', act: { a: 'pay' } });
  assert.equal(a!.lobby.gang.money, money - TURNER_PRICE);
});

test('mentre il tornitore lavora non si cambia idea', async () => {
  const [a] = await band('lavora', ['a'], ready({ order: 'mirini', parts: 0 }));
  a!.say({ t: 'heist', act: { a: 'order', what: 'silenziatori' } });
  assert.equal(saved('lavora').heist!.order, 'mirini');
});

test('coi mirini ogni colpo fa il 20% di danno in più, e nessuno è silenziato', async () => {
  for (const [room, extra, k] of [
    ['liscia', [], 1],
    ['mirata', ['mirini'], 1.2],
  ] as const) {
    const [a] = await band(room, ['a'], ready({ done: [...HEIST_NEEDS, ...extra] }));
    start([a!]);
    at(a!, plan.teca);
    pass(0.2);
    const run = rooms.get(room)!.heist!;
    assert.equal(run.state.optics, k > 1);
    assert.equal(run.state.men['a']!.quiet, 0);
    const from = bankWorld(plan.teca);
    const shoot = (g: string) =>
      a!.say({
        t: 'shot',
        weapon: 'pistola9',
        from,
        to: from,
        hits: [{ who: 'banca', k: g }],
      } as never);
    const g = (run as unknown as { guards: { k: string; hp: number }[] }).guards[0]!;
    run.alarm('sparo');
    const was = g.hp;
    shoot(g.k);
    assert.ok(Math.abs(was - g.hp - 36 * k) < 1e-6, `${room}: ${was - g.hp}`);
  }
});

test('l’auto della fuga: con le pinze l’antifurto tace', async () => {
  for (const tools of [['pinze'], []] as const) {
    const a = await setupNight(
      `auto${tools.length}`,
      {},
      {
        gear: { a: { ...gearOf({}, 'a'), tools: [...tools], equip: [...tools] } },
      },
    );
    const { at } = autoSpot(a.world.lootSeed);
    a.go([at[0], 0, at[1]]);
    a.say({ t: 'sidecarRide', on: true, which: 'auto' });
    pass(0.2);
    const ride = a.last('snapshot')!.rides!.find((r) => r.apt === 'auto')!;
    assert.equal(ride.rider, 'a');
    assert.equal(!!ride.hush, tools.length > 0);
    a.say({
      t: 'sidecar',
      pos: [JOB_DROP.x, 0, JOB_DROP.z],
      yaw: 0,
      speed: 0,
      throttle: 0,
      steer: 0,
    });
    pass(0.2);
    assert.ok(a.lobby.gang.heist!.done.includes('auto'), 'consegnata');
  }
});

test('in cinque serve anche la moto: si ruba di notte e si porta al garage', async () => {
  assert.deepEqual(heistNeeds(4), HEIST_NEEDS);
  const five = await band('cinque-senza', ['a', 'b', 'c', 'd', 'e'], ready());
  five.forEach((p, i) => p.say({ t: 'heist', act: { a: 'role', role: HEIST_ROLES[i]! } }));
  five[0]!.say({ t: 'heist', act: { a: 'start' } });
  assert.equal(five[0]!.lobby.phase, 'lobby', 'senza la moto non si parte');
  const four = await band('quattro-senza', ['a', 'b', 'c', 'd'], ready());
  start(four);
  assert.equal(heist(four[0]!).moto, undefined, 'in quattro non c’è');
  const a = await setupNight('moto-furto');
  const { at } = motoSpot(a.world.lootSeed);
  a.go([at[0], 0, at[1]]);
  a.say({ t: 'sidecarRide', on: true, which: 'moto' });
  const { world } = rooms.get('moto-furto')!;
  const big = [...loot(world.lootSeed)].find((l) => fitsMoped(itemKindOf(world.lootSeed, l.id)!))!;
  world.items[big.id] = { at: 'sidecar', apt: 'moto' };
  a.say({
    t: 'sidecar',
    pos: [JOB_DROP.x, 0, JOB_DROP.z],
    yaw: 0,
    speed: 0,
    throttle: 0,
    steer: 0,
  });
  pass(0.2);
  assert.ok(a.lobby.gang.heist!.done.includes('moto'), 'consegnata');
  assert.equal(world.items[big.id]!.at, 'stash', 'e quello che aveva nel sidecar è in magazzino');
  assert.ok(world.stashValue > 0);
});

test('di giorno: cinque foto e il sopralluogo è fatto', async () => {
  const [a] = await band('foto', ['a'], ready({ done: [] }));
  a!.go(STREET);
  a!.say({ t: 'heist', act: { a: 'photo', what: 'retro' } });
  assert.equal(a!.last('heistPhoto'), undefined, 'da fuori non vale');
  for (const what of HEIST_PHOTOS) at(a!, doorOf(plan, 'strada'), { a: 'photo', what });
  assert.deepEqual(saved('foto').heist!.done, ['recon']);
});

test('l’uscita sul retro si fotografa anche da fuori, da dietro la banca', async () => {
  const [a] = await band('retro', ['a'], ready({ done: [] }));
  a!.go([BANK_OUT.retro.x, 0, BANK_OUT.retro.z - 6]);
  a!.say({ t: 'heist', act: { a: 'photo', what: 'quadro' } });
  a!.go([BANK_OUT.retro.x + 6, 0, BANK_OUT.retro.z + 4]);
  a!.say({ t: 'heist', act: { a: 'photo', what: 'retro' } });
  assert.equal(a!.last('heistPhoto'), undefined, 'di fianco non si vede');
  a!.go([BANK_OUT.retro.x, 0, BANK_OUT.retro.z - 6]);
  a!.say({ t: 'heist', act: { a: 'photo', what: 'retro' } });
  assert.deepEqual(saved('retro').heist!.photos, ['retro'], 'il resto solo da dentro');
});

test('medicazioni e munizioni si segnano solo a sopralluogo completo', () => {
  const prep = freshPrep(SEED);
  prep.photos = HEIST_PHOTOS.slice(1);
  assert.deepEqual(heistSupplies(freshHeist(prep, false)), []);
  prep.photos = [...HEIST_PHOTOS];
  const all = heistSupplies(freshHeist(prep, false));
  assert.equal(all.filter((s) => s.what === 'medkit').length, plan.medicazioni.length);
  assert.equal(all.filter((s) => s.what === 'ammo').length, 1);
});

test('ogni medicazione della banca si usa due volte, e resta segnata finché ne ha', async () => {
  const [a] = await band('cura', ['a'], ready({ photos: [...HEIST_PHOTOS] }));
  start([a!], ['armato']);
  const { state } = rooms.get('cura')!.heist!;
  const m = Object.values(state.men)[0]!;
  const marks = () => heistSupplies(state).filter((s) => s.what === 'medkit').length;
  const cure = (hp: number) => {
    m.hp = hp;
    at(a!, plan.medicazioni[0]!, { a: 'medkit', i: 0 });
    return m.hp > hp;
  };
  const all = plan.medicazioni.length;
  assert.equal(cure(heistHp(m)), false, 'chi sta bene non la spreca');
  assert.equal(cure(10), true);
  assert.equal(marks(), all);
  assert.equal(cure(10), true);
  assert.equal(marks(), all - 1, 'finita: sparisce');
  assert.equal(cure(10), false);
  assert.ok(state.medkits.includes(1), 'le altre non si toccano');
});

test('il vetro degli sportelli: un colpo all’altezza giusta rompe quella lastra, una volta sola', async () => {
  const { z } = doorOf(plan, 'bancone' as 'banco');
  const x = paneX(plan, 2);
  const line = (y: number): [Vec3, Vec3] => [
    [x, y, z + 2],
    [x, y, z - 2],
  ];
  assert.equal(paneHit(plan, ...line(1.7)), 2);
  assert.equal(paneHit(plan, ...line(0.8)), -1, 'nel bancone');
  assert.equal(paneHit(plan, ...line(2.6)), -1, 'nel muro sopra');
  assert.equal(paneHit(plan, [x, 1.7, z + 2], [x, 1.7, z + 1]), -1, 'non ci arriva');
  const [a] = await band('vetro', ['a'], ready());
  start([a!], ['armato']);
  at(a!, { x, z: z + 2 });
  pass(0.2);
  only('vetro', 0);
  const shoot = (y: number) => {
    const [from, to] = line(y).map((p) => bankWorld({ x: p[0], y: p[1], z: p[2] })) as [Vec3, Vec3];
    a!.say({ t: 'shot', weapon: 'pistola9', from, to, hits: [] });
  };
  shoot(0.8);
  assert.deepEqual(heist(a!).panes, []);
  shoot(1.7);
  shoot(1.7);
  assert.deepEqual(heist(a!).panes, [2]);
});

test('le cassette sono un bonus: non occupano il borsone e si pagano a parte', async () => {
  for (const gold of [true, false]) {
    const room = `cassette${gold}`;
    const [a] = await band(room, ['a'], ready());
    start([a!], ['scassinatore']);
    at(a!, plan.teca);
    pass(0.2);
    only(room, 0);
    const piles = heist(a!).piles;
    plan.cassette.forEach((s, i) => at(a!, s, { a: 'box', i }, { a: 'box', i }));
    let h = heist(a!);
    assert.equal(h.bonus, 1, 'uno a testa, e una volta sola');
    assert.equal(h.men.a!.bag, 0);
    assert.deepEqual([h.piles, h.drops], [piles, []]);
    if (gold) {
      const inner = run(room) as unknown as { state: HeistState };
      inner.state.open.push('caveau');
      at(a!, plan.piles[0]!, ...Array<HeistAct>(2).fill({ a: 'gold', i: 0 }));
      at(a!, plan.piles[1]!, ...Array<HeistAct>(2).fill({ a: 'gold', i: 1 }));
      h = heist(a!);
      assert.equal(h.men.a!.bag, loadsOf('scassinatore'), 'il borsone si riempie coi lingotti');
    }
    a!.go(HOME);
    pass(4);
    // solo il bonus non basta a chiudere il colpo
    assert.equal(a!.lobby.phase, gold ? 'lobby' : 'night');
    if (!gold) continue;
    assert.equal(a!.lobby.lastNight!.heist!.bonus, 1);
    assert.equal(saved(room).money, (loadsOf('scassinatore') + 1) * LOAD_VALUE);
  }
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
  // senza guardie: qui interessa il resto del giro
  pass(0.1);
  only('liscio', 0);
  at(a!, plan.tessera, { a: 'card' });
  at(a!, doorOf(plan, 'cancello'), { a: 'open', d: 'cancello', how: 'chiave' });
  assert.ok(heist(a!).open.includes('cancello'));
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
  at(a!, plan.note[0]!, { a: 'code' });
  assert.ok(!heist(a!).code, 'un biglietto solo è mezzo codice');
  at(a!, plan.note[1]!, { a: 'code' });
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
  b!.say({ t: 'stow', item: SAMOVAR_ITEM });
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
  const { team, ...result } = a!.lobby.lastNight!.heist!;
  assert.deepEqual(result, {
    won: true,
    loads,
    bonus: 0,
    samovar: true,
    loud: false,
    crew: 2,
  });
  // la scena finale: chi c'era, col ruolo che aveva (il giorno dopo non ce l'ha più)
  assert.deepEqual(
    team!.map((m) => [m.id, m.job, m.out]),
    [
      ['a', 'hacker', undefined],
      ['b', 'forte', undefined],
    ],
  );
  const g = saved('liscio');
  assert.equal(g.money, loads * LOAD_VALUE + SAMOVAR_VALUE);
  assert.deepEqual(g.heist!.done, [], 'i setup vanno rifatti tutti, trapano compreso');
  assert.equal(g.heist!.wins, 1);
  assert.ok(!g.heist!.moto, 'senza la preparazione della moto, Ponchutov non la vende');
});

test('si paga chi torna: in due rimasti di cinque, quello che si prende in due', async () => {
  const names = ['a', 'b', 'c', 'd', 'e'];
  const [a, b, c, d, e] = await band('parte', names, ready({ done: [...HEIST_NEEDS, 'moto'] }));
  const all = [a!, b!, c!, d!, e!];
  live('parte').moto = true;
  start(all, [...HEIST_ROLES]);
  a!.say({ t: 'garage', action: { do: 'light', on: false } });
  pass(0.2);
  assert.equal(
    a!.last('snapshot')!.moto ?? null,
    null,
    'nel colpo la moto della banda resta a casa',
  );
  const { state } = run('parte') as unknown as { state: HeistState };
  assert.equal(
    state.piles.reduce((s, n) => s + n, 0),
    40,
  );
  // tutto l'oro in auto, a furia di viaggi, e tre restano là
  state.inside = true;
  state.piles = state.piles.map(() => 0);
  state.car = 40;
  state.bonus = 5;
  for (const p of [c!, d!, e!]) rooms.get('parte')!.takeOut(p.id, 'banca', true);
  a!.go(HOME);
  b!.go(HOME);
  pass(4);
  assert.equal(a!.lobby.phase, 'lobby');
  const h = a!.lobby.lastNight!.heist!;
  assert.deepEqual([h.loads, h.bonus, h.unpaid], [16, 2, 27]);
  assert.equal(saved('parte').money, 18 * LOAD_VALUE);
  assert.equal(
    saved('parte').heist!.moto,
    true,
    'fatta la moto e riuscito il colpo: adesso si compra',
  );
  // chi torna al completo non perde niente, quanti che siano
  for (let n = 1; n <= 5; n++)
    assert.deepEqual(heistPay(4 * pileLoads(n), n, n), {
      loads: 4 * pileLoads(n),
      bonus: n,
      unpaid: 0,
    });
});

test('più si è, più si porta via: da soli si guadagna meno di tutti', () => {
  const all = (n: number) => 4 * pileLoads(n) * LOAD_VALUE + SAMOVAR_VALUE;
  for (let n = 2; n <= 5; n++) assert.ok(all(n) > all(n - 1) * 1.15, `in ${n}`);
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
    const spots = [b.quadro, b.note[0]!, b.chiavi, doorOf(b, 'strada')].map((s) => bankClear(b, s));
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
  assert.ok(!heist(a!).fallen[two!.k], 'uno in testa nemmeno, da quando reggono il doppio');
  shoot(two!.k, true);
  assert.ok(heist(a!).fallen[two!.k], 'due in testa sì');
  assert.deepEqual(a!.last('shot')!.hits, [{ who: 'banca', k: two!.k, head: true }]);
  a!.say({ t: 'move', pos: from, yaw: 0, carry: null, weapon: 'mitra9', pitch: 9, reload: true });
  pass(0.2);
  const me = a!.last('snapshot')!.players[0]!;
  assert.equal(me.weapon, 'mitra9');
  assert.equal(me.pitch, 1.5);
  assert.equal(me.reload, true);
});

test('le guardie reggono uguale da soli e in quattro', async () => {
  // quanti colpi al busto per stendere una guardia
  const shots = async (names: string[]) => {
    const all = await band(`dura${names.length}`, names, ready());
    start(all);
    const a = all[0]!;
    at(a, plan.trapani.blindata);
    const from = bankWorld(plan.trapani.blindata);
    const shoot = (hits: { who: 'banca'; k: string }[]) =>
      a.say({ t: 'shot', weapon: 'pistola9', from, to: from, hits });
    shoot([]);
    pass(0.1);
    const { k } = a.last('snapshot')!.bank!.find((g) => g.kind === 'giovane')!;
    let n = 0;
    while (!heist(a).fallen[k] && n < 10) {
      shoot([{ who: 'banca', k }]);
      n++;
    }
    return n;
  };
  assert.equal(await shots(['a']), 4);
  assert.equal(await shots(['a', 'b', 'c', 'd']), 4);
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
  // la prima spinta arriva da più lati insieme: un avviso per lato, e uno solo è il primo
  const came = [...a!.all('heistWave'), ...a!.all('heistBreach')];
  assert.equal(came.filter((m) => m.first).length, 1, 'la squadra arriva');
  const ways = came.map((m) => (m.t === 'heistWave' ? m.gate : `buco ${m.i}`));
  assert.ok(new Set(ways).size >= 2, `da più lati: ${ways.join()}`);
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
  assert.deepEqual(
    night.heist!.team!.map((m) => m.out),
    ['morto', 'morto'],
  );
  assert.deepEqual(saved('rumore').heist!.done, []);
});

test('entrando non c’è nessuno ad aspettarvi, e chi sta un attimo sulla porta non viene chiamato', () => {
  let caught = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const b = bankPlan(seed);
    const door = bankClear(b, doorOf(b, 'strada'));
    const people = [
      { id: 'a', pos: bankWorld(door) as [number, number, number], crouch: false, out: false },
    ];
    const r = new HeistRun(
      {
        people: () => people,
        broadcast() {},
        dead() {},
        police() {},
        car: () => [0, 0, 0],
        escort() {},
        trunk: () => false,
        sunk() {},
      },
      { ...freshPrep(seed), done: [...HEIST_NEEDS] },
      { a: HEIST_ROLES[0]! },
      false,
    );
    const t0 = Date.now();
    for (let t = 50; t <= 3000; t += 50) r.tick(t0 + t);
    if (r.net.some((g) => g.mode === 'chiama')) caught++;
  }
  assert.ok(caught <= 1, `beccati ${caught} su 60`);
});

test('le telecamere fotografate restano segnate finché sono accese', () => {
  const h = freshHeist({ ...freshPrep(SEED), photos: ['telecamere'] }, false);
  assert.equal(heistCams(h).length, plan.telecamere.length);
  assert.equal(heistCams({ ...h, camsBroken: [0] }).length, plan.telecamere.length - 1);
  assert.equal(heistCams({ ...h, camsOff: true }).length, 0);
  assert.equal(heistCams({ ...h, photos: [] }).length, 0);
});

test('in silenzio: correndo ti sentono, accovacciati no, col fischio vengono', async () => {
  const [a] = await band('passi', ['a'], ready());
  start([a!]);
  const guards = () => a!.last('snapshot')!.bank!;
  const back = (k: string, far: number) => {
    const g = guards().find((q) => q.k === k)!;
    return { x: g.x + Math.sin(g.yaw) * far, z: g.z + Math.cos(g.yaw) * far };
  };
  // alle spalle della prima guardia che ha posto dietro
  at(a!, doorOf(plan, 'strada'));
  pass(0.2);
  const k = guards()[0]!.k;
  const step = (len: number, crouch: boolean) => {
    for (let i = 0; i < 16; i++) {
      const p = back(k, 1.6 + (i % 2) * len);
      a!.go(bankWorld(p), crouch);
      pass(0.1);
      if (guards().find((g) => g.k === k)!.mode === 'controlla') return true;
    }
    return false;
  };
  assert.equal(step(0.14, true), false, 'accovacciati non ti sente');
  // avanti e indietro alle sue spalle, a cinque metri e mezzo al secondo
  let heard = false;
  for (let i = 0; i < 24 && !heard; i++) {
    a!.go(bankWorld(back(k, 1.5 + Math.abs(((i * 0.55) % 6) - 3))));
    pass(0.1);
    heard = guards().some((g) => g.mode === 'controlla');
  }
  assert.ok(heard, 'correndo ti sente');
  const [b] = await band('fischio', ['a'], ready());
  start([b!]);
  // a pochi passi da una che gira
  const by = run('fischio').guards.find((g) => !g.post)!;
  at(b!, { x: by.x + Math.sin(by.yaw) * 3, z: by.z + Math.cos(by.yaw) * 3 }, { a: 'whistle' });
  pass(0.2);
  assert.ok(
    b!.last('snapshot')!.bank!.some((g) => g.mode === 'controlla'),
    'il fischio ne chiama una',
  );
  assert.ok(b!.last('heistWhistle'));
});

test('un corpo lasciato in giro: chi lo trova va a vedere, poi chiama', async () => {
  const [a] = await band('corpo', ['a'], ready({ done: [...HEIST_NEEDS, 'silenziatori'] }));
  start([a!]);
  // chiuso nel caveau: da lì non lo vede nessuno
  at(a!, plan.teca);
  pass(0.2);
  const from = bankWorld(plan.teca);
  // una guardia ferma in una stanza dove passa anche un'altra
  const men = run('corpo').guards;
  const shared = men.find((g) => {
    const id = roomAt(plan, g.x, g.z)?.id;
    return !g.post && !!id && men.some((o) => o !== g && !o.post && o.loop.includes(id));
  });
  assert.ok(shared);
  const { k } = shared;
  a!.say({
    t: 'shot',
    weapon: 'pistola9',
    from,
    to: from,
    hits: [{ who: 'banca', k }],
    quiet: true,
  });
  assert.ok(heist(a!).fallen[k]);
  // qualcuno ha già risposto al suo cercapersone: qui conta solo chi trova il corpo
  const st = (run('corpo') as unknown as { state: HeistState }).state;
  st.pagers = {};
  // (e non una telecamera)
  st.camsOff = true;
  let looked = false;
  assert.ok(
    until(() => {
      looked ||= a!.last('snapshot')!.bank!.some((g) => g.mode === 'controlla');
      return !!a!.last('heist')!.heist.loud;
    }, 600),
  );
  assert.ok(looked, 'prima va a vedere');
  assert.notEqual(heist(a!).why, 'centrale');
});

test('il corpo rotolato vale dov’è finito, ma non dall’altra parte della banca', async () => {
  const [a] = await band('rotola', ['a'], ready({ done: [...HEIST_NEEDS, 'sacchi'] }));
  start([a!]);
  only('rotola', 0);
  const r = run('rotola') as unknown as { state: HeistState };
  const spot = bankWorld(plan.teca);
  r.state.fallen.g9 = { at: spot, yaw: 0 };
  at(a!, plan.teca);
  const near: [number, number, number] = [spot[0] + 1.5, spot[1], spot[2]];
  r.state.pagers.g9 = Date.now() + 5000;
  a!.say({ t: 'heist', act: { a: 'pager', k: 'g9', at: near } });
  assert.deepEqual(r.state.fallen.g9.at, near);
  a!.say({
    t: 'heist',
    act: { a: 'sack', k: 'g9', at: [spot[0] - 9, spot[1], spot[2]] },
  });
  assert.ok(r.state.fallen.g9.sack);
  assert.deepEqual(r.state.fallen.g9.at, near);
});

test('presa da dietro sta ferma; se la lasci andare chiama', async () => {
  const [a] = await band('presa', ['a'], ready());
  start([a!]);
  at(a!, doorOf(plan, 'strada'));
  pass(0.2);
  const one = () => a!.last('snapshot')!.bank![0]!;
  const g = one();
  const p = { x: g.x + Math.sin(g.yaw) * 1, z: g.z + Math.cos(g.yaw) * 1 };
  a!.go(bankWorld(p), true);
  for (let i = 0; i < 6; i++) {
    a!.say({ t: 'heist', act: { a: 'hold', k: g.k } });
    pass(0.3);
    assert.equal(one().mode, 'preso');
  }
  pass(1);
  assert.equal(one().mode, 'chiama');
  assert.ok(until(() => !!a!.last('heist')?.heist.loud, 5));
});

test('puntate non si arrendono: chi vede l’arma chiama, di spalle no', async () => {
  const [a] = await band('arma', ['a'], ready());
  start([a!]);
  at(a!, plan.trapani.blindata);
  pass(0.1);
  const g = only('arma', 1).guards[0]!;
  const me = bankClear(plan, plan.trapani.blindata);
  const see = (yaw: number) => {
    Object.assign(g, { x: me.x + 2, z: me.z, yaw, path: [], mode: 'giro', wait: Infinity });
    a!.go(bankWorld(me), true);
    a!.say({ t: 'heist', act: { a: 'aim', k: g.k } });
    return (g as unknown as { mode: string }).mode;
  };
  // chi guarda verso +x dà le spalle a chi sta a -x
  assert.equal(see(-Math.PI / 2), 'giro', 'di spalle non se ne accorge');
  assert.equal(see(Math.PI / 2), 'chiama');
  assert.ok(until(() => !!a!.last('heist')?.heist.loud, 5));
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
