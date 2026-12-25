// Controllo dell'arredo dei tre garage: niente mobili uno dentro l'altro, nei muri, nel soffitto o sospesi, e il
// corridoio della macchina libero. Ogni mobile diventa cubetti da 2,5 cm lungo la sua superficie vera.
//   npm run garage
import { readdirSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GARAGE_LEVELS, LUXURY_IDS, mulberry32, type GarageLevel } from '../shared/src';
import { assetMesh } from '../client/src/assets';
import { addModel } from '../client/src/assets/models';
import { PIECES } from '../client/src/garage/decor/spots';
import { StaticBatch } from '../client/src/world/batch';
import type { BuildContext } from '../client/src/world/context';
import { buildGarages, type Placed } from '../client/src/world/garage/interior';
import { GARAGES, LIFT_WELL, NORTH, toWorld } from '../client/src/world/garage/layout';

const BLENDER = new URL('../blender/', import.meta.url);
const files = readdirSync(BLENDER, { recursive: true }).map(String);
for (const f of files) {
  if (!f.endsWith('.glb') || f.startsWith('pupazzo')) continue;
  const data = new Uint8Array(readFileSync(new URL(f.replaceAll('\\', '/'), BLENDER))).buffer;
  const name = f.split(/[\\/]/).pop()!.replace('.glb', '');
  addModel(name, (await new GLTFLoader().parseAsync(data, '')).scene);
}

const CELL = 0.025;
/** cose piatte per terra o sui muri: sotto e dietro agli altri ci stanno apposta */
const FLAT = /^(tappeto$|strisce|sporco|ragnatela|intonaco|manifesto|tappeto-parete)/;
/** coppie che si toccano apposta: una sopra l'altra, o appoggiate */
const TOGETHER = new Set([
  'bancone-negozio|gatto-persiano',
  'bancone-negozio|samovar-oro',
  'cassetta-frutta|cassetta-frutta',
  'cassetta-frutta|radio',
  'frigo|radio',
  'quadro|quadro',
]);

interface Item {
  id: string;
  box: THREE.Box3;
  cells: Set<string>;
}
function measure({ id, at, yaw, o }: Placed): Item {
  const { group } = assetMesh(id, { rnd: mulberry32(1996), ...o });
  if (o.stretch) group.scale.multiply(new THREE.Vector3(...o.stretch));
  group.position.set(...at);
  group.rotation.y = yaw;
  group.updateMatrixWorld(true);
  const cells = new Set<string>();
  const box = new THREE.Box3();
  const [a, b, c, p] = Array.from({ length: 4 }, () => new THREE.Vector3());
  group.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const pos = m.geometry.attributes.position as THREE.BufferAttribute;
    const ix = m.geometry.index;
    const n = ix ? ix.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      [a, b, c].forEach((v, k) =>
        v.fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld),
      );
      const steps = Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / 0.02);
      for (let u = 0; u <= steps; u++)
        for (let v = 0; v <= steps - u; v++) {
          p.copy(a)
            .multiplyScalar((steps - u - v) / (steps || 1))
            .addScaledVector(b, u / (steps || 1))
            .addScaledVector(c, v / (steps || 1));
          if (!steps) p.copy(a);
          box.expandByPoint(p);
          cells.add(
            p
              .toArray()
              .map((q) => Math.floor(q / CELL))
              .join(),
          );
        }
    }
  });
  return { id, box, cells };
}

/** quello che buildShell mette dentro la stanza: tubi, trave, pilastro */
const shell: Record<number, THREE.Box3[]> = { 1: [], 2: [], 3: [] };
const placed: Record<number, Placed[]> = { 1: [], 2: [], 3: [] };
const ctx = {
  clay: new StaticBatch(),
  glow: new StaticBatch(),
  decal: new StaticBatch(),
  phys: { box: () => undefined, still: () => undefined },
  lights: [],
  heightAt: () => 0,
} as unknown as BuildContext;
buildGarages(
  (level) => {
    const clay = new StaticBatch();
    const { room } = GARAGES[level];
    clay.box = (x, y, z, w, h, d) => {
      const at = new THREE.Vector3(x, y, z).sub(toWorld(0, 0, 0));
      const b = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(w, h, d));
      if (
        h > 0.05 &&
        w > 0.05 &&
        d > 0.05 &&
        b.max.x <= room.x1 + 0.01 &&
        b.min.x >= room.x0 - 0.01
      )
        if (b.min.y < room.ceil && b.max.z > room.z0 + 0.1)
          shell[level]!.push(b.expandByScalar(-0.005));
    };
    return { ...ctx, clay };
  },
  (level, p) => placed[level]!.push(p),
);

