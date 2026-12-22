import type { RGB } from '../../../render/clay';
import { defineAssets } from '../../kit';

// Navi, la città sul lago (docs/design.md, «Navi»): i pezzi fatti in codice che mancavano per montarla nel gioco
// (Davide, 18 dicembre). Le navi, il molo, il ponte levatoio e le barche sono di fred (catalog/citta/navi.ts); qui
// la campata fissa del ponte sul lago, la banchina di pietra del porto, la bitta e il cartello all'ingresso.
// Davanti +x, origine a terra (la campata e la banchina: a filo della strada).

const CONC: RGB = [0.6, 0.59, 0.55];
const CONC_D: RGB = [0.46, 0.45, 0.42];
const ASPHALT: RGB = [0.22, 0.22, 0.23];
const RUST: RGB = [0.48, 0.3, 0.2];
const IRON: RGB = [0.24, 0.25, 0.27];
const STONE: RGB = [0.52, 0.5, 0.46];
const STONE_D: RGB = [0.38, 0.37, 0.35];
const WHITE: RGB = [0.88, 0.87, 0.82];
const BLUE: RGB = [0.16, 0.28, 0.5];

/**
 * lunghezza di una campata fissa e mezza larghezza del ponte: largo quanto il viale che ci arriva (17, coi
 * marciapiedi). L'asfalto e il marciapiede stretto come sul levatoio di fred allargato a 17, che sta alle due teste
 */
export const SPAN = 23.5;
export const SPAN_HALF = 8.5;
const LANE_HALF = 7.75;
const CURB = 0.15;
/** lunghezza di un pezzo di banchina */
export const QUAY_PIECE = 10;

/** le lettere del cartello, cinque righe (la N è larga quattro, se no sembra una M) */
const FONT: Record<string, string[]> = {
  N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
  A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'],
  V: ['X.X', 'X.X', 'X.X', 'X.X', '.X.'],
  I: ['XXX', '.X.', '.X.', '.X.', 'XXX'],
};

