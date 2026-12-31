// La festa di nozze: come ci si veste, chi inseguono, quando si calmano, cosa fa uno sparo.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import {
  CITY_SEED,
  MASK,
  OUTFIT,
  PARTY_CALM_MS,
  PARTY_CHECK_MS,
  borrowed,
  fullOutfit,
  gangSeed,
  partyVilla,
  weddingCloth,
  weddingLack,
  type Vec3,
} from '@game/shared';
import { rooms } from '../src/game.js';
import { Player, band, closeAll, live, pass, start } from './banco.js';

after(closeAll);
const AT: Vec3 = [0, 0, 0];
const nights = Array.from({ length: 200 }, (_, i) => i).find((n) =>
  partyVilla(gangSeed(CITY_SEED, { nights: n } as never)),
)!;
async function party(room: string) {
  const ps = await band(room, ['a', 'b']);
  live(room).nights = nights;
  start(ps as Player[]);
  assert.ok(partyVilla(rooms.get(room)!.world.lootSeed), 'stanotte c’è la festa');
  return { ps: ps as Player[], room: rooms.get(room)! };
}

test('alle nozze: una giacca e un paio di scarpe comprate, a volto scoperto', () => {
  assert.deepEqual(weddingLack(), ['giacca', 'scarpe']);
  for (const part of ['jacket', 'shoes'] as const)
    OUTFIT[part].forEach((o, i) => {
      const tactical = 'shape' in o && o.shape === 'tattica';
      assert.equal(weddingCloth(part, i), o.price > 0 && !tactical, o.name);
    });
  assert.equal(OUTFIT.extra[MASK]!.name, 'Passamontagna');
  assert.deepEqual(weddingLack({ jacket: 2, shoes: 1, extra: MASK }), ['volto']);
  // chi prende in prestito è sempre a posto, e quello che aveva di buono se lo tiene
  assert.deepEqual(weddingLack(borrowed({ extra: MASK })), []);
  assert.equal(borrowed({ jacket: 1 }).jacket, 1);
  assert.equal(OUTFIT.jacket[borrowed().jacket]!.shape, 'abito');
});

test('i vestiti in prestito: li vedono tutti, all’alba tornano indietro, e nell’armadio non restano', async () => {
  const { ps, room } = await party('nozze-abiti');
  ps[0]!.say({ t: 'partyDress' });
  pass(0.2);
  const seen = ps[1]!
    .all('snapshot')
    .at(-1)!
    .players.find((p) => p.id === ps[0]!.id)!;
  assert.deepEqual(weddingLack(seen.outfit), []);
  assert.equal(live('nozze-abiti').outfits?.[ps[0]!.id], undefined);
  room.backToDay();
  assert.deepEqual(fullOutfit(room.clients.get(ps[0]!.id)!.state.outfit), fullOutfit());
});

test('la rissa: solo chi hanno visto; se sparisce si calmano e nessuno telefona', async () => {
  const { ps, room } = await party('nozze-rissa');
  ps[0]!.say({ t: 'partyCaos', at: AT });
  assert.deepEqual(room.world.partyWanted, [ps[0]!.id]);
  // finché lo vedono la rissa va avanti; l'altro, che non hanno visto, non conta
  for (let i = 0; i < 20; i++) {
    ps[0]!.say({ t: 'partySeen' });
    pass(1);
  }
  assert.ok(room.world.partyCaos);
  for (let i = 0; i <= PARTY_CALM_MS / 1000; i++) {
    ps[1]!.say({ t: 'partySeen' });
    pass(1);
  }
  assert.equal(room.world.partyCaos, undefined);
  assert.equal(ps[1]!.all('partyCalm').length, 1);
  pass(60);
  assert.ok(!room.world.partyCaos && !room.world.partyPanic);
  // ma lo riconoscono, e può ricominciare
  assert.deepEqual(room.world.partyWanted, [ps[0]!.id]);
  ps[0]!.say({ t: 'partyCaos', at: AT });
  assert.ok(room.world.partyCaos);
});

test('uno sparo a un invitato: scappano tutti e non si calmano più', async () => {
  const { ps, room } = await party('nozze-spari');
  ps[0]!.say({ t: 'partyCaos', at: AT, panic: true });
  assert.ok(room.world.partyPanic);
  pass(PARTY_CALM_MS / 1000 + 5);
  assert.ok(room.world.partyPanic && room.world.partyCaos);
  assert.equal(ps[1]!.all('partyCalm').length, 0);
});

test('il baccano in casa: viene a vedere uno solo ogni tanto', async () => {
  const { ps } = await party('nozze-baccano');
  for (let i = 0; i < 5; i++) ps[0]!.say({ t: 'partyCheck', at: AT });
  assert.equal(ps[1]!.all('partyCheck').length, 1);
  assert.equal(ps[1]!.all('partyCheck')[0]!.by, undefined);
  pass(PARTY_CHECK_MS / 1000 + 1);
  ps[0]!.say({ t: 'partyCheck', at: AT, me: true });
  assert.equal(ps[1]!.all('partyCheck').at(-1)!.by, ps[0]!.id);
});
