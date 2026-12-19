import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit } from '../../kit';

// L'ufficio NAVI a Navi (world/navi/ufficio.ts; Davide, 19 dicembre): la sede di una squadra di videogiocatori,
// tre piani di scrivanie coi computer del 1996 (monitor a tubo, torri beige), la sala break, gli uffici. Sporco e in
// disordine. Il logo e i manifesti sono nostri: niente marchi, colori o caratteri di squadre o giochi veri.

const GLOW = { layer: 'glow' as const };

const NAVY: RGB = [0.07, 0.11, 0.2];
const ORANGE: RGB = [0.95, 0.45, 0.1];
const PLASTIC: RGB = [0.12, 0.12, 0.13];
const BEIGE: RGB = [0.78, 0.74, 0.64];
const PAPER: RGB = [0.9, 0.89, 0.84];
const CAN: RGB[] = [
  [0.15, 0.7, 0.25],
  [0.85, 0.15, 0.15],
  [0.2, 0.3, 0.85],
  [0.9, 0.8, 0.2],
  [0.75, 0.75, 0.78],
];

/** le lettere dell'insegna, cinque righe (la N larga quattro) */
const FONT: Record<string, string[]> = {
  N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
  A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'],
  V: ['X.X', 'X.X', 'X.X', 'X.X', '.X.'],
  I: ['XXX', '.X.', '.X.', '.X.', 'XXX'],
};

/** una lattina in piedi o coricata */
function can(k: Kit, x: number, y: number, z: number, down = false) {
  const c = CAN[Math.floor(k.rnd() * CAN.length)]!;
  if (down) k.cyl(x, y + 0.033, z, 0.033, 0.12, c, { rot: [Math.PI / 2, 0, k.rnd() * 3] });
  else k.post(x, y, z, 0.033, 0.12, c);
}

/** gli impiegati: pelle olivastra, capelli neri, vestiti da ufficio */
const STAFF_SKIN: RGB[] = [
  [0.55, 0.36, 0.24],
  [0.5, 0.32, 0.21],
  [0.6, 0.41, 0.28],
];
const STAFF_SHIRT: RGB[] = [
  [0.62, 0.75, 0.88],
  [0.88, 0.88, 0.84],
  [0.45, 0.47, 0.5],
  [0.15, 0.2, 0.38],
  [0.25, 0.45, 0.3],
  [0.55, 0.2, 0.25],
  [0.95, 0.9, 0.75],
];
const STAFF_TROUSERS: RGB[] = [
  [0.12, 0.12, 0.14],
  [0.22, 0.28, 0.45],
  [0.35, 0.3, 0.24],
  [0.3, 0.31, 0.33],
];
const HAIR_BLACK: RGB = [0.05, 0.045, 0.045];
/** la testa della persona in piedi (persone.ts, HEAD) e l'anca */
const HEAD_Y = 1.477,
  HEAD_R = 0.25,
  HIP_Y = 0.62;

