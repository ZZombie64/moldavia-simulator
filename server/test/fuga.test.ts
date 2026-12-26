// La fuga dalla banca con l'allarme (server/src/fuga.ts): ogni fase, da soli e in quattro, e i casi che bloccherebbero.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  BANK_OUT,
  BASE_ZONE,
  BRIDGE_HEAD,
  CHASE_POINTS,
  ESCAPE_PLANS,
  HEAVY_BLOCK,
  MOTO_HOME,
  MOTO_LOADS,
  HEIST_NEEDS,
  heistNeeds,
  HEIST_ROLES,
  JOB_DROP,
  NAVI_SHORE_X,
  PLATES_HURT,
  SHAKE,
  SPARE_SPOTS,
  STREET_CARS,
  bankPlan,
  bankWorld,
  escapePlan,
  freshPrep,
  heistMission,
  holdMs,
  onSpot,
  spikeV,
  streetMen,
  type ChasePhase,
  type HeistExtras,
  type NpcState,
  type Vec3,
} from '@game/shared';
import { rooms } from '../src/game.js';
import type { Escape } from '../src/fuga.js';
import { roadNet } from '../../client/src/world/city/plan.js';
import { naviRoads } from '../../client/src/world/navi/layout.js';
import { Player, band, closeAll, pass, until } from './banco.js';

afterEach(closeAll);

const SEED = 7;
const HOME: Vec3 = [(BASE_ZONE.x0 + BASE_ZONE.x1) / 2, 0, (BASE_ZONE.z0 + BASE_ZONE.z1) / 2];
const OUT: Vec3 = [BANK_OUT.strada.x, 0, BANK_OUT.strada.z + 2];
const HERE: Vec3 = [80, 0, -28];
const plan = bankPlan(SEED);

interface Inner {
  car: { pos: Vec3; vel: Vec3; seats: (string | null)[]; trunk?: boolean };
  garage: { state: { open: boolean } };
  heist: { escape: Escape; alarm(why: string): void; guards: unknown[]; queue: unknown[] };
}
const inner = (room: string) => rooms.get(room) as unknown as Inner;
const chase = (p: Player) => p.last('heist')!.heist.chase!;
const phase = (p: Player, want: ChasePhase, max: number) =>
  assert.ok(
    until(() => p.last('heist')?.heist.chase?.phase === want, max),
    `mai arrivati a «${want}»: ${p.last('heist')?.heist.chase?.phase}`,
  );

/** la banda in banca, l'allarme suonato e l'oro già nel baule; l'auto davanti */
async function loud(room: string, n: number, gold = 6, extras?: HeistExtras) {
  const all = await band(room, ['a', 'b', 'c', 'd', 'e'].slice(0, n), {
    earned: 1e6,
    heist: { ...freshPrep(SEED), done: [...heistNeeds(n)], extras },
  });
  all.forEach((p, i) => p.say({ t: 'heist', act: { a: 'role', role: HEIST_ROLES[i]! } }));
  all[0]!.say({ t: 'heist', act: { a: 'start' } });
  all.forEach((p) => p.go(bankWorld(plan.teca)));
  pass(0.2);
  const r = inner(room);
  r.car.pos = [BANK_OUT.strada.x - 6, 0.6, -61];
  r.heist.alarm('sparo');
  // dentro comanda l'assalto (assalto.test.ts): qui si guarda solo la strada
  r.heist.guards = [];
  all[0]!.last('heist')!;
  (rooms.get(room) as unknown as { heist: { state: { car: number } } }).heist.state.car = gold;
  pass(0.2);
  return { all, a: all[0]!, r };
}
/** tutti in auto: chi guida è il primo; poi l'auto va dove si dice */
function board(all: Player[], r: Inner) {
  all.forEach((p, i) => {
    p.go([r.car.pos[0], 0, r.car.pos[2] + 1.5]);
    p.say({ t: 'seat', seat: i });
  });
  pass(0.1);
  assert.equal(r.car.seats.filter(Boolean).length, all.length);
}
function drive(all: Player[], to: { x: number; z: number }, v: [number, number] = [0, 0]) {
  all[0]!.say({
    t: 'car',
    pos: [to.x, 0.6, to.z],
    rot: [0, 0, 0, 1],
    vel: [v[0], 0, v[1]],
    throttle: 1,
    steer: 0,
    horn: false,
  });
  all.forEach((p) => p.go([to.x, 0.6, to.z]));
  pass(0.1);
}
const cop = (prey: string, pos: Vec3, more: Partial<NpcState> = {}): NpcState => ({
  id: 'm0~b',
  pos,
  yaw: 0,
  mode: 'chase',
  seat: 1,
  prey,
  ...more,
});

