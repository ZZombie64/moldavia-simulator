// Il biliardo del capannone (shared/src/billiards.ts, server/src/billiards.ts): si gioca a turno, chi imbuca continua.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  BALL_R,
  BILLIARD,
  BILLIARD_WIN,
  Rolling,
  aim,
  newTable,
  rack,
  type Ball,
  type ServerMessage,
} from '@game/shared';
import { Billiards } from '../src/billiards.js';
import { band, closeAll, pass } from './banco.js';

afterEach(closeAll);
const AT = [BILLIARD.x, 0, BILLIARD.z + 1.5];
const shot = (dx: number, dz: number, power = 1) => ({
  by: 'a',
  dx,
  dz,
  power,
  side: 0,
  top: 0,
});
const hit = (dx: number, dz: number, power: number, side = 0, top = 0) => ({
  do: 'shot' as const,
  dx,
  dz,
  power,
  side,
  top,
});

test('le palle: si fermano, restano sul tavolo, e lo stesso tiro viene sempre uguale', () => {
  for (let i = 0; i < 40; i++) {
    const a = i * 0.157;
    const s = shot(Math.sin(a), Math.cos(a), (i % 10) / 9);
    const [one, two] = [new Rolling(rack(), s).finish(), new Rolling(rack(), s)];
    // chi guarda va avanti a fotogrammi, il server tutto in una volta
    while (!two.still) two.advance(0.0167);
    assert.deepEqual(two.balls, one.balls);
    assert.ok(one.seconds < 24, `si ferma da sola (${one.seconds})`);
    for (const b of one.balls) assert.ok(!b || (Math.abs(b[0]) < 0.6 && Math.abs(b[1]) < 1.2));
    assert.equal(one.balls.filter((b) => !b).length, one.potted.length);
  }
});

/** un tavolo finto, con le palle dove servono */
function table(balls: Ball[]) {
  const here = new Set(['a', 'b']);
  const said: ServerMessage[] = [];
  const won: string[] = [];
  const t = new Billiards({
    gang: { money: 0, nights: 0, upgrades: [], garage: 3, luxury: ['biliardo'] },
    who: (id) => ({ name: id, pos: here.has(id) ? [BILLIARD.x, 0, BILLIARD.z + 1.5] : [0, 0, 0] }),
    tell: (m) => void said.push(m),
    won: (id) => void won.push(id),
  });
  t.join('a');
  t.join('b');
  t.table.balls = balls;
  return { t, here, said, won };
}
/** una palla davanti alla buca d'angolo e la battente in fila; le altre lontane */
const easy = (): Ball[] => [[0.32, 0.9], [0.48, 1.06], [-0.4, -0.6], ...Array(13).fill(null)];
const into = [0.2, 0.2] as const;

/** la battente contro una palla in fila, lontano dalle sponde: dove si ferma */
const line = (top: number, power: number) =>
  new Rolling([[0, 0.5], [0, 0.2], ...Array(14).fill(null)], {
    ...shot(0, -1, power),
    top,
  }).finish().balls[0]!;

test('l’effetto: sotto torna indietro, sopra segue, in mezzo si ferma lì', () => {
  const touch = 0.2 + 2 * BALL_R;
  assert.ok(line(-1, 0.4)[1] > touch + 0.08, `torna (${line(-1, 0.4)[1]})`);
  assert.ok(line(1, 0.2)[1] < touch - 0.08, `segue (${line(1, 0.2)[1]})`);
  assert.ok(Math.abs(line(0, 0.2)[1] - touch) < Math.abs(line(1, 0.2)[1] - touch));
});

test('l’effetto di lato: a destra esce dalla sponda verso destra', () => {
  const after = (side: number) =>
    new Rolling([[0, -0.6], ...Array(15).fill(null)], { ...shot(0, -1, 0.3), side }).finish()
      .balls[0]!;
  assert.ok(after(1)[0] > 0.05);
  assert.ok(Math.abs(after(0)[0]) < 1e-9);
  assert.equal(after(-1)[0], -after(1)[0]);
});

