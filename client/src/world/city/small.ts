import * as THREE from 'three';
import { CITY_SEED, hashSeed, mulberry32 } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import type { RGB } from '../../render/clay';
import { PALETTE, movedContext, solid, type BuildContext } from '../context';
import { lot } from '../spiazzo';
import { wearFront } from './facciata';
import type { Building, Side } from './plan';

// Gli edifici che non sono palazzi: negozi, edifici speciali (scuola, casa della cultura…), casette. Per
// ora sono tutti chiusi: serrande giù, luci spente, dentro pieni. Si costruiscono col davanti verso +x e
// il centro in zero, e un contesto li gira e li mette al loro posto. I corpi sono scatole; quello che ci sta
// attaccato (finestre, porte, colonne, tetti) è in Blender: assets/catalog/citta/edifici.ts.

/** di quanto girare perché +x guardi da quella parte */
export const SIDE_YAW: Record<Side, number> = {
  e: 0,
  n: Math.PI / 2,
  w: Math.PI,
  s: -Math.PI / 2,
};

/** tetto a padiglione: piramide tronca, lato di base 2, alta 1 */
const ROOF = new THREE.CylinderGeometry(0.25 * Math.SQRT2, Math.SQRT2, 1, 4, 1)
  .rotateY(Math.PI / 4)
  .toNonIndexed();
ROOF.computeVertexNormals();
ROOF.setIndex(Array.from({ length: ROOF.attributes.position!.count }, (_, i) => i));
const mtx = new THREE.Matrix4();

const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
const WHITE: RGB = [0.78, 0.76, 0.7];
const ZINC: RGB = [0.44, 0.46, 0.46];

/** colore dei muri e disegni delle insegne, una per porta */
const SHOPS: Record<string, { wall: RGB; signs: string[] }> = {
  n1: { wall: [0.72, 0.66, 0.52], signs: ['pane'] },
  n2: { wall: [0.6, 0.62, 0.62], signs: ['bilancia'] },
  n3: { wall: [0.66, 0.6, 0.55], signs: ['chiave', 'forbici', 'croce'] },
  n4: { wall: [0.5, 0.54, 0.56], signs: ['gomma'] },
  n5: { wall: [0.58, 0.42, 0.32], signs: ['boccale'] },
  n6: { wall: [0.55, 0.62, 0.7], signs: ['busta'] },
  n7: { wall: [0.42, 0.5, 0.38], signs: ['pesce'] },
  n8: { wall: [0.6, 0.52, 0.36], signs: ['bilancia'] },
};

/**
 * Quanti numeri del generatore della città pescava ognuno prima dei modelli nuovi: si buttano, così alberi, siepi
 * e macchine del resto del quartiere restano dove sono. Le cose a caso di qui usano un seme loro.
 */
const DRAWS: Record<string, number> = {
  n2: 11,
  n3: 7,
  n4: 11,
  n5: 7,
  n6: 9,
  n7: 7,
  n8: 7,
  u3: 16,
  u5: 40,
};

/** le quattro facce del corpo: davanti (+x), dietro, e i fianchi verso +z e -z */
type Wall = 'front' | 'back' | 'right' | 'left';

interface Frame {
  ctx: BuildContext;
  /** profondità (lungo x, il davanti è +x) e lunghezza della facciata (lungo z) */
  deep: number;
  long: number;
  rnd: () => number;
  put(id: string, x: number, y: number, z: number, yaw?: number, o?: AssetOpts): void;
  /** un pezzo attaccato a una faccia: `t` metri dal centro del muro, a `y` da terra; `far` = si vede anche da lontano */
  on(wall: Wall, id: string, t: number, y: number, variant?: string, o?: AssetOpts): void;
  /** come `on`, ma da lontano non si disegna: tubi, condizionatori, roba piccola */
  near(wall: Wall, id: string, t: number, y: number, variant?: string, o?: AssetOpts): void;
}

/** una fila di finestre sulla facciata davanti (s = 1) o dietro (s = -1) */
function windows(
  f: Frame,
  s: 1 | -1,
  y: number,
  step: number,
  c: RGB,
  skip?: (z: number) => boolean,
) {
  const n = Math.max(1, Math.floor(f.long / step));
  for (let i = 0; i < n; i++) {
    const z = -f.long / 2 + ((i + 0.5) * f.long) / n;
    if (skip?.(z)) continue;
    f.ctx.clay.box((s * f.deep) / 2, y, z, 0.12, 1.7, 1.5, WHITE);
    f.ctx.glow.box((s * f.deep) / 2 + s * 0.05, y, z, 0.1, 1.45, 1.25, c);
  }
}

const wallLength = (f: Frame, w: Wall) => (w === 'front' || w === 'back' ? f.long : f.deep);
const pick = <T>(f: Frame, a: readonly T[]) => a[Math.floor(f.rnd() * a.length)]!;

