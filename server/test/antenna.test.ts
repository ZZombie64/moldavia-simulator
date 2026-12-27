import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { packAir, unpackAir, type AntennaNews } from '@game/shared';
import { antennaLink, handleAntenna, type AntennaSocket } from '../src/antenna.js';
import { rooms } from '../src/game.js';
import { Player, closeAll, pass } from './banco.js';

after(closeAll);

/** una connessione dell'antenna, finta */
function plug(first: object) {
  const news: AntennaNews[] = [];
  const air: Uint8Array[] = [];
  const line = { news, air, closed: 0 };
  const ws: AntennaSocket = {
    send: (d) =>
      void (typeof d === 'string' ? news.push(JSON.parse(d) as AntennaNews) : air.push(d)),
    close: (code = 1000) => void (line.closed = code),
  };
  const link = handleAntenna(ws, rooms);
  link.text(JSON.stringify(first));
  return Object.assign(line, link, { last: () => news.at(-1)! });
}
const keyOf = (p: Player) => {
  const m = p.got.find((g) => g.t === 'welcome');
  return m?.t === 'welcome' ? m.key : '';
};
const tokenOf = (p: Player) =>
  antennaLink(rooms, keyOf(p), 'https://x', 'it')!.url.match(/#(\w+)\.it$/)![1]!;
const whole = packAir('tape', [{ kind: 'key', at: 1, data: new Uint8Array([1, 2, 3]) }]);
const half = packAir('tape', [{ kind: 'video', at: 2, data: new Uint8Array([4]) }]);

test('i pezzi arrivano come sono partiti', () => {
  const packets = [
    { kind: 'key', at: 12.5, data: new Uint8Array([1, 2, 3]) },
    { kind: 'audio', at: 1e9, data: new Uint8Array(0) },
  ] as const;
  const back = unpackAir(packAir('tape', packets));
  assert.equal(back.on, 'tape');
  assert.deepEqual(
    back.packets.map((p) => [p.kind, p.at, [...p.data]]),
    [
      ['key', 12.5, [1, 2, 3]],
      ['audio', 1e9, []],
    ],
  );
  // un messaggio tagliato non fa cadere niente
  assert.equal(unpackAir(whole.subarray(0, whole.length - 1)).packets.length, 0);
});

test('l’antenna di uno la vedono tutti, solo nella sua stanza', async () => {
  const uno = await Player.join('uno', 'ant-a');
  const due = await Player.join('due', 'ant-a');
  const altro = await Player.join('altro', 'ant-b');
  assert.equal(antennaLink(rooms, 'chiave inventata', 'https://x', 'it'), null);
  const a = plug({ watch: keyOf(uno) });
  const b = plug({ watch: keyOf(due) });
  const fuori = plug({ watch: keyOf(altro) });
  const page = plug({ send: tokenOf(uno) });
  assert.equal(page.last().watchers, 2);

  // la pagina aperta ma spenta non trasmette
  page.binary(whole);
  assert.equal(a.air.length, 0);
  assert.equal(a.last().live, false);

  page.text('1');
  assert.equal(b.last().live, true);
  assert.equal(antennaLink(rooms, keyOf(due), 'https://x', 'it')!.live, true);
  page.binary(half); // si comincia da un'immagine intera
  page.binary(whole);
  page.binary(half);
  assert.equal(a.air.length, 2);
  assert.equal(b.air.length, 2);
  assert.equal(fuori.air.length, 0);

  // chi guarda non può trasmettere
  a.binary(whole);
  assert.equal(b.air.length, 2);

  // un'altra antenna prende il posto della prima
  const page2 = plug({ send: tokenOf(due) });
  assert.equal(page.closed, 0);
  page2.text('1');
  assert.equal(page.closed, 4000);
  page.close();
  assert.equal(a.last().live, true);
  page2.close();
  assert.equal(a.last().live, false);

  assert.equal(plug({ send: 'inventato' }).closed, 4404);
  assert.equal(plug({ watch: 'inventata' }).closed, 4404);
});

test('chi ha la linea lenta salta avanti, senza accumulare', async () => {
  const uno = await Player.join('lento', 'ant-c');
  const w = plug({ watch: keyOf(uno) });
  const page = plug({ send: tokenOf(uno) });
  page.text('1');
  for (let i = 0; i < 200; i++) page.binary(i % 20 ? half : whole);
  assert.ok(w.air.length < 60, `${w.air.length} in coda`);
  const was = w.air.length;
  w.text(String(was));
  page.binary(half);
  assert.equal(w.air.length, was);
  page.binary(whole);
  assert.equal(w.air.length, was + 1);
});

test('dice cosa va, e a che punto', async () => {
  const uno = await Player.join('dj', 'ant-d');
  const w = plug({ watch: keyOf(uno) });
  assert.equal(w.last().what, null);
  const room = rooms.get('ant-d')!;
  room.garage.state.tv = { id: 'aaaaaaaaaaa', from: Date.now() - 5000 };
  pass(1);
  assert.equal(w.last().what?.on, 'tv');
  assert.ok(Math.abs(w.last().what!.t - 6) < 0.5);
  room.garage.state.tv = { id: 'aaaaaaaaaaa', from: 0, stop: 42 };
  pass(1);
  assert.deepEqual(w.last().what, { on: 'tv', id: 'aaaaaaaaaaa', t: 42, stop: true });
});
