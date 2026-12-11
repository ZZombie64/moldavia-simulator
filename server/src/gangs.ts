import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { GangState } from '@game/shared';

// Progressione della banda, una per server Discord: soldi, notti, acquisti.
// Per ora un file JSON accanto al server; basta finché gira un solo processo.

const dir = fileURLToPath(new URL('../data/', import.meta.url));
const file = `${dir}gangs.json`;
let gangs: Record<string, GangState> = {};
try {
  if (existsSync(file)) gangs = JSON.parse(readFileSync(file, 'utf8')) as Record<string, GangState>;
} catch (err) {
  console.error('gangs.json illeggibile, si riparte da zero', err);
}

export function loadGang(key: string): GangState {
  return (gangs[key] ??= { money: 0, nights: 0, upgrades: [] });
}

export function saveGangs() {
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(gangs, null, 2));
  } catch (err) {
    console.error('salvataggio della banda fallito', err);
  }
}
