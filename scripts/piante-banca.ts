// Le piante della banca viste dall'alto, in testo: `npx tsx scripts/piante-banca.ts 1 2 3`; senza numeri, quante ne vengono
// di ogni disegno e quanto ci mette a farle
import { assaultSides, bankFree, bankPlan, bankTrouble, roomAt, breachFoot } from '../shared/src';

const seeds = process.argv.slice(2).map(Number);
for (const seed of seeds) {
  const p = bankPlan(seed);
  console.log(
    `\n# ${seed}: ${p.shape}, guardie ${p.guards.length}, guai: ${bankTrouble(p) ?? 'nessuno'}`,
  );
  for (const d of ['blindata', 'caveau'] as const)
    console.log(`  ${d}: ${assaultSides(p, d).join('  ')}`);
  const mark = new Map<string, string>();
  const put = (x: number, z: number, c: string) =>
    mark.set(`${Math.round(x * 2)},${Math.round(z)}`, c);
  for (const c of p.covers) put(c.x, c.z, c.h < 1.2 ? 'n' : 'H');
  for (const d of p.doors)
    if (d.id !== 'bancone')
      put(
        d.x,
        d.z,
        {
          passaggio: ' ',
          cancello: 'G',
          fuoco: 'F',
          blindata: 'B',
          caveau: 'C',
          strada: 'S',
          retro: 'R',
          banco: 'b',
        }[d.id],
      );
  for (const b of p.breaches) put(breachFoot(b).x, breachFoot(b).z, b.kind === 'grata' ? '@' : '%');
  p.piles.forEach((q) => put(q.x, q.z, '$'));
  put(p.teca.x, p.teca.z, 'T');
  p.telecamere.forEach((q) => put(q.x + Math.cos(q.yaw) * 0.6, q.z - Math.sin(q.yaw) * 0.6, 'o'));
  p.leve.forEach((q) => put(q.x + Math.cos(q.yaw) * 0.6, q.z - Math.sin(q.yaw) * 0.6, 'L'));
  for (let z = 20; z >= -20; z--) {
    let s = '';
    for (let x = -17; x <= 17; x += 0.5) {
      const m = mark.get(`${Math.round(x * 2)},${z}`);
      const wall = p.walls.some(
        (w) => x > w.x0 - 0.12 && x < w.x1 + 0.12 && z > w.z0 - 0.4 && z < w.z1 + 0.4,
      );
      s +=
        m ??
        (wall
          ? '#'
          : !roomAt(p, x, z)
            ? ':'
            : bankFree(p, ['banco', 'cancello', 'fuoco', 'blindata', 'caveau'], { x, z }, 0)
              ? '.'
              : ',');
    }
    console.log(s);
  }
  console.log(p.rooms.map((r) => `${r.id} ${r.x0}..${r.x1} ${r.z0}..${r.z1}`).join(' | '));
}
if (!seeds.length) {
  const n: Record<string, number> = {};
  const t0 = performance.now();
  let worst = 0;
  const bad: string[] = [];
  for (let s = 1; s <= 400; s++) {
    const t = performance.now();
    const p = bankPlan(s);
    worst = Math.max(worst, performance.now() - t);
    n[p.shape] = (n[p.shape] ?? 0) + 1;
    const why = bankTrouble(p);
    if (why) bad.push(`${s} ${p.shape}: ${why}`);
  }
  console.log(
    n,
    `in media ${((performance.now() - t0) / 400).toFixed(1)} ms, la peggiore ${worst.toFixed(0)}`,
    bad,
  );
}