let bad = 0;
const say = (level: GarageLevel, text: string) => {
  bad++;
  console.log(`garage ${level}: ${text}`);
};
const r = (n: number) => n.toFixed(2);
for (const level of GARAGE_LEVELS) {
  const { at, yaw, lamps, room } = GARAGES[level];
  const all = [...placed[level]!];
  const add = (id: string, p: [number, number, number], y: number, o = {}) =>
    all.push({ id, at: p, yaw: y, o });
  // le cose che si muovono, messe da client/src/garage/
  add('interruttore', at.lightSwitch, NORTH);
  add('pulsantiera', at.shutterIn, NORTH);
  add('gatto-persiano', at.persian, yaw.counter);
  add('samovar-oro', at.samovar, yaw.counter);
  add('bacheca-trofei', at.trophyWall, yaw.trophies);
  add('lavagna-colpo', at.heistWall, yaw.heist);
  for (const l of lamps) add(l.id, l.at, 0);
  for (const id of LUXURY_IDS)
    for (const [x, y, z, w] of PIECES[id].at[level] ?? [])
      add(PIECES[id].asset, [x, y, z], w, PIECES[id].opts);
  // l'applique se lo porta dietro garage/decor/things.ts
  for (const [x, y, z, w] of PIECES.quadro.at[level]!)
    for (const variant of ['paesaggio', 'natura-morta', 'ritratto'])
      add('quadro', [x, y, z], w, { variant });
  const items = all.filter((p) => !FLAT.test(p.id)).map(measure);
  for (const i of items) {
    const { min, max } = i.box;
    const where = `${i.id} (${r((min.x + max.x) / 2)}, ${r((min.z + max.z) / 2)})`;
    const well = min.x > LIFT_WELL.x0 && max.x < LIFT_WELL.x1 && max.z < LIFT_WELL.z1;
    const out = {
      ovest: room.x0 - min.x,
      est: max.x - room.x1,
      fondo: room.z0 - min.z,
      portone: max.z - 5.7,
      soffitto: well ? 0 : max.y - room.ceil,
      // la lavagna del box è segata sotto, per farla stare
      pavimento: level === 1 && i.id === 'lavagna' ? 0 : -min.y,
    };
    for (const [side, d] of Object.entries(out))
      if (d > 0.06) say(level, `${where} entra di ${r(d)} m: ${side}`);
    for (const b of shell[level]!) {
      let n = 0;
      if (b.intersectsBox(i.box))
        for (const c of i.cells)
          if (b.containsPoint(new THREE.Vector3(...c.split(',').map((q) => (+q + 0.5) * CELL))))
            n++;
      if (n > 3)
        say(
          level,
          `${where} dentro un pezzo di muro o un tubo: ${n} cubetti, x ${r(b.min.x)}…${r(b.max.x)} y ${r(b.min.y)}…${r(b.max.y)} z ${r(b.min.z)}…${r(b.max.z)}`,
        );
    }
    if (min.x < -23.95 && max.x > -27.05 && min.z > -4.2 && min.y < 2.1)
      say(level, `${where} sta nel corridoio della macchina`);
  }
  items.forEach((a, n) => {
    for (const b of items.slice(n + 1)) {
      if (!a.box.intersectsBox(b.box) || TOGETHER.has([a.id, b.id].sort().join('|'))) continue;
      let shared = 0;
      for (const c of a.cells) if (b.cells.has(c)) shared++;
      const o = a.box.clone().intersect(b.box).getSize(new THREE.Vector3());
      if (shared > 3)
        say(
          level,
          `${a.id} dentro ${b.id}: ${shared} cubetti, ${r(o.x)}×${r(o.y)}×${r(o.z)} a (${r(Math.max(a.box.min.x, b.box.min.x))}, ${r(Math.max(a.box.min.z, b.box.min.z))})`,
        );
    }
  });
  if (process.argv.includes('-v'))
    for (const i of items)
      console.log(level, i.id, ...i.box.min.toArray().map(r), '→', ...i.box.max.toArray().map(r));
}
console.log(bad ? `${bad} problemi` : 'tutto a posto');
process.exitCode = bad ? 1 : 0;
