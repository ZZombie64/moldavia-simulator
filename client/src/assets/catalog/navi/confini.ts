import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// Navi, i confini della città (Davide, 18 dicembre): quello che chiude i bordi dove finiscono le strade, così chi
// gioca non sale sulle colline intorno. Posti di blocco della milizia, barriere, recinzioni, container e macerie.
// Davanti +x, origine a terra al centro del pezzo (dove no, lo dice il pezzo).

const RED: RGB = [0.55, 0.08, 0.06];
const RED_FADED: RGB = [0.48, 0.2, 0.17];
const WHITE: RGB = [0.88, 0.87, 0.82];
const WHITE_FADED: RGB = [0.7, 0.68, 0.62];
const CONC: RGB = [0.6, 0.59, 0.55];
const CONC_D: RGB = [0.46, 0.45, 0.42];
const IRON: RGB = [0.24, 0.25, 0.27];
const RUST: RGB = [0.48, 0.3, 0.2];
const WOOD: RGB = [0.36, 0.25, 0.16];
const MILITIA: RGB = [0.42, 0.5, 0.55];
const MILITIA_D: RGB = [0.3, 0.36, 0.4];
const GLASS: RGB = [0.5, 0.6, 0.65];
const BEACON_OFF: RGB = [0.08, 0.14, 0.35];
const WIRE: RGB = [0.34, 0.35, 0.35];
const DIRT: RGB = [0.32, 0.25, 0.18];
const DIRT_D: RGB = [0.24, 0.19, 0.14];

/** colori dei container, uno per variante */
const CONTAINER: Record<string, RGB> = {
  rosso: [0.42, 0.1, 0.07],
  blu: [0.1, 0.18, 0.35],
  verde: [0.16, 0.3, 0.18],
  ruggine: [0.45, 0.25, 0.13],
};

/** le lettere del cartello, cinque righe come in porto.ts */
const FONT: Record<string, string[]> = {
  S: ['XXX', 'X..', 'XXX', '..X', 'XXX'],
  T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
  O: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
  P: ['XXX', 'X.X', 'XXX', 'X..', 'X..'],
};

