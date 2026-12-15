import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit, type PartOpts, type Shape } from '../../kit';

// Persone, animali e pupazzi. Al contrario dei mobili guardano verso -z (come il giocatore):
// front: '-z'. Origine ai piedi.

const SKINS: RGB[] = [
  [0.88, 0.66, 0.52],
  [0.8, 0.58, 0.45],
  [0.92, 0.72, 0.6],
];
const DARK: RGB = [0.06, 0.05, 0.05];
const dim = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
const SIDES = [
  [-1, 's'],
  [1, 'd'],
] as const;
const EYE_WHITE: RGB = [0.95, 0.95, 0.92];
export const PUPPET_SKIN: RGB = [0.88, 0.66, 0.52];

/** pezzo con rotazione facoltativa, tutto moltiplicato per sc (il bambino è una persona in piccolo) */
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

type Kind = 'nonna' | 'nonno' | 'uomo' | 'donna' | 'bimbo';

function person(k: Kit) {
  /** «capellone»: un uomo coi capelli castani lunghi fin sotto le spalle (Filipp, il cassiere dello Sputnik) */
  const longHair = k.variant === 'capellone';
  const kind = (longHair ? 'uomo' : k.variant) as Kind;
  const sc = kind === 'bimbo' ? 0.62 : 1;
  const P = maker(k, sc);
  /** perno di un pezzo che si muove (gambe e braccia di chi cammina) */
  const pivot = (name: string, x: number, y: number, z: number) =>
    k.anchor(name, x * sc, y * sc, z * sc);
  const pick = <T>(a: T[]) => k.pick(a);
  const skin = pick(SKINS);
  let top: RGB, legs: RGB;
  const skirt = kind === 'nonna' || (kind === 'donna' && k.rnd() < 0.7);
  switch (kind) {
    case 'nonna':
      top = pick<RGB>([
        [0.25, 0.2, 0.3],
        [0.35, 0.18, 0.2],
        [0.2, 0.25, 0.35],
        [0.4, 0.33, 0.28],
      ]);
      legs = [0.35, 0.3, 0.28];
      break;
    case 'nonno':
      top = pick<RGB>([
        [0.3, 0.3, 0.3],
        [0.35, 0.28, 0.2],
        [0.25, 0.3, 0.28],
        [0.82, 0.8, 0.74],
      ]);
      legs = [0.2, 0.2, 0.22];
      break;
    case 'uomo':
      top = pick<RGB>([
        [0.15, 0.2, 0.45],
        [0.12, 0.12, 0.14],
        [0.45, 0.1, 0.1],
        [0.86, 0.85, 0.8],
        [0.3, 0.45, 0.3],
      ]);
      legs = pick<RGB>([
        [0.15, 0.2, 0.45],
        [0.12, 0.12, 0.14],
        [0.3, 0.3, 0.34],
      ]);
      break;
    case 'donna':
      top = pick<RGB>([
        [0.75, 0.4, 0.5],
        [0.3, 0.55, 0.6],
        [0.85, 0.75, 0.4],
        [0.9, 0.9, 0.85],
        [0.6, 0.2, 0.25],
      ]);
      legs = skirt ? skin : [0.2, 0.25, 0.4];
      break;
    default:
      top = pick<RGB>([
        [0.85, 0.3, 0.2],
        [0.2, 0.5, 0.8],
        [0.9, 0.8, 0.3],
        [0.3, 0.65, 0.35],
      ]);
      legs = skin;
      break;
  }
  // n: altezza del sedile (prima di rimpicciolire il bambino); negativo = in piedi
  const seated = k.n >= 0;
  const hip = seated ? k.n + 0.08 : 0.62;
  const belly = kind === 'nonno' ? 1.18 : kind === 'nonna' ? 1.12 : 1;
  // gambe e scarpe
  for (const [s, side] of SIDES) {
    if (!seated) {
      const o = { tag: `gamba-${side}` };
      pivot(o.tag, s * 0.11, 0.62, 0);
      P('cyl', s * 0.11, 0.31, 0, 0.075, 0.62, 0.075, legs, 0, 0, 0, o);
      P('sphere', s * 0.11, 0.05, -0.06, 0.09, 0.06, 0.14, DARK, 0, 0, 0, o);
    } else {
      P('cyl', s * 0.11, hip, -0.2, 0.08, 0.42, 0.08, legs, Math.PI / 2);
      P('cyl', s * 0.11, hip / 2, -0.4, 0.07, hip, 0.07, legs);
      P('sphere', s * 0.11, 0.05, -0.47, 0.09, 0.06, 0.14, DARK);
    }
  }
  // busto, gonna, braccia
  P('sphere', 0, hip + 0.33, 0, 0.27 * belly, 0.4, 0.22 * belly, top);
  if (skirt) {
    if (seated) P('sphere', 0, hip + 0.03, -0.14, 0.28, 0.12, 0.3, top);
    else P('sphere', 0, hip - 0.02, 0, 0.3, 0.32, 0.26, top);
  }
  for (const [s, side] of SIDES) {
    const o = seated ? {} : { tag: `braccio-${side}` };
    if (!seated) pivot(`braccio-${side}`, s * 0.3 * belly, hip + 0.58, 0);
    P('sphere', s * 0.3 * belly, hip + 0.3, 0, 0.09, 0.3, 0.09, top, 0, 0, s * 0.15, o);
    P('sphere', s * 0.34 * belly, hip + 0.02, -0.02, 0.07, 0.07, 0.07, skin, 0, 0, 0, o);
  }
  // il capellone è sporco: grembiule unto, macchie sulla maglia e sulle maniche, mani nere
  if (longHair && !seated) {
    const APRON: RGB = [0.74, 0.71, 0.6];
    const GREASE: RGB = [0.42, 0.3, 0.16];
    const SAUCE: RGB = [0.5, 0.14, 0.08];
    P('box', 0, hip + 0.16, -0.235, 0.38, 0.78, 0.02, APRON);
    P('box', 0, hip + 0.6, -0.2, 0.2, 0.02, 0.06, APRON); // il laccio sul petto
    // chiazze storte, ognuna fatta di qualche goccia schiacciata: [x, y, larghezza, altezza, rotazione, colore]
    const smears: [number, number, number, number, number, RGB][] = [
      [-0.07, hip + 0.33, 0.08, 0.035, 0.5, GREASE],
      [-0.02, hip + 0.29, 0.03, 0.07, -0.2, GREASE],
      [0.1, hip + 0.1, 0.06, 0.022, -0.3, GREASE],
      [0.12, hip + 0.04, 0.02, 0.05, 0.1, GREASE],
      [0.02, hip - 0.1, 0.1, 0.03, 0.15, dim(GREASE, 0.85)],
      [-0.1, hip - 0.17, 0.035, 0.02, 0.8, SAUCE],
      [-0.08, hip - 0.22, 0.012, 0.04, 0, SAUCE],
      [0.11, hip + 0.43, 0.03, 0.015, -0.6, SAUCE],
      [-0.03, hip + 0.5, 0.05, 0.018, 0.2, dim(GREASE, 0.8)],
    ];
    for (const [x, y, w, h, r, c] of smears) P('sphere', x, y, -0.247, w, h, 0.006, c, 0, 0, r);
    // le mani unte sui fianchi del grembiule, e le maniche
    for (const s of [-1, 1]) {
      P('sphere', s * 0.16, hip - 0.02, -0.247, 0.045, 0.07, 0.006, dim(GREASE, 0.7));
      P('sphere', s * 0.37, hip + 0.18, -0.04, 0.05, 0.07, 0.05, dim(top, 0.6), 0, 0, s * 0.15);
      P('sphere', s * 0.34, hip + 0.02, -0.02, 0.072, 0.072, 0.072, dim(skin, 0.6));
    }
  }
  // testa
  const hy = hip + 0.93;
  P('sphere', 0, hy, 0, 0.2, 0.21, 0.2, skin);
  P('sphere', 0, hy - 0.02, -0.2, 0.05, 0.05, 0.06, skin);
  for (const s of [-1, 1]) P('sphere', s * 0.075, hy + 0.05, -0.17, 0.03, 0.035, 0.02, DARK);
  if (longHair) {
    // barba sfatta, una sbaffatura nera sulla guancia e una sulla fronte
    P('sphere', 0, hy - 0.12, -0.12, 0.13, 0.08, 0.1, dim(skin, 0.72));
    P('sphere', -0.12, hy - 0.04, -0.15, 0.045, 0.025, 0.02, [0.25, 0.2, 0.15], 0, 0, 0.4);
    P('sphere', 0.06, hy + 0.13, -0.17, 0.04, 0.018, 0.02, [0.3, 0.24, 0.18], 0, 0, -0.2);
  }
  const hair = pick<RGB>([
    [0.15, 0.1, 0.07],
    [0.4, 0.27, 0.15],
    [0.6, 0.42, 0.2],
    [0.1, 0.09, 0.08],
  ]);
  switch (kind) {
    case 'nonna': {
      const scarf = pick<RGB>([
        [0.8, 0.2, 0.2],
        [0.9, 0.85, 0.7],
        [0.3, 0.35, 0.6],
        [0.7, 0.6, 0.2],
        [0.25, 0.25, 0.27],
      ]);
      P('sphere', 0, hy + 0.06, 0.07, 0.22, 0.2, 0.2, scarf);
      P('sphere', 0, hy - 0.17, -0.1, 0.05, 0.04, 0.04, scarf);
      // la sporta con l'anguria o il pane
      if (!seated && k.rnd() < 0.6)
        P(
          'sphere',
          0.4,
          hip - 0.12,
          -0.02,
          0.13,
          0.13,
          0.13,
          k.rnd() < 0.5 ? [0.2, 0.42, 0.2] : [0.75, 0.55, 0.3],
        );
      break;
    }
    case 'nonno': {
      const cap = pick<RGB>([
        [0.3, 0.3, 0.32],
        [0.35, 0.3, 0.25],
        [0.2, 0.22, 0.3],
      ]);
      P('cyl', 0, hy + 0.15, 0.01, 0.21, 0.07, 0.22, cap);
      P('cyl', 0, hy + 0.13, -0.17, 0.12, 0.02, 0.1, cap);
      P('sphere', 0, hy - 0.08, -0.18, 0.09, 0.03, 0.03, [0.75, 0.74, 0.7]);
      break;
    }
    case 'uomo':
      if (longHair) {
        // lisci, con la riga in mezzo: una calotta sottile sulla testa, e lastre piatte che cadono
        // dritte, dietro fin sotto le spalle, ai lati del viso e in due ciocche sul petto
        const brown: RGB = [0.36, 0.24, 0.14];
        P('sphere', 0, hy + 0.03, 0.01, 0.207, 0.195, 0.206, brown);
        P('box', 0, hy - 0.14, 0.17, 0.36, 0.5, 0.035, brown, -0.08, 0, 0);
        for (const s of [-1, 1]) {
          P('box', s * 0.2, hy - 0.12, 0.05, 0.025, 0.42, 0.26, brown);
          P('box', s * 0.16, hy - 0.33, -0.12, 0.022, 0.2, 0.06, brown, 0.12, 0, 0);
        }
        P('box', 0, hy + 0.2, -0.06, 0.012, 0.012, 0.14, dim(brown, 0.7), 0.4, 0, 0);
        break;
      }
      P('sphere', 0, hy + 0.06, 0.03, 0.205, 0.18, 0.2, hair);
      if (k.rnd() < 0.5) P('sphere', 0, hy - 0.08, -0.18, 0.09, 0.03, 0.03, hair);
      break;
    case 'donna':
      P('sphere', 0, hy + 0.05, 0.05, 0.22, 0.22, 0.21, hair);
      P('sphere', 0, hy + 0.12, 0.2, 0.09, 0.09, 0.09, hair);
      break;
    default:
      P('sphere', 0, hy + 0.07, 0.03, 0.21, 0.17, 0.2, hair);
      break;
  }
  // a terra (ragdoll): ogni pezzo nel suo gruppo, col perno al centro del suo corpo rigido
  if (k.n === PERSON_LIMP) {
    for (const p of k.parts) p.tag ??= p.pos[1] > (hip + 0.7) * sc ? 'testa' : 'busto';
    for (const [name, at] of Object.entries(LIMP_PIVOTS)) pivot(name, ...at);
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
  } else if (extra === 4) {
    // sigaretta all'angolo della bocca, con la brace
    k.cyl(0.07, 1.34, -0.27, 0.01, 0.1, [0.95, 0.93, 0.88], {
      ...t,
      rot: [Math.PI / 2 - 0.25, 0, 0],
    });
    k.blob(0.07, 1.33, -0.32, 0.012, 0.012, 0.012, [1, 0.45, 0.1], { ...t, layer: 'glow' });
  }
}

export const PERSONE = defineAssets([
  {
    id: 'persona',
    name: 'Persona del quartiere',
    cat: 'persone',
    front: '-z',
    variants: ['nonna', 'nonno', 'uomo', 'donna', 'bimbo', 'capellone'],
    // n: altezza del sedile, -1 = in piedi, -2 = svenuta (a pezzi, per il ragdoll)
    n: -1,
    build: person,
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