/** una striscia di muro (lesena, fascia, riquadro) su una faccia: dal centro t, larga w, da y0 a y1, sporge `out` */
function trim(
  f: Frame,
  wall: Wall,
  t: number,
  w: number,
  y0: number,
  y1: number,
  out: number,
  c: RGB,
  near = false,
) {
  const clay = (near && f.ctx.detail) || f.ctx.clay;
  const s = wall === 'front' || wall === 'right' ? 1 : -1;
  // il fondo sta dentro il muro, che si gonfia di qualche centimetro
  const d = out + 0.1;
  const off = (wall === 'front' || wall === 'back' ? f.deep : f.long) / 2 + out / 2 - 0.05;
  if (wall === 'front' || wall === 'back') clay.box(s * off, (y0 + y1) / 2, t, d, y1 - y0, w, c);
  else clay.box(t, (y0 + y1) / 2, s * off, w, y1 - y0, d, c);
}

/** una fila di finestre a telaio, una ogni `step` metri; il davanzale a `y` */
function sashes(
  f: Frame,
  wall: Wall,
  y: number,
  step: number,
  variants: readonly string[],
  skip?: (t: number) => boolean,
) {
  const len = wallLength(f, wall);
  const n = Math.max(1, Math.floor(len / step));
  for (let i = 0; i < n; i++) {
    const t = -len / 2 + ((i + 0.5) * len) / n;
    if (!skip?.(t)) f.on(wall, 'finestra-telaio', t, y, pick(f, variants));
  }
}

/** il pluviale, dal tetto a terra */
function drain(f: Frame, wall: Wall, t: number, h: number) {
  const n = Math.max(2, Math.round(h / 2.8));
  const stretch: [number, number, number] = [1, h / n / 2.8, 1];
  for (let i = 0; i < n; i++)
    f.near(wall, 'pluviale', t, (i * h) / n, i ? (i === n - 1 ? 'cima' : 'tratto') : 'fondo', {
      stretch,
    });
}

/** la scala a pioli fino al tetto: comincia in alto, che non ci salgano i ragazzini */
function ladder(f: Frame, wall: Wall, t: number, h: number) {
  const from = 2.5;
  const n = Math.max(1, Math.round((h + 0.26 - from) / 3));
  const step = (h + 0.26 - from) / n;
  for (let i = 0; i < n; i++)
    f.on(wall, 'scala-pioli', t, from + i * step, i === n - 1 ? 'cima' : 'gabbia', {
      stretch: [1, step / 3, 1],
    });
}

/** mattoni più scuri o più chiari sparsi sul muro, e l'angolo coi corsi sfalsati */
function bricks(f: Frame, h: number, wall: RGB, n: number) {
  for (const w of ['front', 'back', 'right', 'left'] as const) {
    const len = wallLength(f, w);
    for (let i = 0; i < (n * len) / 20; i++) {
      const y = 0.9 + Math.floor((f.rnd() * (h - 1.6)) / 0.22) * 0.22;
      const t = (f.rnd() - 0.5) * (len - 1.6);
      trim(f, w, t, 0.4 + f.rnd() * 0.5, y, y + 0.2, 0.09, shade(wall, 0.8 + f.rnd() * 0.45), true);
    }
    // i dentelli sotto il cornicione
    const m = Math.floor(len / 0.8);
    for (let i = 0; i < m; i++)
      trim(f, w, -len / 2 + (i + 0.5) * (len / m), 0.34, h - 0.3, h, 0.14, shade(wall, 0.85));
  }
}

/** chiazze di intonaco caduto, coi mattoni sotto */
function peeled(f: Frame, wall: Wall, spots: [t: number, y: number, scale: number][]) {
  for (const [t, y, scale] of spots) f.near(wall, 'intonaco-scrostato', t, y, undefined, { scale });
}

/** il muretto attorno al tetto; `gap` = mezza larghezza lasciata libera al centro del davanti */
function parapet(f: Frame, h: number, c: RGB, tall = 0.5, gap = 0) {
  const y = h + 0.26 + tall / 2;
  const top = h + 0.26 + tall;
  const x = f.deep / 2 - 0.05,
    z = f.long / 2 - 0.05;
  const run = (cx: number, cz: number, sx: number, sz: number) => {
    f.ctx.clay.box(cx, y, cz, sx, tall, sz, c);
    f.ctx.clay.box(cx, top + 0.03, cz, sx + 0.12, 0.08, sz + 0.12, ZINC);
  };
  run(-x, 0, 0.3, f.long + 0.2);
  for (const s of [-1, 1]) run(0, s * z, f.deep - 0.2, 0.3);
  if (gap < f.long / 2)
    for (const s of gap ? [-1, 1] : [0]) {
      const len = gap ? f.long / 2 + 0.1 - gap : f.long + 0.2;
      run(x, gap ? s * (gap + len / 2) : 0, 0.3, len);
    }
}

