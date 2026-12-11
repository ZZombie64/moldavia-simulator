import { env } from './env.js';

export interface DiscordUser {
  id: string;
  name: string;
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

/** Verifica un access token chiedendo a Discord chi è l'utente. */
export async function fetchUser(accessToken: string): Promise<DiscordUser> {
  const res = await fetch('https://discord.com/api/users/@me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`invalid access token: ${res.status}`);
  const u = (await res.json()) as { id: string; username: string; global_name: string | null };
  return { id: u.id, name: u.global_name ?? u.username };
}
