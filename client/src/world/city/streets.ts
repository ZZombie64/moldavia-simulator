import { CITY_SEED, mulberry32 } from '@game/shared';
import { buildKit, stampAsset, type AssetOpts } from '../../assets';
import { CAR_COLORS } from '../../assets/catalog/veicoli/veicoli';
import type { RGB } from '../../render/clay';
import type { BuildContext } from '../context';
import { flag } from '../spiazzo';
import { buildPavement, createEdges } from './pavement';
import type { Line } from './roads';
import { KIOSK, KVAS, MELONS, STALLS, STOPS } from './places';
import { DITCH, PATHS, PIPES, PLACES, TRAFFIC, roadNet } from './plan';
import { buildGreen, fallenLeaves, pothole, wearRoads, wornBand } from './suolo';

// Viali, marciapiedi, lampioni, macchine parcheggiate, mercatini e fermate.

export function car(ctx: BuildContext, x: number, z: number, yaw: number, rnd: () => number) {
  const c = CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]!;
  stampAsset(ctx, 'berlina', x, ctx.heightAt(x, z), z, yaw, { colors: { carrozzeria: c } });
}

export function tree(ctx: BuildContext, x: number, z: number, rnd: () => number) {
  stampAsset(ctx, 'albero', x, ctx.heightAt(x, z) - 0.04, z, 0, { rnd });
  fallenLeaves(ctx, x, z, Math.abs(Math.round(x + z)) % 2 ? 'noce' : 'pioppo');
}

const CREAM: RGB = [0.75, 0.72, 0.6];
const STRIPE: RGB = [0.8, 0.78, 0.7];
const WIRE: RGB = [0.1, 0.1, 0.1];
/** largo almeno così, un viale ha la mezzeria e le macchine parcheggiate */
const WIDE = 8;
/** di quanto girare un pezzo con davanti = +x perché guardi verso (dx, dz) */
const facing = (dx: number, dz: number) => Math.atan2(-dz, dx);

/** Asfalto, marciapiedi e quello che ci sta sopra: tutto segue le linee di `roadNet`. */
export function buildStreets(ctx: BuildContext) {
  const rnd = mulberry32(CITY_SEED ^ 0x57aa);
  buildPavement(ctx, roadNet);
  const edges = createEdges(roadNet);
  // la vernice consumata e le buche: un generatore loro, così lampioni e macchine restano dove sono
  const worn = mulberry32(CITY_SEED ^ 0x5a03);
  /** buche e zebre: lì niente rattoppi né tombini [x, z, raggio] */
  const marked: [number, number, number][] = [];
  const rides = TRAFFIC.map((t) => roadNet.route(...t));
  /** qui passa il traffico, e accanto a una macchina ferma non ci starebbe? */
  const narrow = (w: number, x: number, z: number) =>
    w < 11 && rides.some((l) => l.nearest(x, z).d < w / 2);
  roadNet.roads.forEach((road, i) => {
    const line = roadNet.lines[i]!;
    const stretches = roadNet.stretches(i);
    /** a `s` metri la strada è intera (niente incrocio) per almeno `m` metri prima e dopo? */
    const clear = (s: number, m: number) => stretches.some(([a, b]) => s - m >= a && s + m <= b);
    const half = road.w / 2;
    // mezzeria tratteggiata e buche
    for (let s = 0; s < line.len; s += 6) {
      if (road.w >= WIDE && clear(s, 1.3)) {
        const q = line.at(s);
        const [ax, az] = [q.dx * 1.25, q.dz * 1.25];
        wornBand(ctx.decal, [q.x - ax, q.z - az], [q.x + ax, q.z + az], 0.15, CREAM, worn);
      }
      if (rnd() >= 0.25) continue;
      const q = line.at(s + rnd() * 4, (rnd() - 0.5) * road.w * 0.7);
      const [a, b] = [0.6 + rnd() * 0.8, 0.4 + rnd() * 0.6];
      if (road.dirt) continue;
      pothole(ctx, q.x, q.z, a * 0.65, b * 0.65, worn);
      marked.push([q.x, q.z, Math.max(a, b)]);
    }
    if (road.lane) return lampsOfLane(line);
    if (!road.walk) return;
    // strisce pedonali dove la strada riparte da un incrocio (non da una stradina)
    for (const [a] of stretches) {
      const from = line.at(a);
      const paved = roadNet.roads.some(
        (o, j) => j !== i && o.walk && roadNet.lines[j]!.nearest(from.x, from.z).d < o.w + o.walk,
      );
      if (a <= 0 || !paved) continue;
      for (let k = -2; k <= 2; k++) {
        const q = line.at(a + 0.5, k * road.w * 0.12);
        const [ax, az] = [q.dx * 1.5, q.dz * 1.5];
        wornBand(ctx.decal, [q.x - ax, q.z - az], [q.x + ax, q.z + az], 0.6, STRIPE, worn);
        marked.push([q.x, q.z, 1.5]);
      }
    }
    // lampioni a lati alterni, macchine parcheggiate lungo il marciapiede, alberi di fronte
    let side = 1;
    const atStop = (q: { x: number; z: number }) =>
      STOPS.some((f) => Math.hypot(f.x - q.x, f.z - q.z) < 12);
    for (let s = 10 + (i % 2) * 12; s < line.len; s += 24, side = -side) {
      if (clear(s, 0.5)) {
        const q = line.at(s, side * (half + road.walk * 0.6));
        stampAsset(ctx, 'lampione', q.x, 0, q.z, facing(q.dz * side, -q.dx * side), {
          variant: rnd() < 0.25 ? 'rotto' : 'acceso',
        });
      }
      for (const [chance, at, k] of [
        [0.25, s + 6 + rnd() * 6, side],
        [0.2, s + rnd() * 8, -side],
      ] as const) {
        if (road.w < WIDE || rnd() >= chance || !clear(at, 5)) continue;
        const q = line.at(at, k * (half - 1.4));
        if (narrow(road.w, q.x, q.z)) continue;
        car(ctx, q.x, q.z, facing(q.dx, q.dz), rnd);
      }
      if (rnd() < 0.3 && clear(s + 12, 1.5)) {
        const q = line.at(s + 12, -side * (half + road.walk * 0.64));
        if (atStop(q)) continue;
        // sul viale i pioppi, nelle altre vie ogni tanto un noce
        const other = road.trolley ? 'pioppo-viale' : worn() < 0.35 ? 'noce' : null;
        if (!other) {
          tree(ctx, q.x, q.z, rnd);
          continue;
        }
        buildKit('albero', { rnd }); // solo per prendere dal generatore gli stessi numeri
        stampAsset(ctx, other, q.x, ctx.heightAt(q.x, q.z), q.z, worn() * 6);
        fallenLeaves(ctx, q.x, q.z, other === 'noce' ? 'noce' : 'pioppo');
      }
    }
    if (!road.trolley) return;
    // il filobus: i pali di qua e di là, e i due fili che seguono la strada
    for (let s = 4; s < line.len; s += 30) {
      if (!clear(s, 0.5)) continue;
      const q = line.at(s);
      stampAsset(ctx, 'portale-filobus', q.x, 0, q.z, facing(q.dx, q.dz));
    }
    const bends = line.p.map(([x, z]) => line.nearest(x, z).s);
    for (const off of [-0.6, 0.6])
      for (let k = 1; k < bends.length; k++) {
        const [a, b] = [line.at(bends[k - 1]!, off), line.at(bends[k]!, off)];
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const l = Math.hypot(dx, dz) + 0.03;
        const yaw = facing(dx, dz);
        ctx.clay.box((a.x + b.x) / 2, 6.6, (a.z + b.z) / 2, l, 0.03, 0.03, WIRE, [0, yaw, 0]);
      }
  });

  wearRoads(ctx, edges, marked);

  /** le stradine hanno pochi lampioni da cortile, e non tutti funzionano */
  function lampsOfLane(line: Line) {
    for (let s = 12, side = 1; s < line.len - 3; s += 34, side = -side) {
      const q = line.at(s, side * 2.3);
      if (roadNet.surface(q.x, q.z)) continue;
      const v = rnd();
      stampAsset(ctx, 'lampione-cortile', q.x, 0, q.z, facing(q.dz * side, -q.dx * side), {
        variant: v < 0.35 ? 'palla' : v < 0.7 ? 'cappello' : v < 0.88 ? 'spento' : 'senza-testa',
      });
    }
  }
}

