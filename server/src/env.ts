// Le impostazioni del server, lette al momento da process.env: con Node le mette lì il .env (index.ts),
// su Cloudflare le variabili e i secret del Worker (nodejs_compat le copia in process.env).
export const env = {
  get port() {
    return Number(process.env.SERVER_PORT ?? 3001);
  },
  get clientId() {
    return process.env.VITE_DISCORD_CLIENT_ID ?? '';
  },
  get clientSecret() {
    return process.env.DISCORD_CLIENT_SECRET ?? '';
  },
  /** il token del bot dell'app: serve a chiedere a Discord da quale server arriva una partita (instanceGang) */
  get botToken() {
    return process.env.DISCORD_BOT_TOKEN ?? '';
  },
  get allowMockAuth() {
    return process.env.ALLOW_MOCK_AUTH === 'true';
  },
};
