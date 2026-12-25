// Il carattere della videocamera (client/src/ui/videocamera*.ttf, normale e grassetto), disegnato qui a puntini come nei circuiti delle
// videocamere degli anni '90: niente di scaricato. Si rifà con: node scripts/carattere-videocamera.mjs
//
// Ogni segno è una griglia: 7 righe sopra la riga di scrittura (le minuscole ne usano 5) e, dopo «_», quelle che
// scendono sotto. Largo quanto serve, più un puntino vuoto. Le scalette in diagonale si smussano di mezzo puntino,
// come faceva il chip. 10 puntini = la grandezza del carattere: a 20px un puntino è 2px, a 30px è 3px.
import { writeFileSync } from 'node:fs';

const GLYPHS = {
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.###. #...# #.... #.... #.... #...# .###.',
  D: '####. #...# #...# #...# #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####',
  F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .###.',
  H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '### .#. .#. .#. .#. .#. ###',
  J: '..### ...#. ...#. ...#. ...#. #..#. .##..',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
  L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
  N: '#...# ##..# ##..# #.#.# #..## #..## #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.',
  X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
  Z: '##### ....# ...#. ..#.. .#... #.... #####',
  0: '.###. #...# #...# #...# #...# #...# .###.',
  1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
  2: '.###. #...# ....# ...#. ..#.. .#... #####',
  3: '##### ...#. ..#.. ...#. ....# #...# .###.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.',
  5: '##### #.... ####. ....# ....# #...# .###.',
  6: '..##. .#... #.... ####. #...# #...# .###.',
  7: '##### ....# ...#. ..#.. .#... .#... .#...',
  8: '.###. #...# #...# .###. #...# #...# .###.',
  9: '.###. #...# #...# .#### ....# ...#. .##..',
  a: '.###. ....# .#### #...# .####',
  b: '#.... #.... ####. #...# #...# #...# ####.',
  c: '.###. #...# #.... #...# .###.',
  d: '....# ....# .#### #...# #...# #...# .####',
  e: '.###. #...# ##### #.... .###.',
  f: '..## .#.. #### .#.. .#.. .#.. .#..',
  g: '.#### #...# #...# #...# .#### _ ....# .###.',
  h: '#.... #.... ####. #...# #...# #...# #...#',
  i: '.#. ... ##. .#. .#. .#. ###',
  ı: '##. .#. .#. .#. ###',
  j: '...# .... ..## ...# ...# ...# ...# _ #..# .##.',
  k: '#... #... #..# #.#. ##.. #.#. #..#',
  l: '##. .#. .#. .#. .#. .#. ###',
  m: '####. #.#.# #.#.# #.#.# #.#.#',
  n: '####. #...# #...# #...# #...#',
  o: '.###. #...# #...# #...# .###.',
  p: '####. #...# #...# #...# ####. _ #.... #....',
  q: '.#### #...# #...# #...# .#### _ ....# ....#',
  r: '#.## ##.. #... #... #...',
  s: '.#### #.... .###. ....# ####.',
  t: '.#.. .#.. #### .#.. .#.. .#.. ..##',
  u: '#...# #...# #...# #...# .####',
  v: '#...# #...# #...# .#.#. ..#..',
  w: '#.#.# #.#.# #.#.# #.#.# .#.#.',
  x: '#...# .#.#. ..#.. .#.#. #...#',
  y: '#...# #...# #...# #...# .#### _ ....# .###.',
  z: '##### ...#. ..#.. .#... #####',
  '.': '## ##',
  ',': '## ## _ .# #.',
  ':': '## ## .. ## ##',
  ';': '## ## .. ## ## _ .# #.',
  '!': '## ## ## ## .. ## ##',
  '¡': '## ## .. ## ## ## ##',
  '?': '.###. #...# ....# ..##. ..#.. ..... ..#..',
  '¿': '..#.. ..... ..#.. .##.. #.... #...# .###.',
  "'": '# # . . . . .',
  '"': '#.# #.# ... ... ... ... ...',
  '’': '## ## .# #. .. .. ..',
  '‘': '.# #. ## ## .. .. ..',
  '”': '##.## ##.## .#..# #..#. ..... ..... .....',
  '“': '.#..# #..#. ##.## ##.## ..... ..... .....',
  '«': '..#..# .#..#. #..#.. .#..#. ..#..#',
  '»': '#..#.. .#..#. ..#..# .#..#. #..#..',
  '‹': '..# .#. #.. .#. ..#',
  '›': '#.. .#. ..# .#. #..',
  '-': '#### .... ....',
  '–': '##### ..... .....',
  '−': '##### ..... .....',
  '—': '####### ....... .......',
  _: '..... _ #####',
  '/': '....# ....# ...#. ..#.. .#... #.... #....',
  '\\': '#.... #.... .#... ..#.. ...#. ....# ....#',
  '|': '# # # # # # # _ #',
  '(': '.## ##. #.. #.. #.. ##. .##',
  ')': '##. .## ..# ..# ..# .## ##.',
  '[': '### #.. #.. #.. #.. #.. ###',
  ']': '### ..# ..# ..# ..# ..# ###',
  '{': '..## .#.. .#.. #... .#.. .#.. ..##',
  '}': '##.. ..#. ..#. ...# ..#. ..#. ##..',
  '<': '...# ..#. .#.. #... .#.. ..#. ...#',
  '>': '#... .#.. ..#. ...# ..#. .#.. #...',
  '+': '..#.. ..#.. ##### ..#.. ..#.. .....',
  '=': '##### ..... ##### .....',
  '*': '#.#.# .###. ##### .###. #.#.# .....',
  '×': '#...# .#.#. ..#.. .#.#. #...# .....',
  '%': '##..# ##..# ...#. ..#.. .#... #..## #..##',
  '&': '.##.. #..#. #..#. .##.. #.#.# #..#. .##.#',
  '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.',
  '@': '.###. #...# #.### #.#.# #.### #.... .####',
  $: '..#.. .#### #.#.. .###. ..#.# ####. ..#..',
  '^': '..#.. .#.#. #...# ..... ..... ..... .....',
  '~': '.##.# #.##. ..... .....',
  '`': '#. .# .. .. .. .. ..',
  '°': '.##. #..# #..# .##. .... .... ....',
  '·': '## ## .. ..',
  '•': '.##. #### #### .##. ....',
  '…': '##.##.## ##.##.##',
  '≈': '.##.# #.##. ..... .##.# #.##. .....',
  '€': '..### .#... ####. .#... ####. .#... ..###',
  '▶': '##..... ####... ######. ####### ######. ####... ##.....',
  '◀': '.....## ...#### .###### ####### .###### ...#### .....##',
  '▲': '...#... ...#... ..###.. ..###.. .#####. .#####. #######',
  '▼': '####### .#####. .#####. ..###.. ..###.. ...#... ...#...',
  '●': '.###. ##### ##### ##### ##### .###. .....',
  '○': '.###. #...# #...# #...# #...# .###. .....',
  '◐': '..###.. .###..# ####..# ####..# ####..# .###..# ..###..',
  '★': '...#... ...#... ####### .#####. ..###.. .##.##. ##...##',
  '☆': '...#... ..#.#.. ###.### .#...#. ..#.#.. .#.#.#. ##...##',
  '✔': '......# .....## #...##. ##.##.. .###... ..#.... .......',
  '✓': '......# .....## #...##. ##.##.. .###... ..#.... .......',
  '♫': '..##### ..#...# ..#...# ..#...# .##..## ###.### ##..##.',
  '▮': '##### ##### ##### ##### ##### ##### #####',
  '▯': '##### #...# #...# #...# #...# #...# #####',
  '■': '##### ##### ##### ##### ##### ##### #####',
  '□': '##### #...# #...# #...# #...# #...# #####',
  '⚡': '...## ..##. .##.. ##### ..##. .##.. ##...',
  ' ': '...',
  '\u00a0': '...',
};
/** accenti: due righe, messe sopra la lettera con un puntino di stacco (mezzo, sulle maiuscole) */
const MARKS = {
  grave: '.#... ..#..',
  acuto: '...#. ..#..',
  tilde: '.##.# #.##.',
  dieresi: '..... .#.#.',
  tondo: '#...# .###.',
  circonflesso: '..#.. .#.#.',
};
const ACCENTS = {
  grave: 'ÀAàaÈEèeÌIìıÒOòoÙUùu',
  acuto: 'ÁAáaÉEéeÍIíıÓOóoÚUúu',
  tilde: 'ÑNñnÃAãaÕOõo',
  dieresi: 'ÄAäaËEëeÏIïıÖOöoÜUüu',
  tondo: 'ĂAăa',
  circonflesso: 'ÂAâaÊEêeÎIîıÔOôoÛUûu',
};

