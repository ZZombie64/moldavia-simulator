// Controllo delle piante degli appartamenti e delle villette: costruisce tutte le case senza disegnarle e
// segnala mobili staccati dal muro, sovrapposti o davanti alle finestre, roba sospesa e passaggi chiusi.
//   npm run piante            solo i problemi
//   npm run piante -- -v      anche le mappe in testo
import { THEMES } from '../client/src/world/apartments/temi';
import { apartmentId, rollApartment, villaId, villaKind, type ItemKind } from '../shared/src';
import { pickSpot } from '../client/src/items/lootSpots';
import { readdirSync, readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import { buildKit, stampAsset } from '../client/src/assets';
import { addModel } from '../client/src/assets/models';
import { buildApartment, type ApartmentInfo } from '../client/src/world/apartments/apartment';
import {
  PLANS,
  balconyOf,
  planOf,
  type Face,
  type P2,
  type Plan,
} from '../client/src/world/apartments/apartmentPlans';
import {
  HOUSE_MODEL,
  buildVilla,
  villaShape,
  type VillaInfo,
} from '../client/src/world/apartments/villa';
import type { BuildContext } from '../client/src/world/context';
import type { Physics } from '../client/src/world/physics';
import { StaticBatch } from '../client/src/world/batch';
import { footprint, type Taken } from '../client/src/world/apartments/furnish';
import { entrances, layout, type Building } from '../client/src/world/city/plan';
import { NAVI_OPEN } from '../client/src/world/navi/layout';
import { NAVI_VILLA_LOTS } from '../client/src/world/navi/layout';

// i modelli di Blender, letti dal disco (nel gioco lo fa assets/blender.ts)
const BLENDER = new URL('../blender/', import.meta.url);
for (const f of readdirSync(BLENDER, { recursive: true }).map(String)) {
  if (!f.endsWith('.glb') || f.startsWith('pupazzo')) continue;
  const data = new Uint8Array(readFileSync(new URL(f.replaceAll('\\', '/'), BLENDER))).buffer;
  const name = f.split(/[\\/]/).pop()!.replace('.glb', '');
  addModel(name, (await new GLTFLoader().parseAsync(data, '')).scene);
}

const verbose = process.argv.includes('-v');
const only = process.argv.find((a) => a.startsWith('--solo='))?.slice(7);
/** la mappa di una casa precisa: --casa=a24-1-R */
const house = process.argv.find((a) => a.startsWith('--casa='))?.slice(7);
const ctx = {
  clay: new StaticBatch(),
  glow: new StaticBatch(),
  decal: new StaticBatch(),
  phys: { box: () => undefined, still: () => undefined },
  lights: [],
  heightAt: () => 0,
} as unknown as BuildContext;

/** mobili che stanno in mezzo alla stanza: non devono avere il muro dietro */
const LOOSE =
  /^(tappeto$|tavolino|tavolo|sedia$|sgabello|lampada|lampadario|pila-roba|bombola|valigia|materasso|poltrona|paravento)/;
const themed = new Map<string, number>();
const problems = new Map<string, Set<string>>();
let current = '';
const bad = (what: string, apt: string) => {
  const k = `${current}: ${what}`;
  (problems.get(k) ?? problems.set(k, new Set()).get(k)!).add(apt);
};

/** quadri e mensole: appesi e sottili, non ingombrano chi cammina */
const hung = (t: Taken) => !!t.id && t.y0 > 1 && Math.min(t.u1 - t.u0, t.v1 - t.v0) < 0.25;
const overlap = (a: Taken, b: Taken) =>
  Math.min(
    Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0),
    Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0),
    Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0),
  );
const inside = (t: Taken, u: number, v: number, m = 0) =>
  u > t.u0 - m && u < t.u1 + m && v > t.v0 - m && v < t.v1 + m;
const away = (t: Taken, u: number, v: number) =>
  Math.hypot(Math.max(t.u0 - u, 0, u - t.u1), Math.max(t.v0 - v, 0, v - t.v1));
