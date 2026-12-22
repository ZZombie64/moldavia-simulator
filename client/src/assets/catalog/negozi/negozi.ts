import { defineAssets, type Kit } from '../../kit';
import { hasModel } from '../../models';
import type { RGB } from '../../../render/clay';

// I negozi del quartiere (per ora lo Sputnik, il minimarket sul viale): quello che hanno solo loro.
// Lo Sputnik è un padiglione di lamiera grigia con la fascia blu, come i negozi di paese di quegli anni:
// vetrine coi cartelloni dipinti, la porta azzurra fra due pannelli bianchi, l'insegna rossa sopra la
// porta, gli scalini e la ringhiera rossa. Dentro banchi frigo col vetro, scaffali rossi pieni e la cassa
// con la bilancia. Guscio e pezzi sono fatti in Blender (blender/<id>/, script in blender/sputnik/sputnik.py);
// la merce sugli scaffali e nei banchi la mette il codice, diversa per ogni mobile.

const RED: RGB = [0.7, 0.12, 0.1];

/** merce sugli scaffali e nei banchi: scatole, barattoli, bottiglie, sacchetti di tanti colori */
const GOODS: RGB[] = [
  [0.85, 0.2, 0.12],
  [0.92, 0.75, 0.2],
  [0.95, 0.55, 0.15],
  [0.2, 0.45, 0.8],
  [0.25, 0.6, 0.3],
  [0.9, 0.88, 0.8],
  [0.55, 0.22, 0.15],
  [0.75, 0.35, 0.55],
];
/** etichette e tappi: carta chiara, o scura sulla merce già chiara */
const labelOn = (c: RGB): RGB =>
  c[0] + c[1] + c[2] > 2.2 ? [0.25, 0.4, 0.65] : [0.95, 0.93, 0.84];
const pickGood = (k: Kit) => GOODS[Math.floor(k.rnd() * GOODS.length)]!;

