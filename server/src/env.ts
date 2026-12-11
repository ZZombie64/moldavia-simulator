import { fileURLToPath } from 'node:url';

// Il .env sta nella root del monorepo (lo legge anche Vite).
try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
} catch {
  // nessun .env: si usano le variabili d'ambiente del sistema
}

export const env = {
  port: Number(process.env.SERVER_PORT ?? 3001),
  clientId: process.env.VITE_DISCORD_CLIENT_ID ?? '',
  clientSecret: process.env.DISCORD_CLIENT_SECRET ?? '',
  allowMockAuth: process.env.ALLOW_MOCK_AUTH === 'true',
};
