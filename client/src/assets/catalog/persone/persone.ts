import * as THREE from 'three';
import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit, type Part, type PartOpts, type Shape } from '../../kit';

// Persone, animali e pupazzi. Al contrario dei mobili guardano verso -z (come il giocatore):
// front: '-z'. Origine ai piedi.

const SKINS: RGB[] = [
  [0.88, 0.66, 0.52],
  [0.8, 0.58, 0.45],
  [0.92, 0.72, 0.6],
];
const DARK: RGB = [0.06, 0.05, 0.05];
const SIDES = [
  [-1, 's'],
  [1, 'd'],
] as const;
const EYE_WHITE: RGB = [0.95, 0.95, 0.92];
export const PUPPET_SKIN: RGB = [0.88, 0.66, 0.52];

/** pezzo con rotazione facoltativa, tutto moltiplicato per sc */
function maker(k: Kit, sc = 1) {
  return (
    shape: Shape,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    c: RGB,
    rx = 0,
    ry = 0,
    rz = 0,
    o: PartOpts = {},
  ) =>
    k.part(shape, x * sc, y * sc, z * sc, sx * sc, sy * sc, sz * sc, c, {
      ...o,
      rot: rx || ry || rz ? [rx, ry, rz] : undefined,
    });
}

/** k.n della persona svenuta, e dove stanno i corpi rigidi del ragdoll (characters/ragdoll.ts) */
export const PERSON_LIMP = -2;
export const LIMP_PIVOTS: Record<string, [number, number, number]> = {
  busto: [0, 0.92, 0],
  testa: [0, 1.47, 0],
  'braccio-s': [-0.36, 0.88, 0.02],
  'braccio-d': [0.36, 0.88, 0.02],
  'gamba-s': [-0.13, 0.36, 0],
  'gamba-d': [0.13, 0.36, 0],
};

/** lo stesso per il cane a pezzi staccati (stesso k.n) */
export const DOG_PIVOTS: Record<string, [number, number, number]> = {
  busto: [0, 0.42, 0],
  testa: [0, 0.6, -0.36],
  'zampa-as': [-0.09, 0.17, -0.2],
  'zampa-ad': [0.09, 0.17, -0.2],
  'zampa-ps': [-0.09, 0.17, 0.2],
  'zampa-pd': [0.09, 0.17, 0.2],
};

type Kind = 'nonna' | 'nonno' | 'uomo' | 'donna' | 'bimbo' | 'operaio' | 'studente' | 'fazzoletto';

const HAIR: RGB[] = [
  [0.15, 0.1, 0.07],
  [0.4, 0.27, 0.15],
  [0.6, 0.42, 0.2],
  [0.1, 0.09, 0.08],
];
/** i colori fra cui si sceglie, per ogni pezzo a colore (colore_<slot> nei .glb di blender/persona/) */
const LOOKS: Record<
  Kind,
  Partial<Record<'maglia' | 'sotto' | 'capelli' | 'fazzoletto' | 'berretto', RGB[]>>