/** corpo pieno, zoccolo sporco e cornicione */
function body(f: Frame, h: number, wall: RGB, brick = false) {
  // muro e zoccolo fermi, con la crosta davanti (facciata.ts)
  const still = f.ctx.wall ?? f.ctx.clay;
  const base = shade(wall, 0.62);
  still.box(0, h / 2, 0, f.deep, h, f.long, wall);
  f.ctx.phys.still(0, h / 2, 0, f.deep / 2, h / 2, f.long / 2);
  still.box(0, 0.35, 0, f.deep + 0.12, 0.7, f.long + 0.12, base);
  const seed = Math.floor(mulberry32(hashSeed(CITY_SEED, `muro:${wall.join()}:${f.long}`))() * 1e9);
  const sides: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  sides.forEach(([nx, nz], i) => {
    const front = (top: number, out: number) => ({
      len: nx ? f.long : f.deep,
      top,
      at: (t: number): [number, number] =>
        nx ? [nx * (f.deep / 2 + out), t] : [t, nz * (f.long / 2 + out)],
      nx,
      nz,
    });
    const o = { seed: seed + i, wear: 0.75, style: brick ? ('mattoni' as const) : undefined };
    wearFront(f.ctx, front(h, 0), { ...o, color: wall });
    wearFront(f.ctx, front(0.7, 0.06), { ...o, color: base, plain: true });
  });
  f.ctx.clay.box(0, h + 0.12, 0, f.deep + 0.5, 0.28, f.long + 0.5, shade(wall, 0.75));
  // il catrame del tetto
  f.ctx.clay.box(0, h + 0.24, 0, f.deep - 0.1, 0.16, f.long - 0.1, [0.3, 0.29, 0.28]);
}

/** le scritte sul tetto di chi ce l'ha */
const ROOF_SIGNS: Record<string, string> = { n2: 'univermag', n5: 'bar', n6: 'posta' };
const CANVAS: RGB[] = [
  [0.62, 0.24, 0.18],
  [0.24, 0.42, 0.34],
  [0.28, 0.4, 0.58],
  [0.72, 0.54, 0.22],
];

function shop(f: Frame, b: Building) {
  const look = SHOPS[b.id] ?? SHOPS.n3!;
  const two = b.floors > 1;
  const h = two ? 7 : 4;
  body(f, h, look.wall);
  parapet(f, h, shade(look.wall, 0.9), 0.45);
  const front = f.deep / 2;
  const light = shade(look.wall, 1.16),
    dark = shade(look.wall, 0.78);
  // marciapiede di cemento davanti alla vetrina
  lot(
    f.ctx.decal,
    [front, front + 2.4, -f.long / 2, f.long / 2],
    0.035,
    [0.5, 0.49, 0.45],
    'lastre',
  );
  const n = b.doors ?? 1;
  const unit = f.long / n;
  const canvas = pick(f, CANVAS);
  for (let i = 0; i < n; i++) {
    const z = -f.long / 2 + (i + 0.5) * unit;
    f.on('front', 'serranda-negozio', z, 0, pick(f, ['sana', 'ammaccata', 'scritta']));
    f.put('insegna-negozio', front + 0.02, 2.95, z, 0, {
      variant: look.signs[i % look.signs.length]!,
    });
    // vetrine ai lati della porta, quante ce ne stanno, qualcuna con la tenda
    for (const s of [-1, 1])
      for (let d = n > 1 ? 2.8 : 3; d + 1.4 < unit / 2; d += 3) {
        const t = z + s * d;
        f.on('front', 'vetrina-negozio', t, 0.45, pick(f, ['piena', 'piena', 'vuota', 'rotta']));
        if (f.rnd() < 0.7)
          f.on('front', 'tenda-negozio', t, 3.1, undefined, {
            colors: { tela: n > 1 ? CANVAS[i % CANVAS.length]! : canvas },
          });
      }
    // fra un negozio e l'altro un pilastro
    if (i) trim(f, 'front', z - unit / 2, 0.36, 0, h, 0.14, light);
  }
  // gli spigoli e la fascia sotto il cornicione
  for (const w of ['front', 'back'] as const)
    for (const s of [-1, 1]) trim(f, w, s * (f.long / 2 - 0.22), 0.44, 0, h, 0.12, light);
  trim(f, 'front', 0, f.long - 0.9, h - 0.22, h, 0.1, dark);
  if (two) {
    trim(f, 'front', 0, f.long - 0.9, 3.95, 4.2, 0.16, light);
    sashes(f, 'front', 4.6, 3, ['scuola', 'tenda', 'tenda', 'cartone']);
  }

  // il retro: la porta di lamiera sotto la tettoia, le finestre, la roba buttata
  const away = (t: number) => Math.abs(t) < 1.9;
  f.on('back', 'porta-edificio', 0, 0, 'servizio');
  sashes(f, 'back', 1.35, 3.6, ['fabbrica', 'fabbrica-rotta'], away);
  if (two) sashes(f, 'back', 4.4, 3.4, ['scuola', 'tenda', 'cartone']);
  for (const w of ['right', 'left'] as const) {
    if (two) {
      sashes(f, w, 4.4, 3.6, ['scuola', 'scuola', 'tenda', 'cartone']);
      sashes(f, w, 1.35, 5, ['fabbrica', 'fabbrica-rotta']);
    } else f.on(w, 'finestra-telaio', -f.deep / 4, 1.35, pick(f, ['fabbrica', 'fabbrica-rotta']));
  }
  // nei fianchi a due piani lo spazio fra una finestra e l'altra, negli altri la metà senza finestra
  const gap = two ? (f.deep > 15 ? f.deep / 6 : 0) : f.deep / 4;
  f.near('right', 'condizionatore', gap, 2.7);
  f.near('back', 'condizionatore', 0, 3.05);
  if (two) f.near('left', 'condizionatore', -gap, 2.9);
  for (const s of [-1, 1]) drain(f, 'back', s * (f.long / 2 - 0.6), h);
  peeled(f, 'left', [[gap, 0.7, two ? 0.75 : 0.9]]);
  for (let i = 0; i < 3; i++) f.put('cassetta-frutta', -front - 0.7, 0, 1.6 + i * 0.75, f.rnd());
  f.put('sacco-spazzatura', -front - 0.8, 0, -1.8);

  // il tetto
  const roof = h + 0.26;
  const sign = ROOF_SIGNS[b.id];
  if (sign) f.put('scritta-tetto', front - 0.45, roof + 0.4, 0, 0, { variant: sign });
  f.put('sfiato-tetto', -front / 2, roof, f.long / 4, 0, { variant: 'camino' });
  f.put('sfiato-tetto', -front / 3, roof, -f.long / 4, 0, { variant: 'fungo' });
  if (two) f.put('sfiato-tetto', -front / 3, roof, -f.long / 4 - 3, 0, { variant: 'torrino' });
  else f.put('antenna', -front / 2, roof, -f.long / 4 - 1.2, f.rnd() * 6);
}

