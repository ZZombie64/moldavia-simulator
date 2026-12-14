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
  const kind = k.variant as Kind;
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
  // testa
  const hy = hip + 0.93;
  P('sphere', 0, hy, 0, 0.2, 0.21, 0.2, skin);
  P('sphere', 0, hy - 0.02, -0.2, 0.05, 0.05, 0.06, skin);
  for (const s of [-1, 1]) P('sphere', s * 0.075, hy + 0.05, -0.17, 0.03, 0.035, 0.02, DARK);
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
 * Il pupazzo della banda, di plastilina: testa a uovo con la mascella larga, sopracciglio unico,
 * palpebre a mezz'asta, nasone a patata e barba di tre giorni, ghigno col dente d'oro; corpo a pera
 * con la pancia, giacca della tuta (colore del ruolo) aperta sulla canottiera a righe, cappuccio
 * afflosciato, pantaloni larghi un po' storti, scarpe da ginnastica enormi, mani a quattro dita.
 *
 * Pezzi con un perno (tag): busto, testa, braccio-s/d, gamba-s/d.
 * - intero / senza-testa: i perni sono alle giunture (anca, collo, spalla): characters/wobble.ts fa
 *   camminare gambe e braccia. Senza testa: il proprio corpo visto in prima persona.
 * - svenuto: stessi pezzi, perni al centro di ognuno: characters/ragdoll.ts ci mette i corpi rigidi.
 * - seduto: gambe piegate in avanti e mani in grembo (i compagni in macchina).
 */