export const PORTO = defineAssets([
  {
    // la campata di cemento lunga SPAN verso +x, larga 17: asfalto, marciapiedi, ringhiera di ferro; in fondo la
    // pila che scende nel lago con la traversa. Origine a filo della strada, all'attacco
    id: 'ponte-campata',
    name: 'Campata di cemento del ponte sul lago, con la pila',
    cat: 'strada',
    build(k) {
      const L = SPAN,
        W = SPAN_HALF;
      // l'asfalto sta fra i cordoli, non sopra il cemento: a un centimetro uno dall'altro sfarfallavano
      k.block(0, L, -0.7, -0.1, -W, W, CONC);
      k.block(0, L, -0.1, 0.01, -LANE_HALF, LANE_HALF, ASPHALT);
      // la riga di mezzo a tratti, sullo strato che sta sempre davanti
      for (let x = 0.6; x < L - 0.8; x += 2)
        k.block(x, x + 1, 0.01, 0.02, -0.06, 0.06, WHITE, { layer: 'decal' });
      // sotto, le travi
      for (const s of [-1, 1])
        for (const f of [0.25, 0.7])
          k.block(0, L, -1.4, -0.7, s * W * f - 0.4, s * W * f + 0.4, CONC_D);
      for (const s of [-1, 1]) {
        // il marciapiede col cordolo, fino alla ringhiera
        k.block(0, L, -0.1, CURB, s * LANE_HALF, s * W, CONC);
        // la ringhiera: corrimano, ritti ogni metro e mezzo
        const zr = s * (W - 0.08);
        k.block(0, L, CURB + 0.95, CURB + 1.02, zr - 0.05, zr + 0.05, RUST);
        k.block(0, L, CURB + 0.4, CURB + 0.45, zr - 0.03, zr + 0.03, RUST);
        for (let x = 0; x <= L; x += 1.5)
          k.block(x - 0.04, x + 0.04, CURB, CURB + 1, zr - 0.04, zr + 0.04, RUST);
        // il muro di ringhiera copre tutto il marciapiede stretto, come sul levatoio: chi striscia il bordo passa
        // dall'uno all'altro senza sbattere
        k.collider(L / 2, 0.6, (s * (LANE_HALF + W)) / 2, L, 1.2, W - LANE_HALF);
      }
      // la pila in fondo: due colonne e la traversa, giù fino al fondo del lago
      k.block(L - 0.9, L + 0.9, -1.9, -1.4, -W + 0.2, W - 0.2, CONC_D);
      for (const s of [-1, 1])
        for (const f of [0.25, 0.7]) k.post(L, -4.5, s * W * f, 0.75, 3.2, CONC_D);
      k.collider(L / 2, -0.35, 0, L, 0.7, 2 * W);
    },
  },
  {
    // la banchina del porto: il muro di pietra lungo QUAY_PIECE (lungo z), la faccia verso +x che scende per tre
    // metri nell'acqua, il bordo di pietre squadrate in cima. Origine sul bordo, a filo del molo
    id: 'banchina',
    name: 'Banchina di pietra del porto, un pezzo da 10 m',
    cat: 'strada',
    build(k) {
      const L = QUAY_PIECE;
      k.block(-1.2, 0, -3.2, -0.05, -L / 2, L / 2, STONE);
      // le pietre del bordo, una diversa dall'altra
      for (let z = -L / 2; z < L / 2 - 0.01; z += 1.25) {
        const c = k.rnd() < 0.3 ? STONE_D : STONE;
        k.block(-0.9, 0.05, -0.12, 0.04, z + 0.03, z + 1.22, c);
      }
      // le alghe a pelo d'acqua e i copertoni appesi per le navi
      k.block(-0.02, 0.02, -1.5, -0.9, -L / 2, L / 2, [0.24, 0.3, 0.2]);
      for (const z of [-L / 4, L / 4])
        k.torus(0.15, -0.6, z, 0.35, [0.1, 0.1, 0.1], { rot: [0, Math.PI / 2, 0] });
      k.collider(-0.6, -1.6, 0, 1.2, 3.2, L);
    },
  },
  {
    // la bitta di ghisa dove si legano le cime
    id: 'bitta',
    name: 'Bitta di ghisa del molo',
    cat: 'strada',
    build(k) {
      k.post(0, 0, 0, 0.18, 0.45, IRON);
      k.cyl(0, 0.5, 0, 0.26, 0.1, IRON);
      k.collider(0, 0.25, 0, 0.4, 0.5, 0.4);
    },
  },
  {
    // il cartello all'ingresso della città, blu col bordo bianco e il nome a lettere chiare, su due pali. Il
    // cartello guarda +x, largo lungo z
    id: 'cartello-navi',
    name: 'Cartello col nome della città, NAVI',
    cat: 'strada',
    build(k) {
      const word = 'NAVI';
      const px = 0.14;
      // dove comincia ogni lettera, in quadretti: la sua larghezza più uno di spazio
      const starts: number[] = [];
      let cols = 1;
      for (const ch of word) {
        starts.push(cols);
        cols += FONT[ch]![0]!.length + 1;
      }
      const w = cols * px;
      for (const s of [-1, 1]) k.post(-0.05, 0, (s * w) / 2 - s * 0.2, 0.05, 2.4, IRON);
      k.block(-0.06, 0, 1.55, 2.55, -w / 2 - 0.12, w / 2 + 0.12, WHITE);
      k.block(-0.04, 0.02, 1.6, 2.5, -w / 2 - 0.06, w / 2 + 0.06, BLUE);
      // le lettere: si leggono da +x, quindi la prima a sinistra di chi guarda sta verso +z
      [...word].forEach((ch, i) => {
        FONT[ch]!.forEach((row, r) =>
          [...row].forEach((cell, c) => {
            if (cell !== 'X') return;
            const z = w / 2 - px * (starts[i]! + c) - px / 2;
            const y = 2.35 - r * px;
            k.box(0.03, y, z, 0.02, px, px, WHITE);
          }),
        );
      });
      k.collider(0, 1.2, 0, 0.2, 2.4, w);
    },
  },
]);
