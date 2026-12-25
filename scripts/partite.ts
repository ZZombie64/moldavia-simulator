// Quanto è dura la banca con l'allarme: tante partite finte per ogni numero di giocatori (server/test/partite.ts).
//   npx tsx scripts/partite.ts [partite] [bravura] [numeri, per esempio 1,3] [danno per colpo, per provarne un altro]
import { BANK_DMG } from '../shared/src';
import { table } from '../server/test/partite';

const [games = '60', skill = '1', crews = '1,2,3,4,5', dmg] = process.argv.slice(2);
if (dmg) BANK_DMG.fill(Number(dmg));
console.table(table(Number(games), Number(skill), crews.split(',').map(Number)));
