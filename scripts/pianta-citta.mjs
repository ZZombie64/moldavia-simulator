// Disegna la pianta del quartiere (client/src/world/city/pianta.json → docs/mappa/pianta-nuova.svg) e la controlla:
// palazzi sulle strade o troppo vicini, portoni bloccati o senza stradina, strade staccate, distanze dalla base.
// Uso: node scripts/pianta-citta.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const DIR = new URL('../docs/mappa/', import.meta.url);
const plan = JSON.parse(
  readFileSync(new URL('../client/src/world/city/pianta.json', import.meta.url), 'utf8'),
);
const { half, edifici, luoghi, linee } = plan;
const stradine = plan.stradine.map((r) => ({ ...r, marciapiede: 0, piccola: true }));
const vie = plan.strade;
const strade = [...vie, ...stradine];
const errors = [];
const warn = (s) => errors.push(s);
const name = (b) => `${b.id}${b.nome ? ` (${b.nome})` : ''}`;

// ---- geometria
/** porta il punto nel sistema del palazzo (yaw in gradi, orario visto dall'alto) */
const local = (b, x, z) => {
  const a = ((b.yaw ?? 0) * Math.PI) / 180;
  const dx = x - b.x;
  const dz = z - b.z;
  return [dx * Math.cos(a) + dz * Math.sin(a), -dx * Math.sin(a) + dz * Math.cos(a)];
};
const world = (b, lx, lz) => {
  const a = ((b.yaw ?? 0) * Math.PI) / 180;
  return [b.x + lx * Math.cos(a) - lz * Math.sin(a), b.z + lx * Math.sin(a) + lz * Math.cos(a)];
};
const away = (b, x, z) => {
  const [lx, lz] = local(b, x, z);
  return Math.hypot(Math.max(0, Math.abs(lx) - b.w / 2), Math.max(0, Math.abs(lz) - b.d / 2));
};
/** punti sul bordo, uno ogni metro circa */
const rim = (b) => {
  const out = [];
  for (let i = 0; i <= Math.ceil(b.w); i++)
    for (const s of [-1, 1])
      out.push(world(b, -b.w / 2 + (i * b.w) / Math.ceil(b.w), (s * b.d) / 2));
  for (let i = 0; i <= Math.ceil(b.d); i++)
    for (const s of [-1, 1])
      out.push(world(b, (s * b.w) / 2, -b.d / 2 + (i * b.d) / Math.ceil(b.d)));
  return out;
};
const toSeg = ([x, z], [ax, az], [bx, bz]) => {
  const t = Math.max(
    0,
    Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)),
  );
  return { d: Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)), t };
};
const toLine = (q, p) => Math.min(...p.slice(1).map((b, i) => toSeg(q, p[i], b).d));
const NORMAL = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
/** davanti alla porta, a `far` metri dal muro */
const front = (b, far) => {
  const [nx, nz] = NORMAL[b.lato];
  return world(b, nx * (b.w / 2 + far) + (b.porta ?? 0), nz * (b.d / 2 + far));
};

// ---- controlli
for (const b of edifici) {
  const pts = rim(b);
  if (pts.some(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > half - 12))
    warn(`${name(b)}: troppo vicino al bordo`);
  for (const r of strade) {
    const gap = Math.min(...pts.map((q) => toLine(q, r.p))) - r.w / 2 - r.marciapiede;
    if (gap < 1.5) warn(`${name(b)}: a ${gap.toFixed(1)} m da «${r.nome}»`);
  }
  for (const l of linee) {
    const gap = Math.min(...pts.map((q) => toLine(q, l.p))) - l.w / 2;
    if (gap < 1 && l.tipo !== 'tubi') warn(`${name(b)}: sopra «${l.nome}»`);
  }
  for (const o of edifici) {
    if (o.id <= b.id) continue;
    const gap = Math.min(
      ...pts.map(([x, z]) => away(o, x, z)),
      ...rim(o).map(([x, z]) => away(b, x, z)),
    );
    if (gap < 6) warn(`${name(b)} e ${name(o)}: solo ${gap.toFixed(1)} m fra loro`);
  }
  // porta libera per 6 metri, e dritto chi ha un interno
  if (b.tipo === 'box' || b.tipo === 'casetta') continue;
  for (let far = 1; far <= 6; far++) {
    const [x, z] = front(b, far);
    const hit = edifici.find((o) => o !== b && away(o, x, z) < 0.5);
    if (hit) warn(`${name(b)}: la porta dà su ${name(hit)}`);
  }
  const near = Math.min(
    ...strade.map((r) => toLine(front(b, 0), r.p) - r.w / 2 - r.marciapiede),
    ...luoghi.filter((l) => l.tipo === 'piazza').map((l) => away(l, ...front(b, 0))),
  );
  if (near > 12) warn(`${name(b)}: la strada più vicina al portone è a ${near.toFixed(1)} m`);
  if (['base', 'apribile', 'negozio'].includes(b.tipo) && b.yaw)
    warn(`${name(b)}: ha un interno, deve stare dritto`);
  if (b.tipo === 'apribile' && (b.lato !== 's' || b.d !== 12))
    warn(`${name(b)}: portone a sud e 12 m di profondità`);
}
const nums = edifici.flatMap((b) => (b.num ? [b.num] : []));
if (new Set(nums).size !== nums.length) warn('due palazzi con lo stesso numero');