for (const n of [1, 4])
  test(`tutta la fuga, in ${n}`, async () => {
    const { all, a, r } = await loud(`fuga${n}`, n);
    assert.equal(a.last('heist')!.heist.chase, undefined, 'dentro non è ancora cominciata');
    all.forEach((p) => p.go(OUT));
    phase(a, 'piazza', 1);
    const c = chase(a);
    assert.equal(Object.keys(c.men).length, streetMen(n));
    for (const i of c.cars)
      assert.ok(Math.hypot(STREET_CARS[i]!.x - r.car.pos[0], STREET_CARS[i]!.z - r.car.pos[2]) > 5);
    // sparano, e fa male solo se chi è mirato dice che è arrivato
    const shots = () => a.all('heistShot').filter((m) => m.k.startsWith('via'));
    assert.ok(
      until(() => shots().some((m) => m.hit), 30),
      'nessuno spara',
    );
    const hp = a.last('heist')!.heist.men;
    assert.ok(
      Object.values(hp).every((m) => m.hp >= 100),
      'al riparo non ci si fa niente',
    );
    const hit = () => {
      const m = shots().at(-1)!;
      if (m.hit) all.find((p) => p.id === m.target)!.say({ t: 'resShot', apt: m.k, hit: true });
      return Object.values(a.last('heist')!.heist.men).some((q) => q.hp < 100);
    };
    assert.ok(until(hit, 30), 'colpiti e niente');
    // e si possono stendere
    for (const k of Object.keys(c.men))
      for (let i = 0; i < 8; i++)
        a.say({
          t: 'shot',
          weapon: 'pistola9',
          from: [OUT[0], 1.6, OUT[2]],
          to: [420, 1, -53],
          hits: [{ who: 'cop', id: k }],
        });
    pass(0.2);
    assert.ok(Object.values(chase(a).men).every((m) => m.hp === 0));
    board(all, r);
    // la caccia: il ponte è chiuso, arriva una volante, i punti accorciano
    drive(all, { x: 360, z: -58 }, [-12, 0]);
    phase(a, 'caccia', 1);
    assert.ok(a.last('call'), 'nessuna volante');
    assert.equal(a.last('heist')!.heist.bridge, 0, 'il ponte aspetta che il blocco si apra');
    const opens = chase(a).opens;
    drive(all, CHASE_POINTS[3]!, [12, 0]);
    pass(0.2);
    assert.deepEqual(chase(a).points, [3]);
    assert.equal(chase(a).opens, opens - 20000);
    for (const p of CHASE_POINTS.slice(0, 3)) drive(all, p, [10, 0]);
    pass(0.2);
    assert.equal(chase(a).points.length, 4);
    phase(a, 'ponte', holdMs(n) / 1000 - 75);
    // si alza solo quando si è vicini
    pass(1);
    assert.equal(a.last('heist')!.heist.bridge, 0);
    drive(all, { x: 340, z: -58 }, [-14, 0]);
    pass(0.2);
    assert.ok(a.last('heist')!.heist.bridge > 0);
    // di là: garage chiuso finché vi vedono
    drive(all, { x: 150, z: -52 }, [-14, 0]);
    phase(a, 'quartiere', 1);
    assert.equal(r.garage.state.open, false);
    drive(all, { x: JOB_DROP.x, z: JOB_DROP.z });
    all.forEach((p) => (p.say({ t: 'seat', seat: null }), p.go(HOME)));
    for (let i = 0; i < 35; i++) {
      a.say({ t: 'npcs', npcs: [cop('a', [-80, 0, 40])] });
      a.say({ t: 'garage', action: { do: 'shutter', open: true } });
      pass(1);
    }
    assert.equal(chase(a).phase, 'quartiere');
    assert.equal(r.garage.state.open, false, 'la saracinesca non si apre');
    assert.equal(a.lobby.phase, 'night', 'con le volanti addosso non si vince');
    a.say({ t: 'npcs', npcs: [cop('a', [-80, 0, 40], { lost: true })] });
    phase(a, 'seminati', SHAKE.lost / 1000 + 2);
    assert.equal(r.garage.state.open, true);
    assert.ok(
      until(() => a.lobby.phase === 'lobby', 5),
      'colpo riuscito',
    );
    assert.ok(a.lobby.lastNight!.heist!.won);
  });

