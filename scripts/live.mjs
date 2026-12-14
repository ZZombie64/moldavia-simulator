// Versione per Discord: build e server di produzione su una porta sua, con un salvataggio suo
// (server/data/live) e senza utenti finti. Convive con `npm run dev`.
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
try {
  process.loadEnvFile(`${root}.env`);
} catch {
  // niente .env: valgono le variabili del sistema
}
const missing = ['VITE_DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET'].filter(
  (k) => !process.env[k]?.trim(),
);
if (missing.length) {
  console.error(`Nel file .env manca: ${missing.join(', ')} (vedi README, «Metterlo su Discord»).`);
  process.exit(1);
}
const built = spawnSync('npm run build', { cwd: root, stdio: 'inherit', shell: true });
if (built.status) process.exit(built.status);
const env = {
  ...process.env,
  SERVER_PORT: process.env.LIVE_PORT ?? '8787',
  ALLOW_MOCK_AUTH: 'false',
  DATA_DIR: process.env.DATA_DIR ?? `${root}server/data/live`,
};
// se il server cade riparte da solo; se muore appena nato c'è un guasto vero (per esempio la porta
// occupata da un'altra copia) e ci si ferma
const run = () => {
  const born = Date.now();
  spawn(process.execPath, ['dist/index.js'], { cwd: `${root}server`, stdio: 'inherit', env }).on(
    'exit',
    (code) => {
      if (Date.now() - born < 10_000) process.exit(code || 1);
      console.error(`Server caduto (codice ${code}): riparte fra 3 secondi.`);
      setTimeout(run, 3000);
    },
  );
};
run();
