import { stampAsset } from '../../assets';
import type { BuildContext } from '../context';
import { HALF } from '../city/plan';
import {
  BANK_X,
  BRIDGE,
  EDGE,
  GROUND,
  LAKE_BED,
  LAKE_EDGE,
  LAKE_WATER,
  NAVI_ROADS,
  SHORE_E,
  SHORE_W,
} from './layout';

// I confini di Navi (Davide, 18 dicembre): la città non finisce più in una collina su cui si sale. A est, in fondo
// alle strade, il muro della fabbrica col cancello chiuso e i capannoni dietro; a nord il deposito dei container e la
// recinzione di rete dietro il dosso; a sud la recinzione dietro la collina delle vigne, e giù lungo la riva; in fondo a ogni strada il posto di blocco
// della milizia. Sul lago, a nord e a sud, una fila di chiatte vecchie ormeggiate di traverso; lungo la riva del
// quartiere fuori dalla sua pianta, il canneto. Dietro ogni linea un muro invisibile continuo, così fra un pezzo e
// l'altro non si sguscia. Tutto fermo e uguale per tutti: il caso viene dal generatore della città.

/** altezza dei muri invisibili: più di quanto si salti, anche dal tetto della macchina */
const WALL_H = 6;
/** sul dosso e sulla collina il terreno sale fino a +18 */
const HILL_WALL_H = 28;