test('in cinque: quattro in auto, il quinto resta indietro e il garage si apre lo stesso', async () => {
  const { all, a, r } = await loud('cinque', 5);
  all.forEach((p) => p.go(OUT));
  phase(a, 'piazza', 1);
  board(all.slice(0, 4), r);
  drive(all.slice(0, 4), { x: 360, z: -58 }, [-12, 0]);
  phase(a, 'caccia', 1);
  phase(a, 'ponte', holdMs(5) / 1000 + 1);
  drive(all.slice(0, 4), { x: 150, z: -52 }, [-14, 0]);
  phase(a, 'quartiere', 1);
  // il quinto è ancora a Navi
  phase(a, 'seminati', SHAKE.max / 1000 + 2);
  assert.equal(r.garage.state.open, true);
});

test('la moto del quinto: carica, apre i blocchi, buca e porta l’oro a casa', async () => {
  const { all, a, r } = await loud('moto', 5, 4);
  const e = all[4]!;
  const state = () => a.last('heist')!.heist;
  const at = (x: number, z: number, speed = 0) => {
    e.go([x, 0, z]);
    e.say({ t: 'sidecar', pos: [x, 0, z], yaw: 0, speed, throttle: 0, steer: 0 });
    pass(0.1);
  };
  const men = (
    rooms.get('moto') as unknown as { heist: { state: { men: Record<string, { bag: number }> } } }
  ).heist.state.men;
  assert.equal(state().moto, 0, 'in cinque c’è');
  // in sella, fuori dal garage
  e.go(MOTO_HOME.pos);
  e.say({ t: 'sidecarRide', on: true });
  pass(0.1);
  assert.equal(a.last('snapshot')!.sidecar!.rider, 'e');
  at(OUT[0], OUT[2]);
  // da lontano non si carica; da vicino sì, e solo quello che ci sta
  men.e!.bag = 3;
  e.go([OUT[0] + 9, 0, OUT[2]]);
  e.say({ t: 'heist', act: { a: 'load', on: 'moto' } });
  pass(0.1);
  assert.equal(state().moto, 0);
  at(OUT[0], OUT[2]);
  e.say({ t: 'heist', act: { a: 'load', on: 'moto' } });
  men.e!.bag = MOTO_LOADS;
  e.say({ t: 'heist', act: { a: 'load', on: 'moto' } });
  pass(0.1);
  assert.equal(state().moto, MOTO_LOADS);
  assert.equal(men.e!.bag, 3, 'il resto rimane addosso');
  men.e!.bag = 0;
  // la caccia: passa un blocco leggero e poi una striscia
  all.forEach((p) => p.go(OUT));
  phase(a, 'piazza', 1);
  board(all.slice(0, 4), r);
  drive(all.slice(0, 4), { x: 360, z: -58 }, [-12, 0]);
  phase(a, 'caccia', 1);
  const p = escapePlan(SEED);
  const car = chase(a).car;
  if (p.lights[0]) {
    at(p.lights[0].x, p.lights[0].z, 14);
    assert.ok(chase(a).broken.includes(0));
  }
  const k = p.spikes[0]!;
  for (let v = -k.w / 2; v <= k.w / 2 && !state().motoFlat; v += 0.5)
    for (const [dx, dz] of [
      [v, 0],
      [0, v],
    ] as const)
      at(k.x + dx, k.z + dz, 10);
  assert.ok(state().motoFlat, 'gomma a terra');
  assert.equal(chase(a).car, car, 'l’auto non c’entra');
  assert.ok(!chase(a).flat);
  // a casa in quattro: finché il quinto è in giro con l’oro non è finita
  phase(a, 'ponte', holdMs(5) / 1000 + 1);
  drive(all.slice(0, 4), { x: 150, z: -52 }, [-14, 0]);
  phase(a, 'seminati', (SHAKE.max + SHAKE.min) / 1000 + 3);
  drive(all.slice(0, 4), JOB_DROP);
  all.slice(0, 4).forEach((q) => (q.say({ t: 'seat', seat: null }), q.go(HOME)));
  e.say({ t: 'sidecarRide', on: false });
  e.go(HOME);
  pass(4);
  assert.equal(a.lobby.phase, 'night', 'la moto è ancora a Navi');
  // la va a prendere e la porta davanti al garage
  e.go([k.x, 0, k.z]);
  const left = a.last('snapshot')!.sidecar!.pos!;
  e.go(left);
  e.say({ t: 'sidecarRide', on: true });
  pass(0.1);
  at(JOB_DROP.x + 4, JOB_DROP.z);
  e.say({ t: 'sidecarRide', on: false });
  e.go(HOME);
  assert.ok(
    until(() => a.lobby.phase !== 'night', 5),
    'finita',
  );
  assert.equal(a.lobby.lastNight!.heist!.loads, 4 + MOTO_LOADS);
});