// grafo delle strade: un nodo ogni vertice, uniti dove una strada tocca l'altra
const nodes = [];
const edges = [];
const at = (q) => {
  let i = nodes.findIndex((n) => Math.hypot(n[0] - q[0], n[1] - q[1]) < 0.6);
  if (i < 0) i = nodes.push(q) - 1;
  return i;
};
for (const r of strade)
  r.p.slice(1).forEach((b, i) => {
    const a = r.p[i];
    const cuts = strade
      .filter((o) => o !== r)
      .flatMap((o) => [o.p[0], o.p.at(-1)])
      .map((q) => ({ q, ...toSeg(q, a, b) }))
      .filter((c) => c.d < 2.6 && c.t > 0.001 && c.t < 0.999)
      .sort((p, q) => p.t - q.t)
      .map((c) => c.q);
    const chain = [a, ...cuts, b].map(at);
    chain.slice(1).forEach((v, k) => {
      const u = chain[k];
      edges.push([
        u,
        v,
        Math.hypot(nodes[u][0] - nodes[v][0], nodes[u][1] - nodes[v][1]),
        r.piccola,
      ]);
    });
  });
const reach = (s) => {
  const dist = nodes.map(() => Infinity);
  dist[s] = 0;
  for (let k = 0; k < nodes.length; k++)
    for (const [u, v, l] of edges) {
      dist[v] = Math.min(dist[v], dist[u] + l);
      dist[u] = Math.min(dist[u], dist[v] + l);
    }
  return dist;
};
const home = at(strade.find((r) => r.id === 'piazzale').p[0]);
const dist = reach(home);
nodes.forEach((n, i) => {
  if (!Number.isFinite(dist[i])) warn(`strada staccata dalle altre in ${n}`);
  const deg = edges.filter((e) => e[0] === i || e[1] === i).length;
  const edge = Math.max(Math.abs(n[0]), Math.abs(n[1])) >= half;
  const lane = edges.some((e) => e[3] && (e[0] === i || e[1] === i)); // le stradine possono finire nel nulla
  if (deg < 2 && !edge && !lane) warn(`strada senza uscita in ${n}`);
});
const exits = nodes.filter((n) => Math.max(Math.abs(n[0]), Math.abs(n[1])) >= half).length;
/** dal garage al portone: in macchina, poi gli ultimi metri a piedi */
const drive = (b) => {
  const q = front(b, 2);
  return Math.min(
    ...edges.map(([u, v, l]) => {
      const s = toSeg(q, nodes[u], nodes[v]);
      if (s.d > 25) return Infinity;
      return Math.min(dist[u] + s.t * l, dist[v] + (1 - s.t) * l) + s.d;
    }),
  );
};
const list = (tipo) =>
  edifici.filter((b) => b.tipo === tipo).map((b) => ({ b, m: Math.round(drive(b)) }));
console.log(
  `${edifici.length} edifici, ${exits} uscite, ${Math.round(edges.reduce((s, e) => s + (e[3] ? 0 : e[2]), 0))} m di strade, ${Math.round(edges.reduce((s, e) => s + (e[3] ? e[2] : 0), 0))} m di stradine`,
);
console.log(
  'dalla base ai palazzi da svaligiare:',
  list('apribile')
    .map(({ b, m }) => `${b.num}: ${m} m`)
    .join(', '),
);
console.log(
  'dalla base ai negozi:',
  list('negozio')
    .map(({ b, m }) => `${b.nome}: ${m} m`)
    .join(', '),
);
console.log(errors.length ? `DA SISTEMARE\n- ${errors.join('\n- ')}` : 'nessun problema');
process.exitCode = errors.length ? 1 : 0;

// ---- disegno
const COLORS = {
  base: '#c62828',
  apribile: '#e08a2b',
  chiuso: '#8a8378',
  torre: '#6f6a63',
  negozio: '#2f7fb5',
  speciale: '#7d4fa0',
  box: '#b3aea2',
  casetta: '#b5694a',
};
const PLACE = {
  piazza: '#d8cfb8',
  cortile: '#b9c98f',
  alberi: '#93ad6b',
  campo: '#a5bf78',
  cantiere: '#cdb993',
  spiaggia: '#e3d29a',
};
const LINE = { acqua: '#7fb0bd', tubi: '#c9b037', sentiero: '#a88d63' };
const path = (p) => p.map((q, i) => `${i ? 'L' : 'M'}${q[0]} ${q[1]}`).join('');
const stroke = (p, w, c, extra = '') =>
  `<path d="${path(p)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${extra}/>`;