export const CONFINI = defineAssets([
  {
    // il cavalletto della milizia: due assi lunghe 2.4 lungo z, quella di sopra a strisce bianche e rosse, su due
    // gambe a cavalletto per lato
    id: 'transenna-milizia',
    name: 'Transenna della milizia a strisce bianche e rosse',
    cat: 'strada',
    build(k) {
      const L = 2.4;
      // l'asse di sopra, a strisce da 40 cm
      for (let i = 0; i < 6; i++) {
        const z0 = -L / 2 + i * 0.4;
        k.block(-0.03, 0.03, 0.85, 1.1, z0, z0 + 0.4, i % 2 ? RED : WHITE);
      }
      // l'asse di sotto, di legno
      k.block(-0.025, 0.025, 0.45, 0.6, -L / 2 + 0.15, L / 2 - 0.15, WOOD);
      // le gambe a cavalletto, aperte verso ±x, con la traversa in basso
      for (const z of [-L / 2 + 0.12, L / 2 - 0.12]) {
        for (const s of [-1, 1])
          k.box(s * 0.12, 0.52, z, 0.05, 1.08, 0.06, WOOD, { rot: [0, 0, s * 0.22] });
        k.block(-0.2, 0.2, 0.2, 0.25, z - 0.03, z + 0.03, WOOD);
      }
      k.collider(0, 0.55, 0, 0.5, 1.1, L);
    },
  },
  {
    // la barriera di cemento tipo jersey, lunga 3 lungo z: piede largo 0.6, fianchi che salgono stretti fino a 0.25
    // in cima. Spigoli sbeccati e una striscia bianca e rossa quasi andata via
    id: 'new-jersey',
    name: 'Barriera di cemento tipo jersey, 3 m',
    cat: 'strada',
    build(k) {
      const L = 3;
      k.block(-0.3, 0.3, 0, 0.15, -L / 2, L / 2, CONC);
      k.block(-0.125, 0.125, 0.15, 0.85, -L / 2, L / 2, CONC);
      // i fianchi inclinati, dal piede alla parte dritta
      for (const s of [-1, 1])
        k.box(s * 0.19, 0.36, 0, 0.1, 0.46, L, CONC, { rot: [0, 0, s * 0.3] });
      // le sbeccature: pezzi più scuri sugli spigoli
      k.block(0.1, 0.13, 0.7, 0.85, -1.2, -0.95, CONC_D);
      k.block(-0.13, -0.1, 0.78, 0.85, 0.4, 0.75, CONC_D);
      k.block(0.27, 0.31, 0.05, 0.15, 1.0, 1.35, CONC_D);
      k.block(-0.12, 0.12, 0.83, 0.86, 1.3, 1.5, CONC_D);
      // la striscia sbiadita sui due fianchi dritti, a tratti
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const z0 = -L / 2 + 0.3 + i * 0.6;
          k.block(s * 0.126, s * 0.132, 0.6, 0.72, z0, z0 + 0.55, i % 2 ? RED_FADED : WHITE_FADED, {
            layer: 'decal',
          });
        }
      // i fori per sollevarla
      for (const z of [-0.9, 0.9]) k.block(-0.3, 0.3, 0.04, 0.1, z - 0.08, z + 0.08, CONC_D);
      k.collider(0, 0.425, 0, 0.6, 0.85, L);
    },
  },
  {
    // la sbarra del posto di blocco, abbassata: il palo col contrappeso a z=0, la sbarra a strisce lunga 6.5 verso
    // +z a un metro da terra, il cavalletto d'appoggio in fondo
    id: 'sbarra-blocco',
    name: 'Sbarra del posto di blocco, abbassata',
    cat: 'strada',
    build(k) {
      const L = 6.5,
        Y = 1;
      k.block(-0.3, 0.3, 0, 0.12, -0.3, 0.3, CONC);
      k.block(-0.1, 0.1, 0.12, 1.15, -0.1, 0.1, MILITIA_D);
      // il perno e il contrappeso dietro, verso -z
      k.cyl(0, Y, 0, 0.08, 0.3, IRON, { rot: [0, 0, Math.PI / 2] });
      k.block(-0.06, 0.06, Y - 0.04, Y + 0.04, -0.7, 0, IRON);
      k.block(-0.12, 0.12, Y - 0.18, Y + 0.12, -0.75, -0.45, IRON);
      // la sbarra a strisce da mezzo metro
      for (let i = 0; i < 13; i++) {
        const z0 = 0.05 + (i * (L - 0.05)) / 13;
        k.block(-0.05, 0.05, Y - 0.05, Y + 0.05, z0, z0 + (L - 0.05) / 13, i % 2 ? WHITE : RED);
      }
      // il cavalletto in fondo: palo con la forcella
      k.post(0, 0, L - 0.25, 0.04, Y - 0.05, IRON);
      for (const s of [-1, 1])
        k.block(s * 0.08 - 0.015, s * 0.08 + 0.015, Y - 0.1, Y + 0.08, L - 0.3, L - 0.2, IRON);
      k.block(-0.2, 0.2, 0, 0.04, L - 0.4, L - 0.1, IRON);
      k.collider(0, 0.6, -0.2, 0.6, 1.2, 1.1);
      k.collider(0, 0.55, L / 2, 0.3, 1.1, L);
    },
  },
  {
    // il casotto del posto di blocco, 2.4 × 2.4, grigio-azzurro: finestre su tre lati, la porta su -x, il tetto
    // piatto che sporge e il lampeggiante blu (spento) sopra
    id: 'garitta-milizia',
    name: 'Garitta della milizia al posto di blocco',
    cat: 'strada',
    build(k) {
      const H = 2.45,
        W = 1.2;
      k.block(-W, W, 0, H, -W, W, MILITIA);
      // lo zoccolo più scuro
      k.block(-W - 0.02, W + 0.02, 0, 0.35, -W - 0.02, W + 0.02, MILITIA_D);
      // le finestre: davanti (+x) larga, sui fianchi (±z) più piccole, col davanzale
      k.block(W - 0.01, W + 0.02, 1.1, 2.05, -0.85, 0.85, GLASS, { layer: 'glass' });
      k.block(W, W + 0.1, 1.03, 1.1, -0.95, 0.95, MILITIA_D);
      for (const s of [-1, 1]) {
        k.block(-0.3, 0.9, 1.1, 2.05, s * (W - 0.01), s * (W + 0.02), GLASS, { layer: 'glass' });
        k.block(-0.4, 1.0, 1.03, 1.1, s * W, s * (W + 0.1), MILITIA_D);
      }
      // la porta su -x, con la maniglia
      k.block(-W - 0.03, -W, 0.05, 2.1, -0.45, 0.45, MILITIA_D);
      k.block(-W - 0.08, -W - 0.03, 1.0, 1.05, 0.25, 0.35, IRON);
      // il tetto piatto sporgente
      k.block(-W - 0.25, W + 0.25, H, H + 0.15, -W - 0.25, W + 0.25, CONC_D);
      // il lampeggiante sul tetto: base e cupola blu spenta
      k.post(0, H + 0.15, 0, 0.12, 0.06, IRON);
      k.post(0, H + 0.21, 0, 0.09, 0.16, BEACON_OFF, { layer: 'glass' });
      // la scritta no: solo la fascia bianca sotto il tetto
      k.block(-W - 0.01, W + 0.01, 2.2, 2.3, -W - 0.01, W + 0.01, WHITE);
      k.collider(0, 1.3, 0, 2.4, 2.6, 2.4);
    },
  },
  {
    // un pezzo di recinzione di rete lungo 4 (da z=-2 a z=+2), alta 2.4: un palo di cemento a z=-2 (quello dopo
    // lo mette il pezzo dopo), la rete a fili e tre fili spinati in cima sul braccio piegato verso +x
    id: 'recinzione-rete',
    name: 'Recinzione di rete col filo spinato, 4 m',
    cat: 'strada',
    build(k) {
      const L = 4,
        H = 2.4;
      k.block(-0.08, 0.08, 0, H, -2 - 0.08, -2 + 0.08, CONC);
      // il braccio inclinato verso +x, coi tre fili spinati
      k.box(0.2, H + 0.22, -2, 0.05, 0.6, 0.05, CONC_D, { rot: [0, 0, -0.73] });
      for (const [x, y] of [
        [0.07, H + 0.07],
        [0.2, H + 0.22],
        [0.33, H + 0.37],
      ] as const)
        k.box(x, y, 0, 0.02, 0.02, L, WIRE);
      // la rete: fili verticali e orizzontali
      for (let i = 0; i < 6; i++) {
        const z = -2 + ((i + 0.5) * L) / 6;
        k.box(0, H / 2, z, 0.025, H, 0.025, WIRE);
      }
      for (let i = 0; i < 5; i++) {
        const y = 0.1 + (i * (H - 0.15)) / 4;
        k.box(0, y, 0, 0.025, 0.025, L, WIRE);
      }
      k.collider(0, 1.3, 0, 0.2, 2.6, L);
    },
  },
  {
    // il container da nave, 6.1 × 2.44 × 2.6: lamiera ondulata a costole sui fianchi, le porte su +x con le
    // sbarre di chiusura e le maniglie
    id: 'container',
    name: 'Container da nave',
    cat: 'strada',
    variants: ['rosso', 'blu', 'verde', 'ruggine'],
    build(k) {
      const L = 6.1,
        W = 1.22,
        H = 2.6;
      const col = CONTAINER[k.variant] ?? CONTAINER.rosso!;
      const dark: RGB = [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7];
      k.block(-L / 2, L / 2, 0, H, -W, W, col);
      // le costole della lamiera sui fianchi
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const x = -L / 2 + 0.5 + (i * (L - 1)) / 5;
          k.block(x - 0.15, x + 0.15, 0.12, H - 0.12, s * W, s * (W + 0.04), col);
        }
      // i correnti in alto e in basso, i quattro montanti d'angolo
      for (const y of [0, H - 0.12]) k.block(-L / 2, L / 2, y, y + 0.12, -W - 0.05, W + 0.05, dark);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          k.block(sx * (L / 2) - 0.12, sx * (L / 2) + 0.02, 0, H, sz * W - 0.1, sz * W + 0.1, dark);
      // le due ante su +x
      for (const s of [-1, 1])
        k.block(L / 2, L / 2 + 0.03, 0.15, H - 0.15, s * 0.02, s * (W - 0.1), col);
      // le sbarre di chiusura con le maniglie
      for (const z of [-0.85, -0.35, 0.35, 0.85]) {
        k.block(L / 2 + 0.03, L / 2 + 0.07, 0.15, H - 0.15, z - 0.025, z + 0.025, IRON);
        k.block(L / 2 + 0.07, L / 2 + 0.11, 1.05, 1.12, z - 0.02, z + 0.18, IRON);
      }
      // la ruggine colata, sul container arrugginito
      if (k.variant === 'ruggine')
        for (const [x, s] of [
          [-1.6, 1],
          [0.9, -1],
          [2.2, 1],
        ] as const)
          k.block(x - 0.35, x + 0.35, 0.5, H - 0.2, s * (W + 0.045), s * (W + 0.05), RUST, {
            layer: 'decal',
          });
      k.collider(0, H / 2, 0, L, H, 2 * W);
    },
  },
  {
    // il cartello rotondo dell'alt, rosso col bordo bianco e STOP a lettere bianche, su un palo alto 2.2. Guarda +x
    id: 'cartello-alt',
    name: 'Cartello dell\u2019alt, STOP',
    cat: 'strada',
    build(k) {
      const R = 0.42,
        Y = 2.2 - R;
      const px = 0.04;
      k.post(-0.06, 0, 0, 0.035, 2.2 - 0.05, IRON);
      // il disco: bordo bianco dietro, rosso davanti
      k.cyl(0, Y, 0, R, 0.02, WHITE, { rot: [0, 0, Math.PI / 2] });
      k.cyl(0.012, Y, 0, R - 0.05, 0.02, RED, { rot: [0, 0, Math.PI / 2] });
      // le lettere, una scatola per ogni tratto di quadretti pieni in una riga; si leggono da +x, la prima verso +z
      const word = 'STOP';
      const cols = 1 + word.length * 4;
      const w = cols * px;
      [...word].forEach((ch, i) => {
        FONT[ch]!.forEach((row, r) => {
          const y = Y + 2 * px - r * px;
          let c = 0;
          while (c < row.length) {
            if (row[c] !== 'X') {
              c++;
              continue;
            }
            let e = c;
            while (e < row.length && row[e] === 'X') e++;
            // da colonna c a colonna e (esclusa), contate da +z verso -z
            const zA = w / 2 - px * (1 + i * 4 + c);
            const zB = w / 2 - px * (1 + i * 4 + e);
            k.box(0.03, y, (zA + zB) / 2, 0.01, px, zA - zB, WHITE);
            c = e;
          }
        });
      });
      k.collider(-0.06, 1.1, 0, 0.15, 2.2, 0.15);
    },
  },
  {
    // il mucchio di terra e macerie del cantiere, ~5 × 4, alto 1.6: terra a blob, pezzi di cemento rotto e il
    // tondino che spunta
    id: 'cumulo-macerie',
    name: 'Cumulo di terra e macerie di cantiere',
    cat: 'strada',
    build(k) {
      k.blob(0, 0, 0, 2.5, 1.6, 2, DIRT);
      k.blob(-1.3, 0, 0.9, 1.2, 0.9, 1.1, DIRT_D);
      k.blob(1.4, 0, -0.8, 1.1, 0.8, 1.2, DIRT_D);
      k.blob(0.6, 0.9, 0.5, 0.9, 0.6, 0.8, DIRT);
      // i pezzi di cemento rotto, storti
      k.box(0.9, 1.2, -0.2, 0.9, 0.3, 0.6, CONC, { rot: [0.3, 0.5, 0.25] });
      k.box(-0.8, 1.15, -0.5, 0.7, 0.25, 0.8, CONC_D, { rot: [-0.2, 1.1, 0.35] });
      k.box(1.9, 0.35, 1.2, 0.8, 0.3, 0.5, CONC, { rot: [0.1, -0.6, -0.4] });
      k.box(-2.0, 0.3, -1.1, 0.6, 0.35, 0.6, CONC_D, { rot: [0.25, 0.4, 0.2] });
      k.box(0.2, 1.5, 0.1, 0.5, 0.2, 0.4, CONC_D, { rot: [0.4, 0.2, -0.3] });
      // il tondino arrugginito che spunta dal cemento
      k.cyl(0.95, 1.6, -0.15, 0.015, 1.1, RUST, { rot: [0.5, 0, -0.6] });
      k.cyl(1.1, 1.5, -0.35, 0.015, 0.9, RUST, { rot: [-0.4, 0, -0.9] });
      k.cyl(-0.7, 1.45, -0.4, 0.015, 0.8, RUST, { rot: [0.7, 0, 0.5] });
      // qualche mattone sparso ai piedi
      k.box(2.3, 0.06, -0.3, 0.25, 0.12, 0.12, RED_FADED, { rot: [0, 0.7, 0] });
      k.box(-1.6, 0.06, 1.7, 0.25, 0.12, 0.12, RED_FADED, { rot: [0, -0.4, 0] });
      // in mezzo alto 1.6, ai lati più basso
      k.collider(0, 0.8, 0, 2.8, 1.6, 2.6);
      k.collider(0, 0.4, 0, 4.6, 0.8, 3.6);
      k.collider(0, 0.2, 0, 5, 0.4, 4);
    },
  },
]);
