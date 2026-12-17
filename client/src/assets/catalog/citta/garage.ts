import { LIFT } from '@game/shared';
import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit } from '../../kit';

// Il garage della banda (world/garage/interior.ts lo arreda con questi, garage/ muove quelli mobili) e la lampadina nuda di garage e scale.

const BULB_GLASS: RGB = [1, 0.95, 0.75];
/** lunghezza dei bracci del ponte: a tutta altezza stanno a circa 27 gradi */
export const LIFT_BAR = 2.4;

/** chiazza per terra coi bordi frastagliati: tante gocce ammucchiate, più fitte in mezzo (r = raggio) */
function splat(k: Kit, x: number, z: number, r: number, c: RGB, y: number) {
  for (let i = 0; i < 14; i++) {
    const a = k.rnd() * Math.PI * 2,
      d = r * k.rnd();
    const s = r * (0.12 + 0.34 * (1 - d / r) + k.rnd() * 0.14);
    k.blob(x + Math.cos(a) * d, y + i * 0.0002, z + Math.sin(a) * d * 0.8, s, 0.004, s * 0.8, c, {
      layer: 'decal',
    });
  }
}

export const GARAGE = defineAssets([
  {
    id: 'lampadina',
    name: 'Lampadina nuda',
    cat: 'palazzo',
    // origine al centro della lampadina; n = intensità della luce (0: fa solo da sé)
    n: 1.2,
    build(k) {
      k.box(0, 0, 0, 0.09, 0.12, 0.09, BULB_GLASS, { layer: 'glow' });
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
        splat(k, x, z, r, [0.2, 0.18, 0.155], 0.034 + i * 0.0005);
        splat(k, x, z, r * 0.5, [0.12, 0.11, 0.1], 0.038 + i * 0.0005);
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
    build(k) {
      const y0 = 1.35 + k.rnd() * 0.15;
      for (let r = 0; r < 6; r++) {
        // ogni fila un po' più corta o più lunga: il bordo non è dritto
        const w = 0.55 - Math.abs(r - 2.5) * 0.14 + k.rnd() * 0.14;
        for (let z = -w; z < w; z += 0.23) {
          const t = 0.85 + k.rnd() * 0.3;
          k.box(
            0.006,
            y0 + r * 0.085,
            z + (r % 2) * 0.1,
            0.012,
            0.072,
            0.21,
            [0.5 * t, 0.24 * t, 0.17 * t],
            {
              layer: 'decal',
            },
          );
        }
      }
    },
  },
  {
    id: 'manifesto-garage',
    name: 'Manifesto attaccato col nastro',
    cat: 'garage',
    variants: ['macchina', 'sole', 'mare', 'lotta'],
    build(k) {
      // davanti = +x, centro a 1,65 m; disegni nostri a campiture, niente scritte
      const Y = 1.65;
      const at = (y: number, z: number, h: number, w: number, c: RGB, n: number, rot = 0) =>
        k.box(0.004 + n * 0.004, Y + y, z, 0.004, h, w, c, { layer: 'decal', rot: [rot, 0, 0] });
      const disc = (y: number, z: number, r: number, c: RGB, n: number) =>
        k.cyl(0.004 + n * 0.004, Y + y, z, r, 0.004, c, {
          layer: 'decal',
          rot: [0, 0, Math.PI / 2],
        });
      const PAPER: RGB = [0.86, 0.81, 0.66];
      const RED: RGB = [0.7, 0.16, 0.12];
      const DARK: RGB = [0.14, 0.13, 0.16];
      at(0, 0, 0.8, 0.58, PAPER, 0);
      if (k.variant === 'macchina') {
        at(0.06, 0, 0.6, 0.5, [0.9, 0.6, 0.2], 1);
        disc(0.16, 0.06, 0.15, [0.96, 0.85, 0.5], 2);
        at(-0.07, 0, 0.09, 0.42, RED, 3);
        at(0.01, 0.01, 0.09, 0.22, RED, 3);
        at(0.01, 0.01, 0.06, 0.17, [0.7, 0.8, 0.82], 4);
        for (const z of [-0.13, 0.13]) disc(-0.12, z, 0.045, DARK, 4);
        at(-0.31, 0, 0.05, 0.4, RED, 1);
      } else if (k.variant === 'sole') {
        at(0.04, 0, 0.66, 0.5, RED, 1);
        for (let i = 0; i < 8; i++)
          at(0.06, 0, 0.46, 0.035, [0.92, 0.72, 0.2], 2, (i * Math.PI) / 8);
        disc(0.06, 0, 0.12, [0.95, 0.82, 0.35], 3);
      } else if (k.variant === 'mare') {
        at(0.14, 0, 0.44, 0.5, [0.55, 0.75, 0.82], 1);
        at(-0.2, 0, 0.26, 0.5, [0.14, 0.34, 0.5], 1);
        disc(0.2, -0.12, 0.07, [0.96, 0.88, 0.6], 2);
        at(0.04, 0.06, 0.22, 0.02, DARK, 3);
        at(0.06, 0.0, 0.16, 0.1, C.white, 2);
        at(-0.08, 0.05, 0.05, 0.22, RED, 3);
      } else {
        // due lottatori di trânta presi per la cintura
        at(0.04, 0, 0.66, 0.5, [0.3, 0.42, 0.3], 1);
        for (const s of [-1, 1]) {
          disc(0.2, s * 0.1, 0.05, [0.85, 0.62, 0.46], 3);
          at(0.05, s * 0.1, 0.22, 0.11, s < 0 ? RED : C.white, 2, s * 0.35);
          at(-0.15, s * 0.14, 0.2, 0.06, DARK, 2, -s * 0.15);
          at(0.08, 0, 0.04, 0.2, [0.85, 0.62, 0.46], 3, s * 0.3);
        }
      }
      for (const y of [-0.38, 0.38])
        for (const z of [-0.27, 0.27])
          at(y, z, 0.05, 0.09, [0.78, 0.72, 0.5], 5, 0.7 * Math.sign(y * z));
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
    build(k) {
      if (k.variant === 'strisciate') {
        // due strisce di gomme lungo x, interrotte e un po' storte
        for (const s of [-1, 1])
          for (let x = -k.n / 2; x < k.n / 2; x += 0.42) {
            if (k.rnd() < 0.22) continue;
            const t = 0.8 + k.rnd() * 0.35;
            k.box(
              x + 0.2,
              0.033,
              s * 0.71 + Math.sin(x * 0.9) * 0.05,
              0.4,
              0.005,
              0.13 + k.rnd() * 0.05,
              [0.27 * t, 0.245 * t, 0.215 * t],
              { layer: 'decal', rot: [0, (k.rnd() - 0.5) * 0.06, 0] },
            );
          }
      } else if (k.variant === 'cartacce') {
        const at = () => [(k.rnd() - 0.5) * 2 * k.n, (k.rnd() - 0.5) * 2 * k.n] as const;
        for (let i = 0; i < 9; i++) {
          const [x, z] = at(); // mozziconi
          k.box(x, 0.04, z, 0.045, 0.012, 0.012, i % 3 ? C.linen : [0.7, 0.45, 0.25], {
            rot: [0, k.rnd() * 3, 0],
          });
        }
        for (let i = 0; i < 2; i++) {
          const [x, z] = at(); // fogli di giornale
          const yaw = k.rnd() * 3;
          k.box(x, 0.036 + i * 0.002, z, 0.3, 0.005, 0.42, [0.58, 0.55, 0.46], {
            layer: 'decal',
            rot: [0, yaw, 0],
          });
          k.box(x, 0.04 + i * 0.002, z, 0.2, 0.004, 0.14, [0.34, 0.33, 0.3], {
            layer: 'decal',
            rot: [0, yaw, 0],
          });
        }
        for (let i = 0; i < 3; i++) {
          const [x, z] = at(); // carta appallottolata
          k.blob(x, 0.06, z, 0.04, 0.032, 0.036, [0.7, 0.66, 0.55]);
        }
        const [bx, bz] = at(); // una bottiglia rotolata lì
        const rot: [number, number, number] = [Math.PI / 2, 0, 0.7];
        k.cyl(bx, 0.07, bz, 0.036, 0.2, [0.16, 0.26, 0.14], { rot });
      } else {
        // terra e unto, poco più scuri del cemento
        for (let i = 0; i < 7; i++) {
          const a = k.rnd() * Math.PI * 2,
            d = k.n * Math.sqrt(k.rnd()) * 0.8;
          const t = 1.02 - i * 0.03;
          const c: RGB = [0.305 * t, 0.275 * t, 0.235 * t];
          splat(k, Math.cos(a) * d, Math.sin(a) * d, 0.25 + k.rnd() * 0.35, c, 0.0325 + i * 0.0006);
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
    build(k) {
      const spot = (y: number, z: number, h: number, w: number, c: RGB, i: number) =>
        k.blob(0.004 + i * 0.0006, y, z, 0.004, h, w, c, { layer: 'decal' });
      if (k.variant === 'muffa') {
        for (let i = 0; i < 16; i++) {
          const t = 0.75 + k.rnd() * 0.35;
          spot(
            0.06 + k.rnd() * k.rnd() * 0.75,
            (k.rnd() - 0.5) * k.n,
            0.06 + k.rnd() * 0.14,
            0.1 + k.rnd() * 0.22,
            i % 3 ? [0.24 * t, 0.22 * t, 0.18 * t] : [0.2 * t, 0.24 * t, 0.17 * t],
            i,
          );
        }
        return;
      }
      // un alone di umido sotto il soffitto, da cui cola ruggine
      for (let i = 0; i < 7; i++)
        spot(2.4 - k.rnd() * 0.2, (k.rnd() - 0.5) * k.n * 0.8, 0.14, 0.26, [0.49, 0.445, 0.36], i);
      for (let i = 0; i < 9; i++) {
        const z = (k.rnd() - 0.5) * k.n;
        const h = 0.3 + k.rnd() * 0.9;
        const t = 0.8 + k.rnd() * 0.3;
        k.box(
          0.01,
          2.5 - h / 2,
          z,
          0.005,
          h,
          0.025 + k.rnd() * 0.05,
          [0.38 * t, 0.3 * t, 0.2 * t],
          {
            layer: 'decal',
          },
        );
      }
    },
  },
  {
    id: 'ragnatela',
    name: 'Ragnatela nell’angolo del soffitto',
    cat: 'garage',
    build(k) {
      // origine nell'angolo in alto; si allarga verso +x e +z, e scende
      const c: RGB = [0.6, 0.59, 0.54];
      const R = 0.42;
      for (let i = 0; i < 5; i++) {
        const a = (i / 4) * (Math.PI / 2);
        k.box((Math.cos(a) * R) / 2, -0.12, (Math.sin(a) * R) / 2, R, 0.004, 0.004, c, {
          rot: [0, -a, -0.5],
        });
      }
      for (const r of [0.16, 0.27, 0.38])
        for (let i = 0; i < 4; i++) {
          const a = ((i + 0.5) / 4) * (Math.PI / 2);
          k.box(Math.cos(a) * r, -0.02 - r * 0.5, Math.sin(a) * r, 0.004, 0.004, r * 0.39, c, {
            rot: [0, -a, 0],
          });
        }
    },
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