function special(f: Frame, b: Building) {
  const front = f.deep / 2;
  switch (b.id) {
    case 'u1':
      return cultureHouse(f, front);
    case 'u2':
      return school(f, front);
    case 'u3':
      return warehouse(f, front);
    case 'u4':
      return boilerHouse(f, front);
    default:
      return kindergarten(f, front);
  }
}

/** casa della cultura: scalinata, colonne, il frontone con la lira, il mosaico sul fianco */
function cultureHouse(f: Frame, front: number) {
  const wall: RGB = [0.78, 0.7, 0.52];
  const h = 9;
  body(f, h, wall);
  parapet(f, h, shade(wall, 0.92), 0.5, f.long / 2);
  f.put('scalinata-cultura', front, 0, 0);
  f.put('frontone-cultura', front, 0, 0);
  for (let i = 0; i < 6; i++) {
    const z = -f.long / 2 + 2 + (i * (f.long - 4)) / 5;
    f.put('colonna-cultura', front + 1.6, 0.48, z, i, {
      variant: i === 1 || i === 4 ? 'scrostata' : 'sana',
    });
    f.ctx.phys.still(front + 1.6, 3.4, z, 0.4, 3.4, 0.4);
  }
  f.on('front', 'portone-cultura', 0, 0.48);
  for (const s of [-1, 1]) {
    f.on('front', 'locandine', s * 5, 0.48);
    for (const t of [8.1, 11.6]) f.on('front', 'finestra-telaio', s * t, 1.75, 'cultura');
  }
  // i fianchi e il retro: finestre ad arco fra le lesene
  for (const w of ['right', 'left', 'back'] as const) {
    const len = wallLength(f, w);
    const n = Math.round(len / 4.6);
    for (let i = 0; i <= n; i++) {
      const t = -len / 2 + 0.3 + (i * (len - 0.6)) / n;
      if (w === 'left' || i % n === 0 || (w === 'back' && i !== n / 2))
        trim(f, w, t, 0.55, 0, h, 0.16, shade(wall, 1.14));
    }
    trim(f, w, 0, len, 7.5, 7.8, 0.2, WHITE);
  }
  f.on('right', 'mosaico', 0, 0.9, 'sole', { stretch: [1, 0.65, 0.75] });
  for (const s of [-1, 1]) f.on('right', 'finestra-telaio', s * 6, 2.2, 'cultura');
  sashes(f, 'left', 2.2, 4.4, ['cultura'], (t) => t > 5);
  f.on('left', 'porta-edificio', 6.6, 0, 'servizio');
  sashes(f, 'back', 2.2, 4.6, ['cultura'], (t) => Math.abs(t) < 1 || t > 10);
  // l'ingresso degli artisti e delle scene
  f.on('back', 'porta-edificio', 0, 0, 'officina');
  f.on('back', 'tettoia-lamiera', 0, 3.7, 'dritta');
  ladder(f, 'back', 11.7, h);
  f.near('back', 'condizionatore', 0, 5.2);
  f.near('left', 'condizionatore', 6.6, 4.4);
  for (const s of [-1, 1]) {
    drain(f, 'back', s * (f.long / 2 - 0.9), h);
    drain(f, s > 0 ? 'right' : 'left', -f.deep / 2 + 0.9, h);
  }
  peeled(f, 'back', [
    [-7, 0.75, 0.65],
    [2.3, 0.75, 0.6],
  ]);
  peeled(f, 'left', [[-2.2, 0.75, 0.65]]);
  const roof = h + 0.26;
  f.put('sfiato-tetto', -5, roof, 8, 0, { variant: 'torrino' });
  f.put('sfiato-tetto', -4, roof, -7, Math.PI / 2, { variant: 'lucernario' });
  f.put('sfiato-tetto', -6.5, roof, -1, 0, { variant: 'camino' });
  f.put('sfiato-tetto', 1, roof, 6, 0, { variant: 'fungo' });
}

