import { GARAGE_LEVELS, mulberry32, type GarageLevel } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import { FIGURES } from '../../npc/acting';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { COUCHES, EAST, GARAGES, NORTH, SOUTH, WEST, toWorld, type GaragePlan } from './layout';
import { buildShell } from './shell';

// L'arredo fermo dei tre garage: ognuno sta nel suo contesto, e la città ne mostra uno per volta (city.setGarage). Le cose
// che si muovono o si accendono (ponte, saracinesca, lampade, bacheche) stanno in client/src/garage/.

type Put = (id: string, x: number, z: number, yaw?: number, o?: AssetOpts, y?: number) => void;
/** un mobile posato, in coordinate di layout.ts (lo guarda scripts/controlla-garage.ts) */
export interface Placed {
  id: string;
  at: [number, number, number];
  yaw: number;
  o: AssetOpts;
}

/** il pavimento del garage è alto così (shell.ts): i tappeti ci stanno sopra, o il cemento li buca */
const FLOOR = 0.03;

export function buildGarages(
  ctxOf: (level: GarageLevel) => BuildContext,
  seen?: (level: GarageLevel, p: Placed) => void,
) {
  const t = toWorld(...GARAGES[1].at.tolea);
  // si sposta lui quando il garage cambia (npc/life.ts)
  FIGURES.push({ id: 'zio-tolea', x: t.x, y: 0, z: t.z, yaw: 0 });
  for (const level of GARAGE_LEVELS) {
    const ctx = ctxOf(level);
    const plan = GARAGES[level];
    const rnd = mulberry32(1996 + level);
    const put: Put = (id, x, z, yaw = 0, o = {}, y = 0) => {
      const p = toWorld(x, y, z);
      stampAsset(ctx, id, p.x, y, p.z, yaw, { rnd, ...o });
      seen?.(level, { id, at: [x, y, z], yaw, o });
    };
    buildShell(ctx, level);
    put('strisce-officina', -25.5, -1.6, SOUTH);
    counter(ctx, put, plan, level);
    dirt(put, plan, level);
    FURNISH[level](put, ctx);
  }
}

/** il bancone dello Zio Tolea. Il suo modello non si tocca (lo vuole così Phil): cambia solo dove sta seduto */
function counter(ctx: BuildContext, put: Put, plan: GaragePlan, level: GarageLevel) {
  const [x, , z] = plan.at.shop;
  // nel box ci sta solo tagliato corto
  put('bancone-negozio', x, z, plan.yaw.counter, level === 1 ? { stretch: [1, 1, 0.7] } : {});
  const t = toWorld(...plan.at.tolea);
  ctx.phys.still(t.x, 0.25, t.z, 0.3, 0.25, 0.3);
}

/** dove ci si siede: i posti stanno in layout.ts */
function couches(put: Put, level: GarageLevel, stoffa: RGB) {
  for (const [kind, x, z, yaw] of COUCHES[level])
    if (kind === 'divano') put('divano-sfondato', x, z, yaw, { colors: { stoffa } });
    else put('poltrona', x, z, yaw);
}

