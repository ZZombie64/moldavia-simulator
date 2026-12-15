import type { RGB } from '../../../render/clay';
import { C, defineAssets, type Kit } from '../../kit';

// Le borse dell'inventario, aperte e viste dall'alto: la roba ci cade dentro con la fisica
// (items/inventory.ts). Origine al centro del fondo, x larghezza, z profondità, aperte in alto.

/** misure interne (m) di ogni borsa: le pareti e i collisori dell'inventario vengono da qui */
export const BAGS = {
  tasca: { w: 0.3, d: 0.26, h: 0.16 },
  'tasca-interna': { w: 0.18, d: 0.4, h: 0.14 },
  // le borse sono un quinto più strette e un po' più basse di prima (c'era troppo spazio); il pezzo più lungo
  // (0,42 m, il videoregistratore: le misure sono size in shared/src/items.ts) ci sta ancora in sacco, borsone,
  // carrello e zaino (di traverso), quelli fino a 0,30 anche nel sacchetto
  sacco: { w: 0.45, d: 0.32, h: 0.26 },
  // il borsone un filo più piccolo ancora (Phil, 15 dicembre)
  borsone: { w: 0.65, d: 0.38, h: 0.28 },
  sacchetto: { w: 0.34, d: 0.24, h: 0.2 },
  carrello: { w: 0.58, d: 0.37, h: 0.34 },
  zaino: { w: 0.4, d: 0.29, h: 0.31 },
  astuccio: { w: 0.34, d: 0.12, h: 0.09 },
} as const;
export type BagLook = keyof typeof BAGS;

const T = 0.035; // spessore della stoffa

/** fondo e quattro pareti, il bordo arrotondato in cima, la cerniera aperta sui lati lunghi */
function sack(k: Kit, look: BagLook, outer: RGB, inner: RGB, trim: RGB, zip = true) {
  const { w, d, h } = BAGS[look];
  const hw = w / 2,
    hd = d / 2;
  k.block(-hw - T, hw + T, -T, 0, -hd - T, hd + T, inner);
  for (const s of [-1, 1]) {
    k.block(-hw - T, hw + T, 0, h, s * hd, s * (hd + T), outer); // davanti e dietro
    k.block(s * hw, s * (hw + T), 0, h, -hd - T, hd + T, outer); // fianchi
    // dentro un po' più scuro, si vede la fodera
    k.block(-hw, hw, 0, h - 0.01, s * hd - s * 0.004, s * hd, inner);
    k.block(s * hw - s * 0.004, s * hw, 0, h - 0.01, -hd, hd, inner);
    // bordo morbido in cima
    k.box(0, h, s * (hd + T / 2), w + T * 2, 0.03, T + 0.012, trim);
    k.box(s * (hw + T / 2), h, 0, T + 0.012, 0.03, d + T * 2, trim);
    if (zip) {
      // cerniera aperta: due nastri coi dentini sul bordo lungo, il cursore da una parte
      k.box(0, h + 0.017, s * (hd + T / 2), w, 0.006, 0.018, C.black);
      for (let i = 0; i < Math.floor(w / 0.025); i++)
        k.box(-hw + 0.012 + i * 0.025, h + 0.021, s * (hd + T / 2), 0.008, 0.004, 0.014, C.chrome);
    }
  }
  if (zip) k.box(hw - 0.04, h + 0.03, hd + T / 2, 0.03, 0.02, 0.05, C.chrome);
  // angoli smussati
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) k.cyl(sx * (hw + T / 2), h / 2, sz * (hd + T / 2), T * 0.9, h, outer);
}

/** manici a cinghia sui lati lunghi */
function handles(k: Kit, look: BagLook, c: RGB) {
  const { w, d, h } = BAGS[look];
  for (const s of [-1, 1]) {
    for (const x of [-w * 0.22, w * 0.22])
      k.box(x, h * 0.55, s * (d / 2 + T + 0.006), 0.04, h * 0.9, 0.01, c);
    k.torus(0, h + 0.02, s * (d / 2 + T + 0.04), w * 0.22, c, { rot: [0, 0, 0] });
  }
}