> = {
  nonna: {
    maglia: [
      [0.25, 0.2, 0.3],
      [0.35, 0.18, 0.2],
      [0.2, 0.25, 0.35],
      [0.4, 0.33, 0.28],
    ],
    sotto: [
      [0.35, 0.3, 0.28],
      [0.3, 0.28, 0.35],
      [0.25, 0.22, 0.2],
    ],
    fazzoletto: [
      [0.8, 0.2, 0.2],
      [0.9, 0.85, 0.7],
      [0.3, 0.35, 0.6],
      [0.7, 0.6, 0.2],
      [0.25, 0.25, 0.27],
    ],
    capelli: [[0.75, 0.74, 0.72]],
  },
  nonno: {
    maglia: [
      [0.3, 0.3, 0.3],
      [0.35, 0.28, 0.2],
      [0.25, 0.3, 0.28],
      [0.45, 0.42, 0.36],
    ],
    sotto: [
      [0.2, 0.2, 0.22],
      [0.3, 0.28, 0.25],
    ],
    capelli: [
      [0.85, 0.84, 0.8],
      [0.7, 0.7, 0.68],
    ],
    berretto: [
      [0.3, 0.3, 0.32],
      [0.35, 0.3, 0.25],
      [0.2, 0.22, 0.3],
    ],
  },
  uomo: {
    maglia: [
      [0.15, 0.2, 0.45],
      [0.12, 0.12, 0.14],
      [0.45, 0.1, 0.1],
      [0.86, 0.85, 0.8],
      [0.3, 0.45, 0.3],
    ],
    sotto: [
      [0.15, 0.2, 0.45],
      [0.12, 0.12, 0.14],
      [0.3, 0.3, 0.34],
    ],
    capelli: HAIR,
  },
  donna: {
    maglia: [
      [0.75, 0.4, 0.5],
      [0.3, 0.55, 0.6],
      [0.85, 0.75, 0.4],
      [0.9, 0.9, 0.85],
      [0.6, 0.2, 0.25],
    ],
    sotto: [
      [0.3, 0.25, 0.35],
      [0.2, 0.25, 0.4],
      [0.45, 0.3, 0.25],
      [0.25, 0.25, 0.27],
    ],
    capelli: HAIR,
  },
  bimbo: {
    maglia: [
      [0.85, 0.3, 0.2],
      [0.2, 0.5, 0.8],
      [0.9, 0.8, 0.3],
      [0.3, 0.65, 0.35],
    ],
    sotto: [
      [0.2, 0.3, 0.55],
      [0.3, 0.3, 0.32],
      [0.5, 0.35, 0.2],
    ],
    capelli: HAIR,
  },
  operaio: {
    // la tuta da lavoro: sopra e sotto dello stesso colore
    maglia: [
      [0.2, 0.28, 0.45],
      [0.3, 0.35, 0.25],
      [0.35, 0.3, 0.25],
    ],
    capelli: HAIR,
    berretto: [
      [0.2, 0.2, 0.23],
      [0.55, 0.15, 0.12],
      [0.25, 0.3, 0.4],
    ],
  },
  studente: {
    maglia: [
      [0.2, 0.28, 0.2],
      [0.12, 0.12, 0.15],
      [0.55, 0.12, 0.12],
      [0.25, 0.3, 0.5],
    ],
    sotto: [
      [0.22, 0.3, 0.5],
      [0.3, 0.38, 0.55],
      [0.15, 0.15, 0.18],
    ],
    capelli: HAIR,
  },
  fazzoletto: {
    // il cappotto: anche la falda sotto la cintura è «sotto», dello stesso colore
    maglia: [
      [0.4, 0.3, 0.22],
      [0.3, 0.32, 0.38],
      [0.45, 0.2, 0.2],
      [0.3, 0.35, 0.3],
    ],
    fazzoletto: [
      [0.75, 0.2, 0.2],
      [0.2, 0.3, 0.6],
      [0.2, 0.45, 0.3],
    ],
  },
};
/** Filipp Rotonov, il cassiere dello Sputnik: sempre uguale */
const ROTONOV: Record<string, RGB> = {
  pelle: [0.86, 0.66, 0.55],
  maglia: [0.16, 0.15, 0.17],
  sotto: [0.2, 0.2, 0.24],
  capelli: [0.36, 0.24, 0.14],
};

/** il milite (blender/persona/milite.py): la divisa blu scuro del foglio di riferimento, sempre uguale */
const MILITE: Record<string, RGB> = {
  pelle: [0.85, 0.62, 0.48],
  maglia: [0.22, 0.23, 0.34],
  sotto: [0.22, 0.23, 0.34],
  capelli: [0.18, 0.12, 0.08],
  berretto: [0.22, 0.23, 0.34],
};

/** anca e ginocchio di chi sta in piedi (blender/persona/persone.py), prima di rimpicciolire il bambino */
const HIP = 0.62;
const KNEE = 0.34;

/** gira un pezzo attorno all'asse x che passa per (y, z): il pezzo del .glb non ha ancora rotazioni */
function bend(p: Part, y: number, z: number, a: number) {
  const dy = p.pos[1] - y,
    dz = p.pos[2] - z;
  const c = Math.cos(a),
    s = Math.sin(a);
  p.pos = [p.pos[0], y + dy * c - dz * s, z + dy * s + dz * c];
  p.rot = [a, 0, 0];
}

/**
 * La persona del quartiere, fatta in Blender (blender/persona/): k.n -1 in piedi, -2 a terra (a pezzi, per il
 * ragdoll), altrimenti seduta con il sedile a quell'altezza (per terra se è più bassa di 20 cm: gambe distese).
 */
