// L'ingresso di chi gioca su Discord: chi è, in quale banda finisce, e cosa succede quando Discord non risponde.
// Discord è finto: risponde quello che dice `discord`.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import type { ServerMessage } from '@game/shared';
import { band, closeAll } from './banco.js';
import { handleConnection } from '../src/game.js';

const APP = '111';
/** cosa risponde Discord: chi è l'utente (o lo stato di errore) e dove sono aperte le partite */
let discord: { app: string; down?: number; games: Record<string, object>; asked: string[] };

beforeEach(() => {
  process.env.VITE_DISCORD_CLIENT_ID = APP;
  process.env.DISCORD_BOT_TOKEN = 'bot';
  discord = { app: APP, games: {}, asked: [] };
  mock.method(console, 'error', () => {});
  mock.method(globalThis, 'fetch', (url: string, init: { headers: { Authorization: string } }) => {
    discord.asked.push(url);
    if (discord.down) return Promise.resolve(new Response('', { status: discord.down }));
    if (url.endsWith('/oauth2/@me')) {
      const id = init.headers.Authorization.replace('Bearer ', '');
      const user = { id, username: id, global_name: null };
      return Promise.resolve(Response.json({ application: { id: discord.app }, user }));
    }
    const location = discord.games[decodeURIComponent(url.split('/').at(-1)!)];
    return Promise.resolve(
      location ? Response.json({ location }) : new Response('', { status: 404 }),
    );
  });
});
afterEach(() => {
  links.splice(0).forEach((l) => l.close());
  closeAll();
  mock.restoreAll();
  delete process.env.DISCORD_BOT_TOKEN;
});

const links: ReturnType<typeof handleConnection>[] = [];
async function enter(id: string, room: string, gang: string, resume?: string) {
  const got: ServerMessage[] = [];
  let code = 0;
  const link = handleConnection({
    readyState: 1,
    OPEN: 1,
    send: (d: string) => void got.push(JSON.parse(d) as ServerMessage),
    close: (c?: number) => void (code ||= c ?? 0),
  });
  links.push(link);
  link.message(JSON.stringify({ t: 'join', room, gang, accessToken: id, resume }));
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
  const welcome = got.find((m) => m.t === 'welcome');
  return { got, code, welcome, money: welcome?.lobby.gang.money, hangUp: () => link.close() };
}

test('la banda la dice Discord, non il client', async () => {
  await band('server-ricco', [], { money: 5000 });
  discord.games['partita-mia'] = { channel_id: '9', guild_id: 'server-mio' };
  discord.games['partita-loro'] = { channel_id: '8', guild_id: 'server-ricco' };
  assert.equal((await enter('ladro', 'partita-mia', 'server-ricco')).money, 0);
  assert.equal((await enter('amico', 'partita-loro', 'server-ricco')).money, 5000);
});

test('in una chat privata la banda è quella della chat', async () => {
  await band('chat', [], { money: 700 });
  discord.games['partita-chat'] = { channel_id: 'chat', guild_id: null };
  assert.equal((await enter('a', 'partita-chat', 'chat')).money, 700);
});

test('una partita che Discord non conosce non si apre', async () => {
  const r = await enter('a', 'inventata', 'server-ricco');
  assert.equal(r.welcome, undefined);
  assert.equal(r.code, 4001);
});

test('senza il token del bot si entra come prima', async () => {
  delete process.env.DISCORD_BOT_TOKEN;
  await band('server-vecchio', [], { money: 300 });
  assert.equal((await enter('a', 'partita-vecchia', 'server-vecchio')).money, 300);
});

test('il token dato a un’altra app non vale', async () => {
  discord.app = '222';
  discord.games.p = { channel_id: '9', guild_id: 'g' };
  const r = await enter('a', 'p', 'g');
  assert.equal(r.welcome, undefined);
  assert.equal(r.code, 4001);
});

test('chi rientra con la sua chiave non ha bisogno di Discord', async () => {
  discord.games.casa = { channel_id: '9', guild_id: 'g' };
  const key = (await enter('a', 'casa', 'g')).welcome!.key;
  discord.down = 503;
  discord.asked = [];
  const back = await enter('a', 'casa', 'g', key);
  assert.equal(back.welcome?.selfId, 'a');
  assert.deepEqual(discord.asked, []);
  // una chiave inventata invece non basta
  assert.equal((await enter('b', 'casa', 'g', 'inventata')).welcome, undefined);
});

test('se Discord ha problemi si può riprovare: la chiusura non è un rifiuto', async () => {
  for (const status of [429, 503]) {
    discord.down = status;
    const r = await enter('a', 'casa-giu', 'g', 'chiave-persa');
    assert.equal(r.code, 4002, String(status));
    // a chi stava rientrando non si riempie lo schermo di errori
    assert.equal(r.got.length, 0);
    const first = await enter('a', 'casa-giu', 'g');
    assert.equal(first.got[0]?.t, 'error');
  }
});