/** la scuola: tre file di finestre fra le lesene, i riquadri colorati, l'orologio fermo e la bandiera */
function school(f: Frame, front: number) {
  const wall: RGB = [0.74, 0.72, 0.62];
  const h = 9.6;
  body(f, h, wall);
  parapet(f, h, shade(wall, 0.92), 0.5, 6);
  const panes = ['scuola', 'scuola', 'scuola', 'scuola', 'tenda', 'tenda', 'tenda', 'cartone'];
  const n = Math.floor(f.long / 3.2);
  const step = f.long / n;
  const PANELS: RGB[] = [
    [0.38, 0.52, 0.6],
    [0.38, 0.52, 0.6],
    [0.7, 0.56, 0.32],
  ];
  const doors = [-4, 4].map((i) => (i + 0.5) * step);
  for (const w of ['front', 'back'] as const) {
    const shut = (t: number) =>
      w === 'front' ? Math.abs(t) < 3.4 : doors.some((d) => Math.abs(t - d) < 0.5);
    for (let fl = 0; fl < 3; fl++) {
      sashes(f, w, 0.95 + fl * 3, 3.2, panes, fl ? undefined : shut);
      // i riquadri fra un piano e l'altro
      for (let i = 0; i < n && fl < 2; i++) {
        const t = -f.long / 2 + (i + 0.5) * step;
        if (w === 'front' && fl === 0 && Math.abs(t) < 3.4) continue;
        trim(f, w, t, 1.9, 3.08 + fl * 3, 3.72 + fl * 3, 0.07, shade(pick(f, PANELS), 0.9));
      }
    }
    // le lesene ogni due finestre; sopra l'ingresso partono dalla pensilina
    for (let i = 0; i <= n; i += 2) {
      const t = Math.max(-f.long / 2 + 0.25, Math.min(f.long / 2 - 0.25, -f.long / 2 + i * step));
      trim(f, w, t, 0.5, w === 'front' && Math.abs(t) < 3 ? 3.5 : 0, h, 0.24, WHITE);
    }
    for (const i of [1, 5, n - 5, n - 1]) drain(f, w, -f.long / 2 + i * step, h);
  }
  f.on('front', 'ingresso-scuola', 0, 0);
  for (const d of doors) f.on('back', 'porta-edificio', d, 0, 'servizio');
  for (const [t, y] of [
    [-19.5, 3.5],
    [-6.5, 6.5],
    [16.2, 3.5],
  ])
    f.near('back', 'condizionatore', t!, y!);
  // un fianco col mosaico, l'altro con le finestre e la scala
  f.on('right', 'mosaico', 0, 0.8, 'onde', { stretch: [1, 0.84, 0.9] });
  for (let fl = 0; fl < 3; fl++)
    for (const s of [-1, 1])
      f.on('left', 'finestra-telaio', s * 3.8, 0.95 + fl * 3, pick(f, panes));
  ladder(f, 'left', 0, h);
  peeled(f, 'left', [[-1.6, 0.75, 1]]);
  peeled(f, 'back', [
    [-3.2, 0.72, 0.7],
    [22.7, 6.9, 0.7],
  ]);

  const roof = h + 0.26;
  f.put('attico-scuola', front, roof, 0);
  for (const s of [-1, 1]) {
    f.put('sfiato-tetto', -1.5, roof, s * 17, 0, { variant: 'torrino' });
    f.put('sfiato-tetto', -4, roof, s * 9.5, 0, { variant: 'camino' });
    f.put('sfiato-tetto', 1.5, roof, s * 12, 0, { variant: 'fungo' });
    f.put('antenna', -4, roof, s * 21.5, s);
  }
}