export const UFFICIO = defineAssets([
  {
    // l'impiegato seduto alla postazione, con le cuffie e il microfono: la persona del quartiere (uomo) coi colori
    // suoi, i baffi in tanti, la cuffia sopra la testa. Guarda −z come le persone; n = altezza del sedile
    id: 'impiegato-navi',
    name: "Impiegato dell'ufficio NAVI, seduto con le cuffie",
    cat: 'persone',
    front: '-z',
    n: 0.5,
    build(k) {
      const seat = k.n || 0.5;
      k.include('persona', 0, 0, 0, 0, {
        variant: 'uomo',
        n: seat,
        colors: {
          pelle: k.pick(STAFF_SKIN),
          capelli: HAIR_BLACK,
          maglia: k.pick(STAFF_SHIRT),
          sotto: k.pick(STAFF_TROUSERS),
        },
      });
      const y = HEAD_Y + seat + 0.08 - HIP_Y;
      // i baffi neri, sotto il naso
      if (k.rnd() < 0.75)
        for (const s of [-1, 1])
          k.blob(s * 0.045, y - 0.075, -0.232, 0.055, 0.022, 0.02, HAIR_BLACK);
      // la cuffia: l'archetto sopra la testa, i due padiglioni, il microfono davanti alla bocca
      const r = HEAD_R + 0.03;
      k.box(0, y + r, 0, 0.18, 0.03, 0.05, PLASTIC);
      for (const s of [-1, 1]) {
        k.box(s * (r - 0.04), y + r - 0.08, 0, 0.03, 0.16, 0.05, PLASTIC, {
          rot: [0, 0, s * 0.55],
        });
        k.box(s * r, y + 0.08, 0, 0.03, 0.18, 0.04, PLASTIC);
        k.cyl(s * (r + 0.01), y - 0.02, 0, 0.075, 0.05, C.chrome, { rot: [0, 0, Math.PI / 2] });
        k.cyl(s * (r + 0.035), y - 0.02, 0, 0.06, 0.02, PLASTIC, { rot: [0, 0, Math.PI / 2] });
      }
      k.box(-0.2, y - 0.08, -0.13, 0.015, 0.015, 0.24, PLASTIC, { rot: [0.35, 0.55, 0] });
      k.blob(-0.1, y - 0.11, -0.24, 0.022, 0.018, 0.018, PLASTIC);
    },
  },
  {
    // l'insegna sulla facciata: la tabella blu scuro col bordo arancio, a sinistra l'ancora (Navi è la città del
    // porto), a destra NAVI a lettere chiare accese. Guarda +x, larga lungo z; origine al centro del bordo basso,
    // sul muro
    id: 'insegna-ufficio-navi',
    name: "Insegna dell'ufficio NAVI: l'ancora e le lettere accese",
    cat: 'strada',
    build(k) {
      const px = 0.3;
      const word = 'NAVI';
      const starts: number[] = [];
      let cols = 0;
      for (const ch of word) {
        starts.push(cols);
        cols += FONT[ch]![0]!.length + 1;
      }
      cols -= 1;
      const textW = cols * px;
      const emblem = 2.2;
      const w = emblem + textW + 1.4;
      const h = 2.4;
      k.block(0, 0.12, 0, h, -w / 2 - 0.1, w / 2 + 0.1, ORANGE);
      k.block(0.02, 0.16, 0.1, h - 0.1, -w / 2, w / 2, NAVY);
      // l'ancora, nel cerchio, a sinistra di chi guarda (+z)
      const ez = w / 2 - 0.3 - emblem / 2,
        ey = h / 2;
      k.torus(0.17, ey, ez, 0.95, ORANGE, { rot: [0, Math.PI / 2, 0] });
      k.box(0.19, ey + 0.05, ez, 0.04, 1.1, 0.14, C.white, GLOW);
      k.box(0.19, ey + 0.42, ez, 0.04, 0.12, 0.7, C.white, GLOW);
      k.torus(0.19, ey + 0.66, ez, 0.12, C.white, { ...GLOW, rot: [0, Math.PI / 2, 0] });
      for (const s of [-1, 1])
        k.box(0.19, ey - 0.4, ez + s * 0.28, 0.04, 0.12, 0.62, C.white, {
          ...GLOW,
          rot: [s * 0.6, 0, 0],
        });
      // le lettere: si leggono da +x, la prima verso +z
      const z0 = ez - emblem / 2 - 0.4;
      [...word].forEach((ch, i) =>
        FONT[ch]!.forEach((row, r) =>
          [...row].forEach((cell, c) => {
            if (cell !== 'X') return;
            const z = z0 - px * (starts[i]! + c) - px / 2;
            k.box(0.19, ey + 2 * px - r * px, z, 0.05, px * 1.02, px * 1.02, [0.95, 0.97, 1], GLOW);
          }),
        ),
      );
      k.light(0.8, ey, 0, [0.6, 0.7, 1], 0.8, 6);
    },
  },
  {
    // il computer del 1996: la torre beige ingiallita, il cassetto del dischetto, il lettore di CD, il tasto turbo
    // con la lucina verde. Davanti +x; origine a terra (o sul piano) al centro
    id: 'pc-anni90',
    name: 'Computer degli anni 90: torre beige col dischetto e il CD',
    cat: 'soggiorno',
    build(k) {
      const beige: RGB = k.pick([BEIGE, [0.74, 0.7, 0.58], [0.8, 0.77, 0.68]]);
      k.block(-0.4, 0.02, 0, 0.42, -0.09, 0.09, beige, { solid: true });
      k.block(0.02, 0.03, 0.02, 0.4, -0.09, 0.09, [0.68, 0.64, 0.54]);
      // il lettore di CD, il cassetto da 5¼ vuoto, il dischetto da 3½
      k.block(0.03, 0.035, 0.33, 0.37, -0.075, 0.075, [0.6, 0.57, 0.5]);
      k.block(0.03, 0.035, 0.27, 0.31, -0.075, 0.075, [0.62, 0.59, 0.52]);
      k.block(0.03, 0.036, 0.215, 0.235, -0.05, 0.05, [0.2, 0.2, 0.2]);
      // accensione, turbo, le spie
      k.block(0.03, 0.04, 0.08, 0.12, -0.03, 0.01, [0.6, 0.57, 0.5]);
      k.box(0.034, 0.15, 0.05, 0.004, 0.01, 0.01, [0.2, 1, 0.3], GLOW);
      k.box(0.034, 0.15, 0.03, 0.004, 0.01, 0.01, [1, 0.3, 0.1], GLOW);
      // le prese d'aria
      for (let y = 0.05; y < 0.2; y += 0.025)
        k.block(0.031, 0.034, y, y + 0.008, 0.02, 0.07, [0.6, 0.57, 0.5]);
    },
  },
  {
    // la postazione del 1996: scrivania di laminato grigio, il monitor a tubo beige col desktop acceso, tastiera
    // beige, il mouse a pallina col filo, la torre accanto, posacenere, tazza, foglietti gialli attaccati al monitor.
    // Chi siede sta a +x e guarda −x; origine a terra al centro del bordo di chi siede
    id: 'postazione-computer',
    name: 'Postazione degli anni 90: monitor a tubo, tastiera beige, la torre accanto',
    cat: 'soggiorno',
    build(k) {
      const top = 0.74;
      const lam: RGB = [0.66, 0.65, 0.6];
      k.block(-0.8, 0, top - 0.035, top, -0.8, 0.8, lam, { solid: true });
      k.block(-0.8, 0.0, top - 0.04, top - 0.035, -0.8, 0.8, C.darkWood);
      for (const z of [-0.77, 0.77])
        k.block(-0.78, -0.02, 0, top - 0.04, z - 0.02, z + 0.02, [0.3, 0.3, 0.3]);
      k.block(-0.79, -0.77, 0.2, top - 0.04, -0.75, 0.75, [0.55, 0.54, 0.5]);
      // il monitor a tubo, con la pancia dietro
      const beige: RGB = k.pick([BEIGE, [0.74, 0.7, 0.58]]);
      const mz = (k.rnd() - 0.5) * 0.3;
      k.block(-0.45, -0.3, top, top + 0.06, mz - 0.13, mz + 0.13, beige);
      k.block(-0.5, -0.12, top + 0.06, top + 0.43, mz - 0.2, mz + 0.2, beige);
      k.block(-0.72, -0.5, top + 0.1, top + 0.38, mz - 0.14, mz + 0.14, beige);
      const screen = k.pick(SCREENS);
      k.block(-0.12, -0.115, top + 0.11, top + 0.38, mz - 0.16, mz + 0.16, screen, GLOW);
      if (screen === SCREENS[1]) {
        // il prompt: righe chiare su nero
        for (let i = 0; i < 5; i++)
          k.box(
            -0.113,
            top + 0.35 - i * 0.04,
            mz + 0.14 - (0.06 + k.rnd() * 0.12) / 2 - 0.02,
            0.002,
            0.012,
            0.06 + k.rnd() * 0.12,
            [0.7, 0.7, 0.7],
            GLOW,
          );
      } else {
        // le icone del desktop sulla sinistra e la barra in fondo
        for (let i = 0; i < 4; i++)
          k.box(
            -0.113,
            top + 0.34 - i * 0.055,
            mz + 0.12,
            0.002,
            0.025,
            0.025,
            [0.9, 0.9, 0.85],
            GLOW,
          );
        k.box(-0.113, top + 0.125, mz, 0.002, 0.02, 0.31, [0.72, 0.72, 0.7], GLOW);
      }
      // i foglietti gialli sul bordo del monitor
      for (let i = 0; i < Math.floor(k.rnd() * 3); i++)
        k.box(-0.115, top + 0.4 - i * 0.07, mz - 0.19, 0.003, 0.06, 0.06, [0.95, 0.88, 0.35], {
          layer: 'decal',
          rot: [0.2 * i, 0, 0],
        });
      // la tastiera beige, il tappetino blu, il mouse a pallina col filo
      k.block(-0.3, -0.12, top, top + 0.03, mz - 0.24, mz + 0.22, beige);
      k.block(-0.28, -0.14, top + 0.03, top + 0.034, mz - 0.22, mz + 0.2, [0.62, 0.6, 0.53]);
      const pz = mz + 0.36;
      k.block(-0.32, -0.1, top, top + 0.004, pz - 0.11, pz + 0.11, [0.15, 0.2, 0.45]);
      k.blob(-0.2, top + 0.02, pz, 0.055, 0.02, 0.035, [0.82, 0.8, 0.74]);
      k.box(-0.33, top + 0.005, pz, 0.24, 0.006, 0.006, [0.6, 0.58, 0.52]);
      // la torre accanto, sul piano
      k.include('pc-anni90', -0.3, top, mz < 0 ? 0.62 : -0.62, 0);
      // posacenere coi mozziconi, la tazza, qualche lattina, fogli
      const ax = -0.55,
        az = mz < 0 ? -0.55 : 0.5;
      k.post(ax, top, az, 0.06, 0.025, [0.5, 0.55, 0.58]);
      for (let i = 0; i < 3; i++)
        k.cyl(
          ax + (k.rnd() - 0.5) * 0.06,
          top + 0.03,
          az + (k.rnd() - 0.5) * 0.06,
          0.006,
          0.04,
          C.white,
          { rot: [Math.PI / 2, k.rnd() * 3, 0] },
        );
      k.post(-0.12, top, az, 0.04, 0.09, k.pick([C.white, ORANGE, NAVY]));
      if (k.rnd() < 0.5) can(k, -0.6, top, -az * 0.4, true);
      for (let i = 0; i < 1 + Math.floor(k.rnd() * 3); i++)
        k.box(
          -0.62 + k.rnd() * 0.2,
          top + 0.004 + i * 0.004,
          (k.rnd() - 0.5) * 1.2,
          0.3,
          0.004,
          0.21,
          PAPER,
          { rot: [0, k.rnd() * 3, 0] },
        );
      k.collider(-0.4, 0.5, 0, 0.8, 1, 1.6);
    },
  },
  {
    // la sedia da ufficio del 1996: stoffa blu o grigia, schienale medio tondo, braccioli neri, cinque razze con le
    // rotelle. Guarda +x (chi siede guarda +x); origine a terra al centro
    id: 'sedia-ufficio',
    name: 'Sedia da ufficio di stoffa con le rotelle',
    cat: 'soggiorno',
    slots: { stoffa: [0.2, 0.25, 0.4] },
    build(k) {
      const s = k.c.stoffa!;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        k.box(Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, 0.3, 0.03, 0.04, PLASTIC, {
          rot: [0, -a, 0],
        });
        k.blob(Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29, 0.03, 0.03, 0.025, PLASTIC);
      }
      k.post(0, 0.06, 0, 0.025, 0.38, PLASTIC);
      k.block(-0.23, 0.23, 0.44, 0.47, -0.23, 0.23, PLASTIC);
      k.block(-0.24, 0.24, 0.47, 0.54, -0.24, 0.24, s, { solid: true });
      k.block(-0.27, -0.24, 0.47, 0.62, -0.03, 0.03, PLASTIC);
      k.block(-0.32, -0.24, 0.62, 1.05, -0.22, 0.22, s, { rot: [0, 0, 0.1] });
      for (const z of [-0.26, 0.26]) {
        k.block(-0.15, -0.13, 0.5, 0.7, z - 0.015, z + 0.015, PLASTIC);
        k.block(-0.18, 0.12, 0.7, 0.73, z - 0.03, z + 0.03, PLASTIC);
      }
    },
  },
  {
    // manifesto attaccato al muro con lo scotch, ispirato agli sparatutto tattici (tutto inventato da noi). Guarda
    // +x, origine al centro del manifesto sul muro
    id: 'manifesto-tattico',
    name: 'Manifesto da sparatutto tattico (mirino, bomba, squadra, pianta, classifica)',
    cat: 'soggiorno',
    variants: ['mirino', 'bomba', 'squadra', 'pianta', 'classifica'],
    build(k) {
      const w = 0.6,
        h = 0.85,
        d = 0.004;
      const bg: Record<string, RGB> = {
        mirino: [0.12, 0.12, 0.14],
        bomba: [0.55, 0.42, 0.22],
        squadra: [0.2, 0.25, 0.3],
        pianta: [0.82, 0.72, 0.5],
        classifica: [0.1, 0.1, 0.18],
      };
      const v = k.variant || 'mirino';
      k.box(0.002, 0, 0, d, h, w, bg[v]!, { layer: 'decal' });
      const x = 0.006;
      const on = (y: number, z: number, sy: number, sz: number, c: RGB) =>
        k.box(x, y, z, 0.002, sy, sz, c, { layer: 'decal' });
      if (v === 'mirino') {
        const red: RGB = [0.85, 0.15, 0.12];
        k.torus(x, 0.05, 0, 0.17, red, { rot: [0, Math.PI / 2, 0] });
        on(0.05, 0.11, 0.02, 0.1, red);
        on(0.05, -0.11, 0.02, 0.1, red);
        on(0.16, 0, 0.1, 0.02, red);
        on(-0.06, 0, 0.1, 0.02, red);
        on(-0.3, 0, 0.06, 0.4, [0.9, 0.9, 0.85]);
      } else if (v === 'bomba') {
        // il pacco con l'orologio e i fili, il conto alla rovescia
        on(-0.05, 0, 0.3, 0.38, [0.3, 0.28, 0.2]);
        on(0.02, 0, 0.09, 0.2, [0.05, 0.05, 0.05]);
        on(0.02, 0, 0.05, 0.15, [0.9, 0.15, 0.1]);
        for (const [z, c] of [
          [-0.12, [0.9, 0.2, 0.1]],
          [0.12, [0.2, 0.4, 0.9]],
        ] as const)
          on(-0.12, z, 0.16, 0.015, c as RGB);
        on(0.3, 0, 0.08, 0.46, [0.95, 0.85, 0.2]);
      } else if (v === 'squadra') {
        // cinque sagome col casco e il fucile, contro il tramonto
        on(0.25, 0, 0.3, w - 0.04, [0.85, 0.45, 0.2]);
        for (let i = 0; i < 5; i++) {
          const z = -0.22 + i * 0.11,
            s = i === 2 ? 1.15 : 1;
          on(-0.05 * s, z, 0.34 * s, 0.07, [0.04, 0.04, 0.05]);
          on(0.16 * s, z, 0.07, 0.06, [0.04, 0.04, 0.05]);
          on(0.02, z + 0.04, 0.02, 0.1, [0.04, 0.04, 0.05]);
        }
        on(-0.34, 0, 0.06, 0.4, [0.9, 0.9, 0.85]);
      } else if (v === 'pianta') {
        // la pianta di un posto con le due zone segnate, A e B (quadrati rossi)
        const wall: RGB = [0.35, 0.28, 0.2];
        on(0.2, 0, 0.02, 0.5, wall);
        on(-0.25, 0, 0.02, 0.5, wall);
        on(0, 0.08, 0.4, 0.02, wall);
        on(-0.05, -0.12, 0.3, 0.02, wall);
        on(0.28, 0.16, 0.08, 0.08, [0.8, 0.15, 0.12]);
        on(-0.32, -0.18, 0.08, 0.08, [0.8, 0.15, 0.12]);
        for (let i = 0; i < 4; i++)
          on(-0.1 + i * 0.07, 0.15 - i * 0.07, 0.02, 0.04, [0.15, 0.3, 0.8]);
      } else {
        // la classifica del torneo: righe, la prima d'oro
        for (let i = 0; i < 7; i++)
          on(0.3 - i * 0.1, 0, 0.06, 0.48, i === 0 ? [0.9, 0.72, 0.2] : [0.3, 0.32, 0.45]);
      }
      // lo scotch agli angoli
      for (const y of [-1, 1])
        for (const z of [-1, 1])
          k.box(0.007, (y * h) / 2, (z * w) / 2, 0.002, 0.05, 0.08, [0.85, 0.8, 0.6], {
            layer: 'decal',
            rot: [y * z * 0.6, 0, 0],
          });
    },
  },
  {
    // la scrivania dell'amministrazione: legno chiaro, il monitor beige col tubo, pile di fogli, il telefono, i
    // raccoglitori, la tazza. Chi siede sta a +x; origine a terra al centro del bordo di chi siede
    id: 'scrivania-ufficio',
    name: "Scrivania dell'ufficio col monitor a tubo, fogli e telefono",
    cat: 'soggiorno',
    build(k) {
      const top = 0.75;
      k.block(-0.8, 0, top - 0.04, top, -0.7, 0.7, C.lightWood, { solid: true });
      k.block(-0.78, -0.02, 0, top - 0.04, 0.25, 0.68, C.lightWood, { solid: true });
      for (const y of [0.15, 0.37, 0.58])
        k.block(-0.02, 0.0, y - 0.08, y + 0.08, 0.27, 0.66, C.wood);
      k.block(-0.78, -0.72, 0, top - 0.04, -0.68, -0.62, C.lightWood);
      // il monitor col tubo e la tastiera beige
      k.block(-0.75, -0.35, top, top + 0.38, -0.42, -0.02, BEIGE);
      k.block(-0.351, -0.34, top + 0.06, top + 0.33, -0.39, -0.05, [0.2, 0.35, 0.45], GLOW);
      k.block(-0.3, -0.14, top, top + 0.03, -0.4, 0.05, BEIGE);
      // fogli in pile storte, raccoglitori, telefono, tazza
      for (let i = 0; i < 3; i++) {
        const n = 2 + Math.floor(k.rnd() * 6);
        k.box(
          -0.55 + k.rnd() * 0.2,
          top + n * 0.008,
          0.25 + i * 0.13,
          0.3,
          n * 0.016,
          0.22,
          PAPER,
          {
            rot: [0, k.rnd() - 0.5, 0],
          },
        );
      }
      for (let i = 0; i < 3; i++)
        k.block(-0.78, -0.72, top, top + 0.3, 0.45 + i * 0.07, 0.51 + i * 0.07, k.pick(BINDERS));
      k.block(-0.25, -0.08, top, top + 0.07, 0.4, 0.6, [0.6, 0.15, 0.12]);
      k.post(-0.12, top, -0.55, 0.04, 0.09, C.white);
      if (k.rnd() < 0.6)
        k.box(-0.3, top + 0.002, 0.15, 0.25, 0.004, 0.32, PAPER, { rot: [0, 0.7, 0] });
    },
  },
  {
    // lo schedario di metallo grigio a quattro cassetti, un cassetto mezzo aperto, fogli che spuntano. Davanti +x,
    // origine a terra
    id: 'schedario',
    name: 'Schedario di metallo a quattro cassetti',
    cat: 'soggiorno',
    build(k) {
      const grey: RGB = [0.5, 0.52, 0.5];
      k.block(-0.6, 0, 0, 1.32, -0.23, 0.23, grey, { solid: true });
      const open = Math.floor(k.rnd() * 4);
      for (let i = 0; i < 4; i++) {
        const y = 0.06 + i * 0.32;
        const out = i === open ? 0.25 : 0;
        k.block(out - 0.02, out + 0.01, y, y + 0.28, -0.21, 0.21, grey);
        k.block(out + 0.01, out + 0.03, y + 0.2, y + 0.22, -0.06, 0.06, C.chrome);
        if (out) k.block(-0.3, out, y + 0.2, y + 0.34, -0.19, 0.19, PAPER);
      }
    },
  },
  {
    // il distributore di bibite e merendine: il frontale acceso, le file di lattine dietro il vetro. Davanti +x,
    // origine a terra
    id: 'distributore-bibite',
    name: 'Distributore di bibite col frontale acceso',
    cat: 'cucina',
    build(k) {
      k.block(-0.8, 0, 0, 1.85, -0.45, 0.45, [0.6, 0.1, 0.12], { solid: true });
      k.block(0, 0.01, 0.5, 1.75, -0.4, 0.15, [0.85, 0.9, 1], GLOW);
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 4; c++)
          k.post(0.015, 0.6 + r * 0.23, -0.34 + c * 0.13, 0.03, 0.11, CAN[(r + c) % CAN.length]!);
      k.block(0, 0.02, 0.9, 1.4, 0.22, 0.4, [0.15, 0.15, 0.16]);
      k.block(0, 0.02, 0.15, 0.35, -0.3, 0.1, [0.05, 0.05, 0.05]);
      k.light(0.5, 1.2, -0.1, [0.85, 0.9, 1], 0.5, 3);
    },
  },
  {
    // il bancone della sala break: mobile basso col lavello pieno di tazze, la macchinetta del caffè, il
    // microonde, il bollitore. Davanti +x, largo 2,4 lungo z; origine a terra al centro, contro il muro
    id: 'bancone-break',
    name: 'Bancone della sala break: lavello, macchinetta del caffè, microonde',
    cat: 'cucina',
    build(k) {
      const top = 0.9;
      k.block(-0.6, 0, 0, top, -1.2, 1.2, C.white, { solid: true });
      k.block(-0.62, 0.02, top, top + 0.04, -1.22, 1.22, [0.35, 0.33, 0.3]);
      for (let i = 0; i < 4; i++)
        k.block(0, 0.01, 0.1, top - 0.08, -1.15 + i * 0.6, -0.6 + i * 0.6, BEIGE);
      // lavello con le tazze sporche
      k.block(-0.5, -0.1, top + 0.03, top + 0.045, -1.0, -0.5, C.chrome);
      for (let i = 0; i < 4; i++)
        k.post(
          -0.4 + k.rnd() * 0.2,
          top + 0.04,
          -0.9 + k.rnd() * 0.3,
          0.04,
          0.09,
          k.pick([C.white, ORANGE, NAVY]),
        );
      // la macchinetta del caffè con la spia
      k.block(-0.55, -0.25, top + 0.04, top + 0.45, -0.2, 0.1, PLASTIC);
      k.box(-0.24, top + 0.38, -0.05, 0.01, 0.03, 0.03, [1, 0.2, 0.1], GLOW);
      k.post(-0.35, top + 0.06, -0.05, 0.07, 0.12, C.glass);
      // il microonde
      k.block(-0.58, -0.18, top + 0.04, top + 0.32, 0.4, 0.95, C.white);
      k.block(-0.18, -0.17, top + 0.08, top + 0.28, 0.45, 0.8, C.glass);
      // cartoni del latte e zucchero
      k.block(-0.3, -0.22, top + 0.04, top + 0.24, 0.2, 0.28, PAPER);
      if (k.rnd() < 0.7) can(k, -0.1, top + 0.04, 1.05);
    },
  },
  {
    // i cartoni della pizza: in pila storta o uno aperto con gli avanzi. Origine a terra al centro
    id: 'cartoni-pizza',
    name: 'Cartoni della pizza (pila, aperto)',
    cat: 'cucina',
    variants: ['pila', 'aperto'],
    build(k) {
      const card: RGB = [0.75, 0.62, 0.42];
      if (k.variant === 'aperto') {
        k.block(-0.2, 0.2, 0, 0.04, -0.2, 0.2, card);
        k.box(-0.21, 0.2, 0, 0.01, 0.4, 0.4, card, { rot: [0, 0, 0.3] });
        k.post(0, 0.04, 0, 0.17, 0.01, [0.85, 0.6, 0.3]);
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + 0.4;
          k.post(Math.cos(a) * 0.09, 0.05, Math.sin(a) * 0.09, 0.025, 0.01, [0.75, 0.15, 0.1]);
        }
      } else {
        const n = 3 + Math.floor(k.rnd() * 5);
        for (let i = 0; i < n; i++)
          k.box(k.rnd() * 0.04, 0.02 + i * 0.045, k.rnd() * 0.04, 0.4, 0.04, 0.4, card, {
            rot: [0, (k.rnd() - 0.5) * 0.4, 0],
          });
      }
    },
  },
  {
    // la roba per terra: lattine schiacciate, fogli, un sacchetto. n = raggio in metri; origine a terra al centro
    id: 'lattine-sparse',
    name: 'Lattine e cartacce sparse per terra',
    cat: 'cucina',
    n: 0.8,
    build(k) {
      const r = k.n || 0.8;
      const n = 4 + Math.floor(k.rnd() * 5);
      for (let i = 0; i < n; i++) {
        const a = k.rnd() * Math.PI * 2,
          d = Math.sqrt(k.rnd()) * r;
        if (k.rnd() < 0.6) can(k, Math.cos(a) * d, 0, Math.sin(a) * d, true);
        else
          k.box(Math.cos(a) * d, 0.003, Math.sin(a) * d, 0.21, 0.005, 0.3, PAPER, {
            rot: [0, k.rnd() * 3, 0],
          });
      }
      if (k.rnd() < 0.5) k.blob(0, 0.06, 0, 0.12, 0.07, 0.1, [0.85, 0.85, 0.8]);
    },
  },
  {
    // il groviglio di cavi e prese multiple per terra fra le postazioni. Lungo lungo z (n metri); origine a terra
    id: 'groviglio-cavi',
    name: 'Groviglio di cavi e ciabatte per terra',
    cat: 'soggiorno',
    n: 2,
    build(k) {
      const L = k.n || 2;
      for (let i = 0; i < 5; i++) {
        let z = -L / 2,
          x = (k.rnd() - 0.5) * 0.3;
        const c = k.pick([PLASTIC, C.white, [0.2, 0.2, 0.5] as RGB]);
        while (z < L / 2) {
          const step = 0.3 + k.rnd() * 0.3;
          const nx = x + (k.rnd() - 0.5) * 0.25;
          const len = Math.hypot(step, nx - x);
          k.cyl((x + nx) / 2, 0.008, z + step / 2, 0.008, len, c, {
            rot: [Math.PI / 2, 0, Math.atan2(nx - x, step)],
          });
          x = nx;
          z += step;
        }
      }
      for (let i = 0; i < 2; i++) {
        const z = (k.rnd() - 0.5) * L;
        k.block(-0.05, 0.05, 0, 0.04, z - 0.18, z + 0.18, C.white);
        k.box(0, 0.042, z - 0.2, 0.012, 0.012, 0.012, [1, 0.2, 0.1], GLOW);
      }
    },
  },
  {
    // l'armadio dei server: nero, lo sportello a rete, file di lucine verdi e arancio. Davanti +x, origine a terra
    id: 'armadio-server',
    name: 'Armadio dei server con le lucine',
    cat: 'soggiorno',
    build(k) {
      k.block(-0.8, 0, 0, 1.9, -0.3, 0.3, PLASTIC, { solid: true });
      for (let r = 0; r < 9; r++) {
        const y = 0.2 + r * 0.18;
        k.block(0, 0.01, y, y + 0.14, -0.26, 0.26, [0.18, 0.18, 0.2]);
        for (let i = 0; i < 4; i++)
          if (k.rnd() < 0.7)
            k.box(
              0.012,
              y + 0.07,
              -0.2 + i * 0.05,
              0.005,
              0.02,
              0.02,
              k.rnd() < 0.7 ? [0.2, 1, 0.3] : [1, 0.5, 0.1],
              GLOW,
            );
      }
    },
  },
  {
    // la lavagna bianca con le rotelle, la tattica scarabocchiata col pennarello: frecce, cerchi, il posto A e B.
    // Davanti +x, larga 1,6 lungo z; origine a terra al centro
    id: 'lavagna-tattica',
    name: 'Lavagna bianca con la tattica scarabocchiata',
    cat: 'soggiorno',
    build(k) {
      for (const z of [-0.75, 0.75]) {
        k.post(0, 0, z, 0.025, 1.9, C.metal);
        k.block(-0.25, 0.25, 0.02, 0.06, z - 0.03, z + 0.03, C.metal);
      }
      k.block(-0.02, 0.02, 0.9, 1.9, -0.8, 0.8, C.white, { solid: true });
      const ink: RGB[] = [
        [0.8, 0.12, 0.1],
        [0.12, 0.2, 0.7],
        [0.1, 0.1, 0.1],
      ];
      for (let i = 0; i < 9; i++)
        k.box(
          0.025,
          1.1 + k.rnd() * 0.7,
          (k.rnd() - 0.5) * 1.3,
          0.004,
          0.015,
          0.15 + k.rnd() * 0.3,
          k.pick(ink),
          {
            layer: 'decal',
            rot: [(k.rnd() - 0.5) * 2, 0, 0],
          },
        );
      for (let i = 0; i < 3; i++)
        k.torus(0.025, 1.2 + k.rnd() * 0.5, (k.rnd() - 0.5) * 1.2, 0.08, k.pick(ink), {
          layer: 'decal',
          rot: [0, Math.PI / 2, 0],
        });
    },
  },
  {
    // la mensola con le coppe dei tornei, un po' impolverate. Davanti +x, larga 1,4; origine sul muro, all'altezza
    // della mensola
    id: 'mensola-coppe',
    name: 'Mensola con le coppe dei tornei',
    cat: 'soggiorno',
    build(k) {
      const gold: RGB = [0.85, 0.65, 0.2];
      k.block(0, 0.28, -0.03, 0, -0.7, 0.7, C.darkWood);
      const n = 3 + Math.floor(k.rnd() * 3);
      for (let i = 0; i < n; i++) {
        const z = -0.55 + (i * 1.1) / (n - 1);
        const h = 0.2 + k.rnd() * 0.2;
        k.block(0.06, 0.2, 0, 0.05, z - 0.06, z + 0.06, PLASTIC);
        k.post(0.13, 0.05, z, 0.018, h * 0.5, gold);
        k.cone(0.13, 0.05 + h * 0.5, z, 0.08, h * 0.5, gold);
        k.torus(0.13, 0.05 + h * 0.8, z + 0.08, 0.04, gold);
      }
    },
  },
]);

/** quello che c'è sugli schermi del 1996: il desktop verde acqua, il prompt nero, il programma blu */
const SCREENS: RGB[] = [
  [0.0, 0.32, 0.32],
  [0.03, 0.03, 0.04],
  [0.05, 0.1, 0.38],
  [0.0, 0.3, 0.3],
];
/** i colori dei raccoglitori */
const BINDERS: RGB[] = [
  [0.15, 0.25, 0.55],
  [0.6, 0.15, 0.12],
  [0.2, 0.45, 0.25],
  [0.1, 0.1, 0.1],
];
