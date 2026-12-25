// Chi insegue in macchina (client/src/npc/pursuit.ts), sulle strade vere e senza grafica: una preda che scappa per la
// città, e quante volanti le stanno dietro.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { BACKUP, ROLES, mulberry32, type NpcState, type Vec3 } from '@game/shared';
import { band, closeAll, pass } from './banco.js';
import {
  chase,
  createDriver,
  drive,
  guesses,
  plan,
  spread,
  track,
  type Ground,
  type Prey,
  type Spot,
} from '../../client/src/npc/pursuit.js';
import { roadNet } from '../../client/src/world/city/plan.js';
import { naviRoads } from '../../client/src/world/navi/layout.js';
import type { RoadNet } from '../../client/src/world/city/roads.js';

afterEach(closeAll);

/** la città fatta solo di strade: fuori dal marciapiede è tutto muro */
function streets(net: RoadNet): Ground {
  const memo = new Map<string, boolean>();
  const open = (x: number, z: number) => {
    const [i, j] = [Math.round(x), Math.round(z)];
    const k = `${i},${j}`;
    let v = memo.get(k);
    if (v === undefined) memo.set(k, (v = net.fromEdge(i, j, 30) < 1.2));
    return v;
  };
  const clear = (a: Spot, b: Spot) => {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1);
    for (let k = 1; k <= n; k++)
      if (!open(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false;
    return true;
  };
  const C = 3;
  const path = (a: Spot, b: Spot): Spot[] => {
    if (clear(a, b)) return [b];
    const id = (i: number, j: number) => i * 4096 + j;
    const [ai, aj, bi, bj] = [a.x, a.z, b.x, b.z].map((v) => Math.round(v / C) + 1024) as [
      number,
      number,
      number,
      number,
    ];
    const from = new Map<number, number>([[id(ai, aj), -1]]);
    let edge = [id(ai, aj)];
    const goal = id(bi, bj);
    // in ampiezza basta: le strade sono larghe due celle
    while (edge.length && !from.has(goal)) {
      const next: number[] = [];
      for (const k of edge) {
        const [i, j] = [Math.floor(k / 4096), k % 4096];
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ] as const) {
          const q = id(i + dx, j + dz);
          if (from.has(q) || (q !== goal && !open((i + dx - 1024) * C, (j + dz - 1024) * C)))
            continue;
          from.set(q, k);
          next.push(q);
        }
      }
      edge = next;
    }
    if (!from.has(goal)) return [b];
    const cells: Spot[] = [];
    for (let k = goal; k >= 0; k = from.get(k)!)
      cells.unshift({ x: (Math.floor(k / 4096) - 1024) * C, z: ((k % 4096) - 1024) * C });
    cells[cells.length - 1] = b;
    const out: Spot[] = [];
    let cur = a;
    for (let k = 0; k < cells.length;) {
      let far = k;
      for (let j = cells.length - 1; j > k; j--) if (clear(cur, cells[j]!)) ((far = j), (j = 0));
      out.push((cur = cells[far]!));
      k = far + 1;
    }
    return out;
  };
  return { clear, path };
}

/** chi scappa: tira a `fast` sui dritti, rallenta in curva, e agli incroci sceglie a caso */
function runner(net: RoadNet, start: Spot, seed: number, fast: number) {
  const rnd = mulberry32(seed);
  let road = net.nearest(start.x, start.z);
  let s = road.s;
  let i = road.road;
  let way: 1 | -1 = rnd() < 0.5 ? 1 : -1;
  let v = 8;
  let last = -1;
  const p: Prey = { x: start.x, z: start.z, vx: 0, vz: 0, lost: 0, trail: [] };
  return {
    p,
    step(dt: number) {
      const line = net.lines[i]!;
      const a = line.at(s);
      const b = line.at(Math.max(0, Math.min(line.len, s + way * 14)));
      const bend = 1 - (a.dx * b.dx + a.dz * b.dz);
      v += Math.max(-12 * dt, Math.min(6 * dt, (bend > 0.03 ? 13 : fast) - v));
      s += way * v * dt;
      const c = net.junctions.findIndex((q, k) => {
        const arm = q.arms.find((o) => o.road === i);
        return k !== last && !!arm && Math.abs(arm.s - s) < v * dt + 0.5;
      });
      if (c >= 0) {
        last = c;
        const arms = net.junctions[c]!.arms.flatMap((o) =>
          ([1, -1] as const)
            .filter((w) => (w > 0 ? net.lines[o.road]!.len - o.s : o.s) > 30)
            .filter((w) => o.road !== i || w === way)
            .map((w) => ({ ...o, w })),
        );
        const pick = arms[Math.floor(rnd() * arms.length)];
        if (pick) {
          if (pick.road !== i) v = Math.min(v, 9);
          [i, s, way] = [pick.road, pick.s, pick.w];
        }
      }
      const len = net.lines[i]!.len;
      if (s < 1 || s > len - 1)
        ((way = s < 1 ? 1 : -1), (s = Math.max(1, Math.min(len - 1, s))), (v = 4), (last = -1));
      const q = net.lines[i]!.at(s);
      const [vx, vz] = [(q.x - p.x) / dt, (q.z - p.z) / dt];
      const k = Math.min(1, dt * 6);
      if (Math.hypot(vx, vz) < 60) ((p.vx += (vx - p.vx) * k), (p.vz += (vz - p.vz) * k));
      [p.x, p.z] = [q.x, q.z];
    },
  };
}

