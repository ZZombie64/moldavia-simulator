import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit, type PartOpts } from '../../kit';

// Chi abita negli appartamenti di notte (npc/residents.ts) e le trappole contro i ladri (items/traps.ts).
// Chi dorme è nel sistema del mobile su cui sta: il letto (testata a -x, larghezza lungo z) o il divano
// (schienale a -x, lunghezza lungo z). In piedi si usa `persona` (nonna, nonno, uomo) con la scopa o
// la bottiglia in mano.

const SKIN: RGB = [0.86, 0.66, 0.55];
const NIGHT: Record<string, RGB> = {
  nonna: [0.75, 0.62, 0.7], // camicia da notte a fiori sbiaditi
  nonno: [0.62, 0.68, 0.78], // pigiama a righe azzurro
  ubriaco: [0.86, 0.84, 0.76], // canottiera
};

type Pt = [number, number, number];
/**
 * Chi dorme si descrive come `persona` in piedi (stesse misure: testa 0,2, busto 0,27×0,4×0,22), con
 * l'origine al bacino: x a destra, y verso la testa, z negativa davanti. Qui lo si sdraia sulla schiena,
 * con la pancia in su: a letto la testa va a -x, sul divano a +z.
 */
function lying(k: Kit, hip: Pt, sofa: boolean) {
  const at = (x: number, y: number, z: number): Pt =>
    sofa ? [hip[0] + x, hip[1] - z, hip[2] + y] : [hip[0] - y, hip[1] - z, hip[2] + x];
  const size = (x: number, y: number, z: number): Pt => (sofa ? [x, z, y] : [y, z, x]);
  return {
    at,
    /** ellissoide; turn: inclinazione sul piano del letto */
    blob(
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number,
      c: RGB,
      o: PartOpts = {},
      turn = 0,
    ) {
      const p = at(x, y, z),
        s = size(rx, ry, rz);
      k.blob(p[0], p[1], p[2], s[0], s[1], s[2], c, {
        ...o,
        rot: turn ? [0, sofa ? -turn : turn, 0] : undefined,
      });
    },
  };
}

/** testa di chi dorme: occhi chiusi, e i bigodini, il berretto da notte coi baffi, la barba sfatta */
function sleepyHead(k: Kit, b: ReturnType<typeof lying>, hz: number, o: PartOpts) {
  const v = k.variant;
  const H = 0.93;
  const put = (
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    c: RGB,
    turn = 0,
  ) => b.blob(x, H + y, hz + z, rx, ry, rz, c, o, turn);
  const LID: RGB = [SKIN[0] * 0.88, SKIN[1] * 0.84, SKIN[2] * 0.82];
  put(0, 0, 0, 0.2, 0.21, 0.2, SKIN);
  for (const s of [-1, 1]) {
    put(s * 0.075, 0.045, -0.165, 0.042, 0.032, 0.026, LID); // palpebre abbassate
    put(s * 0.075, 0.022, -0.18, 0.04, 0.008, 0.016, [0.16, 0.1, 0.08]); // ciglia
    put(s * 0.2, -0.01, 0.02, 0.035, 0.055, 0.03, SKIN); // orecchie
    put(s * 0.12, -0.05, -0.15, 0.04, 0.03, 0.02, [0.9, 0.56, 0.5]); // guance
  }
  if (v === 'nonna') {
    const grey: RGB = [0.72, 0.71, 0.7];
    put(0, 0.06, 0.05, 0.215, 0.19, 0.2, grey);
    // bigodini rosa, tre davanti e uno per lato
    for (const [x, y, z] of [
      [0, 0.21, -0.09],
      [-0.12, 0.18, -0.07],
      [0.12, 0.18, -0.07],
      [-0.19, 0.1, 0.02],
      [0.19, 0.1, 0.02],
    ] as Pt[])
      put(x, y, z, 0.062, 0.042, 0.045, [0.9, 0.45, 0.6]);
    put(0, -0.02, -0.2, 0.045, 0.05, 0.05, SKIN);
    put(0, -0.105, -0.172, 0.05, 0.012, 0.02, [0.6, 0.28, 0.28]);
  } else if (v === 'nonno') {
    const cap: RGB = [0.36, 0.42, 0.62];
    put(0, 0.11, 0.02, 0.212, 0.13, 0.208, cap);
    put(0, 0.05, 0.01, 0.216, 0.035, 0.212, [0.88, 0.87, 0.82]); // risvolto
    put(0.09, 0.24, 0.03, 0.12, 0.08, 0.1, cap, 0.6);
    put(0.2, 0.25, 0.0, 0.05, 0.05, 0.05, [0.92, 0.91, 0.86]); // pon pon
    put(0, -0.02, -0.205, 0.055, 0.055, 0.06, SKIN);
    for (const s of [-1, 1]) put(s * 0.055, -0.075, -0.19, 0.07, 0.03, 0.035, [0.85, 0.85, 0.82]); // baffi
    put(0, -0.125, -0.165, 0.035, 0.032, 0.025, [0.22, 0.08, 0.08]); // bocca aperta: russa
  } else {
    const dark: RGB = [0.24, 0.19, 0.16];
    put(0, 0.07, 0.04, 0.207, 0.17, 0.2, dark);
    put(0, -0.09, -0.04, 0.19, 0.12, 0.165, [0.5, 0.4, 0.34]); // barba sfatta
    put(0, -0.02, -0.205, 0.06, 0.055, 0.062, [0.88, 0.42, 0.38]); // naso rosso
    put(0, -0.115, -0.185, 0.05, 0.04, 0.025, [0.25, 0.08, 0.08]);
    put(0, -0.145, -0.185, 0.045, 0.014, 0.022, [0.75, 0.4, 0.36]);
  }
}