/** magazzino della frutta (18 di facciata, 28 di fondo): mattoni, tre portoni sotto la tettoia, i lucernari */
function warehouse(f: Frame, front: number) {
  const wall: RGB = [0.55, 0.36, 0.28];
  const h = 5.5;
  body(f, h, wall, true);
  bricks(f, h, wall, 26);
  const step = 4.5;
  // il davanti alza la testa a gradoni, come le fabbriche vecchie
  parapet(f, h, shade(wall, 0.92), 0.5, 5.6);
  for (const [half, tall] of [
    [5.6, 0.95],
    [3.1, 1.6],
  ]) {
    f.ctx.clay.box(front - 0.1, h + 0.26 + tall! / 2, 0, 0.36, tall!, half! * 2, wall);
    f.ctx.clay.box(
      front - 0.1,
      h + 0.3 + tall!,
      0,
      0.5,
      0.12,
      half! * 2 + 0.14,
      shade(WHITE, 0.85),
    );
  }
  f.on('front', 'insegna-negozio', 0, h + 0.55, 'bilancia');
  for (const z of [-6, 0, 6]) f.on('front', 'porta-edificio', z, 0, 'scorrevole');
  for (let i = 0; i < 6; i++)
    f.on(
      'front',
      'tettoia-lamiera',
      (i - 2.5) * 3,
      5.05,
      i === 1 || i === 4 ? 'piegata' : 'dritta',
    );
  for (let i = 0; i < 6; i++)
    f.put('cassetta-frutta', front + 0.8 + (i % 2) * 0.7, 0, 1.9 + i * 0.42);
  // lesene di mattoni e finestroni sugli altri tre lati
  for (const w of ['back', 'right', 'left'] as const) {
    const len = wallLength(f, w);
    const n = Math.floor(len / step);
    for (let i = 0; i <= n; i++) {
      const t = -len / 2 + 0.3 + (i * (len - 0.6)) / n;
      trim(f, w, t, 0.6, 0, h - 0.3, 0.2, shade(wall, 0.9));
    }
    const door = (t: number) => (w === 'left' && t > 9) || (w === 'back' && t > 0 && t < 4);
    sashes(f, w, 2.3, step, ['fabbrica', 'fabbrica', 'fabbrica-rotta'], door);
  }
  f.on('left', 'porta-edificio', 11.4, 0, 'officina');
  f.on('back', 'porta-edificio', 2.25, 0, 'servizio');
  f.near('back', 'condizionatore', 2.25, 3.4);
  for (const s of [-1, 1]) {
    drain(f, 'back', s * (f.long / 2 - 1), h);
    drain(f, s > 0 ? 'right' : 'left', f.deep / 2 - 0.8, h);
  }
  const roof = h + 0.26;
  for (const x of [-9, -1.5, 6]) f.put('sfiato-tetto', x, roof, 0, 0, { variant: 'lucernario' });
  for (const z of [-5, 5]) f.put('sfiato-tetto', -5, roof, z, 0, { variant: 'fungo' });
  f.put('sfiato-tetto', -12, roof, 6, 0, { variant: 'camino' });
}

/** centrale termica: la ciminiera si vede da lontano. Dal centro della facciata partono i tubi: lì niente */
function boilerHouse(f: Frame, front: number) {
  const wall: RGB = [0.52, 0.4, 0.34];
  const h = 6.5;
  body(f, h, wall, true);
  parapet(f, h, shade(wall, 0.9), 0.4);
  bricks(f, h, wall, 26);
  sashes(f, 'front', 3.75, 3.4, ['fabbrica', 'fabbrica-rotta', 'fabbrica']);
  f.on('front', 'porta-edificio', -4, 0, 'officina');
  f.on('front', 'finestra-telaio', 4, 1.1, 'fabbrica-rotta');
  for (const t of [-f.long / 2 + 0.3, 0, f.long / 2 - 0.3])
    trim(f, 'front', t, 0.6, t ? 0 : 2.6, h - 0.3, 0.2, shade(wall, 0.88));
  for (const w of ['right', 'left'] as const) {
    for (const t of [-f.deep / 2 + 0.3, 0, f.deep / 2 - 0.3])
      trim(f, w, t, 0.6, 0, h - 0.3, 0.2, shade(wall, 0.88));
    for (const s of [-1, 1]) {
      f.on(w, 'finestra-telaio', s * 3, 3.75, 'fabbrica');
      if (w === 'right' || s < 0) f.on(w, 'finestra-telaio', s * 3, 1.1, 'fabbrica-rotta');
    }
  }
  f.on('left', 'porta-edificio', 3, 0, 'servizio');
  ladder(f, 'right', 1.05, h);
  f.on('back', 'finestra-telaio', -3, 3.75, 'fabbrica');
  f.on('back', 'finestra-telaio', 0.2, 3.75, 'fabbrica-rotta');
  drain(f, 'back', -f.long / 2 + 0.6, h);
  drain(f, 'left', f.deep / 2 - 0.85, h);
  // la ciminiera: tonda, ma l'urto resta una scatola
  f.put('ciminiera', -front - 1.6, 0, 3);
  f.ctx.phys.still(-front - 1.6, 11, 3, 1.1, 11, 1.1);
  f.put('mucchio-carbone', -front - 1.1, 0, -3.2, Math.PI);
  const roof = h + 0.26;
  f.put('sfiato-tetto', 0, roof, 0, Math.PI / 2, { variant: 'lucernario' });
  for (const z of [-4.5, 4.5]) f.put('sfiato-tetto', 2, roof, z, 0, { variant: 'fungo' });
  f.put('sfiato-tetto', -3.5, roof, -4.5, 0, { variant: 'camino' });
}