export const BORSE = defineAssets([
  {
    id: 'borsa-aperta',
    name: 'Borsa dell’inventario, aperta',
    cat: 'bottino',
    variants: Object.keys(BAGS),
    build(k) {
      const look = k.variant as BagLook;
      const { w, d, h } = BAGS[look];
      switch (look) {
        case 'tasca':
        case 'tasca-interna': {
          // tasca della giacca: stoffa scura con la cucitura chiara
          sack(k, look, [0.24, 0.24, 0.27], [0.12, 0.11, 0.12], [0.3, 0.3, 0.33], false);
          for (const s of [-1, 1])
            k.box(0, h - 0.025, s * (d / 2 + T + 0.002), w, 0.006, 0.004, [0.8, 0.75, 0.6], {
              layer: 'decal',
            });
          break;
        }
        case 'sacco':
        case 'sacchetto': {
          // sacchetto di plastica bianco a righe blu, un po' sgualcito
          sack(k, look, [0.88, 0.88, 0.84], [0.72, 0.72, 0.7], [0.9, 0.9, 0.86], false);
          for (const s of [-1, 1])
            for (const y of [h * 0.3, h * 0.6])
              k.box(0, y, s * (d / 2 + T + 0.002), w + 0.06, 0.03, 0.004, [0.2, 0.3, 0.6], {
                layer: 'decal',
              });
          for (const s of [-1, 1])
            k.torus(s * w * 0.3, h + 0.05, 0, 0.06, [0.88, 0.88, 0.84], {
              rot: [0, Math.PI / 2, 0],
            });
          break;
        }
        case 'borsone': {
          // il borsone a quadri del mercato: bianco, rosso e blu
          sack(k, look, [0.86, 0.84, 0.8], [0.3, 0.28, 0.3], [0.2, 0.25, 0.5]);
          const sq = 0.09;
          const cols: RGB[] = [
            [0.75, 0.15, 0.12],
            [0.2, 0.28, 0.6],
          ];
          for (const s of [-1, 1]) {
            for (let i = 0; i * sq < w + 0.05; i++)
              for (let j = 0; j * sq < h - 0.02; j++)
                if ((i + j) % 2 === 0)
                  k.box(
                    -w / 2 - T + sq / 2 + i * sq,
                    sq / 2 + j * sq,
                    s * (d / 2 + T + 0.002),
                    sq,
                    sq,
                    0.004,
                    cols[(i >> 1) % 2]!,
                    {
                      layer: 'decal',
                    },
                  );
            for (let i = 0; i * sq < d + 0.05; i++)
              for (let j = 0; j * sq < h - 0.02; j++)
                if ((i + j) % 2 === 0)
                  k.box(
                    s * (w / 2 + T + 0.002),
                    sq / 2 + j * sq,
                    -d / 2 - T + sq / 2 + i * sq,
                    0.004,
                    sq,
                    sq,
                    cols[(i >> 1) % 2]!,
                    {
                      layer: 'decal',
                    },
                  );
          }
          handles(k, look, [0.2, 0.25, 0.5]);
          break;
        }
        case 'zaino': {
          // zaino militare verde oliva, con le cinghie e la tasca davanti
          sack(k, look, [0.33, 0.36, 0.2], [0.18, 0.2, 0.12], [0.26, 0.28, 0.16], false);
          k.box(0, h * 0.45, d / 2 + T + 0.04, w * 0.6, h * 0.5, 0.08, [0.3, 0.33, 0.18]);
          for (const x of [-w * 0.3, w * 0.3]) {
            k.box(x, h * 0.5, -(d / 2 + T + 0.01), 0.05, h, 0.012, [0.2, 0.18, 0.12]);
            k.box(x, h * 0.45, d / 2 + T + 0.085, 0.04, h * 0.55, 0.01, [0.2, 0.18, 0.12]);
          }
          k.box(0, h + 0.01, -d / 2 - T - 0.08, w * 0.9, 0.025, 0.18, [0.3, 0.33, 0.18], {
            rot: [0.5, 0, 0],
          }); // patta aperta
          break;
        }
        case 'astuccio': {
          // astuccio degli attrezzi di cuoio, aperto
          sack(k, look, [0.45, 0.27, 0.15], [0.25, 0.15, 0.09], [0.38, 0.22, 0.12]);
          break;
        }
        case 'carrello': {
          // carrello della spesa di filo: fondo pieno (sennò la roba cade), pareti a griglia
          k.block(-w / 2, w / 2, -0.02, 0, -d / 2, d / 2, [0.55, 0.56, 0.58]);
          const wire: RGB = [0.72, 0.73, 0.75];
          for (const s of [-1, 1]) {
            for (let i = 0; i <= 10; i++) {
              const x = -w / 2 + (i * w) / 10;
              k.box(x, h / 2, (s * d) / 2, 0.01, h, 0.01, wire);
            }
            for (let i = 0; i <= 6; i++) {
              const z = -d / 2 + (i * d) / 6;
              k.box((s * w) / 2, h / 2, z, 0.01, h, 0.01, wire);
            }
            for (const y of [h * 0.33, h * 0.66, h]) {
              k.box(0, y, (s * d) / 2, w, 0.012, 0.012, wire);
              k.box((s * w) / 2, y, 0, 0.012, 0.012, d, wire);
            }
          }
          k.cyl(-w / 2 - 0.12, h + 0.05, 0, 0.02, d + 0.1, [0.75, 0.15, 0.12], {
            rot: [Math.PI / 2, 0, 0],
          }); // maniglia
          break;
        }
      }
    },
  },
]);