export const ABITANTI = defineAssets([
  {
    id: 'dormiente',
    name: 'Chi dorme (a letto o sul divano; tag su = busto che si tira su)',
    cat: 'persone',
    variants: ['nonna', 'nonno', 'ubriaco'],
    slots: { coperta: [0.45, 0.2, 0.18] },
    // n: 0 a letto, 2 sul divano
    n: 0,
    build(k) {
      const top = NIGHT[k.variant]!;
      const su: PartOpts = { tag: 'su' };
      const belly = k.variant === 'nonna' ? 1.12 : k.variant === 'nonno' ? 1.1 : 1.16;
      const sofa = k.n === 2;
      // il bacino: è anche il perno di "su", il busto che si tira su quando si sveglia
      const hip: Pt = sofa ? [0.1, 0.72, -0.1] : [0.24, 0.8, 0];
      const b = lying(k, hip, sofa);
      k.anchor('su', ...hip);
      k.anchor('petto', ...b.at(0, 0.38, 0));
      k.anchor('testa', ...b.at(0, 0.93, -0.06));
      // busto, collo e testa (un po' sollevata dal cuscino)
      b.blob(0, 0.33, 0, 0.27 * belly, 0.42, 0.21 * belly, top, su);
      b.blob(0, 0.6, -0.01, 0.25, 0.12, 0.15, top, su); // spalle
      b.blob(0, 0.73, -0.03, 0.085, 0.1, 0.085, SKIN, su);
      sleepyHead(k, b, -0.06, su);
      /** braccio piegato con la mano sulla pancia */
      const folded = (s: number, y: number) => {
        b.blob(s * 0.32, 0.4, -0.02, 0.085, 0.25, 0.085, top, su, s * 0.12);
        b.blob(s * 0.24, y, -0.19, 0.15, 0.07, 0.075, top, su, s * 0.15);
        b.blob(s * 0.07, y + 0.03, -0.27, 0.08, 0.055, 0.045, SKIN, su);
      };
      if (!sofa) {
        folded(-1, 0.22);
        folded(1, 0.28);
        if (k.variant === 'nonno')
          for (const x of [-0.15, 0, 0.15])
            b.blob(
              x,
              0.34,
              0,
              0.022,
              0.39 * (1 - Math.abs(x) * 0.7),
              (0.216 - Math.abs(x) * 0.28) * belly,
              [0.5, 0.57, 0.7],
              su,
            ); // righe del pigiama
        else if (k.variant === 'nonna')
          for (const [x, y] of [
            [-0.12, 0.5],
            [0.1, 0.56],
            [0.02, 0.42],
            [-0.18, 0.38],
            [0.18, 0.42],
          ] as const)
            b.blob(
              x,
              y,
              -0.2 * belly + Math.abs(x) * 0.25,
              0.028,
              0.028,
              0.02,
              [0.85, 0.35, 0.45],
              su,
            ); // fiorellini
        // la coperta: una sola, che segue pancia, gambe e punte dei piedi; il risvolto del lenzuolo in cima
        const c = k.c.coperta!;
        const c2: RGB = [c[0] * 0.86, c[1] * 0.86, c[2] * 0.86];
        k.block(0.12, 0.95, 0.56, 0.7, -0.42, 0.42, c);
        k.blob(0.3, 0.74, 0, 0.3, 0.25, 0.4, c);
        for (const s of [-1, 1]) {
          k.blob(0.6, 0.74, s * 0.13, 0.38, 0.16, 0.19, c);
          k.blob(0.86, 0.8, s * 0.12, 0.075, 0.15, 0.1, c);
          k.blob(0.5, 0.7, s * 0.34, 0.42, 0.09, 0.08, c2); // pieghe ai lati
        }
        k.blob(0.6, 0.75, 0, 0.36, 0.14, 0.24, c); // la coperta tesa fra le gambe
        k.blob(0.06, 0.8, 0, 0.08, 0.2, 0.4, C.linen);
        return;
      }
      // sul divano, vestito: una gamba distesa, l'altra giù col piede per terra, un braccio che penzola
      const pants: RGB = [0.25, 0.25, 0.3];
      const sock: RGB = [0.6, 0.58, 0.52];
      k.blob(0.05, 0.56, 0.86, 0.26, 0.11, 0.24, [0.5, 0.42, 0.3]); // cuscino sotto la testa
      b.blob(0, 0.0, 0, 0.25, 0.2, 0.19, pants);
      b.blob(-0.11, -0.33, 0.02, 0.1, 0.34, 0.1, pants);
      b.blob(-0.11, -0.68, -0.05, 0.075, 0.08, 0.14, sock);
      const limb = (p: Pt, q: Pt, r: number, col: RGB, o: PartOpts = {}) => {
        const d: Pt = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        const len = Math.hypot(...d);
        // un cilindro sta lungo y: prima attorno a x, poi attorno a z
        const rz = -Math.asin(d[0] / len),
          rx = Math.atan2(d[2], d[1]);
        k.part('cyl', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, r, len, r, col, {
          ...o,
          rot: [rx, 0, rz],
        });
        k.blob(q[0], q[1], q[2], r * 1.05, r * 1.05, r * 1.05, col, o);
      };
      limb([0.2, 0.7, -0.14], [0.5, 0.56, -0.36], 0.09, pants);
      limb([0.5, 0.56, -0.36], [0.54, 0.16, -0.4], 0.08, pants);
      k.blob(0.6, 0.07, -0.4, 0.14, 0.065, 0.08, sock);
      folded(-1, 0.3);
      limb([0.38, 0.74, 0.42], [0.5, 0.5, 0.34], 0.08, top, su);
      limb([0.5, 0.5, 0.34], [0.53, 0.25, 0.36], 0.06, SKIN, su);
      k.blob(0.53, 0.17, 0.36, 0.06, 0.075, 0.05, SKIN, su);
      b.blob(0.06, 0.4, -0.2 * belly, 0.07, 0.1, 0.05, [0.6, 0.47, 0.26], su); // macchia di vino
      k.cyl(0.66, 0.045, 0.45, 0.04, 0.24, [0.25, 0.45, 0.3], { rot: [Math.PI / 2, 0, 0.5] }); // bottiglia a terra
      k.cyl(0.58, 0.045, 0.6, 0.016, 0.1, [0.25, 0.45, 0.3], { rot: [Math.PI / 2, 0, 0.5] });
    },
  },
  {
    id: 'scopa',
    name: 'Scopa di saggina (in mano: origine all’impugnatura)',
    cat: 'ingresso',
    build(k) {
      k.cyl(0, -0.2, 0, 0.018, 1.2, [0.55, 0.4, 0.22]);
      k.blob(0, -0.88, 0, 0.13, 0.2, 0.05, [0.78, 0.66, 0.36]);
      k.box(0, -0.75, 0, 0.24, 0.03, 0.06, [0.6, 0.2, 0.15]);
    },
  },
  {
    id: 'bottiglia-vuota',
    name: 'Bottiglia vuota (in mano: origine al collo)',
    cat: 'cucina',
    build(k) {
      k.cyl(0, -0.15, 0, 0.04, 0.22, [0.25, 0.45, 0.3]);
      k.cyl(0, 0, 0, 0.016, 0.1, [0.25, 0.45, 0.3]);
    },
  },
  // ---------------- trappole contro i ladri ----------------
  {
    id: 'trappola-bottiglie',
    name: 'Bottiglie vuote dietro la porta (variante: cadute)',
    cat: 'ingresso',
    variants: ['in-piedi', 'cadute'],
    build(k) {
      const glass: RGB[] = [
        [0.25, 0.45, 0.3],
        [0.5, 0.35, 0.15],
        [0.7, 0.75, 0.72],
      ];
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3,
          r = 0.06 + (i % 2) * 0.07;
        const c = glass[i % 3]!;
        if (k.variant === 'cadute') {
          const x = Math.cos(a) * r * 3,
            z = Math.sin(a) * r * 3;
          k.cyl(x, 0.04, z, 0.04, 0.28, c, { rot: [Math.PI / 2, a, 0] });
        } else {
          const x = Math.cos(a) * r,
            z = Math.sin(a) * r;
          k.cyl(x, 0.12, z, 0.04, 0.24, c);
          k.cyl(x, 0.28, z, 0.015, 0.08, c);
        }
      }
    },
  },
  {
    id: 'trappola-barattoli',
    name: 'Filo con i barattoli, da un lato all’altro della porta (lungo z, 1 m)',
    cat: 'ingresso',
    variants: ['teso', 'scattato'],
    build(k) {
      const tin: RGB = [0.7, 0.7, 0.72];
      if (k.variant === 'teso') {
        k.box(0, 0.14, 0, 0.018, 0.018, 1.0, [0.95, 0.92, 0.8]);
        k.box(0, 0.1, 0.12, 0.02, 0.09, 0.07, [0.75, 0.15, 0.12]); // uno straccetto rosso: chi guarda lo vede
      }
      for (let i = 0; i < 4; i++) {
        const z = k.variant === 'teso' ? 0.5 + (i % 2) * 0.06 : 0.3 + i * 0.25;
        const x = k.variant === 'teso' ? (i - 1.5) * 0.07 : (i - 1.5) * 0.3;
        k.cyl(
          x,
          0.07,
          z,
          0.045,
          0.12,
          tin,
          k.variant === 'teso' ? {} : { rot: [Math.PI / 2, i, 0] },
        );
      }
      for (const z of [-0.5, 0.5]) k.box(0, 0.08, z, 0.03, 0.16, 0.03, C.wood); // chiodi nei listelli
    },
  },
  {
    id: 'asse-che-scricchiola',
    name: 'Asse del parquet che scricchiola (un po’ più chiara: chi guarda bene la vede)',
    cat: 'ingresso',
    build(k) {
      k.box(0, 0.026, 0, 0.95, 0.014, 0.2, [0.78, 0.6, 0.36], { layer: 'decal' });
      for (const x of [-0.44, 0.44])
        k.box(x, 0.034, 0, 0.02, 0.012, 0.2, [0.16, 0.1, 0.07], { layer: 'decal' });
      for (const x of [-0.36, 0.36]) k.blob(x, 0.05, 0.04, 0.018, 0.03, 0.018, C.metal); // chiodi alzati
    },
  },
  {
    id: 'trappola-topi',
    name: 'Trappola per topi (variante: scattata)',
    cat: 'cucina',
    variants: ['armata', 'scattata'],
    build(k) {
      k.box(0, 0.01, 0, 0.18, 0.02, 0.08, [0.75, 0.6, 0.38]);
      k.box(0.03, 0.022, 0, 0.04, 0.006, 0.03, [0.9, 0.82, 0.3]); // formaggio
      if (k.variant === 'armata')
        k.box(-0.06, 0.06, 0, 0.012, 0.09, 0.07, C.chrome, { rot: [0, 0, 0.3] });
      else k.box(0.0, 0.025, 0, 0.12, 0.01, 0.07, C.chrome);
    },
  },
  {
    id: 'trappola-vetri',
    name: 'Cocci di bottiglia sparsi per terra (scricchiolano sotto le scarpe)',
    cat: 'ingresso',
    build(k) {
      const glass: RGB[] = [
        [0.4, 0.72, 0.5],
        [0.72, 0.5, 0.22],
        [0.8, 0.88, 0.86],
      ];
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          r = 0.1 + (i / 16) * 0.42;
        k.box(
          Math.cos(a) * r,
          0.035,
          Math.sin(a) * r,
          0.07 + (i % 3) * 0.03,
          0.02,
          0.05,
          glass[i % 3]!,
          {
            rot: [0.25 * ((i % 3) - 1), a * 1.7, 0.3 * ((i % 2) - 0.5)],
          },
        );
      }
      k.cyl(0.05, 0.05, 0.05, 0.04, 0.12, glass[0]!, { rot: [Math.PI / 2, 0.6, 0] }); // il collo
    },
  },
  {
    id: 'trappola-corrente',
    name: 'Filo scoperto nella pozzanghera (variante: bruciato)',
    cat: 'cucina',
    variants: ['attivo', 'bruciato'],
    build(k) {
      k.part('cyl', 0, 0.026, 0, 0.5, 0.008, 0.42, [0.3, 0.42, 0.5]); // acqua
      k.part('cyl', 0.3, 0.027, 0.28, 0.2, 0.008, 0.16, [0.3, 0.42, 0.5]);
      const wire: RGB = k.variant === 'attivo' ? [0.75, 0.16, 0.12] : [0.12, 0.1, 0.1];
      for (let i = 0; i < 6; i++)
        k.box(-0.75 + i * 0.13, 0.045, Math.sin(i * 1.3) * 0.09, 0.15, 0.025, 0.025, wire, {
          rot: [0, Math.cos(i * 1.3) * 0.7, 0],
        });
      k.box(0.06, 0.05, 0.02, 0.09, 0.02, 0.02, C.chrome);
      if (k.variant === 'attivo')
        k.blob(0.12, 0.07, 0.02, 0.035, 0.035, 0.035, [0.7, 0.9, 1], { layer: 'glow' });
      k.box(-0.82, 0.06, 0, 0.1, 0.07, 0.14, [0.85, 0.83, 0.75]); // ciabatta
    },
  },
]);
