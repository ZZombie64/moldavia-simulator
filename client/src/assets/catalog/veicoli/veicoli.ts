import * as THREE from 'three';
import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';
import { sedan, WHEEL_R } from './berlina';

// Veicoli. Davanti = +x, origine a terra (tranne ruota e volante: origine al mozzo).

export const CAR_COLORS: RGB[] = [
  [0.82, 0.78, 0.66], // beige
  [0.86, 0.86, 0.84], // bianco
  [0.45, 0.1, 0.12], // ciliegia
  [0.45, 0.6, 0.75], // celeste
  [0.38, 0.42, 0.25], // verde oliva
  [0.65, 0.45, 0.15], // senape
];

// la berlina sta in un file suo (è il modello più grosso): misure e posti si prendono anche da qui
export { AXLE, DIAL, GANG_SEATS, SEDAN, SEDAN_PARTS, STEERING, WHEEL_R } from './berlina';

const TYRE: RGB = [0.08, 0.08, 0.08];

/** il motorino di Fred: misure che servono anche alla guida (vehicles/moped.ts) */
export const MOPED = {
  /** raggio delle ruote e passo (asse davanti a +x, dietro a −x) */
  wheelR: 0.2,
  axle: 0.6,
  /** dove si siede (sedere) e il perno dello sterzo */
  seat: [-0.28, 0.74, 0] as [number, number, number],
  head: [0.5, 0.62, 0] as [number, number, number],
};