/** Il mercato, le fermate, le siepi. Seme a parte, così il resto non cambia. */
export function buildDressing(
  ctx: BuildContext,
  rnd: () => number,
  inBuilding: (x: number, z: number) => boolean,
  /** qui niente siepi: davanti a un portone */
  keepClear: (x: number, z: number) => boolean,
) {
  const put = (id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(ctx, id, x, ctx.heightAt(x, z), z, yaw, { rnd, ...o });
  // --- piazza del mercato: due file di banchi col tendone, il chiosco che non chiude mai
  for (const p of PLACES)
    if (p.kind === 'piazza')
      // lastre di cemento vecchie, una diversa dall'altra, con l'erba nelle fughe
      for (let x = p.x - p.w / 2 + 3.5; x < p.x + p.w / 2; x += 3)
        for (let z = p.z - p.d / 2 + 7.5; z < p.z + p.d / 2 + 1; z += 3) {
          if (roadNet.fromEdge(x, z) < 1.8 || rnd() < 0.04) continue;
          const g = 0.38 + rnd() * 0.08;
          flag(ctx.decal, x, 0.025, z, 2.92, 2.92, [g, g * 0.98, g * 0.91]);
        }
  for (const [x, z, yaw] of STALLS) put('banco-mercato', x, z, yaw);
  put('chiosco', ...KIOSK);
  put('gabbia-angurie', ...MELONS);
  put('cisterna-kvas', ...KVAS);
  // --- fermate del filobus: pensilina di cemento con panchina
  const t = roadNet.roads.findIndex((r) => r.trolley);
  const avenue = roadNet.lines[t]!;
  for (const f of STOPS) {
    const q = avenue.at(avenue.nearest(f.x, f.z).s, f.side * (roadNet.roads[t]!.w / 2 + 2));
    put('fermata-filobus', q.x, q.z, facing(q.dz * f.side, -q.dx * f.side));
  }
  const open = (x: number, z: number) =>
    PLACES.some(
      (p) =>
        p.kind === 'piazza' && Math.abs(x - p.x) < p.w / 2 + 2 && Math.abs(z - p.z) < p.d / 2 + 2,
    ) ||
    PATHS.some((p) => p.nearest(x, z).d < 2) ||
    PIPES.nearest(x, z).d < 1.5 ||
    DITCH.nearest(x, z).d < 6;
  // siepi, alberi dei viali, vialetti dei portoni, erbacce, cartacce
  return buildGreen(ctx, createEdges(roadNet), inBuilding, keepClear, open);
}