const BACK: Record<Face, P2> = { 'u+': [-1, 0], 'u-': [1, 0], 'v+': [0, -1], 'v-': [0, 1] };
/** distanza dal retro del mobile al primo muro, nel suo mezzo e verso i due capi */
function gapBehind(t: Taken, walls: Taken[]) {
  const [du, dv] = BACK[t.face!];
  const y = Math.min(1.4, (t.y0 + t.y1) / 2);
  let worst = 0;
  for (const k of [0.15, 0.5, 0.85]) {
    const u = du ? (du > 0 ? t.u1 : t.u0) : t.u0 + (t.u1 - t.u0) * k;
    const v = dv ? (dv > 0 ? t.v1 : t.v0) : t.v0 + (t.v1 - t.v0) * k;
    let d = 0;
    while (d < 2 && !walls.some((w) => y > w.y0 && y < w.y1 && inside(w, u + du * d, v + dv * d)))
      d += 0.02;
    worst = Math.max(worst, d);
  }
  return worst;
}
/** il piano più alto sotto un punto: pavimento o pezzo di un mobile */
const DOWN = new THREE.Raycaster();
const BOTH = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
function support(items: Taken[], u: number, y: number, v: number, above = 0.07) {
  let top = 0;
  for (const t of items) {
    if (!t.id || !inside(t, u, v)) continue;
    const [tu, ty, tv] = t.at!;
    const [du, dv] = [u - tu, v - tv];
    const x = t.face === 'u+' ? du : t.face === 'u-' ? -du : t.face === 'v+' ? dv : -dv;
    const z = t.face === 'u+' || t.face === 'u-' ? dv : du;
    for (const p of buildKit(t.id, { ...t.opts, rnd: undefined }).parts) {
      // un modello di Blender è un pezzo solo: conta la superficie vera, non la scatola che lo contiene
      if (p.geo) {
        const m = new THREE.Mesh(p.geo, BOTH);
        m.position.set(...p.pos);
        m.scale.set(...p.size);
        m.updateMatrixWorld();
        for (const q of [z, -z]) {
          DOWN.set(new THREE.Vector3(x, y + above - ty, q), new THREE.Vector3(0, -1, 0));
          const hit = DOWN.intersectObject(m)[0];
          if (hit) top = Math.max(top, ty + hit.point.y);
        }
        continue;
      }
      const half =
        p.shape === 'box'
          ? p.size.map((s) => s / 2)
          : [p.size[0], p.shape === 'sphere' ? p.size[1] : p.size[1] / 2, p.size[2]];
      const up = ty + p.pos[1] + half[1]!;
      // destra e sinistra dipendono dal lato della scala: basta che torni da una parte
      if (
        up < y + above &&
        Math.abs(x - p.pos[0]) < half[0]! + 0.04 &&
        [z, -z].some((q) => Math.abs(q - p.pos[2]) < half[2]! + 0.04)
      )
        top = Math.max(top, up);
    }
  }
  return top;
}

/** il primo pezzo di un mobile sopra un punto (fino a 1 m): se è troppo basso la roba sta dentro il mobile */
const UP = new THREE.Raycaster();
function cover(items: Taken[], u: number, y: number, v: number) {
  let low = y + 1;
  let what = '';
  for (const t of items) {
    if (!t.id || !inside(t, u, v)) continue;
    const [tu, ty, tv] = t.at!;
    const [du, dv] = [u - tu, v - tv];
    const x = t.face === 'u+' ? du : t.face === 'u-' ? -du : t.face === 'v+' ? dv : -dv;
    const z = t.face === 'u+' || t.face === 'u-' ? dv : du;
    for (const p of buildKit(t.id, { ...t.opts, rnd: undefined }).parts) {
      if (p.geo) {
        const m = new THREE.Mesh(p.geo, BOTH);
        m.position.set(...p.pos);
        m.scale.set(...p.size);
        m.updateMatrixWorld();
        // da una parte sola basta (destra e sinistra dipendono dal lato della scala): conta la più alta
        let best = Infinity;
        for (const q of [z, -z]) {
          UP.set(new THREE.Vector3(x, y + 0.03 - ty, q), new THREE.Vector3(0, 1, 0));
          const hit = UP.intersectObject(m)[0];
          best = Math.min(best, hit ? ty + hit.point.y : Infinity);
        }
        if (best < low) [low, what] = [best, t.id];
        continue;
      }
      const half =
        p.shape === 'box'
          ? p.size.map((s) => s / 2)
          : [p.size[0], p.shape === 'sphere' ? p.size[1] : p.size[1] / 2, p.size[2]];
      const bot = ty + p.pos[1] - half[1]!;
      if (
        bot > y + 0.03 &&
        bot < low &&
        Math.abs(x - p.pos[0]) < half[0]! - 0.02 &&
        [z, -z].some((q) => Math.abs(q - p.pos[2]) < half[2]! - 0.02)
      )
        [low, what] = [bot, t.id];
    }
  }
  return { gap: low - y, what };
}

