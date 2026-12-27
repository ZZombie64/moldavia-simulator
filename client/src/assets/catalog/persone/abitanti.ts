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
  // Le trappole: in Blender (blender/trappole/trappole.py); come scattano è in items/traps.ts
  {
    id: 'trappola-bottiglie',
    name: 'Bottiglie vuote dietro la porta (variante: cadute)',
    cat: 'ingresso',
    variants: ['in-piedi', 'cadute'],
    build: (k) => k.model('trappola-bottiglie'),
  },
  {
    id: 'trappola-barattoli',
    name: 'Filo con i barattoli, da un lato all’altro della porta (lungo z, 1 m)',
    cat: 'ingresso',
    variants: ['teso', 'scattato'],
    build: (k) => k.model('trappola-barattoli'),
  },
  {
    id: 'asse-che-scricchiola',
    name: 'Asse del parquet che scricchiola (imbarcata e schiodata: chi guarda bene la vede)',
    cat: 'ingresso',
    build: (k) => k.model('asse-che-scricchiola'),
  },
  {
    id: 'trappola-topi',
    name: 'Trappola per topi (variante: scattata)',
    cat: 'cucina',
    variants: ['armata', 'scattata'],
    build: (k) => k.model('trappola-topi'),
  },
  {
    id: 'trappola-vetri',
    name: 'Cocci di bottiglia sparsi per terra (scricchiolano sotto le scarpe)',
    cat: 'ingresso',
    build: (k) => k.model('trappola-vetri'),
  },
  {
    id: 'trappola-corrente',
    name: 'Filo scoperto nella pozzanghera (variante: bruciato)',
    cat: 'cucina',
    variants: ['attivo', 'bruciato'],
    build(k) {
      k.model('trappola-corrente');
      if (k.variant === 'attivo')
        k.blob(0.055, 0.045, 0.02, 0.022, 0.022, 0.022, [0.7, 0.9, 1], { layer: 'glow' });
    },
  },
  {
    id: 'trappola-secchio',
    name: 'Secchio d’acqua in bilico sotto l’architrave (varianti: la pozza, caduto, rovesciato in testa)',
    cat: 'ingresso',
    variants: ['teso', 'pozza', 'caduto', 'testa'],
    build: (k) => k.model('trappola-secchio'),
  },
  {
    id: 'trappola-colla',
    name: 'Colla da topi per terra, con una ciabatta rimasta lì (variante: pestata)',
    cat: 'ingresso',
    variants: ['fresca', 'pestata'],
    build: (k) => k.model('trappola-colla'),
  },
  {
    id: 'trappola-biglie',
    name: 'Biglie di vetro sul pavimento (variante: rotolate)',
    cat: 'camera',
    variants: ['sparse', 'rotolate'],
    build: (k) => k.model('trappola-biglie'),
  },
  {
    id: 'trappola-campanello',
    name: 'Zerbino coi contatti e il campanello a pila (variante: staccato)',
    cat: 'ingresso',
    variants: ['attaccato', 'staccato'],
    build: (k) => k.model('trappola-campanello'),
  },
  {
    id: 'trappola-pappagallo',
    name: 'Pappagallo di guardia nella gabbia sul trespolo (variante: coperta con uno straccio)',
    cat: 'soggiorno',
    variants: ['gabbia', 'coperta'],
    // il pezzo `pappagallo` si muove (items/traps.ts)
    build: (k) => k.model('trappola-pappagallo'),
  },
]);