function puppet(k: Kit) {
  const suit = k.c.tuta!;
  const skin = k.c.pelle!;
  const v = k.variant;
  const sit = v === 'seduto';
  const rag = v === 'svenuto';
  const shade = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
  // vestiti scelti nell'armadio del garage: colori negli slot, cappello e accessorio in n
  const JEANS: RGB = k.c.pantaloni ?? [0.22, 0.3, 0.48];
  const JEANS_D: RGB = shade(JEANS, 0.78);
  const SHOE: RGB = k.c.scarpe ?? [0.86, 0.84, 0.78];
  const hat = (k.n ?? 0) % 10;
  const extra = Math.floor((k.n ?? 0) / 10) % 10;
  const SOLE: RGB = [0.28, 0.25, 0.22];
  const BEANIE: RGB = [0.2, 0.2, 0.23];
  const STRIPE: RGB = [0.92, 0.92, 0.88];
  const SOLE_W: RGB = [0.95, 0.94, 0.9];
  const VEST: RGB = [0.82, 0.81, 0.76];
  const VEST_STRIPE: RGB = [0.12, 0.18, 0.45];
  const STUBBLE: RGB = shade(skin, 0.78);

  // ---- gambe: pantaloni larghi con la ginocchiera sformata, un po' storte; scarpe da ginnastica enormi
  for (const [s, side] of SIDES) {
    const tag = { tag: `gamba-${side}` };
    const x = s * 0.13;
    k.anchor(tag.tag, x, rag ? 0.36 : 0.64, 0);
    // sotto il ginocchio è un pezzo a parte, per piegarsi (characters/puppet.ts lo attacca alla coscia)
    const shin = rag || sit ? tag : { tag: `stinco-${side}` };
    if (shin !== tag) k.anchor(shin.tag, x, 0.36, 0);
    const foot = shin === tag ? tag : { tag: `scarpa-${side}` };
    if (shin !== tag) k.anchor(foot.tag, x, 0.12, 0.02);
    const shoe = (z: number, up = 0) => {
      k.blob(x, up + 0.085, z - 0.06, 0.11, 0.08, 0.19, SHOE, foot); // tomaia gonfia
      k.blob(x, up + 0.07, z - 0.2, 0.085, 0.06, 0.07, shade(SHOE, 0.92), foot); // punta
      k.blob(x, up + 0.03, z - 0.06, 0.112, 0.035, 0.2, SOLE_W, foot); // suola alta
      k.box(x, up + 0.006, z - 0.06, 0.17, 0.012, 0.32, SOLE, foot);
      k.box(x, up + 0.13, z - 0.1, 0.18, 0.035, 0.07, shade(SHOE, 0.8), foot); // strappo
      k.blob(x, up + 0.17, z + 0.02, 0.07, 0.06, 0.05, shade(SHOE, 0.95), foot); // linguetta tirata su
      k.box(x + s * 0.108, up + 0.08, z - 0.05, 0.008, 0.04, 0.16, shade(suit, 0.9), foot); // fascia di lato
    };
    if (sit) {
      // coscia in avanti, stinco giù
      k.capsule(x, 0.6, -0.2, 0.11, 0.3, JEANS, { ...tag, rot: [Math.PI / 2, 0, 0] });
      k.blob(x, 0.6, -0.4, 0.12, 0.12, 0.12, JEANS, tag);
      // stinco corto: i piedi stanno sul pavimento della macchina, non sotto
      k.capsule(x, 0.5, -0.42, 0.1, 0.06, JEANS, tag);
      k.blob(x, 0.4, -0.42, 0.11, 0.045, 0.11, JEANS_D, tag);
      shoe(-0.42, 0.235);
      continue;
    }
    // un filo storte: la coscia va in fuori, lo stinco torna dentro
    k.capsule(x + s * 0.015, 0.5, 0, 0.11, 0.18, JEANS, { ...tag, rot: [0, 0, s * 0.06] });
    k.blob(x + s * 0.025, 0.37, -0.03, 0.115, 0.09, 0.11, JEANS, tag); // ginocchio sformato
    k.capsule(x, 0.27, 0, 0.105, 0.14, JEANS, { ...shin, rot: [0, 0, -s * 0.05] });
    k.blob(x, 0.18, 0, 0.125, 0.045, 0.125, JEANS_D, shin); // orlo arrotolato
    k.box(x + s * 0.11, 0.5, 0, 0.008, 0.22, 0.015, JEANS_D, tag); // cucitura
    k.box(x + s * 0.105, 0.28, 0, 0.008, 0.14, 0.015, JEANS_D, shin);
    shoe(0);
  }

  // ---- busto: a pera, pancia in fuori, spalle cadenti; giacca aperta sulla canottiera a righe,
  // cappuccio afflosciato dietro, cintura che si vede
  const b = { tag: 'busto' };
  k.anchor('busto', 0, rag ? 0.92 : 0.68, 0);
  k.blob(0, 0.68, 0, 0.27, 0.12, 0.21, JEANS, b);
  k.box(0, 0.73, -0.19, 0.4, 0.05, 0.03, [0.2, 0.13, 0.08], b); // cintura
  k.box(0, 0.73, -0.21, 0.07, 0.05, 0.015, C.chrome, b); // fibbia
  k.blob(0, 0.88, -0.01, 0.31, 0.24, 0.24, suit, b); // fianchi
  // la pancia esce dalla giacca aperta: è la canottiera a righe (le righe girano attorno alla pancia)
  k.blob(0, 0.86, -0.1, 0.22, 0.2, 0.18, VEST, b);
  for (let i = -2; i <= 3; i++) {
    const y = 0.86 + i * 0.055;
    const f = Math.sqrt(1 - ((y - 0.86) / 0.2) ** 2);
    k.blob(0, y, -0.1, 0.223 * f, 0.02, 0.184 * f, VEST_STRIPE, b);
  }
  k.blob(0, 1.06, 0.02, 0.28, 0.17, 0.21, suit, { ...b, rot: [0.1, 0, 0] }); // petto
  k.blob(0, 1.13, 0.05, 0.3, 0.08, 0.18, suit, b); // spalle cadenti
  k.cyl(0, 0.74, 0.0, 0.29, 0.06, shade(suit, 0.72), b); // elastico in fondo
  // in cima, la canottiera si vede fra i lembi fino al collo
  k.blob(0, 1.1, -0.1, 0.09, 0.08, 0.09, VEST, b);
  k.box(0, 1.1, -0.185, 0.1, 0.02, 0.01, VEST_STRIPE, { ...b, rot: [0.4, 0, 0] });
  // i due lembi della giacca aperta, larghi, che seguono la pancia, col bordo della cerniera
  for (const s of [-1, 1]) {
    const lap = { ...b, rot: [0.3, s * 0.35, s * -0.1] as [number, number, number] };
    k.box(s * 0.17, 0.97, -0.205, 0.1, 0.36, 0.04, suit, lap);
    k.box(s * 0.125, 0.97, -0.232, 0.012, 0.35, 0.012, [0.72, 0.72, 0.7], lap);
    k.box(s * 0.22, 0.83, -0.2, 0.08, 0.02, 0.012, shade(suit, 0.6), {
      ...b,
      rot: [0, s * 0.6, 0],
    }); // tasche
    k.box(s * 0.312, 0.9, 0, 0.01, 0.32, 0.02, STRIPE, b); // riga sul fianco
  }
  k.box(0.13, 0.8, -0.25, 0.02, 0.04, 0.01, [0.72, 0.72, 0.7], b); // tiretto penzolante
  k.torus(0, 1.2, 0.03, 0.12, shade(suit, 0.85), { ...b, rot: [Math.PI / 2 - 0.25, 0, 0] }); // colletto
  k.blob(0, 1.2, 0.2, 0.17, 0.1, 0.07, shade(suit, 0.9), b); // cappuccio afflosciato
  k.blob(0, 1.14, 0.25, 0.1, 0.07, 0.03, shade(suit, 0.7), b);

  // ---- braccia: lunghe, gomito appena piegato, strisce, polsino; mano a quattro salsicciotti
  for (const [s, side] of SIDES) {
    const tag = { tag: `braccio-${side}` };
    k.anchor(tag.tag, rag ? s * 0.36 : s * 0.31, rag ? 0.88 : 1.13, 0.02);
    const hand = (hx: number, hy: number, hz: number, down: boolean) => {
      k.blob(hx, hy, hz, 0.075, 0.08, 0.065, skin, tag);
      for (let f = 0; f < 4; f++) {
        const fz = hz - 0.045 + f * 0.03;
        if (down)
          k.capsule(hx - s * 0.01, hy - 0.08, fz, 0.019, 0.05, skin, {
            ...tag,
            rot: [0, 0, s * 0.15],
          });
        else
          k.capsule(hx, hy - 0.01, hz - 0.08, 0.019, 0.05, skin, {
            ...tag,
            rot: [Math.PI / 2, 0, 0],
          });
      }
      k.blob(hx - s * 0.06, hy + 0.01, hz - 0.04, 0.03, 0.04, 0.03, skin, tag); // pollice
    };
    if (sit) {
      k.capsule(s * 0.34, 0.95, -0.03, 0.075, 0.22, suit, { ...tag, rot: [0.3, 0, 0] });
      k.capsule(s * 0.29, 0.75, -0.21, 0.07, 0.2, suit, { ...tag, rot: [1.3, 0, 0] });
      hand(s * 0.25, 0.72, -0.37, false);
      continue;
    }
    // braccio e avambraccio, il gomito un po' indietro
    k.capsule(s * 0.345, 0.97, 0.04, 0.078, 0.18, suit, { ...tag, rot: [-0.08, 0, s * 0.1] });
    k.blob(s * 0.365, 0.86, 0.05, 0.08, 0.06, 0.08, suit, tag); // gomito
    k.capsule(s * 0.37, 0.76, 0.02, 0.072, 0.12, suit, { ...tag, rot: [0.15, 0, s * 0.03] });
    for (const dz of [-0.022, 0.022])
      k.box(s * 0.424, 0.91, 0.03 + dz, 0.01, 0.38, 0.014, STRIPE, {
        ...tag,
        rot: [0, 0, s * 0.08],
      });
    k.blob(s * 0.37, 0.69, 0.01, 0.08, 0.035, 0.08, shade(suit, 0.72), tag); // polsino
    hand(s * 0.37, 0.61, 0.0, true);
  }

  if (extra === 3) {
    // catena d'oro sulla canottiera
    k.torus(0, 1.1, -0.1, 0.13, [0.95, 0.75, 0.2], { ...b, rot: [1.15, 0, 0] });
    k.blob(0, 0.98, -0.24, 0.035, 0.04, 0.015, [0.95, 0.75, 0.2], b);
  }
  if (v === 'senza-testa') return;
  // ---- testa: a uovo con la mascella larga, collo taurino, fronte bassa e sopracciglio unico,
  // palpebre a mezz'asta, nasone a patata rosso in punta, barba di tre giorni, ghigno con un dente d'oro
  const t = { tag: 'testa' };
  k.anchor('testa', 0, rag ? 1.47 : 1.24, 0);
  k.cyl(0, 1.27, 0.03, 0.1, 0.12, skin, t); // collo
  k.blob(0, 1.5, 0.01, 0.235, 0.25, 0.235, skin, t); // cranio
  k.blob(0, 1.38, -0.04, 0.24, 0.14, 0.21, skin, t); // mascella larga
  k.blob(0, 1.35, -0.055, 0.225, 0.105, 0.205, STUBBLE, t); // barba di tre giorni
  k.blob(0, 1.4, -0.2, 0.11, 0.05, 0.05, skin, t); // labbro di sopra (copre la barba)
  k.blob(0, 1.575, -0.17, 0.2, 0.05, 0.09, shade(skin, 0.95), t); // fronte bassa e sporgente
  k.box(0, 1.578, -0.238, 0.24, 0.032, 0.03, [0.22, 0.14, 0.09], { ...t, rot: [0, 0, 0.04] }); // sopracciglio unico
  for (const [s] of SIDES) {
    k.blob(s * 0.235, 1.47, 0.02, 0.04, 0.06, 0.035, skin, t); // orecchie piccole
    k.blob(s * 0.088, 1.52, -0.198, 0.048, 0.042, 0.03, EYE_WHITE, t);
    k.blob(s * 0.088, 1.515, -0.226, 0.022, 0.022, 0.012, DARK, t);
    k.blob(s * 0.088, 1.545, -0.205, 0.054, 0.026, 0.036, shade(skin, 0.9), t); // palpebra a mezz'asta
    k.blob(s * 0.19, 1.42, -0.15, 0.04, 0.03, 0.02, [0.92, 0.55, 0.5], { ...t, layer: 'decal' }); // guance rosse
  }
  k.blob(0, 1.45, -0.25, 0.08, 0.075, 0.09, shade(skin, 0.97), t); // nasone a patata
  for (const s of [-1, 1]) k.blob(s * 0.05, 1.42, -0.26, 0.04, 0.035, 0.05, shade(skin, 0.97), t); // narici
  k.blob(0, 1.43, -0.32, 0.055, 0.05, 0.045, [0.9, 0.5, 0.42], t); // punta rossa
  // ghigno storto e il dente d'oro
  k.box(0.01, 1.345, -0.228, 0.11, 0.016, 0.02, [0.42, 0.18, 0.16], { ...t, rot: [0, 0, 0.12] });
  k.box(0.04, 1.352, -0.232, 0.022, 0.02, 0.012, [0.95, 0.75, 0.2], t);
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
    k.blob(0, 1.66, 0.0, 0.27, 0.1, 0.27, tw, t);
    k.blob(0, 1.63, -0.2, 0.2, 0.03, 0.13, shade(tw, 0.85), t);
  } else if (hat === 2) {
    // colbacco di pelo con le orecchie
    const fur: RGB = [0.35, 0.25, 0.17];
    k.blob(0, 1.66, 0.01, 0.3, 0.16, 0.29, fur, t);
    k.cyl(0, 1.58, 0.01, 0.29, 0.1, shade(fur, 1.25), t);
    for (const s of [-1, 1]) k.blob(s * 0.26, 1.47, 0.03, 0.06, 0.13, 0.11, shade(fur, 1.25), t);
  } else {
    // niente: capelli corti, con la riga
    const hair: RGB = [0.22, 0.15, 0.1];
    k.blob(0, 1.6, 0.03, 0.255, 0.15, 0.25, hair, t);
    k.box(0.06, 1.72, -0.05, 0.012, 0.012, 0.2, shade(hair, 0.6), { ...t, layer: 'decal' });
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
    variants: ['nonna', 'nonno', 'uomo', 'donna', 'bimbo'],
    // n: altezza del sedile, -1 = in piedi, -2 = svenuta (a pezzi, per il ragdoll)
    n: -1,
    build: person,
  },
  {
    id: 'pupazzo',
    name: 'Pupazzo della banda',
    cat: 'persone',
    front: '-z',
    slots: {
      tuta: [0.4, 0.4, 0.4],
      pelle: PUPPET_SKIN,
      pantaloni: [0.22, 0.3, 0.48],
      scarpe: [0.86, 0.84, 0.78],
    },
    variants: ['intero', 'senza-testa', 'svenuto', 'seduto'],
    // n: cappello (unità) + accessorio (decine), vedi OUTFIT in shared
    n: 0,
    build: puppet,
  },
  {
    id: 'braccio',
    name: 'Braccio in prima persona',
    cat: 'persone',
    front: '-z',
    slots: { tuta: [0.4, 0.4, 0.4], pelle: PUPPET_SKIN },
    // n: 1 destro, -1 sinistro; origine al centro della mano
    n: 1,
    build(k) {
      k.capsule(0, 0, 0.16, 0.055, 0.32, k.c.tuta!, { rot: [Math.PI / 2, 0, 0] });
      // le due strisce bianche della tuta, sopra la manica, e il polsino
      for (const dx of [-0.012, 0.012])
        k.box(dx, 0.055, 0.2, 0.008, 0.008, 0.36, [0.92, 0.92, 0.88]);
      k.cyl(
        0,
        0,
        0.07,
        0.06,
        0.04,
        [k.c.tuta![0] * 0.75, k.c.tuta![1] * 0.75, k.c.tuta![2] * 0.75],
        {
          rot: [Math.PI / 2, 0, 0],
        },
      );
      // mano a quattro salsicciotti, come il pupazzo, un po' chiusa
      const sk = k.c.pelle!;
      k.blob(0, 0, 0, 0.065, 0.052, 0.075, sk);
      for (let f = 0; f < 4; f++)
        k.capsule(k.n * (0.04 - f * 0.026), -0.012, -0.075, 0.016, 0.04, sk, {
          rot: [Math.PI / 2 + 0.5, 0, 0],
        });
      k.blob(-k.n * 0.058, 0.02, -0.025, 0.024, 0.024, 0.03, sk);
    },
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