const FURNISH: Record<GarageLevel, (put: Put, ctx: BuildContext) => void> = {
  /** il box: quello che si è trovato per strada, e si dorme per terra */
  1(put) {
    put('banco-garage', -27.55, -4.75, SOUTH);
    put('armadio-garage', -28.55, -2.75, EAST);
    // la lavagna è più alta del soffitto: si è segata sotto
    put('lavagna', -28.84, 0, EAST, {}, -0.2);
    put('carrello-attrezzi', -25.6, -4.95, SOUTH);
    put('gomme', -24.3, -4.9, 0, { rnd: mulberry32(4) });
    put('gomme', -22.75, -4.85, 0.6, { rnd: mulberry32(9), scale: 0.9 });
    put('mucchio-rottami', -22.76, -3.75, WEST);
    put('scatoloni', -22.6, -2.65, WEST);
    put('tanica', -22.55, -1.75, WEST, { colors: { colore: [0.25, 0.4, 0.2] } });
    put('tanica', -22.6, -1.35, WEST, { colors: { colore: [0.4, 0.2, 0.15] } });
    // il letto, e la radio sulle cassette della frutta
    put('materasso', -28.42, 2.95, NORTH);
    put('cassetta-frutta', -28.55, 4.85, 0, { variant: 'uva' });
    put('cassetta-frutta', -28.55, 4.85, 0.12, { variant: 'pomodori' }, 0.28);
    put('radio', -28.55, 4.85, EAST, {}, 0.57);
    put('sgabello', -27.75, 4.45);
    put('manifesto-garage', -28.88, 2.7, EAST, { variant: 'mare' });
    put('manifesto-garage', -23.7, -5.27, SOUTH, { variant: 'lotta' });
    put('intonaco-scrostato', -22.32, -3.2, WEST);
    put('intonaco-scrostato', -28.88, 4.2, EAST, { rnd: mulberry32(5) });
    put('intonaco-scrostato', -24.9, -5.27, SOUTH, { rnd: mulberry32(8) });
  },
  /** l'officina: ogni cosa al suo posto, e un angolo per aspettare la notte */
  2(put) {
    put('banco-garage', -28.3, -5.2, SOUTH);
    put('armadio-garage', -29.38, -3.3, EAST);
    put('lavagna', -29.64, 0, EAST);
    put('carrello-attrezzi', -26.45, -5.3, SOUTH);
    put('compressore', -25.45, -5.25, SOUTH);
    put('gomme', -24.65, -5.3, 0, { rnd: mulberry32(4) });
    put('scaffalatura', -22.8, -5.4, SOUTH);
    // lo Zio Tolea, con la sua roba alle spalle
    put('merce', -21.55, 0, WEST);
    put('calendario', -21.31, 2.2, WEST);
    put('cavi-parete', -21.32, -4.1, WEST, {}, -0.1);
    put('bombola', -21.55, -3.6);
    // aspettando la notte: divano, tappeti, frigo con la radio, la lampada a stelo
    put('tappeto', -28.45, 3.4, EAST, { scale: 0.72 }, FLOOR);
    couches(put, 2, [0.45, 0.28, 0.22]);
    put('tavolo-carte', -28.1, 3.4, NORTH);
    put('tappeto-parete', -29.66, 3.4, EAST);
    put('frigo', -29.3, 5.2);
    put('radio', -29.3, 5.2, EAST, {}, 1.7);
    put('lampada-stelo', -29.35, 2.1, 0, { variant: 'spenta' });
    put('sgabello', -27.55, 4.5);
    // vicino al portone: la bici del nonno appesa e le taniche in fila
    put('bici-appesa', -22.45, 5.66, NORTH);
    for (let i = 0; i < 3; i++)
      put('tanica', -23.0 + i * 0.4, 5.45, NORTH, {
        colors: { colore: [0.25 + i * 0.1, 0.4 - i * 0.1, 0.2] },
      });
    put('manifesto-garage', -26.1, -5.67, SOUTH, { variant: 'macchina' });
    put('manifesto-garage', -24.65, -5.67, SOUTH, { variant: 'sole' });
    put('schedario', -28.35, 5.06, NORTH);
  },
  /** il capannone: a ovest l'officina, in mezzo i posti per i mezzi e il banco, a est il salotto */
  3(put, ctx) {
    put('banco-garage', -28.3, -5.2, SOUTH);
    put('armadio-garage', -29.38, -3.3, EAST);
    put('lavagna', -29.64, 0, EAST);
    put('carrello-attrezzi', -26.45, -5.3, SOUTH);
    put('compressore', -25.45, -5.25, SOUTH);
    put('gomme', -24.65, -5.3, 0, { rnd: mulberry32(4) });
    put('scaffalatura', -22.8, -5.4, SOUTH);
    // al posto del divano, il reparto gomme e carrozzeria
    put('banco-lavoro', -29.3, 3.0, EAST);
    put('scaffale', -29.45, 4.75, EAST);
    put('bici-appesa', -29.68, 3.0, EAST);
    put('gomme', -28.3, 5.25, 0, { rnd: mulberry32(11) });
    put('bombola', -28.95, 5.42);
    put('manifesto-garage', -26.1, -5.67, SOUTH, { variant: 'macchina' });
    // i posti dei mezzi, segnati per terra
    const line = (x: number, z: number, sx: number, sz: number) => {
      const p = toWorld(x, 0.034, z);
      ctx.decal.box(p.x, p.y, p.z, sx, 0.006, sz, [0.66, 0.55, 0.2] satisfies RGB);
    };
    for (const x of [-20.9, -17.8, -14.6]) line(x, -2.75, 0.09, 5.5);
    line(-17.75, -5.45, 6.3, 0.09);
    put('cavi-parete', -20.1, -5.67, SOUTH, {}, 0.3);
    // il banco dello Zio Tolea: adesso è un negozio
    put('merce', -17.9, 5.45, NORTH);
    put('calendario', -15.75, 5.67, NORTH);
    put('schedario', -20.05, 5.06, NORTH);
    // il salotto: divano e poltrona, tappeto, frigo con la radio
    put('tappeto', -12.6, 2.6, EAST, {}, FLOOR);
    put('tappeto', -12.85, -3.05, NORTH, { scale: 1.1 }, FLOOR);
    couches(put, 3, [0.4, 0.14, 0.13]);
    put('tavolo-carte', -12.85, 2.6, NORTH);
    put('tappeto-parete', -10.63, 0.1, WEST);
    put('frigo', -11.0, 5.2, WEST);
    put('radio', -11.0, 5.2, WEST, {}, 1.7);
    put('lampada-stelo', -13.95, 4.1, 0, { variant: 'spenta' });
    put('pianta', -12.95, -5.25);
    put('manifesto-garage', -13.7, -5.67, SOUTH, { variant: 'sole' });
    put('manifesto-garage', -12.6, -5.67, SOUTH, { variant: 'mare' });
  },
};

