import { LIFT } from '@game/shared';
import { C, defineAssets, type Kit } from '../../kit';

// Il garage della banda (world/garage/interior.ts lo arreda con questi, garage/ muove quelli mobili) e la lampadina nuda di garage e scale.

/** lunghezza dei bracci del ponte: a tutta altezza stanno a circa 27 gradi */
export const LIFT_BAR = 2.4;

/** una chiazza per terra (blender/sporco-chiazza/), girata a caso, r = raggio */
function splat(k: Kit, x: number, z: number, r: number, variant: 'olio' | 'terra', y: number) {
  k.include('sporco-chiazza', x, y, z, k.rnd() * Math.PI * 2, { variant, scale: r });
}

export const GARAGE = defineAssets([
  {
    id: 'lampadina',
    name: 'Lampadina nuda',
    cat: 'palazzo',
    // origine al centro della lampadina; n = intensità della luce (0: fa solo da sé)
    n: 1.2,
    // fatto in Blender (blender/casa/ingresso.py)
    build(k) {
      k.model('lampadina');
      if (k.n > 0) k.light(0, -0.1, 0, C.bulb, k.n, 7);
    },
  },
  {
    id: 'macchie-olio',
    name: "Macchie d'olio",
    cat: 'garage',
    build(k) {
      // sparse su 6 × 8 m di cemento
      for (let i = 0; i < 7; i++)
        k.box(
          -3 + k.rnd() * 6,
          0.035,
          -4 + k.rnd() * 8,
          0.4 + k.rnd() * 0.9,
          0.01,
          0.3 + k.rnd() * 0.7,
          [0.17, 0.16, 0.15],
          { layer: 'decal' },
        );
    },
  },
  {
    id: 'banco-garage',
    name: 'Banco del garage con pannello degli attrezzi',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('banco-garage');
    },
  },
  {
    id: 'lavagna',
    name: 'Lavagna grande con la sua lampada',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('lavagna');
      k.light(0.74, 2.4, 0, C.bulb, 1.1, 5);
    },
  },
  {
    id: 'bancone-negozio',
    name: 'Bancone del ricettatore: una vecchia porta su assi e lamiere, coi ripiani della merce',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('bancone-negozio');
    },
  },
  {
    id: 'merce',
    name: 'Merce accatastata',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('merce');
    },
  },
  {
    id: 'scaffalatura',
    name: 'Scaffalatura con scatole',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('scaffalatura');
    },
  },
  {
    id: 'scaffale-stash',
    name: 'La stash: bancali nel box, poi uno scaffale a due e a tre piani',
    cat: 'garage',
    variants: ['1', '2', '3'],
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('scaffale-stash');
    },
  },
  {
    id: 'tavolo-carte',
    name: 'Tavolino con le carte',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('tavolo-carte');
    },
  },
  {
    id: 'calendario',
    name: 'Calendario del 1996 e gagliardetto',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('calendario');
    },
  },
  {
    id: 'armadio-garage',
    name: 'Armadio dei vestiti della banda (anta destra aperta, specchio su quella chiusa)',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('armadio-garage');
    },
  },
  // ---- officina: il ponte e i suoi attorno ----
  {
    id: 'ponte-auto',
    name: 'Ponte sollevatore fatto in casa, arrugginito (lungo x, la rampa davanti)',
    cat: 'garage',
    // lo muove garage/carLift.ts: 'piano' sale, le due 'forbice' si aprono girando attorno al loro perno
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('ponte-auto');
    },
  },
  {
    id: 'comando-ponte',
    name: 'Comandi del ponte: una scatola su un tubo arrugginito',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('comando-ponte');
    },
  },
  {
    id: 'strisce-officina',
    name: 'Quel che resta delle strisce per terra attorno al ponte, e l’olio',
    cat: 'garage',
    build(k) {
      const X = LIFT.hz + 0.16,
        Z = LIFT.hx + 0.16;
      // metà delle strisce non c'è più
      const dash = (x: number, z: number, sx: number, sz: number) => {
        if (k.rnd() < 0.5) return;
        const t = 0.75 + k.rnd() * 0.25;
        k.box(x, 0.034, z, sx * (0.5 + k.rnd() * 0.5), 0.006, sz, [0.56 * t, 0.46 * t, 0.2 * t], {
          layer: 'decal',
        });
      };
      for (const s of [-1, 1])
        for (let i = 0; i < 8; i++) dash(-X + ((i + 0.5) * X) / 4, s * Z, X / 8, 0.09);
      for (let i = 0; i < 4; i++) dash(-X, -Z + ((i + 0.5) * Z) / 2, 0.09, Z / 4);
      // olio: sotto il ponte e dove si parcheggia da anni, più scuro in mezzo
      for (let i = 0; i < 9; i++) {
        const x = i < 4 ? -1.4 + i * 0.9 : X + 0.6 + k.rnd() * 3;
        const z = (k.rnd() - 0.5) * 1.5;
        const r = 0.2 + k.rnd() * 0.25;
        splat(k, x, z, r, 'olio', 0.034 + i * 0.0005);
      }
    },
  },
  {
    id: 'carrello-attrezzi',
    name: 'Carrello degli attrezzi coi cassetti',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('carrello-attrezzi');
    },
  },
  {
    id: 'compressore',
    name: 'Compressore con la pistola da verniciare',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('compressore');
    },
  },
  {
    id: 'serranda-garage',
    name: 'Saracinesca del garage (scorre in su nel muro)',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('serranda-garage');
    },
  },
  {
    id: 'pulsantiera',
    name: 'Pulsantiera della saracinesca',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('pulsantiera');
    },
  },
  {
    id: 'interruttore',
    name: 'Interruttore a levetta',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('interruttore');
    },
  },
  {
    id: 'neon',
    name: 'Plafoniera col neon (acceso e spento)',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('neon');
    },
  },
  {
    id: 'lampadina-filo',
    name: 'Lampadina appesa al filo (accesa e spenta)',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('lampadina-filo');
    },
  },
  // ---- appesi alle pareti ----
  {
    id: 'cavi-parete',
    name: 'Cavi e scatole elettriche alla parete',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('cavi-parete');
    },
  },
  {
    id: 'intonaco-scrostato',
    name: 'Intonaco caduto, sotto i mattoni',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('intonaco-scrostato');
    },
  },
  {
    id: 'manifesto-garage',
    name: 'Manifesto attaccato col nastro',
    cat: 'garage',
    variants: ['macchina', 'sole', 'mare', 'lotta'],
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('manifesto-garage');
    },
  },
  // ---- lo sporco ----
  {
    id: 'sporco-pavimento',
    name: 'Sporco per terra (chiazze, strisciate di gomme, cartacce)',
    cat: 'garage',
    variants: ['chiazze', 'strisciate', 'cartacce'],
    // appoggiato sul cemento del garage (3 cm); n = lunghezza o raggio in metri
    n: 1.5,
    // i pezzi sono in Blender (sporco-chiazza, sporco-gomma, cartaccia); qui si spargono col seme del posto
    build(k) {
      if (k.variant === 'strisciate') {
        // due strisce di gomme lungo x, interrotte e un po' storte
        for (const s of [-1, 1])
          for (let x = -k.n / 2; x < k.n / 2; x += 0.42) {
            if (k.rnd() < 0.22) continue;
            const z = s * 0.71 + Math.sin(x * 0.9) * 0.05;
            k.include('sporco-gomma', x + 0.2, 0.031, z, (k.rnd() - 0.5) * 0.06);
          }
      } else if (k.variant === 'cartacce') {
        const at = () => [(k.rnd() - 0.5) * 2 * k.n, (k.rnd() - 0.5) * 2 * k.n] as const;
        const put = (variant: string, y: number) => {
          const [x, z] = at();
          k.include('cartaccia', x, y, z, k.rnd() * Math.PI * 2, { variant });
        };
        for (let i = 0; i < 9; i++) put('mozzicone', 0.032);
        for (let i = 0; i < 2; i++) put('giornale', 0.033 + i * 0.002);
        for (let i = 0; i < 3; i++) put('palla', 0.03);
        put('bottiglia', 0.03);
      } else {
        // terra e unto, poco più scuri del cemento
        for (let i = 0; i < 7; i++) {
          const a = k.rnd() * Math.PI * 2,
            d = k.n * Math.sqrt(k.rnd()) * 0.8;
          splat(
            k,
            Math.cos(a) * d,
            Math.sin(a) * d,
            0.25 + k.rnd() * 0.35,
            'terra',
            0.0325 + i * 0.0006,
          );
        }
      }
    },
  },
  {
    id: 'sporco-muro',
    name: 'Sporco sul muro (colature dall’alto, muffa e terra in basso)',
    cat: 'garage',
    variants: ['colature', 'muffa'],
    // davanti = +x, origine a terra sul muro; n = larghezza in metri
    n: 1.6,
    // i pezzi sono in Blender (sporco-macchia, sporco-colatura); qui si spargono col seme del posto
    build(k) {
      const spot = (y: number, z: number, r: number, variant: string, i: number) =>
        k.include('sporco-macchia', 0.002 + i * 0.0006, y, z, 0, { variant, scale: r });
      if (k.variant === 'muffa') {
        for (let i = 0; i < 10; i++)
          spot(
            0.06 + k.rnd() * k.rnd() * 0.7,
            (k.rnd() - 0.5) * k.n,
            0.08 + k.rnd() * 0.16,
            'muffa',
            i,
          );
        return;
      }
      // un alone di umido sotto il soffitto, da cui cola ruggine
      for (let i = 0; i < 5; i++)
        spot(2.4 - k.rnd() * 0.2, (k.rnd() - 0.5) * k.n * 0.8, 0.2, 'umido', i);
      for (let i = 0; i < 9; i++)
        k.include('sporco-colatura', 0.008, 2.5, (k.rnd() - 0.5) * k.n, 0, {
          scale: 0.3 + k.rnd() * 0.9,
        });
    },
  },
  {
    id: 'ragnatela',
    name: 'Ragnatela nell’angolo del soffitto',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('ragnatela');
    },
  },
  {
    id: 'sporco-chiazza',
    name: 'Chiazza per terra (terra, olio), raggio 1: la rimpicciolisce chi la usa',
    cat: 'garage',
    variants: ['terra', 'olio'],
    build: (k) => k.model('sporco-chiazza'),
  },
  {
    id: 'sporco-gomma',
    name: 'Pezzo di strisciata di gomme',
    cat: 'garage',
    build: (k) => k.model('sporco-gomma'),
  },
  {
    id: 'cartaccia',
    name: 'Roba per terra: mozzicone, giornale, carta appallottolata, bottiglia',
    cat: 'garage',
    variants: ['mozzicone', 'giornale', 'palla', 'bottiglia'],
    build: (k) => k.model('cartaccia'),
  },
  {
    id: 'sporco-colatura',
    name: 'Colatura di ruggine sul muro, lunga 1 dall’origine in giù',
    cat: 'garage',
    build: (k) => k.model('sporco-colatura'),
  },
  {
    id: 'sporco-macchia',
    name: 'Macchia sul muro (muffa, umido), raggio 1',
    cat: 'garage',
    variants: ['muffa', 'umido'],
    build: (k) => k.model('sporco-macchia'),
  },
  {
    id: 'gatto-persiano',
    name: 'Persian, il gatto persiano bianco dello Zio Tolea (testa e coda si muovono)',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py); lo muove e lo fa accarezzare garage/persian.ts
    build: (k) => k.model('gatto-persiano'),
  },
  {
    id: 'mucchio-rottami',
    name: 'Mucchio di rottami: cerchione, marmitta, latte d’olio, cartone',
    cat: 'garage',
    // fatto in Blender (blender/garage/garage.py)
    build(k) {
      k.model('mucchio-rottami');
    },
  },
]);