const STEP = 0.1;
/** dove può stare il giocatore (raggio 0,32), partendo dalla porta */
function reach(solid: Taken[], r = 0.32) {
  const N = 66,
    M = 116;
  const at = (i: number, j: number): P2 => [0.25 + i * STEP, -5.75 + j * STEP];
  const ok = Array.from({ length: (N + 1) * (M + 1) }, (_, k) => {
    const [u, v] = at(k % (N + 1), Math.floor(k / (N + 1)));
    return !solid.some((t) => away(t, u, v) < r);
  });
  const seen = new Set<number>();
  const start = Math.round((5 + 5.75) / STEP) * (N + 1) + Math.round(0.6 / STEP);
  const queue = [start];
  while (queue.length) {
    const k = queue.pop()!;
    if (seen.has(k) || !ok[k]) continue;
    seen.add(k);
    const i = k % (N + 1),
      j = Math.floor(k / (N + 1));
    if (i > 0) queue.push(k - 1);
    if (i < N) queue.push(k + 1);
    if (j > 0) queue.push(k - N - 1);
    if (j < M) queue.push(k + N + 1);
  }
  const pts = [...seen].map((k) => at(k % (N + 1), Math.floor(k / (N + 1))));
  return {
    pts,
    near: (u: number, v: number, d: number) => pts.some((p) => Math.hypot(p[0] - u, p[1] - v) < d),
  };
}

const FURN = { bed: 'letto', sofa: 'divano', hide: 'armadio' } as const;

