// La barra dei vicini, palazzo per palazzo (server/src/room/alarm.ts), e chi prima di inseguire ci pensa un attimo
// (client/src/npc/militia/doubt.ts).
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { ALARM_CALL, BLOCKS, NEIGHBOUR, NOWHERE, ROLES, blockAt, type Vec3 } from '@game/shared';
import { band, closeAll, pass, type Player } from './banco.js';
import { BUILDINGS } from '../../client/src/world/city/plan.js';
import { NAVI_BUILDINGS, NAVI_VILLA_LOTS } from '../../client/src/world/navi/layout.js';
import { takes, wonder, type Doubt } from '../../client/src/npc/militia/doubt.js';

afterEach(closeAll);

test('i palazzi che sente il server sono quelli della pianta', () => {
  const real = [
    ...BUILDINGS.filter((b) => !b.garage && (!b.small || b.small === 'casetta')),
    ...NAVI_BUILDINGS,
    ...NAVI_VILLA_LOTS,
  ].map((b) => [b.bi, b.x, b.z, b.w, b.d]);
  assert.deepEqual(BLOCKS, real);
});

const at = (bi: number): Vec3 => {
  const b = BLOCKS.find((q) => q[0] === bi)!;
  return [b[1], 0, b[2]];
};
async function night(room: string, hot?: Record<string, number>) {
  const [a] = await band(room, ['a'], hot ? { hot } : {});
  a!.say({ t: 'role', role: ROLES[0]! });
  a!.say({ t: 'start' });
  pass(0.2);
  return a!;
}
const bar = (a: Player, bi: number) => a.last('snapshot')!.alarm.find((q) => q.b === bi);
/** baccano lì, finché la barra arriva a `n` */
function rumble(a: Player, bi: number, n: number) {
  for (let i = 0; i < 20 && (bar(a, bi)?.n ?? 0) < n; i++) {
    a.say({ t: 'noise', pos: at(bi), amount: 8, why: 'passi' });
    pass(0.1);
  }
}

test('ogni palazzo ha la sua barra, e in aperta campagna non sente nessuno', async () => {
  const a = await night('vic-zone');
  rumble(a, 0, 40);
  assert.ok(bar(a, 0)!.n >= 40);
  assert.equal(bar(a, 9), undefined, 'dall’altra parte del quartiere dormono');
  assert.equal(blockAt(260, -20), NOWHERE);
});

test('chi sta zitto fa mettere giù il telefono; la seconda volta sono più svegli', async () => {
  const a = await night('vic-zitti');
  rumble(a, 0, ALARM_CALL);
  pass(0.2);
  assert.ok(bar(a, 0)!.phone! > NEIGHBOUR.ms - 1000, 'è al telefono');
  pass(NEIGHBOUR.ms / 1000 + 0.5);
  assert.equal(a.all('call').length, 0);
  assert.equal(bar(a, 0)!.phone, undefined);
  assert.ok(bar(a, 0)!.n <= NEIGHBOUR.calm);
  // un rumorino, che la prima volta sarebbe passato
  rumble(a, 0, ALARM_CALL);
  pass(0.2);
  a.say({ t: 'noise', pos: at(0), amount: 2.5, why: 'passi' });
  pass(NEIGHBOUR.ms / 1000 + 0.5);
  assert.equal(a.all('call').length, 1);
  assert.deepEqual(a.last('call')!.pos, at(0));
});

test('chi continua a far baccano la milizia se la trova; un palazzo chiama poche volte', async () => {
  const a = await night('vic-baccano');
  for (let i = 0; i < 300; i++) {
    a.say({ t: 'noise', pos: at(0), amount: 6, why: 'passi' });
    pass(0.5);
  }
  assert.equal(a.all('call').length, NEIGHBOUR.each);
  // gli altri palazzi possono ancora
  for (let i = 0; i < 60; i++) {
    a.say({ t: 'noise', pos: at(9), amount: 6, why: 'passi' });
    pass(0.5);
  }
  assert.equal(a.all('call').length, NEIGHBOUR.each + 1);
});

test('dove avete già rubato, o hanno chiamato, sentono di più', async () => {
  const a = await night('vic-memoria', { 0: 2 });
  a.say({ t: 'noise', pos: at(0), amount: 20, why: 'passi' });
  a.say({ t: 'noise', pos: at(9), amount: 20, why: 'passi' });
  pass(0.1);
  assert.ok(bar(a, 0)!.n > bar(a, 9)!.n);
});

test('chi è là: da lontano c’è il tempo di sparire, da vicino no', () => {
  const secs = (k: number, keen = false, strange = false) => {
    let d: Doubt | null = null;
    let t = 0;
    for (; (d?.n ?? 0) < 1; t += 0.02)
      d = wonder(d, 0.02, { id: 'a', at: { x: 0, y: 0, z: 0 }, takes: takes(k, keen, strange) });
    return t;
  };
  assert.ok(secs(0) < 0.5);
  assert.ok(secs(1) > 1.7);
  assert.ok(secs(1, true) < secs(1), 'chi cerca già è più sveglio');
  assert.ok(secs(0.5, false, true) > secs(0.5), 'cercano la macchina, non uno a piedi');
  let d: Doubt | null = wonder(null, 0.5, { id: 'a', at: { x: 0, y: 0, z: 0 }, takes: 1 });
  for (let t = 0; t < 3; t += 0.1) d = wonder(d, 0.1, null);
  assert.equal(d, null, 'poi se ne dimentica');
});