export const VEICOLI = defineAssets([
  {
    id: 'motorino',
    name: 'Motorino di Fred (scooter anni 90)',
    cat: 'veicoli',
    slots: { carrozzeria: [0.62, 0.16, 0.12] },
    // tag "sterzo" (manubrio, faro, forcella e ruota davanti: gira attorno al perno) e "ruota-post" (gira)
    build(k) {
      const body = k.c.carrozzeria!;
      const R = MOPED.wheelR;
      const X = MOPED.axle;
      const ax: [number, number, number] = [Math.PI / 2, 0, 0];
      const plastic: [number, number, number] = [0.2, 0.19, 0.18];
      k.anchor('sterzo', MOPED.head[0], MOPED.head[1], 0);
      k.anchor('ruota-post', -X, R, 0);
      // ruote piccole, gomma tassellata e cerchio di lamiera
      for (const [x, tag] of [
        [X, 'sterzo'],
        [-X, 'ruota-post'],
      ] as const) {
        k.cyl(x, R, 0, R - 0.01, 0.09, TYRE, { rot: ax, tag });
        k.cyl(x, R, 0, R * 0.55, 0.1, C.metal, { rot: ax, tag });
        k.cyl(x, R, 0, R * 0.18, 0.11, C.chrome, { rot: ax, tag });
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI * 2) / 10;
          k.box(
            x + Math.cos(a) * (R - 0.005),
            R + Math.sin(a) * (R - 0.005),
            0,
            0.03,
            0.025,
            0.085,
            TYRE,
            {
              rot: [0, 0, a],
              tag,
            },
          );
        }
      }
      // davanti: parafango, forcella, piantone, manubrio col faro tondo, specchietto storto
      k.blob(X, R + 0.08, 0, 0.17, 0.1, 0.08, body, { tag: 'sterzo' });
      for (const z of [-0.055, 0.055])
        k.cyl(X - 0.03, 0.4, z, 0.018, 0.42, C.chrome, { rot: [0, 0, 0.22], tag: 'sterzo' });
      k.cyl(0.46, 0.84, 0, 0.035, 0.4, C.metal, { rot: [0, 0, 0.3], tag: 'sterzo' });
      k.box(0.41, 1.02, 0, 0.12, 0.08, 0.3, body, { tag: 'sterzo' });
      k.cyl(0.4, 1.03, 0, 0.016, 0.66, C.chrome, { rot: ax, tag: 'sterzo' });
      for (const z of [-0.3, 0.3])
        k.cyl(0.4, 1.03, z, 0.026, 0.11, C.black, { rot: ax, tag: 'sterzo' });
      k.cyl(0.48, 1.02, 0, 0.075, 0.06, C.chrome, { rot: [0, 0, Math.PI / 2], tag: 'sterzo' });
      k.cyl(0.512, 1.02, 0, 0.06, 0.01, C.bulb, {
        rot: [0, 0, Math.PI / 2],
        tag: 'sterzo',
        layer: 'glow',
      });
      k.cyl(0.38, 1.17, -0.27, 0.008, 0.26, C.metal, { rot: [0.35, 0, 0], tag: 'sterzo' });
      k.cyl(0.38, 1.3, -0.31, 0.045, 0.015, C.mirror, {
        rot: [0, 0, Math.PI / 2 + 0.2],
        tag: 'sterzo',
      });
      // scudo davanti, pedana, coda panciuta con la sella
      k.blob(0.37, 0.58, 0, 0.1, 0.34, 0.21, body, { rot: [0, 0, -0.22] });
      k.blob(0.3, 0.36, 0, 0.12, 0.12, 0.16, body);
      k.block(-0.22, 0.36, 0.2, 0.27, -0.17, 0.17, plastic);
      k.block(-0.2, 0.34, 0.27, 0.285, -0.15, 0.15, [0.1, 0.1, 0.1]);
      k.blob(-0.45, 0.5, 0, 0.42, 0.24, 0.2, body);
      k.blob(-0.3, 0.73, 0, 0.34, 0.07, 0.16, [0.12, 0.09, 0.07]);
      k.box(-0.32, 0.66, 0, 0.62, 0.04, 0.3, [0.85, 0.83, 0.78]);
      // motore e marmitta a destra (+z), il cavalletto, la luce dietro
      k.blob(-0.45, 0.26, 0.11, 0.2, 0.1, 0.07, C.metal);
      k.cyl(-0.62, 0.22, 0.16, 0.045, 0.42, [0.25, 0.24, 0.22], {
        rot: [0, 0, Math.PI / 2 - 0.12],
      });
      k.cyl(-0.86, 0.25, 0.16, 0.02, 0.05, C.black, { rot: [0, 0, Math.PI / 2] });
      k.box(-0.86, 0.6, 0, 0.04, 0.06, 0.14, [0.9, 0.12, 0.08], { layer: 'glow' });
      // portapacchi con la cassetta del latte gialla (legata con l'elastico)
      k.block(-0.92, -0.55, 0.78, 0.8, -0.14, 0.14, C.chrome);
      k.block(-0.92, -0.6, 0.8, 1.04, -0.15, 0.15, [0.85, 0.7, 0.12]);
      k.block(-0.9, -0.62, 1.04, 1.045, -0.13, 0.13, [0.3, 0.24, 0.05]);
      k.cyl(-0.76, 1.045, 0, 0.008, 0.32, [0.15, 0.15, 0.4], { rot: ax });
    },
  },
  {
    id: 'berlina',
    name: 'Berlina squadrata anni 70',
    cat: 'veicoli',
    slots: { carrozzeria: CAR_COLORS[0]! },
    // parcheggiata: con ruote e collisori · in-strada: luci accese a parte (tag "luci")
    // banda: senza vetri né ruote (girano a parte), tag "fari", "stop", "baule" e "cofano" (col vano motore);
    // la ruggine e il materasso sono modelli a parte (berlina-scassata, materasso-tetto)
    variants: ['parcheggiata', 'in-strada', 'banda'],
    // la banda viene da Blender (blender/berlina/berlina-banda.glb); le altre due restano in codice
    build(k) {
      if (k.variant === 'banda') k.model('berlina');
      else sedan(k, k.c.carrozzeria!, k.variant);
    },
  },
  {
    id: 'berlina-scassata',
    name: 'Ruggine e ammaccature della berlina della banda',
    cat: 'veicoli',
    // sopra la berlina "banda", stesso sistema: si toglie quando la si rivernicia
    build: (k) => k.model('berlina-scassata'),
  },
  {
    id: 'marmitta',
    name: 'Marmitta della berlina',
    cat: 'veicoli',
    // origine all'uscita del tubo (anchor "scarico" della berlina della banda)
    variants: ['serie', 'bucata', 'sportiva', 'doppia'],
    build: (k) => k.model('marmitta'),
  },
  {
    id: 'pezzo-scocca',
    name: 'Pezzi della scocca della berlina',
    cat: 'veicoli',
    slots: { carrozzeria: CAR_COLORS[0]! },
    variants: ['spoiler', 'minigonne', 'paraurti', 'presa'],
    build: (k) => k.model('pezzo-scocca'),
  },
  {
    id: 'materasso-tetto',
    name: 'Materasso legato sul tetto',
    cat: 'veicoli',
    build: (k) => k.model('materasso-tetto'),
  },
  {
    id: 'motore',
    name: 'Motore della berlina',
    cat: 'veicoli',
    // di serie (sporco), rifatto, elaborato, grosso coi due carburatori; origine sul fondo del vano ("motore")
    variants: ['serie', 'rifatto', 'elaborato', 'grosso'],
    build: (k) => k.model('motore'),
  },
  {
    id: 'ruota',
    name: 'Ruota con coppa cromata',
    cat: 'veicoli',
    // serie: quella di sempre (anche le auto del quartiere); le altre sono i pezzi della banda
    variants: ['serie', 'sportive', 'lega', 'corsa'],
    build(k) {
      // gomma col fianco gonfio e il battistrada a tasselli, cerchio di lamiera coi fori,
      // coppa cromata con un bottone scuro: si vede che gira. Il lato +z è quello fuori
      const ax: [number, number, number] = [Math.PI / 2, 0, 0];
      k.cyl(0, 0, 0, WHEEL_R - 0.012, 0.17, TYRE, { rot: ax });
      for (const z of [-0.045, 0.045]) k.torus(0, 0, z, WHEEL_R - 0.045, [0.1, 0.1, 0.1]);
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI * 2) / 14;
        k.box(
          Math.cos(a) * (WHEEL_R - 0.01),
          Math.sin(a) * (WHEEL_R - 0.01),
          0,
          0.035,
          0.03,
          0.15,
          TYRE,
          {
            rot: [0, 0, a],
          },
        );
      }
      const v = k.variant;
      if (v === 'sportive') {
        // cerchio di lamiera nero coi bulloni cromati, niente coppa
        k.cyl(0, 0, 0.004, WHEEL_R * 0.64, 0.178, [0.06, 0.06, 0.06], { rot: ax });
        k.cyl(0, 0, 0.01, WHEEL_R * 0.22, 0.186, [0.1, 0.1, 0.1], { rot: ax });
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.4;
          k.cyl(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.095, 0.01, 0.012, C.chrome, {
            rot: ax,
          });
          k.cyl(Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0.09, 0.024, 0.006, [0.02, 0.02, 0.02], {
            rot: ax,
            layer: 'decal',
          });
        }
        return;
      }
      if (v === 'lega' || v === 'corsa') {
        // cerchio a razze: lega argento a cinque, corsa dorato a otto col canale cromato
        const RIM: RGB = v === 'lega' ? [0.72, 0.72, 0.7] : [0.78, 0.6, 0.2];
        const n = v === 'lega' ? 5 : 8;
        k.cyl(0, 0, 0.004, WHEEL_R * 0.64, 0.17, [0.08, 0.08, 0.08], { rot: ax });
        k.torus(0, 0, 0.085, WHEEL_R * 0.62, v === 'corsa' ? C.chrome : RIM);
        for (let i = 0; i < n; i++) {
          const a = (i * Math.PI * 2) / n;
          k.box(
            Math.cos(a) * 0.09,
            Math.sin(a) * 0.09,
            0.08,
            0.15,
            v === 'lega' ? 0.04 : 0.024,
            0.02,
            RIM,
            {
              rot: [0, 0, a],
            },
          );
        }
        k.cyl(0, 0, 0.085, 0.045, 0.03, RIM, { rot: ax });
        k.cyl(0, 0, 0.1, 0.022, 0.006, C.black, { rot: ax, layer: 'decal' });
        return;
      }
      k.cyl(0, 0, 0.004, WHEEL_R * 0.62, 0.176, [0.5, 0.5, 0.47], { rot: ax });
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        k.cyl(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.09, 0.018, 0.006, C.black, {
          rot: ax,
          layer: 'decal',
        });
      }
      k.cyl(0, 0, 0.01, WHEEL_R * 0.4, 0.19, C.chrome, { rot: ax });
      k.blob(0, 0, 0.1, WHEEL_R * 0.34, WHEEL_R * 0.34, 0.025, C.chrome);
      k.cyl(0, 0, 0.12, 0.035, 0.01, C.black, { rot: ax });
    },
  },
  {
    id: 'volante',
    name: 'Volante',
    cat: 'veicoli',
    build(k) {
      // nel piano YZ, chi guida sta verso -x: gira attorno a x. Corona sottile di bachelite, due razze
      // cromate coi fori, tampone imbottito, mezzo cerchio cromato del clacson
      const R = 0.185;
      const BAKE: RGB = [0.07, 0.06, 0.06];
      const ring = (r: number, t: number, n: number, a0: number, a1: number, x: number, c: RGB) => {
        const da = (a1 - a0) / n;
        for (let i = 0; i < n; i++) {
          const a = a0 + (i + 0.5) * da;
          k.capsule(x, Math.cos(a) * r, Math.sin(a) * r, t, r * da, c, {
            rot: [a + Math.PI / 2, 0, 0],
          });
        }
      };
      ring(R, 0.0125, 24, 0, Math.PI * 2, 0, BAKE);
      // tacche per le dita dietro la corona, quattro anelli chiari e il segno del centro in alto
      for (let i = 0; i < 24; i++) {
        const a = ((i + 0.5) * Math.PI) / 12;
        k.blob(0.011, Math.cos(a) * R, Math.sin(a) * R, 0.008, 0.01, 0.01, [0.11, 0.1, 0.1]);
      }
      for (const a of [0.95, -0.95, 2.3, -2.3])
        k.cyl(0, Math.cos(a) * R, Math.sin(a) * R, 0.0142, 0.008, C.chrome, {
          rot: [a + Math.PI / 2, 0, 0],
        });
      k.cyl(0, R, 0, 0.0142, 0.014, [0.75, 0.15, 0.08], { rot: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) {
        const a = s * 1.85;
        const on = (r: number): [number, number, number] => [
          0.004,
          Math.cos(a) * r,
          Math.sin(a) * r,
        ];
        const [bx, by, bz] = on(0.11);
        k.box(bx, by, bz, 0.006, 0.15, 0.036, C.chrome, { rot: [a, 0, 0] });
        for (const r of [0.08, 0.11, 0.14]) {
          const [hx, hy, hz] = on(r);
          k.cyl(hx - 0.004, hy, hz, 0.009, 0.003, BAKE, {
            rot: [0, 0, Math.PI / 2],
            layer: 'decal',
          });
        }
      }
      ring(0.105, 0.004, 12, 1.95, Math.PI * 2 - 1.95, -0.012, C.chrome);
      // tampone: cuscino con la cucitura e lo stemma (una stella di nessuna marca)
      k.blob(-0.004, -0.006, 0, 0.026, 0.042, 0.066, [0.1, 0.09, 0.09]);
      k.cyl(0.02, 0, 0, 0.04, 0.03, BAKE, { rot: [0, 0, Math.PI / 2] });
      k.cyl(-0.028, -0.004, 0, 0.019, 0.006, C.chrome, { rot: [0, 0, Math.PI / 2] });
      k.cyl(-0.032, -0.004, 0, 0.014, 0.004, [0.6, 0.1, 0.08], { rot: [0, 0, Math.PI / 2] });
    },
  },
  {
    id: 'molla',
    name: 'Molla della sospensione',
    cat: 'veicoli',
    // serie: rossa (quella di sempre); le altre sono gli assetti da comprare, stessa altezza e stessi attacchi
    variants: ['serie', 'gialle', 'bianche', 'blu'],
    build(k) {
      // alta 1 da y 0 a 1: vehicles/car.ts la allunga fra il mozzo e la scocca
      const COIL: Record<string, RGB> = {
        serie: [0.55, 0.12, 0.1],
        gialle: [0.85, 0.7, 0.1],
        bianche: [0.88, 0.88, 0.85],
        blu: [0.15, 0.3, 0.75],
      };
      const SHOCK: Record<string, RGB> = {
        serie: [0.12, 0.12, 0.12],
        gialle: [0.75, 0.6, 0.08],
        bianche: [0.65, 0.12, 0.1],
        blu: [0.75, 0.6, 0.15],
      };
      const v = k.variant || 'serie';
      for (let i = 0; i < 7; i++)
        k.torus(0, 0.08 + i * 0.14, 0, 0.065, COIL[v] ?? COIL.serie!, { rot: [Math.PI / 2, 0, 0] });
      k.cyl(0, 0.5, 0, 0.025, 1, SHOCK[v] ?? SHOCK.serie!); // ammortizzatore dentro
    },
  },
  {
    id: 'braccetto',
    name: 'Braccetto della sospensione',
    cat: 'veicoli',
    build(k) {
      // lungo 1 da z 0 (attacco alla scocca) a z 1 (mozzo): vehicles/car.ts lo gira e lo allunga
      k.box(0, 0, 0.5, 0.05, 0.035, 1, [0.15, 0.15, 0.14]);
      k.blob(0, 0, 0, 0.035, 0.035, 0.035, [0.1, 0.1, 0.1]);
      k.blob(0, 0, 1, 0.04, 0.04, 0.04, [0.1, 0.1, 0.1]);
    },
  },
  {
    id: 'fuoristrada-milizia',
    name: 'Fuoristrada della milizia',
    cat: 'veicoli',
    build(k) {
      militiaJeep(k);
    },
  },
  {
    id: 'filobus',
    name: 'Filobus',
    cat: 'veicoli',
    // n: z della corsia rispetto al centro del viale (le aste salgono ai fili, sopra z = ±0.6)
    n: -1.8,
    build(k) {
      // in Blender (blender/citta/filobus.py): carrozzeria crema e blu, tre porte a destra, dentro coi sedili.
      // Lungo 11, largo 2.5, davanti +x: lo stesso ingombro di prima
      k.model('filobus');
      // aste: dalle basi sul tetto (x 1, y 3.25, z ±0.3), inclinate all'indietro fino ai fili a 6.6 m.
      // Le fa il codice perché dipendono dalla corsia
      for (const [base, wz] of [
        [-0.3, -0.6],
        [0.3, 0.6],
      ] as const) {
        const dz = wz - k.n - base,
          dy = 6.6 - 3.25,
          dx = -4.5;
        const len = Math.hypot(dx, dy, dz);
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(dx, dy, dz).normalize(),
        );
        const e = new THREE.Euler().setFromQuaternion(q, 'XYZ');
        k.part(
          'cyl',
          1 + dx / 2,
          3.25 + dy / 2,
          base + dz / 2,
          0.035,
          len,
          0.035,
          [0.15, 0.15, 0.15],
          {
            rot: [e.x, e.y, e.z],
          },
        );
        // la rotella in cima che striscia sul filo
        k.blob(1 + dx, 3.25 + dy, base + dz, 0.06, 0.06, 0.06, [0.1, 0.1, 0.1]);
      }
    },
  },
  {
    id: 'bicicletta',
    name: 'Bicicletta',
    cat: 'veicoli',
    slots: { telaio: [0.2, 0.35, 0.6] },
    build(k) {
      const f = k.c.telaio!;
      for (const x of [-0.5, 0.5]) k.torus(x, 0.33, 0, 0.33, TYRE);
      k.cyl(0, 0.55, 0, 0.02, 0.85, f, { rot: [0, 0, Math.PI / 2] });
      k.cyl(-0.25, 0.45, 0, 0.02, 0.6, f, { rot: [0, 0, 0.7] });
      k.cyl(0.25, 0.45, 0, 0.02, 0.6, f, { rot: [0, 0, -0.7] });
      k.blob(-0.3, 0.85, 0, 0.12, 0.03, 0.06, C.black);
      k.post(-0.3, 0.55, 0, 0.015, 0.3, f);
      k.post(0.45, 0.55, 0, 0.015, 0.4, f);
      k.cyl(0.45, 0.95, 0, 0.015, 0.5, C.chrome, { rot: [Math.PI / 2, 0, 0] });
    },
  },
]);