/** i puntini accesi, a mezzi puntini: «x,y» dal basso a sinistra della riga di scrittura */
function dots(text, lift = 0) {
  const [up, down = ''] = text.split(' _ ');
  const rows = up.split(' '),
    low = down ? down.split(' ') : [];
  const on = new Set();
  const w = Math.max(...[...rows, ...low].map((r) => r.length));
  const add = (r, y) => [...r].forEach((c, x) => c === '#' && on.add(`${x},${y}`));
  rows.forEach((r, i) => add(r, rows.length - 1 - i));
  low.forEach((r, i) => add(r, -1 - i));
  const half = new Set();
  const fill = (x, y) => half.add(`${x},${y + lift}`);
  for (const k of on) {
    const [x, y] = k.split(',').map(Number);
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ])
      fill(2 * x + a, 2 * y + b);
    // la scaletta: due puntini che si toccano solo d'angolo si uniscono con mezzo puntino per parte
    for (const s of [-1, 1])
      if (on.has(`${x + s},${y + 1}`) && !on.has(`${x + s},${y}`) && !on.has(`${x},${y + 1}`)) {
        fill(s > 0 ? 2 * x + 2 : 2 * x - 1, 2 * y + 1);
        fill(s > 0 ? 2 * x + 1 : 2 * x, 2 * y + 2);
      }
  }
  return { half, w };
}

