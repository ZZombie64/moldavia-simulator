// Chiede il Client Secret di Discord e lo scrive nel .env senza mostrarlo a schermo.
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const file = process.argv[2] ?? fileURLToPath(new URL('../.env', import.meta.url));
const muted = new Writable({ write: (_c, _e, done) => done() });
const rl = createInterface({ input: process.stdin, output: muted, terminal: process.stdin.isTTY });
const ask = () =>
  console.log(
    '\nIncolla qui il Client Secret (tasto destro o Ctrl+V) e premi Invio. Non si vede mentre incolli.',
  );
ask();
rl.on('line', (line) => {
  const secret = line.trim();
  if (!/^(?!\d+$)[\w-]{20,64}$/.test(secret)) {
    console.log('Non sembra il Client Secret: copialo dal pulsante blu su Discord e riprova.');
    return ask();
  }
  const env = readFileSync(file, 'utf8');
  writeFileSync(
    file,
    env.replace(/^DISCORD_CLIENT_SECRET=.*$/m, () => `DISCORD_CLIENT_SECRET=${secret}`),
  );
  console.log('Secret salvato.');
  rl.close();
});
rl.on('SIGINT', () => process.exit(1));
