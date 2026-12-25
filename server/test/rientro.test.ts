// Chi rientra dopo una linea caduta: dal mondo di prima e da quello nuovo il client ricava quello che si è perso
// (client/src/net/missed.ts). Qui il mondo è quello vero del server.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  REUSABLE_TRAPS,
  rollApartment,
  trapKey,
  VILLA_BUILDINGS,
  villaAway,
  villaId,
  type ServerMessage,
  type WorldState,
} from '@game/shared';
import { missed } from '../../client/src/net/missed.js';
import { band, Player } from './banco.js';

/** a resta, b (lo scassinatore) perde la linea, a fa le sue cose e b rientra: i messaggi che b recupera */
async function lost(room: string, before: (b: Player) => void, meanwhile: (a: Player) => void) {
  const [a, b] = await band(room, ['a', 'b']);
  a!.say({ t: 'role', role: 'scassinatore' });
  b!.say({ t: 'role', role: 'forte' });
  b!.say({ t: 'ready', ready: true });
  a!.say({ t: 'start' });
  before(b!);
  // una fotografia, come quella che tiene il client
  const peek = await Player.join('b', room, b!.key);
  const was = structuredClone(peek.world);
  peek.hangUp();
  meanwhile(a!);
  const back = await Player.join('b', room, b!.key);
  return { was, now: back.world, got: [...missed(back.world, was, 'b')] };
}

/** le trappole delle case di stanotte, quelle che valgono una volta sola */
function* traps(world: WorldState) {
  for (let b = 0; b < 12; b++)
    for (let f = 1; f < 5; f++)
      for (const side of ['L', 'R']) {
        const apt = `a${b}-${f}-${side}`;
        for (const [n, trap] of rollApartment(world.lootSeed, apt).traps.entries())
          if (!REUSABLE_TRAPS.includes(trap)) yield { apt, n, trap };
      }
}

test('al rientro si recuperano le trappole scattate e quelle disarmate', async () => {
  let snapped: { apt: string; n: number; trap: string };
  let safe: { apt: string; n: number; trap: string };
  const { now, got } = await lost(
    'rientro-trappole',
    () => {},
    (a) => {
      const all = [...traps(a.world)];
      // la mina toglierebbe di mezzo chi la pesta, e il cane si disarma solo col salame
      snapped = all.find((t) => t.trap === 'bottiglie')!;
      safe = all.find((t) => t.trap === 'tagliola')!;
      a.say({ t: 'trap', apt: snapped.apt, n: snapped.n });
      a.say({ t: 'disarm', apt: safe.apt, n: safe.n });
    },
  );
  assert.deepEqual(now.sprung, [trapKey(snapped!.apt, snapped!.n)]);
  assert.deepEqual(now.disarmed, [trapKey(safe!.apt, safe!.n)]);
  assert.deepEqual(
    got.filter((m) => m.t === 'trap'),
    [{ t: 'trap', ...snapped!, by: '' }],
  );
  assert.deepEqual(
    got.filter((m) => m.t === 'disarmed'),
    [{ t: 'disarmed', ...safe!, by: '' }],
  );
});

test('al rientro si apre la porta della villetta che un altro ha aperto da dentro', async () => {
  let villa = '';
  const { was, got } = await lost(
    'rientro-villetta',
    (b) => {
      villa = VILLA_BUILDINGS.map(villaId).find(
        (v) => !villaAway(b.world.lootSeed, v) && !b.world.openDoors.includes(v),
      )!;
      b.say({ t: 'open', door: villa, quiet: true });
    },
    (a) => a.say({ t: 'open', door: villa }),
  );
  assert.deepEqual(was.shut, [villa], 'prima era chiusa');
  const doors = got.filter((m): m is Extract<ServerMessage, { t: 'door' }> => m.t === 'door');
  assert.equal(doors.length, 1);
  assert.equal(doors[0]!.door, villa);
  assert.ok(!doors[0]!.quiet, 'adesso è aperta davvero');
});
