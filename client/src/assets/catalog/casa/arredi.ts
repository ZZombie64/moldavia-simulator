import { BABY_COMMON_LOOKS, BABY_RARE_LOOKS } from '@game/shared';
import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit } from '../../kit';

// I mobili che rendono ogni casa diversa dall'altra: li sparge world/apartments/furnish.ts lungo i muri, dove c'è
// posto. Davanti = +x, schiena al muro verso -x, larghezza lungo z. Le cose appese stanno in appesi.ts.
// Pochi pezzi per modello: sono cotti in decine di appartamenti.

const dim = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];

/** i vestitini (quelli dei tre bambini che c'erano prima nella culla) e i capelli dei bambini della culla */
const BABY_DRESS: RGB[] = [
  [0.75, 0.25, 0.3],
  [0.3, 0.45, 0.7],
  [0.9, 0.85, 0.6],
];
/** castani (come prima), biondi, e quasi pelato (un ciuffo solo) */
const BABY_HAIR: (RGB | null)[] = [[0.35, 0.2, 0.1], [0.85, 0.7, 0.35], null];
/** quanti bambini diversi di solito (vestitino × capelli): items/cribs.ts ne sceglie uno per culla */
export const BABY_COMMON = BABY_DRESS.length * BABY_HAIR.length;
/**
 * dopo quelli di solito, il bambino nero coi capelli neri cortissimi (uno per vestitino): raro, come lo era nella
 * Chișinău del 1996 (richiesta di Davide); quanto raro lo decide items/cribs.ts
 */
export const BABY_RARE = BABY_DRESS.length;
export const BABY_LOOKS = BABY_COMMON + BABY_RARE;
// devono essere quante ne sceglie babyLook in shared (BABY_COMMON_LOOKS e BABY_RARE_LOOKS in trophies.ts)
if (BABY_COMMON !== BABY_COMMON_LOOKS || BABY_RARE !== BABY_RARE_LOOKS)
  console.warn(
    'bambini delle culle: arredi.ts e shared/src/trophies.ts non contano gli stessi aspetti',
  );
const DARK_SKIN: RGB = [0.32, 0.19, 0.12];
/** perni del bambino della culla a terra (characters/ragdoll.ts), dai piedi: corpo e testa */
export const BABY_PIVOTS: Record<string, [number, number, number]> = {
  busto: [0, 0.1, 0],
  testa: [0, 0.25, 0],
};
/**
 * Un bambino della culla, coi piedi a y0 (davanti = +x): lo stesso nella culla e fuori (asset `neonato`).
 * look: quale dei BABY_LOOKS (vestitino e capelli); limp: corpo e testa con le etichette del ragdoll
 */
const babyDoll = (k: Kit, look: number, y0: number, z: number, limp = false) => {
  const b = limp ? { tag: 'busto' } : undefined;
  const t = limp ? { tag: 'testa' } : undefined;
  const n = ((look % BABY_LOOKS) + BABY_LOOKS) % BABY_LOOKS;
  const dark = n >= BABY_COMMON;
  k.blob(0, y0 + 0.1, z, 0.07, 0.1, 0.07, BABY_DRESS[n % BABY_DRESS.length]!, b);
  k.blob(0, y0 + 0.25, z, 0.065, 0.065, 0.065, dark ? DARK_SKIN : C.skin, t);
  if (dark) {
    // capelli neri cortissimi: una calotta appena sopra la testa
    k.blob(-0.008, y0 + 0.282, z, 0.064, 0.042, 0.066, [0.05, 0.04, 0.04], t);
    // il bianco degli occhi, se no i puntini neri sulla pelle scura non si vedono
    for (const s of [-1, 1])
      k.blob(0.055, y0 + 0.255, z + s * 0.025, 0.01, 0.016, 0.013, C.white, t);
  } else {
    const hair = BABY_HAIR[Math.floor(n / BABY_DRESS.length)]!;
    if (hair) k.blob(-0.01, y0 + 0.28, z, 0.07, 0.05, 0.07, hair, t);
    else k.blob(0.01, y0 + 0.32, z, 0.02, 0.025, 0.02, [0.55, 0.4, 0.25], t);
  }
  for (const s of [-1, 1]) k.blob(0.06, y0 + 0.255, z + s * 0.025, 0.01, 0.014, 0.01, C.black, t);
};
const GOLD: RGB = [0.8, 0.62, 0.25];
const CLAYPOT: RGB = [0.62, 0.32, 0.2];
const CARDBOARD: RGB = [0.6, 0.45, 0.28];

/** quattro gambe agli angoli di un rettangolo */
function legs(k: Kit, x: number, z: number, h: number, c: RGB, t = 0.025) {
  for (const a of [-x, x]) for (const b of [-z, z]) k.block(a - t, a + t, 0, h, b - t, b + t, c);
}

