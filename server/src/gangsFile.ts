import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { GangStore } from './gangs.js';

// Il salvataggio delle bande come file JSON accanto al server (solo con Node: in locale e npm run live).
export function gangFile(): GangStore {
  const dir = process.env.DATA_DIR
    ? `${process.env.DATA_DIR}/`
    : fileURLToPath(new URL('../data/', import.meta.url));
  const file = `${dir}gangs.json`;
  return {
    read: () => (existsSync(file) ? readFileSync(file, 'utf8') : null),
    write(json) {
      mkdirSync(dir, { recursive: true });
      // prima accanto, poi al suo posto: se il server muore a metà, il file buono resta intero
      writeFileSync(`${file}.tmp`, json);
      renameSync(`${file}.tmp`, file);
    },
    broken: () => renameSync(file, `${file}.rotto`),
  };
}
