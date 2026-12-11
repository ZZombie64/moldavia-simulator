import { DiscordSDK } from '@discord/embedded-app-sdk';

export interface Session {
  mode: 'discord' | 'mock';
  user: { id: string; name: string };
  /** Tutti i giocatori della stessa istanza dell'Activity finiscono nella stessa stanza. */
  room: string;
  /** banda persistente: una per server Discord */
  gang: string;
  accessToken?: string;
}

/**
 * Dentro Discord l'iframe riceve `frame_id` nella query string.
 * Senza, siamo in un browser normale: modalità mock per sviluppare e testare.
 */
export async function startSession(): Promise<Session> {
  const params = new URLSearchParams(location.search);
  return params.has('frame_id') ? startDiscord() : startMock(params);
}

async function startDiscord(): Promise<Session> {
  const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID;
  const sdk = new DiscordSDK(clientId);
  await sdk.ready();

  const { code } = await sdk.commands.authorize({
    client_id: clientId,
    response_type: 'code',
    state: '',
    prompt: 'none',
    scope: ['identify'],
  });

  const res = await fetch('/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) throw new Error('scambio token fallito');
  const { access_token } = (await res.json()) as { access_token: string };

  const { user } = await sdk.commands.authenticate({ access_token });
  return {
    mode: 'discord',
    user: { id: user.id, name: user.global_name ?? user.username },
    room: sdk.instanceId,
    gang: sdk.guildId ?? sdk.channelId ?? sdk.instanceId,
    accessToken: access_token,
  };
}

function startMock(params: URLSearchParams): Session {
  // id stabile per scheda: apri più schede per simulare più giocatori
  let id = sessionStorage.getItem('mockId');
  if (!id) {
    id = `mock-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem('mockId', id);
  }
  return {
    mode: 'mock',
    user: { id, name: params.get('name') ?? id },
    room: params.get('room') ?? 'local-dev',
    gang: `mock-${params.get('room') ?? 'local-dev'}`,
  };
}