/** asilo abbandonato: finestre sbarrate dalle assi, intonaco che cade, il tetto sfondato, il murale */
function kindergarten(f: Frame, front: number) {
  const wall: RGB = [0.66, 0.62, 0.48];
  const h = 6.4;
  body(f, h, wall);
  const planks = ['assi', 'assi-storte', 'assi', 'assi-storte', 'cartone'];
  for (const w of ['front', 'back', 'left'] as const)
    for (let fl = 0; fl < 2; fl++)
      sashes(f, w, 1 + fl * 3, 3, planks, (t) => !fl && w !== 'left' && Math.abs(t) < 2);
  for (const w of ['front', 'back', 'right', 'left'] as const) {
    trim(f, w, 0, wallLength(f, w), 3.2, 3.45, 0.12, [0.5, 0.58, 0.5]);
    for (const s of [-1, 1])
      trim(f, w, s * (wallLength(f, w) / 2 - 0.2), 0.4, 0, h, 0.12, shade(wall, 1.1));
  }
  f.on('front', 'porta-edificio', 0, 0, 'sprangata');
  f.on('front', 'tettoia-lamiera', 0, 3.75, 'piegata');
  f.on('back', 'porta-edificio', 0, 0, 'legno');
  f.on('right', 'murale-asilo', 0, 0.75);
  for (const s of [-1, 1]) f.on('right', 'finestra-telaio', s * 3, 4, 'assi');
  peeled(f, 'front', [
    [-3.4, 0.7, 1],
    [6.7, 3.5, 1.2],
  ]);
  peeled(f, 'back', [
    [3.4, 0.7, 1.1],
    [-6.7, 3.6, 1.1],
  ]);
  peeled(f, 'left', [[0, 1.2, 1.3]]);
  peeled(f, 'right', [[0, 4, 1]]);
  drain(f, 'front', f.long / 2 - 0.7, h);
  drain(f, 'back', -f.long / 2 + 0.7, h);
  // il muretto del tetto: pezzi in piedi e pezzi caduti
  const roof = h + 0.26;
  for (const s of [-1, 1])
    for (let z = -f.long / 2 + 1; z < f.long / 2; z += 2) {
      const tall = f.rnd() < 0.3 ? 0 : 0.25 + f.rnd() * 0.45;
      if (tall)
        f.ctx.clay.box(s * (front - 0.1), roof + tall / 2, z, 0.3, tall, 2, shade(wall, 0.9));
    }
  f.put('tetto-sfondato', -0.3, roof, -4.5);
  f.put('sfiato-tetto', -2, roof, 5.5, 0, { variant: 'camino' });
  f.put('sfiato-tetto', 2, roof, 7, 0, { variant: 'fungo' });
  f.put('antenna', 1, roof, 2.6, 2);
}

const HOUSES: { wall: RGB; roof: RGB }[] = [
  { wall: [0.78, 0.74, 0.62], roof: [0.48, 0.26, 0.2] },
  { wall: [0.36, 0.52, 0.62], roof: [0.42, 0.42, 0.44] },
  { wall: [0.62, 0.64, 0.5], roof: [0.5, 0.3, 0.22] },
];

function house(f: Frame, rnd: () => number) {
  const look = HOUSES[Math.floor(rnd() * HOUSES.length)]!;
  const h = 2.9;
  solid(f.ctx, 0, h / 2, 0, f.deep, h, f.long, look.wall);
  f.ctx.clay.box(0, 0.3, 0, f.deep + 0.1, 0.6, f.long + 0.1, shade(look.wall, 0.6));
  mtx.makeScale(f.deep / 2 + 0.5, 2, f.long / 2 + 0.5).setPosition(0, h + 1, 0);
  f.ctx.clay.add(ROOF, mtx, look.roof);
  f.ctx.phys.still(0, h + 0.7, 0, f.deep / 2, 0.7, f.long / 2);
  f.ctx.clay.box(-1, h + 2, 1.5, 0.7, 1.6, 0.7, [0.5, 0.34, 0.28]);
  windows(
    f,
    1,
    1.6,
    2.8,
    rnd() < 0.4 ? PALETTE.litWindow : PALETTE.darkWindow,
    (z) => Math.abs(z) < 1,
  );
  windows(f, -1, 1.6, 3.5, PALETTE.darkWindow);
  f.ctx.clay.box(f.deep / 2 + 0.04, 1.05, 0, 0.1, 2.1, 1, [0.35, 0.24, 0.16]);
  f.ctx.clay.box(f.deep / 2 + 0.7, 2.4, 0, 1.4, 0.1, 1.8, look.roof);
}

