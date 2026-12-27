import { L } from '@game/shared';
import { football } from './football';
import { news } from './news';
import { box, chance, floor, H, text, W, wrap, type Show } from './pen';
import { racing } from './racing';
import { tankGirls } from './tankGirls';

// I canali della tv, nell'ordine del telecomando. Vanno a orologio, così tutta la banda vede la stessa cosa.
export { chance, H, W, type Show } from './pen';

/** il tubo del 1996: colori slavati e una fascia chiara che scende piano */
const tube =
  (show: Show): Show =>
  (g, t) => {
    show(g, t);
    box(g, '#a89c7820', 0, 0, W, H);
    box(g, '#fff6dc0c', 0, wrap(t * 26, H + 60) - 60, W, 44);
  };

let grain: ImageData | null = null;
/** la neve: l'unica fatta davvero a caso */
export const snow: Show = (g, t) => {
  grain ??= g.createImageData(W, H);
  const px = new Uint32Array(grain.data.buffer);
  const f = floor(t * 12);
  for (let y = 0; y < H; y++) {
    const loud = floor(y + f * 10) % 80 < 10 ? 250 : 172;
    for (let x = 0; x < W; x += 2) {
      const v = Math.random() * loud;
      px[y * W + x] = px[y * W + x + 1] = 0xff000000 | (v << 16) | (v << 8) | v;
    }
  }
  g.putImageData(grain, 0, 0);
};

/** il video c'è, ma qui YouTube arriva solo con l'antenna (dentro Discord), ed è spenta */
export const noAerial: Show = (g, t) => {
  box(g, '#18226f', 0, 0, W, H);
  for (let i = 0; i < 3; i++) box(g, '#1e2a80', 0, chance(i + floor(t * 6)) * H, W, 3);
  text(g, '#ece8da', L('MANCA L’ANTENNA', 'NO AERIAL', 'FALTA LA ANTENA'), W / 2, 84, 24, 'center');
  if (t % 2 < 1.4)
    text(
      g,
      '#f7d64e',
      L('E · ACCENDILA', 'E · TURN IT ON', 'E · ENCIÉNDELA'),
      W / 2,
      122,
      20,
      'center',
    );
};

export const SHOWS: [Show, brightness: number][] = [
  [tube(football), 0.9],
  [tube(racing), 0.9],
  [tube(tankGirls), 1],
  [tube(news), 0.7],
  [snow, 0.6],
];