export function buildBorders(ctx: BuildContext, rnd: () => number) {
  const h = ctx.heightAt;
  const put = (
    id: string,
    x: number,
    z: number,
    yaw = 0,
    o: Parameters<typeof stampAsset>[6] = {},
  ) => stampAsset(ctx, id, x, h(x, z), z, yaw, o);

  /** un muro invisibile da (ax, az) a (bx, bz), dritto lungo x o lungo z, dal fondo del lago in su */
  const wall = (ax: number, az: number, bx: number, bz: number, tall = WALL_H) => {
    const y0 = LAKE_BED - 1;
    ctx.phys.still(
      (ax + bx) / 2,
      y0 + tall / 2 + 2,
      (az + bz) / 2,
      Math.max(0.3, Math.abs(bx - ax) / 2),
      tall / 2 + 2,
      Math.max(0.3, Math.abs(bz - az) / 2),
    );
  };

  /** una fila di pezzi lunghi `step` lungo z, da a a b (come le recinzioni dei cortili) */
  const row = (
    id: string,
    [ax, az]: [number, number],
    [bx, bz]: [number, number],
    step: number,
    o: (i: number) => Parameters<typeof stampAsset>[6] = () => ({}),
    skip: (x: number, z: number) => boolean = () => false,
  ) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / step));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t];
      if (!skip(x, z)) put(id, x, z, Math.atan2(bx - ax, bz - az), o(i));
    }
  };

  // ---------------- a est: il muro della fabbrica, il cancello, il piazzale coi capannoni ----------------
  const gate = BRIDGE.z;
  row(
    'muro-cemento',
    [EDGE.east, LAKE_EDGE.north],
    [EDGE.east, LAKE_EDGE.south],
    3,
    () => ({ variant: rnd() < 0.25 ? 'scritto' : 'intero' }),
    // il cancello della fabbrica, in fondo alla strada del ponte
    (_, z) => Math.abs(z - gate) < 4.5,
  );
  // aperto verso dentro: ci passa il turno (npc/navi.ts); a chi gioca lo chiude il muro invisibile
  for (const s of [-1, 1])
    put('cancello', EDGE.east + 1.8, gate + s * 3, Math.PI / 2, { variant: 'carraio' });
  // i pilastri ai lati del cancello: due pezzi di muro di traverso
  for (const s of [-1, 1])
    put('muro-cemento', EDGE.east, gate + s * 3.75, 0, { stretch: [1, 1, 0.5] });
  wall(EDGE.east + 0.6, EDGE.north, EDGE.east + 0.6, EDGE.south, HILL_WALL_H);
  // dietro il muro: i capannoni, i container, la cabina elettrica (si vedono da sopra il muro)
  const yard = (EDGE.east + GROUND.x1) / 2 + 1;
  for (const z of [-200, -150, -100, 0, 50, 95]) put('magazzino-molo', yard + 1, z, Math.PI / 2);
  // questo si vede dal cancello aperto
  put('magazzino-molo', yard + 3.5, gate, Math.PI / 2);
  put('cabina-elettrica', yard - 2, -30, Math.PI / 2);
  for (const z of [-82, -74]) put('container', yard, z, Math.PI / 2, { variant: 'ruggine' });

  // ---------------- a nord: il deposito dei container, dietro l'ultimo blocco ----------------
  // ---------------- la recinzione: dalla riva gira attorno al dosso (a nord) e alla collina (a sud) ----------------
  for (const [near, far] of [
    [LAKE_EDGE.north, EDGE.north],
    [LAKE_EDGE.south, EDGE.south],
  ] as const) {
    const out = Math.sign(far);
    // ogni tanto la rete è tagliata in basso: ci passa un cane, non una persona
    const net = (i: number) => ({ variant: i % 7 === 3 ? 'bucata' : 'intera' });
    row('recinzione-rete', [SHORE_E - 2, near], [BANK_X, near], 4, net);
    wall(SHORE_E - 4, near + out * 0.6, BANK_X, near + out * 0.6);
    row('recinzione-rete', [BANK_X, near], [BANK_X, far], 4, net);
    wall(BANK_X - 0.6, near, BANK_X - 0.6, far, HILL_WALL_H);
    row('recinzione-rete', [BANK_X, far], [EDGE.east, far], 4, net);
    wall(BANK_X, far + out * 0.6, GROUND.x1, far + out * 0.6, HILL_WALL_H);
    // verso la fabbrica, dove finisce il suo muro
    row('recinzione-rete', [EDGE.east, near], [EDGE.east, far], 4, net);
  }
  const COLORS = ['rosso', 'blu', 'verde', 'ruggine'];
  for (let i = 0; i < 6; i++) {
    const x = 430 + i * 6.4;
    const tall = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < tall; k++)
      stampAsset(ctx, 'container', x, h(x, -219) + k * 2.6, -219, 0, {
        variant: COLORS[Math.floor(rnd() * COLORS.length)]!,
      });
  }
  for (const x of [430, 437])
    put('container', x, -214.5, 0, { variant: COLORS[Math.floor(rnd() * COLORS.length)]! });

  // ---------------- a sud: i resti dei lavori dietro i blocchi lunghi ----------------
  for (const [x, z] of [
    [345, 114.5],
    [386, 115],
    [455, 114.5],
  ] as const)
    put('cumulo-macerie', x, z, rnd() * Math.PI);
  put('box-lamiera', 390, 92, Math.PI / 2);
  put('box-lamiera', 396, 92, Math.PI / 2);

  // ---------------- i posti di blocco, in fondo a ogni strada ----------------
  for (const r of NAVI_ROADS) {
    const hw = r.w / 2;
    // dove si chiude: in fondo, prima del confine (la strada del ponte comincia dal ponte: solo in fondo)
    const ends = r.axis === 'x' ? [r.to - 9] : r.climbs ? [r.from + 6] : [r.from + 6, r.to - 6];
    for (const s of ends) {
      const out = r.axis === 'x' ? 1 : s < 0 ? -1 : 1;
      if (r.axis === 'x') {
        // due sbarre di traverso (una per senso, si sovrappongono in mezzo), le transenne, la garitta sul
        // marciapiede, il fuoristrada
        put('sbarra-blocco', s, r.at - hw, 0);
        put('sbarra-blocco', s + 0.7, r.at + hw, Math.PI);
        put('transenna-milizia', s - 3, r.at + hw - 2, 0);
        put('garitta-milizia', s + 1, r.at - hw - 2.4, Math.PI);
        put('fuoristrada-milizia', s - 8, r.at + hw - 2.6, Math.PI);
        put('milite', s - 2, r.at - hw + 1.5, Math.PI / 2);
        put('cartello-alt', s - 14, r.at + hw + 1, Math.PI);
      } else {
        const yaw = out < 0 ? Math.PI / 2 : -Math.PI / 2;
        // jersey di traverso su tutta la strada, sfalsati, e due transenne davanti
        for (let k = -1; k <= 1; k++)
          put('new-jersey', r.at + k * 3, s + out * 2 + (k === 0 ? out * 1.2 : 0), Math.PI / 2);
        for (const sd of [-1, 1]) put('transenna-milizia', r.at + sd * 2, s - out * 2, Math.PI / 2);
        put('milite', r.at + hw + 1, s - out * 1, yaw);
        // guarda la città: chi ci arriva viene da lì
        put('cartello-alt', r.at - hw - 1, s - out * 6, out < 0 ? -Math.PI / 2 : Math.PI / 2);
      }
    }
  }

  // ---------------- il lago: le chiatte di traverso a nord e a sud, il canneto sulla riva del quartiere ----------------
  for (const z of [LAKE_EDGE.north - 3, LAKE_EDGE.south + 3]) {
    for (let x = SHORE_W + 13; x < SHORE_E; x += 27)
      stampAsset(ctx, x > SHORE_E - 30 ? 'pontone' : 'chiatta', x, LAKE_WATER, z, 0, {
        rnd,
        skip: ['roba'],
      });
    wall(
      SHORE_W - 2,
      z < 0 ? LAKE_EDGE.north - 0.6 : LAKE_EDGE.south + 0.6,
      SHORE_E,
      z < 0 ? LAKE_EDGE.north - 0.6 : LAKE_EDGE.south + 0.6,
    );
  }
  // la riva ovest fuori dal quartiere (a nord) e quella del quartiere a sud delle chiatte: canne e muro
  const reeds = (z0: number, z1: number) => {
    for (let z = z0; z < z1; z += 2.2) {
      const x = SHORE_W + 1.5 + rnd() * 2.5;
      put('canne', x, z, rnd() * 6, { variant: rnd() < 0.5 ? 'ciuffo-1' : 'ciuffo-2' });
    }
    wall(SHORE_W + 3.5, z0, SHORE_W + 3.5, z1);
  };
  reeds(LAKE_EDGE.north, -HALF);
  reeds(LAKE_EDGE.south, HALF);
}
