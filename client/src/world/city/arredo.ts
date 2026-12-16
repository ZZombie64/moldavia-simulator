import { CITY_SEED, mulberry32 } from '@game/shared';
import { stampAsset, type AssetOpts } from '../../assets';
import { StaticBatch } from '../batch';
import type { BuildContext } from '../context';
import { DUMPSTERS, STOPS } from './places';
import { roadNet } from './plan';

// L'arredo di strada della mappa nuova (docs/mappa/modelli.md, righe B; i modelli sono di fred, in Blender):
// piazzole dei cassonetti, mucchi d'immondizia, edicole, colonne dei manifesti, semafori, cabine del telefono.
// Un seme suo, così alberi, siepi e macchine del resto della città restano dove sono.

const N = Math.PI / 2;
/** angolo (rotation.y) che porta il davanti dei modelli (+x) lungo (dx, dz) */
const facing = (dx: number, dz: number) => Math.atan2(-dz, dx);

export function buildStreetFurniture(
  ctx: BuildContext,
  /** le edicole: aperte di giorno, con la serranda abbassata di notte (come lo Sputnik) */
  day: BuildContext,
  night: BuildContext,
) {
  const rnd = mulberry32(CITY_SEED ^ 0xa44ed0);
  /** il giallo dei semafori: a parte, così di notte lampeggia (city.ts) */
  const blink = new StaticBatch();
  const put = (c: BuildContext, id: string, x: number, z: number, yaw = 0, o: AssetOpts = {}) =>
    stampAsset(c, id, x, ctx.heightAt(x, z), z, yaw, { rnd, ...o });

  // --- piazzole: attorno a ogni fila di tre cassonetti (larghi 1,8 m), aperte dalla parte dei coperchi
  DUMPSTERS.forEach(([x, z], i) => {
    put(ctx, 'piazzola-rifiuti', x + 1.8, z + 0.1, N, { variant: i % 2 ? 'rete' : 'muretto' });
  });
  // --- mucchi d'immondizia: accanto a una piazzola su due, dietro i negozi, al cantiere e all'asilo
  const junk: [number, number, number, string][] = [
    [DUMPSTERS[0]![0] + 5.4, DUMPSTERS[0]![1] + 0.4, 0.3, 'sacchi'],
    [DUMPSTERS[2]![0] + 5.4, DUMPSTERS[2]![1] + 0.4, -0.4, 'cartoni'],
    [80.5, 20, 1.2, 'cartoni'], // dietro il grande magazzino
    [139, -86, 0.6, 'misto'], // cantiere fermo
    [-166, -50.5, 2.1, 'misto'], // asilo abbandonato
  ];
  for (const [x, z, yaw, variant] of junk) put(ctx, 'mucchio-rifiuti', x, z, yaw, { variant });

  // --- fermate del filobus: lì accanto la cabina del telefono e, vicino alla base, l'edicola
  const t = roadNet.roads.findIndex((r) => r.trolley);
  const avenue = roadNet.lines[t]!;
  const road = roadNet.roads[t]!;
  /** un punto sul marciapiede del viale, `ds` metri dopo la fermata, girato come la pensilina */
  const besideStop = (k: number, ds: number, out = 2) => {
    const f = STOPS[k]!;
    const q = avenue.at(avenue.nearest(f.x, f.z).s + ds, f.side * (road.w / 2 + out));
    return { x: q.x, z: q.z, yaw: facing(q.dz * f.side, -q.dx * f.side) };
  };
  const booths: [number, number, string][] = [
    [1, -6, 'sana'], // davanti alla base
    [2, 6, 'senza-cornetta'], // piazza del mercato
    [4, -6, 'vetri-rotti'], // in fondo al viale
  ];
  for (const [k, ds, variant] of booths) {
    const q = besideStop(k, ds, 1.6);
    put(ctx, 'cabina-telefono', q.x, q.z, q.yaw, { variant });
  }
  const kiosks = [
    // in piazza del mercato, di fronte al chiosco, guarda dentro la piazza
    { x: 26.5, z: 9.5, yaw: 0 },
    // sul viale, vicino alla fermata davanti alla base
    besideStop(1, -13, 2.2),
  ];
  for (const q of kiosks) {
    put(day, 'edicola', q.x, q.z, q.yaw, { variant: 'aperta' });
    put(night, 'edicola', q.x, q.z, q.yaw, { variant: 'chiusa' });
  }

  // --- colonne dei manifesti: in piazza del mercato e davanti alla casa della cultura
  put(ctx, 'colonna-manifesti', 57, 17); // all'angolo, fra le porte dei negozi e il grande magazzino
  put(ctx, 'colonna-manifesti', 28.5, -27); // sul prato davanti alla scalinata della casa della cultura

  // --- semafori: a tre incroci del viale, prima dell'incrocio, verso chi arriva; uno è spento e girato
  const crossings = roadNet.junctions
    // solo dove il viale incrocia una strada vera (col marciapiede), non una stradina
    .filter(
      (c) =>
        c.arms.some((a) => a.road === t) &&
        c.arms.some((a) => a.road !== t && roadNet.roads[a.road]!.walk > 0),
    )
    .sort((a, b) => a.x - b.x);
  const chosen = [crossings[1], crossings[2], crossings[crossings.length - 1]].filter(
    (c, i, all) => c && all.indexOf(c) === i,
  );
  /** c'è un lampione lì vicino? Stessa regola di streets.ts: ogni 24 m lungo ogni strada col marciapiede,
   * a lati alterni */
  const lampNear = (x: number, z: number) =>
    roadNet.roads.some((r, j) => {
      if (!r.walk || r.lane) return false;
      const line = roadNet.lines[j]!;
      const k = Math.round((line.nearest(x, z).s - 10 - (j % 2) * 12) / 24);
      if (k < 0) return false;
      const l = line.at(10 + (j % 2) * 12 + k * 24, (k % 2 ? -1 : 1) * (r.w / 2 + r.walk * 0.6));
      return Math.hypot(l.x - x, l.z - z) < 3;
    });
  chosen.forEach((c, i) => {
    const s = avenue.nearest(c!.x, c!.z).s;
    // a destra di chi arriva, 12–20 m prima dell'incrocio; il primo posto che sta sul marciapiede del
    // viale (non su quello, o sull'asfalto, della strada che incrocia)
    // un incrocio sì e uno no dall'altra parte, così non stanno tutti sullo stesso lato
    const f = i % 2 ? -1 : 1;
    const spots = [12, 16, 20].flatMap((m) => [
      [-m * f, f],
      [m * f, -f],
    ]);
    for (const [ds, side] of spots) {
      // sul bordo del marciapiede, davanti alla fila dei lampioni
      const q = avenue.at(s + ds!, side! * (road.w / 2 + 0.6));
      if (roadNet.nearest(q.x, q.z).road !== t || lampNear(q.x, q.z)) continue;
      // le luci guardano le macchine che arrivano all'incrocio
      const yaw = facing(Math.sign(ds!) * q.dx, Math.sign(ds!) * q.dz);
      const last = i === chosen.length - 1;
      put(last ? ctx : { ...ctx, glow: blink }, 'semaforo', q.x, q.z, last ? yaw + 0.9 : yaw, {
        variant: last ? 'spento-girato' : 'giallo',
      });
      return;
    }
  });
  return { blink };
}
