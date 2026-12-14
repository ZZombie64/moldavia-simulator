import { DiscordSDK } from '@discord/embedded-app-sdk';

/** dentro Discord la pagina può parlare solo col nostro server: niente YouTube, niente altri siti */
export const inDiscord = new URLSearchParams(location.search).has('frame_id');

/** apre una pagina nel browser vero (dentro Discord lo fa Discord, dopo aver chiesto) */
export let openLink = (url: string) => void window.open(url, '_blank', 'noopener');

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
  return inDiscord ? startDiscord() : startMock(params);
}

async function startDiscord(): Promise<Session> {
  const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID;
  const sdk = new DiscordSDK(clientId);
  await sdk.ready();
  openLink = (url) => void sdk.commands.openExternalLink({ url }).catch(() => {});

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

/**
 * Un id stabile per scheda: con ?name=X è sempre lo stesso (borse e attrezzi sono salvati per
 * giocatore), altrimenti la prima scheda è mock-1, la seconda mock-2… Il posto resta preso finché la
 * scheda è aperta.
 */
async function mockSlot(): Promise<string> {
  for (let n = 1; navigator.locks && n <= 9; n++) {
    const got = await new Promise<boolean>((res) => {
      void navigator.locks.request(`banda-scheda-${n}`, { ifAvailable: true }, (lock) => {
        res(!!lock);
        return lock ? new Promise<void>(() => {}) : undefined;
      });
    });
    if (got) return `mock-${n}`;
  }
  return `mock-${Math.random().toString(36).slice(2, 8)}`;
}

async function startMock(params: URLSearchParams): Promise<Session> {
  const name = params.get('name');
  const id = name ? `mock-${name}` : await mockSlot();
  return {
    mode: 'mock',
    user: { id, name: name ?? id },
    room: params.get('room') ?? 'local-dev',
    gang: `mock-${params.get('room') ?? 'local-dev'}`,
  };
}