export const ARREDI = defineAssets([
  // ---------------- soggiorno ----------------
  {
    id: 'credenza',
    name: 'Credenza intagliata coi piatti in mostra',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    // in Blender (blender/credenza/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('credenza'),
  },
  {
    id: 'stufa-ceramica',
    name: 'Stufa di maiolica fino al soffitto',
    cat: 'soggiorno',
    slots: { a: [0.86, 0.83, 0.74], b: [0.22, 0.4, 0.55] },
    build(k) {
      const a = k.c.a!,
        b = k.c.b!;
      k.block(-0.3, 0.3, 0, 0.16, -0.42, 0.42, dim(a, 0.6));
      k.block(-0.27, 0.27, 0.16, 2.05, -0.38, 0.38, a, { solid: true });
      for (const y of [0.16, 0.98, 1.98]) k.block(-0.3, 0.31, y, y + 0.07, -0.42, 0.42, b);
      k.block(-0.2, 0.2, 2.05, 2.5, -0.26, 0.26, dim(a, 0.9));
      // piastrelle: fughe e fiorellini
      for (const y of [0.62, 1.36, 1.68])
        k.block(0.27, 0.276, y, y + 0.012, -0.37, 0.37, dim(a, 0.65), { layer: 'decal' });
      for (const z of [-0.13, 0.13])
        k.block(0.27, 0.276, 1.06, 1.96, z - 0.006, z + 0.006, dim(a, 0.65), { layer: 'decal' });
      for (const y of [1.21, 1.52, 1.83])
        for (const z of [-0.25, 0, 0.25])
          k.box(0.278, y, z, 0.008, 0.09, 0.09, b, { layer: 'decal', rot: [Math.PI / 4, 0, 0] });
      // sportello di ghisa con la brace
      k.block(0.27, 0.3, 0.32, 0.62, -0.17, 0.17, C.black);
      k.block(0.3, 0.306, 0.38, 0.42, -0.1, 0.1, [0.9, 0.35, 0.1], { layer: 'glow' });
      k.box(0.32, 0.5, 0.13, 0.03, 0.02, 0.06, C.chrome);
    },
  },
  {
    id: 'radiogrammofono',
    name: 'Radiogrammofono a gambe alte, col disco su',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      for (const x of [-0.15, 0.15])
        for (const z of [-0.42, 0.42])
          k.cyl(x, 0.17, z, 0.018, 0.36, C.black, { rot: [z * 0.3, 0, -x * 0.7] });
      k.block(-0.2, 0.2, 0.34, 0.8, -0.5, 0.5, w, { solid: true });
      k.block(0.2, 0.212, 0.4, 0.75, -0.46, 0.08, [0.72, 0.62, 0.42]); // tela dell'altoparlante
      for (let i = 0; i < 4; i++)
        k.block(0.212, 0.216, 0.45 + i * 0.08, 0.457 + i * 0.08, -0.45, 0.07, dim(w, 0.6), {
          layer: 'decal',
        });
      k.block(0.2, 0.212, 0.58, 0.74, 0.12, 0.46, [0.95, 0.8, 0.45], { layer: 'glow' }); // scala delle stazioni
      k.block(0.212, 0.216, 0.6, 0.72, 0.27, 0.277, [0.75, 0.15, 0.1], { layer: 'glow' });
      for (const z of [0.16, 0.29, 0.42])
        k.cyl(0.22, 0.48, z, 0.032, 0.03, C.enamel, { rot: [0, 0, Math.PI / 2] });
      k.cyl(0, 0.815, -0.2, 0.15, 0.02, C.black);
      k.cyl(0, 0.828, -0.2, 0.05, 0.01, [0.75, 0.2, 0.15]);
      k.box(0.05, 0.84, -0.01, 0.16, 0.012, 0.014, C.chrome, { rot: [0, 0.5, 0] });
      k.anchor('piano', 0, 0.81, 0.28);
    },
  },
  {
    id: 'secretaire',
    name: 'Secrétaire con la ribalta aperta e le bollette',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // in Blender (blender/secretaire/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('secretaire'),
  },
  {
    id: 'dondolo',
    name: 'Sedia a dondolo con la coperta',
    cat: 'soggiorno',
    slots: { legno: C.darkWood, coperta: [0.55, 0.22, 0.2] },
    build(k) {
      const w = k.c.legno!,
        c = k.c.coperta!;
      for (const z of [-0.26, 0.26]) {
        for (let i = -2; i <= 2; i++)
          k.box(i * 0.16, 0.03 + i * i * 0.014, z, 0.18, 0.03, 0.04, w, { rot: [0, 0, i * 0.17] });
        for (const x of [-0.2, 0.2])
          k.block(x - 0.018, x + 0.018, 0.05, 0.62, z - 0.018, z + 0.018, w);
        k.block(-0.26, 0.26, 0.6, 0.64, z - 0.03, z + 0.03, dim(w, 1.3));
      }
      k.block(-0.24, 0.24, 0.36, 0.41, -0.26, 0.26, w, { solid: true });
      k.box(-0.3, 0.76, 0, 0.04, 0.74, 0.5, w, { rot: [0, 0, 0.18] });
      k.blob(0, 0.43, 0, 0.22, 0.05, 0.24, c);
      k.box(-0.27, 0.8, 0.02, 0.05, 0.6, 0.38, c, { rot: [0, 0, 0.18] });
      for (const y of [0.65, 0.85])
        k.box(-0.24, y, 0.02, 0.05, 0.05, 0.39, C.linen, { rot: [0, 0, 0.18] });
    },
  },
  {
    id: 'acquario',
    name: 'Acquario sul mobiletto, acceso (variante: spaccato)',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // si spacca con una botta o uno sparo (items/aquariums.ts)
    variants: ['intero', 'rotto'],
    build(k) {
      const w = k.c.legno!;
      k.block(-0.18, 0.18, 0, 0.65, -0.42, 0.42, w, { solid: true });
      for (const z of [-0.2, 0.2]) k.block(0.18, 0.19, 0.06, 0.6, z - 0.18, z + 0.18, dim(w, 1.25));
      if (k.variant === 'rotto') {
        // la vasca vuota: ghiaia bagnata, le alghe afflosciate, il coperchio caduto di traverso
        const WATER: RGB = [0.16, 0.3, 0.36];
        const GLASS: RGB = [0.62, 0.78, 0.8];
        k.block(-0.165, 0.165, 0.65, 0.69, -0.395, 0.395, [0.5, 0.42, 0.28]);
        for (const z of [-0.39, 0.39])
          k.block(0.15, 0.17, 0.66, 1.04, z - 0.012, z + 0.012, C.chrome);
        k.block(-0.17, -0.15, 0.66, 1.04, -0.405, 0.405, C.chrome);
        k.box(-0.02, 1.0, 0.05, 0.32, 0.05, 0.8, C.black, { rot: [0.32, 0, -0.5] });
        for (const z of [-0.3, -0.24, 0.3])
          k.box(0.05, 0.71, z, 0.2, 0.012, 0.02, [0.12, 0.36, 0.16], { rot: [0, z * 2, 0] });
        // denti di vetro rimasti nel telaio
        for (const [z, h, lean] of [
          [-0.32, 0.14, 0.2],
          [-0.12, 0.07, -0.1],
          [0.05, 0.2, 0.15],
          [0.24, 0.1, -0.25],
          [0.34, 0.16, 0.1],
        ] as const)
          k.box(0.16, 0.69 + h / 2, z, 0.008, h, 0.09, GLASS, { rot: [lean, 0, 0] });
        k.box(-0.16, 0.93, 0.2, 0.008, 0.2, 0.24, GLASS);
        // l'acqua per terra, davanti e sotto il mobiletto, che cola giù dalle ante
        k.blob(0.55, 0.004, 0.05, 0.42, 0.004, 0.55, WATER, { layer: 'decal' });
        k.blob(0.95, 0.004, -0.3, 0.18, 0.004, 0.22, WATER, { layer: 'decal' });
        k.block(0.19, 0.195, 0.02, 0.6, -0.15, 0.1, dim(WATER, 1.2), { layer: 'decal' });
        // vetri per terra
        for (const [x, z, r] of [
          [0.32, -0.25, 0.3],
          [0.45, 0.12, 1.2],
          [0.6, -0.05, 2.1],
          [0.38, 0.3, 0.7],
          [0.72, 0.2, 2.6],
          [0.55, -0.38, 1.7],
          [0.85, -0.12, 0.4],
        ] as const)
          k.box(x, 0.012, z, 0.09, 0.008, 0.06, GLASS, { rot: [0, r, 0.05] });
        // i pesci, rimasti senz'acqua
        for (const [x, z, r, c] of [
          [0.5, -0.12, 0.4, [1, 0.5, 0.1]],
          [0.78, 0.15, 2, [0.95, 0.85, 0.3]],
          [0.36, 0.22, -0.9, [1, 0.5, 0.1]],
          [0.66, -0.3, 1.2, [0.95, 0.85, 0.3]],
        ] as const) {
          k.blob(x, 0.024, z, 0.065, 0.024, 0.02, [...c], { rot: [0.3, r, 1.3] });
          k.box(x - Math.cos(r) * 0.07, 0.024, z + Math.sin(r) * 0.07, 0.035, 0.03, 0.005, [...c], {
            rot: [0, r, 0.4],
          });
        }
        return;
      }
      k.block(-0.16, 0.16, 0.67, 1.03, -0.39, 0.39, [0.12, 0.42, 0.5], { layer: 'glow' });
      k.block(-0.165, 0.165, 0.65, 0.71, -0.395, 0.395, [0.7, 0.6, 0.4]); // ghiaia
      k.block(-0.17, 0.17, 1.03, 1.09, -0.41, 0.41, C.black);
      for (const z of [-0.39, 0.39])
        k.block(0.15, 0.17, 0.66, 1.04, z - 0.012, z + 0.012, C.chrome);
      for (let i = 0; i < 4; i++)
        k.blob(
          0.163,
          0.78 + (i % 3) * 0.08,
          -0.28 + i * 0.18,
          0.012,
          0.022,
          0.045,
          i % 2 ? [1, 0.5, 0.1] : [0.95, 0.85, 0.3],
          { layer: 'glow' },
        );
      for (const z of [-0.33, -0.27, 0.31])
        k.box(0.163, 0.82, z, 0.01, 0.24, 0.02, [0.1, 0.5, 0.2], {
          layer: 'glow',
          rot: [0.15, 0, 0],
        });
      k.light(0.3, 0.9, 0, [0.3, 0.75, 0.85], 0.45, 2.6);
    },
  },
  {
    id: 'tavolo-tondo',
    name: 'Tavolo tondo con la tovaglia lunga e i fiori di plastica',
    cat: 'soggiorno',
    slots: { tovaglia: [0.62, 0.16, 0.16] },
    build(k) {
      const t = k.c.tovaglia!;
      k.post(0, 0, 0, 0.2, 0.05, C.darkWood);
      k.post(0, 0.05, 0, 0.04, 0.6, C.darkWood);
      k.cyl(0, 0.6, 0, 0.4, 0.14, t);
      k.cyl(0, 0.685, 0, 0.41, 0.03, dim(t, 1.2));
      k.cyl(0, 0.703, 0, 0.25, 0.008, C.linen);
      k.collider(0, 0.35, 0, 0.62, 0.7, 0.62);
      k.post(-0.12, 0.7, 0.12, 0.05, 0.16, [0.3, 0.45, 0.65]);
      k.post(-0.12, 0.84, 0.12, 0.025, 0.1, C.green);
      for (let i = 0; i < 4; i++)
        k.blob(
          -0.12 + Math.cos(i * 1.7) * 0.06,
          0.95 + (i % 2) * 0.05,
          0.12 + Math.sin(i * 1.7) * 0.06,
          0.045,
          0.04,
          0.045,
          i % 2 ? [0.9, 0.35, 0.4] : [0.95, 0.85, 0.35],
        );
      k.anchor('piano', 0.1, 0.71, -0.1);
    },
  },
  {
    id: 'ventilatore',
    name: 'Ventilatore a piantana',
    cat: 'soggiorno',
    build(k) {
      const b: RGB = [0.42, 0.62, 0.66];
      k.post(0, 0, 0, 0.18, 0.035, b);
      k.post(0, 0.03, 0, 0.018, 1.0, C.chrome);
      k.cyl(-0.05, 1.12, 0, 0.07, 0.14, b, { rot: [0, 0, Math.PI / 2] });
      for (const x of [0.03, 0.1])
        k.torus(x, 1.12, 0, 0.21, C.chrome, { rot: [0, Math.PI / 2, 0] });
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.4;
        k.box(0.06, 1.12 + Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0.012, 0.09, 0.17, dim(b, 1.25), {
          rot: [-a, 0.3, 0],
        });
        k.box(0.115, 1.12, 0, 0.006, 0.41, 0.008, C.chrome, { rot: [i * 1.05, 0, 0] });
      }
      k.blob(0.12, 1.12, 0, 0.02, 0.035, 0.035, C.black);
    },
  },
  {
    id: 'vaso-grande',
    name: 'Vaso di terracotta con le canne secche',
    cat: 'soggiorno',
    build(k) {
      k.blob(0, 0.25, 0, 0.17, 0.24, 0.17, CLAYPOT);
      k.cone(0, 0.42, 0, 0.12, 0.2, CLAYPOT);
      k.cyl(0, 0.55, 0, 0.1, 0.04, dim(CLAYPOT, 1.3));
      for (const y of [0.2, 0.3]) k.cyl(0, y, 0, 0.173, 0.018, [0.9, 0.82, 0.6]);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26;
        k.cyl(Math.cos(a) * 0.1, 0.9, Math.sin(a) * 0.1, 0.008, 0.75, [0.7, 0.6, 0.35], {
          rot: [Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14],
        });
        k.capsule(Math.cos(a) * 0.16, 1.3, Math.sin(a) * 0.16, 0.025, 0.1, [0.42, 0.26, 0.14]);
      }
    },
  },

  // ---------------- cucina ----------------
  {
    id: 'damigiane',
    name: 'Damigiane di vino di casa nella paglia',
    cat: 'cucina',
    build(k) {
      const g: RGB = [0.16, 0.26, 0.16];
      for (const [x, z, s] of [
        [-0.02, -0.2, 1],
        [0.03, 0.19, 0.85],
      ] as const) {
        k.blob(x, 0.27 * s, z, 0.19 * s, 0.27 * s, 0.19 * s, g);
        k.cyl(x, 0.17 * s, z, 0.185 * s, 0.32 * s, [0.68, 0.54, 0.3]);
        for (const y of [0.1, 0.24]) k.cyl(x, y * s, z, 0.192 * s, 0.02, [0.5, 0.38, 0.2]);
        k.post(x, 0.5 * s, z, 0.04 * s, 0.1 * s, g);
        k.post(x, 0.59 * s, z, 0.03, 0.05, [0.6, 0.42, 0.25]);
      }
      k.collider(0, 0.28, 0, 0.36, 0.56, 0.74);
    },
  },
  {
    id: 'dispensa',
    name: 'Scaffale delle conserve per l’inverno',
    cat: 'cucina',
    slots: { legno: C.lightWood },
    build(k) {
      const w = k.c.legno!;
      for (const z of [-0.48, 0.48]) k.block(-0.16, 0.16, 0, 1.75, z - 0.02, z + 0.02, w);
      k.collider(0, 0.88, 0, 0.32, 1.75, 1);
      const jar: RGB[] = [
        [0.75, 0.2, 0.12],
        [0.35, 0.5, 0.18],
        [0.85, 0.6, 0.2],
        [0.5, 0.16, 0.3],
      ];
      for (const y of [0.12, 0.54, 0.96, 1.38]) {
        k.block(-0.16, 0.16, y, y + 0.03, -0.48, 0.48, w);
        for (let i = 0; i < 5; i++) {
          if (k.rnd() < 0.18) continue;
          const z = -0.38 + i * 0.19;
          k.post(0.03, y + 0.03, z, 0.07, 0.2, k.pick(jar));
          k.post(0.03, y + 0.23, z, 0.072, 0.025, GOLD);
        }
      }
      k.block(-0.18, 0.18, 1.75, 1.79, -0.52, 0.52, w);
    },
  },
  {
    id: 'cassetta-patate',
    name: 'Cassette di patate e cipolle',
    cat: 'cucina',
    build(k) {
      for (let j = 0; j < 2; j++) {
        const y = j * 0.27;
        for (const x of [-0.17, 0.17])
          for (const h of [0.05, 0.16])
            k.block(x - 0.01, x + 0.01, y + h, y + h + 0.08, -0.26, 0.26, CARDBOARD);
        for (const z of [-0.26, 0.26])
          k.block(-0.18, 0.18, y, y + 0.25, z - 0.012, z + 0.012, dim(CARDBOARD, 0.85));
        for (let i = 0; i < 6; i++)
          k.blob(
            -0.08 + (i % 2) * 0.15,
            y + 0.2,
            -0.18 + (i >> 1) * 0.17,
            0.065,
            0.05,
            0.07,
            j ? [0.72, 0.4, 0.16] : [0.6, 0.48, 0.28],
          );
      }
      k.collider(0, 0.26, 0, 0.36, 0.52, 0.54);
    },
  },
  {
    id: 'cucina-economica',
    name: 'Cucina economica a legna col bricco',
    cat: 'cucina',
    build(k) {
      const w: RGB = [0.83, 0.8, 0.7];
      k.block(-0.28, 0.28, 0.1, 0.8, -0.42, 0.42, w, { solid: true });
      k.block(-0.3, 0.31, 0.8, 0.85, -0.45, 0.45, C.black);
      legs(k, 0.24, 0.38, 0.1, C.black);
      k.block(0.28, 0.3, 0.5, 0.74, -0.36, -0.08, C.black);
      k.block(0.3, 0.305, 0.53, 0.56, -0.3, -0.14, [0.95, 0.4, 0.1], { layer: 'glow' });
      k.block(0.28, 0.295, 0.2, 0.72, 0, 0.37, dim(w, 0.88)); // forno
      k.block(0.31, 0.33, 0.66, 0.68, 0.04, 0.33, C.chrome);
      for (const z of [-0.2, 0.2]) k.cyl(0.03, 0.856, z, 0.13, 0.012, [0.2, 0.2, 0.21]);
      k.post(-0.2, 0.85, -0.25, 0.06, 1.6, [0.25, 0.25, 0.27]); // canna fumaria
      k.blob(0.04, 0.95, 0.2, 0.11, 0.1, 0.11, [0.25, 0.4, 0.6]);
      k.cyl(0.15, 0.98, 0.2, 0.016, 0.12, [0.25, 0.4, 0.6], { rot: [0, 0, -0.9] });
      k.torus(0.04, 1.06, 0.2, 0.06, C.black);
    },
  },

  // ---------------- camera ----------------
  {
    id: 'toeletta',
    name: 'Toeletta con lo specchio a tre ante',
    cat: 'camera',
    slots: { legno: C.wood },
    // in Blender (blender/toeletta/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('toeletta'),
  },
  {
    id: 'cassapanca',
    name: 'Cassapanca dipinta coi tulipani e i cuscini',
    cat: 'camera',
    slots: { legno: [0.3, 0.42, 0.36], cuscino: [0.6, 0.25, 0.2] },
    // in Blender (blender/cassapanca/); si fruga: "aperto" è com'è dopo (items/drawers.ts)
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('cassapanca'),
  },
  {
    id: 'paravento',
    name: 'Paravento dipinto',
    cat: 'camera',
    slots: { tela: [0.72, 0.62, 0.42] },
    build(k) {
      for (let i = 0; i < 3; i++) {
        const z = (i - 1) * 0.42;
        const r = i % 2 ? 0.35 : -0.35;
        k.box(0, 0.85, z, 0.03, 1.6, 0.42, k.c.tela!, { rot: [0, r, 0] });
        for (const y of [0.06, 1.64])
          k.box(0, y, z, 0.045, 0.05, 0.44, C.darkWood, { rot: [0, r, 0] });
        k.box(0.025, 0.9 + (i % 2) * 0.2, z, 0.02, 0.5, 0.05, [0.2, 0.4, 0.25], {
          rot: [0.3, r, 0],
        });
        for (const d of [-0.1, 0.1])
          k.blob(0.03, 1.15 + d, z + d * 0.8, 0.02, 0.06, 0.06, [0.75, 0.25, 0.25]);
      }
      k.collider(0, 0.85, 0, 0.18, 1.7, 1.26);
    },
  },
  {
    id: 'stendino',
    name: 'Stendino coi panni',
    cat: 'camera',
    build(k) {
      for (const z of [-0.5, 0.5])
        for (const s of [-1, 1]) k.cyl(0, 0.45, z, 0.012, 1.0, C.chrome, { rot: [0, 0, s * 0.42] });
      for (const x of [-0.2, -0.07, 0.07, 0.2])
        k.cyl(x, 0.9, 0, 0.007, 1.02, C.chrome, { rot: [Math.PI / 2, 0, 0] });
      k.box(-0.2, 0.67, -0.22, 0.03, 0.46, 0.4, C.linen); // canottiera
      k.box(-0.07, 0.62, 0.24, 0.03, 0.56, 0.36, [0.3, 0.4, 0.6]); // pantaloni
      k.box(0.07, 0.72, -0.2, 0.03, 0.36, 0.34, [0.75, 0.35, 0.3]);
      for (const z of [0.14, 0.26, 0.38])
        k.box(0.2, 0.8, z, 0.025, 0.2, 0.08, z === 0.26 ? [0.2, 0.2, 0.22] : [0.7, 0.68, 0.6]); // calzini
      k.box(0.2, 0.78, -0.3, 0.03, 0.24, 0.3, [0.85, 0.8, 0.45]);
      k.collider(0, 0.45, 0, 0.4, 0.9, 1);
    },
  },
  {
    id: 'asse-stiro',
    name: 'Asse da stiro col ferro',
    cat: 'camera',
    build(k) {
      const top: RGB = [0.55, 0.6, 0.68];
      for (const s of [-1, 1]) k.cyl(0, 0.4, 0, 0.014, 1.05, C.metal, { rot: [s * 0.62, 0, 0] });
      for (const z of [-0.3, 0.3])
        k.cyl(0, 0.02, z, 0.012, 0.36, C.metal, { rot: [0, 0, Math.PI / 2] });
      k.block(-0.16, 0.16, 0.82, 0.86, -0.5, 0.4, top);
      k.cyl(0, 0.84, 0.4, 0.16, 0.04, top);
      k.box(0, 0.88, -0.3, 0.11, 0.05, 0.2, C.chrome);
      k.box(0, 0.95, -0.31, 0.03, 0.03, 0.15, C.black);
      k.box(-0.02, 0.875, 0.1, 0.26, 0.03, 0.28, [0.85, 0.84, 0.9]); // la camicia
      k.collider(0, 0.43, 0, 0.3, 0.86, 1);
    },
  },
  {
    id: 'culla',
    name: "Culla col bambino che ti fissa (n: com'è il bambino, -1 vuota)",
    cat: 'camera',
    slots: { legno: C.lightWood },
    build(k) {
      const w = k.c.legno!;
      for (const z of [-0.45, 0.45]) {
        k.block(-0.26, 0.26, 0.3, 0.9, z - 0.02, z + 0.02, w);
        k.box(0, 0.05, z, 0.6, 0.05, 0.05, dim(w, 0.8));
        for (const x of [-0.22, 0.22])
          k.block(x - 0.02, x + 0.02, 0.05, 0.3, z - 0.02, z + 0.02, w);
      }
      for (const x of [-0.25, 0.25]) {
        for (const y of [0.36, 0.78]) k.block(x - 0.015, x + 0.015, y, y + 0.04, -0.45, 0.45, w);
        for (let i = 0; i < 6; i++)
          k.block(x - 0.01, x + 0.01, 0.4, 0.78, -0.36 + i * 0.145, -0.34 + i * 0.145, w);
      }
      k.block(-0.23, 0.23, 0.36, 0.48, -0.43, 0.43, [0.85, 0.75, 0.8]);
      // k.n: com'è il bambino (BABY_LOOKS, lo sceglie items/cribs.ts per ogni culla); -1: preso, la culla è vuota
      if (k.n >= 0) babyDoll(k, k.n, 0.46, 0);
      k.collider(0, 0.45, 0, 0.5, 0.9, 0.9);
    },
  },
  {
    id: 'neonato',
    name: 'Bambino della culla, fuori dalla culla',
    cat: 'camera',
    build(k) {
      // k.n: com'è (BABY_LOOKS, come nella sua culla); a pezzi per il ragdoll
      babyDoll(k, k.n, 0, 0, true);
      for (const [name, at] of Object.entries(BABY_PIVOTS)) k.anchor(name, ...at);
    },
  },
  {
    id: 'sedia-vestiti',
    name: 'La sedia dove finiscono i vestiti',
    cat: 'camera',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      legs(k, 0.17, 0.17, 0.44, w, 0.02);
      k.block(-0.2, 0.2, 0.43, 0.47, -0.2, 0.2, w);
      for (const z of [-0.17, 0.17]) k.block(-0.2, -0.16, 0.47, 0.95, z - 0.02, z + 0.02, w);
      k.box(-0.18, 0.78, 0, 0.1, 0.4, 0.46, [0.32, 0.34, 0.42], { rot: [0, 0, 0.05] }); // giacca sullo schienale
      k.blob(0.02, 0.53, 0.02, 0.2, 0.08, 0.2, [0.6, 0.52, 0.42]);
      k.blob(0.06, 0.6, -0.05, 0.14, 0.06, 0.15, [0.65, 0.28, 0.25]);
      k.box(0.2, 0.36, 0.08, 0.03, 0.3, 0.1, [0.6, 0.52, 0.42]); // una manica penzola
      k.collider(0, 0.35, 0, 0.4, 0.7, 0.4);
    },
  },
  {
    id: 'mappamondo',
    name: 'Mappamondo vecchio, coi confini sbagliati',
    cat: 'camera',
    build(k) {
      k.post(0, 0, 0, 0.2, 0.04, C.darkWood);
      k.post(0, 0.04, 0, 0.03, 0.5, C.darkWood);
      k.torus(0, 0.78, 0, 0.25, GOLD);
      k.blob(0, 0.78, 0, 0.21, 0.21, 0.21, [0.25, 0.42, 0.58]);
      k.blob(0.07, 0.86, 0.05, 0.15, 0.12, 0.15, [0.72, 0.25, 0.2]);
      k.blob(-0.06, 0.72, 0.1, 0.12, 0.14, 0.11, [0.7, 0.65, 0.35]);
      k.collider(0, 0.5, 0, 0.36, 1, 0.36);
    },
  },

  // ---------------- ingresso ----------------
  {
    id: 'scatoloni',
    name: 'Scatoloni del trasloco mai aperti',
    cat: 'ingresso',
    build(k) {
      const a = k.rnd() * 0.3 - 0.15;
      const TAPE: RGB = [0.82, 0.72, 0.45];
      k.box(0, 0.2, 0.06, 0.42, 0.4, 0.5, CARDBOARD, { rot: [0, a * 0.3, 0] });
      k.box(0, 0.402, 0.06, 0.07, 0.008, 0.5, TAPE, { rot: [0, a * 0.3, 0] });
      k.box(0.02, 0.55, 0.02, 0.34, 0.3, 0.4, dim(CARDBOARD, 1.15), { rot: [0, a, 0] });
      k.box(0.02, 0.702, 0.02, 0.06, 0.008, 0.4, TAPE, { rot: [0, a, 0] });
      k.box(0.212, 0.22, 0.06, 0.008, 0.1, 0.18, [0.75, 0.2, 0.15], {
        rot: [0, a * 0.3, 0],
        layer: 'decal',
      }); // fragile
      k.collider(0, 0.35, 0.05, 0.42, 0.7, 0.5);
    },
  },
  {
    id: 'portaombrelli',
    name: 'Portaombrelli di latta',
    cat: 'ingresso',
    build(k) {
      k.post(0, 0, 0, 0.11, 0.48, [0.28, 0.4, 0.36]);
      for (const y of [0.08, 0.4]) k.cyl(0, y, 0, 0.115, 0.02, GOLD);
      const cols: RGB[] = [C.black, [0.5, 0.15, 0.15], C.wood];
      cols.forEach((c, i) => {
        const x = [0.03, -0.04, 0.01][i]!,
          z = [0.03, 0.01, -0.05][i]!;
        k.cyl(x * 1.6, 0.55, z * 1.6, 0.025, 0.6, c, { rot: [z * 2, 0, -x * 2] });
        k.torus(x * 2.6, 0.87, z * 2.6 + 0.03, 0.035, C.darkWood, { rot: [0, Math.PI / 2, 0] });
      });
    },
  },

  // ---------------- nuovi, in Blender (blender/casa/mobili.py) ----------------
  {
    id: 'panca-cucina',
    name: 'Panca della cucina col cassone e i cuscini cuciti a mano',
    cat: 'cucina',
    slots: { legno: C.lightWood, stoffa: [0.6, 0.3, 0.25] },
    build: (k) => k.model('panca-cucina'),
  },
  {
    id: 'scaffale-conserve',
    name: 'Scaffale delle conserve per l’inverno',
    cat: 'cucina',
    build: (k) => k.model('scaffale-conserve'),
  },
  {
    id: 'tavolino-telefono',
    name: 'Tavolino del telefono col sedile imbottito',
    cat: 'ingresso',
    slots: { legno: C.lightWood, stoffa: [0.55, 0.15, 0.12] },
    build: (k) => k.model('tavolino-telefono'),
  },
  {
    id: 'cesto-panni',
    name: 'Cesto di vimini coi panni da lavare',
    cat: 'bagno',
    slots: { coperta: [0.75, 0.75, 0.72] },
    build: (k) => k.model('cesto-panni'),
  },
  {
    id: 'etajere',
    name: 'Etagère coi libri, la matrioska e il cavallino di porcellana',
    cat: 'soggiorno',
    slots: { legno: C.lightWood },
    build: (k) => k.model('etajere'),
  },
  // i dieci mobili nuovi della lista di fred, in Blender (blender/casa/mobili2.py). Quelli con «chiuso» e
  // «aperto» si frugano (items/drawers.ts)
  {
    id: 'divano-letto',
    name: 'Divano letto con i braccioli di legno',
    cat: 'soggiorno',
    slots: { legno: C.lightWood, stoffa: [0.62, 0.14, 0.12] },
    build: (k) => k.model('divano-letto'),
  },
  {
    id: 'letto-castello',
    name: 'Letto a castello dei bambini',
    cat: 'camera',
    slots: { legno: C.lightWood, coperta: [0.2, 0.32, 0.55] },
    build: (k) => k.model('letto-castello'),
  },
  {
    id: 'scrivania-bambino',
    name: 'Scrivania del bambino coi libri di scuola',
    cat: 'camera',
    variants: ['chiuso', 'aperto'],
    slots: { legno: C.lightWood },
    build: (k) => k.model('scrivania-bambino'),
  },
  {
    id: 'specchiera-ingresso',
    name: 'Specchiera dell’ingresso coi cassetti',
    cat: 'ingresso',
    variants: ['chiuso', 'aperto'],
    slots: { legno: C.lightWood },
    build: (k) => k.model('specchiera-ingresso'),
  },
  {
    id: 'mobile-bar',
    name: 'Mobile bar con lo sportello a ribalta',
    cat: 'soggiorno',
    variants: ['chiuso', 'aperto'],
    slots: { legno: C.darkWood },
    build: (k) => k.model('mobile-bar'),
  },
  {
    id: 'congelatore',
    name: 'Congelatore a pozzo',
    cat: 'cucina',
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('congelatore'),
  },
  {
    id: 'box-bambino',
    name: 'Box di legno del bambino coi giocattoli',
    cat: 'camera',
    slots: { legno: C.lightWood, coperta: [0.5, 0.65, 0.75] },
    build: (k) => k.model('box-bambino'),
  },
  {
    id: 'banco-sgabuzzino',
    name: 'Banco dello sgabuzzino col pannello degli attrezzi',
    cat: 'ingresso',
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('banco-sgabuzzino'),
  },
  {
    id: 'scaffale-attrezzi',
    name: 'Scaffale di ferro dello sgabuzzino',
    cat: 'ingresso',
    build: (k) => k.model('scaffale-attrezzi'),
  },
  {
    id: 'base-cucina',
    name: 'Mobile basso della cucina con la tela cerata',
    cat: 'cucina',
    variants: ['chiuso', 'aperto'],
    slots: { tovaglia: [0.8, 0.2, 0.18] },
    build: (k) => k.model('base-cucina'),
  },
]);