test('chi guidava la moto è fuori gioco: gli altri finiscono lo stesso, senza quell’oro', async () => {
  const { all, a, r } = await loud('moto-persa', 5, 4);
  const e = all[4]!;
  e.go(MOTO_HOME.pos);
  e.say({ t: 'sidecarRide', on: true });
  e.say({ t: 'sidecar', pos: [360, 0, -58], yaw: 0, speed: 0, throttle: 0, steer: 0 });
  (rooms.get('moto-persa') as unknown as { heist: { state: { moto: number } } }).heist.state.moto =
    5;
  (
    rooms.get('moto-persa') as unknown as { takeOut(id: string, how: string, dead: boolean): void }
  ).takeOut('e', 'banca', true);
  pass(0.1);
  assert.equal(a.last('snapshot')!.sidecar!.rider, null);
  const four = all.slice(0, 4);
  four.forEach((p) => p.go(OUT));
  phase(a, 'piazza', 1);
  board(four, r);
  drive(four, { x: 150, z: -52 }, [-14, 0]);
  phase(a, 'seminati', (SHAKE.max + SHAKE.min) / 1000 + 3);
  drive(four, JOB_DROP);
  four.forEach((p) => (p.say({ t: 'seat', seat: null }), p.go(HOME)));
  assert.ok(
    until(() => a.lobby.phase !== 'night', 5),
    'finita',
  );
  assert.equal(a.lobby.lastNight!.heist!.loads, 4);
});

test('il quartiere finisce anche se non vi mollano mai, o se la milizia non arriva', async () => {
  const { all, a } = await loud('molla', 1);
  all[0]!.go(OUT);
  phase(a, 'piazza', 1);
  a.go(HERE);
  phase(a, 'quartiere', 1);
  for (let i = 0; i * 1000 < SHAKE.max; i++) {
    a.say({ t: 'npcs', npcs: [cop('a', HERE)] });
    pass(1);
  }
  phase(a, 'seminati', 2);
  const b = await loud('nessuno', 1);
  b.a.go(OUT);
  pass(0.2);
  b.a.go(HERE);
  phase(b.a, 'quartiere', 1);
  phase(b.a, 'seminati', SHAKE.min / 1000 + 1);
});