/** Costruisce un negozio, un edificio speciale o una casetta, chiusi. */
export function buildSmall(city: BuildContext, b: Building, rnd: () => number) {
  const turned = movedContext(city, b.x, b.z, SIDE_YAW[b.side] - ((b.yaw ?? 0) * Math.PI) / 180);
  const along = b.side === 'n' || b.side === 's';
  // i pezzi nuovi hanno un seme loro; dal generatore della città si pesca quanto prima
  const own = mulberry32(hashSeed(CITY_SEED, b.id));
  for (let i = DRAWS[b.id] ?? 0; i > 0; i--) rnd();
  const { ctx } = turned;
  const close: BuildContext = ctx.detail ? { ...ctx, clay: ctx.detail } : ctx;
  const deep = along ? b.d : b.w,
    long = along ? b.w : b.d;
  const spot = (w: Wall, t: number): [number, number, number] =>
    w === 'front'
      ? [deep / 2, t, 0]
      : w === 'back'
        ? [-deep / 2, t, Math.PI]
        : w === 'right'
          ? [t, long / 2, -Math.PI / 2]
          : [t, -long / 2, Math.PI / 2];
  const attach =
    (c: BuildContext): Frame['on'] =>
    (w, id, t, y, variant, o = {}) => {
      const [x, z, yaw] = spot(w, t);
      stampAsset(c, id, x, y, z, yaw, { rnd: own, ...o, ...(variant && { variant }) });
    };
  const f: Frame = {
    ctx,
    deep,
    long,
    rnd: own,
    put: (id, x, y, z, yaw = 0, o = {}) => stampAsset(ctx, id, x, y, z, yaw, { rnd: own, ...o }),
    on: attach(ctx),
    near: attach(close),
  };
  if (b.small === 'negozio') shop(f, b);
  else if (b.small === 'speciale') special(f, b);
  else house(f, rnd);
  turned.done();
}

/** Lo scheletro di un palazzo mai finito: pilastri e solai, nel cantiere fermo. */
export function buildSkeleton(city: BuildContext, x: number, z: number) {
  const C: RGB = [0.52, 0.51, 0.48];
  const N = Math.PI / 2;
  const put = (id: string, dx: number, y: number, dz: number, yaw = 0, variant?: string) =>
    stampAsset(city, id, x + dx, y, z + dz, yaw, variant ? { variant } : {});
  const ground = (id: string, dx: number, dz: number, yaw = 0, variant?: string) =>
    put(id, dx, city.heightAt(x + dx, z + dz), dz, yaw, variant);
  for (let fl = 0; fl < 3; fl++) {
    for (const px of [-9, -3, 3, 9])
      for (const pz of [-4, 4]) {
        // all'ultimo piano qualche pilastro non l'hanno mai alzato: restano i ferri
        if (fl === 2 && (px > 0 || pz > 0)) {
          put('ferri-cantiere', px, px === 9 ? 5.8 : 6.02, pz, px, 'pilastro');
          continue;
        }
        solid(city, x + px, fl * 3 + 1.4, z + pz, 0.5, 2.8, 0.5, C);
        if (fl === 2) put('ferri-cantiere', px, 8.8, pz, px, 'pilastro');
      }
    if (fl < 2) {
      const w = 20 - fl * 6;
      solid(city, x - fl * 3, fl * 3 + 2.9, z, w, 0.25, 9.5, shade(C, 0.9));
      // le travi sotto il solaio, e i ferri che escono dove doveva continuare
      for (const pz of [-4, 4])
        city.clay.box(x - fl * 3, fl * 3 + 2.68, z + pz, w - 0.3, 0.26, 0.4, shade(C, 0.82));
      for (const dz of [-3.1, 0, 3.1])
        put('ferri-cantiere', w / 2 - fl * 3, fl * 3 + 2.9, dz, 0, 'solaio');
    }
  }
  // i muri cominciati, le tavole mai tolte
  put('muro-grezzo', -6, 0, -4, N);
  put('muro-grezzo', 6, 0, -4, -N);
  put('muro-grezzo', -6, 3.02, -4, N);
  put('cassero-pilastro', 9, 3.02, 4, 2.6);
  put('cassero-pilastro', -3, 6.02, -4, 0.02);
  put('pila-cantiere', -6.5, 3.02, 1.5, 0.3, 'blocchi');
  // la roba da lavoro davanti
  ground('betoniera', -4, 7.8, -2.2);
  ground('pila-cantiere', 0.5, 7.6, -1.4, 'blocchi');
  ground('pila-cantiere', 3.4, 7.3, -1.9, 'cemento');
  ground('pila-cantiere', -13, 1, 0.15, 'tavole');
}
