import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// Le cose appese ai muri delle case (world/apartments/furnish.ts le sparge dove il muro è libero), il telefono
// dell'ingresso (items/phones.ts) e i giri di scotch (npc/residents.ts).
// Origine a terra, schiena contro il muro a x = 0, davanti = +x.

const dim = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
const GOLD: RGB = [0.8, 0.62, 0.25];
/** cilindro coricato col piatto verso la stanza */
const FLAT: [number, number, number] = [0, 0, Math.PI / 2];

export const APPESI = defineAssets([
  {
    id: 'quadro',
    name: 'Quadro in cornice d’oro, un po’ storto',
    cat: 'soggiorno',
    variants: ['paesaggio', 'ritratto', 'natura-morta'],
    build(k) {
      const tilt: [number, number, number] = [(k.rnd() - 0.5) * 0.14, 0, 0];
      const big = k.variant !== 'ritratto';
      const w = big ? 0.8 : 0.5,
        h = big ? 0.55 : 0.68;
      k.box(0.02, 1.62, 0, 0.035, h, w, GOLD, { rot: tilt });
      const P = (y: number, z: number, sy: number, sz: number, c: RGB, x = 0.041) =>
        k.box(x, 1.62 + y, z, 0.008, sy, sz, c, { layer: 'decal', rot: tilt });
      if (k.variant === 'paesaggio') {
        P(0, 0, h - 0.1, w - 0.1, [0.5, 0.66, 0.78]);
        P(-0.12, 0, 0.2, w - 0.1, [0.3, 0.46, 0.22], 0.044);
        P(-0.05, 0.12, 0.1, 0.3, [0.42, 0.55, 0.28], 0.046);
        for (const z of [-0.22, -0.12]) P(0.02, z, 0.26, 0.05, [0.14, 0.3, 0.16], 0.049);
        k.blob(0.047, 1.75, 0.2, 0.006, 0.05, 0.05, [0.95, 0.75, 0.35]);
      } else if (k.variant === 'ritratto') {
        // un antenato severo coi baffi
        P(0, 0, h - 0.1, w - 0.1, [0.2, 0.15, 0.12]);
        k.blob(0.045, 1.46, 0, 0.008, 0.14, 0.16, [0.12, 0.14, 0.22]);
        k.blob(0.048, 1.68, 0, 0.012, 0.12, 0.09, C.skin);
        k.blob(0.054, 1.64, 0, 0.012, 0.022, 0.07, [0.2, 0.14, 0.1]);
        k.blob(0.05, 1.77, 0, 0.012, 0.045, 0.09, [0.2, 0.14, 0.1]);
        for (const s of [-1, 1]) k.blob(0.06, 1.7, s * 0.035, 0.005, 0.01, 0.014, C.black);
      } else {
        P(0, 0, h - 0.1, w - 0.1, [0.36, 0.24, 0.2]);
        P(-0.15, 0, 0.14, w - 0.1, [0.75, 0.68, 0.5], 0.044);
        k.blob(0.05, 1.58, -0.12, 0.008, 0.1, 0.1, [0.75, 0.3, 0.15]);
        for (let i = 0; i < 4; i++)
          k.blob(
            0.052,
            1.54 + (i % 2) * 0.05,
            0.02 + i * 0.05,
            0.008,
            0.035,
            0.035,
            [0.4, 0.15, 0.4],
          );
        P(0.02, 0.26, 0.26, 0.07, [0.15, 0.3, 0.2], 0.05);
      }
    },
  },
  {
    id: 'foto-famiglia',
    name: 'Foto di famiglia: matrimoni, militare, scuola',
    cat: 'soggiorno',
    build(k) {
      for (const [y, z, h, w] of [
        [1.7, -0.22, 0.3, 0.22],
        [1.55, 0.06, 0.22, 0.28],
        [1.82, 0.1, 0.2, 0.16],
        [1.72, 0.32, 0.26, 0.2],
        [1.4, -0.24, 0.16, 0.2],
      ] as const) {
        const rot: [number, number, number] = [(k.rnd() - 0.5) * 0.12, 0, 0];
        k.box(0.012, y, z, 0.022, h, w, C.darkWood, { rot });
        k.box(0.025, y, z, 0.006, h - 0.04, w - 0.04, [0.74, 0.68, 0.55], { layer: 'decal', rot });
        k.blob(0.029, y + h * 0.08, z, 0.005, h * 0.16, h * 0.13, [0.4, 0.34, 0.28]);
        k.blob(0.029, y - h * 0.22, z, 0.005, h * 0.16, h * 0.24, [0.28, 0.24, 0.2]);
      }
    },
  },
  {
    id: 'mensola-ricordi',
    name: 'Mensola coi ricordi delle vacanze',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(0, 0.2, 1.5, 1.53, -0.45, 0.45, w);
      for (const z of [-0.36, 0.36]) k.block(0, 0.15, 1.42, 1.5, z - 0.012, z + 0.012, dim(w, 0.8));
      // bamboline in fila, la barca nella bottiglia, la coppa
      for (let i = 0; i < 3; i++) {
        const s = 1 - i * 0.22;
        k.blob(
          0.1,
          1.53 + 0.07 * s,
          -0.36 + i * 0.1,
          0.042 * s,
          0.075 * s,
          0.042 * s,
          [0.75, 0.18, 0.15],
        );
        k.blob(0.105, 1.53 + 0.15 * s, -0.36 + i * 0.1, 0.032 * s, 0.035 * s, 0.032 * s, C.skin);
      }
      k.capsule(0.1, 1.575, 0.06, 0.042, 0.12, [0.35, 0.5, 0.45], { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.1, 1.575, 0.18, 0.015, 0.06, [0.6, 0.42, 0.25], { rot: [Math.PI / 2, 0, 0] });
      k.post(0.1, 1.53, 0.34, 0.035, 0.03, C.black);
      k.cone(0.1, 1.55, 0.34, 0.05, 0.16, GOLD, { rot: [Math.PI, 0, 0] });
    },
  },
  {
    id: 'specchio-parete',
    name: 'Specchio con la cornice a raggi',
    cat: 'ingresso',
    build(k) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        k.box(
          0.012,
          1.6 + Math.sin(a) * 0.27,
          Math.cos(a) * 0.27,
          0.015,
          0.035,
          i % 2 ? 0.2 : 0.14,
          GOLD,
          { rot: [-a, 0, 0] },
        );
      }
      k.cyl(0.02, 1.6, 0, 0.21, 0.025, GOLD, { rot: FLAT });
      k.cyl(0.034, 1.6, 0, 0.18, 0.01, C.mirror, { rot: FLAT, layer: 'glow' });
    },
  },
  {
    id: 'cucu',
    name: 'Orologio a cucù',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    build(k) {
      const w = k.c.legno!;
      k.block(0, 0.13, 1.6, 1.86, -0.11, 0.11, w);
      for (const s of [-1, 1])
        k.box(0.075, 1.91, s * 0.075, 0.17, 0.025, 0.2, dim(w, 1.35), { rot: [s * 0.75, 0, 0] });
      k.cyl(0.135, 1.7, 0, 0.07, 0.012, C.enamel, { rot: FLAT });
      for (const r of [0.4, 2.2])
        k.box(0.146, 1.7 + Math.cos(r) * 0.02, Math.sin(r) * 0.02, 0.005, 0.055, 0.01, C.black, {
          rot: [r, 0, 0],
        });
      k.block(0.13, 0.14, 1.8, 1.86, -0.028, 0.028, C.black);
      k.blob(0.15, 1.83, 0, 0.03, 0.018, 0.018, [0.8, 0.65, 0.2]);
      for (const z of [-0.05, 0.05]) {
        k.post(0.06, 1.2 + z * 1.5, z, 0.004, 0.4 - z * 1.5, GOLD);
        k.capsule(0.06, 1.17 + z * 1.5, z, 0.022, 0.06, [0.36, 0.22, 0.12]);
      }
    },
  },
  {
    id: 'piatti-dipinti',
    name: 'Piatti dipinti appesi',
    cat: 'cucina',
    build(k) {
      const cols: RGB[] = [
        [0.2, 0.35, 0.62],
        [0.7, 0.24, 0.18],
        [0.2, 0.48, 0.3],
      ];
      for (const [i, y, z, r] of [
        [0, 1.75, 0, 0.14],
        [1, 1.5, -0.2, 0.11],
        [2, 1.5, 0.2, 0.11],
      ] as const) {
        k.cyl(0.015, y, z, r, 0.02, C.enamel, { rot: FLAT });
        k.cyl(0.022, y, z, r * 0.72, 0.016, cols[i]!, { rot: FLAT });
        k.cyl(0.028, y, z, r * 0.4, 0.014, [0.92, 0.84, 0.6], { rot: FLAT });
      }
    },
  },
  {
    id: 'mensola-spezie',
    name: 'Mensola con spezie, tazze e mestolo',
    cat: 'cucina',
    build(k) {
      k.block(0, 0.16, 1.62, 1.65, -0.42, 0.42, C.lightWood);
      const cols: RGB[] = [
        [0.75, 0.3, 0.12],
        [0.5, 0.45, 0.2],
        [0.85, 0.7, 0.3],
        [0.35, 0.2, 0.12],
      ];
      for (let i = 0; i < 6; i++) {
        k.post(0.08, 1.65, -0.35 + i * 0.1, 0.034, 0.09, cols[i % 4]!);
        k.post(0.08, 1.74, -0.35 + i * 0.1, 0.036, 0.015, C.metal);
      }
      k.post(0.08, 1.65, 0.31, 0.055, 0.12, [0.25, 0.42, 0.62]);
      for (let i = 0; i < 3; i++)
        k.cyl(0.08, 1.53, -0.3 + i * 0.16, 0.038, 0.07, i % 2 ? [0.75, 0.25, 0.2] : C.enamel);
      k.box(0.05, 1.42, 0.24, 0.012, 0.36, 0.018, C.chrome);
      k.blob(0.05, 1.24, 0.24, 0.035, 0.03, 0.035, C.chrome);
    },
  },
  {
    id: 'icona-parete',
    name: 'Icona col lumino e l’asciugamano ricamato',
    cat: 'camera',
    build(k) {
      k.box(0.02, 1.78, 0, 0.035, 0.42, 0.32, GOLD);
      k.box(0.041, 1.78, 0, 0.008, 0.34, 0.24, [0.45, 0.14, 0.1], { layer: 'decal' });
      k.cyl(0.046, 1.85, 0, 0.075, 0.008, [0.9, 0.72, 0.3], { rot: FLAT });
      k.blob(0.05, 1.84, 0, 0.01, 0.055, 0.042, [0.72, 0.5, 0.36]);
      k.blob(0.048, 1.69, 0, 0.01, 0.09, 0.085, [0.16, 0.22, 0.42]);
      for (const s of [-1, 1]) {
        k.box(0.03, 1.72, s * 0.22, 0.02, 0.6, 0.09, C.linen);
        for (const y of [1.46, 1.52])
          k.box(0.042, y, s * 0.22, 0.006, 0.025, 0.09, [0.75, 0.12, 0.1], { layer: 'decal' });
      }
      k.box(0.03, 2.03, 0, 0.025, 0.06, 0.52, C.linen);
      k.block(0, 0.12, 1.5, 1.52, -0.1, 0.1, C.darkWood);
      k.post(0.07, 1.52, 0, 0.025, 0.04, [0.75, 0.15, 0.12]);
      k.blob(0.07, 1.58, 0, 0.01, 0.022, 0.01, [1, 0.75, 0.3], { layer: 'glow' });
      k.light(0.2, 1.65, 0, [1, 0.6, 0.25], 0.35, 1.8);
    },
  },
  {
    id: 'calendario-casa',
    name: 'Calendario coi gattini, fermo a marzo',
    cat: 'cucina',
    build(k) {
      k.box(0.01, 1.6, 0, 0.012, 0.46, 0.3, [0.9, 0.88, 0.8]);
      k.box(0.018, 1.7, 0, 0.006, 0.2, 0.26, [0.45, 0.6, 0.45], { layer: 'decal' });
      const cats: [number, RGB][] = [
        [-0.055, [0.8, 0.5, 0.22]],
        [0.06, [0.32, 0.32, 0.34]],
      ];
      for (const [z, c] of cats) {
        k.blob(0.024, 1.68, z, 0.006, 0.05, 0.04, c);
        k.blob(0.026, 1.74, z, 0.006, 0.03, 0.033, dim(c, 1.1));
      }
      for (let r = 0; r < 4; r++)
        k.box(0.018, 1.54 - r * 0.04, 0, 0.005, 0.008, 0.24, [0.35, 0.33, 0.3], { layer: 'decal' });
      k.box(0.019, 1.46, 0.07, 0.006, 0.03, 0.03, [0.8, 0.15, 0.1], { layer: 'decal' });
    },
  },
  {
    id: 'bici-appesa',
    name: 'Bicicletta appesa al muro',
    cat: 'ingresso',
    slots: { telaio: [0.2, 0.42, 0.5] },
    build(k) {
      const f = k.c.telaio!;
      const y = 1.5;
      const bar = (y0: number, z0: number, y1: number, z1: number, r = 0.016) =>
        k.cyl(0.12, (y0 + y1) / 2, (z0 + z1) / 2, r, Math.hypot(y1 - y0, z1 - z0), f, {
          rot: [Math.atan2(z1 - z0, y1 - y0), 0, 0],
        });
      for (const z of [-0.5, 0.5]) {
        k.torus(0.12, y, z, 0.29, C.black, { rot: [0, Math.PI / 2, 0] });
        for (const a of [0, 0.8, 1.6, 2.4])
          k.cyl(0.12, y, z, 0.004, 0.56, C.chrome, { rot: [a, 0, 0] });
        k.block(0, 0.12, y + 0.26, y + 0.29, z - 0.015, z + 0.015, C.metal);
      }
      bar(y, -0.5, y + 0.42, -0.36);
      bar(y + 0.36, -0.37, y - 0.03, 0.02);
      bar(y + 0.38, -0.36, y + 0.36, 0.14);
      bar(y - 0.03, 0.02, y + 0.46, 0.18);
      bar(y, 0.5, y + 0.36, 0.14, 0.012);
      bar(y, 0.5, y - 0.03, 0.02, 0.012);
      k.box(0.12, y + 0.48, 0.19, 0.11, 0.05, 0.24, C.black);
      k.cyl(0.12, y + 0.46, -0.35, 0.014, 0.4, C.chrome, { rot: FLAT });
    },
  },

  // ---------------- telefono e scotch ----------------
  {
    id: 'telefono-muro',
    name: 'Telefono a disco da parete (variante: spaccato)',
    cat: 'ingresso',
    variants: ['intero', 'rotto'],
    slots: { colore: [0.66, 0.16, 0.13] },
    build(k) {
      const c = k.c.colore!;
      k.block(0, 0.015, 1.1, 1.66, -0.16, 0.16, [0.8, 0.76, 0.66]); // tavoletta coi numeri scritti a penna
      for (let i = 0; i < 3; i++)
        k.box(0.018, 1.14 + i * 0.03, -0.02, 0.004, 0.008, 0.2, [0.2, 0.22, 0.45], {
          layer: 'decal',
        });
      if (k.variant === 'rotto') {
        // scocca sfondata coi fili di fuori, cornetta che penzola, pezzi per terra
        k.box(0.04, 1.42, 0.01, 0.06, 0.2, 0.2, dim(c, 0.7), { rot: [0.25, 0, 0.12] });
        k.box(0.075, 1.4, 0, 0.02, 0.12, 0.13, C.black, { rot: [0.5, 0, 0] });
        const wires: RGB[] = [[0.2, 0.4, 0.8], GOLD, [0.2, 0.6, 0.3]];
        wires.forEach((w, i) =>
          k.cyl(0.11, 1.34, (i - 1) * 0.05, 0.006, 0.14, w, { rot: [(i - 1) * 0.4, 0, 0.6] }),
        );
        for (let i = 0; i < 5; i++)
          k.torus(0.06, 1.14 - i * 0.09, 0.12, 0.022, C.black, { rot: [Math.PI / 2, 0, 0] });
        k.capsule(0.07, 0.58, 0.12, 0.024, 0.17, c, { rot: [0.35, 0, 0] });
        for (let i = 0; i < 6; i++)
          k.box(
            0.12 + (i % 3) * 0.12,
            0.03,
            -0.2 + i * 0.08,
            0.07,
            0.015,
            0.05,
            i % 2 ? c : dim(c, 0.6),
            { rot: [0.2, i, 0.1] },
          );
        return;
      }
      k.box(0.055, 1.4, 0, 0.09, 0.24, 0.21, c);
      k.blob(0.06, 1.51, 0, 0.05, 0.04, 0.1, c);
      k.cyl(0.105, 1.38, 0, 0.075, 0.016, C.enamel, { rot: FLAT });
      k.cyl(0.115, 1.38, 0, 0.066, 0.01, C.chrome, { rot: FLAT });
      for (let i = 0; i < 9; i++) {
        const a = 0.5 + (i / 9) * 5.2;
        k.blob(0.122, 1.38 + Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0.004, 0.01, 0.01, C.black);
      }
      k.cyl(0.122, 1.38, 0, 0.022, 0.01, c, { rot: FLAT });
      // cornetta sulla forcella e filo a ricciolo
      k.capsule(0.085, 1.57, 0, 0.022, 0.17, dim(c, 0.85), { rot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.1, 0.1]) k.cyl(0.1, 1.56, z, 0.034, 0.05, dim(c, 0.85), { rot: FLAT });
      for (let i = 0; i < 4; i++)
        k.torus(0.05, 1.25 - i * 0.04, 0.1 + i * 0.01, 0.02, C.black, { rot: [Math.PI / 2, 0, 0] });
    },
  },
  {
    id: 'legatura',
    name: 'Giri di scotch addosso a chi è legato (seduto per terra, davanti -z)',
    cat: 'persone',
    front: '-z',
    build(k) {
      const t: RGB = [0.72, 0.58, 0.34];
      for (const [y, r] of [
        [0.32, 0.34],
        [0.39, 0.35],
        [0.48, 0.345],
      ] as const)
        k.cyl(0, y, 0, r, 0.05, t, { rot: [0.04, 0, 0.05 - y * 0.1] });
      k.box(0, 0.09, -0.3, 0.42, 0.2, 0.07, t); // caviglie
      k.box(0, 0.96, -0.2, 0.16, 0.055, 0.05, t, { rot: [0, 0, 0.06] }); // bocca
      for (const s of [-1, 1])
        k.box(s * 0.13, 0.96, -0.14, 0.1, 0.05, 0.02, t, { rot: [0, s * 0.8, 0] });
    },
  },
]);