const DT = 1 / 30;
function run(net: RoadNet, start: Spot, cops: Spot[], seed: number, secs: number, fast = 20) {
  const g = streets(net);
  const r = runner(net, start, seed, fast);
  const team = cops.map((c, i) => createDriver(`m${i}`, c, 0));
  const rules = { top: 25, raid: true };
  let close = 0;
  let still = 0;
  let cuts = 0;
  let hits = 0;
  let far = 0;
  let n = 0;
  let moved = team.map((d) => ({ x: d.x, z: d.z, t: 0 }));
  for (let t = 0; t < secs; t += DT) {
    r.step(DT);
    track(r.p);
    if (Math.floor(t * 3) !== Math.floor((t - DT) * 3)) plan(team, r.p, net, rules);
    for (const d of team) {
      const bulks = team
        .filter((o) => o !== d)
        .map((o) => ({ x: o.x, z: o.z, vx: 0, vz: 0, r: 1.3 }));
      chase(d, DT, r.p, g, rules, bulks);
      assert.ok(Number.isFinite(d.x + d.z + d.yaw + d.speed));
    }
    spread(team, g);
    if (t < 12) continue;
    n++;
    if (team.some((d) => Math.hypot(d.x - r.p.x, d.z - r.p.z) < 14)) close++;
    if (team.some((d) => d.role === 'taglia')) cuts++;
    const near = Math.min(...team.map((d) => Math.hypot(d.x - r.p.x, d.z - r.p.z)));
    if (near < 5) hits++;
    far += near;
    moved = moved.map((m, i) => {
      const d = team[i]!;
      if (Math.hypot(d.x - m.x, d.z - m.z) > 2 || d.waiting) return { x: d.x, z: d.z, t };
      if (t - m.t > 5) still++;
      return m;
    });
  }
  return {
    close: close / n,
    still: still / (n * team.length),
    cuts: cuts / n,
    hits: hits / n,
    far: far / n,
  };
}

for (const [name, net, start, cops] of [
  [
    'quartiere',
    roadNet,
    { x: 60, z: -20 },
    [
      { x: 0, z: -20 },
      { x: -60, z: 40 },
      { x: 90, z: 60 },
    ],
  ],
  [
    'Navi',
    naviRoads,
    { x: 400, z: -58 },
    [
      { x: 440, z: -58 },
      { x: 322, z: 40 },
      { x: 410, z: 60 },
    ],
  ],
] as const)
  test(`${name}: in tre stanno addosso a chi corre a 58 all’ora, e non restano piantati`, () => {
    const on = (p: Spot) => {
      const q = net.park(p.x, p.z);
      return { x: q.x, z: q.z };
    };
    const all = [1, 2, 3, 4, 5, 6].map((s) => run(net, on(start), cops.map(on), s, 60, 16));
    const mean = (k: 'close' | 'still' | 'cuts') => all.reduce((a, b) => a + b[k], 0) / all.length;
    // la guida di prima, alla stessa prova, ci stava un terzo del tempo
    assert.ok(mean('close') > 0.38, `vicini solo il ${(mean('close') * 100).toFixed()}% del tempo`);
    assert.ok(mean('still') < 0.05, `piantati il ${(mean('still') * 100).toFixed()}% del tempo`);
    assert.ok(mean('cuts') > 0.15, 'nessuno taglia la strada');
  });

test('dove andrà: più dritto che di lato, mai indietro', () => {
  const l = naviRoads.lines[naviRoads.nearest(400, -58).road]!;
  const q = l.at(l.nearest(400, -58).s);
  const g = guesses(naviRoads, { x: q.x, z: q.z, vx: q.dx * 15, vz: q.dz * 15 });
  assert.ok(g.length > 3);
  assert.ok((g[0]!.x - q.x) * q.dx + (g[0]!.z - q.z) * q.dz > 0);
});

test('in un vicolo cieco fa manovra ed esce', () => {
  // un corridoio largo dieci metri, chiuso in fondo; il punto è alle spalle
  const g: Ground = {
    clear: (a, b) => [a, b].every((p) => Math.abs(p.x) < 5 && p.z > -10),
    path: (_, to) => [to],
  };
  const d = createDriver('m0', { x: 0, z: -6 }, 0);
  d.goal = { x: 0, z: 40 };
  for (let t = 0; t < 14; t += DT) drive(d, DT, g, { top: 15, bulks: [] });
  assert.ok(d.z > 25, `ancora a ${d.z.toFixed(1)}`);
});

test('in città un inseguimento chiama rinforzi, e quando finisce smette', async () => {
  const [a] = await band('rinforzi', ['a']);
  a!.say({ t: 'role', role: ROLES[0]! });
  a!.say({ t: 'start' });
  assert.equal(a!.lobby.phase, 'night');
  pass(0.2);
  const car = a!.last('snapshot')!.car!.pos;
  a!.go([car[0], 0, car[2] + 1.5]);
  a!.say({ t: 'seat', seat: 0 });
  pass(0.2);
  const cop = (id: string, lost?: true) => ({
    id,
    pos: [car[0] + 20, 0, car[2]] as Vec3,
    yaw: 0,
    mode: 'chase' as const,
    seat: 0 as const,
    prey: 'a',
    lost,
  });
  const sent = () => a!.all('call').filter((m) => m.backup).length;
  const chased = (secs: number, npcs: NpcState[]) => {
    for (let t = 0; t < secs; t++) (a!.say({ t: 'npcs', npcs }), pass(1));
  };
  chased(3, [cop('m0')]);
  assert.equal(sent(), 0, 'non insieme alla prima');
  chased(15, [cop('m0')]);
  assert.ok(sent() >= 1, 'nessun rinforzo');
  const n = sent();
  chased(20, [cop('m0'), cop('m1')]);
  assert.equal(sent(), n, 'sono già abbastanza');
  chased(20, [cop('m0', true)]);
  assert.equal(sent(), n, 'se vi hanno perso non ne arrivano altri');
  chased(120, [cop('m0')]);
  assert.equal(sent(), BACKUP.most, 'c’è un massimo');
});
