import * as THREE from 'three';
import type { RGB } from '../../../render/clay';
import { C, defineAssets } from '../../kit';
import { sedan, WHEEL_R } from './berlina';
import { FURGONE } from './furgone';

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
export {
  AXLE,
  DIAL,
  GANG_SEATS,
  GETAWAY_REAR,
  GETAWAY_SKY,
  SEDAN,
  SEDAN_PARTS,
  STEERING,
  WHEEL_R,
} from './berlina';
export { VAN_BODY } from './furgone';

const TYRE: RGB = [0.08, 0.08, 0.08];

/** il motorino di Fred: misure che servono anche alla guida (vehicles/moped.ts) */
export const MOPED = {
  /** raggio delle ruote e passo (asse davanti a +x, dietro a −x) */
  wheelR: 0.2,
  axle: 0.6,
  /** dove si siede (sedere) e il perno dello sterzo */
  seat: [-0.28, 0.74, 0] as [number, number, number],
  head: [0.5, 0.62, 0] as [number, number, number],
  /** l'asse del portapacchi: il suo bordo davanti (dietro la schiena di Fred), la quota e quanto è profondo */
  rack: [-0.57, 0.825] as [number, number],
  rackDeep: 0.44,
  /** dove si monta il motore (tag "motore" quello di serie; motore-70 quello da corsa, stesso zero) */
  engine: [-0.42, 0.13] as [number, number],
};

export const VEICOLI = defineAssets([
  {
    id: 'motorino',
    name: 'Motorino di Fred (scooter anni 90)',
    cat: 'veicoli',
    slots: { carrozzeria: [0.62, 0.16, 0.12] },
    // tag "sterzo" (manubrio, faro, forcella e ruota davanti: gira attorno al perno) "ruota-post" (gira) e "motore"
    // (motore e marmitta di serie: col 70cc si nasconde)
    // blender/citta/motorino.py: stesse misure di guida (MOPED), dietro il portapacchi con l'asse di legno
    build: (k) => k.model('motorino'),
  },
  {
    // il potenziamento di Fred (BOOSTS.motore70): motore da corsa e marmitta a espansione, la marca è inventata
    id: 'motore-70',
    name: 'Motore 70cc da corsa con marmitta a espansione',
    cat: 'veicoli',
    build: (k) => k.model('motore-70'),
  },
  {
    // un tratto di elastico lungo 1 (+x): vehicles/moped.ts ne fa due giri attorno all'oggetto legato
    id: 'cinghia-motorino',
    name: 'Elastico del portapacchi',
    cat: 'veicoli',
    build: (k) => k.model('cinghia-motorino'),
  },
  {
    id: 'berlina',
    name: 'Berlina squadrata anni 70',
    cat: 'veicoli',
    slots: { carrozzeria: CAR_COLORS[0]! },
    // parcheggiata: con ruote e collisori · in-strada: luci accese a parte (tag "luci")
    // banda: senza ruote (girano a parte), tag "fari", "stop", "baule", "cofano" (col vano motore) e i paraurti
    // cromati "paraurti-davanti" e "paraurti-dietro", che spariscono sotto quelli sportivi;
    // la ruggine e il materasso sono modelli a parte (berlina-scassata, materasso-tetto)
    variants: ['parcheggiata', 'in-strada', 'banda'],
    // la banda viene da Blender (blender/berlina/berlina-banda.glb); le altre due restano in codice
    build(k) {
      if (k.variant === 'banda') k.model('berlina');
      else sedan(k, k.c.carrozzeria!, k.variant);
      k.model('sotto-mezzi', k.variant === 'banda' ? 'berlina' : 'strada');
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
    variants: ['spoiler', 'minigonne', 'paraurti', 'paraurti-dietro', 'presa'],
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
      // alta 1 da y 0 a 1: vehicles/car/looks.ts la allunga fra il mozzo e la scocca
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
      // lungo 1 da z 0 (attacco alla scocca) a z 1 (mozzo): vehicles/car/looks.ts lo gira e lo allunga
      k.box(0, 0, 0.5, 0.05, 0.035, 1, [0.15, 0.15, 0.14]);
      k.blob(0, 0, 0, 0.035, 0.035, 0.035, [0.1, 0.1, 0.1]);
      k.blob(0, 0, 1, 0.04, 0.04, 0.04, [0.1, 0.1, 0.1]);
    },
  },
  ...FURGONE,
  {
    id: 'sotto-mezzi',
    name: 'Il sotto dei mezzi: pianale, cambio, ponte, serbatoio, scarico',
    cat: 'veicoli',
    // blender/sotto-mezzi/sotto.py. Ogni mezzo lo mette da sé, insieme alla sua scocca: qui è solo da guardare
    variants: [
      'berlina',
      'fuga',
      'furgone',
      'van-armi',
      'pullmino',
      'fuoristrada',
      'filobus',
      'strada',
    ],
    build: (k) => k.model('sotto-mezzi'),
  },
  {
    id: 'fuoristrada-milizia',
    name: 'Fuoristrada della milizia',
    cat: 'veicoli',
    // in Blender (blender/citta/veicoli_citta.py): un UAZ giallo sabbia con la fascia blu, nessuna scritta.
    // Lungo 3.9, largo 1.75, alto 2.05, ruote a x ±1.25; tag lampA e lampB: le cupole, che npc/militia/patrols.ts fa lampeggiare
    build: (k) => {
      k.model('fuoristrada-milizia');
      k.model('sotto-mezzi', 'fuoristrada');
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
      k.model('sotto-mezzi', 'filobus');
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
    build: (k) => k.model('bicicletta'),
  },
]);

/**
 * La berlina: tre volumi squadrati di fine anni 70 (cofano lungo, baule piatto, montanti sottili),
 * quattro fari tondi nella calandra larga, paraurti cromati con i rostri di gomma, fanali orizzontali.
 * La carrozzeria è fatta di pannelli, non di un blocco pieno: da dentro si vedono portiere, cruscotto,
 * sedili e cielo, non il marciapiede. Davanti +x, sinistra -z, origine a terra.
 *
 * Pezzi con un perno (tag), mossi da vehicles/car/looks.ts nella macchina della banda:
 * vetro-0..3 (finestrini, scendono), manovella-0..3 (girano attorno a z), baule (cerniera dietro al
 * lunotto), radio-luce (la finestrella accesa), fari, stop. Punti: specchio-s, specchio-d, specchio-c
 * (dove vanno gli specchi), radio, baule-dentro (il fondo del bagagliaio).
 */