function person(k: Kit) {
  /** «capellone»: Filipp Rotonov, il cassiere dello Sputnik (ora è un asset suo: filipp-rotonov) */
  const rotonov = k.variant === 'capellone';
  /** «milite»: l'agente della milizia, qui solo per il ragdoll (in piedi è l'asset milite) */
  const cop = k.variant === 'milite';
  const kind = (rotonov || cop ? 'uomo' : k.variant) as Kind;
  const sc = kind === 'bimbo' ? 0.62 : 1;
  if (rotonov) Object.assign(k.c, ROTONOV);
  else if (cop) Object.assign(k.c, MILITE);
  else {
    const look = LOOKS[kind];
    k.c.pelle = k.pick(SKINS);
    for (const [slot, list] of Object.entries(look)) k.c[slot] = k.pick(list);
    if (!look.sotto) k.c.sotto = k.c.maglia!;
    k.c.capelli ??= k.pick(HAIR);
  }
  k.model(rotonov ? 'filipp-rotonov' : cop ? 'milite' : 'persona');
  // pezzi nuovi: chi li sposta non tocca quelli della libreria dei modelli
  for (const p of k.parts) {
    p.pos = [...p.pos];
    p.size = [...p.size];
  }
  if (k.n === PERSON_LIMP) {
    // a terra (ragdoll): ogni pezzo nel suo gruppo, col perno al centro del suo corpo rigido
    for (const p of k.parts) {
      if (p.tag === 'gonna') p.tag = 'busto';
      p.tag ??= p.pos[1] > (HIP + 0.7) * sc ? 'testa' : 'busto';
    }
    for (const [name, [x, y, z]] of Object.entries(LIMP_PIVOTS))
      k.anchor(name, x * sc, y * sc, z * sc);
    return;
  }
  if (k.n < 0) return;
  // seduta: tutto giù fino al sedile, cosce in avanti, stinchi giù fino a terra (o distese, per terra)
  const hip = (k.n + 0.08) * sc;
  const down = hip - HIP * sc;
  const flat = hip < 0.2 * sc;
  const shin = (HIP - KNEE) * sc;
  for (const p of k.parts) {
    const y0 = p.pos[1];
    p.pos[1] += down;
    if (p.tag === 'gonna') {
      // la gonna (o la falda del cappotto) si stende sulle cosce, lunga fin poco oltre il ginocchio
      const bottom = y0 - p.size[1] / 2;
      const f = Math.min(1, (shin + 0.08 * sc) / Math.max(0.01, HIP * sc - bottom));
      p.pos[1] = hip + (y0 - HIP * sc) * f;
      p.size[1] *= f;
      // girata in avanti, schiacciata: un grembo sulle cosce, non un barile
      p.size[2] *= 0.55;
      bend(p, hip + 0.05 * sc, 0, Math.PI / 2);
    } else if (p.tag?.startsWith('gamba-')) {
      if (flat || y0 > KNEE * sc) bend(p, hip, 0, Math.PI / 2);
      else if (y0 < 0.11 * sc) p.pos = [p.pos[0], y0, -shin];
      else {
        // lo stinco va dalla scarpa al ginocchio, quanto è alto il sedile
        const top = hip,
          foot = 0.07 * sc;
        p.pos = [p.pos[0], (top + foot) / 2, -shin];
        p.size[1] = Math.max(0.02, top - foot);
      }
    }
  }
}

/**
 * La testa del pupazzo (blender/pupazzo, in coordinate del gioco): un ellissoide. I cappelli ci si appoggiano sopra:
 * la calotta è un ellissoide più alto che esce dalla testa proprio all'orlo, così non galleggia e non buca.
 */
const HEAD = { y: 1.477, z: -0.004, rx: 0.245, ry: 0.273, rz: 0.237 };
/** quanto è larga la testa a quell'altezza (0..1 dei raggi) */
const headAt = (y: number) => Math.sqrt(Math.max(0, 1 - ((y - HEAD.y) / HEAD.ry) ** 2));
/** calotta che esce dalla testa all'altezza `brim`, spessa `t` in cima */
function crown(brim: number, t: number) {
  const top = HEAD.y + HEAD.ry + t;
  const f = headAt(brim);
  const q = 1 - ((f * HEAD.rx + 0.3 * t) / (HEAD.rx + t)) ** 2;
  const ry = (top - brim) / (1 + Math.sqrt(Math.max(0, q)));
  return { y: top - ry, rx: HEAD.rx + t, ry, rz: HEAD.rz + t };
}
/** punto sulla calotta: angolo attorno (0 = davanti) e altezza */
function onCrown(
  c: ReturnType<typeof crown>,
  a: number,
  y: number,
  out = 0,
): [number, number, number] {
  const f = Math.sqrt(Math.max(0, 1 - ((y - c.y) / c.ry) ** 2));
  return [Math.sin(a) * (c.rx * f + out), y, HEAD.z - Math.cos(a) * (c.rz * f + out)];
}
/** fascia attorno alla testa all'altezza y (dal centro), alta h, staccata di `out` */
function band(k: Kit, y: number, h: number, out: number, c: RGB, o: PartOpts) {
  const f = headAt(y + h / 2) * 0.5 + headAt(y - h / 2) * 0.5;
  k.part('cyl', 0, y, HEAD.z, HEAD.rx * f + out, h, HEAD.rz * f + out, c, o);
}

/**
 * Bandana stampata: una calotta fitta (sfera di raggio 1 tagliata all'orlo) con il disegno nei colori dei vertici.
 * Il gioco non usa texture: con tanti vertici i pois e la bandiera si leggono come stoffa stampata.
 */