test('a piedi, senza auto né volanti: il blocco si apre lo stesso', async () => {
  const { a } = await loud('piedi', 1);
  a.go(OUT);
  phase(a, 'piazza', 1);
  a.go([350, 0, -30]);
  phase(a, 'caccia', 1);
  phase(a, 'ponte', holdMs(1) / 1000 + 1);
  // anche restando lontani il ponte parte, e dalla garitta si riabbassa per davvero
  assert.ok(until(() => a.last('heist')!.heist.bridge > 0, 31));
  a.say({ t: 'heist', act: { a: 'bridge' } });
  pass(1);
  assert.equal(a.last('heist')!.heist.bridge, 0);
  pass(40);
  assert.equal(a.last('heist')!.heist.bridge, 0, 'non si rialza');
});

test('uno resta dentro senza bottino fuori: la piazza aspetta; poi si riparte', async () => {
  const { all, a, r } = await loud('dentro', 4, 0);
  all[1]!.go([350, 0, -58]);
  pass(2);
  assert.equal(chase(a).phase, 'piazza', 'chi va a curiosare non fa partire la caccia');
  (rooms.get('dentro') as unknown as { heist: { state: { car: number } } }).heist.state.car = 3;
  phase(a, 'caccia', 1);
  // uno va di là a nuoto, gli altri no: non è ancora il quartiere
  all[1]!.go(HERE);
  pass(2);
  assert.equal(chase(a).phase, 'caccia');
  assert.ok(r.garage.state.open);
  for (const p of all) p.go(HERE);
  phase(a, 'quartiere', 1);
});

test('l’auto distrutta: il bottino a terra, quella di riserva, e non si resta mai a piedi per sempre', async () => {
  const { all, a, r } = await loud('rottame', 4);
  all.forEach((p) => p.go(OUT));
  phase(a, 'piazza', 1);
  board(all, r);
  drive(all, { x: 360, z: -58 }, [-12, 0]);
  phase(a, 'caccia', 1);
  // un muro dopo l'altro
  for (let i = 0; i < 40 && chase(a).car > 0; i++) {
    drive(all, { x: 410, z: 20 }, i % 2 ? [0, 0] : [15, 0]);
    const now = chase(a).car;
    drive(all, { x: 410, z: 20 }, i % 2 ? [15, 0] : [0, 0]);
    assert.equal(chase(a).car, now, 'il rimbalzo non conta');
    drive(all, { x: 410, z: 20 }, i % 2 ? [0, 0] : [15, 0]);
    pass(1.3);
  }
  assert.equal(chase(a).car, 0);
  pass(3);
  assert.equal(r.car.seats.filter(Boolean).length, 0, 'giù tutti');
  a.say({ t: 'seat', seat: 0 });
  pass(0.1);
  assert.equal(r.car.seats[0], null, 'su quella non si risale');
  const h = a.last('heist')!.heist;
  assert.equal(h.car, 0);
  const gold = h.drops.find((d) => d.n === 6)!;
  assert.ok(Math.hypot(gold.pos[0] - 410, gold.pos[2] - 20) < 3);
  const goals = heistMission(h, {
    inside: false,
    base: HOME,
    across: false,
    car: r.car.pos,
    carHome: false,
  }).goals.map((g) => g.id);
  assert.ok(goals.includes('riserva') && goals.includes('riva'));
  const spot = SPARE_SPOTS[h.chase!.spare!]!;
  assert.ok(spot.x > NAVI_SHORE_X, 'dalla stessa parte del lago');
  all[1]!.go([spot.x + 1, 0, spot.z]);
  pass(0.2);
  assert.ok(chase(a).old && chase(a).wreck);
  assert.ok(Math.hypot(r.car.pos[0] - spot.x, r.car.pos[2] - spot.z) < 0.1);
  // il bottino si raccoglie e si ricarica
  a.go([gold.pos[0], 0, gold.pos[2]]);
  a.say({ t: 'heist', act: { a: 'drop', i: h.drops.indexOf(gold) } });
  pass(0.2);
  assert.ok(a.last('heist')!.heist.men['a']!.bag > 0);
  // la vecchia non muore mai del tutto
  board(all, r);
  for (let i = 0; i < 40; i++) drive(all, { x: 410, z: 20 }, i % 2 ? [0, 0] : [15, 0]);
  assert.ok(chase(a).car > 0);
});