test('la mira dice il vero: la palla presa parte da quella parte', () => {
  for (let i = 0; i < 24; i++) {
    const a = -0.105 + i * 0.009;
    const [dx, dz] = [Math.sin(a), -Math.cos(a)];
    const from: Ball[] = [[0, 0.6], [0, 0], ...Array(14).fill(null)];
    const seen = aim(from, dx, dz)!;
    assert.equal(seen.ball, 1);
    const roll = new Rolling(from, shot(dx, dz, 0.6));
    while (!roll.touched) roll.advance(1 / 240);
    roll.advance(0.02);
    const b = roll.balls[1]!;
    const way = Math.atan2(b[0], -b[1]);
    assert.ok(Math.abs(way - Math.atan2(seen.push[0], -seen.push[1])) < 0.01, `angolo ${a}`);
  }
});

test('la piramide si rifà solo da soli, e chi mira lo vedono gli altri', () => {
  const { t, here, said } = table(easy());
  assert.ok(t.rerack('a'), 'c’è b che gioca');
  here.delete('b');
  assert.equal(t.rerack('a'), null);
  assert.deepEqual(t.table, { ...newTable(), score: { a: 0 } });
  t.aim('a', { do: 'aim', dx: 0, dz: -2, pull: 7 });
  assert.deepEqual(said.at(-1), { t: 'cue', by: 'a', dx: 0, dz: -1, pull: 1 });
  t.aim('a', { do: 'aim', dx: NaN, dz: 0, pull: 0 });
  t.table.turn = 'b';
  here.add('b');
  const n = said.length;
  t.aim('a', { do: 'aim', dx: 1, dz: 0, pull: 0 });
  assert.equal(said.length, n, 'tocca a b');
});

test('chi imbuca continua, chi sbaglia passa; se l’altro se ne va si va avanti', () => {
  const { t, here } = table(easy());
  t.shoot('a', hit(...into, 0.05));
  assert.equal(t.table.score['a'], 1);
  assert.equal(t.table.turn, 'a');
  pass(30);
  t.shoot('a', hit(-1, 0, 0));
  assert.equal(t.table.turn, 'b');
  pass(30);
  assert.ok(t.shoot('a', hit(-1, 0, 0)), 'tocca a b');
  here.delete('b');
  assert.equal(t.shoot('a', hit(-1, 0, 0)), null);
  assert.equal(t.table.turn, 'a');
});

test('battente in buca: niente punti, tutto torna sul panno', () => {
  const { t } = table([[0.42, 1.0], [-0.4, -0.6], ...Array(14).fill(null)]);
  t.shoot('a', hit(...into, 0.3));
  assert.equal(t.table.score['a'], 0);
  assert.equal(t.table.turn, 'b');
  assert.ok(t.table.balls[0]);
});

test('a otto si vince e si rifà la piramide', () => {
  const { t, won, said } = table(easy());
  t.table.score['a'] = BILLIARD_WIN - 1;
  t.shoot('a', hit(...into, 0.05));
  assert.deepEqual(won, ['a']);
  assert.deepEqual(t.table.score, { a: 0, b: 0 });
  const last = said.filter((m) => m.t === 'table').at(-1);
  assert.deepEqual(last?.won, { id: 'a', n: BILLIARD_WIN, shots: 1 });
  assert.equal(t.table.balls.filter(Boolean).length, 16);
});

test('dalla stanza: solo se il biliardo c’è, da vicino, e non mentre rotolano', async () => {
  for (const luxury of [[], ['biliardo' as const]]) {
    const [a] = await band(`bil${luxury.length}`, ['a'], { garage: 3, luxury });
    const shoot = () => a!.say({ t: 'garage', action: hit(0, -1, 1) });
    const shots = () => a!.all('table').filter((m) => m.shot).length;
    a!.go([0, 0, 0]);
    shoot();
    assert.equal(shots(), 0, 'da lontano no');
    a!.go(AT);
    shoot();
    shoot();
    assert.equal(shots(), luxury.length);
    a!.say({ t: 'garage', action: hit(NaN, 0, 1) });
    pass(30);
    shoot();
    assert.equal(shots(), luxury.length * 2);
  }
});