const label = (x, z, t, size, c = '#222', extra = '') =>
  `<text x="${x}" y="${z}" font-size="${size}" fill="${c}" text-anchor="middle" dominant-baseline="central" ${extra}>${t}</text>`;
const halo = 'stroke="#fff" stroke-width="1.6" paint-order="stroke" stroke-linejoin="round"';
const svg = [];
svg.push(
  `<rect x="${-half}" y="${-half}" width="${half * 2}" height="${half * 2}" fill="#c9d4a3"/>`,
);
for (const l of luoghi)
  svg.push(
    `<rect x="${l.x - l.w / 2}" y="${l.z - l.d / 2}" width="${l.w}" height="${l.d}" rx="5" fill="${PLACE[l.tipo]}"/>`,
  );
for (const l of linee.filter((l) => l.tipo !== 'tubi'))
  svg.push(stroke(l.p, l.w, LINE[l.tipo], l.tipo === 'sentiero' ? 'stroke-dasharray="4 2"' : ''));
for (const r of stradine) svg.push(stroke(r.p, r.w, r.terra ? '#a3875a' : '#77736b'));
for (const r of vie) if (r.marciapiede) svg.push(stroke(r.p, r.w + r.marciapiede * 2, '#a9a59a'));
for (const r of vie) svg.push(stroke(r.p, r.w, r.terra ? '#b79a6c' : '#4b4b4f'));
svg.push(stroke(vie[0].p, 0.5, '#e9dfae', 'stroke-dasharray="4 4"'));
for (const l of linee.filter((l) => l.tipo === 'tubi')) svg.push(stroke(l.p, l.w, LINE.tubi));
for (const b of edifici) {
  svg.push(
    `<rect x="${b.x - b.w / 2}" y="${b.z - b.d / 2}" width="${b.w}" height="${b.d}" transform="rotate(${b.yaw ?? 0} ${b.x} ${b.z})" fill="${COLORS[b.tipo]}" stroke="#2b2926" stroke-width="0.8"/>`,
  );
  if (b.tipo !== 'box' && b.tipo !== 'casetta') {
    const [x, z] = front(b, 1.6);
    svg.push(`<circle cx="${x}" cy="${z}" r="1.7" fill="#111"/>`);
  }
  if (b.num) svg.push(label(b.x, b.z, b.num, 9, '#fff', 'font-weight="700"'));
}
for (const b of edifici)
  if (b.nome && b.tipo !== 'base') svg.push(label(b.x, b.z, b.nome, 5, '#111', halo));
for (const l of [...luoghi])
  svg.push(label(l.x, l.z, l.nome, 5, '#3d4a22', `font-style="italic" ${halo}`));
for (const r of vie.filter((r) => r.marciapiede)) {
  const k = Math.floor((r.p.length - 1) / 2);
  const [a, b] = [r.p[k], r.p[k + 1]];
  let ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  if (Math.abs(ang) > 90) ang += 180;
  const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  svg.push(label(x, z, r.nome, 4.6, '#fff', `transform="rotate(${ang} ${x} ${z})"`));
}
const legend = [
  ['base', 'Palazzo della banda'],
  ['apribile', 'Palazzi da svaligiare'],
  ['chiuso', 'Palazzi chiusi'],
  ['torre', 'Torri chiuse'],
  ['negozio', 'Negozi (interno)'],
  ['speciale', 'Edifici speciali'],
  ['casetta', 'Casette'],
  ['box', 'Box auto'],
];
legend.forEach(([t, n], i) => {
  const x = -half + 4 + (i % 4) * 95;
  const y = half + 9 + Math.floor(i / 4) * 11;
  svg.push(
    `<rect x="${x}" y="${y - 3.5}" width="9" height="7" fill="${COLORS[t]}" stroke="#2b2926" stroke-width="0.6"/><text x="${x + 12}" y="${y}" font-size="6.5" fill="#222" dominant-baseline="central">${n}</text>`,
  );
});
svg.push(
  `<path d="M${half - 60} ${half - 8}h50" stroke="#111" stroke-width="1.4"/>`,
  label(half - 35, half - 13, '50 m', 6, '#111', halo),
  label(half - 12, -half + 18, 'N ↑', 9, '#111', halo),
);
writeFileSync(
  new URL('pianta-nuova.svg', DIR),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-half - 4} ${-half - 4} ${half * 2 + 8} ${half * 2 + 36}" width="1200" font-family="Arial, sans-serif"><rect x="${-half - 4}" y="${-half - 4}" width="${half * 2 + 8}" height="${half * 2 + 36}" fill="#fff"/>${svg.join('\n')}</svg>\n`,
);