test('le lamiere di Ponchutov: la stessa botta fa un quarto di danni in meno', async () => {
  const hit: number[] = [];
  for (const lamiere of [false, true]) {
    const { all, a, r } = await loud(
      `lamiere-${lamiere}`,
      1,
      6,
      lamiere ? { lamiere: 1 } : undefined,
    );
    a.go(OUT);
    phase(a, 'piazza', 1);
    board(all, r);
    drive(all, { x: 360, z: -58 }, [-12, 0]);
    phase(a, 'caccia', 1);
    pass(1.3);
    const before = chase(a).car;
    drive(all, { x: 410, z: 20 }, [0, 0]);
    hit.push(before - chase(a).car);
  }
  assert.ok(hit[0]! > 0);
  assert.ok(Math.abs(hit[1]! / hit[0]! - PLATES_HURT) < 0.02, `danni: ${hit}`);
});

test('l’auto in fondo al lago: ce n’è una di riserva dalla parte dove siete', async () => {
  const { a, r } = await loud('lago', 1);
  a.go(OUT);
  phase(a, 'piazza', 1);
  r.car.pos = [240, -2.4, -58];
  a.go(HERE);
  phase(a, 'quartiere', 1);
  pass(6);
  const { spare } = chase(a);
  assert.ok(spare !== undefined && SPARE_SPOTS[spare]!.x < NAVI_SHORE_X);
});

test('la riserva pagata prima è come nuova', async () => {
  for (const good of [false, true]) {
    const { a, r } = await loud(`buona-${good}`, 1, 6, good ? { riserva: 1 } : undefined);
    a.go(OUT);
    phase(a, 'piazza', 1);
    r.car.pos = [240, -2.4, -58];
    a.go(HERE);
    pass(6);
    const spot = SPARE_SPOTS[chase(a).spare!]!;
    a.go([spot.x + 1, 0, spot.z]);
    pass(0.3);
    assert.ok(chase(a).old);
    assert.deepEqual([!!chase(a).fine, chase(a).car], good ? [true, 1] : [false, 0.7]);
  }
});

test('blocchi leggeri e strisce: si sfondano, si bucano, si scansano', async () => {
  const { all, a, r } = await loud('blocchi', 1);
  a.go(OUT);
  phase(a, 'piazza', 1);
  board(all, r);
  drive(all, { x: 360, z: -40 }, [-3, 0]);
  phase(a, 'caccia', 1);
  const p = escapePlan(SEED);
  const l = p.lights[0]!;
  drive(all, l, [2, 0]);
  assert.deepEqual(chase(a).broken, [], 'piano non si passa');
  drive(all, l, [5.8, 0]);
  pass(0.2);
  assert.deepEqual(chase(a).broken, [0]);
  const s = p.spikes[0]!;
  const v = spikeV(s);
  const at = (w: number) => (s.along === 'x' ? { x: s.x, z: s.z + w } : { x: s.x + w, z: s.z });
  drive(all, at(-v.at * 1.2), [5, 0]);
  pass(0.2);
  assert.ok(!chase(a).flat, 'dall’altra parte si passa');
  drive(all, at(v.at), [5, 0]);
  pass(0.2);
  assert.ok(chase(a).flat);
});

