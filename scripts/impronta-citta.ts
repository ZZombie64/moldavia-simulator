// Impronta della città (vertici, urti, percorsi, quote, mappa di carta): due uguali = la mappa non è cambiata.
// Uso: npx tsx scripts/impronta-citta.ts uscita.json
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';
import { CITY_SEED } from '../shared/src';
import { createPhysics } from '../client/src/world/physics';
import { buildCity } from '../client/src/world/city/city';
import { createNav } from '../client/src/world/nav';
import { createMapModel } from '../client/src/game/mapModel';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { addModel } from '../client/src/assets/models';
const BLENDER = new URL('../blender/', import.meta.url);
for (const f of readdirSync(BLENDER, { recursive: true }).map(String)) {
  if (!f.endsWith('.glb') || f.startsWith('pupazzo')) continue;
  const data = new Uint8Array(readFileSync(new URL(f.replaceAll('\\', '/'), BLENDER))).buffer;
  const name = f.split(/[\\/]/).pop()!.replace('.glb', '');
  addModel(name, (await new GLTFLoader().parseAsync(data, '')).scene);
}
const r3 = (a: ArrayLike<number>) =>
  Array.from(a, (v) => {
    const k = Math.round(v * 1000);
    return k || 0;
  });
const phys = await createPhysics();
const city = buildCity(CITY_SEED, phys);
const meshes = (g: THREE.Object3D) => {
  const o: number[][] = [];
  g.updateMatrixWorld(true);
  g.traverse((m: any) => {
    if (m.geometry) {
      const p = m.geometry.attributes.position,
        c = m.geometry.attributes.color;
      o.push([p.count, ...r3(p.array), ...(c ? r3(c.array) : [])]);
    }
  });
  return o;
};
const h = (v: unknown) => createHash('md5').update(JSON.stringify(v)).digest('hex').slice(0, 12);
const cm = meshes(city.group);
const cols: any[] = [];
phys.world.step();
phys.world.forEachCollider((c: any) => {
  const t = c.translation(),
    q = c.rotation(),
    e = c.halfExtents?.();
  cols.push([
    c.shapeType(),
    ...r3([t.x, t.y, t.z, q.x, q.y, q.z, q.w]),
    ...(e ? r3([e.x, e.y, e.z]) : []),
    ...(c.shapeType() === 6 ? r3(c.vertices()) : []),
  ]);
});
const nav = createNav(city, phys);
const paths: any[] = [];
let s = 7;
const R = () => ((s = (s * 16807) % 2147483647) / 2147483647) * 300 - 150;
for (let i = 0; i < 60; i++) {
  const a = new THREE.Vector3(R(), 0, R()),
    b = new THREE.Vector3(R(), 0, R());
  paths.push(
    nav.path(a, b).map((v) => r3(v.toArray())),
    nav.drivePath(a, b).map((v) => r3(v.toArray())),
  );
}
const heights = [];
for (let x = -160; x <= 160; x += 1.7)
  for (let z = -160; z <= 160; z += 1.7) heights.push(Math.round(city.heightAt(x, z) * 1e6) || 0);
const out = {
  meshes: cm.length,
  verts: cm.reduce((a, m) => a + m[0]!, 0),
  city: h(cm),
  colliders: cols.length,
  cols: h(cols),
  paths: h(paths),
  heights: h(heights),
  lights: city.lights.length,
  map: h(meshes(createMapModel(city, 2, { overlay: false }).group)),
};
console.log(JSON.stringify(out));
writeFileSync(process.argv[2]!, JSON.stringify({ out, cm: cm.map(h), paths, heights }));