/** il contorno: i lati fra pieno e vuoto, in fila, col pieno a destra */
function outline(half) {
  const from = new Map();
  const edge = (a, b) => from.set(a, [...(from.get(a) ?? []), b]);
  for (const k of half) {
    const [x, y] = k.split(',').map(Number);
    if (!half.has(`${x},${y + 1}`)) edge(`${x},${y + 1}`, `${x + 1},${y + 1}`);
    if (!half.has(`${x + 1},${y}`)) edge(`${x + 1},${y + 1}`, `${x + 1},${y}`);
    if (!half.has(`${x},${y - 1}`)) edge(`${x + 1},${y}`, `${x},${y}`);
    if (!half.has(`${x - 1},${y}`)) edge(`${x},${y}`, `${x},${y + 1}`);
  }
  const loops = [];
  while (from.size) {
    const start = from.keys().next().value;
    const pts = [];
    let at = start,
      dir = [0, 0];
    do {
      const next = from.get(at);
      const [x, y] = at.split(',').map(Number);
      // a un incrocio si gira a destra: i due quadretti restano staccati
      let i = next.findIndex((n) => {
        const [u, v] = n.split(',').map(Number);
        return u - x === dir[1] && v - y === -dir[0];
      });
      if (i < 0) i = 0;
      const to = next.splice(i, 1)[0];
      if (!next.length) from.delete(at);
      const [u, v] = to.split(',').map(Number);
      if (u - x !== dir[0] || v - y !== dir[1]) pts.push([x, y]);
      dir = [u - x, v - y];
      at = to;
    } while (at !== start);
    loops.push(pts);
  }
  return loops;
}

