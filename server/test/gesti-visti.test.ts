// Le mani degli altri: un gesto lo fa solo chi ha premuto il tasto, e lo vedono tutti.
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import type { ClientMessage } from '@game/shared';
import { band, closeAll, pass, type Player } from './banco.js';

afterEach(closeAll);

const seen = (p: Player) => p.all('gesture').map((g) => `${g.by}:${g.act}`);

test('la radio la tocca chi preme, non chi gli sta accanto', async () => {
  const [a, b, c] = await band('gesti-radio', ['a', 'b', 'c'], {});
  pass(0.2);
  const [x, , z] = a!.last('snapshot')!.car.pos;
  [a!, b!, c!].forEach((p, seat) => {
    p.go([x + 1.5, 0, z]);
    p.say({ t: 'seat', seat });
  });
  a!.say({ t: 'carCtl', radio: 2 });
  assert.deepEqual([seen(a!), seen(b!), seen(c!)], [['a:radio'], ['a:radio'], ['a:radio']]);
  b!.say({ t: 'carCtl', radio: 3 });
  assert.deepEqual(seen(a!), ['a:radio', 'b:radio']);
  // da dietro non ci si arriva
  c!.say({ t: 'carCtl', radio: 4 });
  assert.equal(seen(a!).length, 2);
});

test('i gesti a piedi e il lavoro con E arrivano agli altri, quelli inventati no', async () => {
  const [a, b] = await band('gesti-mani', ['a', 'b'], {});
  a!.say({ t: 'gesture', act: 'take' });
  assert.deepEqual(seen(b!), ['a:take']);
  a!.say({ t: 'gesture', act: 'radio' } as unknown as ClientMessage);
  assert.equal(seen(b!).length, 1);
  const work = (w?: string) => {
    a!.say({ t: 'move', pos: [0, 0, 0], yaw: 0, carry: null, work: w } as ClientMessage);
    pass(0.2);
    return b!.last('snapshot')!.players.find((p) => p.id === 'a')!.work;
  };
  assert.equal(work('pick'), 'pick');
  assert.equal(work('balla'), undefined);
  assert.equal(work(), undefined);
});

test('chi si siede sul divano del garage lo vedono tutti, un posto inventato no', async () => {
  const [a, b] = await band('divano', ['a', 'b'], {});
  const sit = (n?: number) => {
    a!.say({ t: 'move', pos: [0, 0, 0], yaw: 0, carry: null, sit: n });
    pass(0.2);
    return b!.last('snapshot')!.players.find((p) => p.id === 'a')!.sit;
  };
  assert.equal(sit(2), 2);
  assert.equal(sit(7), undefined);
  assert.equal(sit(0), 0);
  assert.equal(sit(), undefined);
});