test('il salto di fase per provare: solo coi nomi finti', async () => {
  const { a } = await loud('salta', 1);
  a.go(OUT);
  for (const to of ['ponte', 'caccia', 'quartiere', 'seminati', 'piazza'] as ChasePhase[]) {
    a.say({ t: 'resShot', apt: `salta:${to}`, hit: true });
    pass(0.2);
    if (to !== 'quartiere' && to !== 'seminati') assert.equal(chase(a).phase, to);
  }
  process.env.ALLOW_MOCK_AUTH = 'false';
  a.say({ t: 'resShot', apt: 'salta:ponte', hit: true });
  pass(0.2);
  process.env.ALLOW_MOCK_AUTH = 'true';
  assert.equal(chase(a).phase, 'piazza');
});

test('in silenzio non cambia niente', async () => {
  const [a] = await band('zitti', ['a'], {
    earned: 1e6,
    heist: { ...freshPrep(SEED), done: [...HEIST_NEEDS] },
  });
  a!.say({ t: 'heist', act: { a: 'role', role: 'autista' } });
  a!.say({ t: 'heist', act: { a: 'start' } });
  a!.go(OUT);
  pass(5);
  a!.go([330, 0, -58]);
  pass(5);
  a!.go(HERE);
  pass(5);
  const h = a!.last('heist')?.heist;
  assert.ok(!h?.chase && !h?.bridge);
  assert.equal(a!.last('call'), undefined);
  assert.ok(inner('zitti').garage.state.open);
});

/** le strade di Navi a passi di 2 m: da dove si arriva dove senza passare dai posti chiusi */
function reach(shut: { x: number; z: number; r: number }[], from: { x: number; z: number }) {
  const nodes: { x: number; z: number; road: number }[] = [];
  naviRoads.lines.forEach((l, road) => {
    for (let s = 0; s <= l.len; s += 2) nodes.push({ ...l.at(s), road });
  });
  const free = nodes.filter((n) => shut.every((b) => Math.hypot(n.x - b.x, n.z - b.z) > b.r));
  const near = (p: { x: number; z: number }) =>
    free.reduce((a, b) =>
      Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b,
    );
  const seen = new Set([near(from)]);
  for (const a of seen)
    for (const b of free) if (!seen.has(b) && Math.hypot(a.x - b.x, a.z - b.z) < 2.9) seen.add(b);
  return (p: { x: number; z: number }) => {
    const n = near(p);
    return Math.hypot(n.x - p.x, n.z - p.z) < 6 && seen.has(n);
  };
}
test('le strade: anche senza sfondare niente si arriva dappertutto, e il blocco chiude solo il ponte', () => {
  const start = { x: 428, z: -58 };
  const heavy = { ...HEAVY_BLOCK, r: 4 };
  for (const [i, p] of ESCAPE_PLANS.entries()) {
    const go = reach([heavy, ...p.lights.map((l) => ({ ...l, r: 4 }))], start);
    for (const q of [...CHASE_POINTS, { x: 316, z: -58 }, ...SPARE_SPOTS.slice(0, 3)])
      assert.ok(go(q), `pianta ${i}: chiuso ${q.x},${q.z}`);
    assert.ok(!go(BRIDGE_HEAD), 'il ponte invece è chiuso');
    // blocchi e strisce stanno sulla strada, larghi com'è lei
    for (const s of [...p.lights, ...p.spikes]) {
      const n = naviRoads.nearest(s.x, s.z);
      assert.ok(n.d < 0.5 && naviRoads.roads[n.road]!.w === s.w, `pianta ${i}: ${s.x},${s.z}`);
      const ahead = naviRoads.lines[n.road]!.at(n.s + 1);
      assert.ok(Math.abs(onSpot(s, ahead.x, ahead.z).u) > 0.9, 'girato giusto');
    }
  }
  for (const s of SPARE_SPOTS) {
    const net = s.x > NAVI_SHORE_X ? naviRoads : roadNet;
    const n = net.nearest(s.x, s.z);
    assert.ok(n.d < net.roads[n.road]!.w / 2 + 2, `riserva fuori strada: ${s.x},${s.z}`);
  }
});
