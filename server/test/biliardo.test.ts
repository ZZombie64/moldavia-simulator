// Il biliardo del capannone (shared/src/billiards.ts, server/src/billiards.ts): si gioca a turno, chi imbuca continua.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { BILLIARD, BILLIARD_WIN, Rolling, rack, type Ball, type ServerMessage } from '@game/shared';
import { Billiards } from '../src/billiards.js';
import { band, closeAll, pass } from './banco.js';

afterEach(closeAll);
const AT = [BILLIARD.x, 0, BILLIARD.z + 1.5];
const shot = (dx: number, dz: number, power = 1) => ({ by: 'a', dx, dz, power });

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
    toast() {},
    won: (id) => void won.push(id),
  });
  t.join('a');
  t.join('b');
  t.table.balls = balls;
  return { t, here, said, won };
}
/** una palla davanti alla buca d'angolo e la battente in fila; le altre lontane */
const easy = (): Ball[] => [[0.3, 0.88], [0.5, 1.08], [-0.4, -0.6], ...Array(13).fill(null)];
const into = [0.2, 0.2] as const;

test('chi imbuca continua, chi sbaglia passa; se l’altro se ne va si va avanti', () => {
  const { t, here } = table(easy());
  t.shoot('a', ...into, 0.05);
  assert.equal(t.table.score['a'], 1);
  assert.equal(t.table.turn, 'a');
  pass(30);
  t.shoot('a', -1, 0, 0);
  assert.equal(t.table.turn, 'b');
  pass(30);
  assert.ok(t.shoot('a', -1, 0, 0), 'tocca a b');
  here.delete('b');
  assert.equal(t.shoot('a', -1, 0, 0), null);
  assert.equal(t.table.turn, 'a');
});

test('battente in buca: niente punti, tutto torna sul panno', () => {
  const { t } = table([[0.4, 0.98], [-0.4, -0.6], ...Array(14).fill(null)]);
  t.shoot('a', ...into, 0.3);
  assert.equal(t.table.score['a'], 0);
  assert.equal(t.table.turn, 'b');
  assert.ok(t.table.balls[0]);
});

test('a otto si vince e si rifà la piramide', () => {
  const { t, won } = table(easy());
  t.table.score['a'] = BILLIARD_WIN - 1;
  t.shoot('a', ...into, 0.05);
  assert.deepEqual(won, ['a']);
  assert.deepEqual(t.table.score, { a: 0, b: 0 });
  assert.equal(t.table.balls.filter(Boolean).length, 16);
});

test('dalla stanza: solo se il biliardo c’è, da vicino, e non mentre rotolano', async () => {
  for (const luxury of [[], ['biliardo' as const]]) {
    const [a] = await band(`bil${luxury.length}`, ['a'], { garage: 3, luxury });
    const shoot = () => a!.say({ t: 'garage', action: { do: 'shot', dx: 0, dz: -1, power: 1 } });
    const shots = () => a!.all('table').filter((m) => m.shot).length;
    a!.go([0, 0, 0]);
    shoot();
    assert.equal(shots(), 0, 'da lontano no');
    a!.go(AT);
    shoot();
    shoot();
    assert.equal(shots(), luxury.length);
    a!.say({ t: 'garage', action: { do: 'shot', dx: NaN, dz: 0, power: 1 } });
    pass(30);
    shoot();
    assert.equal(shots(), luxury.length * 2);
  }
});