const BANDANA_SEG = [180, 56] as const;
const bandanaGeos = new Map<string, THREE.BufferGeometry>();
function bandanaGeo(cy: number, ry: number, brim: number) {
  const theta = Math.acos(Math.max(-1, Math.min(1, (brim - cy) / ry)));
  const key = theta.toFixed(4);
  let g = bandanaGeos.get(key);
  if (!g)
    bandanaGeos.set(
      key,
      (g = new THREE.SphereGeometry(1, BANDANA_SEG[0], BANDANA_SEG[1], 0, Math.PI * 2, 0, theta)),
    );
  return g;
}
const bandanaPaint = new Map<string, Float32Array>();
function bandanaColors(c: ReturnType<typeof crown>, kind: 'pois' | 'bandiera') {
  const g = bandanaGeo(c.y, c.ry, 1.56);
  const key = `${kind}|${g.uuid}`;
  const done = bandanaPaint.get(key);
  if (done) return done;
  const pos = g.attributes.position!;
  const out = new Float32Array(pos.count * 3);
  const RED: RGB = [0.72, 0.12, 0.12];
  const WHITE: RGB = [0.95, 0.94, 0.9];
  const BLUE: RGB = [0.0, 0.25, 0.62];
  const YELLOW: RGB = [0.98, 0.82, 0.0];
  const FLAG_RED: RGB = [0.8, 0.08, 0.15];
  const BROWN: RGB = [0.55, 0.33, 0.12];
  for (let i = 0; i < pos.count; i++) {
    // punto vero sulla testa (metri): x di lato, y in su, z indietro (davanti = -z)
    const x = pos.getX(i) * c.rx;
    const y = c.y + pos.getY(i) * c.ry;
    const z = pos.getZ(i) * c.rz;
    let col: RGB;
    if (kind === 'pois') {
      // pois su una griglia sfalsata, misurata lungo la stoffa (angolo attorno × raggio, altezza)
      const a = Math.atan2(x, -z) * 0.25;
      const row = Math.round((y - 1.56) / 0.05);
      const shift = row % 2 ? 0.025 : 0;
      const da = ((((a - shift) % 0.05) + 0.05) % 0.05) - 0.025;
      const dy = y - 1.56 - row * 0.05;
      col = da * da + dy * dy < 0.013 ** 2 ? WHITE : RED;
    } else {
      // il tricolore dalla fronte alla nuca; lo stemma sulla fascia gialla, davanti
      col = x < -0.075 ? BLUE : x > 0.075 ? FLAG_RED : YELLOW;
      const ex = x / 0.035;
      const ey = (y - 1.64) / 0.045;
      if (z < 0 && ex * ex + ey * ey < 1) col = BROWN;
      if (z < 0 && Math.abs(x) < 0.016 && y > 1.6 && y < 1.66) col = FLAG_RED; // lo scudo
    }
    out.set(col, i * 3);
  }
  bandanaPaint.set(key, out);
  return out;
}