function check(apt: ApartmentInfo, plan: Plan) {
  const id = apt.id;
  const walls = apt.furniture.filter((t) => t.wall);
  const items = apt.furniture.filter((t) => t.id);
  for (const t of items) {
    const name = `${t.id} (${t.at![0].toFixed(2)}, ${t.at![2].toFixed(2)})`;
    if (!LOOSE.test(t.id!) && !(t.y0 > 1.8)) {
      const g = gapBehind(t, walls);
      if (g > 0.14) bad(`${name}: ${g.toFixed(2)} m dal muro`, id);
    }
    for (const w of walls)
      if (overlap(t, w) > 0.03) bad(`${name}: entra nel muro di ${overlap(t, w).toFixed(2)}`, id);
    const windows = [
      ...plan.windows.front.map((u) => ({ u0: u - 0.6, u1: u + 0.6, v0: 5.4, v1: 5.75 })),
      ...plan.windows.back.map((u) => ({ u0: u - 0.6, u1: u + 0.6, v0: -5.75, v1: -5.4 })),
    ];
    // anche un tappeto sottile: conta quanto vetro copre, non quanto è spesso
    const flat = (x: Taken): Taken => ({ ...x, v0: x.v0 - 0.5, v1: x.v1 + 0.5 });
    for (const w of windows)
      if (t.v0 < w.v1 && t.v1 > w.v0 && overlap(flat(t), flat({ ...w, y0: 0.85, y1: 2.15 })) > 0.28)
        bad(`${name}: davanti a una finestra`, id);
    // i vani delle porte
    for (const w of plan.walls)
      for (const g of w.gaps ?? []) {
        const d: Taken =
          w.axis === 'u'
            ? { u0: g - 0.45, u1: g + 0.45, v0: w.at - 0.45, v1: w.at + 0.45, y0: 0, y1: 2 }
            : { u0: w.at - 0.45, u1: w.at + 0.45, v0: g - 0.45, v1: g + 0.45, y0: 0, y1: 2 };
        if (overlap(t, d) > 0.02) bad(`${name}: davanti a una porta`, id);
      }
    if (overlap(t, { u0: 0.25, u1: 1.35, v0: 4.5, v1: 5.5, y0: 0, y1: 2 }) > 0.02)
      bad(`${name}: davanti all'ingresso`, id);
  }
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      const o = overlap(items[i]!, items[j]!);
      if (o > 0.03 && !(/sgabello|^sedia$/.test(items[i]!.id! + items[j]!.id!) && o < 0.35))
        bad(
          `${items[i]!.id} e ${items[j]!.id} si toccano per ${o.toFixed(2)} (${items[j]!.at![0].toFixed(2)}, ${items[j]!.at![2].toFixed(2)})`,
          id,
        );
    }
  // la roba da rubare appoggia su qualcosa
  const local = (p: { x: number; y: number; z: number }) => {
    const u = Math.abs(p.x - apt.doorCenter.x);
    return [u, p.y - apt.doorCenter.y + 1, p.z - (apt.doorCenter.z - 5)] as const;
  };
  const floorItems = items.filter((t) => t.y0 < 1.6 && !hung(t));
  const r = reach([...walls, ...floorItems].filter((t) => t.y0 < 1.5 && t.y1 > 0.3));
  for (const s of apt.spots) {
    const [u, y, v] = local(s.pos);
    if (s.kind !== 'carpet') {
      const d = y - support(items, u, y, v);
      if (d > 0.06)
        bad(
          `roba sospesa di ${d.toFixed(2)} m (${u.toFixed(2)}, ${y.toFixed(2)}, ${v.toFixed(2)})`,
          id,
        );
    } else if (!walls.some((w) => inside(w, u, v, 0.16) && w.y1 > 2))
      bad(`tappeto da rubare senza muro (${u.toFixed(2)}, ${v.toFixed(2)})`, id);
    if (!r.near(u, v, 1.5)) bad(`roba irraggiungibile (${u.toFixed(2)}, ${v.toFixed(2)})`, id);
    // dentro un mobile: c'è un pezzo subito sopra (la roba più bassa è alta una decina di centimetri)
    if (s.kind === 'surface' || s.kind === 'floor') {
      const top = support(items, u, y, v, 0.2);
      if (top - y > 0.02)
        bad(
          `roba affondata di ${(top - y).toFixed(2)} m (${u.toFixed(2)}, ${y.toFixed(2)}, ${v.toFixed(2)}), il piano è a ${top.toFixed(3)}`,
          id,
        );
      const c = cover(floorItems, u, Math.max(y, top), v);
      if (c.gap < 0.1)
        bad(
          `roba dentro ${c.what} (${u.toFixed(2)}, ${y.toFixed(2)}, ${v.toFixed(2)}) a ${c.gap.toFixed(2)}`,
          id,
        );
    }
    // a terra davanti a una porta interna o all'ingresso: ci si inciampa e la porta non si chiude
    if (y < 0.1 && s.kind !== 'termosifone') {
      for (const w of plan.walls)
        for (const g of w.gaps ?? [])
          if (
            w.axis === 'u'
              ? Math.abs(u - g) < 0.45 && Math.abs(v - w.at) < 0.4
              : Math.abs(v - g) < 0.45 && Math.abs(u - w.at) < 0.4
          )
            bad(`roba a terra davanti a una porta (${u.toFixed(2)}, ${v.toFixed(2)})`, id);
      if (u < 1.35 && v > 4.4)
        bad(`roba a terra all'ingresso (${u.toFixed(2)}, ${v.toFixed(2)})`, id);
    }
  }
  const balcony = balconyOf(id);
  if (balcony !== null && !r.near(balcony, 5.4, 0.15)) bad('non si esce sul balcone', id);
  // il giro degli abitanti
  const pts = plan.loop ? [...plan.route, plan.route[0]!] : plan.route;
  const low = [...walls, ...floorItems].filter((t) => t.y0 < 1.5);
  const clear = (a: P2, b: P2, m: number) => {
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.05);
    for (let k = 0; k <= n; k++) {
      const u = a[0] + ((b[0] - a[0]) * k) / n,
        v = a[1] + ((b[1] - a[1]) * k) / n;
      const t = low.find((x) => away(x, u, v) < m);
      if (t) return `${t.id ?? 'muro'} a (${u.toFixed(2)}, ${v.toFixed(2)})`;
    }
    return null;
  };
  for (let i = 1; i < pts.length; i++) {
    const c = clear(pts[i - 1]!, pts[i]!, 0.26);
    if (c) bad(`giro ${i - 1}→${i}: ${c}`, id);
  }
  const start = clear([0.9, 5.0], pts[0]!, 0.26);
  if (start) bad(`giro dall'ingresso: ${start}`, id);
  // punti con un nome
  const spot = (n: string, u: number, v: number, m: number) => {
    const t = low.find((x) => away(x, u, v) < m);
    if (t) bad(`${n} (${u}, ${v}) addosso a ${t.id ?? 'un muro'}`, id);
    if (!r.near(u, v, 0.35)) bad(`${n} (${u}, ${v}) irraggiungibile`, id);
  };
  spot('mina', ...plan.mine, 0.36);
  spot('tagliola', ...plan.snare, 0.36);
  spot('cuccia', ...plan.dog, 0.4);
  // posti chiusi, nascondiglio, telefono
  for (const [k, m] of Object.entries(plan.secrets)) {
    const t: Taken = {
      ...footprint(k, ...(m.at as [number, number]), m.face!),
      id: k,
      face: m.face,
    };
    if (gapBehind(t, walls) > 0.14) bad(`${k}: ${gapBehind(t, walls).toFixed(2)} m dal muro`, id);
    for (const x of [...walls, ...items])
      if (overlap(t, x) > 0.03)
        bad(`${k} tocca ${x.id ?? 'un muro'} per ${overlap(t, x).toFixed(2)}`, id);
    const front = [m.at[0] - BACK[m.face!][0] * 0.65, m.at[1] - BACK[m.face!][1] * 0.65] as const;
    if (!r.near(front[0], front[1], 0.4)) bad(`${k} irraggiungibile`, id);
    for (let i = 1; i < pts.length; i++)
      for (let q = 0; q <= 20; q++)
        if (
          away(
            t,
            pts[i - 1]![0] + ((pts[i]![0] - pts[i - 1]![0]) * q) / 20,
            pts[i - 1]![1] + ((pts[i]![1] - pts[i - 1]![1]) * q) / 20,
          ) < 0.24
        ) {
          bad(`${k} sul giro`, id);
          q = 99;
        }
  }
  for (const [k, what] of Object.entries(FURN)) {
    const m = plan[k as keyof typeof FURN];
    if (
      !items.some(
        (t) =>
          t.id === what &&
          t.face === m.face &&
          Math.hypot(t.at![0] - m.at[0], t.at![2] - m.at[1]) < 0.06,
      )
    )
      bad(`${k}: lì non c'è il suo ${what}`, id);
  }
  const ph = plan.phone;
  const t: Taken = {
    ...footprint('telefono-muro', ph.at[0], ph.at[1], ph.face!),
    id: 'telefono-muro',
    face: ph.face,
  };
  if (gapBehind(t, walls) > 0.06) bad(`telefono: ${gapBehind(t, walls).toFixed(2)} m dal muro`, id);
  for (const x of [...walls, ...items])
    if (overlap(t, x) > 0.02) bad(`telefono tocca ${x.id ?? 'un muro'}`, id);
  const [pu, pv] = [ph.at[0] - BACK[ph.face!][0] * 0.5, ph.at[1] - BACK[ph.face!][1] * 0.5];
  if (!r.near(pu, pv, 0.25)) bad('telefono irraggiungibile', id);
  if (!pts.some((p) => clear([pu, pv], p, 0.21) === null))
    bad('al telefono non si arriva dal giro', id);
  if (Math.hypot(ph.at[0] - 0.25, ph.at[1] - 5) < 3) bad("telefono troppo vicino all'ingresso", id);
  return { r, items, walls };
}

