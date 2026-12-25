import { env } from './env.js';

export interface DiscordUser {
  id: string;
  name: string;
}

/** Discord non ha risposto, o ha detto di aspettare: chi entra può riprovare fra poco */
export class DiscordBusy extends Error {}

/** una domanda a Discord: se non risponde o è lui ad avere problemi è un DiscordBusy, non un no */
async function ask(path: string, authorization: string): Promise<Response> {
  const res = await fetch(`https://discord.com/api/${path}`, {
    headers: { Authorization: authorization },
    signal: AbortSignal.timeout(8000),
  }).catch((err: unknown) => {
    throw new DiscordBusy(`discord unreachable: ${String(err)}`);
  });
  if (res.status === 429 || res.status >= 500)
    throw new DiscordBusy(`discord unavailable: ${res.status}`);
  return res;
}

/** Scambia il `code` ottenuto da authorize() con un access token. Il secret resta qui. */
export async function exchangeCode(code: string): Promise<string> {
  const res = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.clientId,
      client_secret: env.clientSecret,
      grant_type: 'authorization_code',
      code,
    }),
  });
  if (!res.ok) throw new Error(`token exchange failed: ${res.status}`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

/** Verifica un access token chiedendo a Discord chi è l'utente. Vale solo se è stato dato alla nostra app. */
export async function fetchUser(accessToken: string): Promise<DiscordUser> {
  const res = await ask('oauth2/@me', `Bearer ${accessToken}`);
  if (!res.ok) throw new Error(`invalid access token: ${res.status}`);
  const { application, user: u } = (await res.json()) as {
    application: { id: string };
    user?: { id: string; username: string; global_name: string | null };
  };
  if (application.id !== env.clientId || !u) throw new Error('access token of another app');
  return { id: u.id, name: u.global_name ?? u.username };
}

/**
 * La banda di una partita, detta da Discord: il server (o la chat privata) dove è aperta. null: quella partita non
 * esiste. undefined: non si può chiedere (manca il token del bot, o è sbagliato), e vale quello che dice il client.
 */
export async function instanceGang(instance: string): Promise<string | null | undefined> {
  if (!env.botToken) return undefined;
  const res = await ask(
    `applications/${env.clientId}/activity-instances/${encodeURIComponent(instance)}`,
    `Bot ${env.botToken}`,
  );
  if (res.status === 401 || res.status === 403) {
    console.error(`DISCORD_BOT_TOKEN non valido (${res.status}): la banda non si può controllare`);
    return undefined;
  }
  if (!res.ok) return null;
  const { location } = (await res.json()) as {
    location: { channel_id: string; guild_id?: string | null };
  };
  return location.guild_id ?? location.channel_id;
}