function hats(k: Kit, hat: number, t: PartOpts, shade: (c: RGB, f: number) => RGB) {
  const blobAt = (p: [number, number, number], r: number, c: RGB, o: PartOpts = t) =>
    k.blob(p[0], p[1], p[2], r, r, r, c, o);
  if (hat === 0) {
    // berretto di lana: calotta, risvolto a coste, la piega in cima
    const wool: RGB = [0.2, 0.2, 0.23];
    const c = crown(1.57, 0.03);
    k.blob(0, c.y, HEAD.z, c.rx, c.ry, c.rz, wool, t);
    band(k, 1.605, 0.08, 0.045, shade(wool, 1.3), t);
    const f = headAt(1.605);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const x = Math.sin(a) * (HEAD.rx * f + 0.046);
      const z = HEAD.z - Math.cos(a) * (HEAD.rz * f + 0.046);
      k.box(x, 1.605, z, 0.008, 0.078, 0.006, shade(wool, 1.05), { ...t, rot: [0, a, 0] });
    }
    k.blob(0, c.y + c.ry - 0.012, HEAD.z + 0.02, 0.1, 0.03, 0.07, shade(wool, 1.1), t);
  } else if (hat === 1) {
    // coppola di tweed: piatta, tirata in avanti sulla visiera, bottone in cima
    const tw: RGB = [0.42, 0.36, 0.28];
    const c = crown(1.63, 0.025);
    k.blob(0, c.y + 0.01, HEAD.z - 0.03, c.rx + 0.015, c.ry * 0.85, c.rz + 0.04, tw, t);
    band(k, 1.64, 0.03, 0.012, shade(tw, 0.85), t);
    k.blob(0, 1.635, HEAD.z - 0.255, 0.2, 0.022, 0.1, shade(tw, 0.9), { ...t, rot: [-0.12, 0, 0] });
    k.blob(0, c.y + c.ry * 0.85 + 0.005, HEAD.z - 0.04, 0.022, 0.012, 0.022, shade(tw, 0.7), t);
  } else if (hat === 2) {
    // colbacco di pelo: cilindro morbido, cima di stoffa, orecchie rialzate, ciuffi
    const fur: RGB = [0.35, 0.25, 0.17];
    const f = headAt(1.6);
    k.part('cyl', 0, 1.68, HEAD.z, HEAD.rx * f + 0.05, 0.17, HEAD.rz * f + 0.05, fur, t);
    k.blob(0, 1.765, HEAD.z, HEAD.rx * f + 0.045, 0.035, HEAD.rz * f + 0.045, shade(fur, 0.55), t);
    k.part(
      'torus',
      0,
      1.605,
      HEAD.z,
      HEAD.rx * f + 0.07,
      HEAD.rx * f + 0.07,
      HEAD.rz * f + 0.07,
      shade(fur, 1.2),
      {
        ...t,
        rot: [Math.PI / 2, 0, 0],
      },
    );
    for (const s of [-1, 1]) {
      k.blob(s * 0.27, 1.6, HEAD.z + 0.02, 0.04, 0.1, 0.11, shade(fur, 1.2), {
        ...t,
        rot: [0, 0, s * 0.35],
      });
      k.blob(s * 0.25, 1.695, HEAD.z + 0.02, 0.025, 0.012, 0.08, shade(fur, 0.6), t); // laccio
    }
  } else if (hat === 4) {
    // cappellino da baseball: sei spicchi, visiera lunga e curva, bottone, fibbia dietro
    const cap: RGB = [0.75, 0.15, 0.12];
    const c = crown(1.6, 0.02);
    k.blob(0, c.y, HEAD.z, c.rx, c.ry, c.rz, cap, t);
    band(k, 1.615, 0.03, 0.012, shade(cap, 0.85), t);
    k.blob(0, 1.61, HEAD.z - 0.3, 0.18, 0.02, 0.13, shade(cap, 0.85), { ...t, rot: [-0.1, 0, 0] });
    k.blob(0, 1.607, HEAD.z - 0.31, 0.16, 0.012, 0.11, shade(cap, 0.65), {
      ...t,
      rot: [-0.1, 0, 0],
    });
    blobAt([0, c.y + c.ry, HEAD.z], 0.022, shade(cap, 0.7));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      for (const y of [1.66, 1.71, 1.75]) blobAt(onCrown(c, a, y, 0.002), 0.008, shade(cap, 0.7));
    }
    k.box(0, 1.63, HEAD.z + c.rz * headAt(1.63) + 0.01, 0.1, 0.03, 0.02, [0.75, 0.75, 0.78], t);
  } else if (hat === 5) {
    // cappello di feltro: tesa larga un po' rialzata dietro, cupola pizzicata, nastro
    const felt: RGB = [0.22, 0.2, 0.19];
    const f = headAt(1.63);
    k.part('cyl', 0, 1.635, HEAD.z, HEAD.rx * f + 0.16, 0.02, HEAD.rz * f + 0.15, felt, {
      ...t,
      rot: [0.08, 0, 0],
    });
    k.part('cyl', 0, 1.715, HEAD.z, HEAD.rx * f + 0.025, 0.16, HEAD.rz * f + 0.02, felt, t);
    k.blob(0, 1.795, HEAD.z, HEAD.rx * f + 0.025, 0.04, HEAD.rz * f + 0.02, felt, t);
    k.part(
      'cyl',
      0,
      1.665,
      HEAD.z,
      HEAD.rx * f + 0.03,
      0.04,
      HEAD.rz * f + 0.025,
      [0.55, 0.15, 0.12],
      t,
    );
    k.blob(0, 1.83, HEAD.z, 0.07, 0.02, 0.12, shade(felt, 0.65), t); // la piega in cima
    k.blob(HEAD.rx * f + 0.03, 1.67, HEAD.z + 0.04, 0.01, 0.03, 0.03, [0.85, 0.75, 0.3], t); // piuma corta
  } else if (hat === 6 || hat === 9) {
    // bandana stampata (a pois rossa, o la bandiera moldava), col nodo e le code dietro
    const red: RGB = [0.72, 0.12, 0.12];
    const c = crown(1.56, 0.014);
    k.parts.push({
      shape: 'sphere',
      pos: [0, c.y, HEAD.z],
      size: [c.rx, c.ry, c.rz],
      color: red,
      geo: bandanaGeo(c.y, c.ry, 1.56),
      colors: bandanaColors(c, hat === 9 ? 'bandiera' : 'pois'),
      layer: 'clay',
      solid: false,
      tag: t.tag,
    });
    k.blob(0, 1.585, HEAD.z + 0.25, 0.05, 0.04, 0.04, red, t);
    for (const s of [-1, 1])
      k.blob(s * 0.045, 1.5, HEAD.z + 0.265, 0.035, 0.08, 0.012, red, {
        ...t,
        rot: [0.2, 0, s * 0.35],
      });
  } else if (hat === 7) {
    // basco: un disco morbido inclinato da un lato, il codino in cima, l'orlo di cuoio
    const wool: RGB = [0.12, 0.13, 0.2];
    const c = crown(1.62, 0.02);
    k.blob(0.03, c.y + 0.02, HEAD.z - 0.01, c.rx + 0.05, c.ry * 0.75, c.rz + 0.05, wool, {
      ...t,
      rot: [0.05, 0, -0.2],
    });
    band(k, 1.625, 0.025, 0.014, [0.2, 0.14, 0.1], t);
    k.cyl(0.07, c.y + c.ry * 0.75 + 0.02, HEAD.z, 0.008, 0.035, wool, t);
  } else if (hat === 8) {
    // cappello da pescatore: calotta morbida con le cuciture, tesa che scende tutt'attorno
    const cloth: RGB = [0.42, 0.45, 0.3];
    const c = crown(1.6, 0.03);
    k.blob(0, c.y, HEAD.z, c.rx, c.ry * 0.95, c.rz, cloth, t);
    band(k, 1.605, 0.03, 0.032, shade(cloth, 0.8), t);
    k.part('cone', 0, 1.655, HEAD.z, 0.36, 0.16, 0.35, shade(cloth, 0.92), t);
    for (let i = 0; i < 4; i++)
      blobAt(onCrown(c, (i / 4) * Math.PI * 2 + 0.6, 1.74, 0.001), 0.009, shade(cloth, 0.7));
  }
}