const DOT = 100; // 10 puntini = 1000 = la grandezza del carattere
const chars = new Map();
for (const [ch, text] of Object.entries(GLYPHS)) chars.set(ch, dots(text));
for (const [mark, pairs] of Object.entries(ACCENTS))
  for (let i = 0; i < pairs.length; i += 2) {
    const [ch, base] = [pairs[i], pairs[i + 1]];
    const b = dots(GLYPHS[base]);
    const tall = GLYPHS[base].split(' _ ')[0].split(' ').length;
    const m = dots(MARKS[mark], 2 * tall + (tall > 5 ? 1 : 2));
    const shift = b.w - m.w;
    const half = new Set(b.half);
    for (const k of m.half) {
      const [x, y] = k.split(',').map(Number);
      half.add(`${x + shift},${y}`);
    }
    chars.set(ch, { half, w: b.w });
  }
// ş e ţ con la virgola sotto
for (const [ch, base] of [
  ['ș', 's'],
  ['ț', 't'],
  ['Ș', 'S'],
  ['Ț', 'T'],
  ['ţ', 't'],
  ['ş', 's'],
]) {
  const b = dots(GLYPHS[base]);
  const half = new Set(b.half);
  const x = 4;
  for (const [u, v] of [
    [x, -3],
    [x + 1, -3],
    [x, -4],
    [x - 1, -4],
  ])
    half.add(`${u},${v}`);
  chars.set(ch, { half, w: b.w });
}