/** olio, terra e umido: tanto nel box, poco nel capannone. Semi suoi: una macchia in più non sposta il resto */
function dirt(put: Put, { room }: GaragePlan, level: GarageLevel) {
  let seed = 400 * level;
  const o = (variant: string, n: number): AssetOpts => ({ variant, n, rnd: mulberry32(seed++) });
  const { x0, x1, z0, ceil } = room;
  const rnd = mulberry32(77 + level);
  // dove entra la macchina, dal portone al ponte
  put('sporco-pavimento', -25.5, 3.1, SOUTH, o('strisciate', 4.6));
  const spots = [11, 7, 5][level - 1]!;
  for (let i = 0; i < spots; i++) {
    const r = 0.8 + rnd() * 0.8;
    const x = x0 + r + rnd() * (x1 - x0 - 2 * r);
    const z = z0 + r + rnd() * (5.7 - z0 - 2 * r);
    put('sporco-pavimento', x, z, 0, o(i % 4 === 3 ? 'cartacce' : 'chiazze', r));
  }
  // le colature partono da 2,5 m: con un soffitto più alto scendono dal muro a metà, con uno più basso dal soffitto
  const drop = Math.min(0, ceil - 2.6);
  const walls = [4, 2, 2][level - 1]!;
  for (let i = 0; i < walls; i++) {
    const z = z0 + 1.2 + rnd() * (5.7 - z0 - 2.4);
    const x = x0 + 1.2 + rnd() * (x1 - x0 - 2.4);
    if (level === 1) {
      put('sporco-muro', x0 + 0.03, z, EAST, o('colature', 1.6), drop);
      put('sporco-muro', x1 - 0.03, z, WEST, o('colature', 1.8), drop);
      put('sporco-muro', x, z0 + 0.03, SOUTH, o('colature', 1.8), drop);
    }
    put('sporco-muro', x0 + 0.03, z, EAST, o('muffa', 1.8));
    put('sporco-muro', x1 - 0.03, z, WEST, o('muffa', 1.8));
    put('sporco-muro', x, z0 + 0.03, SOUTH, o('muffa', 2.2));
  }
  if (level === 3) return;
  for (const [x, z, yaw] of [
    [x0 + 0.04, z0 + 0.04, 0],
    [x1 - 0.04, z0 + 0.04, SOUTH],
    [x0 + 0.04, 5.68, NORTH],
    [x1 - 0.04, 5.68, Math.PI],
  ] as const)
    put('ragnatela', x, z, yaw, {}, ceil - 0.02);
}