/**
 * Cappelli e accessori del pupazzo della banda (il corpo è fatto in Blender: assets/pupazzo.ts), già al
 * posto giusto: origine ai piedi del pupazzo, etichette «busto» e «testa» col perno dei suoi pezzi.
 */
function extras(k: Kit) {
  const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
  const hat = k.n % 10;
  const extra = Math.floor(k.n / 10) % 10;
  const neck = Math.floor(k.n / 100) % 10;
  const hands = Math.floor(k.n / 1000) % 10;
  const GOLD: RGB = [0.95, 0.75, 0.2];
  const b = { tag: 'busto' };
  const t = { tag: 'testa' };
  if (extra === 3) {
    // catena d'oro sulla canottiera
    k.torus(0, 1.15, -0.195, 0.14, [0.95, 0.75, 0.2], { ...b, rot: [0.63, 0, 0] });
    k.blob(0, 1.02, -0.285, 0.035, 0.04, 0.015, [0.95, 0.75, 0.2], b);
  }
  hats(k, hat, t, shade);
  if (extra === 1) {
    // baffoni
    for (const s of [-1, 1])
      k.blob(s * 0.05, 1.375, -0.27, 0.06, 0.025, 0.03, [0.25, 0.15, 0.1], {
        ...t,
        rot: [0, 0, s * 0.25],
      });
  } else if (extra === 2) {
    // occhiali da sole
    for (const s of [-1, 1]) k.box(s * 0.09, 1.52, -0.25, 0.1, 0.07, 0.02, [0.05, 0.05, 0.07], t);
    k.box(0, 1.53, -0.25, 0.08, 0.015, 0.015, [0.75, 0.65, 0.3], t);
  } else if (extra === 5) {
    // occhiali tondi di metallo
    for (const s of [-1, 1]) {
      k.torus(s * 0.09, 1.52, -0.255, 0.045, [0.65, 0.6, 0.5], t);
      k.blob(s * 0.09, 1.52, -0.25, 0.04, 0.04, 0.005, [0.75, 0.82, 0.85], t);
    }
    k.box(0, 1.525, -0.26, 0.05, 0.008, 0.008, [0.65, 0.6, 0.5], t);
  } else if (extra === 6) {
    // a goccia, montatura d'oro e lenti fumé
    for (const s of [-1, 1]) {
      k.blob(s * 0.09, 1.51, -0.255, 0.06, 0.05, 0.012, [0.25, 0.2, 0.15], t);
      k.box(s * 0.09, 1.555, -0.258, 0.12, 0.01, 0.01, GOLD, t);
    }
    k.box(0, 1.545, -0.262, 0.06, 0.008, 0.008, GOLD, t);
  } else if (extra === 4) {
    // sigaretta all'angolo della bocca, con la brace
    k.cyl(0.07, 1.34, -0.27, 0.01, 0.1, [0.95, 0.93, 0.88], {
      ...t,
      rot: [Math.PI / 2 - 0.25, 0, 0],
    });
    k.blob(0.07, 1.33, -0.32, 0.012, 0.012, 0.012, [1, 0.45, 0.1], { ...t, layer: 'glow' });
  }
  if (neck === 1) {
    // le cuffie del walkman abbassate sul collo: archetto d'acciaio dietro, spugne arancioni sulle clavicole
    k.torus(0, 1.2, 0.02, 0.2, [0.7, 0.7, 0.74], { ...b, rot: [Math.PI / 2 - 0.3, 0, 0] });
    for (const s of [-1, 1]) {
      k.cyl(s * 0.17, 1.12, -0.12, 0.06, 0.035, [0.2, 0.2, 0.22], { ...b, rot: [0.4, 0, s * 0.6] });
      k.blob(s * 0.16, 1.13, -0.15, 0.065, 0.065, 0.03, [0.95, 0.45, 0.1], {
        ...b,
        rot: [0.4, 0, s * 0.6],
      });
    }
    k.cyl(-0.2, 0.95, -0.2, 0.006, 0.35, [0.08, 0.08, 0.08], { ...b, rot: [0.2, 0, 0.1] }); // il filo
  } else if (neck === 2) {
    // sciarpa a righe, un giro e due capi davanti
    const w: RGB = [0.75, 0.15, 0.15];
    k.torus(0, 1.2, 0.0, 0.16, w, { ...b, rot: [Math.PI / 2 - 0.2, 0, 0] });
    k.blob(0, 1.2, 0.0, 0.2, 0.06, 0.2, w, b);
    for (const [s, len] of [
      [-1, 0.38],
      [1, 0.3],
    ] as const) {
      k.box(s * 0.09, 1.15 - len / 2, -0.26, 0.11, len, 0.03, w, {
        ...b,
        rot: [0.15, 0, s * 0.05],
      });
      for (let i = 1; i < 4; i++)
        k.box(s * 0.09, 1.15 - (len * i) / 4, -0.278, 0.112, 0.025, 0.012, [0.95, 0.9, 0.8], {
          ...b,
          rot: [0.15, 0, s * 0.05],
        });
    }
  } else if (neck === 3) {
    // borsello di pelle a tracolla: la cinghia dalla spalla destra al fianco sinistro
    const leather: RGB = [0.3, 0.18, 0.1];
    k.box(0.0, 0.98, -0.31, 0.04, 0.68, 0.015, leather, { ...b, rot: [0, 0, 0.7] });
    k.box(-0.26, 0.72, -0.22, 0.2, 0.16, 0.07, leather, { ...b, rot: [0, 0.4, 0] });
    k.box(-0.26, 0.78, -0.255, 0.2, 0.05, 0.01, shade(leather, 0.75), { ...b, rot: [0, 0.4, 0] });
    k.box(-0.26, 0.75, -0.262, 0.03, 0.03, 0.01, GOLD, { ...b, rot: [0, 0.4, 0] });
  }
  for (const [s, side] of SIDES) {
    const h = { tag: `avambraccio-${side}` };
    // il polso (perno della mano: ±0,38; 0,69; 0) e le dita sotto
    if ((hands === 1 || hands === 4) && s < 0) {
      k.torus(s * 0.38, 0.71, 0, 0.052, GOLD, { ...h, rot: [Math.PI / 2, 0, 0] });
      k.cyl(s * 0.38, 0.71, -0.055, 0.028, 0.012, GOLD, { ...h, rot: [Math.PI / 2, 0, 0] });
      k.cyl(s * 0.38, 0.71, -0.062, 0.022, 0.004, [0.95, 0.93, 0.85], {
        ...h,
        rot: [Math.PI / 2, 0, 0],
      });
    }
    if (hands === 2 || hands === 4)
      for (const dz of [-0.03, 0.0, 0.03])
        k.torus(s * 0.388, 0.55, dz - 0.012, 0.022, GOLD, { ...h, rot: [Math.PI / 2, 0, 0] });
    if (hands === 3) {
      const g: RGB = [0.12, 0.1, 0.09];
      k.blob(s * 0.383, 0.6, -0.012, 0.055, 0.1, 0.07, g, h);
      k.cyl(s * 0.38, 0.69, 0, 0.055, 0.05, shade(g, 1.3), h);
      k.blob(s * 0.37, 0.61, -0.075, 0.025, 0.045, 0.025, g, h);
    }
  }
}

