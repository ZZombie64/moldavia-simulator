import { stampAsset } from '../../assets';
import type { BuildContext } from '../context';
import { HALF } from '../city/plan';
import { BRIDGE, EDGE, GROUND, LAKE_BED, LAKE_WATER, NAVI_ROADS, SHORE_E, SHORE_W } from './layout';

// I confini di Navi (Davide, 18 dicembre): la città non finisce più in una collina su cui si sale. A est, in fondo
// alle strade, il muro della fabbrica col cancello chiuso e i capannoni dietro; a nord il deposito dei container e la
// recinzione di rete; a sud i blocchi lunghi, il cantiere e la recinzione; in fondo a ogni strada il posto di blocco
// della milizia. Sul lago, a nord e a sud, una fila di chiatte vecchie ormeggiate di traverso; lungo la riva del
// quartiere fuori dalla sua pianta, il canneto. Dietro ogni linea un muro invisibile continuo, così fra un pezzo e
// l'altro non si sguscia. Tutto fermo e uguale per tutti: il caso viene dal generatore della città.

/** altezza dei muri invisibili: più di quanto si salti, anche dal tetto della macchina */
const WALL_H = 6;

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
  const wall = (ax: number, az: number, bx: number, bz: number) => {
    const y0 = LAKE_BED - 1;
    ctx.phys.box(
      (ax + bx) / 2,
      y0 + WALL_H / 2 + 2,
      (az + bz) / 2,
      Math.max(0.3, Math.abs(bx - ax) / 2),
      WALL_H / 2 + 2,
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
    [EDGE.east, EDGE.north],
    [EDGE.east, EDGE.south],
    3,
    () => ({ variant: rnd() < 0.25 ? 'scritto' : 'intero' }),
    // il cancello della fabbrica, in fondo alla strada del ponte
    (_, z) => Math.abs(z - gate) < 4.5,
  );
  for (const s of [-1, 1]) put('cancello', EDGE.east, gate + s * 1.5, 0, { variant: 'carraio' });
  // i pilastri ai lati del cancello: due pezzi di muro di traverso
  for (const s of [-1, 1])
    put('muro-cemento', EDGE.east, gate + s * 3.75, 0, { stretch: [1, 1, 0.5] });
  wall(EDGE.east + 0.6, EDGE.north, EDGE.east + 0.6, EDGE.south);
  // dietro il muro: i capannoni, i container, la cabina elettrica (si vedono da sopra il muro)
  const yard = (EDGE.east + GROUND.x1) / 2 + 1;
  for (const z of [-200, -150, -100, 0, 50, 95]) put('magazzino-molo', yard + 1, z, Math.PI / 2);
  put('cabina-elettrica', yard - 2, -30, Math.PI / 2);
  for (const z of [-82, -74]) put('container', yard, z, Math.PI / 2, { variant: 'ruggine' });

  // ---------------- a nord: il deposito dei container e la recinzione ----------------
  row('recinzione-rete', [SHORE_E - 2, EDGE.north], [EDGE.east, EDGE.north], 4);
  wall(SHORE_E - 4, EDGE.north - 0.6, GROUND.x1, EDGE.north - 0.6);
  const COLORS = ['rosso', 'blu', 'verde', 'ruggine'];
  for (let i = 0; i < 7; i++) {
    const x = 350 + i * 6.6;
    const tall = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < tall; k++)
      stampAsset(ctx, 'container', x, h(x, EDGE.north + 4) + k * 2.6, EDGE.north + 4, 0, {
        variant: COLORS[Math.floor(rnd() * COLORS.length)]!,
      });
  }
  for (const z of [EDGE.north + 9, EDGE.north + 12])
    put('container', 395, z, 0, { variant: COLORS[Math.floor(rnd() * COLORS.length)]! });

  // ---------------- a sud: il cantiere e la recinzione ----------------
  row('recinzione-rete', [SHORE_E - 2, EDGE.south], [EDGE.east, EDGE.south], 4);
  wall(SHORE_E - 4, EDGE.south + 0.6, GROUND.x1, EDGE.south + 0.6);
  for (const [x, z] of [
    [335, EDGE.south - 3.5],
    [397, EDGE.south - 3],
    [455, EDGE.south - 3.5],
  ] as const)
    put('cumulo-macerie', x, z, rnd() * Math.PI);
  put('cartello-pericolo', 330, EDGE.south - 1, Math.PI);
  put('box-lamiera', 390, 92, Math.PI / 2);
  put('box-lamiera', 396, 92, Math.PI / 2);

  // ---------------- i posti di blocco, in fondo a ogni strada ----------------
  for (const r of NAVI_ROADS) {
    const hw = r.w / 2;
    // dove si chiude: in fondo, prima del confine (la strada del ponte comincia dal ponte: solo in fondo)
    const ends = r.axis === 'x' ? [r.to - 9] : [r.from + 6, r.to - 6];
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
        put('cartello-alt', r.at - hw - 1, s - out * 6, out < 0 ? Math.PI / 2 : -Math.PI / 2);
      }
    }
  }

  // ---------------- il lago: le chiatte di traverso a nord e a sud, il canneto sulla riva del quartiere ----------------
  for (const z of [EDGE.north - 3, EDGE.south + 3]) {
    for (let x = SHORE_W + 13; x < SHORE_E; x += 27)
      stampAsset(ctx, x > SHORE_E - 30 ? 'pontone' : 'chiatta', x, LAKE_WATER, z, 0, { rnd });
    wall(
      SHORE_W - 2,
      z < 0 ? EDGE.north - 0.6 : EDGE.south + 0.6,
      SHORE_E,
      z < 0 ? EDGE.north - 0.6 : EDGE.south + 0.6,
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
  reeds(EDGE.north, -HALF);
  reeds(EDGE.south, HALF);
}