function draw(apt: ApartmentInfo, plan: Plan, c: ReturnType<typeof check>) {
  console.log(
    `\n== ${plan.name} (${apt.id}) ==   u →, v ↓ verso il fondo; ingresso in alto a sinistra`,
  );
  const names = new Map<string, string>();
  for (let v = 5.9; v > -5.95; v -= 0.2) {
    let line = '';
    for (let u = 0.15; u < 6.95; u += 0.1) {
      const w = c.walls.some((t) => t.y0 < 1 && inside(t, u, v));
      const t = c.items.filter((x) => x.y0 < 1.5 && inside(x, u, v)).pop();
      if (t && !names.has(t.id!))
        names.set(t.id!, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'[names.size]!);
      const route = plan.route.findIndex((p) => Math.hypot(p[0] - u, p[1] - v) < 0.11);
      line += w
        ? '█'
        : route >= 0
          ? String(route % 10)
          : t
            ? names.get(t.id!)
            : c.r.near(u, v, 0.08)
              ? '·'
              : ' ';
    }
    console.log(line);
  }
  console.log([...names].map(([n, l]) => `${l}=${n}`).join('  '));
}

/** la roba in giro per casa, su qualche notte: quanta finisce in una stanza di ripiego (ITEM_ROOMS) */
const placed = { ok: 0, near: 0 };
const nearBy = new Map<ItemKind, number>();
function rooms(apt: ApartmentInfo) {
  for (let night = 1; night <= 12; night++) {
    const free = apt.spots.slice();
    for (const it of rollApartment(night * 7919, apt.id).items) {
      if (it.carried || it.secret || it.drawer !== undefined || it.kind === 'termosifone') continue;
      const { spot, fallback } = pickSpot(free, it.kind, it.spot);
      if (!spot) bad(`${it.kind} senza posto`, apt.id);
      if (fallback) {
        placed.near++;
        nearBy.set(it.kind, (nearBy.get(it.kind) ?? 0) + 1);
      } else placed.ok++;
    }
  }
}

const drawn = new Set<string>();
let count = 0;
[...layout(), ...NAVI_OPEN].forEach((b) => {
  const bi = b.bi;
  if (b.open === undefined) return;
  const door = entrances(b.w)[b.open]!;
  for (let fl = 0; fl < b.floors; fl++)
    for (const side of [-1, 1] as const) {
      const id = apartmentId(bi, fl, side);
      const plan = planOf(id);
      if (only && plan.name !== only) continue;
      current = plan.name;
      const apt = buildApartment(ctx, {
        id,
        side,
        wallX: b.x + door + side * 1.4,
        bz: b.z,
        y: fl * 2.8,
        fz: b.d / 2,
        top: b.floors * 2.8 + 0.4,
        outer: b.color,
      });
      const c = check(apt, plan);
      rooms(apt);
      count++;
      // il mobile principale di una stanza a tema: quante case ne hanno una
      for (const [name, t] of Object.entries(THEMES))
        if (apt.furniture.some((x) => x.id === t.floor[0]))
          themed.set(name, (themed.get(name) ?? 0) + 1);
      if (id === house || (verbose && !drawn.has(plan.name))) {
        drawn.add(plan.name);
        draw(apt, plan, c);
      }
    }
});

// ---- le villette del quartiere e di Navi (world/apartments/villa.ts), coi collisori veri di case e mobili
interface Obb {
  c: THREE.Vector3;
  h: THREE.Vector3;
  q: THREE.Quaternion;
}
/** quanto manca da un punto a un collisore (0: dentro) */
function gapTo(o: Obb, p: THREE.Vector3) {
  const l = p.clone().sub(o.c).applyQuaternion(o.q);
  return Math.hypot(
    Math.max(0, Math.abs(l.x) - o.h.x),
    Math.max(0, Math.abs(l.y) - o.h.y),
    Math.max(0, Math.abs(l.z) - o.h.z),
  );
}
/** cose piatte, appese in alto, o che si infilano sotto un tavolo */
const THIN = /^(tappeto$|tappeto-corsia|botola|lampadario)/;
const SEAT = /^(sedia|sgabello|panca-cucina)$/;

function checkVilla(lot: Building) {
  const id = villaId(lot.bi);
  const { type, cellar } = villaKind(id);
  current = `villetta ${type}/${cellar}`;
  const boxes: Obb[] = [];
  const solid = (...[x, y, z, hx, hy, hz, r]: Parameters<Physics['still']>) => {
    const e = new THREE.Euler(r?.[0] ?? 0, r?.[1] ?? 0, r?.[2] ?? 0);
    const q = new THREE.Quaternion().setFromEuler(e).invert();
    boxes.push({ c: new THREE.Vector3(x, y, z), h: new THREE.Vector3(hx, hy, hz), q });
  };
  const here = {
    ...ctx,
    phys: { box: solid, still: solid },
  } as unknown as BuildContext;
  // la casa vuota, per sapere quali collisori sono muri
  const shape = villaShape(type);
  for (const a of [HOUSE_MODEL[type], `cantina-${cellar}`])
    stampAsset(here, a, 0, 0, 0, 0, { skip: ['porta'] });
  const walls = boxes.splice(0);
  const apts: ApartmentInfo[] = [];
  const villas: VillaInfo[] = [];
  buildVilla(here, here, { ...lot, x: 0, z: 0, y: 0, side: 'e', yaw: 0 }, apts, villas);
  const apt = apts[0]!;
  const v = villas[0]!;
  const F = 0.6;
  const UP = 3.3;
  const C = -2;
  const secret = Object.entries(apt.secrets).map(([k, m]): Taken => {
    const face = (['u+', 'v-', 'u-', 'v+'] as const)[
      ((Math.round((m.yaw / Math.PI) * 2) % 4) + 4) % 4
    ]!;
    return {
      ...footprint(k, m.pos.x, m.pos.z, face, {}, m.pos.y),
      id: k,
      face,
      at: m.pos.toArray(),
    };
  });
  const items = [...apt.furniture, ...secret];
  const say = (t: Taken) => `${t.id} (${t.at!.map((n) => n.toFixed(2)).join(', ')})`;
  // mobili uno dentro l'altro o dentro i muri
  for (let i = 0; i < items.length; i++) {
    const a = items[i]!;
    if (THIN.test(a.id!)) continue;
    for (const b of items.slice(i + 1)) {
      if (THIN.test(b.id!)) continue;
      const o = overlap(a, b);
      if (o > 0.03 && !((SEAT.test(a.id!) || SEAT.test(b.id!)) && o < 0.35))
        bad(`${say(a)} e ${say(b)} si toccano per ${o.toFixed(2)}`, id);
    }
    if (a.id === 'finestrella-cantina') continue;
    for (const w of walls) {
      if (Math.abs(w.q.x) + Math.abs(w.q.y) + Math.abs(w.q.z) > 0.01) continue;
      const o = overlap(a, {
        u0: w.c.x - w.h.x,
        u1: w.c.x + w.h.x,
        v0: w.c.z - w.h.z,
        v1: w.c.z + w.h.z,
        y0: w.c.y - w.h.y,
        y1: w.c.y + w.h.y,
      });
      // la canna della stufa finisce nel soffitto
      if (o > 0.05 && a.id !== 'stufa-mattoni')
        bad(`${say(a)} entra nella casa di ${o.toFixed(2)}`, id);
    }
  }
  /** dove si sta in piedi senza toccare niente, col raggio r */
  const P = new THREE.Vector3();
  const free = (x: number, y: number, z: number, r: number) => {
    for (const h of [0.45, 0.8, 1.2, 1.5])
      for (const o of boxes) if (gapTo(o, P.set(x, y + h, z)) < r) return false;
    return true;
  };
  const flood = (y: number, x0: number, z0: number) => {
    const seen = new Map<string, P2>();
    const queue: P2[] = [[Math.round(x0 * 10), Math.round(z0 * 10)]];
    while (queue.length) {
      const [i, j] = queue.pop()!;
      const k = `${i},${j}`;
      if (seen.has(k) || Math.abs(i) > 37 || Math.abs(j) > 47 || !free(i / 10, y, j / 10, 0.3))
        continue;
      seen.set(k, [i / 10, j / 10]);
      queue.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
    }
    return (x: number, z: number, d: number) =>
      [...seen.values()].some((p) => Math.hypot(p[0] - x, p[1] - z) < d);
  };
  const top: P2 = shape === 'soffitta' ? [0.7, 3.1] : [-0.6, 1.0];
  const levels = [
    { y: F, near: flood(F, 3.2, 0) },
    { y: C, near: flood(C, v.windowIn.x, v.windowIn.z) },
    ...(shape === 'portico' ? [] : [{ y: UP, near: flood(UP, ...top) }]),
  ];
  const at = (y: number) =>
    levels.reduce((a, l) => (l.y <= y + 0.1 && l.y > a.y ? l : a), levels[1]!);
  const reachable = (n: string, p: THREE.Vector3, d: number) => {
    if (!at(p.y).near(p.x, p.z, d))
      bad(
        `${n} irraggiungibile (${p
          .toArray()
          .map((q) => q.toFixed(2))
          .join(', ')})`,
        id,
      );
  };
  // il bottino: appoggiato, non dentro un mobile, a portata di mano
  for (const s of apt.spots) {
    const l = at(s.pos.y);
    const low = items
      .filter((t) => !THIN.test(t.id!) && t.at![1] > l.y - 0.1 && t.at![1] < l.y + 2.4)
      .map((t) => ({
        ...t,
        y0: t.y0 - l.y,
        y1: t.y1 - l.y,
        at: [t.at![0], t.at![1] - l.y, t.at![2]] as Taken['at'],
      }));
    const y = s.pos.y - l.y;
    const w = `(${s.pos
      .toArray()
      .map((q) => q.toFixed(2))
      .join(', ')})`;
    const under = support(low, s.pos.x, y, s.pos.z);
    if (y - under > 0.06) bad(`roba sospesa di ${(y - under).toFixed(2)} ${w}`, id);
    if (s.kind !== 'carpet') {
      const c = cover(low, s.pos.x, Math.max(y, under), s.pos.z);
      if (c.gap < 0.1) bad(`roba dentro ${c.what} ${w}`, id);
      if (y < 0.1 && walls.some((o) => gapTo(o, s.pos.clone().setY(s.pos.y + 0.12)) < 0.08))
        bad(`roba dentro un muro ${w}`, id);
      if (y < 0.1)
        for (const d of apt.doors)
          if (s.pos.distanceTo(d.pos) < 0.45) bad(`roba a terra davanti a una porta ${w}`, id);
    }
    reachable('roba', s.pos, 1.3);
  }
  for (const d of apt.drawers) reachable(d.id, d.pos, 1.35);
  for (const d of apt.cribs) reachable('culla', d.pos, 1.2);
  for (const [k, m] of Object.entries(apt.secrets)) reachable(k, m.pos, 1.1);
  for (const d of apt.doors) reachable('porta', d.pos, 0.12);
  for (const k of ['mine', 'snare', 'entry'] as const) reachable(k, apt.marks[k].pos, 0.15);
  reachable('telefono', apt.marks.phone.pos, 0.6);
  reachable("uscita dall'armadio", apt.hide.out, 0.15);
  reachable('botola sopra', v.hatchUp, 0.15);
  reachable('botola sotto', v.hatchDown, 0.15);
  // il giro degli abitanti (sui gradini ci pensa levels)
  for (let i = 1; i < apt.route.length; i++) {
    const [a, b] = [apt.route[i - 1]!, apt.route[i]!];
    if (Math.abs(a.y - b.y) > 0.1 || (shape === 'casetta' && a.y > 1 && a.y < 3)) continue;
    const n = Math.ceil(a.distanceTo(b) / 0.1);
    for (let k = 0; k <= n; k++) {
      const p = a.clone().lerp(b, k / Math.max(n, 1));
      if (!free(p.x, p.y, p.z, 0.22)) {
        bad(
          `giro ${i - 1}→${i} chiuso a (${p
            .toArray()
            .map((q) => q.toFixed(2))
            .join(', ')})`,
          id,
        );
        break;
      }
    }
  }
  rooms(apt);
}
const lots = [...layout().filter((b) => b.small === 'casetta'), ...NAVI_VILLA_LOTS];
if (!only || only === 'villetta') lots.forEach(checkVilla);
console.log(`\n${count} case, ${PLANS.length} piante, ${lots.length} villette`);
console.log('stanze a tema: ' + [...themed].map(([name, n]) => `${name} ${n}`).join(', '));
console.log(
  `roba nella stanza giusta: ${placed.ok}, in una vicina: ${placed.near} (` +
    [...nearBy]
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ${n}`)
      .join(', ') +
    ')',
);
for (const [k, ids] of [...problems].sort()) console.log(`✗ ${k} [${ids.size}: ${[...ids][0]}]`);
console.log(problems.size ? `${problems.size} problemi` : 'tutto a posto');
process.exitCode = problems.size ? 1 : 0;