export const PERSONE = defineAssets([
  {
    id: 'persona',
    name: 'Persona del quartiere',
    cat: 'persone',
    front: '-z',
    variants: [
      'nonna',
      'nonno',
      'uomo',
      'donna',
      'bimbo',
      'operaio',
      'studente',
      'fazzoletto',
      'capellone',
      'milite',
    ],
    // n: altezza del sedile, -1 = in piedi, -2 = svenuta (a pezzi, per il ragdoll)
    n: -1,
    build: person,
  },
  {
    id: 'filipp-rotonov',
    name: 'Filipp Rotonov, il cassiere dello Sputnik',
    cat: 'persone',
    front: '-z',
    n: -1,
    build(k) {
      Object.assign(k.c, ROTONOV);
      k.model('filipp-rotonov');
    },
  },
  {
    id: 'pupazzo-accessori',
    name: 'Cappelli e accessori del pupazzo',
    cat: 'persone',
    front: '-z',
    // n: cappello (unità) + accessorio (decine), vedi OUTFIT in shared
    n: 0,
    build: extras,
  },
  {
    id: 'milite',
    name: 'Milite con la torcia',
    cat: 'persone',
    front: '-z',
    // in Blender (blender/persona/milite.py), dal foglio di riferimento della milizia: una persona come le altre,
    // con gambe e braccia che si muovono (gamba-s/d, braccio-s/d), la torcia nella destra
    n: -1,
    build(k) {
      Object.assign(k.c, MILITE);
      k.model('milite');
    },
  },
  {
    id: 'zio-tolea',
    name: 'Zio Tolea sullo sgabello',
    cat: 'persone',
    front: '-z',
    build(k) {
      const skin: RGB = [0.85, 0.62, 0.5];
      const coat: RGB = [0.32, 0.3, 0.26];
      k.box(0, 0.25, 0.05, 0.6, 0.5, 0.6, C.darkWood, { solid: true }); // sgabello
      k.blob(0, 0.95, 0, 0.42, 0.48, 0.38, coat);
      k.blob(0, 1.58, -0.02, 0.24, 0.24, 0.24, skin);
      k.blob(0, 1.55, -0.26, 0.08, 0.07, 0.07, skin);
      k.box(0, 1.47, -0.24, 0.22, 0.05, 0.05, [0.12, 0.1, 0.09]); // baffi
      for (const s of [-1, 1]) {
        k.blob(s * 0.09, 1.65, -0.23, 0.05, 0.05, 0.05, EYE_WHITE);
        k.blob(s * 0.09, 1.65, -0.27, 0.025, 0.025, 0.025, DARK);
        k.blob(s * 0.3, 1.12, -0.45, 0.11, 0.09, 0.1, skin);
      }
      // coppola
      k.box(0, 1.8, -0.02, 0.48, 0.1, 0.5, [0.25, 0.22, 0.2]);
      k.box(0, 1.77, -0.28, 0.44, 0.04, 0.12, [0.22, 0.2, 0.18]);
    },
  },
  {
    id: 'cane',
    name: 'Cane randagio',
    cat: 'persone',
    front: '-z',
    build(k) {
      const P = maker(k);
      const coat = k.pick<RGB>([
        [0.55, 0.4, 0.25],
        [0.2, 0.17, 0.15],
        [0.75, 0.68, 0.55],
        [0.45, 0.3, 0.2],
      ]);
      const dark: RGB = [coat[0] * 0.5, coat[1] * 0.5, coat[2] * 0.5];
      // steso (characters/ragdoll.ts): a pezzi staccati, con gli occhi chiusi
      const limp = k.n === PERSON_LIMP;
      P('sphere', 0, 0.42, 0, 0.16, 0.16, 0.34, coat);
      P('sphere', 0, 0.6, -0.36, 0.13, 0.13, 0.13, coat);
      P('sphere', 0, 0.56, -0.48, 0.07, 0.06, 0.09, coat);
      P('sphere', 0, 0.58, -0.57, 0.03, 0.03, 0.03, DARK);
      for (const s of [-1, 1]) {
        P('sphere', s * 0.09, 0.72, -0.33, 0.04, 0.08, 0.03, dark, 0, 0, s * 0.4);
        P('sphere', s * 0.05, 0.64, -0.46, 0.02, limp ? 0.007 : 0.02, 0.02, DARK);
        for (const z of [-0.2, 0.2])
          P(
            'cyl',
            s * 0.09,
            0.17,
            z,
            0.04,
            0.34,
            0.04,
            coat,
            0,
            0,
            0,
            limp ? { tag: `zampa-${z < 0 ? 'a' : 'p'}${s < 0 ? 's' : 'd'}` } : {},
          );
      }
      // la coda scodinzola attorno al suo perno (tags.coda in assetMesh)
      k.anchor('coda', 0, 0.5, 0.3);
      const a = 0.7;
      P(
        'cyl',
        0,
        0.5 + 0.13 * Math.cos(a),
        0.3 + 0.13 * Math.sin(a),
        0.03,
        0.26,
        0.03,
        coat,
        a,
        0,
        0,
        {
          tag: limp ? 'busto' : 'coda',
        },
      );
      if (limp) {
        for (const p of k.parts) p.tag ??= p.pos[2] < -0.3 ? 'testa' : 'busto';
        for (const [name, at] of Object.entries(DOG_PIVOTS)) k.anchor(name, ...at);
      }
    },
  },
  {
    id: 'gatto',
    name: 'Gatto',
    cat: 'persone',
    front: '-z',
    build(k) {
      const P = maker(k);
      const fur = k.pick<RGB>([
        [0.2, 0.19, 0.18],
        [0.8, 0.5, 0.25],
        [0.6, 0.58, 0.55],
        [0.9, 0.88, 0.82],
      ]);
      P('sphere', 0, 0.15, 0, 0.12, 0.16, 0.13, fur);
      P('sphere', 0, 0.36, -0.04, 0.09, 0.085, 0.085, fur);
      for (const s of [-1, 1]) {
        P('box', s * 0.05, 0.45, -0.04, 0.04, 0.06, 0.02, fur, 0, 0, s * 0.3);
        P('sphere', s * 0.035, 0.38, -0.12, 0.018, 0.022, 0.01, [0.6, 0.7, 0.2]);
      }
      P('cyl', 0.1, 0.03, 0.1, 0.025, 0.3, 0.025, fur, Math.PI / 2, 0.8, 0);
    },
  },
  {
    id: 'piccione',
    name: 'Piccione',
    cat: 'persone',
    front: '-z',
    build(k) {
      k.blob(0, 0.1, 0, 0.07, 0.07, 0.11, [0.5, 0.52, 0.56]);
      k.blob(0, 0.18, -0.08, 0.045, 0.045, 0.045, [0.35, 0.42, 0.42]);
      k.blob(0, 0.18, -0.125, 0.012, 0.012, 0.02, [0.3, 0.25, 0.2]);
      for (const s of [-1, 1]) k.blob(s * 0.06, 0.11, 0.02, 0.02, 0.045, 0.09, [0.42, 0.44, 0.48]);
    },
  },
]);