// ---- il file TrueType, tabella per tabella ----
class Out {
  bytes = [];
  u8 = (...v) => (v.forEach((n) => this.bytes.push(n & 255)), this);
  u16 = (...v) => (v.forEach((n) => this.u8(n >> 8, n)), this);
  u32 = (...v) => (v.forEach((n) => this.u16(Math.floor(n / 65536), n % 65536)), this);
  text = (s) => (this.u8(...[...s].map((c) => c.charCodeAt(0))), this);
}
/** grassetto: ogni tratto è più largo di mezzo puntino */
function build(bold) {
  const fat = ({ half, w }) => {
    if (!bold) return { half, w };
    const more = new Set(half);
    for (const k of half) {
      const [x, y] = k.split(',').map(Number);
      more.add(`${x + 1},${y}`);
    }
    return { half: more, w };
  };
  const list = [...chars].map(([ch, g]) => ({ code: ch.codePointAt(0), ...fat(g) }));
  list.sort((a, b) => a.code - b.code);
  // il primo segno è quello per i caratteri che mancano: un riquadro
  const box = fat(dots(GLYPHS['□']));
  const all = [{ code: -1, ...box }, ...list];

  const glyf = new Out(),
    loca = new Out(),
    hmtx = new Out();
  let maxPts = 0,
    maxLoops = 0,
    maxAdvance = 0;
  const lim = [0, 0, 0, 0];
  for (const g of all) {
    loca.u32(glyf.bytes.length);
    const advance = (g.w + 1 + (bold ? 0.5 : 0)) * DOT;
    maxAdvance = Math.max(maxAdvance, advance);
    const loops = outline(g.half).map((l) => l.map(([x, y]) => [(x * DOT) / 2, (y * DOT) / 2]));
    const pts = loops.flat();
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    const bound = pts.length
      ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
      : [0, 0, 0, 0];
    hmtx.u16(advance, bound[0]);
    if (!pts.length) continue;
    lim[0] = Math.min(lim[0], bound[0]);
    lim[1] = Math.min(lim[1], bound[1]);
    lim[2] = Math.max(lim[2], bound[2]);
    lim[3] = Math.max(lim[3], bound[3]);
    maxPts = Math.max(maxPts, pts.length);
    maxLoops = Math.max(maxLoops, loops.length);
    glyf.u16(loops.length, ...bound);
    let end = -1;
    for (const l of loops) glyf.u16((end += l.length));
    glyf.u16(0);
    pts.forEach(() => glyf.u8(1));
    for (const i of [0, 1]) {
      let was = 0;
      for (const p of pts) {
        glyf.u16(p[i] - was);
        was = p[i];
      }
    }
    while (glyf.bytes.length % 4) glyf.u8(0);
  }
  loca.u32(glyf.bytes.length);

  // cmap: un tratto per ogni fila di codici vicini
  const runs = [];
  list.forEach((g, i) => {
    const r = runs.at(-1);
    if (r && r.end + 1 === g.code) r.end = g.code;
    else runs.push({ start: g.code, end: g.code, glyph: i + 1 });
  });
  runs.push({ start: 0xffff, end: 0xffff, glyph: 0 });
  const n = runs.length;
  const pow = 2 ** Math.floor(Math.log2(n));
  const cmap = new Out()
    .u16(0, 1, 3, 1)
    .u32(12)
    .u16(4, 16 + n * 8, 0, n * 2, pow * 2, Math.log2(pow), (n - pow) * 2)
    .u16(...runs.map((r) => r.end), 0)
    .u16(...runs.map((r) => r.start))
    .u16(...runs.map((r) => (r.end === 0xffff ? 1 : r.glyph - r.start)))
    .u16(...runs.map(() => 0));

  const [ASC, DESC] = [800, -200];
  const names = [
    [1, 'Videocamera'],
    [2, bold ? 'Bold' : 'Regular'],
    [4, bold ? 'Videocamera Bold' : 'Videocamera'],
    [6, bold ? 'Videocamera-Bold' : 'Videocamera'],
  ];
  const name = new Out().u16(0, names.length, 6 + names.length * 12);
  let off = 0;
  for (const [id, s] of names) {
    name.u16(3, 1, 0x409, id, s.length * 2, off);
    off += s.length * 2;
  }
  for (const [, s] of names) name.u16(...[...s].map((c) => c.charCodeAt(0)));

  const tables = {
    'OS/2': new Out()
      .u16(4, 550, bold ? 700 : 400, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 300, 0)
      .u8(0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
      .u32(1, 0, 0, 0)
      .text('MOLD')
      .u16(bold ? 0x20 : 0x40, list[0].code, list.at(-1).code, ASC, DESC, 0, 1000, 300)
      .u32(1, 0)
      .u16(500, 700, 0, 32, 0),
    cmap,
    glyf,
    head: new Out()
      .u32(0x10000, 0x10000, 0, 0x5f0f3cf5)
      .u16(3, 1000)
      .u32(0, 0, 0, 0)
      .u16(...lim, bold ? 1 : 0, 8, 2, 1, 0),
    hhea: new Out()
      .u32(0x10000)
      .u16(ASC, DESC, 0, maxAdvance, 0, 0, lim[2], 1, 0, 0, 0, 0, 0, 0, 0, all.length),
    hmtx,
    loca,
    maxp: new Out().u32(0x10000).u16(all.length, maxPts, maxLoops, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
    name,
    post: new Out().u32(0x30000, 0).u16(-100, 50).u32(0, 0, 0, 0, 0),
  };
  const sum = (b) => {
    let s = 0;
    for (let i = 0; i < b.length; i += 4)
      s =
        (s +
          (b[i] * 2 ** 24 + ((b[i + 1] ?? 0) << 16) + ((b[i + 2] ?? 0) << 8) + (b[i + 3] ?? 0))) %
        2 ** 32;
    return s;
  };
  const ids = Object.keys(tables);
  const p2 = 2 ** Math.floor(Math.log2(ids.length));
  const file = new Out()
    .u32(0x10000)
    .u16(ids.length, p2 * 16, Math.log2(p2), (ids.length - p2) * 16);
  let at = 12 + ids.length * 16;
  for (const id of ids) {
    const b = tables[id].bytes;
    file.text(id).u32(sum(b), at, b.length);
    at += Math.ceil(b.length / 4) * 4;
  }
  let head = 0;
  for (const id of ids) {
    if (id === 'head') head = file.bytes.length;
    for (const v of tables[id].bytes) file.bytes.push(v);
    while (file.bytes.length % 4) file.u8(0);
  }
  const fix = (0xb1b0afba - sum(file.bytes) + 2 ** 32) % 2 ** 32;
  file.bytes.splice(head + 8, 4, ...new Out().u32(fix).bytes);
  const to = new URL(
    `../client/src/ui/videocamera${bold ? '-grassetto' : ''}.ttf`,
    import.meta.url,
  );
  writeFileSync(to, Uint8Array.from(file.bytes));
  console.log(`${all.length} segni, ${file.bytes.length} byte`);
}
build(false);
build(true);
