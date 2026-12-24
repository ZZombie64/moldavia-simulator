import { mulberry32 } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import { FIGURES } from '../../npc/acting';
import type { BuildContext } from '../context';
import { POINTS, toWorld } from './layout';

// L'arredo fermo del garage, una funzione per zona. Le cose che si muovono o si accendono (ponte, saracinesca,
// lampade) stanno in client/src/garage/. I muri e il solaio sono in world/city/base.ts.

type Put = (id: string, x: number, z: number, yaw?: number, o?: AssetOpts, y?: number) => void;

/** verso di un mobile: da che parte guarda il suo davanti */
const EAST = 0;
const WEST = Math.PI;
const SOUTH = -Math.PI / 2;
const NORTH = Math.PI / 2;

export function buildGarage(ctx: BuildContext) {
  const rnd = mulberry32(1996);
  const put: Put = (id, x, z, yaw = 0, o = {}, y = 0) => {
    const p = toWorld(x, y, z);
    stampAsset(ctx, id, p.x, y, p.z, yaw, { rnd, ...o });
  };
  workshop(put);
  shop(ctx, put);
  den(put);
  walls(put);
  dirt(put);
}

/** in fondo e al centro: il ponte, il banco, gli attrezzi */
function workshop(put: Put) {
  put('strisce-officina', -25.5, -1.6, SOUTH);
  put('banco-garage', -28.3, -5.2, SOUTH); // si deposita lì
  put('carrello-attrezzi', -26.4, -5.3, SOUTH);
  put('compressore', -25.35, -5.25, SOUTH);
  put('gomme', -24.55, -5.3, 0, { rnd: mulberry32(4) });
  put('scaffalatura', -22.8, -5.4, SOUTH);
  put('armadio-garage', -29.38, -3.3); // items/wardrobe.ts
  put('lavagna', -29.64, 0); // la mappa la disegna game/mapModel.ts
}

/** parete est: lo Zio Tolea e la sua roba. Il suo modello non si tocca (lo vuole così Phil) */
function shop(ctx: BuildContext, put: Put) {
  put('bancone-negozio', -22.6, 0, WEST);
  // guarda verso il bancone; lo fa muovere npc/life.ts, qui resta l'ingombro dello sgabello
  const t = toWorld(-21.8, 0, 0);
  FIGURES.push({ id: 'zio-tolea', x: t.x, y: 0, z: t.z, yaw: NORTH });
  ctx.phys.box(t.x + 0.05, 0.25, t.z, 0.3, 0.25, 0.3);
  put('merce', -21.55, 0);
  put('gomme', -21.75, 2.2, 0, { rnd: mulberry32(11) });
  put('calendario', -21.31, 2.4, WEST);
  for (let i = 0; i < 2; i++)
    put('tanica', -21.6, -4.35 + i * 0.45, WEST, { colors: { colore: [0.25, 0.4, 0.2] } });
}

/** vicino al portone: a ovest il divano dove si aspetta la notte, a est la branda */
function den(put: Put) {
  put('tappeto', -28.45, 3.5, EAST, { scale: 0.72 });
  put('divano-sfondato', -29.2, 3.5, EAST, { colors: { stoffa: [0.45, 0.28, 0.22] } });
  put('tavolo-carte', -28.15, 3.5, NORTH);
  put('tappeto-parete', -29.66, 3.5, EAST);
  put('frigo', -29.3, POINTS.radio[2]);
  put('radio', POINTS.radio[0], POINTS.radio[2], EAST, {}, 1.7);
  put('materasso', -22.35, 4.85);
  put('cassetta-frutta', -21.65, 3.9);
}

/** quello che sta appeso: la differenza fra un ripostiglio e un covo */
function walls(put: Put) {
  put('cavi-parete', -21.32, -3.2, WEST);
  put('intonaco-scrostato', -29.68, 1.95, EAST);
  put('intonaco-scrostato', -21.32, 3.6, WEST, { rnd: mulberry32(5) });
  put('manifesto-garage', -26.4, -5.67, SOUTH, { variant: 'macchina' });
  put('manifesto-garage', -24.95, -5.67, SOUTH, { variant: 'sole' });
  put('manifesto-garage', -22.35, 5.67, NORTH, { variant: 'mare' });
  put('manifesto-garage', -28.35, 5.67, NORTH, { variant: 'lotta' });
}

/** anni di olio, terra e umido. Semi suoi: così aggiungere una macchia non sposta il resto dell'arredo */
function dirt(put: Put) {
  let seed = 400;
  const o = (variant: string, n: number): AssetOpts => ({ variant, n, rnd: mulberry32(seed++) });
  // dove entra la macchina, dal portone al ponte
  put('sporco-pavimento', -25.5, 3.1, SOUTH, o('strisciate', 4.6));
  for (const [x, z, r] of [
    [-27.9, -2.2, 1.4],
    [-28.3, 1.2, 1.2],
    [-25.6, 3.6, 1.7],
    [-23.3, 2.4, 1.3],
    [-23.4, -3.3, 1.2],
    [-22.4, 4.4, 0.9],
  ] as const)
    put('sporco-pavimento', x, z, 0, o('chiazze', r));
  put('sporco-pavimento', -27.6, 2.5, 0, o('cartacce', 0.9));
  put('sporco-pavimento', -23.0, 3.0, 0, o('cartacce', 0.8));
  put('sporco-pavimento', -23.4, -4.0, 0, o('cartacce', 0.6));
  // muri: ovest, est, fondo, portone
  for (const [x, z, yaw, w] of [
    [-29.67, -4.6, EAST, 1.6],
    [-29.67, 4.7, EAST, 1.5],
    [-21.33, -1.9, WEST, 1.8],
    [-21.33, 4.6, WEST, 1.6],
    [-25.6, -5.67, SOUTH, 2.2],
    [-22.6, -5.67, SOUTH, 1.6],
  ] as const)
    put('sporco-muro', x, z, yaw, o('colature', w));
  for (const [x, z, yaw, w] of [
    [-29.67, 1.9, EAST, 1.4],
    [-29.67, -1.9, EAST, 1.2],
    [-21.33, -3.4, WEST, 2.2],
    [-21.33, 3.4, WEST, 2.2],
    [-26, -5.67, SOUTH, 2.6],
    [-28.3, 5.67, NORTH, 1.8],
    [-22.5, 5.67, NORTH, 1.8],
  ] as const)
    put('sporco-muro', x, z, yaw, o('muffa', w));
  put('mucchio-rottami', -29.34, 1.95, EAST);
  put('mucchio-rottami', -21.66, -2.7, WEST);
  for (const [x, z, yaw] of [
    [-29.66, -5.66, 0],
    [-21.34, -5.66, SOUTH],
    [-29.66, 5.68, NORTH],
    [-21.34, 5.68, Math.PI],
  ] as const)
    put('ragnatela', x, z, yaw, {}, 2.58);
}
