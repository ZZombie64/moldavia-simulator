import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';

// Mobili e oggetti di casa: soggiorno, cucina, camera, bagno, ingresso e scale.
// Davanti = +x, schiena (quella contro il muro) verso -x, larghezza lungo z.

const FABRIC: RGB = [0.45, 0.2, 0.18];
const CHAIN = 0.012;

export const CASA = defineAssets([
  // ---------------- soggiorno ----------------
  {
    id: 'parete-attrezzata',
    name: 'Parete attrezzata',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      const dark: RGB = [w[0] * 0.7, w[1] * 0.7, w[2] * 0.7];
      // mobile basso, due colonne ai lati, ripiani in mezzo con la vetrinetta
      k.block(-0.25, 0.25, 0, 0.8, -1.6, 1.6, w, { solid: true });
      k.block(-0.25, 0.2, 0.8, 2.1, -1.6, -0.7, w, { solid: true });
      k.block(-0.25, 0.2, 0.8, 2.1, 0.7, 1.6, w, { solid: true });
      for (const [y0, y1] of [
        [0.8, 0.84],
        [1.45, 1.49],
        [2.05, 2.1],
      ] as const)
        k.block(-0.25, 0.15, y0, y1, -0.7, 0.7, w);
      k.box(0, 1.15, 0, 0.3, 0.02, 1.3, C.glass, { layer: 'glow' });
      // ante: fessure scure e pomelli
      for (const z of [-0.8, 0, 0.8])
        k.box(0.255, 0.4, z, 0.01, 0.7, 0.02, dark, { layer: 'decal' });
      for (const z of [-1.15, 1.15])
        k.box(0.205, 1.45, z, 0.01, 1.2, 0.02, dark, { layer: 'decal' });
      for (const z of [-1.2, -0.4, 0.4, 1.2]) k.blob(0.27, 0.55, z, 0.025, 0.025, 0.025, C.chrome);
      for (const z of [-0.8, 0.8]) k.blob(0.22, 1.45, z, 0.025, 0.025, 0.025, C.chrome);
      // il servizio buono in mostra, mai usato
      for (let i = 0; i < 4; i++) k.blob(0, 1.53, -0.6 + i * 0.32, 0.06, 0.04, 0.06, C.enamel);
      k.post(-0.1, 0.84, 0.45, 0.05, 0.18, [0.75, 0.82, 0.85]);
      // libri sopra
      for (let i = 0; i < 6; i++)
        k.block(
          -0.2,
          0.05,
          2.1,
          2.3 + (i % 3) * 0.03,
          -0.6 + i * 0.07,
          -0.54 + i * 0.07,
          [
            [0.5, 0.15, 0.12],
            [0.15, 0.25, 0.4],
            [0.6, 0.5, 0.3],
          ][i % 3] as RGB,
        );
      k.anchor('ripiano', 0, 0.86, 0);
      k.anchor('vetrina', 0, 1.51, -0.3);
    },
  },
  {
    id: 'divano',
    name: 'Divano',
    cat: 'soggiorno',
    slots: { stoffa: FABRIC, copri: C.linen },
    build(k) {
      const s = k.c.stoffa!;
      k.block(-0.4, 0.4, 0, 0.45, -1.2, 1.2, s, { solid: true });
      k.block(-0.4, -0.2, 0.45, 0.95, -1.2, 1.2, s);
      for (const z of [-1.1, 1.1]) k.block(-0.4, 0.4, 0.45, 0.65, z - 0.1, z + 0.1, s);
      // cuscini paffuti e il copridivano all'uncinetto
      for (const z of [-0.5, 0.5]) k.blob(0.05, 0.47, z, 0.32, 0.06, 0.45, s);
      k.block(-0.35, 0.15, 0.5, 0.52, -0.5, 0.5, k.c.copri!, { layer: 'decal' });
      for (const z of [-0.85, 0.85])
        k.blob(-0.25, 0.75, z, 0.08, 0.18, 0.2, [s[0] * 1.2, s[1] * 1.2, s[2] * 1.2]);
      k.anchor('seduta', 0.1, 0.47, 0.5);
    },
  },
  {
    id: 'poltrona',
    name: 'Poltrona',
    cat: 'soggiorno',
    slots: { stoffa: FABRIC },
    build(k) {
      const s = k.c.stoffa!;
      k.block(-0.4, 0.4, 0, 0.42, -0.4, 0.4, s, { solid: true });
      k.block(-0.4, -0.2, 0.42, 1.0, -0.4, 0.4, s);
      for (const z of [-0.36, 0.36]) k.block(-0.4, 0.35, 0.42, 0.62, z - 0.06, z + 0.06, s);
      k.blob(0.05, 0.44, 0, 0.3, 0.05, 0.3, s);
      k.block(-0.42, -0.4, 0.75, 0.95, -0.2, 0.2, C.linen, { layer: 'decal' });
    },
  },
  {
    id: 'tavolino',
    name: 'Tavolino col centrino',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.35, 0.35, 0.42, 0.46, -0.65, 0.65, w, { solid: true });
      for (const x of [-0.25, 0.25])
        for (const z of [-0.55, 0.55]) k.block(x - 0.03, x + 0.03, 0, 0.42, z - 0.03, z + 0.03, w);
      k.block(-0.2, 0.2, 0.46, 0.47, -0.25, 0.25, C.linen, { layer: 'decal' });
      k.anchor('piano', 0, 0.47, 0);
    },
  },
  {
    id: 'mobile-tv',
    name: 'Mobiletto della TV',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.275, 0.275, 0.08, 0.6, -0.7, 0.7, w, { solid: true });
      for (const z of [-0.62, 0.62]) k.block(-0.2, 0.2, 0, 0.08, z - 0.04, z + 0.04, w);
      k.box(0.28, 0.34, 0, 0.01, 0.4, 0.02, [w[0] * 0.6, w[1] * 0.6, w[2] * 0.6], {
        layer: 'decal',
      });
      for (const z of [-0.1, 0.1]) k.blob(0.29, 0.34, z, 0.02, 0.02, 0.02, C.chrome);
      k.anchor('piano', 0, 0.6, 0);
    },
  },
  {
    id: 'tappeto',
    name: 'Tappeto',
    cat: 'soggiorno',
    slots: { a: [0.55, 0.12, 0.1], b: [0.12, 0.1, 0.25], c: [0.8, 0.65, 0.3] },
    build(k) {
      k.block(-1.3, 1.3, 0.02, 0.035, -1.5, 1.5, k.c.a!, { layer: 'decal' });
      k.block(-1.1, 1.1, 0.035, 0.05, -1.3, 1.3, k.c.b!, { layer: 'decal' });
      k.block(-0.3, 0.3, 0.05, 0.065, -0.3, 0.3, k.c.c!, { layer: 'decal' });
      for (const s of [-1, 1])
        k.block(-0.9, 0.9, 0.05, 0.06, s * 1.0 - 0.04, s * 1.0 + 0.04, k.c.c!, { layer: 'decal' });
    },
  },
  {
    id: 'tappeto-parete',
    name: 'Tappeto da parete',
    cat: 'soggiorno',
    slots: { a: [0.55, 0.12, 0.1], b: [0.12, 0.1, 0.25], c: [0.8, 0.65, 0.3] },
    build(k) {
      // origine a terra sotto il centro, appeso a 1.6 m
      k.box(0.01, 1.6, 0, 0.02, 1.4, 2.0, k.c.a!, { layer: 'decal' });
      k.box(0.025, 1.6, 0, 0.01, 1.2, 1.8, k.c.b!, { layer: 'decal' });
      k.blob(0.03, 1.6, 0, 0.01, 0.3, 0.4, k.c.c!, { layer: 'decal' });
    },
  },
  {
    id: 'lampadario',
    name: 'Lampadario a gocce',
    cat: 'soggiorno',
    variants: ['spento', 'acceso'],
    build(k) {
      // origine al soffitto: pende verso il basso
      k.post(0, -0.45, 0, CHAIN, 0.45, C.metal);
      k.post(0, -0.5, 0, 0.18, 0.05, [0.75, 0.62, 0.3]);
      const lit = k.variant === 'acceso';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        k.blob(
          Math.cos(a) * 0.2,
          -0.62,
          Math.sin(a) * 0.2,
          0.04,
          0.07,
          0.04,
          lit ? C.bulb : [0.8, 0.85, 0.85],
          {
            layer: lit ? 'glow' : 'clay',
          },
        );
      }
      if (lit) k.light(0, -0.7, 0, C.bulb, 1.0, 5);
    },
  },
  {
    id: 'lampada-stelo',
    name: 'Lampada a stelo',
    cat: 'soggiorno',
    slots: { paralume: [0.85, 0.75, 0.5] },
    variants: ['spenta', 'accesa'],
    build(k) {
      k.post(0, 0, 0, 0.16, 0.04, C.darkWood);
      k.post(0, 0.04, 0, 0.02, 1.45, C.metal);
      k.cone(0, 1.4, 0, 0.24, 0.3, k.c.paralume!, {
        layer: k.variant === 'accesa' ? 'glow' : 'clay',
      });
      if (k.variant === 'accesa') k.light(0, 1.4, 0, C.bulb, 0.8, 4);
    },
  },
  {
    id: 'tavolo-pranzo',
    name: 'Tavolo da pranzo',
    cat: 'soggiorno',
    slots: { legno: C.wood, tovaglia: [0.9, 0.88, 0.8] },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.5, 0.5, 0.72, 0.76, -0.8, 0.8, w, { solid: true });
      for (const x of [-0.42, 0.42])
        for (const z of [-0.72, 0.72])
          k.block(x - 0.035, x + 0.035, 0, 0.72, z - 0.035, z + 0.035, w);
      k.block(-0.4, 0.4, 0.76, 0.77, -0.6, 0.6, k.c.tovaglia!, { layer: 'decal' });
      k.anchor('piano', 0, 0.77, 0);
    },
  },
  {
    id: 'sedia',
    name: 'Sedia',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.2, 0.2, 0.43, 0.47, -0.2, 0.2, w);
      for (const x of [-0.17, 0.17])
        for (const z of [-0.17, 0.17]) k.block(x - 0.02, x + 0.02, 0, 0.43, z - 0.02, z + 0.02, w);
      for (const z of [-0.17, 0.17]) k.block(-0.2, -0.16, 0.47, 0.95, z - 0.02, z + 0.02, w);
      k.block(-0.2, -0.17, 0.75, 0.92, -0.18, 0.18, w);
    },
  },
  {
    id: 'pianoforte',
    name: 'Pianoforte verticale',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.3, 0.05, 0, 1.25, -0.75, 0.75, w, { solid: true });
      k.block(0.05, 0.3, 0.68, 0.75, -0.72, 0.72, w);
      k.block(0.05, 0.28, 0.75, 0.78, -0.7, 0.7, C.white);
      for (let i = 0; i < 18; i++)
        k.block(0.1, 0.27, 0.78, 0.8, -0.66 + i * 0.075, -0.63 + i * 0.075, C.black, {
          layer: 'decal',
        });
      for (const z of [-0.7, 0.7]) k.block(0.05, 0.3, 0, 0.68, z - 0.03, z + 0.03, w);
      k.block(0.06, 0.08, 0.95, 1.2, -0.3, 0.3, [0.85, 0.8, 0.65]);
      k.post(-0.12, 1.25, 0.5, 0.05, 0.2, [0.8, 0.82, 0.78]);
      k.anchor('sopra', -0.12, 1.25, -0.2);
    },
  },
  {
    id: 'orologio-pendolo',
    name: 'Orologio a pendolo',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.15, 0.15, 0, 1.9, -0.25, 0.25, w, { solid: true });
      k.blob(0.0, 1.95, 0, 0.15, 0.1, 0.25, w);
      k.post(0.155, 1.55, 0, 0.15, 0.01, C.enamel, { rot: [0, 0, Math.PI / 2] });
      k.block(0.15, 0.16, 0.4, 1.3, -0.15, 0.15, C.glass, { layer: 'glow' });
      k.blob(0.17, 0.65, 0, 0.01, 0.08, 0.08, [0.85, 0.66, 0.2]);
      k.block(0.165, 0.17, 0.7, 1.3, -0.006, 0.006, [0.85, 0.66, 0.2]);
    },
  },
  {
    id: 'pianta',
    name: 'Pianta in vaso',
    cat: 'soggiorno',
    build(k) {
      k.post(0, 0, 0, 0.15, 0.32, [0.6, 0.3, 0.2]);
      k.post(0, 0.28, 0, 0.18, 0.06, [0.6, 0.3, 0.2]);
      k.post(0, 0.3, 0, 0.16, 0.05, [0.3, 0.2, 0.12]);
      k.post(0, 0.3, 0, 0.02, 0.6, [0.35, 0.25, 0.15]);
      for (let i = 0; i < 7; i++) {
        const a = k.rnd() * Math.PI * 2;
        k.blob(
          Math.cos(a) * 0.18,
          0.7 + k.rnd() * 0.45,
          Math.sin(a) * 0.18,
          0.16,
          0.08,
          0.1,
          [0.18, 0.38, 0.18],
          {
            rot: [0, a, 0.4],
          },
        );
      }
    },
  },
  {
    id: 'libreria',
    name: 'Libreria',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.15, 0.15, 0, 1.9, -0.45, 0.45, w, { solid: true });
      const cols: RGB[] = [
        [0.5, 0.15, 0.12],
        [0.15, 0.25, 0.4],
        [0.6, 0.5, 0.3],
        [0.25, 0.35, 0.2],
        [0.8, 0.75, 0.6],
      ];
      for (let s = 0; s < 4; s++) {
        const y = 0.12 + s * 0.45;
        k.block(0.15, 0.16, y, y + 0.36, -0.42, 0.42, [w[0] * 0.5, w[1] * 0.5, w[2] * 0.5], {
          layer: 'decal',
        });
        let z = -0.4;
        while (z < 0.36) {
          const t = 0.04 + k.rnd() * 0.04;
          k.block(0.155, 0.17, y, y + 0.26 + k.rnd() * 0.08, z, z + t - 0.005, k.pick(cols), {
            layer: 'decal',
          });
          z += t;
        }
      }
    },
  },

  // ---------------- cucina ----------------
  {
    id: 'frigo',
    name: 'Frigo bombato',
    cat: 'cucina',
    build(k) {
      k.block(-0.325, 0.325, 0, 1.6, -0.325, 0.325, C.white, { solid: true });
      k.blob(0, 1.6, 0, 0.33, 0.12, 0.33, C.white);
      k.block(0.325, 0.345, 0.9, 1.0, -0.12, -0.08, C.metal);
      k.box(0.326, 1.25, 0.15, 0.005, 0.05, 0.12, C.chrome, { layer: 'decal' });
      k.box(0.326, 1.12, 0, 0.005, 0.01, 0.6, [0.7, 0.7, 0.66], { layer: 'decal' });
      k.anchor('sopra', 0, 1.72, 0);
    },
  },
  {
    id: 'fornello',
    name: 'Fornello a gas',
    cat: 'cucina',
    build(k) {
      k.block(-0.3, 0.3, 0, 0.85, -0.3, 0.3, [0.85, 0.83, 0.78], { solid: true });
      for (const z of [-0.15, 0.15])
        for (const x of [-0.12, 0.12]) k.post(x, 0.85, z, 0.08, 0.02, C.black);
      k.block(0.3, 0.31, 0.15, 0.6, -0.25, 0.25, [0.3, 0.3, 0.3], { layer: 'decal' });
      k.block(0.31, 0.33, 0.62, 0.64, -0.22, 0.22, C.chrome);
      for (let i = 0; i < 4; i++) k.blob(0.31, 0.76, -0.18 + i * 0.12, 0.02, 0.02, 0.02, C.black);
      // il pentolone del borsch
      k.post(0.12, 0.87, -0.15, 0.12, 0.18, [0.75, 0.3, 0.2]);
    },
  },
  {
    id: 'bombola',
    name: 'Bombola del gas',
    cat: 'cucina',
    build(k) {
      k.post(0, 0, 0, 0.15, 0.55, [0.75, 0.2, 0.15]);
      k.blob(0, 0.55, 0, 0.15, 0.08, 0.15, [0.75, 0.2, 0.15]);
      k.post(0, 0.6, 0, 0.03, 0.08, C.chrome);
    },
  },
  {
    id: 'tavolo-cucina',
    name: 'Tavolo di cucina',
    cat: 'cucina',
    slots: { piano: [0.75, 0.72, 0.6] },
    build(k) {
      k.block(-0.5, 0.5, 0.73, 0.77, -0.45, 0.45, k.c.piano!, { solid: true });
      for (const x of [-0.45, 0.45])
        for (const z of [-0.4, 0.4])
          k.block(x - 0.03, x + 0.03, 0, 0.73, z - 0.03, z + 0.03, C.metal);
      // tovaglia cerata a quadretti
      for (let i = 0; i < 4; i++)
        k.block(-0.4 + i * 0.2, -0.32 + i * 0.2, 0.77, 0.775, -0.4, 0.4, [0.7, 0.25, 0.2], {
          layer: 'decal',
        });
      k.anchor('piano', 0, 0.77, 0);
    },
  },
  {
    id: 'sgabello',
    name: 'Sgabello',
    cat: 'cucina',
    slots: { seduta: [0.6, 0.2, 0.15] },
    build(k) {
      k.post(0, 0.4, 0, 0.17, 0.05, k.c.seduta!);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        k.cyl(Math.cos(a) * 0.1, 0.2, Math.sin(a) * 0.1, 0.015, 0.42, C.metal, {
          rot: [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25],
        });
      }
    },
  },
  {
    id: 'barattolo',
    name: 'Barattolo di conserva',
    cat: 'cucina',
    slots: { dentro: [0.75, 0.25, 0.15] },
    build(k) {
      k.post(0, 0, 0, 0.06, 0.15, k.c.dentro!);
      k.post(0, 0.15, 0, 0.062, 0.03, [0.7, 0.62, 0.3]);
      k.box(0.06, 0.08, 0, 0.005, 0.05, 0.05, C.linen, { layer: 'decal' });
    },
  },
  {
    id: 'lavello',
    name: 'Lavello',
    cat: 'cucina',
    build(k) {
      k.block(-0.3, 0.3, 0, 0.82, -0.5, 0.5, [0.85, 0.83, 0.78], { solid: true });
      k.block(-0.28, 0.28, 0.82, 0.86, -0.48, 0.48, C.chrome);
      k.block(-0.2, 0.2, 0.85, 0.87, -0.35, 0.1, [0.3, 0.32, 0.33], { layer: 'decal' });
      k.post(-0.25, 0.86, -0.12, 0.02, 0.25, C.chrome);
      k.cyl(-0.15, 1.1, -0.12, 0.015, 0.2, C.chrome, { rot: [0, 0, Math.PI / 2] });
      k.block(0.3, 0.31, 0.1, 0.75, -0.48, 0.48, [0.7, 0.68, 0.63], { layer: 'decal' });
      // piatti sullo scolapiatti
      for (let i = 0; i < 4; i++)
        k.post(0, 0.87, 0.2 + i * 0.06, 0.1, 0.01, C.enamel, { rot: [Math.PI / 2, 0, 0] });
    },
  },
  {
    id: 'pensile',
    name: 'Pensile',
    cat: 'cucina',
    build(k) {
      // origine a terra sotto il centro, appeso a 1.5 m
      k.block(-0.17, 0.17, 1.5, 2.1, -0.5, 0.5, [0.85, 0.83, 0.78]);
      k.box(0.175, 1.8, 0, 0.01, 0.55, 0.02, [0.6, 0.58, 0.55], { layer: 'decal' });
      for (const z of [-0.06, 0.06]) k.blob(0.18, 1.6, z, 0.02, 0.02, 0.02, C.chrome);
    },
  },
  {
    id: 'lampada-soffitto',
    name: 'Lampada da soffitto',
    cat: 'cucina',
    variants: ['accesa', 'spenta'],
    build(k) {
      // origine al soffitto
      const lit = k.variant === 'accesa';
      k.post(0, -0.12, 0, CHAIN, 0.12, C.metal);
      k.box(0, -0.15, 0, 0.15, 0.12, 0.15, lit ? [1, 0.9, 0.6] : [0.8, 0.8, 0.75], {
        layer: lit ? 'glow' : 'clay',
      });
      if (lit) k.light(0, -0.3, 0, C.bulb, 1.0, 5);
    },
  },
  {
    id: 'bollitore',
    name: 'Bollitore',
    cat: 'cucina',
    build(k) {
      k.blob(0, 0.1, 0, 0.1, 0.1, 0.1, [0.25, 0.4, 0.6]);
      k.post(0, 0.18, 0, 0.04, 0.04, [0.25, 0.4, 0.6]);
      k.cyl(0.11, 0.12, 0, 0.015, 0.12, [0.25, 0.4, 0.6], { rot: [0, 0, -0.9] });
      k.torus(-0.02, 0.22, 0, 0.06, C.black);
    },
  },

  // ---------------- camera ----------------
  {
    id: 'letto',
    name: 'Letto matrimoniale',
    cat: 'camera',
    slots: { legno: C.wood, coperta: FABRIC, capelli: [0.25, 0.2, 0.15] },
    variants: ['vuoto', 'qualcuno-dorme'],
    build(k) {
      const w = k.c.legno!;
      // la testata sta dietro (-x), i piedi davanti
      k.block(-1, 1, 0, 0.45, -1.1, 1.1, w, { solid: true });
      k.block(-0.95, 0.95, 0.45, 0.6, -1.05, 1.05, C.linen);
      k.block(-0.4, 0.95, 0.6, 0.66, -1.05, 1.05, k.c.coperta!);
      k.block(-1, -0.92, 0.45, 1.1, -1.1, 1.1, w);
      k.block(0.94, 1, 0.45, 0.7, -1.1, 1.1, w);
      k.blob(-0.65, 0.72, 0, 0.22, 0.12, 0.5, C.linen);
      if (k.variant === 'qualcuno-dorme') {
        k.blob(0.2, 0.75, 0, 0.6, 0.18, 0.45, k.c.coperta!);
        k.blob(-0.58, 0.86, (k.rnd() - 0.5) * 0.3, 0.15, 0.15, 0.15, C.skin);
        k.blob(-0.62, 0.97, 0, 0.13, 0.08, 0.13, k.c.capelli!);
      }
    },
  },
  {
    id: 'letto-singolo',
    name: 'Letto singolo',
    cat: 'camera',
    slots: { legno: C.wood, coperta: [0.3, 0.32, 0.5] },
    build(k) {
      const w = k.c.legno!;
      k.block(-1, 1, 0, 0.42, -0.45, 0.45, w, { solid: true });
      k.block(-0.95, 0.95, 0.42, 0.55, -0.42, 0.42, C.linen);
      k.block(-0.35, 0.95, 0.55, 0.6, -0.43, 0.43, k.c.coperta!);
      k.block(-1, -0.93, 0.42, 0.95, -0.45, 0.45, w);
      k.blob(-0.68, 0.62, 0, 0.2, 0.09, 0.3, C.linen);
    },
  },
  {
    id: 'comodino',
    name: 'Comodino con abat-jour',
    cat: 'camera',
    slots: { legno: C.wood, paralume: [0.85, 0.75, 0.5] },
    variants: ['spento', 'acceso'],
    build(k) {
      const w = k.c.legno!;
      k.block(-0.25, 0.25, 0, 0.55, -0.275, 0.275, w, { solid: true });
      k.block(0.25, 0.26, 0.32, 0.5, -0.22, 0.22, [w[0] * 0.6, w[1] * 0.6, w[2] * 0.6], {
        layer: 'decal',
      });
      k.blob(0.27, 0.41, 0, 0.02, 0.02, 0.02, C.chrome);
      const lit = k.variant === 'acceso';
      k.post(-0.13, 0.55, -0.17, 0.06, 0.03, [0.75, 0.62, 0.3]);
      k.post(-0.13, 0.58, -0.17, 0.012, 0.2, [0.75, 0.62, 0.3]);
      k.cone(-0.13, 0.72, -0.17, 0.11, 0.15, k.c.paralume!, { layer: lit ? 'glow' : 'clay' });
      if (lit) k.light(-0.13, 0.8, -0.17, C.bulb, 0.6, 3);
      k.anchor('piano', 0.05, 0.55, 0.1);
    },
  },
  {
    id: 'armadio',
    name: 'Armadio a due ante',
    cat: 'camera',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.3, 0.3, 0.06, 2.1, -1.2, 1.2, w, { solid: true });
      k.block(-0.32, 0.32, 2.1, 2.16, -1.24, 1.24, w);
      for (const z of [-1.1, 1.1]) k.block(-0.25, 0.25, 0, 0.06, z - 0.05, z + 0.05, w);
      k.block(0.3, 0.31, 0.2, 2.0, -0.02, 0.02, [0.15, 0.1, 0.06], { layer: 'decal' });
      for (const z of [-0.1, 0.1]) k.block(0.3, 0.33, 1.0, 1.2, z - 0.012, z + 0.012, C.chrome);
      // la valigia sopra
      k.block(-0.2, 0.2, 2.16, 2.36, -0.6, 0.1, [0.4, 0.3, 0.2]);
    },
  },
  {
    id: 'cassettiera',
    name: 'Cassettiera con specchio',
    cat: 'camera',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.25, 0.25, 0, 0.9, -0.7, 0.7, w, { solid: true });
      for (const y of [0.3, 0.6])
        k.block(0.25, 0.26, y - 0.01, y + 0.01, -0.66, 0.66, [w[0] * 0.6, w[1] * 0.6, w[2] * 0.6], {
          layer: 'decal',
        });
      for (const y of [0.15, 0.45, 0.75])
        for (const z of [-0.35, 0.35]) k.blob(0.27, y, z, 0.022, 0.022, 0.022, C.chrome);
      // specchio appeso al muro, con la cornice
      k.box(-0.26, 1.45, 0, 0.02, 0.8, 0.6, C.mirror, { layer: 'glow' });
      k.box(-0.27, 1.45, 0, 0.02, 0.88, 0.68, w);
      k.anchor('piano', 0, 0.9, 0.3);
    },
  },
  {
    id: 'macchina-cucire',
    name: 'Macchina da cucire a pedale',
    cat: 'camera',
    slots: { legno: C.wood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.275, 0.275, 0.7, 0.75, -0.5, 0.5, w, { solid: true });
      // gambe di ghisa e il pedale
      for (const z of [-0.42, 0.42]) {
        k.block(-0.2, 0.2, 0, 0.7, z - 0.02, z + 0.02, C.black);
        k.block(-0.22, 0.22, 0, 0.05, z - 0.03, z + 0.03, C.black);
      }
      k.block(-0.05, 0.25, 0.1, 0.13, -0.3, 0.3, C.black, { rot: [0, 0, -0.15] });
      // la macchina, nera coi fregi d'oro, da un lato: in mezzo resta posto
      k.block(-0.12, 0.12, 0.75, 0.83, 0.25, 0.47, C.black);
      k.block(-0.06, 0.06, 0.83, 0.98, 0.4, 0.47, C.black);
      k.block(-0.06, 0.06, 0.93, 0.99, 0.25, 0.47, C.black);
      k.box(0.065, 0.95, 0.36, 0.005, 0.02, 0.1, [0.85, 0.66, 0.2], { layer: 'decal' });
      k.anchor('piano', 0, 0.75, -0.15);
    },
  },
  {
    id: 'scrivania',
    name: 'Scrivania',
    cat: 'camera',
    slots: { legno: C.lightWood },
    build(k) {
      const w = k.c.legno!;
      k.block(-0.32, 0.32, 0.72, 0.76, -0.6, 0.6, w, { solid: true });
      k.block(-0.3, 0.3, 0, 0.72, 0.2, 0.58, w);
      for (const z of [-0.56, -0.5]) k.block(-0.3, 0.3, 0, 0.72, z, z + 0.04, w);
      for (const y of [0.25, 0.5]) k.blob(0.31, y, 0.39, 0.02, 0.02, 0.02, C.chrome);
      k.block(-0.1, 0.1, 0.76, 0.77, -0.4, -0.1, [0.85, 0.85, 0.75], { layer: 'decal' });
      k.anchor('piano', 0, 0.76, 0.2);
    },
  },
  {
    id: 'valigia',
    name: 'Valigia',
    cat: 'camera',
    slots: { pelle: [0.4, 0.3, 0.2] },
    build(k) {
      k.block(-0.1, 0.1, 0, 0.45, -0.32, 0.32, k.c.pelle!);
      k.torus(0, 0.47, 0, 0.06, C.black, { rot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.2, 0.2])
        k.block(-0.105, 0.105, 0.05, 0.4, z - 0.015, z + 0.015, [0.6, 0.5, 0.35]);
    },
  },

  // ---------------- bagno ----------------
  {
    id: 'vasca',
    name: 'Vasca da bagno',
    cat: 'bagno',
    build(k) {
      k.block(-0.35, 0.35, 0.1, 0.55, -0.8, 0.8, C.enamel, { solid: true });
      k.block(-0.28, 0.28, 0.5, 0.56, -0.72, 0.72, [0.6, 0.68, 0.72], { layer: 'decal' });
      for (const x of [-0.28, 0.28])
        for (const z of [-0.7, 0.7]) k.blob(x, 0.07, z, 0.05, 0.07, 0.05, C.white);
      k.post(-0.3, 0.55, -0.7, 0.02, 0.25, C.chrome);
      k.cyl(-0.22, 0.8, -0.7, 0.015, 0.16, C.chrome, { rot: [0, 0, Math.PI / 2] });
    },
  },
  {
    id: 'lavandino',
    name: 'Lavandino',
    cat: 'bagno',
    build(k) {
      k.post(-0.05, 0, 0, 0.08, 0.7, C.enamel);
      k.block(-0.25, 0.2, 0.7, 0.85, -0.28, 0.28, C.enamel);
      k.block(-0.2, 0.15, 0.82, 0.86, -0.22, 0.22, [0.6, 0.68, 0.72], { layer: 'decal' });
      k.post(-0.22, 0.85, 0, 0.018, 0.18, C.chrome);
      k.box(-0.27, 1.35, 0, 0.02, 0.5, 0.4, C.mirror, { layer: 'glow' });
      k.blob(0.05, 0.87, 0.18, 0.05, 0.025, 0.035, [0.9, 0.8, 0.55]);
    },
  },
  {
    id: 'water',
    name: 'Water con cassetta alta',
    cat: 'bagno',
    build(k) {
      k.post(0, 0, 0, 0.13, 0.38, C.enamel);
      k.blob(0.05, 0.4, 0, 0.26, 0.05, 0.2, C.enamel);
      k.block(-0.25, -0.2, 0.4, 0.7, -0.18, 0.18, C.enamel);
      k.block(-0.25, -0.1, 1.8, 2.05, -0.22, 0.22, [0.3, 0.42, 0.35]);
      k.post(-0.18, 0.7, 0.12, 0.02, 1.1, C.metal);
      k.post(-0.12, 1.4, -0.18, 0.006, 0.4, C.metal);
      k.blob(-0.12, 1.38, -0.18, 0.02, 0.04, 0.02, C.black);
    },
  },
  {
    id: 'lavatrice',
    name: 'Lavatrice a bidone',
    cat: 'bagno',
    build(k) {
      k.post(0, 0.08, 0, 0.3, 0.7, [0.85, 0.86, 0.84]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        k.post(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22, 0.03, 0.08, C.metal);
      }
      k.post(0, 0.78, 0, 0.27, 0.04, [0.4, 0.55, 0.7]);
      k.blob(0.28, 0.6, 0, 0.03, 0.03, 0.03, C.black);
    },
  },
  {
    id: 'scaldabagno',
    name: 'Scaldabagno',
    cat: 'bagno',
    build(k) {
      // origine a terra, appeso al muro
      k.post(0, 1.4, 0, 0.22, 0.7, C.white);
      k.blob(0, 2.1, 0, 0.22, 0.06, 0.22, C.white);
      for (const z of [-0.08, 0.08]) k.post(0, 1.15, z, 0.015, 0.25, C.metal);
      k.blob(0.21, 1.65, 0, 0.02, 0.04, 0.04, [0.8, 0.2, 0.15], { layer: 'glow' });
    },
  },

  // ---------------- ingresso e scale ----------------
  {
    id: 'attaccapanni',
    name: 'Attaccapanni col cappotto',
    cat: 'ingresso',
    slots: { legno: C.wood, cappotto: FABRIC },
    build(k) {
      k.post(0, 0, 0, 0.03, 1.8, k.c.legno!);
      k.post(0, 0, 0, 0.18, 0.04, k.c.legno!);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        k.cyl(Math.cos(a) * 0.08, 1.7, Math.sin(a) * 0.08, 0.012, 0.18, k.c.legno!, {
          rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9],
        });
      }
      k.blob(0.05, 1.4, 0, 0.15, 0.4, 0.2, k.c.cappotto!);
      k.blob(-0.05, 1.82, 0.05, 0.12, 0.06, 0.12, [0.25, 0.22, 0.2]);
    },
  },
  {
    id: 'scarpiera',
    name: 'Scarpiera con le ciabatte',
    cat: 'ingresso',
    slots: { legno: C.lightWood },
    build(k) {
      k.block(-0.15, 0.15, 0, 0.5, -0.4, 0.4, k.c.legno!, { solid: true });
      for (const z of [-0.2, 0.15]) {
        k.blob(0.28, 0.03, z, 0.13, 0.03, 0.05, [0.55, 0.2, 0.2]);
        k.blob(0.28, 0.03, z + 0.12, 0.13, 0.03, 0.05, [0.55, 0.2, 0.2]);
      }
    },
  },
  {
    id: 'cassette-posta',
    name: 'Cassette della posta',
    cat: 'ingresso',
    build(k) {
      // origine a terra, appese al muro
      const col: RGB = [0.3, 0.42, 0.35];
      k.block(-0.12, 0.12, 0.9, 1.6, -0.6, 0.6, col);
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 4; c++) {
          const y = 1.0 + r * 0.22,
            z = -0.45 + c * 0.3;
          k.block(0.12, 0.13, y, y + 0.17, z - 0.13, z + 0.13, [0.25, 0.35, 0.3], {
            layer: 'decal',
          });
          k.block(0.125, 0.135, y + 0.12, y + 0.135, z - 0.08, z + 0.08, C.black, {
            layer: 'decal',
          });
        }
    },
  },
  {
    id: 'contatori',
    name: 'Contatori della luce',
    cat: 'ingresso',
    build(k) {
      k.block(-0.08, 0.08, 1.5, 2.1, -0.4, 0.4, [0.55, 0.55, 0.5]);
      for (const z of [-0.2, 0.2]) {
        k.block(0.08, 0.1, 1.7, 1.9, z - 0.1, z + 0.1, C.black);
        k.block(0.1, 0.105, 1.78, 1.82, z - 0.06, z + 0.06, C.white, { layer: 'decal' });
      }
      k.cyl(0, 2.3, 0.3, 0.02, 0.4, C.black);
    },
  },
  {
    id: 'passeggino',
    name: 'Passeggino',
    cat: 'ingresso',
    slots: { stoffa: [0.3, 0.4, 0.6] },
    build(k) {
      k.block(-0.4, 0.3, 0.35, 0.65, -0.25, 0.25, k.c.stoffa!);
      k.blob(-0.35, 0.7, 0, 0.18, 0.2, 0.26, k.c.stoffa!);
      for (const x of [-0.3, 0.25])
        for (const z of [-0.25, 0.25])
          k.cyl(x, 0.12, z, 0.12, 0.03, C.black, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0.45, 0.8, 0, 0.015, 0.5, C.chrome, { rot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.24, 0.24])
        k.cyl(0.38, 0.6, z, 0.015, 0.45, C.chrome, { rot: [0, 0, -0.5] });
    },
  },
  {
    id: 'porta-interna',
    name: 'Porta interna chiusa (il bagno), appoggiata al muro: origine a terra al centro, verso +x',
    cat: 'ingresso',
    build(k) {
      k.block(0, 0.05, 0, 2.0, -0.4, 0.4, [0.82, 0.8, 0.72]);
      for (const z of [-0.43, 0.43])
        k.block(0, 0.07, 0, 2.05, z - 0.04, z + 0.04, [0.7, 0.67, 0.58]);
      k.block(0, 0.07, 2.0, 2.08, -0.47, 0.47, [0.7, 0.67, 0.58]);
      k.block(0.05, 0.062, 1.15, 1.8, -0.25, 0.25, [0.35, 0.42, 0.42], { layer: 'decal' }); // vetro smerigliato
      k.box(0.08, 1.0, 0.31, 0.05, 0.03, 0.12, C.chrome);
      k.block(0.05, 0.07, 1.86, 1.95, -0.08, 0.08, [0.3, 0.4, 0.6]); // targhetta
    },
  },
  {
    id: 'pila-roba',
    name: 'Pila di roba dell’accumulatore: giornali, scatole, valigie (alta copre in piedi, bassa accucciati)',
    cat: 'soggiorno',
    variants: ['alta', 'bassa'],
    build(k) {
      const H = k.variant === 'alta' ? 1.95 : 1.05;
      const cols: RGB[] = [
        [0.62, 0.48, 0.3],
        [0.78, 0.74, 0.64],
        [0.42, 0.28, 0.2],
        [0.5, 0.55, 0.5],
        [0.66, 0.3, 0.22],
      ];
      // il collisore è un blocco solo: si vede e si passa come se fosse un muretto
      k.block(-0.24, 0.24, 0, H, -0.54, 0.54, [0.4, 0.32, 0.24], { solid: true });
      for (const z of [-0.27, 0.27]) {
        let y = 0;
        while (y < H) {
          const h = Math.min(H - y, 0.16 + k.rnd() * 0.24);
          const c = cols[Math.floor(k.rnd() * cols.length)]!;
          const j = (k.rnd() - 0.5) * 0.06;
          k.box(j, y + h / 2, z, 0.52, h - 0.02, 0.53, c);
          if (h > 0.25) k.box(j, y + h / 2, z, 0.54, 0.05, 0.1, [0.85, 0.78, 0.6]); // nastro
          y += h;
        }
      }
    },
  },
]);