/**
 * La berlina: tre volumi squadrati di fine anni 70 (cofano lungo, baule piatto, montanti sottili),
 * quattro fari tondi nella calandra larga, paraurti cromati con i rostri di gomma, fanali orizzontali.
 * La carrozzeria è fatta di pannelli, non di un blocco pieno: da dentro si vedono portiere, cruscotto,
 * sedili e cielo, non il marciapiede. Davanti +x, sinistra -z, origine a terra.
 *
 * Pezzi con un perno (tag), mossi da vehicles/car.ts nella macchina della banda:
 * vetro-0..3 (finestrini, scendono), manovella-0..3 (girano attorno a z), baule (cerniera dietro al
 * lunotto), radio-luce (la finestrella accesa), fari, stop. Punti: specchio-s, specchio-d, specchio-c
 * (dove vanno gli specchi), radio, baule-dentro (il fondo del bagagliaio).
 */

/**
 * Il fuoristrada della milizia: muso corto e piatto, parafanghi staccati, cabina alta squadrata,
 * ruota di scorta sul portellone, barra coi lampeggianti (tag lampA / lampB). Giallo sabbia con la
 * fascia blu, nessuna scritta. Lungo 3.9, largo 1.75, alto 2.05; davanti = +x.
 */
function militiaJeep(k: import('../../kit').Kit) {
  const PAINT: RGB = [0.85, 0.82, 0.55];
  const BLUE: RGB = [0.15, 0.25, 0.6];
  const DARK: RGB = [0.07, 0.07, 0.07];
  const STEEL: RGB = [0.22, 0.23, 0.22];
  const GLASS: RGB = [0.05, 0.06, 0.08];
  const HL = 1.95,
    HW = 0.875;
  const R = 0.38;
  const AX = [1.25, -1.25];
  const rx = Math.PI / 2;
  // telaio scuro e cassone basso fra i parafanghi
  k.block(-HL + 0.1, HL - 0.15, 0.36, 0.5, -0.62, 0.62, DARK);
  // cassone: pieno al centro, fianchi interrotti dal passaruota dietro (arco squadrato)
  k.block(-HL, 0.75, 0.5, 1.2, -0.6, 0.6, PAINT);
  for (const s of [-1, 1]) {
    const z0 = s * 0.6,
      z1 = s * HW;
    k.block(-0.8, 0.75, 0.5, 1.2, z0, z1, PAINT);
    k.block(-HL, -1.7, 0.5, 1.2, z0, z1, PAINT);
    k.block(-1.7, -0.8, 0.95, 1.2, z0, z1, PAINT);
    k.capsule(-1.25, 0.97, s * (HW - 0.02), 0.05, 0.9, PAINT, { rot: [0, 0, rx] });
  }
  // muso: cofano piatto un po' in discesa, calandra verticale a feritoie, parafanghi tondi davanti
  k.block(0.75, HL - 0.05, 0.62, 1.12, -0.62, 0.62, PAINT);
  k.block(0.75, HL - 0.06, 1.1, 1.16, -0.64, 0.64, PAINT, { rot: [0, 0, -0.03] });
  k.block(HL - 0.06, HL, 0.6, 1.08, -0.6, 0.6, [0.2, 0.2, 0.18]);
  for (let i = 0; i < 7; i++)
    k.box(HL + 0.005, 0.84, -0.42 + i * 0.14, 0.01, 0.34, 0.05, DARK, { layer: 'decal' });
  for (const s of [-1, 1]) {
    // parafango: un guscio sopra la ruota col bordo tondo
    k.block(0.6, HL - 0.02, 0.92, 1.02, s * 0.62, s * HW, PAINT);
    k.capsule((0.6 + HL) / 2, 0.97, s * (HW - 0.02), 0.05, HL - 0.6, PAINT, { rot: [0, 0, rx] });
    k.block(HL - 0.15, HL - 0.02, 0.6, 0.95, s * 0.62, s * HW, PAINT);
    // fari tondi sul muso, freccia sopra
    k.torus(HL + 0.02, 0.86, s * 0.74, 0.1, [0.75, 0.75, 0.72], { rot: [0, rx, 0] });
    k.cyl(HL + 0.01, 0.86, s * 0.74, 0.09, 0.03, [0.95, 0.92, 0.75], { rot: [0, 0, rx] });
    k.box(HL - 0.03, 1.0, s * 0.74, 0.04, 0.05, 0.1, [0.95, 0.55, 0.12]);
    // fascia blu lungo il fianco, maniglie, gradino
    k.box(-0.6, 0.86, s * (HW + 0.004), 2.6, 0.16, 0.006, BLUE, { layer: 'decal' });
    k.box(0.38, 1.06, s * (HW + 0.012), 0.12, 0.025, 0.02, STEEL);
    k.box(-0.62, 1.06, s * (HW + 0.012), 0.12, 0.025, 0.02, STEEL);
    k.block(-0.95, 0.65, 0.42, 0.47, s * HW, s * (HW + 0.08), DARK);
    for (const x of [0.62, -0.32, -1.25])
      k.box(x, 0.85, s * (HW + 0.003), 0.008, 0.62, 0.005, [0.45, 0.43, 0.3], { layer: 'decal' });
  }
  // cabina alta, vetri scuri, tetto con la gocciolatoia
  k.block(-HL, 0.7, 1.2, 1.98, -HW + 0.04, HW - 0.04, PAINT);
  k.block(-HL - 0.01, 0.72, 1.96, 2.02, -HW + 0.02, HW - 0.02, [0.8, 0.77, 0.52]);
  for (const s of [-1, 1]) {
    k.capsule(-0.62, 1.99, s * (HW - 0.04), 0.035, 2.6, PAINT, { rot: [0, 0, rx] });
    k.block(-1.75, -0.4, 1.32, 1.85, s * (HW - 0.045), s * (HW - 0.03), GLASS, { layer: 'glow' });
    k.block(-0.32, 0.6, 1.32, 1.85, s * (HW - 0.045), s * (HW - 0.03), GLASS, { layer: 'glow' });
    k.box(-0.36, 1.6, s * (HW - 0.02), 0.08, 0.76, 0.04, PAINT); // montante
    // specchietto su un braccio
    k.box(0.68, 1.45, s * (HW + 0.06), 0.03, 0.03, 0.14, STEEL);
    k.box(0.68, 1.55, s * (HW + 0.13), 0.04, 0.16, 0.1, DARK);
  }
  // parabrezza in due pezzi, quasi verticale, col montante centrale
  k.box(0.71, 1.6, 0, 0.02, 0.62, 1.62, GLASS, { layer: 'glow', rot: [0, 0, -0.12] });
  k.box(0.73, 1.6, 0, 0.04, 0.66, 0.05, PAINT, { rot: [0, 0, -0.12] });
  // dietro: portellone con il vetro, ruota di scorta, fanali
  k.block(-HL - 0.012, -HL, 1.32, 1.82, -0.6, 0.6, GLASS, { layer: 'glow' });
  k.cyl(-HL - 0.12, 1.0, 0, R, 0.22, TYRE, { rot: [0, 0, rx] });
  k.cyl(-HL - 0.235, 1.0, 0, 0.2, 0.02, STEEL, { rot: [0, 0, rx] });
  for (const s of [-1, 1]) {
    k.box(-HL - 0.02, 0.95, s * 0.75, 0.04, 0.16, 0.1, [0.8, 0.08, 0.05]);
    k.box(-HL - 0.02, 0.8, s * 0.75, 0.04, 0.08, 0.1, [0.95, 0.55, 0.12]);
  }
  // paraurti di ferro nero davanti e dietro, col gancio
  k.block(HL, HL + 0.12, 0.45, 0.6, -HW - 0.02, HW + 0.02, DARK);
  k.block(-HL - 0.1, -HL, 0.45, 0.58, -HW + 0.05, HW - 0.05, DARK);
  k.cyl(-HL - 0.16, 0.5, 0, 0.04, 0.1, STEEL);
  // barra dei lampeggianti: base, due cupole blu (lampeggiano a turno), altoparlante
  k.block(-0.6, 0.2, 2.02, 2.07, -0.55, 0.55, DARK);
  k.blob(-0.2, 2.12, -0.3, 0.16, 0.09, 0.14, [0.3, 0.5, 1], { layer: 'glow', tag: 'lampA' });
  k.blob(-0.2, 2.12, 0.3, 0.16, 0.09, 0.14, [0.3, 0.5, 1], { layer: 'glow', tag: 'lampB' });
  k.cyl(-0.2, 2.1, 0, 0.07, 0.14, [0.75, 0.75, 0.72], { rot: [0, 0, rx] });
  // antenna della radio
  k.post(-1.6, 2.02, -0.7, 0.008, 0.9, DARK);
  // ruote grandi tassellate, cerchi di lamiera
  for (const x of AX)
    for (const s of [-1, 1]) {
      const z = s * 0.82;
      k.cyl(x, R, z, R, 0.26, TYRE, { rot: [rx, 0, 0] });
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12;
        k.box(x + Math.cos(a) * R, R + Math.sin(a) * R, z, 0.05, 0.035, 0.24, TYRE, {
          rot: [0, 0, a],
        });
      }
      k.cyl(x, R, z + s * 0.02, 0.22, 0.24, STEEL, { rot: [rx, 0, 0] });
      k.cyl(x, R, z + s * 0.03, 0.08, 0.25, [0.4, 0.4, 0.38], { rot: [rx, 0, 0] });
      // passaruota scuro dentro
      k.block(x - 0.45, x + 0.45, 0.5, 0.95, s * 0.6, s * 0.62, DARK);
    }
}