export const NEGOZI = defineAssets([
  {
    id: 'sputnik',
    name: 'Lo Sputnik: guscio di lamiera (fuori), dentro, e la porta chiusa con le luci spente (chiuso)',
    cat: 'mercato',
    variants: ['fuori', 'dentro', 'chiuso'],
    // in Blender (blender/sputnik/): origine al centro della pianta (MARKET in shared), facciata verso -z.
    // world/city/market.ts mette «fuori» col resto della città, «dentro» con le case, «chiuso» di notte
    build: (k) => k.model('sputnik'),
  },
  {
    id: 'insegna-sputnik',
    name: 'Insegna dello Sputnik: tabella rossa sopra la porta, «СПУТНИК» in bianco',
    cat: 'mercato',
    // fatta in Blender (blender/insegna-sputnik/): origine al centro del bordo basso, davanti (+x) la strada
    build: (k) => k.model('insegna-sputnik'),
  },
  {
    id: 'vetrina-sputnik',
    name: 'Vetrina dello Sputnik col cartellone dipinto (varianti: carne, prodotti, gelati)',
    cat: 'mercato',
    variants: ['carne', 'prodotti', 'gelati'],
    // in Blender (blender/vetrina-sputnik/): origine al centro del davanzale, sul muro, davanti (+x) fuori;
    // larga 2,6, alta 1,9, il cartellone acceso dietro il vetro
    build: (k) => k.model('vetrina-sputnik'),
  },
  {
    id: 'porta-sputnik',
    name: 'Porta del negozio: anta azzurra fra due pannelli bianchi, sopraluce a vetri',
    cat: 'mercato',
    // in Blender (blender/porta-sputnik/): origine al centro della soglia, sul filo del muro; passaggio
    // largo 1,4 e alto 2,3, l'anta azzurra spalancata verso dentro contro il muro dalla parte +z
    build: (k) => k.model('porta-sputnik'),
  },
  {
    id: 'ringhiera-rossa',
    name: 'Ringhiera di tubo rosso, coi ferri a zig-zag (variante: lunghezza in metri)',
    cat: 'mercato',
    build(k) {
      // origine a terra al centro, lunga lungo z. Le lunghezze dello Sputnik sono fatte in Blender
      // (blender/ringhiera-rossa/ringhiera-rossa-<metri>.glb); le altre qui
      if (k.variant && hasModel('ringhiera-rossa', k.variant)) return k.model('ringhiera-rossa');
      const L = Number(k.variant) || 2;
      const H = 0.95;
      for (const s of [-1, 1]) k.post(0, 0, s * (L / 2 - 0.03), 0.025, H, RED);
      for (const y of [0.12, H]) k.cyl(0, y, 0, 0.02, L, RED, { rot: [Math.PI / 2, 0, 0] });
      const n = Math.max(1, Math.round(L / 0.5));
      const step = L / n;
      const len = Math.hypot(step, H - 0.12);
      const tilt = Math.atan2(step, H - 0.12);
      for (let i = 0; i < n; i++)
        k.cyl(0, (H + 0.12) / 2, -L / 2 + step * (i + 0.5), 0.012, len, RED, {
          rot: [i % 2 ? tilt : -tilt, 0, 0],
        });
    },
  },
  {
    id: 'banco-frigo',
    name: 'Banco frigo con la cornice cromata: zoccolo rosso, merce in vista, lungo 2 m',
    cat: 'mercato',
    build(k) {
      // in Blender (blender/banco-frigo/): davanti (+x) i clienti, lungo z 2 m, profondo 0,9. La merce
      // sul piano cambia da banco a banco: la mette il codice, in due file
      k.model('banco-frigo');
      for (let i = 0; i < 18; i++) {
        const z = -0.88 + (i % 9) * 0.22;
        const x = i < 9 ? 0.18 : -0.05;
        const c = pickGood(k);
        if (k.rnd() < 0.5) {
          // un pezzo intero sulla vaschetta, con la fetta tagliata davanti
          k.block(x - 0.085, x + 0.085, 0.845, 0.855, z - 0.085, z + 0.085, [0.9, 0.9, 0.88]);
          k.block(x - 0.07, x + 0.05, 0.855, 0.92, z - 0.07, z + 0.07, c);
          k.block(x + 0.055, x + 0.07, 0.855, 0.905, z - 0.065, z + 0.065, labelOn(c));
        } else
          for (let j = 0; j < 3; j++) k.blob(x, 0.88, z - 0.06 + j * 0.06, 0.04, 0.04, 0.035, c);
      }
    },
  },
  {
    id: 'scaffale-alimentari',
    name: 'Scaffale a muro rosso, pieno di barattoli, pacchi e bottiglie, lungo 2,4 m (variante: basso)',
    cat: 'mercato',
    // basso: alto 95 cm, sta sotto le vetrine
    variants: ['alto', 'basso'],
    build(k) {
      // davanti (+x) la stanza, dietro il muro; profondo 0,35
      // il mobile è in Blender (blender/scaffale-alimentari/, coi collisori); la merce la mette il codice
      const low = k.variant === 'basso';
      k.model('scaffale-alimentari');
      for (let s = 0; s < (low ? 2 : 5); s++) {
        const y = low ? 0.06 + s * 0.42 : 0.45 + s * 0.42;
        // una fila di roba diversa per ripiano, scelta col seme del mobile
        const kind = Math.floor(k.rnd() * 4);
        let z = -1.12;
        while (z < 1.05) {
          const c = pickGood(k);
          if (kind === 0) {
            // barattoli
            k.post(0.02, y + 0.03, z + 0.05, 0.045, 0.13, c);
            k.post(0.02, y + 0.16, z + 0.05, 0.047, 0.02, [0.75, 0.6, 0.25]);
            k.post(0.02, y + 0.06, z + 0.05, 0.053, 0.065, labelOn(c));
            z += 0.11;
          } else if (kind === 1) {
            // pacchi di pasta e biscotti
            const w = 0.12 + k.rnd() * 0.08;
            k.block(-0.08, 0.1, y + 0.03, y + 0.27, z, z + w, c);
            // sul davanti l'etichetta e una riga col nome
            k.block(0.1, 0.114, y + 0.09, y + 0.2, z + 0.02, z + w - 0.02, labelOn(c));
            k.block(0.112, 0.126, y + 0.15, y + 0.175, z + 0.035, z + w - 0.035, c);
            z += w + 0.02;
          } else if (kind === 2) {
            // bottiglie
            k.post(0.02, y + 0.03, z + 0.04, 0.035, 0.24, c);
            k.post(0.02, y + 0.27, z + 0.04, 0.014, 0.06, c);
            k.post(0.02, y + 0.33, z + 0.04, 0.017, 0.015, [0.8, 0.7, 0.35]);
            k.post(0.02, y + 0.09, z + 0.04, 0.043, 0.09, labelOn(c));
            z += 0.09;
          } else {
            // sacchetti
            k.blob(0.02, y + 0.12, z + 0.08, 0.08, 0.1, 0.08, c);
            // il collo legato e il cartellino
            k.blob(0.02, y + 0.225, z + 0.08, 0.035, 0.025, 0.045, c);
            k.block(0.096, 0.114, y + 0.09, y + 0.14, z + 0.05, z + 0.11, labelOn(c));
            z += 0.17;
          }
        }
      }
    },
  },
  {
    id: 'cassa-bilancia',
    name: 'Bancone bianco della cassa, con la bilancia e il registratore',
    cat: 'mercato',
    build(k) {
      // in Blender (blender/cassa-bilancia/): davanti (+x) i clienti, dietro chi sta alla cassa; lungo z, 2,4 m.
      // Le caramelle nei vasi cambiano colore
      k.model('cassa-bilancia');
      for (const z of [0.9, 1.05]) {
        k.post(0.15, 0.96, z, 0.06, 0.2, [0.75, 0.84, 0.86]);
        k.blob(0.15, 1.04, z, 0.05, 0.06, 0.05, pickGood(k));
      }
    },
  },
  {
    id: 'plafoniera',
    name: 'Plafoniera quadrata accesa, da soffitto',
    cat: 'mercato',
    // in Blender (blender/plafoniera/): origine sul soffitto, pende in giù
    build: (k) => k.model('plafoniera'),
  },
  {
    id: 'aiuola-sassi',
    name: 'Aiuola bordata di sassi imbiancati, con due vasi bianchi in fondo',
    cat: 'mercato',
    // in Blender (blender/aiuola-sassi/): lunga lungo z (4 m), larga 0,7, i vasi oltre il capo +z
    build: (k) => k.model('aiuola-sassi'),
  },
]);
