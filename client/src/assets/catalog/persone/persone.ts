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
  const kind = (rotonov ? 'uomo' : k.variant) as Kind;
  const sc = kind === 'bimbo' ? 0.62 : 1;
  if (rotonov) Object.assign(k.c, ROTONOV);
  else {
    const look = LOOKS[kind];
    k.c.pelle = k.pick(SKINS);
    for (const [slot, list] of Object.entries(look)) k.c[slot] = k.pick(list);
    if (!look.sotto) k.c.sotto = k.c.maglia!;
    k.c.capelli ??= k.pick(HAIR);
  }
  k.model(rotonov ? 'filipp-rotonov' : 'persona');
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
  const BEANIE: RGB = [0.2, 0.2, 0.23];
  const b = { tag: 'busto' };
  const t = { tag: 'testa' };
  if (extra === 3) {
    // catena d'oro sulla canottiera
    k.torus(0, 1.15, -0.195, 0.14, [0.95, 0.75, 0.2], { ...b, rot: [0.63, 0, 0] });
    k.blob(0, 1.02, -0.285, 0.035, 0.04, 0.015, [0.95, 0.75, 0.2], b);
  }
  if (hat === 0) {
    // berretto di lana col risvolto a coste
    k.blob(0, 1.66, 0.01, 0.265, 0.2, 0.26, BEANIE, t);
    k.cyl(0, 1.63, 0.01, 0.262, 0.09, shade(BEANIE, 1.2), t);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      k.box(
        Math.sin(a) * 0.264,
        1.63,
        0.01 + Math.cos(a) * 0.264,
        0.012,
        0.085,
        0.012,
        shade(BEANIE, 0.8),
        {
          ...t,
          rot: [0, a, 0],
        },
      );
    }
  } else if (hat === 1) {
    // coppola di tweed con la visiera
    const tw: RGB = [0.42, 0.36, 0.28];
    k.blob(0, 1.69, 0.0, 0.27, 0.1, 0.27, tw, t);
    k.blob(0, 1.655, -0.2, 0.2, 0.03, 0.13, shade(tw, 0.85), t);
  } else if (hat === 2) {
    // colbacco di pelo con le orecchie
    const fur: RGB = [0.35, 0.25, 0.17];
    k.blob(0, 1.73, 0.01, 0.3, 0.16, 0.29, fur, t);
    k.cyl(0, 1.67, 0.01, 0.29, 0.1, shade(fur, 1.25), t);
    for (const s of [-1, 1]) k.blob(s * 0.26, 1.52, 0.03, 0.06, 0.14, 0.11, shade(fur, 1.25), t);
  } else if (hat === 4) {
    // cappellino con la visiera lunga, il bottone in cima, la fibbia dietro
    const cap: RGB = [0.75, 0.15, 0.12];
    k.blob(0, 1.68, 0.02, 0.27, 0.13, 0.27, cap, t);
    k.box(0, 1.645, -0.33, 0.34, 0.025, 0.2, shade(cap, 0.85), { ...t, rot: [-0.12, 0, 0] });
    k.blob(0, 1.805, 0.02, 0.025, 0.015, 0.025, shade(cap, 0.7), t);
    k.box(0, 1.63, 0.27, 0.09, 0.03, 0.02, [0.75, 0.75, 0.78], t);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.box(
        Math.sin(a) * 0.15,
        1.76,
        0.02 + Math.cos(a) * 0.15,
        0.008,
        0.08,
        0.008,
        shade(cap, 0.75),
        {
          ...t,
          rot: [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9],
        },
      );
    }
  } else if (hat === 5) {
    // cappello di feltro: tesa larga, cupola pizzicata, nastro
    const felt: RGB = [0.22, 0.2, 0.19];
    k.cyl(0, 1.66, 0.01, 0.4, 0.025, felt, t);
    k.blob(0, 1.75, 0.01, 0.25, 0.14, 0.24, felt, t);
    k.cyl(0, 1.7, 0.01, 0.255, 0.05, [0.55, 0.15, 0.12], t);
    k.blob(0, 1.87, -0.05, 0.08, 0.03, 0.05, shade(felt, 0.7), t);
  } else if (hat === 6) {
    // bandana a fiori legata dietro
    const red: RGB = [0.72, 0.12, 0.12];
    k.blob(0, 1.62, 0.02, 0.268, 0.17, 0.265, red, t);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      k.blob(
        Math.sin(a) * 0.255,
        1.66 + (i % 2) * 0.04,
        0.02 + Math.cos(a) * 0.255,
        0.018,
        0.018,
        0.018,
        [0.95, 0.95, 0.9],
        t,
      );
    }
    k.blob(0, 1.58, 0.29, 0.05, 0.04, 0.04, red, t);
    for (const s of [-1, 1])
      k.box(s * 0.04, 1.5, 0.31, 0.05, 0.12, 0.012, red, { ...t, rot: [0.2, 0, s * 0.3] });
  }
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
    build(k) {
      const suit: RGB = [0.3, 0.34, 0.42];
      const skin = PUPPET_SKIN;
      const dark: RGB = [0.1, 0.12, 0.2];
      const black: RGB = [0.05, 0.05, 0.05];
      const b = { tag: 'busto' };
      k.anchor('busto', 0, 0.78, 0);
      k.capsule(0, 0.78, 0, 0.33, 0.8, suit, b);
      k.blob(0, 0.7, -0.12, 0.3, 0.3, 0.3, suit, b); // pancia
      const t = { tag: 'testa' };
      k.anchor('testa', 0, 1.55, 0);
      k.blob(0, 1.55, 0, 0.24, 0.24, 0.24, skin, t);
      k.blob(0, 1.52, -0.25, 0.08, 0.08, 0.08, skin, t);
      // berretto a visiera, enorme, con la fascia rossa
      k.cyl(0, 1.78, -0.03, 0.27, 0.14, dark, t);
      k.cyl(0, 1.71, 0, 0.245, 0.06, [0.65, 0.12, 0.1], t);
      k.box(0, 1.69, -0.26, 0.3, 0.03, 0.16, black, { ...t, rot: [0.25, 0, 0] });
      k.box(0, 1.44, -0.24, 0.2, 0.05, 0.05, black, t); // baffi
      for (const [s, side] of SIDES) {
        k.blob(s * 0.09, 1.6, -0.2, 0.055, 0.055, 0.055, EYE_WHITE, t);
        k.blob(s * 0.09, 1.6, -0.255, 0.025, 0.025, 0.025, black, t);
        k.anchor(`piede-${side}`, s * 0.16, 0.06, -0.08);
        k.blob(s * 0.16, 0.06, -0.08, 0.13, 0.078, 0.208, black, { tag: `piede-${side}` });
        const h = { tag: `mano-${side}` };
        k.anchor(h.tag, s * 0.45, 0.9, -0.12);
        k.blob(s * 0.45, 0.9, -0.12, 0.1, 0.1, 0.1, skin, h);
        // torcia nella destra
        if (s > 0) k.cyl(0.45, 0.95, -0.3, 0.045, 0.25, black, { ...h, rot: [Math.PI / 2, 0, 0] });
      }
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
