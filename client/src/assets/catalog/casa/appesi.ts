import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit } from '../../kit';

// Le cose appese ai muri delle case (world/apartments/furnish.ts le sparge dove il muro è libero), il telefono
// dell'ingresso (items/phones.ts) e i giri di scotch (npc/residents.ts).
// Origine a terra, schiena contro il muro a x = 0, davanti = +x.

const dim = (c: RGB, f: number): RGB => [c[0] * f, c[1] * f, c[2] * f];
const GOLD: RGB = [0.8, 0.62, 0.25];
/** cilindro coricato col piatto verso la stanza */
const FLAT: [number, number, number] = [0, 0, Math.PI / 2];

/** gira tutto quello che c'è già attorno a un chiodo ad altezza y, sul piano del muro */
function tilt(k: Kit, y: number, a: number) {
  const c = Math.cos(a),
    s = Math.sin(a);
  for (const p of k.parts) {
    const [px, py, pz] = p.pos;
    p.pos = [px, y + (py - y) * c - pz * s, (py - y) * s + pz * c];
    p.rot = [a, 0, 0];
  }
}

export const APPESI = defineAssets([
  {
    id: 'quadro',
    name: 'Quadro da mercatino, un po’ storto',
    cat: 'soggiorno',
    variants: ['paesaggio', 'ritratto', 'natura-morta'],
    // fatto in Blender (blender/casa/muri.py): due stampe per variante
    build(k) {
      const r = k.rnd();
      k.model('quadro', `${k.variant}${Math.floor(r * 1000) % 2 ? '-b' : ''}`);
      tilt(k, 1.62, (r - 0.5) * 0.14);
    },
  },
  {
    id: 'foto-famiglia',
    name: 'Foto di famiglia: matrimoni, militare, scuola',
    cat: 'soggiorno',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      // cinque numeri a caso, come quando ogni foto aveva il suo: la casa intorno resta uguale
      const r = Array.from({ length: 5 }, () => k.rnd());
      k.model('foto-famiglia', r[0]! < 0.5 ? 'a' : 'b');
    },
  },
  {
    id: 'mensola-ricordi',
    name: 'Mensola coi ricordi delle vacanze',
    cat: 'soggiorno',
    slots: { legno: C.wood },
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('mensola-ricordi');
    },
  },
  {
    id: 'specchio-parete',
    name: 'Specchio con la cornice a raggi',
    cat: 'ingresso',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('specchio-parete');
    },
  },
  {
    id: 'cucu',
    name: 'Orologio a cucù',
    cat: 'soggiorno',
    slots: { legno: C.darkWood },
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('cucu');
    },
  },
  {
    id: 'piatti-dipinti',
    name: 'Piatti dipinti appesi',
    cat: 'cucina',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('piatti-dipinti');
    },
  },
  {
    id: 'mensola-spezie',
    name: 'Mensola con spezie, tazze e mestolo',
    cat: 'cucina',
    // in Blender (blender/casa/mobili.py). Si fruga: "aperto" ha i vasetti spostati e la scatola blu dei soldi
    // della spesa aperta e vuota (items/drawers.ts)
    slots: { legno: C.lightWood },
    variants: ['chiuso', 'aperto'],
    build: (k) => k.model('mensola-spezie'),
  },
  {
    id: 'icona-parete',
    name: 'Icona col lumino e l’asciugamano ricamato',
    cat: 'camera',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('icona-parete');
      k.light(0.2, 1.65, 0, [1, 0.6, 0.25], 0.35, 1.8);
    },
  },
  {
    id: 'calendario-casa',
    name: 'Calendario coi gattini, fermo a marzo',
    cat: 'cucina',
    // fatto in Blender (blender/casa/muri.py)
    build(k) {
      k.model('calendario-casa');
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
      k.box(0, 0.9, -0.2, 0.16, 0.055, 0.05, t, { rot: [0, 0, 0.06] }); // bocca
      for (const s of [-1, 1])
        k.box(s * 0.13, 0.9, -0.14, 0.1, 0.05, 0.02, t, { rot: [0, s * 0.8, 0] });
    },
  },
  {
    id: 'armadietto-bagno',
    name: 'Armadietto del bagno con lo specchio e gli spazzolini',
    cat: 'bagno',
    // in Blender (blender/casa/mobili.py)
    build: (k) => k.model('armadietto-bagno'),
  },
]);
