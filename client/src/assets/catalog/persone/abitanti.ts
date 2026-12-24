import type { RGB } from '../../../render/clay';
import * as THREE from 'three';
import { C, defineAssets, type Part } from '../../kit';

// Chi abita negli appartamenti di notte (npc/residents.ts) e le trappole contro i ladri (items/traps.ts).
// La nonna, il nonno e l'ubriaco sono vestiti per la notte (camicia, pigiama, canottiera) e hanno un modello solo: a
// letto, sul divano, in giro per casa, legati o a terra cambia la posa (assets/gente.ts), non il modello.

/** i colori di chi sta in casa di notte */
const NIGHT: Record<string, Record<string, RGB>> = {
  // camicia da notte a fiori sbiaditi, cuffia
  nonna: {
    pelle: [0.86, 0.66, 0.55],
    maglia: [0.75, 0.62, 0.7],
    capelli: [0.72, 0.71, 0.7],
    fazzoletto: [0.93, 0.91, 0.86],
  },
  // pigiama a righe azzurro, berretto col pon pon
  nonno: {
    pelle: [0.86, 0.66, 0.55],
    maglia: [0.62, 0.68, 0.78],
    capelli: [0.85, 0.84, 0.8],
    berretto: [0.36, 0.42, 0.62],
  },
  // canottiera macchiata di vino
  ubriaco: {
    pelle: [0.86, 0.66, 0.55],
    maglia: [0.86, 0.84, 0.76],
    sotto: [0.25, 0.25, 0.3],
    capelli: [0.24, 0.19, 0.16],
  },
};

/** quanto la coperta sta alta sopra il letto: segue pancia, gambe e punte dei piedi, e ricade ai lati */
function drape(x: number, z: number, half: number) {
  const along = 0.45 - 0.03 * Math.sin(Math.min(1, Math.max(0, (x - 0.3) / 0.5)) * Math.PI); // pancia, gambe, punte
  const foot = Math.min(1, Math.max(0, (0.945 - x) / 0.025)); // oltre i piedi scende dritta
  const side = Math.min(1, Math.max(0, (Math.abs(z) - 0.24) / Math.min(0.34, half - 0.26)));
  const body = along * foot * (1 - side * side * (3 - 2 * side));
  const folds = 0.012 * Math.sin(z * 21 + Math.sin(x * 7) * 1.4) * Math.min(1, side * 2.5);
  return 0.675 + body + folds;
}
/** la coperta tesa sopra chi dorme, col risvolto del lenzuolo in cima (un telo solo, non un mucchio di pezzi) */
function blanket(c: RGB, half: number): Part {
  const NX = 34,
    NZ = 44;
  const pos: number[] = [],
    colors: number[] = [],
    index: number[] = [];
  for (let i = 0; i <= NX; i++)
    for (let j = 0; j <= NZ; j++) {
      const x = 0.02 + (0.935 - 0.02) * (i / NX),
        z = half * (2 * (j / NZ) - 1);
      // il primo giro in alto rimbocca verso il basso, così il bordo ha uno spessore
      pos.push(x, i === 0 ? drape(x, z, half) - 0.05 : drape(x, z, half) + (i < 6 ? 0.012 : 0), z);
      colors.push(...(i < 6 ? C.linen : c));
      if (i < NX && j < NZ) {
        const a = i * (NZ + 1) + j,
          b = a + NZ + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // le stesse proprietà delle altre forme, o StaticBatch non la fonde
  geo.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2),
  );
  geo.setIndex(index);
  geo.computeVertexNormals();
  return {
    shape: 'box',
    pos: [0, 0, 0],
    size: [1, 1, 1],
    color: c,
    geo,
    colors: new Float32Array(colors),
    layer: 'clay',
    solid: false,
  };
}

export const ABITANTI = defineAssets([
  {
    id: 'abitante',
    name: 'Chi sta in casa di notte: nonna in camicia, nonno in pigiama, ubriaco in canottiera',
    cat: 'persone',
    front: '-z',
    variants: ['nonna', 'nonno', 'ubriaco'],
    n: -1,
    build(k) {
      for (const [slot, c] of Object.entries(NIGHT[k.variant]!)) k.c[slot] ??= c;
      k.model('abitante');
    },
  },
  {
    id: 'coperta',
    name: 'La coperta addosso a chi dorme a letto (nel sistema del letto), o le cose attorno al divano',
    cat: 'camera',
    // stretta: un posto solo, per i letti singoli e per chi dorme in due
    variants: ['letto', 'stretta', 'divano'],
    slots: { coperta: [0.45, 0.2, 0.18] },
    build(k) {
      if (k.variant === 'divano') {
        k.blob(0.05, 0.56, 0.86, 0.26, 0.11, 0.24, [0.5, 0.42, 0.3]); // cuscino sotto la testa
        k.cyl(0.66, 0.045, 0.45, 0.04, 0.24, [0.25, 0.45, 0.3], { rot: [Math.PI / 2, 0, 0.5] }); // bottiglia a terra
        k.cyl(0.58, 0.045, 0.6, 0.016, 0.1, [0.25, 0.45, 0.3], { rot: [Math.PI / 2, 0, 0.5] });
        return;
      }
      k.parts.push(blanket(k.c.coperta!, k.variant === 'stretta' ? 0.5 : 1.06));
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
    id: 'borsa-spesa',
    name: 'Borsa della spesa a rete, con dentro pane e mele (in mano: origine ai manici)',
    cat: 'persone',
    build(k) {
      const net = k.pick<RGB>([
        [0.62, 0.2, 0.16],
        [0.2, 0.34, 0.5],
        [0.66, 0.58, 0.36],
      ]);
      for (const s of [-1, 1])
        k.cyl(0, -0.07, s * 0.045, 0.008, 0.16, net, { rot: [s * 0.45, 0, 0] });
      k.blob(0, -0.25, 0, 0.07, 0.13, 0.12, net);
      k.cyl(0.01, -0.15, 0.03, 0.035, 0.26, [0.78, 0.55, 0.28], { rot: [0.35, 0, 0] });
      k.blob(0.02, -0.16, -0.06, 0.04, 0.04, 0.04, [0.7, 0.16, 0.12]);
    },
  },
  {
    id: 'bicchiere-vino',
    name: 'Bicchiere di vino rosso (in mano: origine alla presa)',
    cat: 'persone',
    build(k) {
      k.cyl(0, 0.0, 0, 0.034, 0.1, [0.8, 0.84, 0.84]);
      k.cyl(0, 0.045, 0, 0.03, 0.022, [0.4, 0.05, 0.1]);
    },
  },
  {
    id: 'canna-da-pesca',
    name: 'Canna da pesca con la lenza in acqua (in mano: origine all’impugnatura, la punta verso −y e −z)',
    cat: 'persone',
    build(k) {
      const a = -Math.atan2(1.4, 2.3);
      k.cyl(0, 0.12, 0.07, 0.018, 0.34, [0.5, 0.36, 0.2], { rot: [-a, 0, 0] });
      k.cyl(0, -1.15, -0.7, 0.009, 2.7, [0.72, 0.6, 0.34], { rot: [-a, 0, 0] });
      k.cyl(0, -2.3, 0.4, 0.004, 3.6, [0.85, 0.85, 0.8], { rot: [Math.PI / 2, 0, 0] });
      k.blob(0, -2.3, 2.2, 0.04, 0.04, 0.05, [0.8, 0.16, 0.1]);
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
